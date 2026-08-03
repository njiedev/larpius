import Image from "next/image";
import type { CanvasNodeVersion, WorkflowRunSnapshot } from "@larpius/contracts";
import type { CreativeNode } from "@/features/canvas/canvas-types";

export type RunInspection = {
  runId: string;
  title: string;
  snapshot: WorkflowRunSnapshot;
};

type Props = {
  mode: "versions" | "run";
  versionNode?: CreativeNode;
  run?: RunInspection;
  onClose: () => void;
  onSelectVersion: (nodeId: string, versionId: string) => void;
};

function VersionPreview({ version }: { version: CanvasNodeVersion }) {
  const artifact = Object.values(version.outputs).find(Boolean);
  if (!artifact) return <p>No output was stored for this version.</p>;
  if (artifact.representation === "media" && artifact.modality === "image") {
    return <Image src={artifact.url} alt="Version output" width={480} height={320} unoptimized />;
  }
  if (artifact.representation === "media") return <p>{artifact.description ?? artifact.url}</p>;
  return <p>{artifact.value}</p>;
}

function VersionsInspector({ node, onSelectVersion }: { node: CreativeNode; onSelectVersion: Props["onSelectVersion"] }) {
  const versions = [...(node.data.versions ?? [])].reverse();
  return <>
    <div className="canvas-inspector__heading">
      <span>VERSION COMPARE</span>
      <h2>{node.data.title}</h2>
      <p>{versions.length} immutable output{versions.length === 1 ? "" : "s"}. Selecting one changes downstream context.</p>
    </div>
    <div className="version-list">
      {versions.map((version, index) => {
        const active = version.id === node.data.activeVersionId;
        return <article className={active ? "is-active" : ""} key={version.id}>
          <header><strong>v{versions.length - index}</strong><span>{new Date(version.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>{active && <em>active</em>}</header>
          <VersionPreview version={version} />
          <footer>
            <small>{version.generatedBy ? `${version.generatedBy.provider} · ${version.generatedBy.model}` : "uploaded"}</small>
            {!active && <button type="button" onClick={() => onSelectVersion(node.id, version.id)}>Use this version</button>}
          </footer>
        </article>;
      })}
    </div>
  </>;
}

function RunInspector({ run }: { run: RunInspection }) {
  const evidence = run.snapshot.evidence;
  const states = Object.entries(run.snapshot.nodes);
  return <>
    <div className="canvas-inspector__heading">
      <span>EXECUTION EVIDENCE</span>
      <h2>{run.title}</h2>
      <p>Live orchestration state reported by the workflow query—not simulated UI timing.</p>
    </div>
    <dl className="run-facts">
      <div><dt>Status</dt><dd className={`run-status is-${run.snapshot.status}`}>{run.snapshot.status}</dd></div>
      <div><dt>Engine</dt><dd>{evidence?.engine ?? "Temporal"}</dd></div>
      <div><dt>Batch</dt><dd>{evidence ? `${evidence.currentBatch} / ${evidence.totalBatches}` : "Starting"}</dd></div>
      <div><dt>Run ID</dt><dd title={run.runId}>{run.runId}</dd></div>
      {evidence && <div><dt>Trace session</dt><dd title={evidence.traceSessionId}>{evidence.traceSessionId}</dd></div>}
    </dl>
    {!!evidence?.batches.length && <section className="run-batches">
      <h3>Dependency batches</h3>
      {evidence.batches.map((batch, index) => <div className={evidence.currentBatch === index + 1 && run.snapshot.status === "running" ? "is-current" : evidence.currentBatch > index + 1 || run.snapshot.status === "finished" ? "is-complete" : ""} key={index}>
        <span>{index + 1}</span><p>{batch.join(" · ")}</p><em>{evidence.currentBatch === index + 1 && run.snapshot.status === "running" ? "running" : evidence.currentBatch > index + 1 || run.snapshot.status === "finished" ? "done" : "waiting"}</em>
      </div>)}
    </section>}
    <section className="run-objects">
      <h3>Object evidence</h3>
      {states.map(([nodeId, state]) => <article key={nodeId}>
        <header><strong>{nodeId}</strong><em>{state.status}</em></header>
        {state.version?.generatedBy && <p>{state.version.generatedBy.provider} · {state.version.generatedBy.model}<br />attempt {state.version.generatedBy.attempt ?? 1} · {state.version.generatedBy.latencyMs ?? 0} ms{state.version.generatedBy.cached ? " · cache hit" : ""}</p>}
        {state.error && <p>{state.error}</p>}
      </article>)}
    </section>
  </>;
}

export function CanvasInspector({ mode, versionNode, run, onClose, onSelectVersion }: Props) {
  if (mode === "versions" && !versionNode) return null;
  if (mode === "run" && !run) return null;
  return <aside className="canvas-inspector" aria-label={mode === "versions" ? "Version comparison" : "Execution evidence"}>
    <button className="canvas-inspector__close" type="button" onClick={onClose} aria-label="Close inspector">×</button>
    {mode === "versions" && versionNode ? <VersionsInspector node={versionNode} onSelectVersion={onSelectVersion} /> : run ? <RunInspector run={run} /> : null}
  </aside>;
}
