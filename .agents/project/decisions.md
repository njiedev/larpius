# Decisions

Record only choices with meaningful consequences. Routine implementation choices do not belong here.

## Active decision points

### Semantic asset retrieval timing

- Context: The target stack names Turbopuffer, while semantic retrieval adds infrastructure to the first vertical slice.
- Agent recommendation: Design the asset-search interface from the start, but add Turbopuffer after node generation and collaboration work end to end.
- Credible alternatives: Include Turbopuffer in the initial scaffold.
- Material tradeoff: Deferral gets the central workflow visible sooner, but temporarily leaves one named backend technology unproven.
- Owner/status: Undecided

## Implemented decisions

### 2026-08-01 — Default node execution to deterministic mode

- Context: Claude text surrogates are inexpensive but still create avoidable variable cost while the current goal is to demonstrate orchestration and observability rather than media quality.
- Choice: Make deterministic node generation and image-analysis fallback the default even when an Anthropic key exists. Retain the cached Claude implementation behind the explicit `GENERATION_MODE=claude` opt-in; keep the workflow planner Claude-backed.
- Why: The user explicitly chose deterministic generation for now, and deterministic Temporal activities still provide meaningful Langfuse timing, hierarchy, cache/mode, output, and error traces.
- Alternatives considered: Continue selecting Claude automatically whenever a key is present, or remove the Claude path entirely.
- Consequences: Normal group/card runs have no model-call cost; real token/cost observations appear only when Claude mode is deliberately enabled. Uploaded images are not visually analyzed in default mode unless they already carry a description.
- Evidence: `apps/worker/src/activities.ts`, `.env.example`, and `README.md`

### 2026-08-01 — Add optional Langfuse Cloud tracing at non-deterministic boundaries

- Context: The demo needs agent observability that is visible and product-relevant without making Langfuse a runtime dependency or violating Temporal workflow replay determinism.
- Choice: Use the official Langfuse TypeScript SDK and OpenTelemetry exporter in the Next.js planner process and Temporal worker activities. Correlate activity traces through a canvas-group session, trace deterministic and Claude-backed paths, record cache/repair/model/token/error data, and add simple objective validity/output scores. Keep tracing disabled unless Cloud credentials are present and never trace uploaded image bytes or secrets.
- Why: This makes planning and execution inspectable in both no-cost and model-backed demos while keeping SDK calls out of Temporal workflow code and preserving normal behavior when Langfuse is unavailable.
- Alternatives considered: Instrument Temporal workflow code directly, depend on automatic HTTP instrumentation, self-host Langfuse, or trace only paid model calls.
- Consequences: Langfuse Cloud receives demo prompts and text outputs when configured; node activities appear as separate traces grouped into one session rather than one replay-sensitive workflow trace. A live trace audit requires local Langfuse credentials.
- Evidence: `apps/web/src/instrumentation.ts`, `apps/web/src/app/api/plan/route.ts`, `apps/worker/src/instrumentation.ts`, `apps/worker/src/activities.ts`, and `apps/worker/src/claude-generation.ts`

### 2026-08-01 — Let the planner author bounded clarification questions

- Context: Short creative requests can omit choices that materially affect workflow modality, structure, prompts, and model selection. Creating a workflow immediately either hides assumptions or forces the user to restate the whole brief.
- Choice: Give the planner a structured `clarify` tool alongside `create_workflow_plan`. The model may author one to three concise questions with two to four suggested answers and optional custom input. The application normalizes safe question IDs locally, allows one forced repair for other invalid clarification structures, renders the questions, submits answered or skipped results, and then forces the planner to return the final workflow plan.
- Why: Model-authored questions adapt to the actual ambiguity while deterministic schemas, validation, UI behavior, and the two-stage protocol keep the interaction reliable.
- Alternatives considered: Use a fixed question bank, always plan with inferred defaults, or allow free-form clarification text in chat.
- Consequences: Planning can now require a second request, or one additional repair request when clarification output is structurally invalid. Trivial ID formatting does not incur that cost, answered requests have distinct cache keys, attachments are uploaded only after a final plan exists, and the planner cannot repeatedly clarify an already answered request.
- Evidence: `apps/web/src/app/api/plan/route.ts`, `apps/web/src/features/planner/clarification.ts`, `apps/web/src/components/canvas/canvas-chat.tsx`, and focused validation/cache tests

