import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode } from "./base-node";

export function ImageNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  const preview = active?.previewUrl ?? props.data.previewUrl;
  const inputs = actions?.inputsFor(props.id) ?? [];
  return <BaseNode {...props}><div className="object-preview object-preview--image">{preview ? <Image src={preview} alt="Generated output" width={640} height={420} unoptimized /> : <><span>OUTPUT</span><p>Run this object to generate an image.</p></>}</div><label className="object-field">Prompt<textarea className="nodrag" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /></label><div className="object-context"><span>{inputs.length} connected input{inputs.length === 1 ? "" : "s"}</span><small>{props.data.model}</small></div><button className="object-generate nodrag" onClick={() => actions?.runNode(props.id)}>Generate image</button></BaseNode>;
}
