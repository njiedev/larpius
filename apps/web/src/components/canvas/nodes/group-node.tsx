import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";

const statusLabel = { idle: "ready", queued: "queued", running: "running", finished: "finished", failed: "failed", cancelled: "cancelled" } as const;

export function GroupNode({ id, data, selected }: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const running = data.status === "queued" || data.status === "running";
  return <section className={`sketch-group ${selected ? "is-selected" : ""}`}>
    <div className="sketch-group__toolbar nodrag">
      <button type="button" aria-label={running ? "Cancel workflow" : "Run workflow"} title={running ? "Cancel workflow" : "Run whole workflow"} onClick={() => void (running ? actions?.cancelGroup(id) : actions?.runGroup(id))}>{running ? "■" : "▶"}</button>
    </div>
    <header>
      <h2>{data.title}</h2>
      <small>{data.text} · {data.status ? statusLabel[data.status] : "ready"}</small>
    </header>
  </section>;
}
