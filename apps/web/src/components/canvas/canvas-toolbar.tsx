import type { CanvasNodeType } from "@larpius/contracts";
import { NODE_TYPE_LABELS } from "@/features/canvas/canvas-constants";

const icons: Record<CanvasNodeType, string> = { file: "↳", text: "T", image: "◇", group: "□" };

export function CanvasToolbar({ onAdd, onBuildWorkflow }: { onAdd: (type: CanvasNodeType) => void; onBuildWorkflow: () => void }) {
  return <aside className="canvas-toolbar" aria-label="Add to canvas">
    <span className="toolbar-caption">ADD</span>
    {(Object.keys(NODE_TYPE_LABELS) as CanvasNodeType[]).map((type) => (
      <button key={type} onClick={() => onAdd(type)} title={`Add ${NODE_TYPE_LABELS[type]} node`}>
        <span>{icons[type]}</span>{NODE_TYPE_LABELS[type]}
      </button>
    ))}
    <button className="agent-build" onClick={onBuildWorkflow} title="Ask the demo agent to build the workflow"><span>✦</span>Build workflow</button>
  </aside>;
}
