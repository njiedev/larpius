import type { CanvasNodeData } from "@larpius/contracts";
import type { ChangeEvent } from "react";
import type { ResolvedInput } from "@/features/canvas/context-resolver";
import type { CreativeNode } from "@/features/canvas/canvas-types";

type Props = {
  node?: CreativeNode;
  inputs: ResolvedInput[];
  onChange: (patch: Partial<CanvasNodeData>) => void;
  onRun: () => void;
  onSelectVersion: (versionId: string) => void;
};

export function NodeInspector({ node, inputs, onChange, onRun, onSelectVersion }: Props) {
  if (!node) return <aside className="node-inspector node-inspector--empty"><strong>Select a node</strong><p>Edit inputs, inspect context, and run generation here.</p></aside>;
  const { data } = node;

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange({ previewUrl: String(reader.result), filename: file.name, mediaType: file.type || "image", status: "finished" });
    reader.readAsDataURL(file);
  };

  return <aside className="node-inspector">
    <div className="inspector-heading"><span>{data.role === "generation" ? "GENERATIVE STEP" : "ASSET"}</span><strong>{data.title}</strong></div>
    {data.role === "asset" && data.nodeType === "text" && <label>Creative brief<textarea className="nodrag" value={data.text ?? ""} onChange={(event) => onChange({ text: event.target.value })} /></label>}
    {data.role === "asset" && data.nodeType === "image" && <label className="upload-control">Product image<input type="file" accept="image/*" onChange={upload} /><span>{data.filename ?? "Choose an image…"}</span></label>}
    {data.role === "generation" && <>
      <label>Model<input className="nodrag" value={data.model ?? ""} onChange={(event) => onChange({ model: event.target.value })} /></label>
      <label>Prompt<textarea className="nodrag" value={data.prompt ?? ""} onChange={(event) => onChange({ prompt: event.target.value })} /></label>
      <section className="resolved-context"><span>RESOLVED CONTEXT</span>{inputs.length ? inputs.map((input) => <div key={input.inputName}><strong>{input.inputName}</strong><small>{input.sourceTitle}{input.versionId ? ` · ${input.versionId}` : ""}</small><p>{input.value || "No value yet"}</p></div>) : <p>No connected inputs.</p>}</section>
      <button className="run-button" onClick={onRun}>Run deterministic demo</button>
      {!!data.versions?.length && <section className="version-list"><span>OUTPUT VERSIONS</span>{[...data.versions].reverse().map((version) => <button className={version.id === data.activeVersionId ? "is-active" : ""} key={version.id} onClick={() => onSelectVersion(version.id)}><strong>{version.id}</strong><small>{new Date(version.createdAt).toLocaleTimeString()}</small></button>)}</section>}
    </>}
  </aside>;
}
