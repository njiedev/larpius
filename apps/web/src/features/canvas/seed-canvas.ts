import type { CreativeEdge, CreativeNode } from "./canvas-types";

export const INITIAL_NODES: CreativeNode[] = [
  { id: "brand-guide", type: "file", position: { x: 80, y: 115 }, initialWidth: 250, initialHeight: 130, data: { nodeType: "file", title: "Brand guide", filename: "larpius-brand-notes.pdf", mediaType: "PDF · 2.4 MB", status: "finished" } },
  { id: "product-shot", type: "image", position: { x: 80, y: 350 }, initialWidth: 250, initialHeight: 189, data: { nodeType: "image", title: "Product shot", prompt: "Source image · ready for a new campaign", status: "finished" } },
  { id: "creative-brief", type: "text", position: { x: 440, y: 205 }, initialWidth: 250, initialHeight: 141, data: { nodeType: "text", title: "Creative brief", text: "Find the product promise, audience, and three distinct campaign directions.", status: "idle" } },
  { id: "concepts", type: "group", position: { x: 785, y: 85 }, initialWidth: 350, initialHeight: 470, style: { width: 350, height: 470 }, data: { nodeType: "group", title: "Campaign concepts", accent: "coral" } },
  ...["Quiet confidence", "Oddly satisfying", "Made to move"].map((title, index): CreativeNode => ({ id: `concept-${index + 1}`, type: "image", position: { x: 825, y: 155 + index * 125 }, initialWidth: 250, initialHeight: 172, data: { nodeType: "image", title, prompt: "Waiting for the creative brief", status: "queued" } })),
];

export const INITIAL_EDGES: CreativeEdge[] = [
  { id: "brand-to-brief", source: "brand-guide", sourceHandle: "output", target: "creative-brief", targetHandle: "input", type: "dataFlow", data: { dataType: "file" } },
  { id: "product-to-brief", source: "product-shot", sourceHandle: "output", target: "creative-brief", targetHandle: "input", type: "dataFlow", data: { dataType: "image" } },
  ...[1, 2, 3].map((index): CreativeEdge => ({ id: `brief-to-concept-${index}`, source: "creative-brief", sourceHandle: "output", target: `concept-${index}`, targetHandle: "input", type: "dataFlow", data: { dataType: "text" } })),
];
