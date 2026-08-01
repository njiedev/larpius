import { LangfuseClient } from "@langfuse/client";

let client: LangfuseClient | undefined;

export function langfuseEnabled(): boolean {
  return (
    process.env.LANGFUSE_TRACING_ENABLED !== "false" &&
    Boolean(process.env.LANGFUSE_PUBLIC_KEY) &&
    Boolean(process.env.LANGFUSE_SECRET_KEY)
  );
}

export function scoreActiveTrace(
  name: string,
  value: number,
  comment: string,
): void {
  if (!langfuseEnabled()) return;
  client ??= new LangfuseClient();
  client.score.activeTrace({ name, value, comment, dataType: "NUMERIC" });
}
