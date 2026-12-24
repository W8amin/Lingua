import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const previous=path.resolve(process.argv[2]||'missing-reference'),current=process.cwd();
assert.equal(JSON.parse(fs.readFileSync(path.join(previous,'package.json'))).version,'0.81.0-rc.2.19');
let root=previous;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
// Sert deux révisions réelles sur la même origine, sans changer le namespace IndexedDB.
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;assert(u.startsWith('/Lingua-dev/'));const f=path.resolve(root,decodeURIComponent(u.slice('/Lingua-dev/'.length))||'index.html');assert(f.startsWith(root+path.sep));res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch();const context=await browser.newContext({serviceWorkers:'block'});await context.addInitScript(()=>{Math.random=()=>0.999999;});
 const url=`http://127.0.0.1:${server.address().port}/Lingua-dev/pilot.html`;
 // Ferme les clients avant chaque changement de version, mais conserve le profil navigateur.
 async function open(){const p=await context.newPage();await p.goto(url);await p.locator('#save-status').filter({hasText:'IndexedDB active'}).waitFor();await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();return p;}
 const field=p=>p.locator('main input[data-practice-id]').first();
 async function write(p,v){await field(p).fill(v);await p.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Réponses sauvegardées.');}
 let p=await open();const id=await field(p).getAttribute('data-practice-id');assert(id);await write(p,'avant migration');await p.close();
 root=current;p=await open();assert.equal(await field(p).getAttribute('data-practice-id'),id);assert.equal(await field(p).inputValue(),'avant migration');await write(p,'après migration');await p.close();
 root=previous;p=await open();assert.equal(await field(p).getAttribute('data-practice-id'),id);assert.equal(await field(p).inputValue(),'après migration');await write(p,'après rollback');await p.close();
 root=current;p=await open();assert.equal(await field(p).inputValue(),'après rollback');await p.close();console.log('PASS : RC2.19 → RC2.20 → RC2.19 → RC2.20, données conservées.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
