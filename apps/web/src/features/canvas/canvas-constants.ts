import type { CanvasDataType, CanvasNodeType, GenerationKind } from "@larpius/contracts";

export const NODE_TYPE_LABELS: Record<CanvasNodeType, string> = {
  file: "File", text: "Text", image: "Image", video: "Video", audio: "Audio", group: "Group",
};

export type PortSpec = { id: string; label: string; dataType: CanvasDataType };

export const INPUT_SPECS: Record<GenerationKind, PortSpec[]> = {
  text: [
    { id: "text", label: "Text", dataType: "text" },
    { id: "image", label: "Image", dataType: "image" },
    { id: "video", label: "Video", dataType: "video" },
  ],
  image: [
    { id: "text", label: "Text", dataType: "text" },
    { id: "image", label: "Image", dataType: "image" },
  ],
  video: [
    { id: "text", label: "Text", dataType: "text" },
    { id: "starting-frame", label: "Starting frame", dataType: "image" },
    { id: "last-frame", label: "Last frame", dataType: "image" },
    { id: "reference-image", label: "Reference image", dataType: "image" },
    { id: "video", label: "Video", dataType: "video" },
    { id: "audio", label: "Audio", dataType: "audio" },
  ],
  audio: [{ id: "text", label: "Text", dataType: "text" }],
};

export const OUTPUT_SPECS: Record<GenerationKind, PortSpec[]> = {
  text: [{ id: "text", label: "Text", dataType: "text" }],
  image: [{ id: "image", label: "Image", dataType: "image" }],
  video: [
    { id: "video", label: "Video", dataType: "video" },
    { id: "last-frame", label: "Last frame", dataType: "image" },
    { id: "audio", label: "Audio", dataType: "audio" },
  ],
  audio: [{ id: "audio", label: "Audio", dataType: "audio" }],
};

export function getInputSpec(data: { generationKind?: GenerationKind }, handleId: string | null | undefined) {
  return data.generationKind && handleId ? INPUT_SPECS[data.generationKind].find((port) => port.id === handleId) : undefined;
}

export function getNodeOutputType(data: { generationKind?: GenerationKind }, handleId?: string | null) {
  if (!data.generationKind) return undefined;
  const outputs = OUTPUT_SPECS[data.generationKind];
  return (handleId ? outputs.find((port) => port.id === handleId) : outputs[0])?.dataType;
}
