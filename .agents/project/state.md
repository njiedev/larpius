# Current State

Last verified: 2026-08-01

## Working

- Melius product, architecture, and internship research has been recorded.
- The intended project outcome and first convincing demonstration have been established.
- Agent-facing project context has been initialized.
- Git is initialized on the `main` branch.
- A pnpm/Turborepo workspace contains Next.js, NestJS, Temporal worker, Yjs collaboration, shared contracts, database, and workflow packages.
- Docker Compose starts PostgreSQL, Temporal, and Temporal UI.
- The NestJS API exposes `/health` plus Temporal-backed run start, status, and cancellation endpoints on port 4000.
- The Temporal worker polls the `larpius` task queue and executes deterministic text-surrogate generation activities by default. Claude-backed generation remains an explicit opt-in with retries, timeouts, and exact-response caching.
- The Yjs WebSocket server listens on port 4444.
- The generated Next.js application runs on port 3000.
- The web application presents a full-screen React Flow creative canvas with monochrome doodle-style chrome, Excalifont text, white floating islands, colored media ports, and responsive desktop/mobile toolbars.
- Text, image, video, and audio objects can be selected, dragged, created from a toolbar, deleted, and connected through typed handles.
- The canvas includes pan, zoom, fit-view, minimap, responsive controls, agent-planned workflow construction, and cycle/duplicate/type connection validation.
- Connection validation covers compatible handles, exact duplicate edges, cycles, and multiple compatible sources entering the same named input.
- The development runtime no longer calls a React Flow hook outside its provider, and the local-network development origin is configured.
- The application starts with a Larpius-branded chat. Submitting a request calls a Claude-backed planner and creates visible plan notes plus connected, unexecuted text, image, video, and audio objects while retaining a compact chat panel.
- When a request omits a consequential creative choice, the planner can author one to three structured clarification questions. Safe question IDs are normalized locally, other invalid clarification structures receive one bounded repair attempt, and the chat renders suggested and custom answers with back and skip controls before submitting the final plan request.
- While planning is in progress, the chat shows an expandable activity panel driven by real application milestones such as cache/planner lookup, typed validation, image storage, object creation, and edge connection. It reports operational progress without exposing private model chain-of-thought.
- Planner responses use structured output, typed workflow validation, one automatic repair attempt, and an exact-request disk cache under `apps/web/.local/planner-cache`.
- All four media cards use a simplified creative-object layout with output preview, inline editable prompt, model, Generate action, and version-backed output. Uploaded images remain visible media, while deterministic image, video, and audio outputs render as explicitly labeled text surrogates.
- The toolbar can add text, image, video, or audio objects manually. Text, image, video, and audio ports use distinct colors; video exposes separate video, last-frame, and audio outputs.
- Agent-created objects and uploaded references appear inside one movable React Flow parent group; manually added objects remain outside.
- The group play action submits generative members to NestJS and Temporal, skips uploaded assets, exposes queued/running/finished/failed/cancelled states, passes fresh outputs downstream in dependency batches, and supports reruns and cancellation.
- Each card's Generate action uses the same NestJS and Temporal path. It runs only that card, treats direct upstream active versions as ready context, preserves prior versions, and prevents overlapping execution with its parent group.
- Pure context resolution propagates typed text or media artifacts from the active upstream version and has focused unit coverage; media descriptions become workflow context while their original URLs remain available for visual preview.
- Uploaded image references are stored locally by file-content hash, remain visible as actual images on the canvas, and are lazily described by Claude only when a connected workflow step first consumes them. Repeated analysis of the same bytes is served from disk cache.
- Optional Langfuse Cloud tracing covers planner and clarification calls plus deterministic or Claude-backed Temporal activities, including cache/repair state, model and token usage, latency, errors, and objective validity/output scores. Activity traces are correlated by canvas-group session, and uploaded image bytes are explicitly excluded.
- Build, type-check, lint, and test commands pass.

## In progress

- No implementation chunk is currently in progress.

## Known problems

- MikroORM dependencies exist, but entities, migrations, and NestJS integration are not implemented.
- Yjs is running, but the web application does not connect to it yet.
- Anthropic powers workflow planning and text-surrogate generation. Real image, video, and audio media generation providers and semantic asset search are not implemented.
- Canvas state exists only in browser memory and is lost on refresh.
- Running `pnpm build` while `pnpm dev` is active can corrupt or race the shared `apps/web/.next` output and trigger Turbopack panics and repeated browser refreshes.

## Next checkpoint

Rehearse the complete upload, plan, card rerun, context change, and group-run demo before adding persistence or collaboration.

## Verification

- `pnpm build` — all seven workspace packages built successfully on 2026-08-01; Next.js reported the existing planner-cache NFT tracing warning.
- `pnpm typecheck` — all seven workspace packages passed on 2026-08-01.
- `pnpm lint` — all seven workspace packages passed on 2026-08-01.
- `pnpm test` — six NestJS tests, 32 web tests, and seven worker tests covering run routes, content-addressed image storage, typed artifact serialization, uploaded-media context, connection rules, shared inputs, context resolution, single-card and grouped run serialization, deterministic-by-default generation, generation and image-analysis cache keys, dependency batching, clarification normalization and repair, planner caching, validation, and repair passed on 2026-08-01.
- Langfuse local verification — credential-free deterministic activity tests and all type checks pass; live Cloud export and trace-quality audit await locally configured Langfuse project credentials.
- Claude generation verification — one low-cost Haiku request produced a real text artifact; repeating the exact node prompt and connected context returned the cached response without another model call on 2026-08-01.
- Browser verification — a cached Claude plan rendered as a movable four-object group; its Temporal-backed group run showed queued/running states, produced text, image, video, and audio outputs, completed successfully, and could be cancelled from the group control. A standalone card Generate click also showed queued/running state, completed through Temporal with a Claude Haiku version, and left the other group members unrun on 2026-08-01.
- API/worker integration — a two-node request started through `POST /runs`, completed in dependency order through the live Temporal worker, and returned both versions through `GET /runs/:runId` on 2026-07-31.
- `docker compose ps` — PostgreSQL was healthy and Temporal plus Temporal UI were running on 2026-07-31.
- `curl http://localhost:4000/health` — returned `{\"service\":\"api\",\"status\":\"ok\"}` on 2026-07-31.
