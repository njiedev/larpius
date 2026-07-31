# Real Agent Planner Chunk

## Finish line

A creative request is sent to a real text model and becomes a validated, unexecuted graph of typed creative objects. Generation remains deterministic in this chunk.

## Architecture

1. `CanvasChat` owns request UI state, cancellation, and retryable errors.
2. `CreativeCanvas` calls the server-only `/api/plan` route.
3. The route calls Anthropic's Messages API and forces a workflow-plan tool whose input follows the JSON Schema.
4. `parseWorkflowPlan` independently validates the untrusted response, including IDs, bounds, ports, occupied inputs, and cycles.
5. If the first structured plan fails validation, the route gives Claude the invalid plan and exact validation error for one repair attempt.
6. Valid plans are cached on the server by normalized request, attachment metadata, model, and schema version so identical requests do not incur another provider call.
7. The client compiles the valid plan into React Flow nodes and edges. Uploaded images are added locally as finished image objects.

## Files

- `packages/contracts/src/index.ts`: provider-neutral plan request and graph contracts.
- `apps/web/src/app/api/plan/route.ts`: secret-holding provider boundary.
- `apps/web/src/features/planner/workflow-plan.ts`: pure runtime validator.
- `apps/web/src/features/planner/workflow-plan.test.ts`: malformed-plan coverage.
- `apps/web/src/components/canvas/canvas-chat.tsx`: pending, cancellation, and error UX.
- `apps/web/src/components/canvas/creative-canvas.tsx`: request and graph compilation.
- `.env.example`: planner configuration.

## Explicit deferrals

- Real node generation and Temporal execution
- Persistence and collaboration
- Streaming planning notes and tool-call traces
- Automatic execution or repair loops
- Real video and audio providers
