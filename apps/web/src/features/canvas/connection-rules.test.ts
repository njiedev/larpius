import assert from "node:assert/strict";
import test from "node:test";
import type { Connection } from "@xyflow/react";
import { isConnectionValid } from "./connection-rules";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

const nodes: CreativeNode[] = [
  { id: "file", type: "file", position: { x: 0, y: 0 }, data: { nodeType: "file", role: "asset", title: "File" } },
  { id: "text", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Text" } },
  { id: "text-2", type: "text", position: { x: 0, y: 0 }, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Text 2" } },
  { id: "image-asset", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } },
  { id: "image", type: "image", position: { x: 0, y: 0 }, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Image" } },
  { id: "video", type: "video", position: { x: 0, y: 0 }, data: { nodeType: "video", role: "generation", generationKind: "video", title: "Video" } },
  { id: "audio", type: "audio", position: { x: 0, y: 0 }, data: { nodeType: "audio", role: "generation", generationKind: "audio", title: "Audio" } },
  { id: "group", type: "group", position: { x: 0, y: 0 }, data: { nodeType: "group", title: "Group" } },
];

const connection = (source: string, target: string, targetHandle = "text", sourceHandle = "text"): Connection => ({
  source,
  target,
  sourceHandle,
  targetHandle,
});

test("accepts data flow into compatible named inputs", () => {
  assert.equal(isConnectionValid(connection("text", "image", "text"), nodes, []), true);
  assert.equal(isConnectionValid(connection("text", "video", "text"), nodes, []), true);
  assert.equal(isConnectionValid(connection("text", "audio", "text"), nodes, []), true);
  assert.equal(isConnectionValid(connection("image-asset", "image", "image", "image"), nodes, []), true);
  assert.equal(isConnectionValid(connection("image-asset", "video", "starting-frame", "image"), nodes, []), true);
  assert.equal(isConnectionValid(connection("audio", "video", "audio", "audio"), nodes, []), true);
});

test("keeps differently named image inputs independently connectable", () => {
  const existing: CreativeEdge[] = [{ id: "start", ...connection("image-asset", "video", "starting-frame", "image"), data: { dataType: "image", inputName: "starting-frame" } }];
  assert.equal(isConnectionValid(connection("image", "video", "reference-image", "image"), nodes, existing), true);
});

test("rejects self-connections and non-data group nodes", () => {
  assert.equal(isConnectionValid(connection("text", "text"), nodes, []), false);
  assert.equal(isConnectionValid(connection("group", "image"), nodes, []), false);
});

test("allows multiple sources into one named input but rejects exact duplicates", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("text", "image"), data: { dataType: "text", inputName: "text" } }];
  assert.equal(isConnectionValid(connection("text-2", "image"), nodes, existing), true);
  assert.equal(isConnectionValid(connection("text", "image"), nodes, existing), false);
});

test("rejects a connection that would create a cycle", () => {
  const existing: CreativeEdge[] = [{ id: "edge", ...connection("text", "text-2"), data: { dataType: "text", inputName: "text" } }];
  assert.equal(isConnectionValid(connection("text-2", "text"), nodes, existing), false);
});
