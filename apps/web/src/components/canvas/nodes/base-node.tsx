import type { CanvasNodeData } from "@larpius/contracts";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { INPUT_SPECS, OUTPUT_SPECS } from "@/features/canvas/canvas-constants";
import type { CreativeNode } from "@/features/canvas/canvas-types";

export function BaseNode({ data, selected, children }: NodeProps<CreativeNode> & { children: React.ReactNode }) {
  const inputs = data.generationKind ? INPUT_SPECS[data.generationKind] : [];
  const outputs = data.generationKind ? OUTPUT_SPECS[data.generationKind] : [];
  const active = data.versions?.find((version) => version.id === data.activeVersionId);
  const model = active?.generatedBy?.model ?? data.model;
  const modelNote = active?.generatedBy?.cached ? " · cached" : active?.generatedBy || data.role === "asset" ? "" : data.model ? " · target" : "";
  return (
    <article className={`sketch-node sketch-node--${data.nodeType} ${selected ? "is-selected" : ""}`}>
      {inputs.map((input, index) => <div className={`node-input port--${input.dataType}`} style={{ top: 92 + index * 32 }} key={input.id}>
        <Handle id={input.id} type="target" position={Position.Left} className={`sketch-handle handle--${input.dataType}`} />
        <span>{input.label}</span>
      </div>)}
      <header className="sketch-node__header">
        <h2 className="visually-hidden">{data.title}</h2>
        <span className="sketch-node__model">{model}{modelNote}</span>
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

export function SurrogateOutput({ label, value }: { label: string; value: string }) {
  return <div className="surrogate-output"><span>{label}</span><p>{value}</p></div>;
}
