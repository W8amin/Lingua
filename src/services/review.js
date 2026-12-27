import {namespace} from './storage-environment.js';
export const reviewKey=path=>namespace(path)+'lingua-review-v1';
const DAY=86400000, intervals=[1,3,7,14,30];
/* Gère les révisions espacées et leurs échéances. */ export function reviewStorage(raw,path,onError=()=>{},now=Date.now){
 const key=reviewKey(path);let blocked=false;
 /* Lit les données enregistrées. */ function read(){const s=raw.getItem(key);if(s===null)return {};const x=JSON.parse(s);if(x.schema!==1||!x.items||typeof x.items!=='object'||Array.isArray(x.items)||!Object.values(x.items).every(v=>v&&Number.isInteger(v.errors)&&v.errors>=0&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<=5&&Number.isFinite(v.due)))throw Error('Révisions incompatibles');return x.items}
 /* Protège la lecture contre les données invalides. */ function safe(){try{return read()}catch(e){blocked=true;onError(e);return {}}}
 const id=(m,a)=>JSON.stringify([m,a.section,a.id]);
 return {items(m,activities){const data=safe();return activities.flatMap(a=>{const r=data[id(m,a)];return r?[{activity:a,...r}]:[]})},record(m,a,status){if(!['correct','accent','incorrect'].includes(status)||a.kind==='open')return false;const data=safe(),k=id(m,a),t=now(),old=data[k];if(status==='correct'&&old&&old.due>t)return false;const stage=status==='correct'?Math.min(5,(old?.stage??0)+1):0;data[k]={stage,errors:(old?.errors??0)+(status==='correct'?0:1),due:status==='correct'?t+intervals[stage-1]*DAY:t};try{if(blocked)throw Error('Révisions protégées');raw.setItem(key,JSON.stringify({schema:1,items:data}));return true}catch(e){onError(e);return false}}};
}
