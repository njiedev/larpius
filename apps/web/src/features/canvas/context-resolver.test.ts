import assert from "node:assert/strict";
import test from "node:test";
import { resolveNodeInputs } from "./context-resolver";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const nodes: CreativeNode[] = [
  { id: "brief", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "asset", title: "Brief", text: "Warm launch" } },
  { id: "analysis", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Analysis", activeVersionId: "v2", versions: [
    { id: "v1", createdAt: "1", outputType: "text", text: "Old direction" },
    { id: "v2", createdAt: "2", outputType: "text", text: "Active direction" },
  ] } },
  { id: "image", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } },
];

const edges: CreativeEdge[] = [
  { id: "e1", source: "analysis", sourceHandle: "output", target: "image", targetHandle: "prompt", data: { dataType: "text", inputName: "prompt" } },
];

test("resolves the active upstream version into its named input", () => {
  assert.deepEqual(resolveNodeInputs("image", nodes, edges), [{ inputName: "prompt", sourceNodeId: "analysis", sourceTitle: "Analysis", dataType: "text", value: "Active direction", versionId: "v2" }]);
});

test("falls back to editable asset content and changes when it changes", () => {
  const briefEdge: CreativeEdge = { id: "e2", source: "brief", sourceHandle: "output", target: "analysis", targetHandle: "prompt", data: { dataType: "text", inputName: "prompt" } };
  assert.equal(resolveNodeInputs("analysis", nodes, [briefEdge])[0]?.value, "Warm launch");
  const edited = nodes.map((node) => node.id === "brief" ? { ...node, data: { ...node.data, text: "Cool relaunch" } } : node);
  assert.equal(resolveNodeInputs("analysis", edited, [briefEdge])[0]?.value, "Cool relaunch");
});
