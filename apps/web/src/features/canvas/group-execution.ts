import type { CreativeEdge, CreativeNode } from "./canvas-types";

export function createGroupExecutionBatches(groupId: string, nodes: CreativeNode[], edges: CreativeEdge[]) {
  const taskIds = nodes
    .filter((node) => node.parentId === groupId && node.data.role === "generation" && node.data.generationKind)
    .map((node) => node.id);
  const taskSet = new Set(taskIds);
  const dependencies = new Map(taskIds.map((id) => [id, new Set<string>()]));

  for (const edge of edges) {
    if (!taskSet.has(edge.source) || !taskSet.has(edge.target)) continue;
    dependencies.get(edge.target)!.add(edge.source);
  }

  const remaining = new Set(taskIds);
  const completed = new Set<string>();
  const batches: string[][] = [];

  while (remaining.size) {
    const batch = taskIds.filter((id) => remaining.has(id) && [...dependencies.get(id)!].every((dependency) => completed.has(dependency)));
    if (!batch.length) throw new Error("Workflow group contains a circular dependency.");
    batches.push(batch);
    for (const id of batch) {
      remaining.delete(id);
      completed.add(id);
    }
  }

  return batches;
}
