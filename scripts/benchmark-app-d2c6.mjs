import {chromium,devices} from '@playwright/test';
import {startWorkerServer} from '../tests/worker-server.mjs';
import {fixture,counts,profiles} from './benchmark-app-d2c6-fixtures.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import os from 'node:os';
const out=process.argv[2]||'benchmark-app-d2c6';await mkdir(out,{recursive:true});
const repetitions=Number(process.env.LINGUA_BENCH_REPETITIONS||5);assert(Number.isInteger(repetitions)&&repetitions>=1&&repetitions<=5);
const rows=[],metadata={commit:process.env.GITHUB_SHA??null,node:process.version,cpu:os.cpus()[0]?.model,cores:os.availableParallelism(),repetitions,scope:'candidate production, Chromium, SW obligatoire, sans limitation réseau'};
const fixtures=Object.fromEntries(Object.keys(profiles).map(p=>[p,fixture(p)]));
const server=await startWorkerServer({mode:'production'});let browser;
const url=server.origin+'/Lingua/pilot.html?lang=pt-BR&module=1';
async function timed(fn){const t=performance.now();await fn();return performance.now()-t;}
try{
 browser=await chromium.launch();metadata.browser=browser.version();
 for(const [device,options] of Object.entries({desktop:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}},mobile:{...devices['Pixel 7'],viewport:{width:390,height:844}}}))for(const profile of Object.keys(profiles))for(const sw of ['allow'])for(let iteration=1;iteration<=repetitions;iteration++){
  const context=await browser.newContext({...options,serviceWorkers:sw});
  try{
   const page=await context.newPage();const errors=[];console.log('Début',device,profile,sw,iteration);page.on('pageerror',e=>errors.push(e.message));
   const ready=async()=>{await page.locator('#save-status').filter({hasText:'IndexedDB active'}).waitFor({state:'visible',timeout:60000});await page.locator('.lesson-body .lesson-block').first().waitFor({state:'visible',timeout:60000});};
   // Le garde de production exige un contrôleur confirmé ; aucun contournement.
   await page.goto(url);await ready();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   // Prépare une vraie sauvegarde IndexedDB hors chronométrage ; aucune limite LocalStorage pour le profil intensif.
   const restoreMs=await timed(()=>page.evaluate(async value=>{const {createProtectedRuntimeStorage}=await import('./src/services/runtime-storage-indexed.js');const db=createProtectedRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await db.initialize();await db.restore({'lingua-pilot-v1':value});}finally{db.close();}},fixtures[profile]));
   if(sw==='allow'){await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);}
   const cdp=await context.newCDPSession(page);await cdp.send('Network.clearBrowserCache');
   // Cache HTTP vidé, mais IndexedDB et CacheStorage conservés : ce n'est pas une première installation PWA.
   const reload=()=>timed(async()=>{await page.reload({waitUntil:'domcontentloaded'});await ready();});
   const resources=()=>page.evaluate(()=>{const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')];return {transferBytes:entries.reduce((s,e)=>s+e.transferSize,0),resources:entries.map(e=>({url:e.name,transferBytes:e.transferSize,decodedBytes:e.decodedBodySize}))};});
   const coldHttpReloadMs=await reload(),cold=await resources();const warmReloadMs=await reload(),warm=await resources();
   const examOpenMs=await timed(async()=>{await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen',exact:true}).or(page.getByRole('button',{name:'Nouvelle tentative',exact:true})).first().waitFor({state:'visible',timeout:60000});});
   let offlineReloadMs=null;if(sw==='allow'){await context.setOffline(true);try{offlineReloadMs=await reload();await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen',exact:true}).or(page.getByRole('button',{name:'Nouvelle tentative',exact:true})).first().waitFor({state:'visible',timeout:60000});}finally{await context.setOffline(false);}}
   const actual=await page.evaluate(async()=>{const {createProtectedRuntimeStorage}=await import('./src/services/runtime-storage-indexed.js');const db=createProtectedRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await db.initialize();return (await db.snapshotFresh())['lingua-pilot-v1'];}finally{db.close();}});
   assert.deepEqual(counts(actual),counts(fixtures[profile]));const before=JSON.parse(fixtures[profile]),after=JSON.parse(actual);assert.deepEqual(after.successProofs??{},before.successProofs??{});for(const [k,v] of Object.entries(before.answers))assert.equal(after.answers[k],v);assert.deepEqual(errors,[]);
   rows.push({device,profile,sw,iteration,restoreMs,coldHttpReloadMs,warmReloadMs,examOpenMs,offlineReloadMs,cold,warm,counts:counts(actual)});console.log(device,profile,sw,iteration,'OK');
  }catch(error){
   // Conserve le diagnostic du scénario en échec avant de fermer son navigateur.
   const page=context.pages()[0];const diagnostic={device,profile,sw,iteration,error:String(error)};
   if(page){diagnostic.url=page.url();diagnostic.state=await page.evaluate(()=>({status:document.querySelector('#save-status')?.textContent,pilot:document.querySelector('#pilot')?.innerText?.slice(0,2000),controller:!!navigator.serviceWorker?.controller})).catch(e=>({error:String(e)}));await page.screenshot({path:out+'/failure.png'}).catch(()=>{});}
   await writeFile(out+'/failure.json',JSON.stringify(diagnostic,null,2));throw error;
  }finally{await context.close();}
 }
 assert.equal(rows.length,8*repetitions);
 const summary=[];for(const device of ['desktop','mobile'])for(const profile of Object.keys(profiles))for(const sw of ['allow']){const group=rows.filter(r=>r.device===device&&r.profile===profile&&r.sw===sw);const metrics={};for(const key of ['restoreMs','coldHttpReloadMs','warmReloadMs','examOpenMs','offlineReloadMs','coldTransferBytes','warmTransferBytes']){const values=group.map(r=>key==='coldTransferBytes'?r.cold.transferBytes:key==='warmTransferBytes'?r.warm.transferBytes:r[key]).filter(Number.isFinite).sort((a,b)=>a-b);if(values.length)metrics[key]={min:values[0],median:(values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2,max:values.at(-1)};}summary.push({device,profile,sw,count:group.length,metrics});}
 await writeFile(out+'/summary.json',JSON.stringify({metadata,summary},null,2));
}finally{await writeFile(out+'/raw.json',JSON.stringify({metadata,rows},null,2));try{await browser?.close();}finally{await server.stop();}}
