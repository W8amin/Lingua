import {expect} from '@playwright/test';
// WebKit peut refuser la navigation avec setOffline : couper le serveur sans contourner le Service Worker.
export async function withOffline({context,browserName,prefix},run){
 if(browserName!=='webkit'){
  try{await context.setOffline(true);await run();}finally{await context.setOffline(false);}return;
 }
 const control=state=>context.request.post('/__test/network',{params:{prefix,state}});
 try{
  expect((await control('down')).status()).toBe(204);
  // La requête API ne passe ni par le cache HTTP de la page ni par son Service Worker.
  await expect(context.request.get(prefix+'pilot.html',{maxRetries:0,timeout:5000})).rejects.toThrow();
  await run();
 }finally{expect((await control('up')).status()).toBe(204);}
}
