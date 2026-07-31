import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { BaseNode } from "./base-node";

export function FileNode(props: NodeProps<CreativeNode>) {
  return <BaseNode {...props}><div className="file-preview"><span>PDF</span><div><strong>{props.data.filename}</strong><small>{props.data.mediaType}</small></div></div></BaseNode>;
}
