// Exercice local volontaire : limite de quota Chromium imposée via CDP sur une origine jetable.
// Usage : node tools/native-quota-probe.mjs (Playwright Chromium installé).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {chromium,expect} from '@playwright/test';
const root=process.cwd(),types={'.json':'application/json','.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/Lingua-dev/'))throw Error('scope');
 const f=path.resolve(root,decodeURIComponent(url.pathname.slice('/Lingua-dev/'.length))||'index.html');
 if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error('file');
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'lingua-quota-'));let context;
try{
 context=await chromium.launchPersistentContext(profile,{headless:true});const page=context.pages()[0]||await context.newPage();
 await page.goto(origin+'/Lingua-dev/pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const baseline=await page.evaluate(async()=>{
  const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{
   await db.setPractice('pt-BR-A1-1','practice','quota-probe','avant quota');return await db.snapshot();
  }finally{db.close();}
 });
 const cdp=await context.newCDPSession(page),usage=await cdp.send('Storage.getUsageAndQuota',{origin});const quota=usage.usage+64*1024;
 await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:quota});
 console.log('Quota demandé',quota,'quota rapporté', (await cdp.send('Storage.getUsageAndQuota',{origin})).quota);
 let outcome;
 try{
  outcome=await page.evaluate(async()=>{
   const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{
    // Évite les données compressibles qui ne dépasseraient pas réellement le quota.
    const bytes=new Uint8Array(2*1024*1024);for(let i=0;i<bytes.length;i+=65536)crypto.getRandomValues(bytes.subarray(i,i+65536));
    let payload='';for(let i=0;i<bytes.length;i+=32768)payload+=String.fromCharCode(...bytes.subarray(i,i+32768));payload=btoa(payload);
    try{await db.setPractice('pt-BR-A1-1','practice','quota-probe',payload);return {committed:true};}catch(e){return {committed:false,name:e.name,message:e.message};}
   }finally{db.close();}
  });
 }finally{await cdp.send('Storage.overrideQuotaForOrigin',{origin});}
 assert.equal(outcome.committed,false,'La limite imposée n’a pas provoqué le rejet attendu');
 assert.match(outcome.name+' '+outcome.message,/quota/i,'Le rejet doit être attribuable au quota');
 const after=await page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return await db.snapshot();}finally{db.close();}});
 assert.deepEqual(after,baseline);
 await page.reload();await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const retry=await page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{await db.setPractice('pt-BR-A1-1','practice','quota-probe','après quota');return await db.snapshot();}finally{db.close();}});
 assert.equal(retry.revision,baseline.revision+1);assert.equal(JSON.parse(retry.data['lingua-pilot-v1']).answers['["pt-BR-A1-1","practice","quota-probe"]'],'après quota');
 console.log(JSON.stringify({quota,initialUsage:usage.usage,outcome,revisionPreserved:after.revision===baseline.revision,retry:true}));
 await context.close();
}finally{await context?.close();await new Promise(r=>server.close(r));fs.rmSync(profile,{recursive:true,force:true});}
