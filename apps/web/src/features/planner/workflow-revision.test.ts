import assert from "node:assert/strict";
import test from "node:test";
import type { WorkflowPlan } from "@larpius/contracts";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { applyWorkflowRevision, currentWorkflowPlan } from "./workflow-revision";

const nodes: CreativeNode[] = [
  { id: "group", type: "group", position: { x: 0, y: 0 }, data: { nodeType: "group", role: "group", title: "Agent workflow", status: "idle" } },
  { id: "direction", type: "text", parentId: "group", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Direction", prompt: "Write direction", model: "claude", status: "finished", versions: [{ id: "v1", createdAt: "2026-01-01T00:00:00Z", outputs: {} }], activeVersionId: "v1" } },
  { id: "image", type: "image", parentId: "group", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image", prompt: "Make image", model: "flux", versions: [] } },
  { id: "asset", type: "image", parentId: "group", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "asset", generationKind: "image", title: "Reference", versions: [] } },
];
const edges: CreativeEdge[] = [
  { id: "e1", source: "direction", sourceHandle: "text", target: "image", targetHandle: "text", data: { dataType: "text", inputName: "text" } },
  { id: "e2", source: "asset", sourceHandle: "image", target: "image", targetHandle: "image", data: { dataType: "image", inputName: "image" } },
];

test("serializes only editable generation members", () => {
  const plan = currentWorkflowPlan("group", nodes, edges, []);
  assert.deepEqual(plan.nodes.map((node) => node.id), ["direction", "image"]);
  assert.equal(plan.edges.length, 1);
});

test("preserves retained versions and asset context while adding nodes", () => {
  const plan: WorkflowPlan = { notes: ["Add a headline."], nodes: [
    { id: "direction", kind: "text", title: "Direction", prompt: "Make it warmer", model: "claude" },
    { id: "headline", kind: "text", title: "Headline", prompt: "Write headline", model: "claude" },
    { id: "image", kind: "image", title: "Image", prompt: "Make image", model: "flux" },
  ], edges: [
    { sourceNodeId: "direction", sourceHandle: "text", targetNodeId: "headline", targetHandle: "text" },
    { sourceNodeId: "headline", sourceHandle: "text", targetNodeId: "image", targetHandle: "text" },
  ] };
  let id = 0;
  const revised = applyWorkflowRevision({ groupId: "group", plan, nodes, edges, createId: () => `new-${++id}` });
  assert.equal(revised.nodes.find((node) => node.id === "direction")?.data.activeVersionId, "v1");
  assert.ok(revised.nodes.some((node) => node.id === "new-1" && node.data.title === "Headline"));
  assert.ok(revised.edges.some((edge) => edge.source === "asset" && edge.target === "image"));
  assert.equal(revised.edges.filter((edge) => edge.source === "direction").length, 1);
});
