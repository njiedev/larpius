import type { CanvasNodeData } from "@larpius/contracts";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { INPUT_SPECS, OUTPUT_SPECS } from "@/features/canvas/canvas-constants";
import type { CreativeNode } from "@/features/canvas/canvas-types";

const icons = { file: "↳", text: "T", image: "◇", video: "▶", audio: "♫", group: "□" } as const;

export function BaseNode({ data, selected, children }: NodeProps<CreativeNode> & { children: React.ReactNode }) {
  const inputs = data.generationKind ? INPUT_SPECS[data.generationKind] : [];
  const outputs = data.generationKind ? OUTPUT_SPECS[data.generationKind] : [];
  return (
    <article className={`sketch-node sketch-node--${data.nodeType} ${selected ? "is-selected" : ""}`}>
      {inputs.map((input, index) => <div className={`node-input port--${input.dataType}`} style={{ top: 92 + index * 32 }} key={input.id}>
        <Handle id={input.id} type="target" position={Position.Left} className={`sketch-handle handle--${input.dataType}`} />
        <span>{input.label}</span>
      </div>)}
      <header className="sketch-node__header">
        <span className="sketch-node__icon" aria-hidden>{icons[data.nodeType]}</span>
        <div>
          <span className="sketch-node__kind">{data.generationKind} object</span>
          <h2>{data.title}</h2>
        </div>
        {data.status && <span className={`status-dot status-dot--${data.status}`} title={data.status} />}
      </header>
      <div className="sketch-node__body">{children}</div>
      {outputs.map((output, index) => <div className={`node-output port--${output.dataType}`} style={{ top: outputs.length === 1 ? "50%" : 120 + index * 48 }} key={output.id}>
        <span>{output.label}</span>
        <Handle id={output.id} type="source" position={Position.Right} className={`sketch-handle handle--${output.dataType}`} />
      </div>)}
    </article>
  );
}

export function NodeCopy({ data }: { data: CanvasNodeData }) {
  return <p>{data.text ?? data.prompt ?? data.filename ?? "Ready for input"}</p>;
}
