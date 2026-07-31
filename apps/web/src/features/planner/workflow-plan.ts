import type { GenerationKind, WorkflowPlan } from "@larpius/contracts";
import { INPUT_SPECS, OUTPUT_SPECS } from "@/features/canvas/canvas-constants";

const KINDS = new Set<GenerationKind>(["text", "image", "video", "audio"]);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isShortString = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max;

export function parseWorkflowPlan(value: unknown): WorkflowPlan {
  if (!isRecord(value) || !Array.isArray(value.notes) || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) throw new Error("Planner returned an incomplete workflow plan.");
  if (value.notes.length < 1 || value.notes.length > 6 || !value.notes.every((note) => isShortString(note, 240))) throw new Error("Planner notes are invalid.");
  if (value.nodes.length < 1 || value.nodes.length > 12) throw new Error("Planner must create between 1 and 12 objects.");

  const ids = new Set<string>();
  const nodes = value.nodes.map((node) => {
    if (!isRecord(node) || !isShortString(node.id, 48) || !/^[a-z0-9][a-z0-9-]*$/.test(node.id)) throw new Error("Every planned object needs a stable lowercase ID.");
    if (ids.has(node.id)) throw new Error(`Planner reused object ID ${node.id}.`);
    ids.add(node.id);
    if (typeof node.kind !== "string" || !KINDS.has(node.kind as GenerationKind)) throw new Error(`Object ${node.id} has an unsupported media type.`);
    if (!isShortString(node.title, 80) || !isShortString(node.prompt, 2000) || !isShortString(node.model, 80)) throw new Error(`Object ${node.id} has invalid generation details.`);
    return { id: node.id, kind: node.kind as GenerationKind, title: node.title.trim(), prompt: node.prompt.trim(), model: node.model.trim() };
  });

  if (value.edges.length > 24) throw new Error("Planner created too many connections.");
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = new Set<string>();
  const adjacency = new Map<string, string[]>();
  const edges = value.edges.map((edge) => {
    if (!isRecord(edge) || !isShortString(edge.sourceNodeId, 48) || !isShortString(edge.targetNodeId, 48) || !isShortString(edge.sourceHandle, 48) || !isShortString(edge.targetHandle, 48)) throw new Error("Planner returned a malformed connection.");
    const source = byId.get(edge.sourceNodeId);
    const target = byId.get(edge.targetNodeId);
    if (!source || !target || source.id === target.id) throw new Error("Planner connected an unknown object or an object to itself.");
    const output = OUTPUT_SPECS[source.kind].find((port) => port.id === edge.sourceHandle);
    const input = INPUT_SPECS[target.kind].find((port) => port.id === edge.targetHandle);
    if (!output || !input || output.dataType !== input.dataType) throw new Error(`Planner connected incompatible ports on ${source.id} and ${target.id}.`);
    const connectionKey = `${source.id}:${output.id}->${target.id}:${input.id}`;
    if (connections.has(connectionKey)) throw new Error(`Planner duplicated connection ${connectionKey}.`);
    connections.add(connectionKey);
    adjacency.set(source.id, [...(adjacency.get(source.id) ?? []), target.id]);
    return { sourceNodeId: source.id, sourceHandle: output.id, targetNodeId: target.id, targetHandle: input.id };
  });

  for (const start of ids) {
    const pending = [...(adjacency.get(start) ?? [])];
    const visited = new Set<string>();
    while (pending.length) {
      const current = pending.pop()!;
      if (current === start) throw new Error("Planner created a circular workflow.");
      if (visited.has(current)) continue;
      visited.add(current);
      pending.push(...(adjacency.get(current) ?? []));
    }
  }

  return { notes: value.notes.map((note) => String(note).trim()), nodes, edges };
}

export async function parseWorkflowPlanWithRepair(value: unknown, repair: (invalidPlan: unknown, validationError: string) => Promise<unknown>) {
  try {
    return { plan: parseWorkflowPlan(value), repaired: false };
  } catch (error) {
    const validationError = error instanceof Error ? error.message : "Workflow plan validation failed.";
    return { plan: parseWorkflowPlan(await repair(value, validationError)), repaired: true };
  }
}
