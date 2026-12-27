import {createStorage,namespace,snapshot} from './storage.js';
import {reviewStorage} from './review.js';
import {pilotStorage} from './pilot-storage.js';
import {createProtectedRuntimeStorage,usesIndexedRuntime} from './runtime-storage-indexed.js';
export {usesIndexedRuntime};
// La production reste sur l'ancienne source jusqu'à validation de la recette develop.
function legacyRuntime(raw,idb,path,manager){
  const storage=createStorage(raw,idb,path,manager,true),prefix=namespace(path);
  // Compte aussi les mutations historiques asynchrones pour protéger une fermeture immédiate.
  const legacyWrite=storage.withPilotWrite.bind(storage);let writePending=0;
  async function trackedWrite(operation,options){writePending++;try{return await legacyWrite(operation,options);}finally{writePending--;}}
  return Object.assign(storage,{indexed:false,withPilotWrite:trackedWrite,async setItemAsync(k,v){storage.setItem(k,String(v));return true;},
    async savePractice(module,kind,id,value){return storage.withPilotWrite(tx=>pilotStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).set(module,kind,id,value),{practice:true});},
    async saveExamDraft(module,kind,id,value,generation){return storage.withPilotWrite(tx=>pilotStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).set(module,kind,id,value,generation));},
    async recordReview(module,activity,status){return storage.withPilotWrite(tx=>reviewStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).record(module,activity,status),{practice:true});},
    snapshotCached(){return snapshot(storage);},async snapshotFresh(){return snapshot(storage);},async refresh(){return false;},subscribe(){return ()=>{};},pending:()=>writePending,
    async emergencyCopies(){return {historical:snapshot(storage),indexed:null};},close(){}});
}

// Compatibilité des anciens appels synchrones et outils de recette.
export function createRuntimeStorage(raw,idb,path,manager,options){
 return usesIndexedRuntime(path)?createProtectedRuntimeStorage(raw,idb,path,manager,options):legacyRuntime(raw,idb,path,manager);
}
