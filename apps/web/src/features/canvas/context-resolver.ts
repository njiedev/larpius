import type { CanvasDataType, CanvasNodeVersion } from "@larpius/contracts";
import { getNodeOutputType } from "./canvas-constants";
import type { CreativeEdge, CreativeNode } from "./canvas-types";

export type ResolvedInput = {
  inputName: string;
  sourceNodeId: string;
  sourceTitle: string;
  dataType: CanvasDataType;
  value: string;
  versionId?: string;
};

function activeVersion(node: CreativeNode): CanvasNodeVersion | undefined {
  return node.data.versions?.find((version) => version.id === node.data.activeVersionId);
}

export function resolveNodeOutput(node: CreativeNode, sourceHandle?: string | null) {
  const version = activeVersion(node);
  const dataType = getNodeOutputType(node.data, sourceHandle);
  return {
    dataType,
    value: (dataType ? version?.outputs?.[dataType] : undefined) ?? version?.text ?? version?.previewUrl ?? node.data.text ?? node.data.previewUrl ?? "",
    versionId: version?.id,
  };
}

export function resolveNodeInputs(targetNodeId: string, nodes: CreativeNode[], edges: CreativeEdge[]): ResolvedInput[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return edges
    .filter((edge) => edge.target === targetNodeId)
    .sort((left, right) => (left.targetHandle ?? "").localeCompare(right.targetHandle ?? ""))
    .flatMap((edge) => {
      const source = byId.get(edge.source);
      if (!source || !edge.targetHandle) return [];
      const output = resolveNodeOutput(source, edge.sourceHandle);
      if (!output.dataType) return [];
      return [{ inputName: edge.targetHandle, sourceNodeId: source.id, sourceTitle: source.data.title, dataType: output.dataType, value: output.value, versionId: output.versionId }];
    });
}
