import {test,expect} from '@playwright/test';
// Recette du shell hors ligne et de la persistance dans le namespace de préproduction.
test('préproduction : shell PWA hors ligne et reprise de la progression',async({page,context})=>{
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 await page.goto('/Lingua-preprod/pilot.html');
 await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const field=async()=>{await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();return page.locator('main input[data-practice-id]').first();};
 const input=await field();const id=await input.getAttribute('data-practice-id');expect(id).toBeTruthy();
 await input.fill('recette avant hors ligne');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 try{
  await context.setOffline(true);await page.reload();await expect(page.locator('#save-status')).toContainText('IndexedDB active');
  const offline=await field();await expect(offline).toHaveAttribute('data-practice-id',id);await expect(offline).toHaveValue('recette avant hors ligne');
  await offline.fill('recette hors ligne');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 }finally{await context.setOffline(false);}
 await page.reload();await expect(await field()).toHaveValue('recette hors ligne');
});
