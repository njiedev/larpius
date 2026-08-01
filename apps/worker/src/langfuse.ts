import { LangfuseClient } from '@langfuse/client';

let client: LangfuseClient | undefined;

function enabled(): boolean {
  return (
    process.env.LANGFUSE_TRACING_ENABLED !== 'false' &&
    Boolean(process.env.LANGFUSE_PUBLIC_KEY) &&
    Boolean(process.env.LANGFUSE_SECRET_KEY)
  );
}

export function scoreActiveTrace(
  name: string,
  value: number,
  comment: string,
): void {
  if (!enabled()) return;
  client ??= new LangfuseClient();
  client.score.activeTrace({ name, value, comment, dataType: 'NUMERIC' });
}
