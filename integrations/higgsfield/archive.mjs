import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, link, unlink } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';

// Input bytes must come from an authorized transport, not an arbitrary URL.
export async function archiveBytes(root, chunks, { maxBytes = 1024 ** 3, expectedSha256 } = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw Error('Invalid byte limit');
  if (expectedSha256 !== undefined && !/^[a-f0-9]{64}$/.test(expectedSha256)) throw Error('Invalid expected SHA-256');
  await mkdir(root, { recursive: true, mode: 0o700 });
  const temp = join(root, '.partial-' + randomUUID());
  const file = await open(temp, 'wx', 0o600);
  let bytes = 0, closed = false;
  const hash = createHash('sha256');
  try {
    for await (const chunk of chunks) {
      if (!(chunk instanceof Uint8Array)) throw Error('Expected binary chunks');
      bytes += chunk.byteLength;
      if (bytes > maxBytes) throw Error('Byte limit exceeded');
      hash.update(chunk);
      let offset = 0;
      while (offset < chunk.byteLength) {
        const { bytesWritten } = await file.write(chunk, offset, chunk.byteLength - offset, null);
        if (!bytesWritten) throw Error('Incomplete write');
        offset += bytesWritten;
      }
    }
    if (!bytes) throw Error('Empty artifact');
    const sha256 = hash.digest('hex');
    if (expectedSha256 && sha256 !== expectedSha256) throw Error('SHA-256 mismatch');
    await file.sync(); await file.close(); closed = true;
    const target = join(root, sha256);
    let reused = false;
    try { await link(temp, target); }
    catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const existing = createHash('sha256'); let size = 0;
      for await (const chunk of createReadStream(target)) {
        size += chunk.length; if (size > bytes) throw Error('Existing blob size mismatch'); existing.update(chunk);
      }
      if (size !== bytes || existing.digest('hex') !== sha256) throw Error('Existing blob integrity mismatch');
      reused = true;
    }
    return { sha256, bytes, reused };
  } finally {
    try { if (!closed) await file.close(); } finally { await unlink(temp); }
  }
}
