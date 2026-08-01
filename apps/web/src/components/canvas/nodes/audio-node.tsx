import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { activeArtifact } from "@/features/canvas/artifacts";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode, SurrogateOutput } from "./base-node";

export function AudioNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = activeArtifact(props, "audio");
  const queued = props.data.status === "queued";
  const running = props.data.status === "running";
  return <BaseNode {...props}><div className={`object-preview object-preview--audio ${active ? "has-output" : ""}`}>{active?.representation === "media" ? <audio src={active.url} controls aria-label="Generated audio" /> : active?.representation === "text" ? <SurrogateOutput label="Audio direction" value={active.value} /> : <><div className="audio-wave" aria-label="No audio yet">{[14, 26, 18, 34, 22, 29, 13, 31, 19, 25].map((height, index) => <i key={index} style={{ height }} />)}</div><p>Audio output will appear here</p></>}</div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe what you want spoken" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" disabled={queued || running} onClick={() => actions?.runNode(props.id)}>{queued ? "Queued" : running ? "Generating…" : "Generate audio"}</button></BaseNode>;
}
