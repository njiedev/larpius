import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";
import type { CreativeEdge } from "@/features/canvas/canvas-types";

export function DataFlowEdge(props: EdgeProps<CreativeEdge>) {
  const [path] = getBezierPath(props);
  return <BaseEdge path={path} markerEnd={props.markerEnd} className={`data-edge data-edge--${props.data?.dataType ?? "text"}`} />;
}
