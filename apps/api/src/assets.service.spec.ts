import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { AssetsService } from './assets.service';

describe('AssetsService', () => {
  let directory: string;
  let previousDirectory: string | undefined;
  let service: AssetsService;

  beforeEach(async () => {
    previousDirectory = process.env.ASSET_STORAGE_DIR;
    directory = await mkdtemp(path.join(tmpdir(), 'larpius-assets-'));
    process.env.ASSET_STORAGE_DIR = directory;
    service = new AssetsService();
  });

  afterEach(async () => {
    if (previousDirectory === undefined) delete process.env.ASSET_STORAGE_DIR;
    else process.env.ASSET_STORAGE_DIR = previousDirectory;
    await rm(directory, { recursive: true, force: true });
  });

  it('stores identical images once under a content-derived id', async () => {
    const request = {
      name: 'reference.png',
      mediaType: 'image/png',
      dataUrl: 'data:image/png;base64,aGVsbG8=',
    };
    const first = await service.save(request);
    const second = await service.save(request);
    expect(second).toEqual(first);
    await expect(service.read(first.id)).resolves.toMatchObject({
      mediaType: 'image/png',
    });
  });

  it('rejects unsupported upload data', async () => {
    await expect(
      service.save({
        name: 'notes.txt',
        mediaType: 'text/plain',
        dataUrl: 'data:text/plain;base64,aGVsbG8=',
      }),
    ).rejects.toThrow('JPEG, PNG, GIF, or WebP');
  });
});
