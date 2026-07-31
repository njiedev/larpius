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
