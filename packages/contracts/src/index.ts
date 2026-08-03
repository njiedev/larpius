export const CANVAS_NODE_TYPES = ['file', 'text', 'image', 'video', 'audio', 'group'] as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[number];

export const CANVAS_DATA_TYPES = ['file', 'text', 'image', 'video', 'audio'] as const;
export type CanvasDataType = (typeof CANVAS_DATA_TYPES)[number];

export type CanvasNodeStatus = 'idle' | 'queued' | 'running' | 'finished' | 'failed' | 'cancelled';

export type CanvasNodeRole = 'asset' | 'generation' | 'group';
export type GenerationKind = 'text' | 'image' | 'video' | 'audio';

export type ArtifactSource = 'deterministic' | 'claude' | 'upload' | 'upload-analysis' | 'cache';

export type CreativeTextArtifact = {
  modality: CanvasDataType;
  representation: 'text';
  value: string;
  source: ArtifactSource;
};

export type CreativeMediaArtifact = {
  modality: CanvasDataType;
  representation: 'media';
  url: string;
  mimeType?: string;
  source: ArtifactSource;
  assetId?: string;
  description?: string;
};

export type CreativeArtifact = CreativeTextArtifact | CreativeMediaArtifact;

export type CanvasNodeVersion = {
  id: string;
  createdAt: string;
  outputs: Partial<Record<CanvasDataType, CreativeArtifact>>;
  generatedBy?: {
    provider: 'anthropic' | 'deterministic' | 'upload';
    model: string;
    cached?: boolean;
    attempt?: number;
    latencyMs?: number;
  };
};

export type CanvasHandle = {
  id: string;
  direction: 'input' | 'output';
  accepts: CanvasDataType[];
  required?: boolean;
  multiple?: boolean;
};

export type CanvasNodeData = {
  title: string;
  nodeType: CanvasNodeType;
  role?: CanvasNodeRole;
  generationKind?: GenerationKind;
  status?: CanvasNodeStatus;
  text?: string;
  prompt?: string;
  filename?: string;
  mediaType?: string;
  accent?: string;
  model?: string;
  versions?: CanvasNodeVersion[];
  activeVersionId?: string;
};

export type CanvasEdge = {
  id: string;
  sourceNodeId: string;
  sourceHandle: string;
  targetNodeId: string;
  targetHandle: string;
  dataType: CanvasDataType;
};

export type RunStatus = 'queued' | 'running' | 'finished' | 'failed' | 'cancelled';

export type WorkflowPlanNode = {
  id: string;
  kind: GenerationKind;
  title: string;
  prompt: string;
  model: string;
};

export type WorkflowPlanEdge = {
  sourceNodeId: string;
  sourceHandle: string;
  targetNodeId: string;
  targetHandle: string;
};

export type WorkflowPlan = {
  notes: string[];
  nodes: WorkflowPlanNode[];
  edges: WorkflowPlanEdge[];
};

export type ClarificationQuestion = {
  id: string;
  prompt: string;
  options: string[];
  allowCustom: boolean;
};

export type ClarificationRequest = {
  type: 'clarification';
  questions: ClarificationQuestion[];
};

export type ClarificationAnswer = {
  questionId: string;
  value?: string;
  skipped?: boolean;
};

export type WorkflowPlanRequest = {
  prompt: string;
  attachment?: { name: string; mediaType: string };
  clarification?: {
    questions: ClarificationQuestion[];
    answers: ClarificationAnswer[];
  };
};

export type WorkflowRevisionRequest = {
  prompt: string;
  currentPlan: WorkflowPlan;
};

export type WorkflowRunInput = {
  inputName: string;
  sourceNodeId: string;
  sourceTitle: string;
  dataType: CanvasDataType;
  value: string;
  versionId?: string;
};

export type WorkflowRunNode = {
  id: string;
  title: string;
  kind: GenerationKind;
  prompt: string;
  targetModel?: string;
  runnable: boolean;
  initialOutputs?: Partial<Record<CanvasDataType, CreativeArtifact>>;
};

export type WorkflowRunEdge = {
  sourceNodeId: string;
  sourceHandle: string;
  targetNodeId: string;
  targetHandle: string;
  dataType: CanvasDataType;
};

export type WorkflowRunRequest = {
  groupId: string;
  nodes: WorkflowRunNode[];
  edges: WorkflowRunEdge[];
};

export type WorkflowRunNodeState = {
  status: CanvasNodeStatus;
  version?: CanvasNodeVersion;
  error?: string;
};

export type WorkflowRunSnapshot = {
  status: RunStatus;
  nodes: Record<string, WorkflowRunNodeState>;
  assetAnalyses?: Record<string, ImageAnalysisResult>;
  evidence?: WorkflowRunEvidence;
  error?: string;
};

export type WorkflowRunEvidence = {
  engine: 'temporal';
  workflowId: string;
  traceSessionId: string;
  startedAt: string;
  completedAt?: string;
  currentBatch: number;
  totalBatches: number;
  batches: string[][];
  runningNodeIds: string[];
};

export type WorkflowRunStarted = {
  runId: string;
};

export type ImageAnalysisResult = {
  description: string;
  model: string;
  cached: boolean;
};

export type AssetUploadRequest = {
  name: string;
  mediaType: string;
  dataUrl: string;
};

export type AssetUploadResult = {
  id: string;
  mediaType: string;
  path: string;
};
