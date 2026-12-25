import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {testPort} from './test-origin.js';
// Deux processus indépendants doivent conserver leurs propres coupures et versions.
const root=await mkdtemp(join(tmpdir(),'lingua-isolation-'));
const children=[];
const server=resolve('tests/server.js');
const base=Number(process.env.LINGUA_ISOLATION_PORT ?? 18473);
const origins=[base,base+1].map(p=>`http://127.0.0.1:${testPort(p)}`);
const post=(o,route)=>fetch(o+route,{method:'POST',signal:AbortSignal.timeout(2000)});
const get=(o)=>fetch(o+'/Lingua/pilot.html',{signal:AbortSignal.timeout(2000)});
try {
 for(const value of ['0','65536','abc','4173.5','']) assert.throws(()=>testPort(value));
 const {mkdir}=await import('node:fs/promises');
 for(const name of ['candidate','legacy','rollback']) {const dir=join(root,name);await mkdir(dir);await writeFile(join(dir,'pilot.html'),name);}
 for(const port of [base,base+1]) {
  const child=spawn(process.execPath,[server],{cwd:join(root,'candidate'),env:{...process.env,LINGUA_TEST_PORT:String(port),LINGUA_LEGACY_ROOT:join(root,'legacy'),LINGUA_ROLLBACK_ROOT:join(root,'rollback')},stdio:'inherit'});children.push(child);
 }
 for(const [i,o] of origins.entries()) {
  let ready=false;
  for(let n=0;n<50;n++){if(children[i].exitCode!==null)throw Error('Serveur arrêté');try{ready=(await get(o)).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,50));}
  assert.ok(ready);assert.equal(await (await get(o)).text(),'candidate');
 }
 const [a,b]=origins;
 assert.equal((await post(a,'/__test/network?prefix=/Lingua/&state=down')).status,204);
 await assert.rejects(get(a));assert.equal(await (await get(b)).text(),'candidate');
 assert.equal((await post(a,'/__test/network?prefix=/Lingua/&state=up')).status,204);
 assert.equal((await post(a,'/__test/release?release=legacy')).status,204);
 assert.equal(await (await get(a)).text(),'legacy');assert.equal(await (await get(b)).text(),'candidate');
 assert.equal((await post(b,'/__test/release?release=rollback')).status,204);
 assert.equal(await (await get(b)).text(),'rollback');assert.equal(await (await get(a)).text(),'legacy');
 console.log('Isolation réseau et versions : OK');
} finally {
 await Promise.all(children.map(async c=>{if(c.exitCode===null&&c.signalCode===null){const exited=once(c,'exit');c.kill();await exited;}}));
 await rm(root,{recursive:true,force:true});
}
