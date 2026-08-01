import assert from 'node:assert/strict';
import test from 'node:test';
import { generateNode } from './activities.js';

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
