import type { CanvasDataType, CanvasNodeType, GenerationKind } from "@larpius/contracts";

export const NODE_TYPE_LABELS: Record<CanvasNodeType, string> = {
  file: "File", text: "Text", image: "Image", video: "Video", audio: "Audio", group: "Group",
};

export const MODEL_OPTIONS: Record<GenerationKind, { value: string; label: string }[]> = {
  text: [
    { value: "claude-sonnet-5", label: "Claude Sonnet 5" },
    { value: "claude-haiku-4-5", label: "Claude Haiku 4.5" },
    { value: "deterministic-surrogate", label: "Deterministic" },
  ],
  image: [
    { value: "flux-1.1-pro", label: "FLUX 1.1 Pro" },
    { value: "imagen-4", label: "Imagen 4" },
    { value: "seedream-4", label: "Seedream 4" },
  ],
  video: [
    { value: "veo-3", label: "Veo 3" },
    { value: "kling-2.1", label: "Kling 2.1" },
    { value: "runway-gen-4", label: "Runway Gen-4" },
  ],
  audio: [
    { value: "elevenlabs-v3", label: "ElevenLabs v3" },
    { value: "stable-audio", label: "Stable Audio" },
    { value: "suno", label: "Suno" },
  ],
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
