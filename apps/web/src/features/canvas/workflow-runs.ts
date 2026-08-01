import type {
  AssetUploadRequest,
  AssetUploadResult,
  CanvasNodeVersion,
  WorkflowRunRequest,
  WorkflowRunSnapshot,
  WorkflowRunStarted,
} from '@larpius/contracts';
import { resolveNodeOutput } from './context-resolver';
import type { CreativeEdge, CreativeNode } from './canvas-types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function uploadImageAsset(
  request: AssetUploadRequest,
  signal?: AbortSignal,
): Promise<AssetUploadResult & { url: string }> {
  const result = await jsonResponse<AssetUploadResult>(
    await fetch(`${API_URL}/assets`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }),
  );
  return { ...result, url: `${API_URL}${result.path}` };
}

export function createWorkflowRunRequest(
  groupId: string,
  nodes: CreativeNode[],
  edges: CreativeEdge[],
): WorkflowRunRequest {
  const members = nodes.filter((node) => node.parentId === groupId && node.data.generationKind);
  const memberIds = new Set(members.map((node) => node.id));
  const contextSourceIds = new Set(
    edges.filter((edge) => memberIds.has(edge.target)).map((edge) => edge.source),
  );
  const includedNodes = nodes.filter(
    (node) => node.data.generationKind && (memberIds.has(node.id) || contextSourceIds.has(node.id)),
  );
  const includedIds = new Set(includedNodes.map((node) => node.id));
  return {
    groupId,
    nodes: includedNodes.map((node) => {
      const outputs: CanvasNodeVersion['outputs'] = {};
      for (const type of ['text', 'image', 'video', 'audio'] as const) {
        const output = resolveNodeOutput(node, type);
        if (output.dataType === type && output.artifact) outputs[type] = output.artifact;
      }
      return {
        id: node.id,
        title: node.data.title,
        kind: node.data.generationKind!,
        prompt: node.data.prompt ?? '',
        targetModel: node.data.model,
        runnable: memberIds.has(node.id) && node.data.role === 'generation',
        initialOutputs: outputs,
      };
    }),
    edges: edges
      .filter((edge) => includedIds.has(edge.source) && memberIds.has(edge.target))
      .map((edge) => ({
        sourceNodeId: edge.source,
        sourceHandle: edge.sourceHandle ?? edge.data?.dataType ?? 'text',
        targetNodeId: edge.target,
        targetHandle: edge.targetHandle ?? edge.data?.inputName ?? 'text',
        dataType: edge.data?.dataType ?? 'text',
      })),
  };
}

async function jsonResponse<T>(response: Response): Promise<T> {
  const result = (await response.json()) as T | { message?: string };
  if (!response.ok) {
    const message = 'message' in (result as object) ? (result as { message?: string }).message : undefined;
    throw new Error(message ?? 'Workflow service request failed.');
  }
  return result as T;
}

export async function startWorkflowRun(request: WorkflowRunRequest): Promise<WorkflowRunStarted> {
  return jsonResponse<WorkflowRunStarted>(
    await fetch(`${API_URL}/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }),
  );
}

export async function getWorkflowRun(runId: string): Promise<WorkflowRunSnapshot> {
  return jsonResponse<WorkflowRunSnapshot>(await fetch(`${API_URL}/runs/${encodeURIComponent(runId)}`));
}

export async function cancelWorkflowRun(runId: string): Promise<void> {
  const response = await fetch(`${API_URL}/runs/${encodeURIComponent(runId)}/cancel`, { method: 'POST' });
  if (!response.ok) throw new Error('Could not cancel workflow run.');
}
