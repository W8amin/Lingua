import {test,expect} from './isolated-test.js';
import {pilotStorage} from '../../src/services/pilot-storage.js';
import {fill} from '../official-fixture.js';
const path='/Lingua-dev/',dbName='lingua-active-dev';
async function ready(page){await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');}
async function backup(page){return page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return {app:'Lingua',schema:3,data:(await db.snapshot()).data};}finally{db.close();}});}
async function breakBase(page,context,{missing=true}={}){
 await page.close();const p=await context.newPage();await p.goto(path+'content/pt-BR/A1/module-01.json');
 await p.evaluate(({name,missing})=>new Promise((resolve,reject)=>{
  const r=missing?indexedDB.deleteDatabase(name):indexedDB.open(name);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Bloquée'));
  r.onsuccess=()=>{if(missing){resolve();return;}const db=r.result,tx=db.transaction('meta','readwrite');tx.objectStore('meta').delete('state');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);};
 }),{name:dbName,missing});
 await p.goto(path+'pilot.html');await expect(p.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();return p;
}
async function choose(page,object){
 await page.getByLabel('Sauvegarde externe JSON').setInputFiles({name:'lingua-export.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(object))});
 await page.getByRole('button',{name:'Vérifier la sauvegarde externe'}).click();
}
async function restore(page){
 const button=page.getByRole('button',{name:'Restaurer la sauvegarde externe'});await expect(button).toBeEnabled();
 page.once('dialog',d=>d.dismiss());await button.click();await expect(button).toBeEnabled();
 page.once('dialog',d=>d.accept());await button.click();
 await expect(page.getByText('Sauvegarde externe enregistrée. Recharge Língua pour reprendre.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Recharger',exact:true}).click();await expect(page.locator('#save-status')).toContainText('IndexedDB active');
}
test('develop récupération externe : fichier réel, confirmation, archives et reprise',async({page,context})=>{
 await context.addInitScript(()=>{Math.random=()=>0.999999;});await ready(page);
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 const input=page.locator('main input[data-practice-id]').first(),qid=await input.getAttribute('data-practice-id');
 await input.fill('export externe');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 const file=await backup(page);const p=await breakBase(page,context);
 await choose(p,{format:'lingua-indexed-diagnostic-v1'});await expect(p.getByText(/Sauvegarde externe invalide/)).toBeVisible();
 await choose(p,file);await expect(p.getByRole('button',{name:'Restaurer la sauvegarde externe'})).toBeEnabled();
 await p.evaluate(()=>localStorage.setItem('lingua-dev:lingua23completed','3'));
 p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Restaurer la sauvegarde externe'}).click();await expect(p.getByText(/Source historique modifiée : actualise le diagnostic/)).toBeVisible();
 await choose(p,file);await restore(p);
 await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await expect(p.locator('main input[data-practice-id]').first()).toHaveAttribute('data-practice-id',qid);await expect(p.locator('main input[data-practice-id]').first()).toHaveValue('export externe');
 expect(await p.evaluate(()=>localStorage.getItem('lingua-dev:lingua23completed'))).toBe('3');
 const archives=await p.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return {old:await db.readBackup('before-migration'),file:await db.readBackup('external-recovery')};}finally{db.close();}});
 expect(archives.old.data.lingua23completed).toBe('3');expect(archives.file.data).toEqual(file.data);
});
test('develop récupération externe : examen suspendu restauré et verrou conservé',async({page,context})=>{
 await ready(page);await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await page.locator('[data-exam-id]').first().fill('brouillon exporté');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.getByRole('button',{name:'Suspendre l’examen'}).click();await expect(page.getByRole('heading',{name:'Examen suspendu'})).toBeVisible();
 const file=await backup(page);const p=await breakBase(page,context);await choose(p,file);await expect(p.getByText(/examen à reprendre/)).toBeVisible();await restore(p);
 await expect(p.locator('#language')).toBeDisabled();await p.getByRole('button',{name:'Reprendre mon examen'}).click();await expect(p.locator('[data-exam-id]').first()).toHaveValue('brouillon exporté');
});
test('develop récupération externe : base non vide jamais remplacée',async({page,context})=>{
 await ready(page);await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await page.locator('main input[data-practice-id]').first().fill('à protéger');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 const p=await breakBase(page,context,{missing:false});
 await choose(p,{app:'Lingua',schema:3,data:{lingua23completed:'4'}});
 const button=p.getByRole('button',{name:'Restaurer la sauvegarde externe'});await expect(button).toBeEnabled();p.once('dialog',d=>d.accept());await button.click();
 await expect(p.getByText(/IndexedDB non vide/)).toBeVisible();
 const diagnostic=await p.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return await db.rawDiagnostic();}finally{db.close();}});
 expect(JSON.stringify(diagnostic.stores.records)).toContain('à protéger');expect(diagnostic.stores.meta).toEqual([]);expect(diagnostic.stores.backups.some(([k])=>k==='external-recovery')).toBe(false);
});

// Une preuve réelle doit passer le digest avant que la restauration soit proposée.
test('develop récupération externe : fragment indisponible puis preuve restaurée',async({page,context})=>{
 const module='pt-BR-A1-1',raw=new Map(),fixture=pilotStorage({getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)},path);
 expect(fixture.beginExam(module)).toBe(true);
 expect(fixture.finishExam(module,fill(fixture,module),{generation:'0'})).toBe(true);
 const file={app:'Lingua',schema:3,data:{'lingua-pilot-v1':[...raw.values()][0]}};
 await ready(page);const p=await breakBase(page,context);
 await p.evaluate(()=>{window.originalDigest=crypto.subtle.digest;crypto.subtle.digest=()=>Promise.reject(Error('indisponible'));});
 await choose(p,file);await expect(p.getByText(/Référentiel d’examen indisponible/)).toBeVisible();
 await expect(p.getByRole('button',{name:'Restaurer la sauvegarde externe'})).toBeDisabled();
 await p.evaluate(()=>{crypto.subtle.digest=window.originalDigest;delete window.originalDigest;});
 await choose(p,file);await restore(p);
 const state=JSON.parse((await backup(p)).data['lingua-pilot-v1']);
 expect(state.earned).toContain('official:'+module+':v1');expect(state.successProofs[module]).toBeTruthy();
});
