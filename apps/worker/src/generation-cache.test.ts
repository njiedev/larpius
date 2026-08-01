import assert from 'node:assert/strict';
import test from 'node:test';
import type { WorkflowRunInput, WorkflowRunNode } from '@larpius/contracts';
import { createGenerationCacheKey, createImageAnalysisCacheKey } from './generation-cache.js';

const node: WorkflowRunNode = {
  id: 'image',
  title: 'Key art',
  kind: 'image',
  prompt: 'Create a warm campaign image',
  targetModel: 'future-image-model',
  runnable: true,
};
const inputs: WorkflowRunInput[] = [
  { inputName: 'image', sourceNodeId: 'reference', sourceTitle: 'Reference', dataType: 'image', value: 'Amber jar on linen' },
  { inputName: 'text', sourceNodeId: 'brief', sourceTitle: 'Brief', dataType: 'text', value: 'Warm and handmade' },
];

test('uses the same cache key when connected inputs arrive in another order', () => {
  assert.equal(
    createGenerationCacheKey(node, inputs, 'claude-test'),
    createGenerationCacheKey(node, [...inputs].reverse(), 'claude-test'),
  );
});

test('keys image analysis by the actual file contents', () => {
  assert.equal(
    createImageAnalysisCacheKey(new Uint8Array([1, 2, 3]), 'claude-test'),
    createImageAnalysisCacheKey(new Uint8Array([1, 2, 3]), 'claude-test'),
  );
  assert.notEqual(
    createImageAnalysisCacheKey(new Uint8Array([1, 2, 3]), 'claude-test'),
    createImageAnalysisCacheKey(new Uint8Array([1, 2, 4]), 'claude-test'),
  );
});

test('changes the cache key when upstream context changes', () => {
  const changed = inputs.map((input) => input.sourceNodeId === 'brief' ? { ...input, value: 'Cool and metallic' } : input);
  assert.notEqual(
    createGenerationCacheKey(node, inputs, 'claude-test'),
    createGenerationCacheKey(node, changed, 'claude-test'),
  );
});
