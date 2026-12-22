import {gradeExam} from './pilot-exam.js';
const languages=['pt-BR','es','en','ja'];
const validId=id=>typeof id==='string'&&/^(pt-BR|es|en|ja)-(A1|A2|B1|B2|C1)-[1-9][0-9]{0,2}$/.test(id);
export const completionKey=id=>`official:${languages.includes(id)?id+'-A1-1':id}:v1`;
export function completed(store,id){return (languages.includes(id)||validId(id))&&store.earned().has(completionKey(id));}
export function certify(store,module,responses){if(!validId(module.id)||!module.id.startsWith(module.language+'-'+module.level+'-'))return false;const n=Number(module.id.split('-').at(-1));if(n>1&&!completed(store,`${module.language}-${module.level}-${n-1}`))return false;if(n===1&&module.level!=='A1')return false;if(gradeExam(module.exam,responses,module).passed!==true)return false;if(completed(store,module.id))return true;return store.award(completionKey(module.id));}
