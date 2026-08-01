import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { WorkflowPlan } from "@larpius/contracts";
import { createPlanCacheKey, readCachedPlan, writeCachedPlan } from "./plan-cache";

const plan: WorkflowPlan = {
  notes: ["Create a concise direction."],
  nodes: [{ id: "direction", kind: "text", title: "Direction", prompt: "Write the direction.", model: "text-model" }],
  edges: [],
};

test("uses request, attachment, and model in stable cache keys", () => {
  const request = { prompt: "  Make an image  ", attachment: { name: "product.png", mediaType: "image/png" } };
  assert.equal(createPlanCacheKey(request, "model-a"), createPlanCacheKey({ ...request, prompt: "MAKE   an image!!!" }, "model-a"));
  assert.notEqual(createPlanCacheKey(request, "model-a"), createPlanCacheKey(request, "model-b"));
  assert.notEqual(createPlanCacheKey(request, "model-a"), createPlanCacheKey({ prompt: request.prompt }, "model-a"));
  assert.notEqual(createPlanCacheKey(request, "model-a"), createPlanCacheKey({ ...request, prompt: "Make three images" }, "model-a"));
  const clarified = {
    ...request,
    clarification: {
      questions: [{ id: "media", prompt: "Which medium?", options: ["Image", "Video"], allowCustom: false }],
      answers: [{ questionId: "media", value: "Image" }],
    },
  };
  assert.notEqual(createPlanCacheKey(request, "model-a"), createPlanCacheKey(clarified, "model-a"));
  assert.equal(
    createPlanCacheKey(clarified, "model-a"),
    createPlanCacheKey({
      ...clarified,
      clarification: {
        questions: [{ ...clarified.clarification.questions[0], prompt: " WHICH   MEDIUM? ", options: ["image", "VIDEO!"] }],
        answers: [{ questionId: "media", value: " image. " }],
      },
    }, "model-a"),
  );
  assert.notEqual(createPlanCacheKey(clarified, "model-a"), createPlanCacheKey({ ...clarified, clarification: { ...clarified.clarification, answers: [{ questionId: "media", value: "Video" }] } }, "model-a"));
});

test("round-trips only valid plans", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "larpius-plan-cache-"));
  try {
    await writeCachedPlan(directory, "valid", plan);
    assert.deepEqual(await readCachedPlan(directory, "valid"), plan);
    await writeFile(path.join(directory, "invalid.json"), "{\"notes\":[]}");
    assert.equal(await readCachedPlan(directory, "invalid"), undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
