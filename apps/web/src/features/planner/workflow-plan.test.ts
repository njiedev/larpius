import assert from "node:assert/strict";
import test from "node:test";
import { parseWorkflowPlan } from "./workflow-plan";

const valid = { notes: ["Create direction, then a key frame."], nodes: [
  { id: "direction", kind: "text", title: "Direction", prompt: "Write a visual direction.", model: "text-model" },
  { id: "frame", kind: "image", title: "Key frame", prompt: "Create the key frame.", model: "image-model" },
], edges: [{ sourceNodeId: "direction", sourceHandle: "text", targetNodeId: "frame", targetHandle: "text" }] };

test("accepts a valid typed workflow plan", () => assert.deepEqual(parseWorkflowPlan(valid), valid));
test("rejects incompatible ports", () => assert.throws(() => parseWorkflowPlan({ ...valid, edges: [{ sourceNodeId: "frame", sourceHandle: "image", targetNodeId: "direction", targetHandle: "text" }] }), /incompatible/));
test("rejects occupied single-value inputs", () => assert.throws(() => parseWorkflowPlan({ ...valid, edges: [...valid.edges, ...valid.edges] }), /more than one source/));
test("rejects cycles", () => assert.throws(() => parseWorkflowPlan({ notes: ["Loop"], nodes: [
  { id: "one", kind: "text", title: "One", prompt: "One", model: "text-model" },
  { id: "two", kind: "text", title: "Two", prompt: "Two", model: "text-model" },
], edges: [
  { sourceNodeId: "one", sourceHandle: "text", targetNodeId: "two", targetHandle: "text" },
  { sourceNodeId: "two", sourceHandle: "text", targetNodeId: "one", targetHandle: "text" },
] }), /circular/));
