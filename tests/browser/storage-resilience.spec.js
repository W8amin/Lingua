import {test,expect} from '@playwright/test';
import {withOffline} from './offline-network.js';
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
test('develop résilience : shell versionné disponible hors ligne',async({page,context,browserName})=>{
 await ready(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await withOffline({context,browserName,prefix:'/Lingua-dev/'},async()=>{await page.goto(path+'pilot.html?lang=ja');await expect(page.locator('#save-status')).toContainText('IndexedDB active');await expect(page.locator('#language')).toHaveValue('ja');});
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
// Le crash forcé peut être refusé ou non signalé par certains runners Chromium.
// La persistance reste obligatoire : fermeture sans beforeunload si le crash n'est pas observable.
test('develop résilience : reprise après interruption Chromium après commit',async({page,context,browserName},testInfo)=>{
 test.skip(browserName!=='chromium','Injection CDP, spécifique à Chromium');
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 await ready(page);
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();
 await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 const input=page.locator('main input[data-practice-id]').first(),qid=await input.getAttribute('data-practice-id');
 expect(qid).toBeTruthy();
 await input.fill('avant crash');
 await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');

 // Distingue la notification effective d'un crash d'un simple échec de la commande CDP.
 const cdp=await context.newCDPSession(page);
 let commandError;
 const observed=page.waitForEvent('crash',{timeout:5000}).then(()=>true,()=>false);
 cdp.send('Page.crash').catch(e=>{commandError=String(e.message||e);});
 const crashed=await observed;
 const mode=crashed?'crash Chromium confirmé':'fermeture forcée sans beforeunload (crash non observé)';
 const detail=mode+(commandError&&!crashed?' — '+commandError:'');
 testInfo.annotations.push({type:'interruption',description:detail});
 console.log('[résilience] '+detail);
 // Même sans signal CDP, ferme réellement l'ancien onglet et vérifie une nouvelle instance.
 await page.close({runBeforeUnload:false});
 const p=await context.newPage();await ready(p);
 await p.getByRole('button',{name:'Apprendre',exact:true}).click();
 await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 const resumed=p.locator('main input[data-practice-id]').first();
 await expect(resumed).toHaveAttribute('data-practice-id',qid);
 await expect(resumed).toHaveValue('avant crash');
 // La recette stricte reste disponible et ne valide jamais une fermeture comme un crash.
 if(process.env.LINGUA_REQUIRE_RENDERER_CRASH==='1')
   expect(crashed,'Le runner doit confirmer un crash Chromium pour la recette stricte').toBe(true);
});
