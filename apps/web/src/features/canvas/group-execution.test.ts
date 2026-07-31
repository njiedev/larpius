import assert from "node:assert/strict";
import test from "node:test";
import { createGroupExecutionBatches } from "./group-execution";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const node = (id: string, parentId = "group", role: "generation" | "asset" = "generation"): CreativeNode => ({
  id,
  parentId,
  type: "text",
  position: { x: 0, y: 0 },
  data: { nodeType: "text", role, generationKind: "text", title: id },
});
const edge = (source: string, target: string, id = `${source}-${target}`): CreativeEdge => ({
  id,
  source,
  sourceHandle: "text",
  target,
  targetHandle: "text",
  data: { dataType: "text", inputName: "text" },
});

test("runs independent roots together before their shared dependent", () => {
  const nodes = [node("direction-a"), node("direction-b"), node("image")];
  const edges = [edge("direction-a", "image"), edge("direction-b", "image")];

  assert.deepEqual(createGroupExecutionBatches("group", nodes, edges), [["direction-a", "direction-b"], ["image"]]);
});

test("treats assets and outside nodes as available context rather than runnable tasks", () => {
  const nodes = [node("upload", "group", "asset"), node("direction"), node("outside", "outside"), node("image")];
  const edges = [edge("upload", "image"), edge("outside", "image"), edge("direction", "image")];

  assert.deepEqual(createGroupExecutionBatches("group", nodes, edges), [["direction"], ["image"]]);
});

test("rejects a circular group instead of partially running it", () => {
  const nodes = [node("one"), node("two")];
  const edges = [edge("one", "two"), edge("two", "one")];

  assert.throws(() => createGroupExecutionBatches("group", nodes, edges), /circular dependency/);
});
