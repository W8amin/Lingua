import {test,expect} from '@playwright/test';
const path='/Lingua-dev/',key='lingua-dev:indexed-runtime-established',dbName='lingua-active-dev';
async function ready(page){await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');}
async function rawPage(context){const page=await context.newPage();await page.goto(path+'content/pt-BR/A1/module-01.json');return page;}
// Une suppression de la base ne doit pas réactiver une progression historique obsolète.
test('develop résilience : base disparue et historique préservé',async({page,context})=>{
 await page.addInitScript(()=>localStorage.setItem('lingua-dev:lingua23completed','2'));await ready(page);
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('1');await page.close();
 const p=await rawPage(context);await p.evaluate(name=>new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=resolve;r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('suppression bloquée'));}),dbName);
 await p.goto(path+'pilot.html');await expect(p.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();await expect(p.locator('#save-status')).toContainText('IndexedDB disparue');
 expect(await p.evaluate(()=>localStorage.getItem('lingua-dev:lingua23completed'))).toBe('2');
});
test('develop résilience : marqueur manquant, diagnostic brut exportable',async({page,context})=>{
 await ready(page);await page.close();const p=await rawPage(context);
 await p.evaluate(name=>new Promise((resolve,reject)=>{const r=indexedDB.open(name);r.onsuccess=()=>{const db=r.result,tx=db.transaction('meta','readwrite');tx.objectStore('meta').delete('state');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);};r.onerror=()=>reject(r.error);}),dbName);
 await p.goto(path+'pilot.html');await expect(p.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();
 const download=p.waitForEvent('download');await p.getByRole('button',{name:'Exporter le diagnostic IndexedDB brut'}).click();const file=await download;expect(file.suggestedFilename()).toBe('lingua-indexed-diagnostic.json');
 const stream=await file.createReadStream();let body='';for await(const chunk of stream)body+=chunk.toString();const report=JSON.parse(body);expect(report.format).toBe('lingua-indexed-diagnostic-v1');expect(report.stores.meta).toEqual([]);expect(report.stores.backups.some(([k])=>k==='before-migration')).toBeTruthy();
});
test('develop résilience : LocalStorage inaccessible, écran de protection',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('LocalStorage interdit','SecurityError');}}));
 await page.goto(path+'pilot.html');await expect(page.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();await expect(page.locator('#save-status')).toContainText('LocalStorage interdit');
});
test('develop résilience : transaction annulée et reprise après fermeture',async({page,context})=>{
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 await ready(page);await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await page.locator('main input[data-practice-id]').first().fill('confirmé');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.evaluate(name=>new Promise((resolve,reject)=>{const r=indexedDB.open(name);r.onsuccess=()=>{const db=r.result,t=db.transaction('records','readwrite');t.objectStore('records').clear();t.abort();t.onabort=()=>{db.close();resolve();};t.oncomplete=()=>reject(Error('commit inattendu'));};r.onerror=()=>reject(r.error);}),dbName);
 await page.close();const p=await context.newPage();await ready(p);await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();await expect(p.locator('main input[data-practice-id]').first()).toHaveValue('confirmé');
});
test('develop résilience : shell versionné disponible hors ligne',async({page,context})=>{
 await ready(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);
 try{await page.goto(path+'pilot.html?lang=ja');await expect(page.locator('#save-status')).toContainText('IndexedDB active');await expect(page.locator('#language')).toHaveValue('ja');}
 finally{await context.setOffline(false);}
});
test('develop résilience : connexion invalidée par changement de version',async({page})=>{
 await ready(page);
 await page.evaluate(name=>new Promise((resolve,reject)=>{const r=indexedDB.open(name,2);r.onsuccess=()=>{r.result.close();resolve();};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('mise à niveau bloquée'));}),dbName);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(page.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();
 await expect(page.locator('#save-status')).toContainText('Connexion IndexedDB invalidée');
});
test('develop résilience : crash du rendu Chromium après commit',async({page,context,browserName})=>{
 test.skip(browserName!=='chromium','Injection CDP, spécifique à Chromium');
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 await ready(page);await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();await page.locator('main input[data-practice-id]').first().fill('avant crash');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 const cdp=await context.newCDPSession(page),crash=page.waitForEvent('crash');cdp.send('Page.crash').catch(()=>{});await crash;await page.close();
 const p=await context.newPage();await ready(p);await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();await expect(p.locator('main input[data-practice-id]').first()).toHaveValue('avant crash');
});
