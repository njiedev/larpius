import { Test, TestingModule } from '@nestjs/testing';
import type { WorkflowRunRequest } from '@larpius/contracts';
import { RunsController } from './runs.controller';
import { RunsService } from './runs.service';

describe('RunsController', () => {
  const request: WorkflowRunRequest = {
    groupId: 'group',
    nodes: [
      {
        id: 'copy',
        title: 'Copy',
        kind: 'text',
        prompt: 'Write',
        runnable: true,
      },
    ],
    edges: [],
  };
  const service = {
    start: jest.fn().mockResolvedValue({ runId: 'run-1' }),
    status: jest.fn().mockResolvedValue({
      status: 'running',
      nodes: { copy: { status: 'running' } },
    }),
    cancel: jest.fn().mockResolvedValue(undefined),
  };
  let controller: RunsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RunsController],
      providers: [{ provide: RunsService, useValue: service }],
    }).compile();
    controller = module.get(RunsController);
    jest.clearAllMocks();
  });

  it('starts a durable run', async () => {
    await expect(controller.start(request)).resolves.toEqual({
      runId: 'run-1',
    });
    expect(service.start).toHaveBeenCalledWith(request);
  });

  it('returns current run state', async () => {
    await expect(controller.status('run-1')).resolves.toEqual({
      status: 'running',
      nodes: { copy: { status: 'running' } },
    });
  });

  it('cancels a run', async () => {
    await expect(controller.cancel('run-1')).resolves.toBeUndefined();
    expect(service.cancel).toHaveBeenCalledWith('run-1');
  });
});
