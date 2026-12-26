import {chromium,devices} from '@playwright/test';
import {startWorkerServer} from '../tests/worker-server.mjs';
import {summarize} from './benchmark-app-d1-summary.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
const out=process.argv[2]||'benchmark-app-d1';await mkdir(out,{recursive:true});
const rows=[];let browser;
const metadata={commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),attempt:process.env.GITHUB_RUN_ATTEMPT??null,node:process.version,cpu:os.cpus()[0]?.model,cores:os.availableParallelism(),platform:os.platform(),release:os.release(),repetitions:5,scope:'develop /Lingua-dev/, service workers blocked, no network throttling'};
const server=await startWorkerServer();
// Mesure du temps jusqu'à un écran réellement visible, pas seulement DOMContentLoaded.
async function timed(action){const start=performance.now();await action();return performance.now()-start;}
try{
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});metadata.browser=browser.version();
 for(const [profile,options] of Object.entries({desktop:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}},mobile:{...devices['Pixel 7'],viewport:{width:390,height:844}}})){
 for(let iteration=1;iteration<=5;iteration++){
 const context=await browser.newContext({...options,serviceWorkers:'block'});
 try{
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Initialisation unique du profil fictif avant migration ; aucune donnée utilisateur réelle.
 await page.addInitScript(()=>{if(!location.pathname.startsWith('/Lingua-dev/')||sessionStorage.getItem('d1-seeded'))return;localStorage.setItem('lingua-dev:lingua37intro',JSON.stringify({done:true,created:true}));localStorage.setItem('lingua-dev:lingua32profiles',JSON.stringify({0:{level:'A0',time:'3–5 h'}}));sessionStorage.setItem('d1-seeded','1');});
 const nav=page.getByRole('navigation',{name:'Navigation principale'});const ready=()=>nav.waitFor({state:'visible',timeout:45000});
 const resources=()=>page.evaluate(()=>{const entries=performance.getEntriesByType('resource');return {transferBytes:[...entries,...performance.getEntriesByType('navigation')].reduce((s,e)=>s+e.transferSize,0),resources:entries.map(e=>({url:e.name,transferBytes:e.transferSize,decodedBytes:e.decodedBodySize,durationMs:e.duration})),navigation:performance.getEntriesByType('navigation')[0]?.toJSON(),paint:performance.getEntriesByType('paint').map(e=>e.toJSON())};});
 const coldReadyMs=await timed(async()=>{await page.goto(server.origin+'/Lingua-dev/',{waitUntil:'domcontentloaded'});await ready();await page.locator('#runtime-ready').waitFor({state:'attached'});});const cold=await resources();
 const warmReadyMs=await timed(async()=>{await page.reload({waitUntil:'domcontentloaded'});await ready();await page.locator('#runtime-ready').waitFor({state:'attached'});});const warm=await resources();
 const visit=async(name,selector)=>timed(async()=>{await nav.getByRole('button',{name,exact:true}).click();await page.locator(selector).waitFor({state:'visible'});});
 const courseMs=await visit('Formation','#map25 svg');
 // Le panneau peut s'afficher avant le moteur D.2.B : distinguer accès et rendu complet.
 const characterStart=performance.now();const characterMs=await visit('Personnage','#collection');
 await page.locator('#view canvas').waitFor({state:'visible',timeout:45000});
 await page.locator('#collectionGrid img[src^="data:image/png"]').first().waitFor({state:'visible',timeout:45000});
 const characterRenderReadyMs=performance.now()-characterStart;
 const animationsMs=await visit('Animations','#lab');
 const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');const get=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const before=await get();const idleFrames=await page.evaluate(()=>new Promise(resolve=>{let count=0;const start=performance.now();function frame(now){count++;if(now-start>=2000)resolve(count);else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));const after=await get();
 const idleTaskMs=(after.TaskDuration-before.TaskDuration)*1000;
 const lessonReadyMs=await timed(async()=>{await page.goto(server.origin+'/Lingua-dev/pilot.html?lang=pt-BR&level=A1&module=1',{waitUntil:'domcontentloaded'});await page.locator('.lesson-body .lesson-block').first().waitFor({state:'visible',timeout:45000});});
 // Mesure le vrai adaptateur IndexedDB, sur une réponse fictive, avec vérification de lecture.
 const storage=await page.evaluate(async()=>{const {getPageStorage}=await import('/Lingua-dev/src/services/page-storage.js');const store=getPageStorage();await store.initialize();if(!store.indexed)throw Error('IndexedDB non actif');let t=performance.now();await store.savePractice('pt-BR-A1-1','practice','d1-fixture','benchmark');const indexedWriteMs=performance.now()-t;t=performance.now();const data=await store.readModule('pt-BR-A1-1',{includeHistory:false});const indexedReadMs=performance.now()-t;if(data.answers[JSON.stringify(['pt-BR-A1-1','practice','d1-fixture'])]!=='benchmark')throw Error('Lecture IndexedDB incohérente');return {indexedWriteMs,indexedReadMs};});
 if(errors.length)throw Error('Erreurs JavaScript : '+errors.join('; '));
 rows.push({profile,iteration,coldReadyMs,warmReadyMs,courseMs,characterMs,characterRenderReadyMs,animationsMs,lessonReadyMs,idleTaskMs,idleFrames,...storage,coldTransferBytes:cold.transferBytes,warmTransferBytes:warm.transferBytes,cold,warm,heapBytes:after.JSHeapUsedSize??null});
 console.log(profile,iteration,'OK');
 }finally{await context.close();}
 }
 }
 const summary=summarize(rows);await writeFile(out+'/summary.json',JSON.stringify({metadata,summary},null,2));
 }finally{await writeFile(out+'/raw.json',JSON.stringify({metadata,rows},null,2));try{await browser?.close();}finally{await server.stop();}}
