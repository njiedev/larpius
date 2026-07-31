import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RunsController } from './runs.controller';
import { RunsService } from './runs.service';

@Module({
  imports: [],
  controllers: [AppController, RunsController],
  providers: [AppService, RunsService],
})
export class AppModule {}
