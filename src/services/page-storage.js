import {createProtectedRuntimeStorage,usesIndexedRuntime} from './runtime-storage-indexed.js';
let legacy;
export async function preparePageRuntime(){
 if(!usesIndexedRuntime(location.pathname))legacy??=await import('./page-runtime-legacy.js');
 return legacy;
}
export {usesIndexedRuntime};

// Certaines configurations privées interdisent même l'accès aux propriétés de stockage.
export function browserStorage(){
  if(!usesIndexedRuntime(location.pathname))return {raw:window.localStorage,idb:window.indexedDB};
  let raw,idb;
  try{raw=window.localStorage;}catch(e){raw=new Proxy({}, {get(){throw e;}});}
  try{idb=window.indexedDB;}catch{}
  return {raw,idb};
}
let instance;const handlers=new Set();
// Partage la même instance entre le garde d'entrée et la carte, sans ouvrir deux files concurrentes.
export function getPageStorage(onError){
  if(onError)handlers.add(onError);
  const {raw,idb}=browserStorage();
  const create=usesIndexedRuntime(location.pathname)?createProtectedRuntimeStorage:legacy?.createRuntimeStorage;
  if(!create)throw Error('Runtime historique non initialisé');
  return instance??=create(raw,idb,location.pathname,navigator.locks,{channelFactory:typeof BroadcastChannel==='function'?name=>new BroadcastChannel(name):undefined,onError:e=>{for(const handler of handlers)handler(e);}});
}
