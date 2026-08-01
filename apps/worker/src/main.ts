import { NativeConnection, Worker } from '@temporalio/worker';
import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import * as activities from './activities.js';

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
  await worker.run();
}

run().catch((error: unknown) => {
  console.error('Temporal worker failed', error);
  process.exitCode = 1;
});
