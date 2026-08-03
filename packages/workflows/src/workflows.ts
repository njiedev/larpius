import type {
  CanvasNodeVersion,
  CreativeArtifact,
  CreativeMediaArtifact,
  ImageAnalysisResult,
  WorkflowRunInput,
  WorkflowRunNode,
  WorkflowRunRequest,
  WorkflowRunSnapshot,
} from '@larpius/contracts';
import {
  defineQuery,
  isCancellation,
  proxyActivities,
  setHandler,
  workflowInfo,
} from '@temporalio/workflow';

type GenerationActivities = {
  generateNode(args: {
    node: WorkflowRunNode;
    inputs: WorkflowRunInput[];
    createdAt: string;
    traceSessionId: string;
    temporalWorkflowId: string;
  }): Promise<CanvasNodeVersion>;
  analyzeImage(args: {
    artifact: CreativeMediaArtifact;
    sourceTitle: string;
    traceSessionId: string;
    temporalWorkflowId: string;
  }): Promise<ImageAnalysisResult>;
};

const { analyzeImage, generateNode } = proxyActivities<GenerationActivities>({
  startToCloseTimeout: '45 seconds',
  retry: { maximumAttempts: 2 },
});

export const workflowRunStateQuery = defineQuery<WorkflowRunSnapshot>('workflowRunState');

function executionBatches(request: WorkflowRunRequest): string[][] {
  const taskIds = request.nodes.filter((node) => node.runnable).map((node) => node.id);
  const taskSet = new Set(taskIds);
  const dependencies = new Map(taskIds.map((id) => [id, new Set<string>()]));

  for (const edge of request.edges) {
    if (taskSet.has(edge.sourceNodeId) && taskSet.has(edge.targetNodeId)) {
      dependencies.get(edge.targetNodeId)?.add(edge.sourceNodeId);
    }
  }

  const remaining = new Set(taskIds);
  const completed = new Set<string>();
  const batches: string[][] = [];
  while (remaining.size) {
    const batch = taskIds.filter(
      (id) => remaining.has(id) && [...(dependencies.get(id) ?? [])].every((dependency) => completed.has(dependency)),
    );
    if (!batch.length) throw new Error('Workflow group contains a circular dependency.');
    batches.push(batch);
    for (const id of batch) {
      remaining.delete(id);
      completed.add(id);
    }
  }
  return batches;
}

function artifactValue(artifact: CreativeArtifact | undefined): string {
  if (!artifact) return '';
  return artifact.representation === 'text' ? artifact.value : artifact.description ?? artifact.url;
}

function outputFor(version: CanvasNodeVersion, dataType: WorkflowRunInput['dataType']): string {
  return artifactValue(version.outputs[dataType]);
}

export async function runCreativeWorkflow(request: WorkflowRunRequest): Promise<WorkflowRunSnapshot> {
  const temporalWorkflowId = workflowInfo().workflowId;
  const state: WorkflowRunSnapshot = {
    status: 'queued',
    assetAnalyses: {},
    nodes: Object.fromEntries(
      request.nodes.filter((node) => node.runnable).map((node) => [node.id, { status: 'queued' as const }]),
    ),
    evidence: {
      engine: 'temporal',
      workflowId: temporalWorkflowId,
      traceSessionId: request.groupId,
      startedAt: new Date().toISOString(),
      currentBatch: 0,
      totalBatches: 0,
      batches: [],
      runningNodeIds: [],
    },
  };
  setHandler(workflowRunStateQuery, () => state);

  try {
    const batches = executionBatches(request);
    state.evidence!.totalBatches = batches.length;
    state.evidence!.batches = batches;
    const versions = new Map<string, CanvasNodeVersion>();
    state.status = 'running';

    for (const [batchIndex, batch] of batches.entries()) {
      state.evidence!.currentBatch = batchIndex + 1;
      state.evidence!.runningNodeIds = [...batch];
      const batchIds = new Set(batch);
      const pendingAnalyses = new Map<string, { artifact: CreativeMediaArtifact; sourceTitle: string }>();
      for (const edge of request.edges) {
        if (!batchIds.has(edge.targetNodeId) || state.assetAnalyses?.[edge.sourceNodeId]) continue;
        const source = request.nodes.find((candidate) => candidate.id === edge.sourceNodeId);
        const artifact = versions.get(edge.sourceNodeId)?.outputs[edge.dataType] ?? source?.initialOutputs?.[edge.dataType];
        if (artifact?.representation === 'media' && artifact.modality === 'image' && !artifact.description) {
          pendingAnalyses.set(edge.sourceNodeId, { artifact, sourceTitle: source?.title ?? edge.sourceNodeId });
        }
      }
      await Promise.all([...pendingAnalyses].map(async ([sourceNodeId, analysis]) => {
        const result = await analyzeImage({
          ...analysis,
          traceSessionId: request.groupId,
          temporalWorkflowId,
        });
        state.assetAnalyses![sourceNodeId] = result;
      }));

      for (const nodeId of batch) state.nodes[nodeId] = { status: 'running' };
      await Promise.all(
        batch.map(async (nodeId) => {
          const node = request.nodes.find((candidate) => candidate.id === nodeId);
          if (!node) throw new Error(`Missing workflow node ${nodeId}.`);
          const inputs = request.edges
            .filter((edge) => edge.targetNodeId === nodeId)
            .map((edge) => {
              const source = request.nodes.find((candidate) => candidate.id === edge.sourceNodeId);
              const version = versions.get(edge.sourceNodeId);
              const artifact = version?.outputs[edge.dataType] ?? source?.initialOutputs?.[edge.dataType];
              const analyzedDescription = artifact?.representation === 'media' && artifact.modality === 'image'
                ? state.assetAnalyses?.[edge.sourceNodeId]?.description
                : undefined;
              return {
                inputName: edge.targetHandle,
                sourceNodeId: edge.sourceNodeId,
                sourceTitle: source?.title ?? edge.sourceNodeId,
                dataType: edge.dataType,
                value: analyzedDescription ?? (version ? outputFor(version, edge.dataType) : artifactValue(artifact)),
                versionId: version?.id,
              } satisfies WorkflowRunInput;
            });
          const version = await generateNode({
            node,
            inputs,
            createdAt: new Date().toISOString(),
            traceSessionId: request.groupId,
            temporalWorkflowId,
          });
          versions.set(nodeId, version);
          state.nodes[nodeId] = { status: 'finished', version };
        }),
      );
    }

    state.status = 'finished';
    state.evidence!.runningNodeIds = [];
    state.evidence!.completedAt = new Date().toISOString();
  } catch (error) {
    state.evidence!.runningNodeIds = [];
    state.evidence!.completedAt = new Date().toISOString();
    if (isCancellation(error)) {
      state.status = 'cancelled';
      for (const [nodeId, nodeState] of Object.entries(state.nodes)) {
        if (nodeState.status === 'queued' || nodeState.status === 'running') {
          state.nodes[nodeId] = { status: 'cancelled' };
        }
      }
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Workflow execution failed.';
    state.status = 'failed';
    state.error = message;
    for (const [nodeId, nodeState] of Object.entries(state.nodes)) {
      if (nodeState.status === 'queued' || nodeState.status === 'running') {
        state.nodes[nodeId] = { status: 'failed', error: message };
      }
    }
  }
  return state;
}
