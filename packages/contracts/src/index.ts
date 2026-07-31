export const CANVAS_NODE_TYPES = ['file', 'text', 'image', 'video', 'audio', 'group'] as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[number];

export const CANVAS_DATA_TYPES = ['file', 'text', 'image', 'video', 'audio'] as const;
export type CanvasDataType = (typeof CANVAS_DATA_TYPES)[number];

export type CanvasNodeStatus = 'idle' | 'queued' | 'running' | 'finished' | 'failed';

export type CanvasNodeRole = 'asset' | 'generation' | 'group';
export type GenerationKind = 'text' | 'image' | 'video' | 'audio';

export type CanvasNodeVersion = {
  id: string;
  createdAt: string;
  outputType: CanvasDataType;
  text?: string;
  previewUrl?: string;
  outputs?: Partial<Record<CanvasDataType, string>>;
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
  previewUrl?: string;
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

export type WorkflowPlanRequest = {
  prompt: string;
  attachment?: { name: string; mediaType: string };
};
