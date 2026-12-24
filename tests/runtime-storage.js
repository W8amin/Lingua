import assert from 'node:assert/strict';
import {createRuntimeStorage,usesIndexedRuntime} from '../src/services/runtime-storage.js';
import {pilotStorage,pilotReader} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
import {fill} from './official-fixture.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const queue=new Map(),locks={request(name,opts,fn){const job=(queue.get(name)||Promise.resolve()).then(()=>fn({name}));queue.set(name,job.catch(()=>{}));return job;}};
const prefix='lingua-dev:',path='/Lingua-dev/',pkey='lingua-pilot-v1',mid='pt-BR-A1-1';
raw.setItem(prefix+'lingua23completed','2');raw.setItem(prefix+'lingua38appearance','{"color":"blue"}');raw.setItem('lingua23completed','4');
const old=pilotStorage(raw,path);assert(old.set(mid,'practice','legacy','olá'));
const idb=idbDouble(),a=createRuntimeStorage(raw,idb,path,locks),b=createRuntimeStorage(raw,idb,path,locks);
assert(usesIndexedRuntime(path));assert(!usesIndexedRuntime('/Lingua/'));assert.equal(createRuntimeStorage(raw,idb,'/Lingua/',locks).indexed,false);
await Promise.all([a.initialize(),b.initialize()]);assert.equal(a.getItem('lingua23completed'),'2');assert.equal(a.getItem('lingua38appearance'),'{"color":"blue"}');
const view=pilotReader(()=>a.readPilot());assert.equal(view.get(mid,'practice','legacy'),'olá');
await Promise.all(Array.from({length:40},(_,i)=>(i%2?a:b).savePractice(mid,'practice','q'+i,'value'+i)));
await a.refresh();assert.equal(Object.keys(a.readPilot().answers).length,41);assert.equal(view.get(mid,'practice','q39'),'value39');
assert.equal(old.get(mid,'practice','q39'),'');assert.equal(raw.getItem('lingua23completed'),'4');
const activity={id:'review-fixture',section:'vocabulary',kind:'closed'};assert(await a.recordReview(mid,activity,'incorrect'));await b.refresh();assert.equal(Object.values(JSON.parse(b.getItem('lingua-review-v1')).items)[0].errors,1);assert(await b.recordReview(mid,activity,'correct'));await a.refresh();assert.equal(Object.values(JSON.parse(a.getItem('lingua-review-v1')).items)[0].stage,1);
const initial=await a.read('initial');assert.equal(initial.data.lingua23completed,'2');
// Écritures de préférence ordonnées, refus d'une écriture concurrente devenue obsolète.
await Promise.all([a.setItemAsync('lingua38appearance','{"color":"red"}'),a.setItemAsync('lingua38appearance','{"color":"green"}')]);assert.equal(a.getItem('lingua38appearance'),'{"color":"green"}');
await assert.rejects(b.setItemAsync('lingua38appearance','{"color":"yellow"}'),/autre onglet/);await b.refresh();assert.equal(b.getItem('lingua38appearance'),'{"color":"green"}');
const prior=await a.snapshotFresh();idb.failNextWrite();await assert.rejects(a.savePractice(mid,'practice','quota','not committed'),/Quota simulé/);assert.deepEqual(await a.snapshotFresh(),prior);assert.equal(view.get(mid,'practice','quota'),'');
idb.failNextWrite();await assert.rejects(a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').beginExam(mid)),/Quota simulé/);assert.equal(view.activeExam(),'');
assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').beginExam(mid)));await b.refresh();assert.equal(pilotReader(()=>b.readPilot()).activeExam(),mid);await assert.rejects(b.savePractice(mid,'practice','blocked','x'),/Examen actif/);await assert.rejects(b.recordReview(mid,activity,'incorrect'),/Examen actif/);
const ids=Object.keys(await import('../content/official-exams.js').then(x=>Object.fromEntries(x.officialModules[mid].exam.map(q=>[q.id,q.id]))));
await a.saveExamDraft(mid,'exam',ids[0],'brouillon','0');await b.refresh();assert.equal(pilotReader(()=>b.readPilot()).get(mid,'exam',ids[0]),'brouillon');
await assert.rejects(b.saveExamDraft(mid,'exam',ids[0],'stale','1'),/Tentative modifiée/);await assert.rejects(b.saveExamDraft(mid,'exam','unknown','x','0'),/invalide/);
idb.failNextWrite();await assert.rejects(a.saveExamDraft(mid,'exam',ids[0],'quota','0'),/Quota simulé/);assert.equal(view.get(mid,'exam',ids[0]),'brouillon');
assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').setExamStatus(mid,'0','paused')));await assert.rejects(b.saveExamDraft(mid,'exam',ids[0],'paused','0'),/suspendue/);assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').setExamStatus(mid,'0','running')));
// Le callback d'interface n'est livré qu'après le commit effectif.
let effectCount=0;idb.failNextWrite();await assert.rejects(a.withPilotWrite(tx=>{assert(pilotStorage(tx,'/Lingua/').set(mid,'exam-state','step','1','0'));return ()=>effectCount++;}),/Quota simulé/);assert.equal(effectCount,0);assert.equal(view.get(mid,'exam-state','step'),'');
const effect=await a.withPilotWrite(tx=>{assert(pilotStorage(tx,'/Lingua/').set(mid,'exam-state','step','1','0'));return ()=>effectCount++;});effect();assert.equal(effectCount,1);assert.equal(view.get(mid,'exam-state','step'),'1');

