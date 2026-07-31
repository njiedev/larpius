import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode } from "./base-node";

export function VideoNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  return <BaseNode {...props}><div className="object-preview object-preview--video">{active?.previewUrl ? <><Image src={active.previewUrl} alt="Generated video preview" width={640} height={420} unoptimized /><b>▶</b></> : <p>Video output will appear here</p>}</div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe the video you want" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" onClick={() => actions?.runNode(props.id)}>Generate video</button></BaseNode>;
}
