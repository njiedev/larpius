import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AssetUploadRequest, AssetUploadResult } from '@larpius/contracts';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

@Injectable()
export class AssetsService {
  private readonly directory = path.resolve(
    process.env.ASSET_STORAGE_DIR ??
      path.join(process.cwd(), '.local', 'assets'),
  );

  async save(request: AssetUploadRequest): Promise<AssetUploadResult> {
    const match =
      /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        request.dataUrl ?? '',
      );
    if (!match)
      throw new BadRequestException(
        'Upload must be a JPEG, PNG, GIF, or WebP image.',
      );
    const mediaType = match[1];
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Image must be between 1 byte and 5 MB.');
    }
    const id = `${createHash('sha256').update(bytes).digest('hex')}.${extensions[mediaType]}`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(path.join(this.directory, id), bytes, {
      flag: 'wx',
      mode: 0o600,
    }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
    });
    return { id, mediaType, path: `/assets/${id}` };
  }

  async read(id: string): Promise<{ bytes: Buffer; mediaType: string }> {
    const match = /^([a-f0-9]{64})\.(jpg|png|gif|webp)$/.exec(id);
    if (!match) throw new NotFoundException('Asset not found.');
    const mediaType = (
      {
        jpg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
      } as const
    )[match[2] as 'jpg' | 'png' | 'gif' | 'webp'];
    try {
      return {
        bytes: await readFile(path.join(this.directory, id)),
        mediaType,
      };
    } catch {
      throw new NotFoundException('Asset not found.');
    }
  }
}
