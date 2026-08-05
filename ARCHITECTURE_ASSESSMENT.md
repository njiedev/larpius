# Melius Architecture Assessment

Research date: 2026-07-31

## Bottom line

This assessment is directionally strong on the product model, but an earlier draft mixed documented facts, product observations, and implementation guesses. The biggest correction is the execution stack: the published role description explicitly names **Temporal**, not BullMQ/Redis. It also explicitly names **NestJS, MikroORM, PostgreSQL, Turbopuffer, Next.js, and a real-time CRDT canvas**.

## Confirmed by Melius documentation

- The hierarchy is Team → Project → Canvas, with nodes and edges inside canvases.
- Node types are `text`, `image`, `video`, `audio`, `file`, `custom_text`, and `group`.
- Generative nodes have a prompt, model, type-specific settings, input/output handles, and versions.
- An edge is directed data flow from one node's output to another node's input.
- A run is an asynchronous execution of a node against its model.
- Every run produces a new node version; one version can be active for downstream reads.
- Prompt `@` mentions create an input edge to the referenced node.
- A generation is represented as a canvas node. The documented REST flow is create project → canvas → node → run → poll → download.
- The REST API, web app, CLI, and MCP server use the same backend.
- Canvases are collaborative in real time; edits, runs, comments, cursors, and agent presence propagate to participants.
- The API includes projects, canvases, nodes, edges, runs, comments, templates, assets, uploads, models, agent presence, and approvals.

## Confirmed by the published role description

- Frontend: Next.js and a real-time CRDT canvas.
- Backend: NestJS, MikroORM, PostgreSQL, Temporal, and Turbopuffer.
- The broader product includes a generative canvas, timeline editor, asset manager, and agent/model orchestration.
- Agent work includes canvas tools, timeline mutations, semantic asset search, evaluations, and traces.

## Observed in the public product

- The unauthenticated home surface has Featured, Templates, and Playground modes.
- Playground exposes Image, Video, Audio, and Text generation.
- Model-specific controls include model selection, aspect ratio, resolution, prompt, variation count, and a visible credit cost.
- Public templates behave like packaged workflows with named required inputs, output descriptions, and a fixed generation cost.
- The model catalog visibly spans multiple providers and modalities.
- Generation and template execution require signup in the public session, so run lifecycle, node versioning, canvas editing, and live collaboration were not directly exercised.

## Inferences that should not be stated as facts

- React Flow is plausible and is named as relevant experience in the role, but that does not prove Melius uses React Flow in production.
- Yjs, Liveblocks, or a custom CRDT implementation cannot be identified from the public behavior alone. Only "real-time CRDT canvas" is confirmed.
- WebSockets are likely for live synchronization, but the transport is not confirmed.
- Model-provider polling versus webhooks is not documented as an internal implementation detail. The public Melius API itself uses asynchronous run creation and polling.
- A custom unified provider adapter is architecturally likely, but its exact interfaces and service boundaries are unknown.
- BullMQ/Redis should be treated only as an alternative design, not a clone of the named production stack.

## End-to-end scenario

A user drops a product image onto a shared canvas and asks an agent for three campaign directions. The agent claims a region, searches the asset library for brand references, creates a text-analysis node, fans out three image nodes, wires the dependencies, starts Temporal-backed runs, and streams status changes to both browser clients. The user switches the active version of one concept and downstream nodes read the selected version. A trace view explains each tool call, retry, latency, and evaluation score.

This scenario is what the confirmed pieces imply when composed: durable orchestration, CRDT collaboration, agent tools, semantic retrieval, and versioned outputs all appear in a single path.

## Primary sources

- https://docs.melius.com/canvas/nodes.md
- https://docs.melius.com/getting-started/concepts.md
- https://docs.melius.com/api/overview.md
- https://docs.melius.com/llms.txt
- Published role description
