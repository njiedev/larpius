export function CanvasShell({ children }: { children: React.ReactNode }) {
  return <main className="canvas-shell">
    <header className="topbar">
      <div className="brand-mark"><span>L</span><div><strong>larpius</strong><small>creative lab</small></div></div>
      <div className="project-title"><span>Projects</span><b>/</b><strong>Summer campaign</strong><em>saved locally</em></div>
      <div className="topbar-actions"><div className="avatars"><span>MO</span><span>AI</span></div><button>Share</button></div>
    </header>
    <div className="canvas-stage">{children}</div>
  </main>;
}
