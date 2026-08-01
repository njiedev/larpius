import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { WorkflowRunInput, WorkflowRunNode } from '@larpius/contracts';

export const GENERATION_PROMPT_VERSION = 1;
export const IMAGE_ANALYSIS_PROMPT_VERSION = 1;

export function createGenerationCacheKey(
  node: WorkflowRunNode,
  inputs: WorkflowRunInput[],
  model: string,
): string {
  const normalizedInputs = [...inputs]
    .sort((left, right) => `${left.inputName}|${left.sourceNodeId}|${left.dataType}`.localeCompare(`${right.inputName}|${right.sourceNodeId}|${right.dataType}`))
    .map(({ inputName, sourceNodeId, sourceTitle, dataType, value }) => ({ inputName, sourceNodeId, sourceTitle, dataType, value }));
  return createHash('sha256').update(JSON.stringify({
    version: GENERATION_PROMPT_VERSION,
    model,
    kind: node.kind,
    prompt: node.prompt.trim(),
    targetModel: node.targetModel ?? null,
    inputs: normalizedInputs,
  })).digest('hex');
}

export function createImageAnalysisCacheKey(bytes: Uint8Array, model: string): string {
  return createHash('sha256')
    .update(`image-analysis:${IMAGE_ANALYSIS_PROMPT_VERSION}:${model}:`)
    .update(bytes)
    .digest('hex');
}

export function generationCacheDirectory(): string {
  return path.resolve(process.env.GENERATION_CACHE_DIR ?? path.join(process.cwd(), '.local', 'generation-cache'));
}

export async function readCachedGeneration(directory: string, key: string): Promise<string | undefined> {
  try {
    const parsed = JSON.parse(await readFile(path.join(directory, `${key}.json`), 'utf8')) as unknown;
    return parsed && typeof parsed === 'object' && 'value' in parsed && typeof parsed.value === 'string' ? parsed.value : undefined;
  } catch {
    return undefined;
  }
}

export async function writeCachedGeneration(directory: string, key: string, value: string): Promise<void> {
  await mkdir(directory, { recursive: true });
  const destination = path.join(directory, `${key}.json`);
  const temporary = path.join(directory, `${key}.${randomUUID()}.tmp`);
  await writeFile(temporary, `${JSON.stringify({ value }, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await rename(temporary, destination);
}
