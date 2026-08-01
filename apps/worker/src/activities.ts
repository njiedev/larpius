import { ApplicationFailure } from '@temporalio/activity';
import type {
  CanvasNodeVersion,
  CreativeArtifact,
  WorkflowRunInput,
  WorkflowRunNode,
} from '@larpius/contracts';
import { requestClaudeGeneration } from './claude-generation.js';
import {
  createGenerationCacheKey,
  generationCacheDirectory,
  readCachedGeneration,
  writeCachedGeneration,
} from './generation-cache.js';

const DEFAULT_MODEL = 'claude-haiku-4-5-20251001';

function hash(value: string): string {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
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
  const outputs: CanvasNodeVersion['outputs'] = node.kind === 'video'
    ? {
        video: textArtifact('video', value, source),
        image: textArtifact('image', `Ending-frame guidance:\n${value}`, source),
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

function deterministicValue(node: WorkflowRunNode, inputs: WorkflowRunInput[]): string {
  const context = inputs.map((input) => `${input.inputName}:${input.value}`).join('|');
  const suffix = hash(`${node.prompt}|${context}`).slice(0, 6);
  if (node.kind === 'text') {
    const brief = inputs.find((input) => input.dataType === 'text')?.value || node.prompt;
    return `Creative direction: ${brief.trim()} Focus the composition on one clear product promise with restrained typography.`;
  }
  if (node.kind === 'image') return `Image brief: ${node.prompt.trim()} Compose the connected context as a polished still image with one clear focal point. Concept ${suffix}.`;
  if (node.kind === 'audio') return `Audio direction: ${node.prompt.trim()} Define pacing, mood, instrumentation, and the intended emotional finish. Concept ${suffix}.`;
  return `Video treatment: ${node.prompt.trim()} Describe the shots, camera movement, pacing, transitions, final frame, and sound. Concept ${suffix}.`;
}

export async function generateNode(args: {
  node: WorkflowRunNode;
  inputs: WorkflowRunInput[];
  createdAt: string;
}): Promise<CanvasNodeVersion> {
  const { node, inputs, createdAt } = args;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const mode = process.env.GENERATION_MODE ?? (apiKey ? 'claude' : 'deterministic');
  if (mode !== 'claude') {
    return versionFor(node, deterministicValue(node, inputs), createdAt, 'deterministic', 'deterministic-surrogate');
  }
  if (!apiKey) throw ApplicationFailure.nonRetryable('ANTHROPIC_API_KEY is not configured.', 'ClaudeConfigurationError');

  const model = process.env.ANTHROPIC_GENERATION_MODEL ?? DEFAULT_MODEL;
  const cacheDirectory = generationCacheDirectory();
  const cacheKey = createGenerationCacheKey(node, inputs, model);
  const cached = await readCachedGeneration(cacheDirectory, cacheKey);
  if (cached) return versionFor(node, cached, createdAt, 'cache', model);

  const value = await requestClaudeGeneration(apiKey, model, node, inputs);
  await writeCachedGeneration(cacheDirectory, cacheKey, value).catch(() => undefined);
  return versionFor(node, value, createdAt, 'claude', model);
}
