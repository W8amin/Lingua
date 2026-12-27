import {test,expect} from './isolated-test.js';
import {withOffline} from './offline-network.js';
// Vérifie le vrai moteur navigateur et le namespace historique de main, sans données personnelles.
test('candidate : migration native, persistance et shell hors ligne',async({page,context,browserName})=>{
 await context.addInitScript(()=>{if(!sessionStorage.getItem('candidate-seeded')){localStorage.setItem('lingua23completed','4');localStorage.setItem('lingua-dev:lingua23completed','7');sessionStorage.setItem('candidate-seeded','1');}});
 const banks=/\/content\/(official-exams|cumulative-exams)\.js(?:\?|$)/;
 const requests=[];context.on('request',r=>{if(banks.test(r.url()))requests.push(r.url());});
 await context.route(banks,route=>route.abort());
 await page.goto('/Lingua/pilot.html');
 await expect(page.locator('#save-status')).toContainText('IndexedDB active',{timeout:25000});
 expect(await page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 const cached=await page.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).map(r=>r.url)))).flat();});
 expect(cached.filter(u=>banks.test(u))).toEqual([]);

 const read=()=>page.evaluate(async()=>{const {createProtectedRuntimeStorage}=await import('./src/services/runtime-storage-indexed.js');const s=createProtectedRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await s.initialize();return {value:s.getItem('lingua23completed'),legacy:localStorage.getItem('lingua23completed'),dev:localStorage.getItem('lingua-dev:lingua23completed')};}finally{s.close();}});
 expect(await read()).toEqual({value:'4',legacy:'4',dev:'7'});
 await page.evaluate(async()=>{const {createProtectedRuntimeStorage}=await import('./src/services/runtime-storage-indexed.js');const s=createProtectedRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);try{await s.initialize();await s.setItemAsync('lingua23completed','5');}finally{s.close();}});
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 expect(await read()).toEqual({value:'5',legacy:'4',dev:'7'});
 // Retire uniquement le routage de test avant la coupure réseau native ; l’observateur reste actif.
 await context.unroute(banks);
 // Vérifie que le document est réellement disponible dans CacheStorage avant le rechargement.
 expect(await page.evaluate(async()=>!!(await caches.match(location.href)))).toBe(true);
 await withOffline({context,browserName,prefix:'/Lingua/'},async()=>{await page.reload();await expect(page.locator('#save-status')).toContainText('IndexedDB active');expect(await read()).toEqual({value:'5',legacy:'4',dev:'7'});
  // Le nouveau consommateur et le fragment doivent être disponibles sans réseau.
  await page.getByRole('button',{name:'Examen',exact:true}).click();
  await expect(page.getByRole('button',{name:'Commencer l’examen'})).toBeVisible();
 });
 // Rétablit le blocage des banques pour le contrôle de la carte en ligne.
 await context.route(banks,route=>route.abort());
 await page.goto('/Lingua/index.html');await expect(page.locator('#runtime-ready')).toHaveCount(1);
 expect(requests).toEqual([]);
});
