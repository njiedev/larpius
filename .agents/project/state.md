# Current State

Last verified: 2026-07-31

## Working

- Melius product, architecture, and internship research has been recorded.
- The intended project outcome and first convincing demonstration have been established.
- Agent-facing project context has been initialized.
- Git is initialized on the `main` branch.
- A pnpm/Turborepo workspace contains Next.js, NestJS, Temporal worker, Yjs collaboration, shared contracts, database, and workflow packages.
- Docker Compose starts PostgreSQL, Temporal, and Temporal UI.
- The NestJS API exposes a verified `/health` endpoint on port 4000.
- The Temporal worker connects to the local server and polls the `larpius` task queue.
- The Yjs WebSocket server listens on port 4444.
- The generated Next.js application runs on port 3000.
- The web application presents a full-screen React Flow creative canvas with Excalidraw-style neutral chrome, white floating islands, violet interaction states, and responsive desktop/mobile toolbars.
- Text, image, video, and audio objects can be selected, dragged, created from a toolbar, deleted, and connected through typed handles.
- The canvas includes pan, zoom, fit-view, minimap, responsive controls, agent-planned workflow construction, and cycle/duplicate/type connection validation.
- Connection validation covers accepted connections, duplicate edges, incompatible handles, cycles, and independently connectable named inputs.
- The development runtime no longer calls a React Flow hook outside its provider, and the local-network development origin is configured.
- The application starts with a Larpius-branded chat. Submitting a request creates visible agent-plan notes and connected, unexecuted text and image objects while retaining a compact chat panel.
- All four media cards use one creative-object layout with output preview, inline editable prompt, model, connected-input count, Generate action, and version-backed output.
- The toolbar can add text, image, video, or audio objects manually. Text, image, video, and audio ports use distinct colors; video exposes separate video, last-frame, and audio outputs.
- The deterministic chat planner adds video and audio cards when the request calls for those media, while leaving every planned card unexecuted for review.
- Pure context resolution propagates the active upstream version and has focused unit coverage; the deterministic fake generator produces stable content across reruns while preserving distinct version IDs.
- Type-check, lint, and test commands pass. The last full build passed before the current dev-server session.

## In progress

- The executable workflow remains browser-local and uses deterministic fake generation rather than the API, Temporal, or real model providers.

## Known problems

- MikroORM dependencies exist, but entities, migrations, and NestJS integration are not implemented.
- The Temporal worker has a scaffold workflow but no generation activities.
- Yjs is running, but the web application does not connect to it yet.
- No model provider or semantic asset search is configured.
- Canvas state exists only in browser memory and is lost on refresh.
- Running `pnpm build` while `pnpm dev` is active can corrupt or race the shared `apps/web/.next` output and trigger Turbopack panics and repeated browser refreshes.

## Next checkpoint

Connect the proven workflow boundary to the NestJS API and Temporal while preserving the local node, input-resolution, and version semantics.

## Verification

- `pnpm build` — all workspace packages built successfully on 2026-07-31.
- `pnpm typecheck` — all seven workspace packages passed on 2026-07-31.
- `pnpm lint` — all seven workspace packages passed on 2026-07-31.
- `pnpm test` — the NestJS health test plus nine web tests for connection rules, multi-output context resolution, and deterministic generation passed; scaffold packages reported no failures on 2026-07-31.
- `docker compose ps` — PostgreSQL was healthy and Temporal plus Temporal UI were running on 2026-07-31.
- `curl http://localhost:4000/health` — returned `{\"service\":\"api\",\"status\":\"ok\"}` on 2026-07-31.
