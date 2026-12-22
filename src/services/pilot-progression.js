import {registry,parseId} from './module-registry.js';
import {gradeExam} from './pilot-exam.js';
const languages=['pt-BR','es','en','ja'];
const validId=id=>typeof id==='string'&&/^(pt-BR|es|en|ja)-(A1|A2|B1|B2|C1)-[1-9][0-9]{0,2}$/.test(id);
export const completionKey=id=>`official:${languages.includes(id)?id+'-A1-1':id}:v1`;
export function completed(store,id){return (languages.includes(id)||validId(id))&&store.earned().has(completionKey(id));}
export function accessible(store,id,catalog=registry){const e=catalog.get(id);return !!e&&(!e.prerequisite||completed(store,e.prerequisite));}
export function certify(store,module,responses,catalog=registry){const e=catalog.get(module.id);if(!e||e.language!==module.language||e.level!==module.level||!accessible(store,module.id,catalog))return false;if(gradeExam(module.exam,responses,module).passed!==true)return false;if(completed(store,module.id))return true;return store.award(completionKey(module.id));}
