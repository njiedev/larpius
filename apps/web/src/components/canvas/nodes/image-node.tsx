import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { BaseNode, NodeCopy } from "./base-node";

export function ImageNode(props: NodeProps<CreativeNode>) {
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  const preview = active?.previewUrl ?? props.data.previewUrl;
  return <BaseNode {...props}>{preview ? <Image className="image-preview image-preview--asset" src={preview} alt="" width={640} height={420} unoptimized /> : <div className="image-preview" aria-hidden><span>✦</span><i /><i /><i /></div>}<NodeCopy data={props.data} />{props.data.role === "generation" && <small className="node-meta">{props.data.model} · {props.data.versions?.length ?? 0} versions</small>}</BaseNode>;
}
