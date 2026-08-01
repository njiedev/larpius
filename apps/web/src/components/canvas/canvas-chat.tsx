import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import logo from "../../../../../larpis logo.jpg";

export type ChatBrief = { prompt: string; image?: { name: string; mediaType: string; dataUrl: string } };

type Props = {
  compact?: boolean;
  notes?: string[];
  onSubmit: (brief: ChatBrief, signal: AbortSignal) => Promise<void>;
};

export function CanvasChat({ compact = false, notes = [], onSubmit }: Props) {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<ChatBrief["image"]>();
  const [pending, setPending] = useState<AbortController>();
  const [error, setError] = useState("");

  const chooseImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG, GIF, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => setImage({ name: file.name, mediaType: file.type || "image/*", dataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!prompt.trim() || pending) return;
    const controller = new AbortController();
    setPending(controller);
    setError("");
    try {
      await onSubmit({ prompt: prompt.trim(), image }, controller.signal);
      setPrompt("");
      setImage(undefined);
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Planning failed. Try again.");
    } finally { setPending(undefined); }
  };

  return <section className={`canvas-chat ${compact ? "canvas-chat--compact" : ""}`}>
    <Image className="canvas-chat__logo" src={logo} alt="Larpius" priority={!compact} />
    {!compact && <><h1>What do you want to make?</h1><p>Describe the creative outcome. Larpius will plan the steps, then let you generate each one.</p></>}
    {!!pending && <p className="canvas-chat__thinking" role="status" aria-label="Larpius is planning">larping</p>}
    {!!notes.length && <div className="agent-notes"><span>AGENT PLAN</span>{notes.map((note, index) => <p key={`${index}-${note}`}>{note}</p>)}</div>}
    {!!error && <p className="canvas-chat__error" role="alert">{error}</p>}
    <form onSubmit={submit}>
      <textarea value={prompt} disabled={!!pending} onChange={(event) => setPrompt(event.target.value)} placeholder={compact ? "Ask for a change…" : "Create a warm editorial launch image for my product…"} aria-label="Creative request" />
      <div>
        <label><input type="file" accept="image/*" onChange={chooseImage} /><span>{image ? image.name : "＋ Add image"}</span></label>
        {pending ? <button type="button" onClick={() => pending.abort()}>Cancel</button> : <button type="submit" disabled={!prompt.trim()}>Plan workflow <b>→</b></button>}
      </div>
    </form>
  </section>;
}
