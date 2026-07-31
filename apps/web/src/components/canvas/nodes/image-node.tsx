import Image from "next/image";
import type { NodeProps } from "@xyflow/react";
import type { CreativeNode } from "@/features/canvas/canvas-types";
import { useCanvasActions } from "../canvas-actions";
import { BaseNode } from "./base-node";

export function ImageNode(props: NodeProps<CreativeNode>) {
  const actions = useCanvasActions();
  const active = props.data.versions?.find((version) => version.id === props.data.activeVersionId);
  const preview = active?.previewUrl ?? props.data.previewUrl;
  return <BaseNode {...props}><div className="object-preview object-preview--image">{preview ? <Image src={preview} alt="Generated output" width={640} height={420} unoptimized /> : <p>Image output will appear here</p>}</div><textarea className="object-prompt nodrag" aria-label="Prompt" placeholder="Describe the image you want" value={props.data.prompt ?? ""} onChange={(event) => actions?.updateNode(props.id, { prompt: event.target.value })} /><button className="object-generate nodrag" onClick={() => actions?.runNode(props.id)}>Generate image</button></BaseNode>;
}
