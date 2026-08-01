import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { WorkflowPlan, WorkflowPlanRequest } from "@larpius/contracts";
import { parseWorkflowPlan } from "./workflow-plan";

const CACHE_VERSION = 4;

function normalizeNaturalText(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/gu, " ")
    .replace(/[.!?]+$/u, "")
    .toLocaleLowerCase("en-US");
}

function normalizeAttachmentName(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

export function createPlanCacheKey(request: WorkflowPlanRequest, model: string) {
  const normalized = {
    version: CACHE_VERSION,
    model: model.trim(),
    prompt: normalizeNaturalText(request.prompt),
    attachment: request.attachment ? {
      name: normalizeAttachmentName(request.attachment.name),
      mediaType: request.attachment.mediaType.trim().toLocaleLowerCase("en-US"),
    } : null,
    clarification: request.clarification ? {
      questions: request.clarification.questions.map((question) => ({
        id: question.id,
        prompt: normalizeNaturalText(question.prompt),
        options: question.options.map(normalizeNaturalText),
        allowCustom: question.allowCustom,
      })),
      answers: request.clarification.answers.map((answer) => ({
        questionId: answer.questionId,
        value: answer.value === undefined ? undefined : normalizeNaturalText(answer.value),
        skipped: answer.skipped,
      })),
    } : null,
  };
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

export function plannerCacheDirectory() {
  return path.resolve(process.env.PLANNER_CACHE_DIR ?? path.join(process.cwd(), ".local", "planner-cache"));
}

export async function readCachedPlan(directory: string, key: string): Promise<WorkflowPlan | undefined> {
  try {
    return parseWorkflowPlan(JSON.parse(await readFile(path.join(directory, `${key}.json`), "utf8")));
  } catch {
    return undefined;
  }
}

export async function writeCachedPlan(directory: string, key: string, plan: WorkflowPlan) {
  await mkdir(directory, { recursive: true });
  const destination = path.join(directory, `${key}.json`);
  const temporary = path.join(directory, `${key}.${randomUUID()}.tmp`);
  await writeFile(temporary, `${JSON.stringify(plan, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(temporary, destination);
}
