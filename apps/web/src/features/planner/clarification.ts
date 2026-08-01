import type {
  ClarificationAnswer,
  ClarificationQuestion,
  ClarificationRequest,
} from "@larpius/contracts";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isShortString = (value: unknown, maximum: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maximum;

function normalizeQuestionId(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const normalized = value
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return /^[a-z0-9][a-z0-9-]*$/.test(normalized) ? normalized : undefined;
}

export function parseClarificationRequest(value: unknown): ClarificationRequest {
  if (!isRecord(value) || !Array.isArray(value.questions)) {
    throw new Error("Planner returned an incomplete clarification request.");
  }
  if (value.questions.length < 1 || value.questions.length > 3) {
    throw new Error("Planner must ask between 1 and 3 clarification questions.");
  }

  const ids = new Set<string>();
  const questions = value.questions.map((question): ClarificationQuestion => {
    if (!isRecord(question)) {
      throw new Error("Every clarification question needs a stable lowercase ID.");
    }
    const id = normalizeQuestionId(question.id);
    if (!id) {
      throw new Error("Every clarification question needs a stable lowercase ID.");
    }
    if (ids.has(id)) throw new Error(`Planner reused clarification ID ${id}.`);
    ids.add(id);
    if (!isShortString(question.prompt, 240)) throw new Error(`Clarification ${id} has an invalid prompt.`);
    if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 4) {
      throw new Error(`Clarification ${id} must provide between 2 and 4 options.`);
    }
    if (!question.options.every((option) => isShortString(option, 80))) {
      throw new Error(`Clarification ${id} has an invalid option.`);
    }
    const options = question.options.map((option) => option.trim());
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
      throw new Error(`Clarification ${id} contains duplicate options.`);
    }
    if (typeof question.allowCustom !== "boolean") {
      throw new Error(`Clarification ${id} must declare whether custom answers are allowed.`);
    }
    return { id, prompt: question.prompt.trim(), options, allowCustom: question.allowCustom };
  });

  return { type: "clarification", questions };
}

export async function parseClarificationWithRepair(
  value: unknown,
  repair: (invalidRequest: unknown, validationError: string) => Promise<unknown>,
): Promise<{ request: ClarificationRequest; repaired: boolean }> {
  try {
    return { request: parseClarificationRequest(value), repaired: false };
  } catch (error) {
    const validationError = error instanceof Error ? error.message : "Clarification request is invalid.";
    const repaired = await repair(value, validationError);
    return { request: parseClarificationRequest(repaired), repaired: true };
  }
}

export function validateClarificationAnswers(
  questions: ClarificationQuestion[],
  answers: ClarificationAnswer[],
): ClarificationAnswer[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  if (answers.length !== questions.length) throw new Error("Every clarification question must be answered or skipped.");
  const seen = new Set<string>();
  return answers.map((answer) => {
    const question = byId.get(answer.questionId);
    if (!question || seen.has(answer.questionId)) throw new Error("Clarification answers do not match the requested questions.");
    seen.add(answer.questionId);
    if (answer.skipped === true) return { questionId: answer.questionId, skipped: true };
    if (!isShortString(answer.value, 500)) throw new Error(`Clarification ${answer.questionId} needs an answer or must be skipped.`);
    const value = answer.value.trim();
    const matchesOption = question.options.some((option) => option === value);
    if (!matchesOption && !question.allowCustom) throw new Error(`Clarification ${answer.questionId} does not allow a custom answer.`);
    return { questionId: answer.questionId, value };
  });
}
