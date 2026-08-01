let initialized = false;

export async function register() {
  if (process.env.NEXT_RUNTIME === "edge" || initialized) return;
  if (
    process.env.LANGFUSE_TRACING_ENABLED === "false" ||
    !process.env.LANGFUSE_PUBLIC_KEY ||
    !process.env.LANGFUSE_SECRET_KEY
  )
    return;

  const [{ LangfuseSpanProcessor }, { NodeSDK }] = await Promise.all([
    import("@langfuse/otel"),
    import("@opentelemetry/sdk-node"),
  ]);
  const sdk = new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] });
  sdk.start();
  initialized = true;
}
