import type { WorkflowPlan } from "@larpius/contracts";
import { MarkerType } from "@xyflow/react";
import { getNodeOutputType } from "@/features/canvas/canvas-constants";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { createWorkflowGroupLayout } from "@/features/canvas/workflow-group-layout";

export function currentWorkflowPlan(groupId: string, nodes: CreativeNode[], edges: CreativeEdge[], notes: string[]): WorkflowPlan {
  const members = nodes.filter((node) => node.parentId === groupId && node.data.role === "generation" && node.data.generationKind);
  const ids = new Set(members.map((node) => node.id));
  return {
    notes: notes.length ? notes.slice(0, 6) : ["Current editable workflow."],
    nodes: members.map((node) => ({ id: node.id, kind: node.data.generationKind!, title: node.data.title, prompt: node.data.prompt ?? "Create the requested artifact.", model: node.data.model ?? "default" })),
    edges: edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)).map((edge) => ({ sourceNodeId: edge.source, sourceHandle: edge.sourceHandle ?? edge.data?.dataType ?? "text", targetNodeId: edge.target, targetHandle: edge.targetHandle ?? edge.data?.inputName ?? "text" })),
  };
}

export function applyWorkflowRevision(args: {
  groupId: string;
  plan: WorkflowPlan;
  nodes: CreativeNode[];
  edges: CreativeEdge[];
  createId: () => string;
}): { nodes: CreativeNode[]; edges: CreativeEdge[] } {
  const { groupId, plan, nodes, edges, createId } = args;
  const group = nodes.find((node) => node.id === groupId);
  if (!group) throw new Error("The workflow group is no longer available.");
  const existingMembers = nodes.filter((node) => node.parentId === groupId);
  const existingGeneration = new Map(existingMembers.filter((node) => node.data.role === "generation").map((node) => [node.id, node]));
  const assets = existingMembers.filter((node) => node.data.role === "asset");
  const layout = createWorkflowGroupLayout(plan.nodes.length + assets.length);
  const actualId = new Map<string, string>();
  for (const node of plan.nodes) actualId.set(node.id, existingGeneration.has(node.id) ? node.id : createId());

  const revisedGeneration: CreativeNode[] = plan.nodes.map((planned, index) => {
    const existing = existingGeneration.get(planned.id);
    const sameKind = existing?.data.generationKind === planned.kind;
    return {
      ...(existing ?? {}),
      id: actualId.get(planned.id)!,
      type: planned.kind,
      parentId: groupId,
      extent: "parent",
      position: layout.childPosition(index),
      initialWidth: 310,
      initialHeight: planned.kind === "video" ? 480 : planned.kind === "image" ? 430 : 360,
      data: {
        ...(sameKind ? existing?.data : {}),
        nodeType: planned.kind,
        role: "generation",
        generationKind: planned.kind,
        title: planned.title,
        prompt: planned.prompt,
        model: planned.model,
        status: "idle",
        versions: sameKind ? existing?.data.versions ?? [] : [],
        activeVersionId: sameKind ? existing?.data.activeVersionId : undefined,
      },
    } as CreativeNode;
  });
  const repositionedAssets = assets.map((asset, index) => ({ ...asset, position: layout.childPosition(plan.nodes.length + index) }));
  const revisedGroup: CreativeNode = { ...group, style: { ...group.style, width: layout.width, height: layout.height }, initialWidth: layout.width, initialHeight: layout.height, data: { ...group.data, text: `${plan.nodes.length + assets.length} object${plan.nodes.length + assets.length === 1 ? "" : "s"}`, status: "idle" } };
  const groupIds = new Set(existingMembers.map((node) => node.id));
  const retainedTargets = new Set(revisedGeneration.map((node) => node.id));
  const preservedEdges = edges.filter((edge) => !groupIds.has(edge.source) && !groupIds.has(edge.target) || assets.some((asset) => asset.id === edge.source) && retainedTargets.has(edge.target));
  const revisedEdges: CreativeEdge[] = plan.edges.map((edge) => {
    const sourceNode = plan.nodes.find((node) => node.id === edge.sourceNodeId)!;
    return { id: createId(), source: actualId.get(edge.sourceNodeId)!, sourceHandle: edge.sourceHandle, target: actualId.get(edge.targetNodeId)!, targetHandle: edge.targetHandle, type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: getNodeOutputType({ generationKind: sourceNode.kind }, edge.sourceHandle) ?? "text", inputName: edge.targetHandle } };
  });
  return {
    nodes: nodes.filter((node) => !groupIds.has(node.id) && node.id !== groupId).concat(revisedGroup, revisedGeneration, repositionedAssets),
    edges: [...preservedEdges, ...revisedEdges],
  };
}
