import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import logo from "../../../../../larpis logo.jpg";

export type ChatBrief = { prompt: string; image?: { name: string; dataUrl: string } };

type Props = {
  compact?: boolean;
  notes?: string[];
  onSubmit: (brief: ChatBrief) => void;
};

export function CanvasChat({ compact = false, notes = [], onSubmit }: Props) {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<ChatBrief["image"]>();

  const chooseImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage({ name: file.name, dataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!prompt.trim()) return;
    onSubmit({ prompt: prompt.trim(), image });
    setPrompt("");
    setImage(undefined);
  };

  return <section className={`canvas-chat ${compact ? "canvas-chat--compact" : ""}`}>
    <Image className="canvas-chat__logo" src={logo} alt="Larpius" priority={!compact} />
    {!compact && <><h1>What do you want to make?</h1><p>Describe the creative outcome. Larpius will plan the steps, then let you generate each one.</p></>}
    {!!notes.length && <div className="agent-notes"><span>AGENT PLAN</span>{notes.map((note, index) => <p key={`${index}-${note}`}>{note}</p>)}</div>}
    <form onSubmit={submit}>
      <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={compact ? "Ask for a change…" : "Create a warm editorial launch image for my product…"} aria-label="Creative request" />
      <div>
        <label><input type="file" accept="image/*" onChange={chooseImage} /><span>{image ? image.name : "＋ Add image"}</span></label>
        <button type="submit" disabled={!prompt.trim()}>Plan workflow <b>→</b></button>
      </div>
    </form>
  </section>;
}
