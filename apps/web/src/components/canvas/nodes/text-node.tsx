import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { BaseNode, NodeCopy } from "./base-node";

export function TextNode(props: NodeProps<CreativeNode>) {
  return <BaseNode {...props}><NodeCopy data={props.data} /></BaseNode>;
}
