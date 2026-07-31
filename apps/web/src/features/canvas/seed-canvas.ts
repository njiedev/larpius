import type { CreativeEdge, CreativeNode } from "./canvas-types";

export const INITIAL_NODES: CreativeNode[] = [
  { id: "product-shot", type: "image", position: { x: 60, y: 330 }, initialWidth: 250, initialHeight: 189, data: { nodeType: "image", role: "asset", title: "Product image", prompt: "Select this node to upload an image", status: "idle" } },
  { id: "creative-brief", type: "text", position: { x: 60, y: 100 }, initialWidth: 250, initialHeight: 141, data: { nodeType: "text", role: "asset", title: "Creative brief", text: "Create a warm editorial launch image that makes the product feel precise and approachable.", status: "finished" } },
];

export const INITIAL_EDGES: CreativeEdge[] = [];
