import type { CanvasDataType, CanvasNodeVersion, CreativeArtifact } from '@larpius/contracts';
import type { CreativeNode } from './canvas-types';

export function activeVersion(node: Pick<CreativeNode, 'data'>): CanvasNodeVersion | undefined {
  return node.data.versions?.find((version) => version.id === node.data.activeVersionId);
}

export function activeArtifact(node: Pick<CreativeNode, 'data'>, modality: CanvasDataType): CreativeArtifact | undefined {
  return activeVersion(node)?.outputs[modality];
}

export function artifactContextValue(artifact: CreativeArtifact | undefined): string {
  if (!artifact) return '';
  return artifact.representation === 'text' ? artifact.value : artifact.description ?? artifact.url;
}
