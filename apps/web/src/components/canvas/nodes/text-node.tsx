import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { BaseNode } from "./base-node";

export function TextNode(props: NodeProps<CreativeNode>) {
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  return <BaseNode {...props}><p>{active?.text ?? props.data.text ?? props.data.prompt}</p>{props.data.role === "generation" && <small className="node-meta">{props.data.model} · {props.data.versions?.length ?? 0} versions</small>}</BaseNode>;
}
