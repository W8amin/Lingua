import {blocks} from '../../content/cumulative-exams.js';
import {registry,parseId} from './module-registry.js';
import {gradeExam} from './pilot-exam.js';
const languages=['pt-BR','es','en','ja'];
const validId=id=>typeof id==='string'&&/^(pt-BR|es|en|ja)-(A1|A2|B1|B2|C1)-[1-9][0-9]{0,2}$/.test(id);
export const completionKey=id=>`official:${languages.includes(id)?id+'-A1-1':id}:v1`;
export function completed(store,id){return (languages.includes(id)||validId(id))&&store.earned().has(completionKey(id));}
export function accessible(store,id,catalog=registry){const e=catalog.get(id);return !!e&&(!e.prerequisite||completed(store,e.prerequisite))&&(!e.prerequisite||!blockRequired(e.prerequisite)||blockCompleted(store,parseId(e.prerequisite).language,parseId(e.prerequisite).level,parseId(e.prerequisite).number/5));}
export function certify(store,module,responses,catalog=registry){const e=catalog.get(module.id);if(!e||e.language!==module.language||e.level!==module.level||!accessible(store,module.id,catalog))return false;if(gradeExam(module.exam,responses,module).passed!==true)return false;if(completed(store,module.id))return true;return store.award(completionKey(module.id));}

function blockRequired(id){const p=parseId(id);return p&&p.number%5===0;}
export function blockCompleted(store,language,level='A1',block=1){return store.earned().has(`official:block:${language}:${level}:${block}:v1`);}
export function blockAccessible(store,language){return !!blocks[language]&&[1,2,3,4,5].every(n=>completed(store,`${language}-A1-${n}`));}
export function certifyBlock(store,language,responses){const m=blocks[language];if(!m||!blockAccessible(store,language)||!gradeExam(m.exam,responses,m).passed)return false;return blockCompleted(store,language)||store.award(`official:block:${language}:A1:1:v1`);}
