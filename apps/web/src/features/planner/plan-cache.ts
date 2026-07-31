import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { WorkflowPlan, WorkflowPlanRequest } from "@larpius/contracts";
import { parseWorkflowPlan } from "./workflow-plan";

const CACHE_VERSION = 1;

export function createPlanCacheKey(request: WorkflowPlanRequest, model: string) {
  const normalized = {
    version: CACHE_VERSION,
    model,
    prompt: request.prompt.trim(),
    attachment: request.attachment ? { name: request.attachment.name, mediaType: request.attachment.mediaType } : null,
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
