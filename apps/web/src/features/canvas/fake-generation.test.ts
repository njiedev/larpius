import assert from "node:assert/strict";
import test from "node:test";
import { createFakeVersion } from "./fake-generation";

test("creates deterministic output content while preserving immutable run ids", () => {
  const inputs = [{ inputName: "prompt", sourceNodeId: "brief", sourceTitle: "Brief", dataType: "text" as const, value: "Warm launch" }];
  const first = createFakeVersion("image", "Editorial product image", inputs, "2026-01-01T00:00:00Z");
  const rerun = createFakeVersion("image", "Editorial product image", inputs, "2026-01-02T00:00:00Z");
  assert.equal(first.previewUrl, rerun.previewUrl);
  assert.notEqual(first.id, rerun.id);
});
