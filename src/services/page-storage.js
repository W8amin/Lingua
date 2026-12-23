import {createRuntimeStorage} from './runtime-storage.js';
let instance;const handlers=new Set();
// Partage la même instance entre le garde d'entrée et la carte, sans ouvrir deux files concurrentes.
export function getPageStorage(onError){
  if(onError)handlers.add(onError);
  return instance??=createRuntimeStorage(window.localStorage,window.indexedDB,location.pathname,navigator.locks,{channelFactory:typeof BroadcastChannel==='function'?name=>new BroadcastChannel(name):undefined,onError:e=>{for(const handler of handlers)handler(e);}});
}
