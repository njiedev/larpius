import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { activeArtifact } from "@/features/canvas/artifacts";
import { BaseNode } from "./base-node";

export function TextNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = activeArtifact(props, "text");
  const output = active?.representation === "text" ? active.value : undefined;
  const queued = props.data.status === "queued";
  const running = props.data.status === "running";
  return <BaseNode {...props}><div className={`object-preview object-preview--text ${output ? "has-output" : ""}`}><p>{output ?? "Text output will appear here"}</p></div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe the text you want" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" disabled={queued || running} onClick={() => actions?.runNode(props.id)}>{queued ? "Queued" : running ? "Generating…" : "Generate text"}</button></BaseNode>;
}
