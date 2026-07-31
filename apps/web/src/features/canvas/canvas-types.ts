import type { CanvasNodeData, CanvasNodeType } from "@larpius/contracts";
import type { Edge, Node } from "@xyflow/react";

export type CreativeNode = Node<CanvasNodeData, CanvasNodeType>;
export type CreativeEdgeData = { dataType: "file" | "text" | "image" };
export type CreativeEdge = Edge<CreativeEdgeData>;
