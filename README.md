# Larpius

<p align="center">
  <img width="760" alt="Larpius" src="./larpis%20logo.jpg" />
</p>

Larpius turns a natural-language creative brief into an editable React Flow graph executed by Temporal.

**Stack:** TypeScript · Next.js · React Flow · NestJS · Temporal · Langfuse · OpenTelemetry · PostgreSQL · pnpm · Turborepo
**Scaffolded:** Yjs collaborative state · MikroORM persistence

Claude plans typed media nodes from a brief, you edit the graph on the canvas, Temporal executes nodes in dependency order, each run produces an immutable version that feeds downstream inputs, and Langfuse traces both planning and execution.

## Architecture highlights

- **Structured planning:** Claude returns validated tool output compiled into editable React Flow nodes and typed edges.
- **Durable graph execution:** NestJS triggers Temporal workflows where independent root nodes run in parallel and dependents wait on upstream results, with retry, timeout, cancellation, and queryable status.
- **Replay-safe boundaries:** Workflow code handles orchestration only; model calls, asset access, caching, and telemetry stay inside worker activities and server routes.
- **Typed multimodal ports:** Text, image, video, and audio ports validate connections while allowing multiple references into a single named input.
- **Versioned outputs:** Every completed run writes an immutable version; the active version feeds downstream nodes while preserving prior runs.
- **Observability:** Langfuse traces planning and worker activities (model usage, latency, cache/repair state, errors, and scores) without exporting uploaded image bytes or secrets.
- **Deterministic default mode:** Nodes run deterministically by default so the execution path can be tested without model spend; Claude generation is opt-in and exact responses are cached locally.

## Flow

```text
creative brief + optional image
            │
            ▼
Next.js planning route ──► Claude structured tools ──► clarify or plan
            │
            ▼
   validated typed graph
            │
            ▼
NestJS run API ──► Temporal workflow ──► worker activities
            │
            ▼
  immutable node versions ──► fresh downstream context
```

1. Submit a creative request, optionally with a product image.
2. The planner asks up to three clarification questions if the answers would change the graph.
3. The validated response renders as a grouped React Flow graph with editable prompts, models, named inputs, and typed outputs.
4. Run a single node or the whole group; Temporal executes runnable nodes in dependency batches.
5. Results land as immutable versions you can select, rerun, and feed downstream.

Loading states report pipeline milestones (cache lookup, planning, validation, asset storage, object creation, edge connection) instead of raw chain-of-thought.

## Layout

| Package | Responsibility | Local address |
| --- | --- | --- |
| `apps/web` | Next.js chat, React Flow canvas, planning route, planner tracing | [localhost:3000](http://localhost:3000) |
| `apps/api` | NestJS asset storage and Temporal run API | [localhost:4000](http://localhost:4000) |
| `apps/worker` | Temporal activities, generation modes, caching, activity tracing | task queue `larpius` |
| `apps/collaboration` | Yjs WebSocket service for shared canvas state | `ws://localhost:4444` |
| `packages/contracts` | Shared plan, artifact, version, and run contracts | — |
| `packages/workflows` | Replay-safe Temporal workflow definitions | — |
| `packages/database` | MikroORM/PostgreSQL persistence foundation | — |
| PostgreSQL | Application and Temporal infrastructure | `localhost:5432` |
| Temporal UI | Workflow inspection | [localhost:8080](http://localhost:8080) |

## Run locally

Requires [Node.js](https://nodejs.org) 20+, pnpm 11, Docker, and Docker Compose.

```bash
git clone https://github.com/njiedev/larpius.git
cd larpius
pnpm install
cp .env.example apps/web/.env.local
```

Add an Anthropic API key to `apps/web/.env.local`. New plans require Claude; cached plans do not.

```dotenv
ANTHROPIC_API_KEY=your-key-here
GENERATION_MODE=deterministic
```

```bash
pnpm dev:services
pnpm dev
```

Open [localhost:3000](http://localhost:3000). `Ctrl+C` stops the apps; `pnpm dev:services:down` stops the infrastructure.

**Generation modes:** `deterministic` (default) exercises Temporal, context propagation, versioning, and tracing with no model calls. `claude` enables text generation and uploaded-image analysis. Image, video, and audio providers are not wired up yet; those nodes return labeled production briefs.

**Langfuse:** Optional and fail-open. Add keys to `apps/web/.env.local` (the worker reads the same file). Without both keys, tracing is skipped and execution continues normally.

```dotenv
LANGFUSE_TRACING_ENABLED=true
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_BASE_URL=https://cloud.langfuse.com
LANGFUSE_TRACING_ENVIRONMENT=local-demo
```

## Current scope

The local brief-to-version loop is working and tested. Canvas state is browser-local for now: the Yjs service and MikroORM package are scaffolded but not yet wired to live collaboration or persistence. Semantic asset retrieval and real media providers are not implemented yet.

## Verification

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

Tests cover run routes, asset storage, typed artifact serialization, connection rules, context resolution, run serialization, dependency batching, deterministic generation, cache keys, clarification normalization and repair, planner caching, and workflow-plan validation.

Do not run `pnpm build` while `pnpm dev` is running, since both write to `.next`.

## Bugs & feedback

[Open an issue](https://github.com/njiedev/larpius/issues).
