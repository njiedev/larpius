# Project Brief

## Intent

Build a hackathon-style project that demonstrates understanding of Melius's engineering stack and core business logic.

The project recreates a focused agentic creative-workflow canvas rather than attempting to duplicate the entire Melius product. Its central thesis is that an agent's creative plan becomes visible, editable, and executable: generative steps are nodes, edges carry named context between them, and users can steer individual steps without re-briefing the whole workflow.

The intended outcome is a convincing live demonstration to the Melius CEO and evidence of readiness for the Melius engineering internship.

## Intended interaction

A user provides a product image and creative brief, then asks an agent to produce an advertising image.

The experience begins as a chat. After the user submits a request, the agent exposes its plan and creates a grouped set of unexecuted creative objects on the canvas. Each creative object combines its generated preview, selected model, editable prompt, typed inputs, Generate action, and immutable output versions; uploaded or authored content is an initial version of the same object rather than a separate asset-node category.

Multiple compatible upstream objects may feed the same named input. The user can run an individual object or execute the grouped workflow, which runs independent roots first and passes their fresh outputs into downstream objects.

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

Yjs is selected for collaboratively editable canvas state. PostgreSQL will own assets, runs, versions, and model outputs while persisting Yjs updates or snapshots without dual-writing individual node fields. The specific model providers, semantic-search setup, and media storage remain undecided.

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
- A pnpm/Turborepo application scaffold and local React Flow canvas are implemented.

## Open questions

- Which text and image providers should power the first real generation?
- Where should uploaded and generated media be stored?
- When should real-time collaboration and semantic asset retrieval be layered onto the executable local workflow?
