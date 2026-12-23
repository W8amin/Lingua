// Recette locale version N-1/N/N-1 sur un profil Chromium jetable et une origine de test dédiée.
// Usage : node tools/release-transition-probe.mjs /chemin/vers/RC2.18
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {chromium,expect} from '@playwright/test';
const current=process.cwd(), previous=path.resolve(process.argv[2]||'__missing__');
assert.equal(JSON.parse(fs.readFileSync(path.join(previous,'package.json'),'utf8')).version,'0.81.0-rc.2.18');
assert.equal(JSON.parse(fs.readFileSync(path.join(current,'package.json'),'utf8')).version,'0.81.0-rc.2.19');
let root=previous;
const types={'.json':'application/json','.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/Lingua-dev/'))throw Error('scope');
 const f=path.resolve(root,decodeURIComponent(url.pathname.slice('/Lingua-dev/'.length))||'index.html');
 if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error('file');
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/Lingua-dev/pilot.html';
let browser;
try{
 browser=await chromium.launch();
 const context=await browser.newContext();await context.addInitScript(()=>{Math.random=()=>0.999999;});
 async function open(){const p=await context.newPage();await p.goto(url);await expect(p.locator('#save-status')).toContainText('IndexedDB active');return p;}
 async function vocabulary(p){await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();return p.locator('main input[data-practice-id]').first();}
 async function version(p){return p.evaluate(async()=>({controlled:!!navigator.serviceWorker.controller,keys:(await caches.keys()).filter(k=>k.startsWith('lingua-shell-')),newCode:(await (await fetch('./src/services/indexed-pedagogy.js')).text()).includes('previewExternalRecovery')}));}
 let p=await open();await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});await p.reload();
 await expect.poll(async()=> (await version(p)).controlled).toBe(true);
 assert.equal((await version(p)).newCode,false);
 const field=await vocabulary(p);const qid=await field.getAttribute('data-practice-id');await field.fill('avant migration');await expect(p.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 async function switchTo(dir,isNew){
   root=dir;
   await p.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
   await expect.poll(()=>p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),{timeout:15000}).toBe(true);
   // L'ancien client doit continuer à recevoir son code, tant que le nouveau SW attend.
   assert.equal((await version(p)).newCode,!isNew);
   await p.close();
   // La disparition du dernier client permet l'activation naturelle, sans skipWaiting.
   // Le navigateur peut prendre un court délai ; on referme toute page où l'ancien SW est encore actif.
   for(let i=0;i<12;i++){
     await new Promise(r=>setTimeout(r,250));p=await open();const v=await version(p);
     if(v.controlled&&v.newCode===isNew&&v.keys.length===1){console.log('Shell',v.keys[0]);return;}
     await p.close();
   }
   throw Error('Transition de Service Worker non confirmée');
 }
 await switchTo(current,true);let resumed=await vocabulary(p);await expect(resumed).toHaveAttribute('data-practice-id',qid);await expect(resumed).toHaveValue('avant migration');
 await resumed.fill('après migration');await expect(p.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await switchTo(previous,false);resumed=await vocabulary(p);await expect(resumed).toHaveAttribute('data-practice-id',qid);await expect(resumed).toHaveValue('après migration');
 console.log('RC2.18 → RC2.19 → RC2.18 : clients anciens isolés, cache unique, réponse préservée dans les deux sens.');
 await context.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
