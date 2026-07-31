import assert from "node:assert/strict";
import test from "node:test";
import type { Connection } from "@xyflow/react";
import { isConnectionValid } from "./connection-rules";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const nodes: CreativeNode[] = [
  { id: "file", type: "file", position: { x: 0, y: 0 }, data: { nodeType: "file", role: "asset", title: "File" } },
  { id: "text", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Text" } },
  { id: "text-2", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Text 2" } },
  { id: "image-asset", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "asset", title: "Image asset" } },
  { id: "image", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } },
  { id: "group", type: "group", position: { x: 0, y: 0 }, data: { nodeType: "group", title: "Group" } },
];

const connection = (source: string, target: string, targetHandle = "prompt"): Connection => ({
  source,
  target,
  sourceHandle: "output",
  targetHandle,
});

test("accepts data flow into compatible named inputs", () => {
  assert.equal(isConnectionValid(connection("text", "image", "prompt"), nodes, []), true);
  assert.equal(isConnectionValid(connection("image-asset", "image", "reference-image"), nodes, []), true);
});

test("rejects self-connections and non-data group nodes", () => {
  assert.equal(isConnectionValid(connection("text", "text"), nodes, []), false);
  assert.equal(isConnectionValid(connection("group", "image"), nodes, []), false);
});

test("rejects duplicate and occupied named single-value inputs", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("text", "image"), data: { dataType: "text", inputName: "prompt" } }];
  assert.equal(isConnectionValid(connection("text", "image"), nodes, existing), false);
  assert.equal(isConnectionValid(connection("file", "image"), nodes, existing), false);
});

test("rejects a connection that would create a cycle", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("text", "text-2"), data: { dataType: "text", inputName: "prompt" } }];
  assert.equal(isConnectionValid(connection("text-2", "text"), nodes, existing), false);
});
