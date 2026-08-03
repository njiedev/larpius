# Larpius

<p align="center">
  <img width="760" alt="Larpius" src="./larpis%20logo.jpg" />
</p>

Larpius is an agentic creative-workflow canvas that turns a natural-language brief into a visible, editable, and durably executable graph of multimodal work.

**Tech stack:** TypeScript · Next.js · React · NestJS · Temporal · Langfuse · OpenTelemetry · React Flow · PostgreSQL · pnpm · Turborepo

**Scaffolded next:** Yjs collaborative state · MikroORM persistence

The project is a focused vertical slice of the engineering behind an AI creative platform: an agent plans typed media objects, users inspect and edit the plan, Temporal executes the graph in dependency order, immutable versions carry outputs downstream, and Langfuse makes planning and execution observable.

## What it demonstrates

- **Agent planning as product state.** Claude returns structured tool output rather than prose that disappears into chat. The result is validated and converted into editable canvas objects and typed edges.
- **Durable graph execution.** NestJS starts Temporal workflows; independent roots execute together, downstream nodes wait for dependencies, and runs support retry, timeout, cancellation, and queryable status.
- **Deterministic workflow boundaries.** Temporal workflow code contains orchestration only. Model calls, asset access, caching, and telemetry stay in activities or server routes so replay remains safe.
- **Typed multimodal context.** Text, image, video, and audio ports enforce compatibility while allowing multiple references to feed the same named input.
- **Versioned creative iteration.** Every completed node run creates an immutable output version. The active version becomes downstream context without erasing prior work.
- **Agentic graph revision.** Follow-up requests revise the live typed graph while stable node IDs preserve object identity and generated versions that still match the node modality.
- **Honest model controls.** Each generation card exposes its target model while run evidence separately identifies the provider and model that actually executed.
- **LLM observability.** Langfuse traces planner calls and Temporal activities with model usage, latency, cache and repair state, errors, and objective scores—without tracing uploaded image bytes or secrets.
- **Cost-aware execution.** Node execution is deterministic by default. Claude-backed surrogate generation is explicit and exact responses are cached locally.

## System flow

```text
Creative brief + optional image
            │
            ▼
Next.js planning route ──► Claude structured tools
            │                    │
            │              clarify or plan
            ▼
Validated typed workflow graph
            │
            ▼
NestJS run API ──► Temporal workflow ──► Worker activities
                                           │
                                deterministic or Claude
                                           │
                                           ▼
                              immutable node versions
                                           │
                                           ▼
                               fresh downstream context
```

Planning and activity execution emit Langfuse observations at their non-deterministic boundaries. Temporal activity traces share the canvas group as a Langfuse session rather than introducing telemetry calls into replayable workflow code.

## Product behavior

1. A user submits a creative request and optionally uploads a product image.
2. The planner asks up to three structured clarification questions only when missing information would materially change the graph.
3. The validated response becomes a grouped React Flow graph with editable prompts, selected models, named inputs, and typed outputs.
4. The user runs one object or the entire group. Temporal executes runnable nodes in dependency batches and passes current upstream artifacts into each activity.
5. Results appear as immutable versions that can be selected, rerun, and consumed by downstream objects.
6. Follow-up chat can add, remove, reconnect, or retarget objects without replacing the workflow or discarding retained versions.

Every run opens an execution-evidence inspector backed by Temporal query state. It shows the workflow ID, dependency batches, trace session, actual provider and model, cache state, activity attempt, and measured latency.

The loading interface reports real operational milestones—cache lookup, planning, validation, asset storage, object creation, and edge connection—without presenting private model chain-of-thought as user-facing reasoning.

## Repository structure

