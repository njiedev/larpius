import type { WorkflowRevisionRequest } from "@larpius/contracts";
import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";
import { NextResponse } from "next/server";
import { parseWorkflowPlan, parseWorkflowPlanWithRepair } from "@/features/planner/workflow-plan";
import { scoreActiveTrace } from "@/lib/langfuse";

const REVISION_SYSTEM_PROMPT = `You revise an existing typed creative workflow in response to a follow-up request.

Return the complete revised workflow through the revise_workflow_plan tool.
- Preserve every existing node ID when that node remains conceptually present. Stable IDs preserve generated versions and canvas identity.
- Add, remove, reconnect, retitle, reprompt, or retarget models only when the request requires it.
- Never claim media has already been generated.
- Notes must concisely explain the visible edits you made.
- Text objects accept text, image, or video and output text.
- Image objects accept text or image and output image.
- Audio objects accept text and output audio.
- Video objects accept text, starting-frame image, last-frame image, reference-image, video, or audio and output video, last-frame image, and audio.
- Match source and target media types exactly. Never create self-connections, duplicate edges, or cycles.`;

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

function toolInput(response: unknown): unknown {
  if (!response || typeof response !== "object" || !("content" in response) || !Array.isArray(response.content)) return undefined;
  const tool = response.content.find((content) => content && typeof content === "object" && "type" in content && content.type === "tool_use" && "name" in content && content.name === "revise_workflow_plan");
  return tool && typeof tool === "object" && "input" in tool ? tool.input : undefined;
}

function usage(response: unknown): { input?: number; output?: number } {
  if (!response || typeof response !== "object" || !("usage" in response) || !response.usage || typeof response.usage !== "object") return {};
  const value = response.usage as { input_tokens?: unknown; output_tokens?: unknown };
  return { input: typeof value.input_tokens === "number" ? value.input_tokens : undefined, output: typeof value.output_tokens === "number" ? value.output_tokens : undefined };
}

async function requestRevision(apiKey: string, model: string, content: string) {
  return startActiveObservation("anthropic-workflow-revision", async (generation) => {
    generation.update({ model, input: { system: REVISION_SYSTEM_PROMPT, user: content }, modelParameters: { maxTokens: 4096, toolChoice: "revise_workflow_plan" } });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: controller.signal, headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" }, body: JSON.stringify({
        model, max_tokens: 4096, system: REVISION_SYSTEM_PROMPT, messages: [{ role: "user", content }],
        tools: [{ name: "revise_workflow_plan", description: "Return the complete revised typed workflow while preserving stable IDs for retained objects.", input_schema: PLAN_SCHEMA }],
        tool_choice: { type: "tool", name: "revise_workflow_plan" },
      }) });
      if (!response.ok) throw new Error(`Revision provider failed (${response.status}).`);
      const payload: unknown = await response.json();
      const input = toolInput(payload);
      if (!input) throw new Error("Revision provider returned no workflow tool call.");
      generation.update({ output: input, usageDetails: usage(payload) });
      return input;
    } finally { clearTimeout(timeout); }
  }, { asType: "generation" });
}

export async function POST(request: Request) {
  let body: WorkflowRevisionRequest;
  try { body = await request.json() as WorkflowRevisionRequest; } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 4000) return NextResponse.json({ error: "Revision prompt must contain between 1 and 4000 characters." }, { status: 400 });
  let currentPlan;
  try { currentPlan = parseWorkflowPlan(body.currentPlan); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Current workflow is invalid." }, { status: 400 }); }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY is required to revise a workflow." }, { status: 503 });
  const model = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-5";

  return startActiveObservation("revise-creative-workflow", async (agent) => propagateAttributes({ traceName: "revise-creative-workflow", tags: ["planner", "revision", "demo-data"], metadata: { surface: "nextjs" } }, async () => {
    const content = `Current workflow:\n${JSON.stringify(currentPlan)}\n\nRequested change:\n${body.prompt.trim()}`;
    agent.update({ input: { prompt: body.prompt.trim(), currentPlan } });
    try {
      const initial = await requestRevision(apiKey, model, content);
      const result = await parseWorkflowPlanWithRepair(initial, async (invalidPlan, validationError) => requestRevision(apiKey, model, `${content}\n\nYour previous revision was invalid. Return the complete corrected workflow, preserving stable IDs and creative intent.\n\nValidation error: ${validationError}\n\nInvalid revision:\n${JSON.stringify(invalidPlan)}`));
      agent.update({ output: result.plan, metadata: { repaired: String(result.repaired), model } });
      scoreActiveTrace("workflow_revision_valid", 1, result.repaired ? "Revision passed after one repair." : "Revision passed validation.");
      return NextResponse.json(result.plan, { headers: { "X-Larpius-Revision-Repaired": String(result.repaired) } });
    } catch (error) {
      const message = error instanceof Error && error.name === "AbortError" ? "Workflow revision timed out." : error instanceof Error ? error.message : "Workflow revision failed.";
      agent.update({ level: "ERROR", statusMessage: message, output: { error: message } });
      scoreActiveTrace("workflow_revision_valid", 0, message.slice(0, 200));
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }), { asType: "agent" });
}
