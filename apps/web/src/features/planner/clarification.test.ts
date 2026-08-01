import assert from "node:assert/strict";
import test from "node:test";
import { parseClarificationRequest, parseClarificationWithRepair, validateClarificationAnswers } from "./clarification";

const clarification = {
  questions: [
    { id: "media-type", prompt: "What should we create?", options: ["Image", "Video", "Both"], allowCustom: true },
  ],
};

test("accepts bounded model-authored clarification questions", () => {
  assert.deepEqual(parseClarificationRequest(clarification), { type: "clarification", ...clarification });
});

test("normalizes safe model-authored clarification IDs without another model call", () => {
  assert.equal(parseClarificationRequest({ questions: [{ ...clarification.questions[0], id: "Target Audience?" }] }).questions[0]?.id, "target-audience");
});

test("rejects duplicate options and too many questions", () => {
  assert.throws(() => parseClarificationRequest({ questions: [{ ...clarification.questions[0], options: ["Image", "image"] }] }), /duplicate options/);
  assert.throws(() => parseClarificationRequest({ questions: Array.from({ length: 4 }, (_, index) => ({ ...clarification.questions[0], id: `question-${index}` })) }), /between 1 and 3/);
});

test("accepts selected, custom, and skipped answers while enforcing the question contract", () => {
  const questions = parseClarificationRequest(clarification).questions;
  assert.deepEqual(validateClarificationAnswers(questions, [{ questionId: "media-type", value: "Image" }]), [{ questionId: "media-type", value: "Image" }]);
  assert.deepEqual(validateClarificationAnswers(questions, [{ questionId: "media-type", value: "A looping cinemagraph" }]), [{ questionId: "media-type", value: "A looping cinemagraph" }]);
  assert.deepEqual(validateClarificationAnswers(questions, [{ questionId: "media-type", skipped: true }]), [{ questionId: "media-type", skipped: true }]);
  assert.throws(() => validateClarificationAnswers([{ ...questions[0]!, allowCustom: false }], [{ questionId: "media-type", value: "Something else" }]), /does not allow/);
});

test("repairs a structurally invalid clarification request exactly once", async () => {
  let repairs = 0;
  const result = await parseClarificationWithRepair(
    { questions: [{ ...clarification.questions[0], options: ["Image"] }] },
    async () => {
      repairs += 1;
      return clarification;
    },
  );
  assert.equal(repairs, 1);
  assert.equal(result.repaired, true);
  assert.deepEqual(result.request, { type: "clarification", ...clarification });
});
