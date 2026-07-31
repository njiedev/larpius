import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode } from "./base-node";

export function VideoNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  const inputs = actions?.inputsFor(props.id) ?? [];
  return <BaseNode {...props}><div className="object-preview object-preview--video">{active?.previewUrl ? <><Image src={active.previewUrl} alt="Generated video preview" width={640} height={420} unoptimized /><b>▶</b></> : <><span>OUTPUT</span><p>Run this object to generate a video preview.</p></>}</div><label className="object-field">Prompt<textarea className="nodrag" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /></label><div className="object-context"><span>{inputs.length} connected input{inputs.length === 1 ? "" : "s"}</span><small>{props.data.model}</small></div><button className="object-generate nodrag" onClick={() => actions?.runNode(props.id)}>Generate video</button></BaseNode>;
}
