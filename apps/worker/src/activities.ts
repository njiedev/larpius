import { ApplicationFailure, activityInfo } from '@temporalio/activity';
import { propagateAttributes, startActiveObservation } from '@langfuse/tracing';
import type {
  CanvasNodeVersion,
  CreativeArtifact,
  CreativeMediaArtifact,
  ImageAnalysisResult,
  WorkflowRunInput,
  WorkflowRunNode,
} from '@larpius/contracts';
import {
  requestClaudeGeneration,
  requestClaudeImageAnalysis,
} from './claude-generation.js';
import {
  createGenerationCacheKey,
  createImageAnalysisCacheKey,
  generationCacheDirectory,
  readCachedGeneration,
  writeCachedGeneration,
} from './generation-cache.js';
import { scoreActiveTrace } from './langfuse.js';

const DEFAULT_MODEL = 'claude-haiku-4-5-20251001';

function traceValue(value: string | undefined, fallback: string): string {
  return (value ?? fallback).slice(0, 200);
}

function hash(value: string): string {
  let result = 2166136261;
  for (const character of value)
    result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return (result >>> 0).toString(36);
}

function textArtifact(
  modality: CreativeArtifact['modality'],
  value: string,
  source: 'claude' | 'cache' | 'deterministic',
): CreativeArtifact {
  return { modality, representation: 'text', value, source };
}

function versionFor(
  node: WorkflowRunNode,
  value: string,
  createdAt: string,
  source: 'claude' | 'cache' | 'deterministic',
  model: string,
): CanvasNodeVersion {
  const id = `version-${hash(`${node.kind}|${node.prompt}|${value}|${createdAt}`)}`;
  const outputs: CanvasNodeVersion['outputs'] =
    node.kind === 'video'
      ? {
          video: textArtifact('video', value, source),
          image: textArtifact(
            'image',
            `Ending-frame guidance:\n${value}`,
            source,
          ),
          audio: textArtifact('audio', `Sound guidance:\n${value}`, source),
        }
      : { [node.kind]: textArtifact(node.kind, value, source) };
  return {
    id,
    createdAt,
    outputs,
    generatedBy: {
      provider: source === 'deterministic' ? 'deterministic' : 'anthropic',
      model,
      cached: source === 'cache',
    },
  };
}

function withExecutionEvidence(
  version: CanvasNodeVersion,
  startedAt: number,
): CanvasNodeVersion {
  let attempt = 1;
  try {
    attempt = activityInfo().attempt;
  } catch {
    // Direct unit tests execute activities without a Temporal activity context.
  }
  return {
    ...version,
    generatedBy: version.generatedBy
      ? { ...version.generatedBy, attempt, latencyMs: Date.now() - startedAt }
      : undefined,
  };
}

function deterministicValue(
  node: WorkflowRunNode,
  inputs: WorkflowRunInput[],
): string {
  const context = inputs
    .map((input) => `${input.inputName}:${input.value}`)
    .join('|');
  const suffix = hash(`${node.prompt}|${context}`).slice(0, 6);
  if (node.kind === 'text') {
    const brief =
      inputs.find((input) => input.dataType === 'text')?.value || node.prompt;
    return `Creative direction: ${brief.trim()} Focus the composition on one clear product promise with restrained typography.`;
  }
  if (node.kind === 'image')
    return `Image brief: ${node.prompt.trim()} Compose the connected context as a polished still image with one clear focal point. Concept ${suffix}.`;
  if (node.kind === 'audio')
    return `Audio direction: ${node.prompt.trim()} Define pacing, mood, instrumentation, and the intended emotional finish. Concept ${suffix}.`;
  return `Video treatment: ${node.prompt.trim()} Describe the shots, camera movement, pacing, transitions, final frame, and sound. Concept ${suffix}.`;
}

export async function generateNode(args: {
  node: WorkflowRunNode;
  inputs: WorkflowRunInput[];
  createdAt: string;
  traceSessionId?: string;
  temporalWorkflowId?: string;
}): Promise<CanvasNodeVersion> {
  const { node, inputs, createdAt } = args;
  const startedAt = Date.now();
  return startActiveObservation(
    'execute-creative-node',
    async (agent) =>
      propagateAttributes(
        {
          traceName: 'execute-creative-node',
          sessionId: traceValue(args.traceSessionId, 'local-worker'),
          tags: ['temporal-activity', 'demo-data', node.kind],
          metadata: {
            surface: 'temporal-worker',
            workflow: traceValue(args.temporalWorkflowId, 'local'),
            node: traceValue(node.id, 'unknown'),
          },
        },
        async () => {
          agent.update({
            input: {
              node: {
                id: node.id,
                title: node.title,
                kind: node.kind,
                prompt: node.prompt,
                targetModel: node.targetModel,
              },
              connectedInputs: inputs,
            },
          });
          const apiKey = process.env.ANTHROPIC_API_KEY;
          const mode = process.env.GENERATION_MODE ?? 'deterministic';
          if (mode !== 'claude') {
            const version = versionFor(
              node,
              deterministicValue(node, inputs),
              createdAt,
              'deterministic',
              'deterministic-surrogate',
            );
            agent.update({
              output: version,
              metadata: { mode: 'deterministic', cache: 'none' },
            });
            scoreActiveTrace(
              'node_output_present',
              1,
              'Deterministic node produced a non-empty surrogate artifact.',
            );
            return withExecutionEvidence(version, startedAt);
          }
          if (!apiKey)
            throw ApplicationFailure.nonRetryable(
              'ANTHROPIC_API_KEY is not configured.',
              'ClaudeConfigurationError',
            );

          const model = process.env.ANTHROPIC_GENERATION_MODEL ?? DEFAULT_MODEL;
          const cacheDirectory = generationCacheDirectory();
          const cacheKey = createGenerationCacheKey(node, inputs, model);
          const cached = await readCachedGeneration(cacheDirectory, cacheKey);
          if (cached) {
            const version = versionFor(node, cached, createdAt, 'cache', model);
            agent.update({
              output: version,
              metadata: { mode: 'claude', cache: 'hit', model },
            });
            scoreActiveTrace(
              'node_output_present',
              1,
              'Cached Claude artifact was non-empty.',
            );
            return withExecutionEvidence(version, startedAt);
          }

          const value = await requestClaudeGeneration(
            apiKey,
            model,
            node,
            inputs,
          );
          await writeCachedGeneration(cacheDirectory, cacheKey, value).catch(
            () => undefined,
          );
          const version = versionFor(node, value, createdAt, 'claude', model);
          agent.update({
            output: version,
            metadata: { mode: 'claude', cache: 'miss', model },
          });
          scoreActiveTrace(
            'node_output_present',
            value.trim() ? 1 : 0,
            'Checks whether the generated surrogate artifact is non-empty.',
          );
          return withExecutionEvidence(version, startedAt);
        },
      ),
    { asType: 'agent' },
  );
}