### 2026-08-01 — Use one execution path for cards and groups

- Context: Group play already ran durably through NestJS and Temporal, but a card's Generate button still produced a browser-only fake result.
- Choice: Send individual-card runs through the same backend workflow while making only the selected card runnable and supplying its direct upstream active versions as finished context.
- Why: The visible Generate button should demonstrate the real orchestration and caching behavior without unexpectedly rerunning an entire workflow.
- Alternatives considered: Keep the card shortcut local, rerun all ancestors automatically, or remove card-level generation until later.
- Consequences: Card and group runs now share retries, status, Claude generation, cache behavior, and immutable versions. A card and its parent group are prevented from running over each other.
- Evidence: `apps/web/src/components/canvas/creative-canvas.tsx`, `apps/web/src/features/canvas/workflow-runs.ts`, and focused run-request tests

### 2026-08-01 — Use low-cost Claude calls for creative briefs

- Context: Text surrogates needed to prove that changed prompts and upstream context produce genuinely different model results without paying for media generation.
- Choice: Run each creative node as a Claude Haiku text request inside the Temporal worker, with modality-specific instructions, bounded prompt/output sizes, at most two transient attempts, a per-run call cap, and an exact disk cache keyed by the full effective node input.
- Why: The user approved using one inexpensive model for every modality while caching exact reruns to minimize repeated spending.
- Alternatives considered: Keep deterministic text, use the more expensive planner model, batch the entire graph into one model call, or call a separate media provider for each modality.
- Consequences: Independent nodes remain separately observable and rerunnable, changed upstream context creates a cache miss, exact repeats avoid another provider call, and deterministic mode remains available when no key is configured.
- Evidence: `apps/worker/src/claude-generation.ts`, `apps/worker/src/generation-cache.ts`, `apps/worker/src/activities.ts`, worker tests, and live cache verification

### 2026-08-01 — Represent generated media as typed text surrogates

- Context: The demo needs to prove that edits and connected context change what a model receives without requiring paid image, video, and audio generation.
- Choice: Keep text, image, video, and audio as distinct edge modalities while allowing each output artifact to declare whether its current representation is text or media. Uploaded images remain media artifacts and render their actual preview; generated media currently returns clearly labeled text briefs.
- Why: The user explicitly chose a cost-controlled workflow that demonstrates real context propagation without pretending that textual results are generated media.
- Alternatives considered: Collapse every port to text, keep decorative fake media previews, or integrate several paid media providers immediately.
- Consequences: Context resolution passes a media artifact's description downstream while retaining its preview URL, generated image/video/audio cards display honest textual surrogates, and a future provider can return a media representation without changing the graph contract.
- Evidence: `packages/contracts/src/index.ts`, `apps/web/src/features/canvas/artifacts.ts`, the media node components, and focused artifact/context tests

### 2026-07-31 — Put grouped execution behind NestJS and Temporal

- Context: Browser-local dependency execution proved the interaction but could not survive a browser or application-process interruption and did not demonstrate the target orchestration stack.
- Choice: Serialize the grouped graph into shared run contracts, start it through NestJS, execute dependency batches in a Temporal workflow, run deterministic generation as retryable worker activities, and poll run state from the canvas. The group control also cancels the active Temporal run.
- Why: The user approved finishing durable orchestration before deciding whether to pay for real generation providers.
- Alternatives considered: Keep execution in the browser, add a direct NestJS job loop without Temporal, or wait to add orchestration until real providers were selected.
- Consequences: Group execution now has a durable run ID, retries, activity timeouts, queryable status, and cancellation without model cost. Yjs remains responsible only for future collaborative canvas editing, while PostgreSQL persistence and real providers remain separate later increments.
- Evidence: `apps/api/src/runs.controller.ts`, `apps/api/src/runs.service.ts`, `packages/workflows/src/workflows.ts`, `apps/worker/src/activities.ts`, and browser/API integration verification

### 2026-07-31 — Use Claude for validated workflow planning

