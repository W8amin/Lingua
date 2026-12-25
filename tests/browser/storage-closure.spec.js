import {test,expect} from './isolated-test.js';
// Vérifie les deux versions sur la même origine locale, avec des données de test jetables.
test('develop clôture : isolation effective entre production historique et IndexedDB',async({page,context})=>{
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 const saved=async p=>{await p.getByRole('button',{name:'Apprendre',exact:true}).click();await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();return p.locator('main input[data-practice-id]').first();};
 await page.goto('/Lingua/pilot.html');
 const prod=await saved(page);const id=await prod.getAttribute('data-practice-id');await prod.fill('historique production');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 const dev=await context.newPage();await dev.goto('/Lingua-dev/pilot.html');await expect(dev.locator('#save-status')).toContainText('IndexedDB active');
 const field=await saved(dev);await expect(field).toHaveAttribute('data-practice-id',id);await expect(field).toHaveValue('');await field.fill('progression develop');await expect(dev.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.reload();await expect(await saved(page)).toHaveValue('historique production');
 await dev.reload();await expect(await saved(dev)).toHaveValue('progression develop');
 const storage=await dev.evaluate(async id=>{
  const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});
  try{const key=JSON.stringify(['pt-BR-A1-1','practice',id]);return {production:JSON.parse(localStorage.getItem('lingua-pilot-v1')).answers[key],develop:JSON.parse((await db.snapshot()).data['lingua-pilot-v1']).answers[key],legacyDevelop:localStorage.getItem('lingua-dev:lingua-pilot-v1')};}finally{db.close();}
 },id);
 expect(storage).toEqual({production:'historique production',develop:'progression develop',legacyDevelop:null});
});
// La préproduction ne doit lire ni la progression historique de main ni celle de develop.
test('develop préproduction : migration et isolation des trois environnements',async({page,context})=>{
 await page.goto('/Lingua/pilot.html');
 await page.evaluate(()=>{localStorage.setItem('lingua23completed','4');localStorage.setItem('lingua-dev:lingua23completed','7');localStorage.setItem('lingua-preprod:lingua23completed','2');});
 const pre=await context.newPage();await pre.goto('/Lingua-preprod/pilot.html');await expect(pre.locator('#save-status')).toContainText('IndexedDB active');
 const result=await pre.evaluate(async()=>{const {getPageStorage}=await import('./src/services/page-storage.js');const s=getPageStorage();await s.initialize();const initial=s.getItem('lingua23completed');await s.setItemAsync('lingua23completed','3');return {initial,current:s.getItem('lingua23completed'),prod:localStorage.getItem('lingua23completed'),dev:localStorage.getItem('lingua-dev:lingua23completed'),legacy:localStorage.getItem('lingua-preprod:lingua23completed'),witness:localStorage.getItem('lingua-preprod:indexed-runtime-established')};});
 expect(result).toEqual({initial:'2',current:'3',prod:'4',dev:'7',legacy:'2',witness:'1'});
 await pre.reload();await expect(pre.locator('#save-status')).toContainText('IndexedDB active');expect(await pre.evaluate(async()=>{const {getPageStorage}=await import('./src/services/page-storage.js');const s=getPageStorage();await s.initialize();return s.getItem('lingua23completed');})).toBe('3');
});
