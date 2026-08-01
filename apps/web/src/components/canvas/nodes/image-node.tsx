import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { activeArtifact } from "@/features/canvas/artifacts";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode, SurrogateOutput } from "./base-node";

export function ImageNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = activeArtifact(props, "image");
  const queued = props.data.status === "queued";
  const running = props.data.status === "running";
  return <BaseNode {...props}><div className="object-preview object-preview--image">{active?.representation === "media" ? <><Image src={active.url} alt={props.data.role === "asset" ? "Uploaded reference" : "Generated output"} width={640} height={420} unoptimized />{active.description && <span className="image-analysis-badge">analyzed</span>}</> : active?.representation === "text" ? <SurrogateOutput label="Image brief" value={active.value} /> : <p>Image output will appear here</p>}</div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe the image you want" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" disabled={queued || running || props.data.role === "asset"} onClick={() => actions?.runNode(props.id)}>{props.data.role === "asset" ? "Uploaded reference" : queued ? "Queued" : running ? "Generating…" : "Generate image"}</button></BaseNode>;
}
