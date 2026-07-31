# Larpius

A hackathon-style agentic creative workflow canvas built to demonstrate the core engineering ideas behind Melius's stack. The product will pair an intentionally hand-drawn, paper-and-doodles interface with a real-time CRDT canvas, durable Temporal workflows, PostgreSQL persistence, and agent-driven node orchestration.

## Workspace

| Package | Purpose | Local address |
| --- | --- | --- |
| `apps/web` | Next.js browser application | http://localhost:3000 |
| `apps/api` | NestJS API | http://localhost:4000 |
| `apps/worker` | Temporal workflow worker | Connects to `localhost:7233` |
| `apps/collaboration` | Yjs WebSocket synchronization | ws://localhost:4444 |
| PostgreSQL | Application and Temporal persistence | `localhost:5432` |
| Temporal UI | Workflow inspection | http://localhost:8080 |

The separate addresses are separate local processes within one application. Docker Compose runs the infrastructure we do not write ourselves: PostgreSQL, Temporal, and Temporal UI.

## Prerequisites

- Node.js 20 or newer
- pnpm 11
- Docker with Docker Compose

## Start locally

```bash
pnpm install
pnpm dev:services
pnpm dev
```

The API health endpoint is available at http://localhost:4000/health.

Stop the application processes with `Ctrl+C`, then stop the Docker infrastructure with:

```bash
pnpm dev:services:down
```

## Verification

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```
