import {namespace,valid} from './storage.js';
export const pilotKey=path=>namespace(path)+'lingua-pilot-v1';
export function pilotStorage(raw,path,onError=()=>{}){
 const key=pilotKey(path),empty=()=>({schema:1,answers:{},earned:[]});
 function read(){const saved=raw.getItem(key);if(saved===null)return empty();if(!valid('lingua-pilot-v1',saved))throw Error('Sauvegarde incompatible');return JSON.parse(saved)}
 function safe(){try{return read()}catch(e){onError(e);return empty()}}
 function change(fn){try{const state=read();if(!fn(state))return false;raw.setItem(key,JSON.stringify(state));return true}catch(e){onError(e);return false}}
 const id=(m,k,a)=>JSON.stringify([m,k,a]);
 return {get:(m,k,a)=>safe().answers[id(m,k,a)]??'',set(m,k,a,v){return change(s=>{s.answers[id(m,k,a)]=String(v);return true})},earned:()=>new Set(safe().earned),award(k){return change(s=>{if(s.earned.includes(k))return false;s.earned.push(k);return true})}};
}
