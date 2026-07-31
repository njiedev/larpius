import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode } from "./base-node";

export function AudioNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  const inputs = actions?.inputsFor(props.id) ?? [];
  return <BaseNode {...props}><div className={`object-preview object-preview--audio ${active ? "has-output" : ""}`}><span>OUTPUT</span><div className="audio-wave" aria-label={active ? "Generated audio" : "No audio yet"}>{[14, 26, 18, 34, 22, 29, 13, 31, 19, 25].map((height, index) => <i key={index} style={{ height }} />)}</div><p>{active ? "Generated audio ready" : "Run this object to generate audio."}</p></div><label className="object-field">Prompt<textarea className="nodrag" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /></label><div className="object-context"><span>{inputs.length} connected input{inputs.length === 1 ? "" : "s"}</span><small>{props.data.model}</small></div><button className="object-generate nodrag" onClick={() => actions?.runNode(props.id)}>Generate audio</button></BaseNode>;
}
