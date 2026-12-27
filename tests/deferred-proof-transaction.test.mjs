import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createIndexedPedagogy} from '../src/services/indexed-pedagogy.js';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
import {localStorageDouble} from './local-storage-double.js';
import {fill} from './official-fixture.js';
import {createPedagogyProofGate} from '../src/services/pedagogy-proof-gate.js';
import {createStorageValidator} from '../src/services/storage-validation.js';
import {valid,parseBackup} from '../src/services/storage.js';
import {readFileSync} from 'node:fs';

const path='/Lingua-dev/',prefix='lingua-dev:',id='pt-BR-A1-1',key='lingua-pilot-v1';
const lock={request:async(n,o,fn)=>fn({name:n})};
const fixture=()=>{const raw=localStorageDouble(),db=idbDouble(),make=()=>createIndexedPedagogy(raw,db,path,{allKeys:true});return {raw,db,make};};
const seed=raw=>{const p=pilotStorage(raw,path);assert(p.beginExam(id));assert(p.finishExam(id,fill(p,id),{generation:'0'}));return raw.getItem(prefix+key);};
function cryptoOverride(digest){
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto'),native=globalThis.crypto.subtle;
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:(...args)=>digest(native,...args)}}});
 return ()=>Object.defineProperty(globalThis,'crypto',descriptor);
}
function delayDigest(){
 let entered,release;const started=new Promise(r=>entered=r),wait=new Promise(r=>release=r);
 const undo=cryptoOverride(async(native,...args)=>{entered();await wait;return native.digest(...args);});
 return {started,release,undo};
}

test('Indisponibilité au démarrage : aucune migration ni témoin et reprise intacte',async()=>{
 const {raw,db,make}=fixture(),original=seed(raw),runtime=createRuntimeStorage(raw,db,path,lock);
 const undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
 try{
  await assert.rejects(runtime.initialize(),/Référentiel.*indisponible/);
  assert.equal(raw.getItem(prefix+key),original);assert.equal(raw.getItem(prefix+'indexed-runtime-established'),null);
  const probe=make();assert.equal(await probe.readBackup('before-migration'),undefined);probe.close();
  assert.throws(()=>runtime.readPilot(),/indisponible/);
 }finally{undo();runtime.close();}
 const retry=createRuntimeStorage(raw,db,path,lock);await retry.initialize();
 assert(retry.readPilot().earned.includes('official:'+id+':v1'));assert.equal(raw.getItem(prefix+key),original);retry.close();
});

test('Migration : une source modifiée pendant le digest ne peut pas être écrasée', {timeout:8000},async()=>{
 const {raw,make}=fixture(),original=seed(raw),a=make(),gate=delayDigest();
 const job=a.initialize();
 const rejected=assert.rejects(job,/Source historique modifiée/);
 try{await gate.started;raw.setItem(prefix+'lingua23completed','3');gate.release();await rejected;
  assert.equal(await a.readBackup('before-migration'),undefined);assert.equal(raw.getItem(prefix+key),original);
  assert.equal(raw.getItem(prefix+'indexed-runtime-established'),null);
 }finally{gate.release();gate.undo();a.close();}
});

test('Finalisation : refus CAS après une écriture concurrente pendant le digest', {timeout:8000},async()=>{
 const {make}=fixture(),a=make(),b=make();await a.initialize();await b.initialize();
 await a.mutate(tx=>pilotStorage(tx,'/Lingua/').beginExam(id),{checkLegacy:true});
 const base=await a.snapshot(),gate=delayDigest();let calls=0,staged;
 const finish=tx=>{calls++;staged=tx;const p=pilotStorage(tx,'/Lingua/');return p.finishExam(id,fill(p,id),{generation:'0'});};
 const job=a.mutate(finish,{expectedRevision:base.revision,checkLegacy:true,returnData:true});
 const rejected=assert.rejects(job,/Révision obsolète/);
 try{
  await gate.started;assert.throws(()=>staged.getItem(key),/révoqué/);
  // Cette écriture n'a pas à attendre le digest : aucune transaction d'écriture n'est ouverte.
  await b.setValue('lingua38appearance','{"color":"blue"}',{checkLegacy:true});
  gate.release();await rejected;assert.equal(calls,1);
  const unchanged=await a.snapshot();assert.equal(unchanged.data[key],base.data[key]);assert.equal(unchanged.data.lingua38appearance,'{"color":"blue"}');
  const final=await a.mutate(finish,{expectedRevision:unchanged.revision,checkLegacy:true,returnData:true});assert(final.result);assert.equal(calls,2);
  assert(JSON.parse(final.data[key]).earned.includes('official:'+id+':v1'));
 }finally{gate.release();gate.undo();a.close();b.close();}
});

