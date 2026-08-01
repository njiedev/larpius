import type { WorkflowPlanRequest } from "@larpius/contracts";
import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";
import { NextResponse } from "next/server";
import { createPlanCacheKey, plannerCacheDirectory, readCachedPlan, writeCachedPlan } from "@/features/planner/plan-cache";
import { parseClarificationRequest, parseClarificationWithRepair, validateClarificationAnswers } from "@/features/planner/clarification";
import { parseWorkflowPlanWithRepair } from "@/features/planner/workflow-plan";
import { scoreActiveTrace } from "@/lib/langfuse";

const PLANNER_SYSTEM_PROMPT = `You plan concise, review-ready creative workflows made of unexecuted media objects.

Clarification policy:
- Use the clarify tool only when missing information would materially change the objects, connections, prompts, models, or output format.
- Ask no more than 3 concise questions at once. Each question must offer 2 to 4 distinct, mutually exclusive suggested answers.
- Allow a custom answer when the suggested answers may not cover the user's intent.
- Do not clarify details that can be safely inferred from the creative request and attachment.
- Never ask clarification questions as ordinary assistant text. Use the clarify tool.
- If clarification answers are supplied, do not ask again. Incorporate answered requirements, make a reasonable assumption for anything skipped, and create the workflow plan.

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

const CLARIFICATION_SCHEMA = {
  type: "object", additionalProperties: false, required: ["questions"],
  properties: {
    questions: { type: "array", minItems: 1, maxItems: 3, items: { type: "object", additionalProperties: false, required: ["id", "prompt", "options", "allowCustom"], properties: {
      id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", maxLength: 48 },
      prompt: { type: "string", maxLength: 240 },
      options: { type: "array", minItems: 2, maxItems: 4, items: { type: "string", maxLength: 80 } },
      allowCustom: { type: "boolean" },
    } } },
  },
};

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

function toolUse(response: unknown): { name: string; input: unknown } | undefined {
  if (!response || typeof response !== "object" || !("content" in response) || !Array.isArray(response.content)) return undefined;
  for (const content of response.content) {
    if (content && typeof content === "object" && "type" in content && content.type === "tool_use" && "name" in content && typeof content.name === "string" && "input" in content) {
      return { name: content.name, input: content.input };
    }
  }
}

function tokenUsage(response: unknown): { input?: number; output?: number } {
  if (!response || typeof response !== "object" || !("usage" in response) || !response.usage || typeof response.usage !== "object") return {};
  const usage = response.usage as { input_tokens?: unknown; output_tokens?: unknown };
  return {
    input: typeof usage.input_tokens === "number" ? usage.input_tokens : undefined,
    output: typeof usage.output_tokens === "number" ? usage.output_tokens : undefined,
  };
}

async function requestPlannerTool(apiKey: string, model: string, content: string, forcePlan: boolean, forceClarification = false) {
  return startActiveObservation("anthropic-planner-tool", async (generation) => {
    generation.update({
      model,
      input: { system: PLANNER_SYSTEM_PROMPT, user: content },
      modelParameters: { maxTokens: 4096, toolChoice: forceClarification ? "clarify" : forcePlan ? "create_workflow_plan" : "auto" },
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: controller.signal, headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" }, body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: PLANNER_SYSTEM_PROMPT,
        messages: [{ role: "user", content }],
        tools: [
          { name: "clarify", description: "Pause planning to ask a small set of consequential, model-authored questions that the user can answer in a structured UI.", input_schema: CLARIFICATION_SCHEMA },
          { name: "create_workflow_plan", description: "Return the complete typed creative workflow plan after checking every connection.", input_schema: PLAN_SCHEMA },
        ],
        tool_choice: forceClarification ? { type: "tool", name: "clarify" } : forcePlan ? { type: "tool", name: "create_workflow_plan" } : { type: "any" },
      }) });
      if (!response.ok) throw new Error(`Planning provider failed (${response.status}).`);
      const payload: unknown = await response.json();
      const tool = toolUse(payload);
      if (!tool || !["clarify", "create_workflow_plan"].includes(tool.name)) throw new Error("Planning provider returned no supported tool call.");
      generation.update({ output: tool, usageDetails: tokenUsage(payload) });
      return tool;
    } finally {
      clearTimeout(timeout);
    }
  }, { asType: "generation" });
}

export async function POST(request: Request) {
  let body: WorkflowPlanRequest;
  try { body = await request.json() as WorkflowPlanRequest; } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 4000) return NextResponse.json({ error: "Prompt must contain between 1 and 4000 characters." }, { status: 400 });
  let clarification: WorkflowPlanRequest["clarification"];
  try {
    if (body.clarification) {
      const questions = parseClarificationRequest({ questions: body.clarification.questions }).questions;
      clarification = { questions, answers: validateClarificationAnswers(questions, body.clarification.answers) };
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Clarification answers are invalid." }, { status: 400 });
  }
  return startActiveObservation("plan-creative-workflow", async (agent) => propagateAttributes({
    traceName: "plan-creative-workflow",
    tags: ["planner", "demo-data"],
    metadata: {
      surface: "nextjs",
      attachment: body.attachment ? "present" : "none",
      clarified: clarification ? "true" : "false",
    },
  }, async () => {
    agent.update({ input: { prompt: body.prompt.trim(), attachment: body.attachment ?? null, clarification: clarification ?? null } });
    const model = process.env.ANTHROPIC_PLANNER_MODEL ?? "claude-sonnet-5";
    const cacheDirectory = plannerCacheDirectory();
    const normalizedRequest = { ...body, clarification };
    const cacheKey = createPlanCacheKey(normalizedRequest, model);
    const cached = await readCachedPlan(cacheDirectory, cacheKey);
    if (cached) {
      agent.update({ output: cached, metadata: { cache: "hit", model } });
      scoreActiveTrace("workflow_plan_valid", 1, "Cached plan passed validation before storage.");
      return NextResponse.json(cached, { headers: { "X-Larpius-Plan-Cache": "HIT" } });
    }
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      agent.update({ level: "WARNING", statusMessage: "No Anthropic key and no matching cached plan.", metadata: { cache: "miss", model } });
      return NextResponse.json({ error: "ANTHROPIC_API_KEY is not configured and no cached plan matches this request." }, { status: 503 });
    }

    try {
      const answeredClarifications = clarification
        ? `\n\nClarification results:\n${clarification.questions.map((question) => {
            const answer = clarification.answers.find((candidate) => candidate.questionId === question.id);
            return `- ${question.prompt}\n  ${answer?.skipped ? "Skipped — make a reasonable assumption." : answer?.value}`;
          }).join("\n")}`
        : "";
      const requestContent = `Creative request:\n${body.prompt.trim()}\n\nAttachment: ${body.attachment ? `${body.attachment.name} (${body.attachment.mediaType}) is available as visual reference and will be attached by the application.` : "none"}${answeredClarifications}`;
      const tool = await requestPlannerTool(apiKey, model, requestContent, Boolean(clarification));
      if (tool.name === "clarify") {
        if (clarification) throw new Error("Planner attempted to clarify an already clarified request.");
        const parsed = await parseClarificationWithRepair(tool.input, async (invalidRequest, validationError) => {
          const repaired = await requestPlannerTool(apiKey, model, `${requestContent}\n\nYour previous clarification request was invalid. Repair it and submit the complete corrected clarification request. Ask the same consequential questions, use unique lowercase hyphenated IDs, provide 2 to 4 distinct options per question, and do not create the workflow plan yet.\n\nValidation error: ${validationError}\n\nInvalid clarification request:\n${JSON.stringify(invalidRequest)}`, false, true);
          if (repaired.name !== "clarify") throw new Error("Planner returned a workflow instead of repaired clarification questions.");
          return repaired.input;
        });
        agent.update({ output: parsed.request, metadata: { cache: "miss", result: "clarification", repaired: String(parsed.repaired), model } });
        scoreActiveTrace("clarification_valid", 1, parsed.repaired ? "Clarification became valid after one repair pass." : "Clarification passed validation or local ID normalization.");
        return NextResponse.json(parsed.request, { headers: { "X-Larpius-Plan-Cache": parsed.repaired ? "MISS-CLARIFY-REPAIRED" : "MISS-CLARIFY" } });
      }
      const result = await parseWorkflowPlanWithRepair(tool.input, async (invalidPlan, validationError) => {
        const repaired = await requestPlannerTool(apiKey, model, `${requestContent}\n\nYour previous workflow plan was invalid. Repair it and submit the complete corrected plan. Preserve the creative intent, changing only what is needed to satisfy the connection rules.\n\nValidation error: ${validationError}\n\nInvalid plan:\n${JSON.stringify(invalidPlan)}`, true);
        return repaired.input;
      });
      const plan = result.plan;
      await writeCachedPlan(cacheDirectory, cacheKey, plan).catch(() => undefined);
      agent.update({ output: plan, metadata: { cache: "miss", repaired: String(result.repaired), model } });
      scoreActiveTrace("workflow_plan_valid", 1, result.repaired ? "Plan became valid after one repair pass." : "Plan passed validation on the first pass.");
      return NextResponse.json(plan, { headers: { "X-Larpius-Plan-Cache": result.repaired ? "MISS-REPAIRED" : "MISS" } });
    } catch (error) {
      const message = error instanceof Error && error.name === "AbortError" ? "Planning timed out." : error instanceof Error ? error.message : "Planning failed.";
      agent.update({ level: "ERROR", statusMessage: message, output: { error: message } });
      scoreActiveTrace("workflow_plan_valid", 0, message.slice(0, 200));
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }), { asType: "agent" });
}
