import type { CanvasNodeData } from "@larpius/contracts";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";

const icons = { file: "↳", text: "T", image: "◇", group: "□" } as const;

export function BaseNode({ data, selected, children }: NodeProps<CreativeNode> & { children: React.ReactNode }) {
  const acceptsInput = data.nodeType === "text" || data.nodeType === "image";
  const hasOutput = data.nodeType !== "group";
  return (
    <article className={`sketch-node sketch-node--${data.nodeType} ${selected ? "is-selected" : ""}`}>
      {acceptsInput && <Handle id="input" type="target" position={Position.Left} className="sketch-handle" />}
      <header className="sketch-node__header">
        <span className="sketch-node__icon" aria-hidden>{icons[data.nodeType]}</span>
        <div>
          <span className="sketch-node__kind">{data.nodeType}</span>
          <h2>{data.title}</h2>
        </div>
        {data.status && <span className={`status-dot status-dot--${data.status}`} title={data.status} />}
      </header>
      <div className="sketch-node__body">{children}</div>
      {hasOutput && <Handle id="output" type="source" position={Position.Right} className="sketch-handle" />}
    </article>
  );
}

export function NodeCopy({ data }: { data: CanvasNodeData }) {
  return <p>{data.text ?? data.prompt ?? data.filename ?? "Ready for input"}</p>;
}