export async function analyzeImage(args: {
  artifact: CreativeMediaArtifact;
  sourceTitle: string;
  traceSessionId?: string;
  temporalWorkflowId?: string;
}): Promise<ImageAnalysisResult> {
  return startActiveObservation(
    'analyze-image-reference',
    async (chain) =>
      propagateAttributes(
        {
          traceName: 'analyze-image-reference',
          sessionId: traceValue(args.traceSessionId, 'local-worker'),
          tags: ['temporal-activity', 'image-analysis', 'demo-data'],
          metadata: {
            surface: 'temporal-worker',
            workflow: traceValue(args.temporalWorkflowId, 'local'),
          },
        },
        async () => {
          const { artifact, sourceTitle } = args;
          chain.update({
            input: {
              sourceTitle,
              modality: artifact.modality,
              mimeType: artifact.mimeType ?? 'unknown',
              assetId: artifact.assetId ?? 'unknown',
              imageData: '[NOT TRACED]',
            },
          });
          if (artifact.modality !== 'image') {
            throw ApplicationFailure.nonRetryable(
              'Only image artifacts can be visually analyzed.',
              'InvalidImageArtifact',
            );
          }
          if (artifact.description) {
            const result = {
              description: artifact.description,
              model: 'provided-description',
              cached: true,
            };
            chain.update({
              output: result,
              metadata: {
                source: 'provided-description',
                imageBytesTraced: 'false',
              },
            });
            return result;
          }
          const expectedOrigin =
            process.env.ASSET_API_ORIGIN ?? 'http://localhost:4000';
          const url = new URL(artifact.url);
          if (
            url.origin !== expectedOrigin ||
            !url.pathname.startsWith('/assets/')
          ) {
            throw ApplicationFailure.nonRetryable(
              'Image analysis only accepts stored Larpius assets.',
              'InvalidImageAssetUrl',
            );
          }
          const response = await fetch(url);
          if (!response.ok)
            throw new Error(
              `Stored image could not be loaded (${response.status}).`,
            );
          const mediaType =
            response.headers.get('content-type')?.split(';')[0] ??
            artifact.mimeType ??
            '';
          if (
            !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(
              mediaType,
            )
          ) {
            throw ApplicationFailure.nonRetryable(
              'Stored asset has an unsupported image type.',
              'InvalidImageMediaType',
            );
          }
          const bytes = new Uint8Array(await response.arrayBuffer());
          if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
            throw ApplicationFailure.nonRetryable(
              'Stored image must be between 1 byte and 5 MB.',
              'InvalidImageSize',
            );
          }

          const apiKey = process.env.ANTHROPIC_API_KEY;
          const mode = process.env.GENERATION_MODE ?? 'deterministic';
          if (mode !== 'claude') {
            const result = {
              description: `Uploaded image reference: ${sourceTitle}. Visual analysis is unavailable in no-cost mode.`,
              model: 'deterministic-surrogate',
              cached: false,
            };
            chain.update({
              output: result,
              metadata: { mode: 'deterministic', imageBytesTraced: 'false' },
            });
            return result;
          }
          if (!apiKey)
            throw ApplicationFailure.nonRetryable(
              'ANTHROPIC_API_KEY is not configured.',
              'ClaudeConfigurationError',
            );
          const model = process.env.ANTHROPIC_GENERATION_MODEL ?? DEFAULT_MODEL;
          const directory = generationCacheDirectory();
          const key = createImageAnalysisCacheKey(bytes, model);
          const cached = await readCachedGeneration(directory, key);
          if (cached) {
            const result = { description: cached, model, cached: true };
            chain.update({
              output: result,
              metadata: {
                mode: 'claude',
                cache: 'hit',
                model,
                imageBytesTraced: 'false',
              },
            });
            return result;
          }

          const description = await requestClaudeImageAnalysis(
            apiKey,
            model,
            bytes,
            mediaType,
            sourceTitle,
          );
          await writeCachedGeneration(directory, key, description).catch(
            () => undefined,
          );
          const result = { description, model, cached: false };
          chain.update({
            output: result,
            metadata: {
              mode: 'claude',
              cache: 'miss',
              model,
              imageBytesTraced: 'false',
            },
          });
          return result;
        },
      ),
    { asType: 'chain' },
  );
}
