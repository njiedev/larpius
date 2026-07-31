import assert from 'node:assert/strict';
import test from 'node:test';
import type { CreativeEdge, CreativeNode } from './canvas-types';
import { createWorkflowRunRequest } from './workflow-runs';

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
        previewUrl: 'data:image/png,reference',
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
        runnable: false,
        initialOutputs: { image: 'data:image/png,reference' },
      },
      {
        id: 'copy',
        title: 'Copy',
        kind: 'text',
        prompt: 'Write copy',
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
        versions: [{ id: 'v1', createdAt: '2026-07-31T00:00:00.000Z', outputType: 'text', text: 'Warm and minimal', outputs: { text: 'Warm and minimal' } }],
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
  assert.equal(request.nodes.find((node) => node.id === 'outside')?.initialOutputs?.text, 'Warm and minimal');
  assert.equal(request.edges.length, 1);
});
