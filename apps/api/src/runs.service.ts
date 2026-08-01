import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type {
  WorkflowRunRequest,
  WorkflowRunSnapshot,
  WorkflowRunStarted,
} from '@larpius/contracts';
import { Client, Connection, WorkflowNotFoundError } from '@temporalio/client';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RunsService implements OnModuleDestroy {
  private connection?: Connection;
  private client?: Client;

  private async temporalClient(): Promise<Client> {
    if (this.client) return this.client;
    this.connection = await Connection.connect({
      address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',
    });
    this.client = new Client({
      connection: this.connection,
      namespace: process.env.TEMPORAL_NAMESPACE ?? 'default',
    });
    return this.client;
  }

  async start(request: WorkflowRunRequest): Promise<WorkflowRunStarted> {
    if (
      !request.groupId ||
      !request.nodes?.length ||
      !Array.isArray(request.edges)
    ) {
      throw new Error('A group with nodes and edges is required.');
    }
    const maximumNodes = Number.parseInt(
      process.env.MAX_MODEL_CALLS_PER_RUN ?? '8',
      10,
    );
    const runnableNodes = request.nodes.filter((node) => node.runnable).length;
    if (runnableNodes > maximumNodes) {
      throw new Error(
        `This run has ${runnableNodes} generated objects; the current spending limit is ${maximumNodes}.`,
      );
    }
    const client = await this.temporalClient();
    const runId = `creative-run-${randomUUID()}`;
    await client.workflow.start('runCreativeWorkflow', {
      taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? 'larpius',
      workflowId: runId,
      args: [request],
    });
    return { runId };
  }

  async status(runId: string): Promise<WorkflowRunSnapshot> {
    const client = await this.temporalClient();
    return client.workflow
      .getHandle(runId)
      .query<WorkflowRunSnapshot>('workflowRunState');
  }

  async cancel(runId: string): Promise<void> {
    const client = await this.temporalClient();
    try {
      await client.workflow.getHandle(runId).cancel();
    } catch (error) {
      if (!(error instanceof WorkflowNotFoundError)) throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.connection?.close();
  }
}
