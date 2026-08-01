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
- The Temporal worker polls the `larpius` task queue and executes Claude-backed text-surrogate generation activities with retries, timeouts, exact-response caching, and a deterministic fallback when no key is configured.
- The Yjs WebSocket server listens on port 4444.
- The generated Next.js application runs on port 3000.
- The web application presents a full-screen React Flow creative canvas with monochrome doodle-style chrome, Excalifont text, white floating islands, colored media ports, and responsive desktop/mobile toolbars.
- Text, image, video, and audio objects can be selected, dragged, created from a toolbar, deleted, and connected through typed handles.
- The canvas includes pan, zoom, fit-view, minimap, responsive controls, agent-planned workflow construction, and cycle/duplicate/type connection validation.
- Connection validation covers compatible handles, exact duplicate edges, cycles, and multiple compatible sources entering the same named input.
- The development runtime no longer calls a React Flow hook outside its provider, and the local-network development origin is configured.
- The application starts with a Larpius-branded chat. Submitting a request calls a Claude-backed planner and creates visible plan notes plus connected, unexecuted text, image, video, and audio objects while retaining a compact chat panel.
- Planner responses use structured output, typed workflow validation, one automatic repair attempt, and an exact-request disk cache under `apps/web/.local/planner-cache`.
- All four media cards use a simplified creative-object layout with output preview, inline editable prompt, model, Generate action, and version-backed output. Uploaded images remain visible media, while deterministic image, video, and audio outputs render as explicitly labeled text surrogates.
- The toolbar can add text, image, video, or audio objects manually. Text, image, video, and audio ports use distinct colors; video exposes separate video, last-frame, and audio outputs.
- Agent-created objects and uploaded references appear inside one movable React Flow parent group; manually added objects remain outside.
- The group play action submits generative members to NestJS and Temporal, skips uploaded assets, exposes queued/running/finished/failed/cancelled states, passes fresh outputs downstream in dependency batches, and supports reruns and cancellation.
- Each card's Generate action uses the same NestJS and Temporal path. It runs only that card, treats direct upstream active versions as ready context, preserves prior versions, and prevents overlapping execution with its parent group.
- Pure context resolution propagates typed text or media artifacts from the active upstream version and has focused unit coverage; media descriptions become workflow context while their original URLs remain available for visual preview.
- Uploaded image references are stored locally by file-content hash, remain visible as actual images on the canvas, and are lazily described by Claude only when a connected workflow step first consumes them. Repeated analysis of the same bytes is served from disk cache.
- Type-check, lint, and test commands pass. The last full build passed before the current dev-server session.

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

- `pnpm build` — all workspace packages built successfully on 2026-07-31.
- `pnpm typecheck` — all seven workspace packages passed on 2026-08-01.
- `pnpm lint` — all seven workspace packages passed on 2026-08-01.
- `pnpm test` — six NestJS tests, 27 web tests, and six worker tests covering run routes, content-addressed image storage, typed artifact serialization, uploaded-media context, connection rules, shared inputs, context resolution, single-card and grouped run serialization, generation and image-analysis cache keys, dependency batching, planner caching, validation, and repair passed on 2026-08-01.
- Claude generation verification — one low-cost Haiku request produced a real text artifact; repeating the exact node prompt and connected context returned the cached response without another model call on 2026-08-01.
- Browser verification — a cached Claude plan rendered as a movable four-object group; its Temporal-backed group run showed queued/running states, produced text, image, video, and audio outputs, completed successfully, and could be cancelled from the group control. A standalone card Generate click also showed queued/running state, completed through Temporal with a Claude Haiku version, and left the other group members unrun on 2026-08-01.
- API/worker integration — a two-node request started through `POST /runs`, completed in dependency order through the live Temporal worker, and returned both versions through `GET /runs/:runId` on 2026-07-31.
- `docker compose ps` — PostgreSQL was healthy and Temporal plus Temporal UI were running on 2026-07-31.
- `curl http://localhost:4000/health` — returned `{\"service\":\"api\",\"status\":\"ok\"}` on 2026-07-31.
