import assert from 'node:assert/strict';
import test from 'node:test';
import type { CreativeEdge, CreativeNode } from './canvas-types';
import { applyWorkflowRunSnapshot, createNodeWorkflowRunRequest, createWorkflowRunRequest } from './workflow-runs';

test('serializes generation nodes, uploaded assets, and internal edges for Temporal', () => {
  const nodes = [
    {
      id: 'group',
      type: 'group',
      position: { x: 0, y: 0 },
      data: { title: 'Workflow', nodeType: 'group', role: 'group' },
    },
    {
      id: 'asset',
      type: 'image',
      parentId: 'group',
      position: { x: 0, y: 0 },
      data: {
        title: 'Reference',
        nodeType: 'image',
        role: 'asset',
        generationKind: 'image',
        activeVersionId: 'upload',
        versions: [{ id: 'upload', createdAt: '2026-07-31T00:00:00.000Z', outputs: { image: { modality: 'image', representation: 'media', url: 'data:image/png,reference', source: 'upload' } } }],
      },
    },
    {
      id: 'copy',
      type: 'text',
      parentId: 'group',
      position: { x: 0, y: 0 },
      data: {
        title: 'Copy',
        nodeType: 'text',
        role: 'generation',
        generationKind: 'text',
        prompt: 'Write copy',
      },
    },
  ] as CreativeNode[];
  const edges = [
    {
      id: 'edge',
      source: 'asset',
      sourceHandle: 'image',
      target: 'copy',
      targetHandle: 'image',
      data: { dataType: 'image', inputName: 'image' },
    },
  ] as CreativeEdge[];

  assert.deepEqual(createWorkflowRunRequest('group', nodes, edges), {
    groupId: 'group',
    nodes: [
      {
        id: 'asset',
        title: 'Reference',
        kind: 'image',
        prompt: '',
        targetModel: undefined,
        runnable: false,
        initialOutputs: { image: { modality: 'image', representation: 'media', url: 'data:image/png,reference', source: 'upload' } },
      },
      {
        id: 'copy',
        title: 'Copy',
        kind: 'text',
        prompt: 'Write copy',
        targetModel: undefined,
        runnable: true,
        initialOutputs: {},
      },
    ],
    edges: [
      {
        sourceNodeId: 'asset',
        sourceHandle: 'image',
        targetNodeId: 'copy',
        targetHandle: 'image',
        dataType: 'image',
      },
    ],
  });
});

test('includes connected objects outside the group as ready context', () => {
  const nodes = [
    {
      id: 'outside',
      type: 'text',
      position: { x: 0, y: 0 },
      data: {
        title: 'Manual brief',
        nodeType: 'text',
        role: 'generation',
        generationKind: 'text',
        versions: [{ id: 'v1', createdAt: '2026-07-31T00:00:00.000Z', outputs: { text: { modality: 'text', representation: 'text', value: 'Warm and minimal', source: 'deterministic' } } }],
        activeVersionId: 'v1',
      },
    },
    {
      id: 'image',
      type: 'image',
      parentId: 'group',
      position: { x: 0, y: 0 },
      data: { title: 'Key art', nodeType: 'image', role: 'generation', generationKind: 'image', prompt: 'Create art' },
    },
  ] as CreativeNode[];
  const edges = [{
    id: 'edge',
    source: 'outside',
    sourceHandle: 'text',
    target: 'image',
    targetHandle: 'text',
    data: { dataType: 'text', inputName: 'text' },
  }] as CreativeEdge[];

  const request = createWorkflowRunRequest('group', nodes, edges);
  assert.equal(request.nodes.find((node) => node.id === 'outside')?.runnable, false);
  assert.deepEqual(request.nodes.find((node) => node.id === 'outside')?.initialOutputs?.text, { modality: 'text', representation: 'text', value: 'Warm and minimal', source: 'deterministic' });
  assert.equal(request.edges.length, 1);
});

test('runs one object while treating its direct inputs as finished context', () => {
  const nodes = [
    {
      id: 'brief',
      type: 'text',
      position: { x: 0, y: 0 },
      data: {
        title: 'Brief',
        nodeType: 'text',
        role: 'generation',
        generationKind: 'text',
        versions: [{ id: 'brief-v1', createdAt: '2026-08-01T00:00:00.000Z', outputs: { text: { modality: 'text', representation: 'text', value: 'Warm launch', source: 'claude' } } }],
        activeVersionId: 'brief-v1',
      },
    },
    {
      id: 'image',
      type: 'image',
      position: { x: 0, y: 0 },
      data: { title: 'Key art', nodeType: 'image', role: 'generation', generationKind: 'image', prompt: 'Create the image' },
    },
    {
      id: 'unrelated',
      type: 'audio',
      position: { x: 0, y: 0 },
      data: { title: 'Music', nodeType: 'audio', role: 'generation', generationKind: 'audio' },
    },
  ] as CreativeNode[];
  const edges = [{
    id: 'brief-to-image',
    source: 'brief',
    sourceHandle: 'text',
    target: 'image',
    targetHandle: 'text',
    data: { dataType: 'text', inputName: 'text' },
  }] as CreativeEdge[];

  const request = createNodeWorkflowRunRequest('image', nodes, edges);
  assert.equal(request.groupId, 'single:image');
  assert.deepEqual(request.nodes.map(({ id, runnable }) => ({ id, runnable })), [
    { id: 'brief', runnable: false },
    { id: 'image', runnable: true },
  ]);
  assert.equal(request.edges.length, 1);
  assert.deepEqual(request.nodes[0]?.initialOutputs?.text, { modality: 'text', representation: 'text', value: 'Warm launch', source: 'claude' });
});

test('applies a finished version and image analysis without replacing the upload', () => {
  const nodes = [
    {
      id: 'reference',
      type: 'image',
      position: { x: 0, y: 0 },
      data: {
        title: 'Reference',
        nodeType: 'image',
        role: 'asset',
        generationKind: 'image',
        versions: [{ id: 'upload', createdAt: '2026-08-01T00:00:00.000Z', outputs: { image: { modality: 'image', representation: 'media', url: 'http://localhost:4000/assets/file.jpg', source: 'upload' } } }],
        activeVersionId: 'upload',
      },
    },
    {
      id: 'copy',
      type: 'text',
      position: { x: 0, y: 0 },
      data: { title: 'Copy', nodeType: 'text', role: 'generation', generationKind: 'text', status: 'running', versions: [] },
    },
  ] as CreativeNode[];

  const updated = applyWorkflowRunSnapshot(nodes, {
    status: 'finished',
    assetAnalyses: { reference: { description: 'Amber jar on linen', model: 'claude', cached: false } },
    nodes: { copy: { status: 'finished', version: { id: 'copy-v1', createdAt: '2026-08-01T00:01:00.000Z', outputs: { text: { modality: 'text', representation: 'text', value: 'Glow softly.', source: 'claude' } } } } },
  });

  const image = updated[0]?.data.versions?.[0]?.outputs.image;
  assert.equal(image?.representation, 'media');
  assert.equal(image?.representation === 'media' ? image.url : undefined, 'http://localhost:4000/assets/file.jpg');
  assert.equal(image?.representation === 'media' ? image.description : undefined, 'Amber jar on linen');
  assert.equal(updated[1]?.data.activeVersionId, 'copy-v1');
});