test('Restauration : preuve incontestable et source copiée avant attente, CAS sur la révision', {timeout:8000},async()=>{
 const {raw,make}=fixture(),a=make(),b=make(),source=localStorageDouble(),value=seed(source);
 await a.initialize();await b.initialize();
 const incoming={[key]:value},base=await a.snapshot(),gate=delayDigest();
 const job=a.restore(incoming,{expectedRevision:base.revision,checkLegacy:true}),rejected=assert.rejects(job,/Révision obsolète/);
 try{await gate.started;incoming[key]='altéré après capture';await b.setValue('lingua38appearance','{"color":"green"}',{checkLegacy:true});gate.release();await rejected;
  assert.equal((await a.snapshot()).data[key],undefined);assert.equal(await a.readBackup('before-restore'),undefined);
  assert.equal(raw.getItem(prefix+key),null);
 }finally{gate.release();gate.undo();a.close();b.close();}
});

// Les lectures d'un autre onglet et les écritures utilisent un même verrou exclusif.
test('Rafraîchissement : une écriture attend le digest, puis le dernier état est publié', {timeout:8000},async()=>{
 const {raw,db}=fixture();let tail=Promise.resolve(),held=0,requested=0;
 const manager={request(name,opts,fn){requested++;const next=tail.then(async()=>{held++;try{return await fn({name});}finally{held--;}});tail=next.catch(()=>{});return next;}};
 const a=createRuntimeStorage(raw,db,path,manager),b=createRuntimeStorage(raw,db,path,manager);
 await a.initialize();await b.initialize();
 assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').beginExam(id)));
 await b.refresh();assert.equal(b.readPilot().answers[JSON.stringify(['global','exam-session','active'])],id);
 assert(await a.withPilotWrite(tx=>{const p=pilotStorage(tx,'/Lingua/');return p.finishExam(id,fill(p,id),{generation:'0'});}));
 const gate=delayDigest(),notifications=[];
 b.subscribe(rev=>notifications.push(rev));
 const refresh=b.refresh();let writing;
 try{
  await gate.started;assert.equal(held,1,'la lecture vérifiée doit posséder le verrou');
  const before=a.revision,requests=requested;
  writing=a.setItemAsync('lingua38appearance','{"color":"blue"}');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requested,requests+1);assert.equal(a.revision,before);
  assert.equal(held,1,'l’écriture ne peut pas commencer pendant le digest');
  gate.release();assert(await refresh);assert(await writing);
  assert.equal(b.readPilot().answers[JSON.stringify(['global','exam-session','active'])],undefined);
  assert(b.readPilot().earned.includes('official:'+id+':v1'));
  await b.refresh();assert.equal(b.getItem('lingua38appearance'),'{"color":"blue"}');
  assert.equal(b.blocked,null);assert.equal(notifications.at(-1),a.revision);
 }finally{gate.release();gate.undo();await Promise.allSettled([refresh,writing]);a.close();b.close();}
});

test('Notifications groupées : la dernière révision est lue, sans file de 40 lectures', {timeout:8000},async()=>{
 const {raw,db}=fixture();let tail=Promise.resolve(),requests=0;
 const manager={request(name,opts,fn){requests++;const next=tail.then(()=>fn({name}));tail=next.catch(()=>{});return next;}};
 const channel={close(){}},a=createRuntimeStorage(raw,db,path,manager),b=createRuntimeStorage(raw,db,path,manager,{channelFactory:()=>channel});
 try{
  await a.initialize();await b.initialize();
  await a.savePractice(id,'practice','burst','premier');
  const before=requests;
  for(let i=0;i<40;i++)channel.onmessage();
  // Attend que les deux lecteurs groupés aient quitté la file de verrous.
  await new Promise(resolve=>setImmediate(resolve));await tail;
  await new Promise(resolve=>setImmediate(resolve));await tail;
  assert.equal(b.readPilot().answers[JSON.stringify([id,'practice','burst'])],'premier');
  assert(requests-before<=2,'les messages ne doivent pas créer une lecture chacun');
  await a.savePractice(id,'practice','burst','dernier');channel.onmessage();
  await new Promise(resolve=>setImmediate(resolve));await tail;
  assert.equal(b.readPilot().answers[JSON.stringify([id,'practice','burst'])],'dernier');
  assert.equal(b.blocked,null);
 }finally{a.close();b.close();}
});

