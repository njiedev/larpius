import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { activeArtifact } from "@/features/canvas/artifacts";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode, SurrogateOutput } from "./base-node";

export function VideoNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = activeArtifact(props, "video");
  const queued = props.data.status === "queued";
  const running = props.data.status === "running";
  return <BaseNode {...props}><div className="object-preview object-preview--video">{active?.representation === "media" ? <video src={active.url} controls aria-label="Generated video" /> : active?.representation === "text" ? <SurrogateOutput label="Video treatment" value={active.value} /> : <p>Video output will appear here</p>}</div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe the video you want" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" disabled={queued || running} onClick={() => actions?.runNode(props.id)}>{queued ? "Queued" : running ? "Generating…" : "Generate video"}</button></BaseNode>;
}
