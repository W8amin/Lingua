import {gradeExam} from './pilot-exam.js';
const languages=['pt-BR','es','en','ja'];
export const completionKey=lang=>`official:${lang}-A1-1:v1`;
export function completed(store,lang){return languages.includes(lang)&&store.earned().has(completionKey(lang));}
export function certify(store,module,responses){if(!languages.includes(module.language)||module.id!==module.language+'-A1-1')return false;if(gradeExam(module.exam,responses,module).passed!==true)return false;if(completed(store,module.language))return true;return store.award(completionKey(module.language));}
