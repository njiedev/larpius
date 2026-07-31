import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";

export function GroupNode({ data, selected }: NodeProps<CreativeNode>) {
  return <section className={`sketch-group ${selected ? "is-selected" : ""}`}><span>03</span><h2>{data.title}</h2><small>generated directions</small></section>;
}
