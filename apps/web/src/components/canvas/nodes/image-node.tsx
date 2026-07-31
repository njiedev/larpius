import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { BaseNode, NodeCopy } from "./base-node";

export function ImageNode(props: NodeProps<CreativeNode>) {
  return <BaseNode {...props}><div className="image-preview" aria-hidden><span>✦</span><i /><i /><i /></div><NodeCopy data={props.data} /></BaseNode>;
}
