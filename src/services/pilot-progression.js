import {legacyExamReference} from './exam-reference-legacy.js';
import {blockExamId,metadataPrerequisitesMet} from './exam-metadata.js';
import {registry,parseId} from './module-registry.js';
import {gradeExam} from './pilot-exam.js';
const languages=['pt-BR','es','en','ja'];
const validId=id=>typeof id==='string'&&/^(pt-BR|es|en|ja)-(A1|A2|B1|B2|C1)-[1-9][0-9]{0,2}$/.test(id);
export const completionKey=id=>`official:${languages.includes(id)?id+'-A1-1':id}:v1`;
/* Vérifie si le module a été validé. */ export function completed(store,id){return (languages.includes(id)||validId(id))&&store.earned().has(completionKey(id));}
/* Vérifie les prérequis du module. */ export function accessible(store,id,catalog=registry){const e=catalog.get(id);return !!e&&(!e.prerequisite||completed(store,e.prerequisite))&&(!e.prerequisite||!blockRequired(e.prerequisite)||blockCompleted(store,parseId(e.prerequisite).language,parseId(e.prerequisite).level,parseId(e.prerequisite).number/5));}
/* Valide le module si les conditions de réussite sont remplies. */ export function certify(store,module,responses,catalog=registry){const e=catalog.get(module.id);if(!e||e.language!==module.language||e.level!==module.level||!accessible(store,module.id,catalog))return false;if(gradeExam(module.exam,responses,module).passed!==true)return false;if(completed(store,module.id))return true;return store.award(completionKey(module.id));}

/* Détermine si un bilan cumulatif est requis. */ function blockRequired(id){const p=parseId(id);return p&&p.number%5===0;}
/* Vérifie la validation du bilan cumulatif. */ export function blockCompleted(store,language,level='A1',block=1){return store.earned().has(`official:block:${language}:${level}:${block}:v1`);}
/* Vérifie si les cinq modules requis sont terminés. */ export function blockAccessible(store,language){const id=blockExamId(language);return !!id&&metadataPrerequisitesMet(id,store.earned());}
/* Valide le bilan cumulatif après réussite. */ export function certifyBlock(store,language,responses){const m=legacyExamReference(blockExamId(language));if(!m||!blockAccessible(store,language)||!gradeExam(m.exam,responses,m).passed)return false;return blockCompleted(store,language)||store.award(`official:block:${language}:A1:1:v1`);}
