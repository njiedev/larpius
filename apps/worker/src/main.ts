import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

config({
  path: [
    fileURLToPath(new URL('../../../.env.local', import.meta.url)),
    fileURLToPath(new URL('../../web/.env.local', import.meta.url)),
  ],
  quiet: true,
});

const address = process.env.TEMPORAL_ADDRESS ?? 'localhost:7233';
const namespace = process.env.TEMPORAL_NAMESPACE ?? 'default';
const taskQueue = process.env.TEMPORAL_TASK_QUEUE ?? 'larpius';

async function run(): Promise<void> {
  const [{ NativeConnection, Worker }, activities, tracing] = await Promise.all(
    [
      import('@temporalio/worker'),
      import('./activities.js'),
      import('./instrumentation.js'),
    ],
  );
  tracing.initializeTracing();
  const connection = await NativeConnection.connect({ address });
  const worker = await Worker.create({
    connection,
    namespace,
    taskQueue,
    activities,
    workflowsPath: fileURLToPath(
      new URL('../../../packages/workflows/src/workflows.ts', import.meta.url),
    ),
  });

  console.log(`Temporal worker listening on ${taskQueue}`);
  try {
    await worker.run();
  } finally {
    await tracing.shutdownTracing();
  }
}

run().catch((error: unknown) => {
  console.error('Temporal worker failed', error);
  process.exitCode = 1;
});
