export type CanvasAddKind = "text" | "image" | "video" | "audio";

const tools: Array<{ kind: CanvasAddKind; icon: string; label: string }> = [
  { kind: "text", icon: "T", label: "Text" },
  { kind: "image", icon: "◇", label: "Image" },
  { kind: "video", icon: "▶", label: "Video" },
  { kind: "audio", icon: "♫", label: "Audio" },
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
