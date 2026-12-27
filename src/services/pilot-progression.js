import {legacyExamReference} from './exam-reference-legacy.js';
import {blockExamId} from './exam-metadata.js';
import {blockCompleted,blockAccessible} from './pilot-progression-core.js';
import {gradeExam} from './pilot-exam.js';
export * from './pilot-progression-core.js';
/* Valide le bilan cumulatif après réussite. */ export function certifyBlock(store,language,responses){const m=legacyExamReference(blockExamId(language));if(!m||!blockAccessible(store,language)||!gradeExam(m.exam,responses,m).passed)return false;return blockCompleted(store,language)||store.award(`official:block:${language}:A1:1:v1`);}
