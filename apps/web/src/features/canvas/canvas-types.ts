import type { CanvasDataType, CanvasNodeData, CanvasNodeType } from "@larpius/contracts";
import type { Edge, Node } from "@xyflow/react";

export type CreativeNode = Node<CanvasNodeData, CanvasNodeType>;
export type CreativeEdgeData = { dataType: CanvasDataType; inputName: string };
export type CreativeEdge = Edge<CreativeEdgeData>;
