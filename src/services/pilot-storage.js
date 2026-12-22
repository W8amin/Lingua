import {namespace} from './storage.js';
export const pilotKey=path=>namespace(path)+'lingua-pilot-v1';
export function pilotStorage(raw,path,onError=()=>{}){
 const key=pilotKey(path);let state={schema:1,answers:{},earned:[]};let blocked=false;
 try{const saved=raw.getItem(key);if(saved!==null){const x=JSON.parse(saved);if(x.schema!==1||!x.answers||Array.isArray(x.answers)||typeof x.answers!=='object'||!Object.values(x.answers).every(v=>typeof v==='string')||!Array.isArray(x.earned)||!x.earned.every(v=>typeof v==='string'))throw Error('Sauvegarde incompatible');state=x;}}catch(e){blocked=true;onError(e);}
 function save(){try{if(blocked)throw Error('Sauvegarde protégée');raw.setItem(key,JSON.stringify(state));return true}catch(e){onError(e);return false}}
 const id=(module,kind,a)=>JSON.stringify([module,kind,a]);
 return {get:(m,k,a)=>state.answers[id(m,k,a)]??'',set(m,k,a,v){state.answers[id(m,k,a)]=String(v);return save()},earned:()=>new Set(state.earned),award(k){if(state.earned.includes(k))return false;state.earned.push(k);save();return true}};
}
