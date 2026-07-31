# Project Brief

## Intent

Build a hackathon-style project that demonstrates understanding of Melius's engineering stack and core business logic.

The project recreates a focused agentic creative-workflow canvas rather than attempting to duplicate the entire Melius product. It should show how users and agents collaboratively construct node-based media workflows, execute model generations, manage versioned results, and retrieve creative assets.

The intended outcome is a convincing live demonstration to the Melius CEO and evidence of readiness for the Melius engineering internship.

## Intended interaction

A user uploads a product image and brand guide to a shared canvas and asks an agent to create three advertising concepts.

The agent visibly claims a canvas region, retrieves relevant assets, creates and connects workflow nodes, starts durable generation runs, and presents versioned results. The user can inspect the workflow, observe progress, compare results, rerun an individual node, and select an active version.

## Project shape

- Category: Application
- Intended lifespan: Hackathon-style local demonstration
- Development pace: Move quickly while using the target stack directly

## Target stack

- TypeScript
- Next.js
- NestJS
- MikroORM
- PostgreSQL
- Temporal
- Real-time CRDT collaboration
- Semantic asset retrieval
- Agent and model orchestration
- Traces and evaluations

Yjs is selected for CRDT collaboration. The specific model providers, semantic-search setup, media storage, and final CRDT/PostgreSQL ownership boundary remain undecided.

## Constraints

- The result must demonstrate both technical architecture and Melius-like product logic.
- The implementation should use the named target stack rather than temporary substitute infrastructure.
- The work should progress quickly through thin end-to-end increments.
- The demo should run reliably on one development machine.
- No fixed completion deadline is currently known.

## Non-goals

- Pixel-perfect public duplication of Melius
- Complete video timeline editor
- Desktop application
- Slack bot
- Billing and credit system
- Full MCP and CLI ecosystem
- Template marketplace
- Enterprise permissions
- Support for a large model catalog
- Production-scale asset ingestion
- Production deployment and scalability
- Production authentication and authorization
- Infrastructure hardening
- Comprehensive browser and device support

## Existing inputs

- `ARCHITECTURE_ASSESSMENT.md` separates confirmed Melius behavior from inferred architecture.
- `INTERNSHIP_BRIEF.md` records the role, stack, product thesis, and candidate signals.
- Melius public documentation is linked from `ARCHITECTURE_ASSESSMENT.md`.
- No application code exists yet.

## Open questions

- Which canvas fields should Yjs own, and how should durable Yjs state be persisted?
- Which text and image providers should power the first real generation?
- Where should uploaded and generated media be stored?
- Should Turbopuffer be used in the first convincing version or added immediately afterward?
- What is the simplest reliable local process and Docker Compose topology?
