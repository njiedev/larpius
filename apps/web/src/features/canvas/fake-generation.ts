import type { CanvasNodeVersion, GenerationKind } from "@larpius/contracts";
import type { ResolvedInput } from "./context-resolver";

function hash(value: string) {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return (result >>> 0).toString(36);
}

export function createFakeVersion(kind: GenerationKind, prompt: string, inputs: ResolvedInput[], createdAt: string): CanvasNodeVersion {
  const context = inputs.map((input) => `${input.inputName}:${input.value}`).join("|");
  const id = `version-${hash(`${kind}|${prompt}|${context}|${createdAt}`)}`;
  if (kind === "text") {
    const brief = inputs.find((input) => input.dataType === "text")?.value || prompt;
    const text = `Creative direction: ${brief.trim()} Focus the composition on one clear product promise with restrained typography.`;
    return { id, createdAt, outputs: { text: { modality: "text", representation: "text", value: text, source: "deterministic" } } };
  }

  const seed = hash(`${prompt}|${context}`);
  const suffix = seed.slice(0, 6);
  if (kind === "image") {
    const value = `Image brief: ${prompt.trim()} Compose the connected context as a polished still image with one clear focal point. Concept ${suffix}.`;
    return { id, createdAt, outputs: { image: { modality: "image", representation: "text", value, source: "deterministic" } } };
  }
  if (kind === "audio") {
    const value = `Audio direction: ${prompt.trim()} Define pacing, mood, instrumentation, and the intended emotional finish. Concept ${suffix}.`;
    return { id, createdAt, outputs: { audio: { modality: "audio", representation: "text", value, source: "deterministic" } } };
  }
  return { id, createdAt, outputs: {
    video: { modality: "video", representation: "text", value: `Video treatment: ${prompt.trim()} Describe the shots, camera movement, pacing, and transitions. Concept ${suffix}.`, source: "deterministic" },
    image: { modality: "image", representation: "text", value: `Last-frame brief: Resolve on a composed final frame that preserves the connected visual direction. Concept ${suffix}.`, source: "deterministic" },
    audio: { modality: "audio", representation: "text", value: `Audio direction: Support the motion treatment with a restrained synchronized sound bed. Concept ${suffix}.`, source: "deterministic" },
  } };
}
