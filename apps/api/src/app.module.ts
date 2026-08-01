import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RunsController } from './runs.controller';
import { RunsService } from './runs.service';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';

@Module({
  imports: [],
  controllers: [AppController, AssetsController, RunsController],
  providers: [AppService, AssetsService, RunsService],
})
export class AppModule {}
