import assert from "node:assert/strict";
import test from "node:test";
import { parseWorkflowPlan, parseWorkflowPlanWithRepair } from "./workflow-plan";

const valid = { notes: ["Create direction, then a key frame."], nodes: [
  { id: "direction", kind: "text", title: "Direction", prompt: "Write a visual direction.", model: "text-model" },
  { id: "frame", kind: "image", title: "Key frame", prompt: "Create the key frame.", model: "image-model" },
], edges: [{ sourceNodeId: "direction", sourceHandle: "text", targetNodeId: "frame", targetHandle: "text" }] };

test("accepts a valid typed workflow plan", () => assert.deepEqual(parseWorkflowPlan(valid), valid));
test("rejects incompatible ports", () => assert.throws(() => parseWorkflowPlan({ ...valid, edges: [{ sourceNodeId: "frame", sourceHandle: "image", targetNodeId: "direction", targetHandle: "text" }] }), /incompatible/));
test("allows multiple sources into one named input", () => {
  const plan = { notes: ["Combine two directions."], nodes: [
    ...valid.nodes,
    { id: "direction-two", kind: "text", title: "Direction two", prompt: "Write another direction.", model: "text-model" },
  ], edges: [
    ...valid.edges,
    { sourceNodeId: "direction-two", sourceHandle: "text", targetNodeId: "frame", targetHandle: "text" },
  ] };
  assert.deepEqual(parseWorkflowPlan(plan), plan);
});
test("rejects exact duplicate connections", () => assert.throws(() => parseWorkflowPlan({ ...valid, edges: [...valid.edges, ...valid.edges] }), /duplicated connection/));
test("rejects cycles", () => assert.throws(() => parseWorkflowPlan({ notes: ["Loop"], nodes: [
  { id: "one", kind: "text", title: "One", prompt: "One", model: "text-model" },
  { id: "two", kind: "text", title: "Two", prompt: "Two", model: "text-model" },
], edges: [
  { sourceNodeId: "one", sourceHandle: "text", targetNodeId: "two", targetHandle: "text" },
  { sourceNodeId: "two", sourceHandle: "text", targetNodeId: "one", targetHandle: "text" },
] }), /circular/));

test("does not repair an already valid plan", async () => {
  let repairs = 0;
  const result = await parseWorkflowPlanWithRepair(valid, async () => { repairs += 1; return valid; });
  assert.equal(repairs, 0);
  assert.equal(result.repaired, false);
});

test("repairs an invalid plan exactly once", async () => {
  let repairs = 0;
  const invalid = { ...valid, edges: [{ sourceNodeId: "frame", sourceHandle: "image", targetNodeId: "direction", targetHandle: "text" }] };
  const result = await parseWorkflowPlanWithRepair(invalid, async (_plan, error) => {
    repairs += 1;
    assert.match(error, /incompatible/);
    return valid;
  });
  assert.equal(repairs, 1);
  assert.equal(result.repaired, true);
  assert.deepEqual(result.plan, valid);
});