- Context: The chat-first experience needed a real agent to construct typed, unexecuted canvas workflows without allowing malformed model output to break the canvas.
- Choice: Use the Anthropic Messages API behind the Next.js planning route with structured tool output, explicit media-port rules, local validation, one automatic repair attempt, and an exact-request disk cache keyed by prompt, attachment metadata, model, and cache version.
- Why: The user selected Claude based on available credentials and explicitly requested response caching and automatic repair.
- Alternatives considered: Retain the deterministic local planner, use another hosted model provider, or accept unvalidated planner output.
- Consequences: Planning is model-backed while generation remains local and deterministic. Cached requests bypass Anthropic, and changing the prompt, attachment metadata, model, or cache version creates a cache miss.
- Evidence: `apps/web/src/app/api/plan/route.ts`, `apps/web/src/features/planner/plan-cache.ts`, and `apps/web/src/features/planner/workflow-plan.ts`

### 2026-07-31 — Allow multiple sources on one named input

- Context: Direct product observation showed several media objects feeding the same named context input.
- Choice: Permit multiple compatible incoming edges on one target handle while continuing to reject incompatible types, exact duplicates, self-connections, and cycles.
- Why: The user supplied a Melius workflow screenshot and explicitly corrected the earlier single-value-input assumption.
- Alternatives considered: Restrict each named input to one edge or replace its existing edge when a new source is connected.
- Consequences: Input resolution returns every connected source, planner validation permits shared target handles, and generation receives the combined context.
- Evidence: `apps/web/src/features/canvas/connection-rules.ts`, `apps/web/src/features/canvas/context-resolver.ts`, and focused tests

### 2026-07-31 — Execute agent plans as grouped dependency graphs

- Context: The planned objects needed to behave as one visible workflow with a single run action, matching the observed grouped workflow interaction.
- Choice: Place each agent-created plan in a native React Flow parent group and execute its generative members in topological batches. Uploaded assets are treated as ready context; independent roots may run together; downstream objects wait for internal dependencies.
- Why: The user explicitly approved grouping agent-created objects and running the complete workflow from the group play control.
- Alternatives considered: Keep plans as unrelated canvas objects, run every object simultaneously without dependency ordering, or require users to run every card manually.
- Consequences: Group membership is represented by React Flow parent relationships, local execution appends immutable versions in dependency order, and the same execution boundary can later be moved behind the API and Temporal.
- Evidence: `apps/web/src/features/canvas/group-execution.ts`, `apps/web/src/components/canvas/creative-canvas.tsx`, and browser verification

### 2026-07-31 — Use media-typed ports as the canvas contract

- Context: Direct product observation showed that creative objects accept multiple media-specific inputs and that a video object can emit more than one kind of result.
- Choice: Treat text, image, video, and audio as first-class data types. Inputs live on the left, outputs on the right, and connection validity is determined by the specific source and target handles. Text accepts text/image/video; image accepts text/image; video accepts text, starting frame, last frame, reference image, video, and audio and emits video, last frame, and audio; audio accepts text and emits audio.
- Why: The user supplied the observed node contract and asked for the canvas objects to reflect it before connecting a real agent.
- Alternatives considered: Keep one generic output per object or model each output as a separate node.
- Consequences: Edges must retain source and target handle IDs, context resolution must select the requested output from a multi-output version, and future model adapters can declare which subset of the shared modality contract they support.
- Evidence: User-provided Melius screenshot and implemented canvas tests

### 2026-07-31 — Unify assets and generators as creative objects

- Context: Direct product observation showed that Melius presents media as objects that both display an output and expose a generator, rather than separating passive asset cards from generation cards.
- Choice: Model each supported modality as one creative object with typed inputs, an output preview, model, editable prompt, Generate action, and immutable versions. Uploaded or authored content becomes an initial version of that object. Start the primary flow in chat, then let the agent create unexecuted objects for the user to review and run.
- Why: The user explicitly corrected the earlier asset-versus-generation interpretation and requested the chat-first, agent-planned interaction.
- Alternatives considered: Preserve separate asset and generation node categories with an inspector-driven workflow.
- Consequences: React Flow node types represent media modality, not whether a card is passive or executable. The manual toolbar remains supporting functionality; the primary experience is chat to visible plan to user-triggered generation.
- Evidence: User direction and implemented web interaction

