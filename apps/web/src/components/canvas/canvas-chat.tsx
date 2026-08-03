import Image from "next/image";
import type { ClarificationAnswer, ClarificationRequest } from "@larpius/contracts";
import { useState, type ChangeEvent, type FormEvent } from "react";
import logo from "../../../../../larpis logo.jpg";

export type ChatBrief = {
  prompt: string;
  image?: { name: string; mediaType: string; dataUrl: string };
  clarification?: { questions: ClarificationRequest["questions"]; answers: ClarificationAnswer[] };
};

type Props = {
  compact?: boolean;
  hidden?: boolean;
  notes?: string[];
  onClose?: () => void;
  onSubmit: (brief: ChatBrief, signal: AbortSignal, reportProgress: (label: string) => void) => Promise<ClarificationRequest | void>;
  onRevise?: (brief: ChatBrief, signal: AbortSignal, reportProgress: (label: string) => void) => Promise<void>;
};

type PlanningStep = { label: string; status: "complete" | "active" | "failed" | "cancelled" };

export function CanvasChat({ compact = false, hidden = false, notes = [], onClose, onSubmit, onRevise }: Props) {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<ChatBrief["image"]>();
  const [pending, setPending] = useState<AbortController>();
  const [error, setError] = useState("");
  const [clarification, setClarification] = useState<ClarificationRequest>();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [planningSteps, setPlanningSteps] = useState<PlanningStep[]>([]);
  const [activityExpanded, setActivityExpanded] = useState(true);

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
  const runPlanner = async (brief: ChatBrief) => {
    if (pending) return;
    const controller = new AbortController();
    setPending(controller);
    setError("");
    setPlanningSteps([]);
    setActivityExpanded(true);
    const reportProgress = (label: string) => setPlanningSteps((current) => {
      if (current.at(-1)?.label === label) return current;
      return [...current.map((step) => step.status === "active" ? { ...step, status: "complete" as const } : step), { label, status: "active" }];
    });
    try {
      const result = compact && onRevise ? await onRevise(brief, controller.signal, reportProgress) : await onSubmit(brief, controller.signal, reportProgress);
      setPlanningSteps((current) => current.map((step) => step.status === "active" ? { ...step, status: "complete" } : step));
      if (result) {
        setClarification(result);
        setQuestionIndex(0);
        setAnswers({});
        return;
      }
      setPrompt("");
      setImage(undefined);
      setClarification(undefined);
      setAnswers({});
    } catch (caught) {
      const message = controller.signal.aborted ? "Planning cancelled." : caught instanceof Error ? caught.message : "Planning failed. Try again.";
      setPlanningSteps((current) => current.map((step, index) => index === current.length - 1 ? { ...step, status: controller.signal.aborted ? "cancelled" : "failed" } : step));
      if (!controller.signal.aborted) setError(message);
    } finally { setPending(undefined); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!prompt.trim()) return;
    await runPlanner({ prompt: prompt.trim(), image });
  };
  const submitClarification = async () => {
    if (!clarification || !prompt.trim()) return;
    const submittedAnswers = clarification.questions.map((question): ClarificationAnswer => {
      const answer = answers[question.id];
      return answer === null ? { questionId: question.id, skipped: true } : { questionId: question.id, value: answer };
    });
    await runPlanner({ prompt: prompt.trim(), image, clarification: { questions: clarification.questions, answers: submittedAnswers } });
  };
  const currentQuestion = clarification?.questions[questionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const advance = async () => {
    if (!clarification || currentAnswer === undefined) return;
    if (questionIndex < clarification.questions.length - 1) setQuestionIndex((current) => current + 1);
    else await submitClarification();
  };
  const skip = async () => {
    if (!clarification || !currentQuestion) return;
    setAnswers((current) => ({ ...current, [currentQuestion.id]: null }));
    if (questionIndex < clarification.questions.length - 1) setQuestionIndex((current) => current + 1);
    else {
      const submittedAnswers = clarification.questions.map((question): ClarificationAnswer => {
        const answer = question.id === currentQuestion.id ? null : answers[question.id];
        return answer === null ? { questionId: question.id, skipped: true } : { questionId: question.id, value: answer };
      });
      await runPlanner({ prompt: prompt.trim(), image, clarification: { questions: clarification.questions, answers: submittedAnswers } });
    }
  };

  return <section className={`canvas-chat ${compact ? "canvas-chat--compact" : ""}`} hidden={hidden}>
    {compact && onClose && <button type="button" className="canvas-chat__close" onClick={onClose} aria-label="Hide side chat">×</button>}
    <Image className="canvas-chat__logo" src={logo} alt="Larpius" priority={!compact} />
    {!compact && <><h1>What do you want to make?</h1><p>Describe the creative outcome. Larpius will plan the steps, then let you generate each one.</p></>}
    {!!pending && <p className="canvas-chat__thinking" role="status" aria-label="Larpius is planning">larping</p>}
    {!!planningSteps.length && (!!pending || planningSteps.some((step) => step.status === "failed" || step.status === "cancelled")) && <div className="planning-activity" aria-live="polite">
      <button type="button" className="planning-activity__summary" aria-expanded={activityExpanded} onClick={() => setActivityExpanded((current) => !current)}>
        <span aria-hidden="true">⌄</span><strong>{planningSteps.length} planning step{planningSteps.length === 1 ? "" : "s"}</strong><em>{pending ? "working" : "stopped"}</em>
      </button>
      {activityExpanded && <ol>
        {planningSteps.map((step, index) => <li className={`is-${step.status}`} key={`${index}-${step.label}`}>
          <span aria-hidden="true">{step.status === "complete" ? "✓" : step.status === "failed" ? "!" : step.status === "cancelled" ? "×" : "·"}</span><p>{step.label}</p>{step.status === "active" && <i aria-hidden="true" />}
        </li>)}
      </ol>}
    </div>}
    {!!notes.length && <div className="agent-notes"><span>AGENT PLAN</span>{notes.map((note, index) => <p key={`${index}-${note}`}>{note}</p>)}</div>}
    {!!error && <p className="canvas-chat__error" role="alert">{error}</p>}
    {currentQuestion ? <div className="clarification-panel">
      <div className="clarification-panel__progress"><span>AGENT QUESTION</span><b>{questionIndex + 1} of {clarification.questions.length}</b></div>
      <h2>{currentQuestion.prompt}</h2>
      <div className="clarification-options">
        {currentQuestion.options.map((option) => <button type="button" className={currentAnswer === option ? "is-selected" : ""} onClick={() => setAnswers((current) => ({ ...current, [currentQuestion.id]: option }))} key={option}>{option}</button>)}
      </div>
      {currentQuestion.allowCustom && <input type="text" value={currentAnswer && !currentQuestion.options.includes(currentAnswer) ? currentAnswer : ""} onChange={(event) => setAnswers((current) => ({ ...current, [currentQuestion.id]: event.target.value }))} placeholder="Or type your own…" aria-label="Custom answer" />}
      <div className="clarification-panel__actions">
        <button type="button" disabled={questionIndex === 0 || !!pending} onClick={() => setQuestionIndex((current) => Math.max(0, current - 1))}>Back</button>
        <button type="button" disabled={!!pending} onClick={skip}>Skip</button>
        {pending ? <button type="button" onClick={() => pending.abort()}>Cancel</button> : <button type="button" disabled={currentAnswer === undefined || currentAnswer === ""} onClick={advance}>{questionIndex === clarification.questions.length - 1 ? "Create plan" : "Next"} <b>→</b></button>}
      </div>
    </div> : <form onSubmit={submit}>
      <textarea value={prompt} disabled={!!pending} onChange={(event) => setPrompt(event.target.value)} placeholder={compact ? "Ask for a change…" : "Create a warm editorial launch image for my product…"} aria-label="Creative request" />
      <div>
        {!compact && <label><input type="file" accept="image/*" onChange={chooseImage} /><span>{image ? image.name : "＋ Add image"}</span></label>}
        {pending ? <button type="button" onClick={() => pending.abort()}>Cancel</button> : <button type="submit" disabled={!prompt.trim()}>{compact ? "Apply change" : "Plan workflow"} <b>→</b></button>}
      </div>
    </form>}
  </section>;
}
