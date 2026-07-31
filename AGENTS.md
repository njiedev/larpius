# AGENTS.md

## Project

This is a hackathon-style recreation of a focused Melius vertical slice, built as a technically honest demonstration for the Melius CEO. Its purpose is to demonstrate practical understanding of Melius's named engineering stack and its agentic creative-workflow business logic through a polished, working system.

The first convincing version lets a user provide a product image and creative brief, then inspect, edit, and execute the agent-created text-analysis and image-generation steps on a node canvas.

## Working map

- Product intent and constraints: `.agents/project/brief.md`
- First convincing version: `.agents/project/mvp.md`
- Verified current state: `.agents/project/state.md`
- Consequential decisions: `.agents/project/decisions.md`
- Stack and product research: `ARCHITECTURE_ASSESSMENT.md`
- Internship context: `INTERNSHIP_BRIEF.md`

Read only the context relevant to the current task. Treat code, tests, and explicit user statements as more authoritative than stale prose. Surface conflicts instead of silently choosing one source.

## Commands

- Setup: `pnpm install`
- Start infrastructure: `pnpm dev:services`
- Run applications: `pnpm dev`
- Build: `pnpm build`
- Type-check: `pnpm typecheck`
- Test: `pnpm test`
- Lint: `pnpm lint`
- Format: `pnpm format`

## Working rules

- Preserve unrelated user changes.
- Verify changes in proportion to their risk.
- Do not invent requirements, rationale, progress, or user preferences.
- Keep `.agents/project/state.md` descriptive of current reality, not a session diary.
- Optimize for a smooth, locally runnable vertical slice through the real target stack.
- Prefer demo reliability over production hardening.
- Prefer observable product behavior over disconnected infrastructure demonstrations.
- Never run `pnpm build` while `pnpm dev` is active; both write to `apps/web/.next` and can destabilize the Next.js development server.
- Keep confirmed Melius behavior separate from architectural inference.
- Do not copy Melius branding, proprietary assets, or product identity into the result.

## Decision protocol

Keep routine and reversible implementation moving without interruption.

When a choice materially affects scope, system boundaries, data ownership, public interfaces, dependencies, security, or future reversibility:

1. Identify the decision.
2. Recommend an option and give the practical reason.
3. Mention credible alternatives only when the tradeoff matters.
4. Ask for a choice unless the decision has been explicitly delegated.
5. Record the implemented decision in `.agents/project/decisions.md`.

Do not enter tutor mode or explain routine syntax unless asked. Surface hidden design consequences that are likely to matter.
