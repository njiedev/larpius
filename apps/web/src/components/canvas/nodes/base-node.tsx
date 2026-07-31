import type { CanvasNodeData } from "@larpius/contracts";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";

const icons = { file: "↳", text: "T", image: "◇", group: "□" } as const;

export function BaseNode({ data, selected, children }: NodeProps<CreativeNode> & { children: React.ReactNode }) {
  const inputs = data.generationKind === "text"
    ? [{ id: "prompt", label: "brief", top: 86 }]
    : data.generationKind === "image"
      ? [{ id: "prompt", label: "prompt", top: 86 }, { id: "reference-image", label: "reference", top: 122 }]
      : [];
  const hasOutput = data.nodeType !== "group";
  return (
    <article className={`sketch-node sketch-node--${data.nodeType} ${selected ? "is-selected" : ""}`}>
      {inputs.map((input) => <div className="node-input" style={{ top: input.top }} key={input.id}>
        <Handle id={input.id} type="target" position={Position.Left} className="sketch-handle" />
        <span>{input.label}</span>
      </div>)}
      <header className="sketch-node__header">
        <span className="sketch-node__icon" aria-hidden>{icons[data.nodeType]}</span>
        <div>
          <span className="sketch-node__kind">{data.role === "generation" ? `${data.generationKind} generation` : `${data.nodeType} asset`}</span>
          <h2>{data.title}</h2>
        </div>
        {data.status && <span className={`status-dot status-dot--${data.status}`} title={data.status} />}
      </header>
      <div className="sketch-node__body">{children}</div>
      {hasOutput && <div className="node-output">
        <span>output</span>
        <Handle id="output" type="source" position={Position.Right} className="sketch-handle" />
      </div>}
    </article>
  );
}

export function NodeCopy({ data }: { data: CanvasNodeData }) {
  return <p>{data.text ?? data.prompt ?? data.filename ?? "Ready for input"}</p>;
}
