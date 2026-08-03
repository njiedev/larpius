import type { CanvasNodeData } from "@larpius/contracts";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { INPUT_SPECS, MODEL_OPTIONS, OUTPUT_SPECS } from "@/features/canvas/canvas-constants";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";

export function BaseNode({ id, data, selected, children }: NodeProps<CreativeNode> & { children: React.ReactNode }) {
  const actions = useCanvasActions();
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
        {data.generationKind && data.role === "generation" ? <label className="node-model nodrag" title="Target model. Execution evidence shows the provider that actually ran.">
          <span>Target</span>
          <select aria-label={`Target model for ${data.title}`} value={data.model ?? ""} onChange={(event) => actions?.updateNode(id, { model: event.target.value })}>
            {!MODEL_OPTIONS[data.generationKind].some((option) => option.value === data.model) && data.model && <option value={data.model}>{data.model}</option>}
            {MODEL_OPTIONS[data.generationKind].map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </label> : <span className="sketch-node__model">{model}{modelNote}</span>}
        {!!data.versions?.length && <button type="button" className="node-versions nodrag" onClick={() => actions?.inspectVersions(id)} aria-label={`Inspect ${data.versions.length} versions`}>{data.versions.length}v</button>}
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
