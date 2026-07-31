import type { WorkflowPlanRequest } from "@larpius/contracts";
import { NextResponse } from "next/server";
import { createPlanCacheKey, plannerCacheDirectory, readCachedPlan, writeCachedPlan } from "@/features/planner/plan-cache";
import { parseWorkflowPlanWithRepair } from "@/features/planner/workflow-plan";

const PLANNER_SYSTEM_PROMPT = `You plan concise, review-ready creative workflows made of unexecuted media objects.

Connection rules:
- Every edge travels from a source OUTPUT handle to a target INPUT handle.
- The source output media type and target input media type must match exactly.
- A named target input may accept multiple compatible edges so a model can receive several references or context sources at once.
- Never create self-connections, exact duplicate edges, or cycles.
- Text objects accept text, image, or video and output text.
- Image objects accept text or image and output image.
- Audio objects accept text and output audio. A score or narration therefore receives creative-direction text; it does not receive a video.
- Video objects accept text, starting-frame image, last-frame image, reference-image, video, or audio and output video, last-frame image, and audio.

Valid multimodal example:
direction.text -> score.text
direction.text -> frame.text
alternate-direction.text -> frame.text
frame.image -> video.starting-frame
score.audio -> video.audio

Before submitting, check every edge against these rules. Do not claim any output has already been generated.`;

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

async function requestPlanInput(apiKey: string, model: string, content: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: controller.signal, headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" }, body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: PLANNER_SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
      tools: [{ name: "create_workflow_plan", description: "Return the complete typed creative workflow plan after checking every connection.", input_schema: PLAN_SCHEMA }],
      tool_choice: { type: "tool", name: "create_workflow_plan" },
    }) });
    if (!response.ok) throw new Error(`Planning provider failed (${response.status}).`);
    const input = toolInput(await response.json());
    if (!input) throw new Error("Planning provider returned no structured plan.");
    return input;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  let body: WorkflowPlanRequest;
  try { body = await request.json() as WorkflowPlanRequest; } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 4000) return NextResponse.json({ error: "Prompt must contain between 1 and 4000 characters." }, { status: 400 });
  const model = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-5";
  const cacheDirectory = plannerCacheDirectory();
  const cacheKey = createPlanCacheKey(body, model);
  const cached = await readCachedPlan(cacheDirectory, cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Larpius-Plan-Cache": "HIT" } });
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not configured and no cached plan matches this request." }, { status: 503 });

  try {
    const requestContent = `Creative request:\n${body.prompt.trim()}\n\nAttachment: ${body.attachment ? `${body.attachment.name} (${body.attachment.mediaType}) is available as visual reference and will be attached by the application.` : "none"}`;
    const input = await requestPlanInput(apiKey, model, requestContent);
    const result = await parseWorkflowPlanWithRepair(input, (invalidPlan, validationError) => requestPlanInput(apiKey, model, `${requestContent}\n\nYour previous workflow plan was invalid. Repair it and submit the complete corrected plan. Preserve the creative intent, changing only what is needed to satisfy the connection rules.\n\nValidation error: ${validationError}\n\nInvalid plan:\n${JSON.stringify(invalidPlan)}`));
    const plan = result.plan;
    await writeCachedPlan(cacheDirectory, cacheKey, plan).catch(() => undefined);
    return NextResponse.json(plan, { headers: { "X-Larpius-Plan-Cache": result.repaired ? "MISS-REPAIRED" : "MISS" } });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError" ? "Planning timed out." : error instanceof Error ? error.message : "Planning failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
