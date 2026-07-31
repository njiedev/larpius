import assert from "node:assert/strict";
import test from "node:test";
import { resolveNodeInputs } from "./context-resolver";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const nodes: CreativeNode[] = [
  { id: "brief", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Brief", text: "Warm launch" } },
  { id: "analysis", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Analysis", activeVersionId: "v2", versions: [
    { id: "v1", createdAt: "1", outputType: "text", text: "Old direction" },
    { id: "v2", createdAt: "2", outputType: "text", text: "Active direction" },
  ] } },
  { id: "image", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } },
];

const edges: CreativeEdge[] = [
  { id: "e1", source: "analysis", sourceHandle: "text", target: "image", targetHandle: "text", data: { dataType: "text", inputName: "text" } },
];

test("resolves the active upstream version into its named input", () => {
  assert.deepEqual(resolveNodeInputs("image", nodes, edges), [{ inputName: "text", sourceNodeId: "analysis", sourceTitle: "Analysis", dataType: "text", value: "Active direction", versionId: "v2" }]);
});

test("falls back to editable asset content and changes when it changes", () => {
  const briefEdge: CreativeEdge = { id: "e2", source: "brief", sourceHandle: "text", target: "analysis", targetHandle: "text", data: { dataType: "text", inputName: "text" } };
  assert.equal(resolveNodeInputs("analysis", nodes, [briefEdge])[0]?.value, "Warm launch");
  const edited = nodes.map((node) => node.id === "brief" ? { ...node, data: { ...node.data, text: "Cool relaunch" } } : node);
  assert.equal(resolveNodeInputs("analysis", edited, [briefEdge])[0]?.value, "Cool relaunch");
});

test("resolves a selected typed output from a multi-output video object", () => {
  const video: CreativeNode = { id: "video", type: "video", position: { x: 0, y: 0 }, data: { nodeType: "video", role: "generation", generationKind: "video", title: "Video", activeVersionId: "v1", versions: [{ id: "v1", createdAt: "1", outputType: "video", outputs: { video: "video-value", image: "last-frame-value", audio: "audio-value" } }] } };
  const target: CreativeNode = { id: "target", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } };
  const edge: CreativeEdge = { id: "frame", source: "video", sourceHandle: "last-frame", target: "target", targetHandle: "image", data: { dataType: "image", inputName: "image" } };
  assert.equal(resolveNodeInputs("target", [video, target], [edge])[0]?.value, "last-frame-value");
});
