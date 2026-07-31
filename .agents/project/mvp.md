# First Convincing Version

## Demonstration

A user opens the locally running application in two browser windows, uploads a product image and brand guide, and asks an agent to create three advertising concepts.

The agent visibly claims an empty canvas region, finds the supplied assets, creates a text-analysis node, creates three image-generation nodes, connects their dependencies, and starts durable Temporal-backed runs.

Both browser windows receive live canvas and run updates. Generated outputs become versions on their nodes. The user reruns one concept, compares its versions, and selects the version downstream nodes should use. A trace view shows the agent's tool calls and workflow execution.

## Required capabilities

- A user can create or open a project and canvas.
- A user can upload a product image and brand guide.
- The canvas supports file, text, image, and group nodes.
- Nodes can be positioned, edited, selected, grouped, and connected.
- Connections represent typed data flow between nodes.
- Two browser clients can observe shared canvas edits and presence.
- An agent can visibly claim a canvas region.
- The agent can search assets, create nodes, update nodes, connect nodes, and start runs.
- A text node can run against one real text model.
- An image node can run against one real image model.
- Temporal manages generation lifecycle, retry, timeout, cancellation, and status.
- Completed runs create immutable node versions.
- A user can compare versions and select the active version.
- Agent tool calls and generation workflows produce inspectable traces.
- The demonstration has at least one task-specific evaluation.

## Explicitly deferred

- Video and audio generation
- Timeline editing
- Large provider catalog
- Public template marketplace
- Billing and credits
- Slack integration
- Desktop application
- Full MCP and CLI products
- Enterprise roles and permissions
- Production-scale asset ingestion

## Completion checks

- Two browser clients show the same canvas state and presence.
- Moving or editing a node in one client appears in the other.
- The agent constructs the expected workflow using typed tools.
- The canvas visibly reflects each agent action.
- A generation survives a worker restart or retries a controlled transient failure.
- Three image concepts complete and appear as node versions.
- Rerunning a node preserves its previous output.
- Changing the active version changes what a downstream input resolves.
- The trace identifies agent tool calls, workflow steps, latency, and failures.
- The evaluation produces a repeatable result for the demo task.
- Setup, run, test, and lint commands are documented and verified.
- The complete demo starts locally through documented commands.
- The rehearsed workflow runs reliably on one development machine.

## Largest uncertainty

The largest uncertainty is integrating CRDT-owned collaborative canvas state with PostgreSQL-owned durable domain state and Temporal-owned execution state without creating conflicting sources of truth.
