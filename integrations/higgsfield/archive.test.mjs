import { archiveBytes } from './archive.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = await mkdtemp(join(tmpdir(), 'les-archive-'));
const data = [Buffer.from('a'), Buffer.from('bc')];
const sha = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
try {
  assert.deepEqual(await archiveBytes(root, data), {sha256:sha,bytes:3,reused:false});
  assert.equal((await readFile(join(root,sha))).toString(),'abc');
  assert.equal((await archiveBytes(root,data,{expectedSha256:sha})).reused,true);
  await assert.rejects(archiveBytes(root,data,{maxBytes:2}),/limit/);
  await assert.rejects(archiveBytes(root,data,{expectedSha256:'0'.repeat(64)}),/mismatch/);
  await assert.rejects(archiveBytes(root,[]),/Empty/);
  await assert.rejects(archiveBytes(root,['not bytes']),/binary/);
  assert.deepEqual(await readdir(root),[sha]);
  await writeFile(join(root,sha),'bad');
  await assert.rejects(archiveBytes(root,data),/integrity/);
  assert.equal((await readFile(join(root,sha))).toString(),'bad');
  assert.deepEqual(await readdir(root),[sha]);
  console.log('11 assertions passed');
} finally { await rm(root,{recursive:true,force:true}); }
