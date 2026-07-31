import type { WorkflowPlanRequest } from "@larpius/contracts";
import { NextResponse } from "next/server";
import { createPlanCacheKey, plannerCacheDirectory, readCachedPlan, writeCachedPlan } from "@/features/planner/plan-cache";
import { parseWorkflowPlan } from "@/features/planner/workflow-plan";

const PORTS = `Allowed objects and ports:\n- text: inputs text,image,video; output text\n- image: inputs text,image; output image\n- video: inputs text,starting-frame,last-frame,reference-image,video,audio; outputs video,last-frame,audio\n- audio: input text; output audio`;

const PLAN_SCHEMA = {
  type: "object", additionalProperties: false, required: ["notes", "nodes", "edges"],
  properties: {
    notes: { type: "array", minItems: 1, maxItems: 6, items: { type: "string", maxLength: 240 } },
    nodes: { type: "array", minItems: 1, maxItems: 12, items: { type: "object", additionalProperties: false, required: ["id", "kind", "title", "prompt", "model"], properties: {
      id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", maxLength: 48 }, kind: { type: "string", enum: ["text", "image", "video", "audio"] }, title: { type: "string", maxLength: 80 }, prompt: { type: "string", maxLength: 2000 }, model: { type: "string", maxLength: 80 },
    } } },
    edges: { type: "array", maxItems: 24, items: { type: "object", additionalProperties: false, required: ["sourceNodeId", "sourceHandle", "targetNodeId", "targetHandle"], properties: {
      sourceNodeId: { type: "string" }, sourceHandle: { type: "string" }, targetNodeId: { type: "string" }, targetHandle: { type: "string" },
    } } },
  },
};

function toolInput(response: unknown) {
  if (!response || typeof response !== "object" || !("content" in response) || !Array.isArray(response.content)) return undefined;
  for (const content of response.content) if (content && typeof content === "object" && "type" in content && content.type === "tool_use" && "name" in content && content.name === "create_workflow_plan" && "input" in content) return content.input;
}

export async function POST(request: Request) {
  let body: WorkflowPlanRequest;
  try { body = await request.json() as WorkflowPlanRequest; } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 4000) return NextResponse.json({ error: "Prompt must contain between 1 and 4000 characters." }, { status: 400 });
  const model = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-4-20250514";
  const cacheDirectory = plannerCacheDirectory();
  const cacheKey = createPlanCacheKey(body, model);
  const cached = await readCachedPlan(cacheDirectory, cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Larpius-Plan-Cache": "HIT" } });
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not configured and no cached plan matches this request." }, { status: 503 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: controller.signal, headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" }, body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: `You plan concise creative workflows. Return review-ready, unexecuted objects and only useful acyclic connections. Do not claim outputs are generated. ${PORTS}`,
      messages: [{ role: "user", content: `Creative request:\n${body.prompt.trim()}\n\nAttachment: ${body.attachment ? `${body.attachment.name} (${body.attachment.mediaType}) is available as visual reference and will be attached by the application.` : "none"}` }],
      tools: [{ name: "create_workflow_plan", description: "Return the complete typed creative workflow plan.", input_schema: PLAN_SCHEMA }],
      tool_choice: { type: "tool", name: "create_workflow_plan" },
    }) });
    if (!response.ok) return NextResponse.json({ error: `Planning provider failed (${response.status}).` }, { status: 502 });
    const input = toolInput(await response.json());
    if (!input) return NextResponse.json({ error: "Planning provider returned no structured plan." }, { status: 502 });
    const plan = parseWorkflowPlan(input);
    await writeCachedPlan(cacheDirectory, cacheKey, plan).catch(() => undefined);
    return NextResponse.json(plan, { headers: { "X-Larpius-Plan-Cache": "MISS" } });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError" ? "Planning timed out." : error instanceof Error ? error.message : "Planning failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally { clearTimeout(timeout); }
}
