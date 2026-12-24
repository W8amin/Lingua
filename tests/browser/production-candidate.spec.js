import {test,expect} from '@playwright/test';
// Vérifie le vrai moteur navigateur et le namespace historique de main, sans données personnelles.
test('candidate : migration native, persistance et shell hors ligne',async({page,context})=>{
 await context.addInitScript(()=>{if(!sessionStorage.getItem('candidate-seeded')){localStorage.setItem('lingua23completed','4');localStorage.setItem('lingua-dev:lingua23completed','7');sessionStorage.setItem('candidate-seeded','1');}});
 await page.goto('/Lingua/pilot.html');
 await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const read=()=>page.evaluate(async()=>{const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');const s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await s.initialize();return {value:s.getItem('lingua23completed'),legacy:localStorage.getItem('lingua23completed'),dev:localStorage.getItem('lingua-dev:lingua23completed')};}finally{s.close();}});
 expect(await read()).toEqual({value:'4',legacy:'4',dev:'7'});
 await page.evaluate(async()=>{const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');const s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await s.initialize();await s.setItemAsync('lingua23completed','5');}finally{s.close();}});
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 expect(await read()).toEqual({value:'5',legacy:'4',dev:'7'});
 try{await context.setOffline(true);await page.reload();await expect(page.locator('#save-status')).toContainText('IndexedDB active');expect(await read()).toEqual({value:'5',legacy:'4',dev:'7'});}finally{await context.setOffline(false);}
});
