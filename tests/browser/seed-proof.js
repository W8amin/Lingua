import assert from 'node:assert/strict';
import {pilotStorage} from '../../src/services/pilot-storage.js';
import {fill} from '../official-fixture.js';
// Les prérequis sont générés avec les moteurs officiels, pas avec un tableau de récompenses artificielles.
export async function seedProofs(page,language,count,path='/Lingua/'){
 const raw=new Map(),storage=pilotStorage({getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)},path);
 for(let n=1;n<=count;n++){const m=`${language}-A1-${n}`;assert(storage.beginExam(m));const grade=fill(storage,m);assert.equal(grade.total,100);assert(storage.finishExam(m,grade,{generation:'0'}));}
 const [key,data]=[...raw][0];await page.addInitScript(({key,data})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,data);},{key,data});
}
