import type { CanvasDataType, CanvasNodeType } from "@larpius/contracts";

export const NODE_TYPE_LABELS: Record<CanvasNodeType, string> = {
  file: "File", text: "Text", image: "Image", group: "Group",
};

export const NODE_OUTPUT_TYPES: Partial<Record<CanvasNodeType, CanvasDataType>> = {
  file: "file", text: "text", image: "image",
};

export const NODE_INPUT_TYPES: Partial<Record<CanvasNodeType, CanvasDataType[]>> = {
  text: ["file", "text", "image"],
  image: ["file", "text", "image"],
};

export const INPUT_SPECS = {
  "text:prompt": { label: "brief", accepts: ["text"] },
  "image:prompt": { label: "prompt", accepts: ["text"] },
  "image:reference-image": { label: "reference", accepts: ["image"] },
} as const satisfies Record<string, { label: string; accepts: readonly CanvasDataType[] }>;

export function getNodeOutputType(data: { nodeType: CanvasNodeType; generationKind?: "text" | "image" }) {
  return data.generationKind ?? NODE_OUTPUT_TYPES[data.nodeType];
}

export function getInputSpec(data: { generationKind?: "text" | "image" }, handleId: string | null | undefined) {
  if (!data.generationKind || !handleId) return undefined;
  return INPUT_SPECS[`${data.generationKind}:${handleId}` as keyof typeof INPUT_SPECS];
}
