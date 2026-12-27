import {officialModules} from '../../content/official-exams.js';
import {blocks} from '../../content/cumulative-exams.js';

// Point unique d'accès aux banques historiques, conservé pour la validation synchrone et le repli.
const references=new Map([...Object.entries(officialModules),...Object.values(blocks).map(ref=>[ref.id,ref])]);
export function legacyExamReference(id){return references.get(id)??null;}
