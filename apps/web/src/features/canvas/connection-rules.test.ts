import assert from "node:assert/strict";
import test from "node:test";
import type { Connection } from "@xyflow/react";
import { isConnectionValid } from "./connection-rules";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const nodes: CreativeNode[] = [
  { id: "file", type: "file", position: { x: 0, y: 0 }, data: { nodeType: "file", title: "File" } },
  { id: "text", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", title: "Text" } },
  { id: "image", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", title: "Image" } },
  { id: "group", type: "group", position: { x: 0, y: 0 }, data: { nodeType: "group", title: "Group" } },
];

const connection = (source: string, target: string): Connection => ({
  source,
  target,
  sourceHandle: "output",
  targetHandle: "input",
});

test("accepts compatible directed data flow", () => {
  assert.equal(isConnectionValid(connection("file", "text"), nodes, []), true);
});

test("rejects self-connections and non-data group nodes", () => {
  assert.equal(isConnectionValid(connection("text", "text"), nodes, []), false);
  assert.equal(isConnectionValid(connection("group", "image"), nodes, []), false);
});

test("rejects duplicate and occupied single-value inputs", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("file", "text"), data: { dataType: "file" } }];
  assert.equal(isConnectionValid(connection("file", "text"), nodes, existing), false);
  assert.equal(isConnectionValid(connection("image", "text"), nodes, existing), false);
});

test("rejects a connection that would create a cycle", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("text", "image"), data: { dataType: "text" } }];
  assert.equal(isConnectionValid(connection("image", "text"), nodes, existing), false);
});
