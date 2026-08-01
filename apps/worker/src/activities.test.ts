import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeImage, generateNode } from './activities.js';

test('keeps a no-cost deterministic mode for local fallback', async () => {
  const previousMode = process.env.GENERATION_MODE;
  process.env.GENERATION_MODE = 'deterministic';
  try {
    const version = await generateNode({
      node: { id: 'image', title: 'Image', kind: 'image', prompt: 'Editorial still', runnable: true },
      inputs: [{ inputName: 'text', sourceNodeId: 'brief', sourceTitle: 'Brief', dataType: 'text', value: 'Warm launch' }],
      createdAt: '2026-08-01T00:00:00.000Z',
    });
    assert.equal(version.outputs.image?.representation, 'text');
    assert.equal(version.generatedBy?.provider, 'deterministic');
  } finally {
    if (previousMode === undefined) delete process.env.GENERATION_MODE;
    else process.env.GENERATION_MODE = previousMode;
  }
});

test('defaults to deterministic generation even when an Anthropic key exists', async () => {
  const previousMode = process.env.GENERATION_MODE;
  const previousKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.GENERATION_MODE;
  process.env.ANTHROPIC_API_KEY = 'demo-key-that-must-not-be-called';
  try {
    const version = await generateNode({
      node: { id: 'text', title: 'Copy', kind: 'text', prompt: 'Write a headline', runnable: true },
      inputs: [],
      createdAt: '2026-08-01T00:00:00.000Z',
    });
    assert.equal(version.generatedBy?.provider, 'deterministic');
  } finally {
    if (previousMode === undefined) delete process.env.GENERATION_MODE;
    else process.env.GENERATION_MODE = previousMode;
    if (previousKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = previousKey;
  }
});

test('reuses a description already attached to uploaded media', async () => {
  await assert.doesNotReject(async () => {
    const result = await analyzeImage({
      artifact: { modality: 'image', representation: 'media', url: 'http://localhost:4000/assets/example.png', description: 'Amber jar on linen', source: 'upload' },
      sourceTitle: 'Product reference',
    });
    assert.deepEqual(result, { description: 'Amber jar on linen', model: 'provided-description', cached: true });
  });
});