test('Révisions concurrentes répétées : le cache reste intact et peut reprendre', {timeout:8000},async()=>{
 const raw=localStorageDouble();let conflict=false,reads=0;
 // Simule un écrivain hors verrou qui change la révision entre les deux lectures de chaque essai.
 const db=idbDouble({transformRead(value,{store,key,names,mode}){
  if(conflict&&mode==='readonly'&&names.includes('records')&&store==='meta'&&key==='state'&&++reads%2===0)
    return {...value,revision:value.revision+1};
  return value;
 }});
 const a=createRuntimeStorage(raw,db,path,lock),b=createRuntimeStorage(raw,db,path,lock);
 try{
  await a.initialize();await b.initialize();
  const before=b.revision,cached=b.snapshotCached();await a.savePractice(id,'practice','conflit','réponse');
  conflict=true;await assert.rejects(b.refresh(),/Révision obsolète/);assert.equal(reads,6);
  assert.equal(b.blocked,null);assert.equal(b.revision,before);assert.deepEqual(b.snapshotCached(),cached);
  conflict=false;assert(await b.refresh());assert.equal(b.revision,a.revision);
  assert.equal(b.readPilot().answers[JSON.stringify([id,'practice','conflit'])],'réponse');
 }finally{a.close();b.close();}
});

// Les voies de récupération exigent aussi les fragments, avant le premier commit.
test('Réconciliation : fragment historique indisponible, choix historique refusé et archive préservée',async()=>{
 const {raw,make}=fixture(),a=make();await a.initialize();
 const original=seed(raw),before=await a.snapshot();
 const undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
 try{
  const preview=await a.previewReconciliation();
  assert.match(preview.historicalProblem,/Référentiel.*indisponible/);
  await assert.rejects(a.reconcile('historical',preview),/Référentiel.*indisponible/);
  assert.deepEqual(await a.snapshot(),before);assert.equal(await a.lastReconciliation(),null);
  assert.equal(raw.getItem(prefix+key),original);
 }finally{undo();}
 const preview=await a.previewReconciliation();assert.equal(preview.historicalProblem,null);
 await a.reconcile('historical',preview);
 const state=JSON.parse((await a.verifiedSnapshot()).data[key]);
 assert(state.earned.includes('official:'+id+':v1'));assert.equal(raw.getItem(prefix+key),original);
 a.close();
});

test('Réconciliation : changement de source pendant le digest, aucun commit ni archive', {timeout:8000},async()=>{
 const {raw,make}=fixture(),a=make();await a.initialize();seed(raw);
 const preview=await a.previewReconciliation(),before=await a.snapshot();a.close();
 const b=make(),gate=delayDigest();
 const job=b.reconcile('historical',preview),rejected=assert.rejects(job,/Source historique modifiée/);
 try{await gate.started;raw.setItem(prefix+'lingua23completed','4');gate.release();await rejected;
  assert.deepEqual(await b.snapshot(),before);assert.equal(await b.lastReconciliation(),null);
 }finally{gate.release();gate.undo();b.close();}
});

test('Récupération externe : fragment indisponible, aucun registre créé, reprise possible',async()=>{
 const {raw,make}=fixture(),source=localStorageDouble(),value=seed(source),a=make();
 raw.setItem(prefix+'indexed-runtime-established','1');
 const backup={app:'Lingua',schema:3,data:{[key]:value}},undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
 try{
  await assert.rejects(a.previewExternalRecovery(backup),/Référentiel.*indisponible/);
  await assert.rejects(a.recoverExternal({data:backup.data,historical:{}}),/Référentiel.*indisponible/);
  assert.equal(raw.getItem(prefix+key),null);
  await assert.rejects(a.snapshot(),/disparue/);
 }finally{undo();a.close();}
 const b=make(),preview=await b.previewExternalRecovery(backup);
 assert.equal(await b.recoverExternal(preview),1);
 assert(JSON.parse((await b.verifiedSnapshot()).data[key]).earned.includes('official:'+id+':v1'));
 assert.equal((await b.readBackup('external-recovery')).data[key],value);
 b.close();
});

