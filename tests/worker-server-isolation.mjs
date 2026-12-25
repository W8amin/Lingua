import assert from 'node:assert/strict';
import {startWorkerServer} from './worker-server.mjs';
import {readdir,readFile} from 'node:fs/promises';

// Vérifie l'attribution atomique des ports et la séparation des états avec deux serveurs réels.
const servers=[];
const get=(server,path='/Lingua/pilot.html')=>fetch(server.origin+path,{signal:AbortSignal.timeout(5000)});
const post=(server,path)=>fetch(server.origin+path,{method:'POST',signal:AbortSignal.timeout(5000)});
try{
 // Une nouvelle suite doit utiliser la fixture commune, sans revenir au serveur partagé.
 for(const file of await readdir(new URL('./browser/',import.meta.url))){
  if(file.endsWith('.spec.js')){
   const source=await readFile(new URL('./browser/'+file,import.meta.url),'utf8');
   assert.match(source,/from ['"]\.\/isolated-test\.js['"]/,file+' : fixture de worker manquante');
  }
 }
 const results=await Promise.allSettled(Array.from({length:2},()=>startWorkerServer()));
 for(const result of results)if(result.status==='fulfilled')servers.push(result.value);
 for(const result of results)if(result.status==='rejected')throw result.reason;
 const [a,b]=servers;
 assert.notEqual(a.origin,b.origin);
 assert.equal((await get(a)).status,200);assert.equal((await get(b)).status,200);
 assert.equal((await post(a,'/__test/network?prefix=/Lingua/&state=down')).status,204);
 await assert.rejects(get(a));
 assert.equal((await get(b)).status,200);
 await a.reset();assert.equal((await get(a)).status,200);
 // Un deuxième reset est idempotent et ne perturbe pas un autre worker.
 assert.equal((await post(b,'/__test/network?prefix=/Lingua/&state=down')).status,204);
 await a.reset();await assert.rejects(get(b));
 await b.reset();assert.equal((await get(b)).status,200);
 console.log('Serveurs workers dynamiques et reset : OK',a.origin,b.origin);
 // La recette historique change réellement de version ; le reset doit restaurer la candidate.
 const production=await startWorkerServer({mode:'production'});servers.push(production);
 const shell=async()=>(await get(production,'/Lingua/sw.js')).text();
 const candidate=await shell();
 for(const release of ['legacy','rollback']){
  assert.equal((await post(production,'/__test/release?release='+release)).status,204);
  assert.notEqual(await shell(),candidate);
  await production.reset();assert.equal(await shell(),candidate);
 }
 console.log('Reset des versions historiques et rollback : OK');
}finally{await Promise.all(servers.map(server=>server.stop()));}
