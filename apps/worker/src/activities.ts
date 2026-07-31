import type {
  CanvasNodeVersion,
  WorkflowRunInput,
  WorkflowRunNode,
} from '@larpius/contracts';

function hash(value: string): string {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return (result >>> 0).toString(36);
}

export async function generateNode(args: {
  node: WorkflowRunNode;
  inputs: WorkflowRunInput[];
  createdAt: string;
}): Promise<CanvasNodeVersion> {
  await new Promise((resolve) => setTimeout(resolve, 450));
  const { node, inputs, createdAt } = args;
  const context = inputs.map((input) => `${input.inputName}:${input.value}`).join('|');
  const id = `version-${hash(`${node.kind}|${node.prompt}|${context}|${createdAt}`)}`;

  if (node.kind === 'text') {
    const brief = inputs.find((input) => input.dataType === 'text')?.value || node.prompt;
    const text = `Creative direction: ${brief.trim()} Focus the composition on one clear product promise with restrained typography.`;
    return { id, createdAt, outputType: 'text', text, outputs: { text } };
  }

  const seed = hash(`${node.prompt}|${context}`);
  const hue = Number.parseInt(seed.slice(0, 3), 36) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${hue} 70% 88%)"/><stop offset="1" stop-color="hsl(${(hue + 55) % 360} 75% 70%)"/></linearGradient></defs><rect width="640" height="420" rx="28" fill="url(#g)"/><circle cx="320" cy="205" r="112" fill="white" fill-opacity=".78"/><text x="320" y="198" text-anchor="middle" font-family="Arial" font-size="24" font-weight="700" fill="#25252d">LARPIUS</text><text x="320" y="232" text-anchor="middle" font-family="Arial" font-size="15" fill="#55545e">deterministic concept · ${seed.slice(0, 6)}</text></svg>`;
  const previewUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  if (node.kind === 'image') return { id, createdAt, outputType: 'image', previewUrl, outputs: { image: previewUrl } };
  if (node.kind === 'audio') return { id, createdAt, outputType: 'audio', outputs: { audio: `demo-audio://${seed}` } };
  return {
    id,
    createdAt,
    outputType: 'video',
    previewUrl,
    outputs: { video: `demo-video://${seed}`, image: previewUrl, audio: `demo-audio://${seed}` },
  };
}
