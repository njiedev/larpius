import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import type {
  WorkflowRunRequest,
  WorkflowRunSnapshot,
  WorkflowRunStarted,
} from '@larpius/contracts';
import { RunsService } from './runs.service';

@Controller('runs')
export class RunsController {
  constructor(private readonly runsService: RunsService) {}

  @Post()
  async start(
    @Body() request: WorkflowRunRequest,
  ): Promise<WorkflowRunStarted> {
    if (
      !request.groupId ||
      !request.nodes?.length ||
      !Array.isArray(request.edges)
    ) {
      throw new BadRequestException(
        'A group with nodes and edges is required.',
      );
    }
    return this.runsService.start(request);
  }

  @Get(':runId')
  status(@Param('runId') runId: string): Promise<WorkflowRunSnapshot> {
    return this.runsService.status(runId);
  }

  @Post(':runId/cancel')
  @HttpCode(204)
  cancel(@Param('runId') runId: string): Promise<void> {
    return this.runsService.cancel(runId);
  }
}
