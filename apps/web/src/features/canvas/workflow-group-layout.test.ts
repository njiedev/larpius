import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowGroupLayout } from "./workflow-group-layout";

test("lays workflow members out inside a three-column parent group", () => {
  const layout = createWorkflowGroupLayout(4);

  assert.deepEqual(layout.childPosition(0), { x: 40, y: 82 });
  assert.deepEqual(layout.childPosition(2), { x: 760, y: 82 });
  assert.deepEqual(layout.childPosition(3), { x: 40, y: 602 });
  assert.equal(layout.width, 1110);
  assert.equal(layout.height, 1192);
});

test("keeps a one-object workflow compact", () => {
  const layout = createWorkflowGroupLayout(1);

  assert.deepEqual(layout.childPosition(0), { x: 40, y: 82 });
  assert.equal(layout.width, 390);
  assert.equal(layout.height, 672);
});
