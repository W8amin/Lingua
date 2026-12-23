import {pilotStorage} from './src/services/pilot-storage.js';
import {fill} from './tests/official-fixture.js';
const map=new Map(), s=pilotStorage({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},'/Lingua/');
const m='en-A1-1'; const fake={status:'graded',total:100,passed:true,scores:{}};
console.log('fake history via recordAttempt',s.recordAttempt(m,fake),s.history(m).length);
console.log('fake history via set',s.set(m,'history','attempts',JSON.stringify([{at:'invalid',total:100,passed:true,scores:{}}])),s.history(m));
const r=fill(s,m); console.log('answers before begin accepted',r.passed);console.log('finish before begin',s.finishExam(m,r,{generation:'0'}));console.log('begin',s.beginExam(m));console.log('finish prefilled',s.finishExam(m,r,{generation:'0'}));console.log('reward',s.earned().has('official:en-A1-1:v1'));