test('Récupération externe : source brute modifiée pendant le digest, aucune création', {timeout:8000},async()=>{
 const {raw,make}=fixture(),source=localStorageDouble(),value=seed(source),a=make();
 raw.setItem(prefix+'indexed-runtime-established','1');
 const preview=await a.previewExternalRecovery({app:'Lingua',schema:3,data:{[key]:value}});a.close();
 const b=make(),gate=delayDigest();
 const job=b.recoverExternal(preview),rejected=assert.rejects(job,/Source historique modifiée/);
 try{await gate.started;raw.setItem(prefix+'lingua23completed','3');gate.release();await rejected;
  await assert.rejects(b.snapshot(),/disparue/);assert.equal(raw.getItem(prefix+key),null);
 }finally{gate.release();gate.undo();b.close();}
});

test('Réconciliation : une révision concurrente pendant le digest ne peut pas être remplacée', {timeout:8000},async()=>{
 const {raw,make}=fixture(),a=make();await a.initialize();seed(raw);
 const preview=await a.previewReconciliation();a.close();
 const b=make(),c=make(),gate=delayDigest();
 const job=b.reconcile('historical',preview),rejected=assert.rejects(job,/Révision obsolète/);
 try{await gate.started;
  await c.setValue('lingua38appearance','{"color":"green"}');
  gate.release();await rejected;
  const state=await b.snapshot();assert.equal(state.data.lingua38appearance,'{"color":"green"}');
  assert.equal(state.data[key],undefined);assert.equal(await b.lastReconciliation(),null);
 }finally{gate.release();gate.undo();b.close();c.close();}
});

test('Réconciliation : conserver IndexedDB archive la source historique même si son fragment manque',async()=>{
 const {raw,make}=fixture(),a=make();await a.initialize();const original=seed(raw),undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
 try{
  const preview=await a.previewReconciliation();assert(preview.historicalProblem);
  await a.reconcile('indexed',preview);
  const archives=await a.lastReconciliation();assert.equal(archives.historical.data[key],original);
  assert.equal((await a.verifiedSnapshot()).data[key],undefined);assert.equal(raw.getItem(prefix+key),original);
 }finally{undo();a.close();}
});


test('Validateur commun : aucune banque ni façade historique dans les imports du gate',()=>{
 for(const file of ['storage-validation.js','pedagogy-proof-gate.js']){
  const code=readFileSync('src/services/'+file,'utf8');
  assert(!/from\s+['"][^'"]*(?:exam-reference-legacy|official-exams|cumulative-exams|\/storage)\.js['"]/.test(code));
 }
 assert.throws(()=>createStorageValidator(),/Vérificateur/);
 const source=localStorageDouble(),value=seed(source);
 assert(valid(key,value));
 assert.equal(createStorageValidator(()=>false).valid(key,value),false);
 assert.equal(createStorageValidator(()=> 'verified').valid(key,value),false);
});

test('Normalisation différée : parité historique, refus des preuves altérées et dates invalides',async()=>{
 const source=localStorageDouble(),value=seed(source),gate=createPedagogyProofGate();
 const state=JSON.parse(value);delete state.successProofs;
 const legacy={[key]:JSON.stringify(state)};
 assert.deepEqual(await gate.normalize(legacy),parseBackup({app:'Lingua',schema:3,data:legacy}));
 // L'import depuis le compte doit garder la compatibilité des trois schémas.
 for(const schema of [1,2,3]){
  const backup={app:'Lingua',schema,data:legacy};
  assert.deepEqual(await gate.parseBackup(backup),parseBackup(backup));
 }
 await assert.rejects(gate.parseBackup({app:'Lingua',schema:4,data:legacy}),/Format incompatible/);
 for(const change of [
  x=>{x.successProofs[id].snapshot[0].response='falsifié';},
  x=>{x.successProofs[id].at='date invalide';},
  x=>{x.earned.push('official:en-A1-4:v1');x.successProofs['en-A1-4']=x.successProofs[id];}
 ]){
  const bad=JSON.parse(value);change(bad);
  const data={[key]:JSON.stringify(bad)};assert(!valid(key,data[key]));
  await assert.rejects(gate(data));
  await assert.rejects(gate.normalize(data));
  await assert.rejects(gate.parseBackup({app:'Lingua',schema:3,data}));
 }
 // Les récompenses historiques non prouvées restent archivées, pas actives.
 const orphan={[key]:JSON.stringify({schema:1,answers:{},earned:['official:'+id+':v1']})};
 assert.deepEqual(await gate.normalize(orphan),parseBackup({app:'Lingua',schema:3,data:orphan}));
});