### 2026-07-31 — Narrow the first workflow around visible agent execution

- Context: The original three-concept collaborative demonstration included substantial canvas, collaboration, retrieval, trace, and evaluation work before proving the central product interaction.
- Choice: Supersede the initial three-concept scope with one product image, one creative brief, one visible text-analysis step, and one visible image-generation step. Prioritize named inputs, editable model prompts, resolved context, reruns, immutable versions, and downstream propagation; layer real providers, Temporal, persistence, collaboration, retrieval, and advanced observability afterward.
- Why: The user explicitly prioritized reaching a working creative workflow as quickly as possible and clarified that the product's important behavior is making an agent's plan visible, editable, and executable at the node level.
- Alternatives considered: Continue with the original three-concept collaborative workflow and its supporting infrastructure before implementing execution.
- Consequences: Grouping, undo/redo, multi-concept fan-out, two-client collaboration, semantic retrieval, agent region claiming, rich traces, and evaluations are no longer prerequisites for the first executable increment. The existing first-convincing-workflow decision remains as superseded history.
- Evidence: User direction and the supplied Melius onboarding transcript

### 2026-07-31 — Canvas and durable state ownership

- Context: The interactive canvas needed a state boundary that would remain coherent when local React state is replaced by collaborative state.
- Choice: Yjs will own collaboratively editable canvas fields; PostgreSQL will own assets, runs, versions, and model outputs while persisting Yjs updates or snapshots without dual-writing individual node fields.
- Why: The user approved the recommended approach before canvas implementation began.
- Alternatives considered: Make PostgreSQL canonical for node content and use Yjs only as an editing transport.
- Consequences: Canvas actions are isolated from rendering state so a Yjs-backed store can replace the current local state; snapshot/update persistence must be added with the collaboration chunk.
- Evidence: User approval and the canvas implementation plan

### 2026-07-31 — React Flow canvas interaction engine

- Context: The first product surface requires reliable infinite-canvas navigation, node manipulation, and typed connections.
- Choice: Use `@xyflow/react` as the interaction engine with controlled application state and custom Larpius nodes, edges, and validation.
- Why: It provides the interaction primitives while keeping product schemas and the hand-drawn visual language application-owned.
- Alternatives considered: Build pan, zoom, selection, and edge routing directly.
- Consequences: React Flow remains the canvas interaction layer and its types remain frontend-only; shared contracts and application-owned domain code independently describe context resolution, execution, versions, and agent planning.
- Evidence: `apps/web/src/components/canvas/creative-canvas.tsx`

### 2026-07-31 — Excalidraw-inspired visual direction

- Context: The project needed a visual identity distinct from Melius.
- Choice: Closely follow Excalidraw's clean application chrome: neutral canvas, white floating islands, compact Assistant typography, violet interaction states, consistent eight-pixel radii, and restrained layered shadows. Reserve hand-drawn character for canvas content rather than global controls.
- Why: After reviewing the initial rustic interpretation, the user requested that the interface match Excalidraw much more closely with only Larpius-specific product differences.
- Alternatives considered: A dark, polished creative-tool interface closer to Melius.
- Consequences: Workflow nodes and Larpius branding remain distinct, while navigation, toolbars, selection, responsive behavior, spacing, and surface styling use the audited Excalidraw design system.
- Evidence: User direction and direct visual audit of Excalidraw

### 2026-07-31 — Workspace structure

- Context: The system requires several separately running TypeScript processes with shared contracts.
- Choice: Use a pnpm workspace with Turborepo, separate `web`, `api`, `worker`, and `collaboration` applications, plus shared packages.
- Why: The user authorized starting the scaffold using the recommended defaults.
- Alternatives considered: Nx or separate repositories.
- Consequences: One install and root command coordinate all application processes.
- Evidence: `package.json`, `pnpm-workspace.yaml`, and `turbo.json`

### 2026-07-31 — Yjs collaboration

