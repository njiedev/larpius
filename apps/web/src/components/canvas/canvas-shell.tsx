import Image from "next/image";
import logo from "../../../../../larpis logo.jpg";

export function CanvasShell({ children }: { children: React.ReactNode }) {
  return <main className="canvas-shell">
    <header className="topbar">
      <div className="brand-mark"><Image src={logo} alt="Larpius" priority /><small>creative lab</small></div>
      <div />
      <div className="topbar-actions"><div className="avatars"><span>MO</span><span>AI</span></div><button>Share</button></div>
    </header>
    <div className="canvas-stage">{children}</div>
  </main>;
}
