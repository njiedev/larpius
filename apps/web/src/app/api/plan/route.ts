import type { WorkflowPlanRequest } from "@larpius/contracts";
import { NextResponse } from "next/server";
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

function outputText(response: unknown) {
  if (!response || typeof response !== "object" || !("output" in response) || !Array.isArray(response.output)) return undefined;
  for (const item of response.output) if (item && typeof item === "object" && "content" in item && Array.isArray(item.content)) for (const content of item.content) if (content && typeof content === "object" && "type" in content && content.type === "output_text" && "text" in content && typeof content.text === "string") return content.text;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 503 });
  let body: WorkflowPlanRequest;
  try { body = await request.json() as WorkflowPlanRequest; } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 4000) return NextResponse.json({ error: "Prompt must contain between 1 and 4000 characters." }, { status: 400 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", signal: controller.signal, headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({
      model: process.env.OPENAI_PLANNER_MODEL ?? "gpt-5.6-sol",
      instructions: `You plan concise creative workflows. Return review-ready, unexecuted objects and only useful acyclic connections. Do not claim outputs are generated. ${PORTS}`,
      input: `Creative request:\n${body.prompt.trim()}\n\nAttachment: ${body.attachment ? `${body.attachment.name} (${body.attachment.mediaType}) is available as visual reference and will be attached by the application.` : "none"}`,
      text: { format: { type: "json_schema", name: "creative_workflow_plan", strict: true, schema: PLAN_SCHEMA } },
    }) });
    if (!response.ok) return NextResponse.json({ error: `Planning provider failed (${response.status}).` }, { status: 502 });
    const text = outputText(await response.json());
    if (!text) return NextResponse.json({ error: "Planning provider returned no structured plan." }, { status: 502 });
    return NextResponse.json(parseWorkflowPlan(JSON.parse(text)));
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError" ? "Planning timed out." : error instanceof Error ? error.message : "Planning failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally { clearTimeout(timeout); }
}