const staged=await a.withPilotWrite(tx=>{const p=pilotStorage(tx,'/Lingua/');return p.finishExam(mid,fill(p,mid),{generation:'0'});});assert(staged);assert(view.earned().has('official:'+mid+':v1'));assert.equal(view.history(mid).length,1);
await a.checkpoint('manual');const saved=await a.snapshotFresh();assert.deepEqual(Object.fromEntries(Object.entries((await a.read('manual')).data).map(([k,v])=>[k,JSON.parse(v)])),Object.fromEntries(Object.entries(saved).map(([k,v])=>[k,JSON.parse(v)]))); const savedRev=a.revision;
await b.setItemAsync('lingua37intro','{"done":true}');await assert.rejects(a.restore(saved,{expectedRevision:savedRev}),/progression a changé/);
await a.refresh();await a.reset({expectedRevision:a.revision});assert.deepEqual(await a.snapshotFresh(),{});assert.equal(raw.getItem(prefix+'lingua23completed'),'2');
const checkpoint=await a.read('before-restore');await a.restore(checkpoint.data);assert.equal(a.getItem('lingua38appearance'),'{"color":"green"}');assert(view.earned().has('official:'+mid+':v1'));
// Détecte un ancien onglet qui change LocalStorage ; aucune bascule ou suppression implicite.
raw.setItem(prefix+'lingua23completed','3');await assert.rejects(a.savePractice(mid,'practice','conflict','x'),/Source historique modifiée/);const copies=await a.emergencyCopies();assert.equal(copies.historical.lingua23completed,'3');assert.equal(copies.indexed.lingua23completed,'2');
const reopened=createRuntimeStorage(raw,idb,path,locks);await assert.rejects(reopened.initialize(),/Source historique modifiée/);assert.equal((await reopened.emergencyCopies()).indexed.lingua23completed,'2');const unavailable=createRuntimeStorage(raw,null,path,locks);await assert.rejects(unavailable.initialize(),/IndexedDB indisponible/);const unlocked=createRuntimeStorage(raw,idb,path,undefined);await assert.rejects(unlocked.initialize(),/Web Locks/);
console.log('D.1 intégration runtime : 7 clés critiques + préférences, 40 écritures concurrentes, CAS, quota, examen, sauvegarde globale, reset, divergence et isolation.');
