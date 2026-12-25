import {test as base,expect} from '@playwright/test';

// Le serveur reste propre à chaque worker ; les contextes Playwright restent neufs à chaque test.
import {startWorkerServer} from '../worker-server.mjs';
export const test=base.extend({
 serverMode:['develop',{scope:'worker',option:true}],
 workerServer:[async({serverMode},use)=>{
  const server=await startWorkerServer({mode:serverMode});
  try{await use(server);}
  finally{await server.stop();}
 },{scope:'worker',timeout:60000}],
 baseURL:async({workerServer},use)=>{await use(workerServer.origin);},
 // Même un test interrompu ne peut laisser la version historique ou une coupure au test suivant.
 resetServer:[async({workerServer},use)=>{
  await workerServer.reset();
  await use();
 },{auto:true}]
});
export {expect};
