import {test,expect} from './isolated-test.js';

// Deux scénarios indépendants : le stockage reste commun aux onglets du même contexte,
// jamais au contexte du test suivant. Aucun nettoyage manuel du stockage n'est nécessaire.
for(const value of ['premier','second']){
 test('B.3 isolation du worker et du contexte : '+value,async({page,context,request,baseURL,workerServer},testInfo)=>{
  expect(baseURL).toBe(workerServer.origin);
  expect(await (await request.get('/__test/observer')).status()).toBe(200);
  await page.goto('/__test/observer');
  expect(new URL(page.url()).origin).toBe(baseURL);
  const initial=await page.evaluate(async()=>({
   storage:localStorage.getItem('lingua-test-worker'),
   databases:(await indexedDB.databases()).map(x=>x.name),
   caches:await caches.keys()
  }));
  expect(initial.storage).toBeNull();
  expect(initial.databases).not.toContain('lingua-test-worker');
  expect(initial.caches).not.toContain('lingua-test-worker');
  await page.evaluate(async value=>{
   localStorage.setItem('lingua-test-worker',value);
   await new Promise((resolve,reject)=>{
    const request=indexedDB.open('lingua-test-worker',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('values');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
     const db=request.result,tx=db.transaction('values','readwrite');
     tx.objectStore('values').put(value,'key');
     tx.oncomplete=()=>{db.close();resolve();};
     tx.onerror=()=>{db.close();reject(tx.error);};
    };
   });
   const cache=await caches.open('lingua-test-worker');
   await cache.put('/__test/observer',new Response(value));
  },value);
  const other=await context.newPage();
  await other.goto('/__test/observer');
  expect(await other.evaluate(async()=>{
   const stored=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('lingua-test-worker',1);
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
     const db=request.result,read=db.transaction('values').objectStore('values').get('key');
     read.onsuccess=()=>{db.close();resolve(read.result);};
     read.onerror=()=>{db.close();reject(read.error);};
    };
   });
   return {local:localStorage.getItem('lingua-test-worker'),stored,cached:await (await caches.match('/__test/observer')).text()};
  })).toEqual({local:value,stored:value,cached:value});
  // Le premier appel confirme que la coupure du scénario précédent a été réinitialisée.
  expect((await request.get('/Lingua/pilot.html')).status()).toBe(200);
  expect((await request.post('/__test/network',{params:{prefix:'/Lingua/',state:'down'}})).status()).toBe(204);
  await expect(request.get('/Lingua/pilot.html',{timeout:3000})).rejects.toThrow();
  // Laisse volontairement la coupure active : le prochain test doit repartir en ligne.
  await testInfo.attach('worker-origin',{body:JSON.stringify({origin:baseURL,workerIndex:testInfo.workerIndex}),contentType:'application/json'});
 });
}
