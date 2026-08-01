import assert from 'node:assert/strict';
import test from 'node:test';
import { buildGenerationPrompt } from './claude-generation.js';

test('labels every connected source in the model prompt', () => {
  const prompt = buildGenerationPrompt(
    { id: 'video', title: 'Film', kind: 'video', prompt: 'Make it move', targetModel: 'future-video-model', runnable: true },
    [
      { inputName: 'text', sourceNodeId: 'brief', sourceTitle: 'Creative brief', dataType: 'text', value: 'Quiet luxury' },
      { inputName: 'starting-frame', sourceNodeId: 'image', sourceTitle: 'Hero image', dataType: 'image', value: 'Bottle on marble' },
    ],
  );
  assert.match(prompt, /Intended future media model: future-video-model/);
  assert.match(prompt, /\[text\] Creative brief \(text\)\nQuiet luxury/);
  assert.match(prompt, /\[starting-frame\] Hero image \(image\)\nBottle on marble/);
});