- Context: The demo must show direct CRDT understanding.
- Choice: Use Yjs with a local WebSocket synchronization server.
- Why: It exposes the collaboration mechanics rather than hiding them behind a managed service.
- Alternatives considered: Automerge or a managed collaboration platform.
- Consequences: The project owns Yjs document modeling, presence, synchronization, and persistence decisions.
- Evidence: `apps/collaboration/package.json`

### 2026-07-31 — Dockerized local infrastructure

- Context: PostgreSQL and Temporal must run reproducibly on one development machine.
- Choice: Run PostgreSQL, Temporal, and Temporal UI through Docker Compose while running TypeScript application processes on the host.
- Why: These are third-party infrastructure services, and containers make their versions and startup repeatable.
- Alternatives considered: Install all services directly on the host or containerize every application process.
- Consequences: The demo has multiple localhost ports but one documented startup flow.
- Evidence: `docker-compose.yml` and `README.md`

### 2026-07-31 — Project purpose

- Context: The repository needed a durable definition of success.
- Choice: Build a portfolio project demonstrating understanding of Melius's technology stack and business logic.
- Why: The user intends the project to provide evidence of readiness for the Melius internship.
- Alternatives considered: A general learning prototype.
- Consequences: Architectural and product decisions should emphasize demonstrable relevance to Melius.
- Evidence: User direction and `INTERNSHIP_BRIEF.md`

### 2026-07-31 — First convincing workflow

- Context: The project needed one complete interaction around which to constrain scope.
- Choice: A user supplies a product image and brand guide, and an agent constructs and runs three advertising concepts.
- Why: The user approved this demonstration.
- Alternatives considered: Unknown.
- Consequences: Initial node types, agent tools, orchestration, traces, and evaluations should support this workflow.
- Evidence: User direction

### 2026-07-31 — Use the target stack directly

- Context: A simpler prototype stack could reduce early setup time.
- Choice: Begin with Melius's named stack rather than planning temporary substitutes.
- Why: The user wants the project to demonstrate understanding of that specific stack and wants to move quickly.
- Alternatives considered: Add Temporal and CRDT collaboration after building with simpler substitutes.
- Consequences: Early scaffolding must account for Next.js, NestJS, MikroORM, PostgreSQL, Temporal, and CRDT state boundaries.
- Evidence: User direction

### 2026-07-31 — Exclude complete product duplication

- Context: Melius includes many product surfaces beyond the core canvas workflow.
- Choice: Build a focused vertical slice under original branding.
- Why: The project is intended to demonstrate understanding, not reproduce every Melius feature.
- Alternatives considered: Full visual and feature clone.
- Consequences: Timeline editing, billing, desktop, Slack, large provider coverage, and enterprise features are deferred.
- Evidence: `ARCHITECTURE_ASSESSMENT.md` and user conversation

### 2026-07-31 — Optimize for a CEO demo

- Context: The expected presentation format was clarified after the initial project draft.
- Choice: Build a hackathon-style local prototype rather than a deployment-ready product.
- Why: The user's goal is to demonstrate the system directly to the Melius CEO.
- Alternatives considered: A maintained, publicly deployed portfolio application.
- Consequences: Demo reliability, visible product behavior, and target-stack coverage take priority over production authentication, scalability, deployment, and infrastructure hardening.
- Evidence: User direction

### 2026-08-01 — Analyze uploaded images only when a workflow needs them

- Context: Uploaded references need to stay visually useful on the canvas while still becoming cheap, inspectable text context for downstream generation.
- Choice: Store supported image uploads locally under a content-derived ID, keep the actual image as the node output, and ask Claude for a concise visual description only when a connected runnable node first consumes it. Cache that description by the actual file bytes and analysis model.
- Why: This preserves the real upload experience, avoids carrying large base64 payloads through Temporal, and prevents paying to analyze an attachment that never participates in a run.
- Alternatives considered: Analyze every image at upload time, pass raw image bytes through workflow payloads, or replace the visible upload with text immediately.
- Consequences: Temporal carries a short local asset URL, downstream steps receive the cached text description, and the source card can show that it has been analyzed without losing its original preview.
- Evidence: `apps/api/src/assets.service.ts`, `apps/worker/src/activities.ts`, `packages/workflows/src/workflows.ts`, and focused storage/cache tests
