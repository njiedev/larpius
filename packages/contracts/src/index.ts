export const CANVAS_NODE_TYPES = ['file', 'text', 'image'] as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[number];

export type RunStatus = 'queued' | 'running' | 'finished' | 'failed' | 'cancelled';