| Package | Responsibility | Local address |
| --- | --- | --- |
| `apps/web` | Next.js chat, React Flow canvas, planning route, and planner tracing | [localhost:3000](http://localhost:3000) |
| `apps/api` | NestJS asset storage and Temporal run API | [localhost:4000](http://localhost:4000) |
| `apps/worker` | Temporal activities, generation modes, caching, and activity tracing | Temporal task queue `larpius` |
| `apps/collaboration` | Yjs WebSocket service prepared for shared canvas state | `ws://localhost:4444` |
| `packages/contracts` | Shared typed plans, artifacts, node versions, and run contracts | — |
| `packages/workflows` | Replay-safe Temporal workflow definitions | — |
| `packages/database` | MikroORM/PostgreSQL persistence foundation | — |
| PostgreSQL | Local application and Temporal infrastructure | `localhost:5432` |
| Temporal UI | Workflow inspection | [localhost:8080](http://localhost:8080) |

## Key implementation details

### Structured planning

The planner can call either `clarify` or `create_workflow_plan`. Both outputs use bounded schemas and local validation. Invalid clarification or graph output receives one constrained repair attempt. Exact requests—including attachment metadata, clarification answers, and model—use stable disk-cache keys.

### Workflow execution

Canvas state is serialized into shared run contracts and submitted through NestJS. The Temporal workflow computes dependency batches deterministically, resolves active upstream artifacts, runs independent activities concurrently, and exposes state through a query handler. Individual-card and whole-group actions use the same execution path.

### Artifacts and versions

Artifacts retain their modality while declaring whether the current representation is text or media. That lets uploaded images remain real visual assets while deterministic image, video, and audio results remain honestly labeled text briefs. Future media providers can return media representations without changing the graph contract.

### Observability

Langfuse is optional and fail-open. The Next.js process traces planning, clarification, validation, repair, caching, model usage, and errors. Worker activities trace deterministic and Claude-backed execution and correlate related activity traces through a shared session ID. Uploaded image bytes are replaced with explicit redaction metadata.

## Run locally

Requirements: [Node.js](https://nodejs.org) 20+, pnpm 11, Docker, and Docker Compose.

```bash
git clone https://github.com/njiedev/larpius.git
cd larpius
pnpm install
cp .env.example apps/web/.env.local
```

Add an Anthropic API key to `apps/web/.env.local`. New, uncached workflow plans require Claude; cached plans continue to work without it.

```dotenv
ANTHROPIC_API_KEY=your-key-here
GENERATION_MODE=deterministic
```

Start the infrastructure and applications:

```bash
pnpm dev:services
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Stop the application with `Ctrl+C`, then stop the infrastructure with `pnpm dev:services:down`.

## Generation modes

`GENERATION_MODE=deterministic` is the default. It exercises the complete Temporal, context-propagation, versioning, and tracing path without generation-model cost.

Set `GENERATION_MODE=claude` to enable Claude text-surrogate generation and uploaded-image analysis. Exact responses are cached locally. Real image, video, and audio providers are not currently enabled; those nodes return clearly labeled production briefs rather than fabricated media.

## Langfuse configuration

Create a Langfuse Cloud project and add its keys and region URL to `apps/web/.env.local`. The worker reads the same file.

```dotenv
LANGFUSE_TRACING_ENABLED=true
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_BASE_URL=https://cloud.langfuse.com
LANGFUSE_TRACING_ENVIRONMENT=local-demo
```

Keep credentials local and never commit them. Without both keys, Larpius exports nothing and continues normally.

## Current engineering scope

The complete local brief-to-version loop is implemented and verified. Canvas state is currently browser-local; the Yjs service and MikroORM package are present but are not yet connected to collaborative or persistent canvas state. Semantic asset retrieval and real media-generation providers remain outside the current slice.

## Verification

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

The test suite covers run routes, asset storage, typed artifact serialization, connection rules, context resolution, individual and grouped run serialization, dependency batching, deterministic generation, generation and image-analysis cache keys, clarification normalization and repair, planner caching, and workflow-plan validation.

Do not run `pnpm build` while `pnpm dev` is active because both write to the Next.js `.next` directory.

## Bugs & feedback

Found a bug or have an idea? [Open an issue](https://github.com/njiedev/larpius/issues).
