# Larpius

<p align="center">
  <img width="760" alt="Larpius" src="./larpis%20logo.jpg" />
</p>

Larpius turns a natural-language creative brief into a visible, editable, durably executable graph of multimodal work.

**Stack:** TypeScript · Next.js · React Flow · NestJS · Temporal · Langfuse · OpenTelemetry · PostgreSQL · pnpm · Turborepo
**Scaffolded:** Yjs collaborative state · MikroORM persistence

An agent plans typed media objects, you inspect and edit the plan, Temporal executes the graph in dependency order, immutable versions carry outputs downstream, and Langfuse makes planning and execution observable.

## What it demonstrates

- **Agent planning as product state.** Claude returns structured tool output, validated and compiled into editable canvas objects and typed edges — not prose that disappears into a chat log.
- **Durable graph execution.** NestJS starts Temporal workflows. Independent roots run together, dependents wait, and runs support retry, timeout, cancellation, and queryable status.
- **Replay-safe boundaries.** Workflow code holds orchestration only. Model calls, asset access, caching, and telemetry stay in activities and server routes.
- **Typed multimodal context.** Text, image, video, and audio ports enforce compatibility while letting several references feed one named input.
- **Versioned iteration.** Every completed run creates an immutable version. The active version becomes downstream context without erasing prior work.
- **LLM observability.** Langfuse traces planning and activities with model usage, latency, cache and repair state, errors, and scores — excluding uploaded image bytes and secrets.
- **Cost-aware execution.** Nodes run deterministically by default. Claude-backed generation is opt-in, and exact responses are cached locally.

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
2. The planner asks up to three clarification questions, and only when the answer would change the graph.
3. The validated response becomes a grouped React Flow graph with editable prompts, models, named inputs, and typed outputs.
4. Run a single object or the whole group. Temporal executes runnable nodes in dependency batches.
5. Results arrive as immutable versions you can select, rerun, and feed downstream.

Loading states report real milestones — cache lookup, planning, validation, asset storage, object creation, edge connection — rather than dressing up model chain-of-thought as reasoning.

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

**Generation modes.** `deterministic` (the default) exercises the full Temporal, context-propagation, versioning, and tracing path at no model cost. `claude` enables text-surrogate generation and uploaded-image analysis. Real image, video, and audio providers are not enabled — those nodes return clearly labeled production briefs rather than fabricated media.

**Langfuse.** Optional and fail-open. Add a project's keys to `apps/web/.env.local`; the worker reads the same file. Without both keys, Larpius exports nothing and continues normally.

```dotenv
LANGFUSE_TRACING_ENABLED=true
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_BASE_URL=https://cloud.langfuse.com
LANGFUSE_TRACING_ENVIRONMENT=local-demo
```

## Scope

The local brief-to-version loop is complete and verified. Canvas state is browser-local for now: the Yjs service and MikroORM package exist but are not yet wired to collaborative or persistent state. Semantic asset retrieval and real media providers are outside the current slice.

## Verification

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

Tests cover run routes, asset storage, typed artifact serialization, connection rules, context resolution, run serialization, dependency batching, deterministic generation, cache keys, clarification normalization and repair, planner caching, and workflow-plan validation.

Do not run `pnpm build` while `pnpm dev` is active — both write to `.next`.

## Bugs & feedback

[Open an issue](https://github.com/njiedev/larpius/issues).
