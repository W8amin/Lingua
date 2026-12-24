import {officialModules} from '../content/official-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import assert from 'node:assert/strict';
// Prépare une vraie tentative, sans injecter de score artificiel.
export function fill(store,id,correct=true){const m=officialModules[id],g=store.examGeneration(id);const responses=Object.fromEntries(m.exam.map(q=>[q.id,correct?q.answers[0]:'zzzzwrong']));for(const [q,v] of Object.entries(responses))assert(store.set(id,'exam',q,v,g));return gradeExam(m.exam,responses,m);}
