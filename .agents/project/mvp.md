# First Convincing Version

## Demonstration

A user opens a chat-first locally running application, optionally attaches a product image, and asks an agent to produce an advertising image.

The agent explains its plan, then creates a grouped set of unexecuted creative objects. Each object exposes its output preview, model, editable prompt, and Generate action. Text and image are the first real generation path; video and audio objects exercise the same typed workflow with deterministic demo output. Named, typed edges pass selected media outputs into compatible inputs, including multiple compatible sources entering one named input.

The user can edit or disconnect an input, run one object, or execute the whole group in dependency order. Each group run is managed durably by Temporal, creates immutable output versions, and passes the active upstream result into downstream nodes. Uploaded images remain visible media; until real media providers are connected, generated image, video, and audio outputs are honest textual briefs that retain their media modality and can feed downstream context.

## Required capabilities

- A user can begin with a conversational creative request and optional image attachment.
- Text, image, video, and audio use one unified creative-object model rather than separate asset and generator categories.
- The agent creates a visible grouped workflow of unexecuted objects and explains its plan before the user generates them.
- Nodes can be positioned, selected, edited, deleted, and connected.
- Connections represent named, typed inputs and outputs, including video last-frame and audio outputs, and one named input can receive multiple compatible sources.
- A user can run an agent-created group; independent roots run together and downstream objects wait for their dependencies.
- A pure, tested resolver determines the context a generation node receives from its connected inputs and their active versions.
- An agent can create and connect the text-analysis and image-generation steps for the demonstrated request.
- Every generative node exposes its selected model and editable prompt.
- A text node can run against one real text model.
- An image node can run against one real image model.
- Temporal manages generation lifecycle, retry, timeout, cancellation, and status.
- Completed runs create immutable node versions.
- A user can inspect versions and select the active version used by downstream nodes.
- The user can see generation status and failures at the affected node.

## Explicitly deferred

- Real video and audio model generation (their canvas objects and deterministic demo outputs are included)
- Timeline editing
- Three-concept fan-out
- Duplication and undo/redo
- Rich inspector and comparison views
- Two-client collaboration and presence in the first executable increment
- Agent canvas-region claiming
- Semantic asset retrieval in the first executable increment
- Advanced traces and evaluations
- Large provider catalog
- Public template marketplace
- Billing and credits
- Slack integration
- Desktop application
- Full MCP and CLI products
- Enterprise roles and permissions
- Production-scale asset ingestion

## Completion checks

- A product image can be uploaded and a creative brief can be edited locally.
- The agent constructs the text-analysis and image-generation workflow as visible nodes.
- Agent-created objects appear in one movable workflow group.
- Running the group executes every generative object in dependency order while treating uploaded assets as ready context.
- Brief and image edges connect to distinct named inputs.
- Inspecting a generation node shows exactly which context its next run will receive.
- Editing or disconnecting an upstream input changes the resolved context.
- A generation survives a worker restart or retries a controlled transient failure.
- Text analysis and one generated image complete and appear as node versions.
- Rerunning a node preserves its previous output.
- Changing the active version changes what a downstream input resolves.
- Setup, run, test, and lint commands are documented and verified.
- The complete demo starts locally through documented commands.
- The rehearsed workflow runs reliably on one development machine.

## Largest uncertainty

The largest uncertainty is whether the node and edge model can make agent-selected models, prompts, resolved context, reruns, and downstream propagation understandable in one smooth workflow before backend and collaboration complexity is layered in.
