import assert from 'node:assert/strict';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {createIndexedPedagogy} from '../src/services/indexed-pedagogy.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const locks={request:async(n,o,fn)=>fn({name:n})},path='/Lingua-dev/',prefix='lingua-dev:',idb=idbDouble(),make=()=>createRuntimeStorage(raw,idb,path,locks),mid='pt-BR-A1-1';
raw.setItem(prefix+'lingua23completed','2');raw.setItem('lingua23completed','4');
let runtime=make();await runtime.initialize();await runtime.savePractice(mid,'practice','indexed','olá');const prior=await runtime.snapshotFresh();const semantic=data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[k,JSON.parse(v)]));
await assert.rejects(runtime.previewReconciliation(),/Aucune divergence/);
raw.setItem(prefix+'lingua23completed','3');await assert.rejects(runtime.refresh(),/Source historique modifiée/);
let preview=await runtime.previewReconciliation();assert.equal(preview.indexed.lingua23completed,'2');assert.equal(preview.historical.lingua23completed,'3');
raw.setItem(prefix+'lingua23completed','4');await assert.rejects(runtime.reconcile('indexed',preview),/actualise/);
preview=await runtime.previewReconciliation();idb.failNextWrite();await assert.rejects(runtime.reconcile('indexed',preview),/Quota simulé/);assert.equal(await runtime.lastReconciliation(),null);assert.deepEqual(semantic((await runtime.emergencyCopies()).indexed),semantic(prior));
assert(await runtime.reconcile('indexed',preview));await assert.rejects(runtime.savePractice(mid,'practice','blocked','x'),/recharge/);
let archive=await runtime.lastReconciliation();assert.deepEqual(semantic(archive.indexed.data),semantic(prior));assert.equal(archive.historical.data.lingua23completed,'4');assert.equal(raw.getItem(prefix+'lingua23completed'),'4');
const previousRevision=archive.revision;runtime.close();runtime=make();await runtime.initialize();assert.deepEqual(semantic(await runtime.snapshotFresh()),semantic(prior));assert.equal((await runtime.read('before-migration')).data.lingua23completed,'2');
// Nouvelle divergence : la copie historique peut être choisie sans toucher à la production.
const staleRuntime=make();await staleRuntime.initialize();
raw.setItem(prefix+'lingua23completed','5');await assert.rejects(runtime.refresh(),/Source historique modifiée/);preview=await runtime.previewReconciliation();
const old=createIndexedPedagogy(raw,idb,path,{allKeys:true}); // Accès technique de test : simule une mutation concurrente.
await old.setPractice(mid,'practice','concurrent','x');
await assert.rejects(runtime.reconcile('historical',preview),/obsolète/);preview=await runtime.previewReconciliation();
assert(await runtime.reconcile('historical',preview));archive=await runtime.lastReconciliation();assert.equal(archive.indexed.data.lingua23completed,'2');assert.equal(archive.historical.data.lingua23completed,'5');
assert.equal((await runtime.read('reconcile-'+previousRevision+'-indexed')).data.lingua23completed,'2');assert.equal(raw.getItem('lingua23completed'),'4');raw.setItem(prefix+'lingua23completed','4');await assert.rejects(staleRuntime.savePractice(mid,'practice','stale','x'),/Réconciliation effectuée/);staleRuntime.close();raw.setItem(prefix+'lingua23completed','5');runtime.close();runtime=make();await runtime.initialize();assert.equal(runtime.getItem('lingua23completed'),'5');assert.equal(runtime.readPilot().answers['["pt-BR-A1-1","practice","indexed"]'],undefined);
// Un examen IndexedDB actif ne peut pas être remplacé par la copie historique.
assert(await runtime.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').beginExam(mid)));raw.setItem(prefix+'lingua23completed','6');await assert.rejects(runtime.refresh(),/Source historique modifiée/);preview=await runtime.previewReconciliation();assert(preview.indexedExam);await assert.rejects(runtime.reconcile('historical',preview),/Examen IndexedDB actif/);
assert(await runtime.reconcile('indexed',preview));runtime.close();runtime=make();await runtime.initialize();assert.equal(pilotStorage({getItem:k=>runtime.getItem(k)},'/Lingua/').activeExam(),mid);
// Une historique invalide peut être archivée, mais jamais activée.
assert(await runtime.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').abandonExam(mid,'0')));
raw.setItem(prefix+'lingua23completed','bad');await assert.rejects(runtime.refresh(),/Source historique modifiée/);preview=await runtime.previewReconciliation();assert(preview.historicalProblem);await assert.rejects(runtime.reconcile('historical',preview));assert(await runtime.reconcile('indexed',preview));runtime.close();
const prod=createIndexedPedagogy(raw,idb,'/Lingua/',{allKeys:true});await assert.rejects(prod.previewReconciliation(),/develop/);old.close();prod.close();
console.log('D.2 : choix explicite, archive des deux sources, rollback quota, révision obsolète, rechargement, historique initial, examen actif, source invalide et isolation.');
