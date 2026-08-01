import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import type { AssetUploadRequest, AssetUploadResult } from '@larpius/contracts';
import type { Response } from 'express';
import { AssetsService } from './assets.service';

@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post()
  save(@Body() request: AssetUploadRequest): Promise<AssetUploadResult> {
    return this.assetsService.save(request);
  }

  @Get(':id')
  async read(
    @Param('id') id: string,
    @Res() response: Response,
  ): Promise<void> {
    const asset = await this.assetsService.read(id);
    response.type(asset.mediaType).send(asset.bytes);
  }
}
