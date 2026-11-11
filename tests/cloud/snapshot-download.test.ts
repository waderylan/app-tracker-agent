import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectCloudShutdown} from '../../deploy/local/planned-restart.ts';

const since='2026-11-11T00:00:00Z',boot='download-test';
function fixture() {
  const hash=(body:Uint8Array)=>createHash('sha256').update(body).digest('hex');
  const database=Buffer.from('synthetic saved state');
  const receipt={v:1,event:'shutdown_complete',boot_id:boot,ts:since,snapshot_path:'snapshots/verified',logs_path:`logs/${boot}/export`};
  const manifest=Buffer.from(JSON.stringify({v:1,boot_id:boot,created_at:since,files:[{path:'state/openclaw.sqlite',bytes:database.length,sha256:hash(database)}]}));
  const files=new Map<string,Uint8Array>([
    [`logs/${boot}/shutdown.json`,Buffer.from(JSON.stringify(receipt))],
    ['snapshots/verified/manifest.json',manifest],
    ['snapshots/verified/complete.json',Buffer.from(JSON.stringify({manifest_sha256:hash(manifest)}))],
    ['snapshots/verified/state/openclaw.sqlite',database],
    [`logs/${boot}/export/openclaw-2026-11-11.log`,Buffer.from('synthetic exported log')],
  ]);
  const reads:string[]=[];
  const reader={
    async read(path:string){reads.push(path);const data=files.get(path);if(!data)throw Error('Missing artifact');return data;},
    async list(prefix:string){return [...files.keys()].filter(path=>path.startsWith(prefix));},
  };
  return {files,reads,reader,receipt};
}

test('downloaded artifacts still require the full receipt, manifest, database checksum and log proof',async()=>{
  const f=fixture();
  assert.equal((await inspectCloudShutdown(boot,since,f.reader)).outcome,'ok');
  assert.equal(f.reads.length,5);
  f.files.set('snapshots/verified/state/openclaw.sqlite',Buffer.from('tampered'));
  await assert.rejects(inspectCloudShutdown(boot,since,f.reader),/checksum/);
});

test('missing completion and missing exported logs cannot pass',async()=>{
  for(const key of ['snapshots/verified/complete.json',`logs/${boot}/export/openclaw-2026-11-11.log`]){
    const f=fixture();f.files.delete(key);
    await assert.rejects(inspectCloudShutdown(boot,since,f.reader),/Missing/);
  }
});

test('receipt paths cannot download outside the intended snapshot and boot',async()=>{
  const f=fixture();f.files.set(`logs/${boot}/shutdown.json`,Buffer.from(JSON.stringify({...f.receipt,snapshot_path:'snapshots/../../outside'})));
  await assert.rejects(inspectCloudShutdown(boot,since,f.reader),/locations/);
  assert.deepEqual(f.reads,[`logs/${boot}/shutdown.json`]);
});
