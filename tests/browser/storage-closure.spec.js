import {test,expect} from '@playwright/test';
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