test('Sauvegarde manuelle : preuve indisponible ne crée pas de copie et reprise possible',async()=>{
 const {raw,make}=fixture();seed(raw);const a=make();await a.initialize();a.close();
 const b=make(),undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
 try{
  await assert.rejects(b.checkpoint('manual'),/Référentiel.*indisponible/);
  assert.equal(await b.readBackup('manual'),undefined);
 }finally{undo();}
 const before=await b.snapshot();assert.equal(await b.checkpoint('manual'),before.revision);
 assert.deepEqual((await b.readBackup('manual')).data,before.data);b.close();
});

test('Sauvegarde manuelle : révision concurrente pendant digest, aucun instantané obsolète', {timeout:8000},async()=>{
 const {raw,make}=fixture();seed(raw);const a=make();await a.initialize();a.close();
 const b=make(),c=make(),gate=delayDigest();
 const job=b.checkpoint('manual');
 try{
  await gate.started;await c.setValue('lingua38appearance','{"color":"blue"}');gate.release();
  // verifiedSnapshot peut relire la révision récente, mais n'archive jamais l'ancienne.
  await job;const saved=await b.readBackup('manual'),current=await b.snapshot();
  assert.equal(saved.revision,current.revision);assert.deepEqual(saved.data,current.data);
 }finally{gate.release();gate.undo();b.close();c.close();}
});

test('Mutation différée : une correction falsifiée intermédiaire interdit aussi une sortie valide',async()=>{
 const {raw,make}=fixture();const original=seed(raw),a=make();await a.initialize();
 const before=await a.snapshot(),altered=JSON.parse(original);
 altered.successProofs[id].snapshot[0].explanation+=' falsifiée';
 const forged=JSON.stringify(altered);assert(!valid(key,forged));
 let ctx;
 try{
  await assert.rejects(a.mutate(tx=>{
   ctx=tx;tx.setItem(key,forged);
   // Même une restauration de la valeur exacte ne blanchit pas une étape intermédiaire.
   tx.setItem(key,before.data[key]);tx.setItem('lingua23completed','3');return true;
  }),/Preuve d’examen invalide/);
  assert.deepEqual(await a.snapshot(),before);
  assert.throws(()=>ctx.getItem(key),/révoqué/);
  assert.deepEqual(await a.mutate(tx=>{tx.setItem(key,forged);return false;},{returnData:true}),{result:false,...before});
  assert.deepEqual(await a.snapshot(),before);
 }finally{a.close();}
});

test('Mutation protégée : le pilote utilise le contexte révocable et le fragment préparé',async()=>{
 const {make}=fixture(),a=make();await a.initialize();
 const {prepareOfficialExam}=await import('../src/services/exam-grading-deferred.js');
 const ref=await prepareOfficialExam(id);
 const {gradeExam}=await import('../src/services/pilot-exam.js');
 let pilot;
 try{
  await a.mutate(tx=>{pilot=pilotStorage(tx,'/Lingua/',undefined,{requirePreparedExam:true});return pilot.beginExam(id);});
  assert.equal(pilot.set(id,'practice','late','interdit'),false);
  const responses=Object.fromEntries(ref.exam.map(q=>[q.id,q.answers[0]]));
  const grade=gradeExam(ref.exam,responses,ref);
  const base=await a.snapshot(),undo=cryptoOverride(()=>Promise.reject(Error('indisponible')));
  const finish=tx=>{
   const p=pilotStorage(tx,'/Lingua/',undefined,{requirePreparedExam:true});
   for(const [q,v] of Object.entries(responses))assert(p.set(id,'exam',q,v,'0'));
   return p.finishExam(id,grade,{generation:'0'});
  };
  try{await assert.rejects(a.mutate(finish),/Référentiel.*indisponible/);assert.deepEqual(await a.snapshot(),base);}finally{undo();}
  const final=await a.mutate(finish,{returnData:true});
  assert.equal(final.result,true);assert(JSON.parse(final.data[key]).earned.includes('official:'+id+':v1'));
  assert.equal(JSON.parse(final.data[key]).answers[JSON.stringify(['global','exam-session','active'])],undefined);
 }finally{a.close();}
});
