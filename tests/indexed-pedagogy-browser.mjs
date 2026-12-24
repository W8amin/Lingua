import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
// Origine HTTPS contrôlée et fichiers locaux servis par interception : IndexedDB est natif.
export async function exerciseIndexedPedagogy(browser) {
 const context=await browser.newContext();
 await context.route('https://lingua.test/**',async route=>{
   const url=new URL(route.request().url()), relative=url.pathname.slice(1);
   if(relative==='test'){await route.fulfill({contentType:'text/html',body:'<!doctype html><title>D.1</title>'});return;}
   const file=path.resolve(relative);if(!file.startsWith(process.cwd()+path.sep)){await route.abort();return;}
   try{await route.fulfill({contentType:file.endsWith('.js')?'text/javascript':'application/json',body:await fs.readFile(file)});}catch{await route.abort();}
 });
 const a=await context.newPage(),b=await context.newPage();
 await Promise.all([a.goto('https://lingua.test/test'),b.goto('https://lingua.test/test')]);
 const initial=await a.evaluate(async()=>{
   const {createIndexedPedagogy}=await import('/src/services/indexed-pedagogy.js');
   const {pilotStorage}=await import('/src/services/pilot-storage.js');
   const p=pilotStorage(localStorage,'/Lingua/');p.set('pt-BR-A1-1','practice','first','olá');
   localStorage.setItem('lingua23completed','4');localStorage.setItem('lingua39progress','{}');localStorage.setItem('lingua28secrets','[1]');localStorage.setItem('linguaCollectReview','{}');localStorage.setItem('lingua24study','{}');localStorage.setItem('lingua-review-v1','{"schema":1,"items":{}}');
   const db=globalThis.ped=createIndexedPedagogy(localStorage,indexedDB,'/Lingua/');
   const migration=await db.initialize(), copy=await db.readBackup('before-migration');
   return {migration,copy,raw:localStorage.getItem('lingua-pilot-v1'),snapshot:await db.snapshot()};
 });
 assert.equal(initial.migration.migrated,true);assert.equal(initial.copy.data['lingua-pilot-v1'],initial.raw);assert.equal(initial.snapshot.data.lingua23completed,'4');assert.equal(Object.keys(initial.snapshot.data).length,7);
 const second=await b.evaluate(async()=>{const {createIndexedPedagogy}=await import('/src/services/indexed-pedagogy.js');globalThis.ped=createIndexedPedagogy(localStorage,indexedDB,'/Lingua/');return ped.initialize()});assert.equal(second.migrated,false);
 // Des transactions concurrentes réelles de deux pages ne doivent perdre aucune écriture.
 await Promise.all(Array.from({length:40},(_,i)=>(i%2?a:b).evaluate(async i=>ped.setPractice('pt-BR-A1-1','practice','concurrent-'+i,'val-'+i),i)));
 const module=await b.evaluate(()=>ped.readModule('pt-BR-A1-1',{includeHistory:false}));assert.equal(Object.keys(module.answers).length,41);
 const cases=await a.evaluate(async()=>{
   const {pilotStorage}=await import('/src/services/pilot-storage.js');
   const {createIndexedPedagogy}=await import('/src/services/indexed-pedagogy.js');
   const {officialModules}=await import('/content/official-exams.js');
   const {gradeExam}=await import('/src/services/pilot-exam.js');
   const mid='pt-BR-A1-1',m=officialModules[mid];
   let stale=false,rollback=false,blocked=false,restoreBlocked=false,revoked=false,invalid=false;
   const snapshot=await ped.snapshot();let ctx;
   await ped.mutate(s=>{ctx=s;s.setItem('lingua23completed','5');return false});
   rollback=(await ped.snapshot()).data.lingua23completed==='4';
   try{ctx.getItem('lingua23completed')}catch{revoked=true}
   try{await ped.mutate(s=>{s.setItem('lingua23completed','6');throw Error('interruption')})}catch{}
   rollback=rollback&&(await ped.snapshot()).data.lingua23completed==='4';
   await ped.mutate(s=>pilotStorage(s,'/Lingua/').beginExam(mid));
   try{await ped.setPractice(mid,'practice','blocked','x')}catch{blocked=true}
   try{await ped.reset()}catch{restoreBlocked=true}
   try{await ped.restore(snapshot.data,{expectedRevision:snapshot.revision})}catch(e){stale=/obsolète/.test(e.message)}
   try{await ped.setPractice(mid,'exam','x','y')}catch{invalid=true}
   // Remplit et termine un examen officiel via les moteurs de référence.
   const completed=await ped.mutate(s=>{const p=pilotStorage(s,'/Lingua/');const responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));for(const q of m.exam)if(!p.set(mid,'exam',q.id,responses[q.id],'0'))throw Error('Réponse refusée');const grade=gradeExam(m.exam,responses,m);return p.finishExam(mid,grade,{generation:'0'});});
   const detail=await ped.readModule(mid);const saved=await ped.snapshot();
   await ped.reset({expectedRevision:saved.revision});const empty=Object.keys((await ped.snapshot()).data).length===0;
   const before=await ped.readBackup('before-restore');await ped.restore(before.data);const recovered=await ped.snapshot();
   const dev=createIndexedPedagogy(localStorage,indexedDB,'/Lingua-dev/');await dev.initialize();const isolated=Object.keys((await dev.snapshot()).data).length===0;dev.close();
   return {rollback,revoked,blocked,restoreBlocked,stale,invalid,completed:completed.result,proof:!!detail.proof,history:Object.keys(detail.history).length===1,empty,recovered:JSON.stringify(JSON.parse(recovered.data['lingua-pilot-v1']))===JSON.stringify(JSON.parse(saved.data['lingua-pilot-v1'])),isolated};
 });
 for(const [k,v] of Object.entries(cases))assert.equal(v,true,k);
 console.log('D.1 Chromium : migration 7 clés, 40 écritures concurrentes, transactions annulées, verrou examen, restauration, isolation, historique. '+JSON.stringify(cases));
 const persisted=await b.reload().then(()=>b.evaluate(async()=>{const {createIndexedPedagogy}=await import('/src/services/indexed-pedagogy.js');const s=createIndexedPedagogy(localStorage,indexedDB,'/Lingua/');return {init:await s.initialize(),module:await s.readModule('pt-BR-A1-1')};}));
 assert.equal(persisted.init.migrated,false);assert.equal(persisted.module.answers['["pt-BR-A1-1","practice","concurrent-39"]'],'val-39');
 console.log('D.1 Chromium : persistance après rechargement et migration idempotente.');
 await context.close();
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname)){
 const require=createRequire(import.meta.url),{chromium}=require('playwright');
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 try{await exerciseIndexedPedagogy(browser)}finally{await browser.close()}
}
