import type { Connection } from "@xyflow/react";
import { getInputSpec, getNodeOutputType } from "./canvas-constants";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

export function isConnectionValid(connection: Connection | CreativeEdge, nodes: CreativeNode[], edges: CreativeEdge[]) {
  if (!connection.source || !connection.target || connection.source === connection.target) return false;
  if (edges.some((edge) => edge.source === connection.source && edge.target === connection.target && edge.sourceHandle === connection.sourceHandle && edge.targetHandle === connection.targetHandle)) return false;

  const source = nodes.find((node) => node.id === connection.source);
  const target = nodes.find((node) => node.id === connection.target);
  if (!source || !target) return false;

  const outputType = getNodeOutputType(source.data);
  const inputSpec = getInputSpec(target.data, connection.targetHandle);
  if (!outputType || !inputSpec || !(inputSpec.accepts as readonly string[]).includes(outputType)) return false;
  if (edges.some((edge) => edge.target === target.id && edge.targetHandle === connection.targetHandle)) return false;

  const adjacency = new Map<string, string[]>();
  for (const edge of edges) adjacency.set(edge.source, [...(adjacency.get(edge.source) ?? []), edge.target]);
  adjacency.set(connection.source, [...(adjacency.get(connection.source) ?? []), connection.target]);
  const pending = [connection.target];
  const visited = new Set<string>();
  while (pending.length) {
    const id = pending.pop()!;
    if (id === connection.source) return false;
    if (visited.has(id)) continue;
    visited.add(id);
    pending.push(...(adjacency.get(id) ?? []));
  }
  return true;
}
