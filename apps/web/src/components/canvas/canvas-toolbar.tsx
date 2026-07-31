export type CanvasAddKind = "text-asset" | "image-asset" | "text-generation" | "image-generation";

const tools: Array<{ kind: CanvasAddKind; icon: string; label: string }> = [
  { kind: "text-asset", icon: "T", label: "Brief" },
  { kind: "image-asset", icon: "◇", label: "Image asset" },
  { kind: "text-generation", icon: "✦", label: "Text generation" },
  { kind: "image-generation", icon: "✦", label: "Image generation" },
];

export function CanvasToolbar({ onAdd }: { onAdd: (kind: CanvasAddKind) => void }) {
  return <aside className="canvas-toolbar" aria-label="Add to canvas">
    <span className="toolbar-caption">ADD</span>
    {tools.map((tool) => (
      <button key={tool.kind} onClick={() => onAdd(tool.kind)} title={`Add ${tool.label} node`}>
        <span>{tool.icon}</span>{tool.label}
      </button>
    ))}
  </aside>;
}
