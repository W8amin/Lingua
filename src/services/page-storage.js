import {createRuntimeStorage,usesIndexedRuntime} from './runtime-storage.js';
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
  return instance??=createRuntimeStorage(raw,idb,location.pathname,navigator.locks,{channelFactory:typeof BroadcastChannel==='function'?name=>new BroadcastChannel(name):undefined,onError:e=>{for(const handler of handlers)handler(e);}});
}
