export const CANVAS_NODE_TYPES = ['file', 'text', 'image', 'group'] as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[number];

export const CANVAS_DATA_TYPES = ['file', 'text', 'image'] as const;
export type CanvasDataType = (typeof CANVAS_DATA_TYPES)[number];

export type CanvasNodeStatus = 'idle' | 'queued' | 'running' | 'finished' | 'failed';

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
  status?: CanvasNodeStatus;
  text?: string;
  prompt?: string;
  filename?: string;
  mediaType?: string;
  previewUrl?: string;
  accent?: string;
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
