import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";

export function GroupNode({ data, selected }: NodeProps<CreativeNode>) {
  return <section className={`sketch-group ${selected ? "is-selected" : ""}`}>
    <div className="sketch-group__toolbar nodrag">
      <button type="button" aria-label="Run workflow (available next chunk)" title="Group execution is the next chunk" disabled>▷</button>
    </div>
    <header>
      <h2>{data.title}</h2>
      <small>{data.text} · ready</small>
    </header>
  </section>;
}
