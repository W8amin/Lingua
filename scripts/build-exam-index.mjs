import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {entries} from '../content/enriched-manifest.js';
import {createRegistry,parseId} from '../src/services/module-registry.js';

// Index de métadonnées uniquement : aucune note, réponse ou règle de correction.
// L'empreinte signale un changement de référence, mais ne valide jamais une preuve.
const digest=reference=>createHash('sha256').update(JSON.stringify(reference)).digest('hex');
const reward=id=>`official:${id}:v1`;
const blockReward=(language,level,number)=>`official:block:${language}:${level}:${number}:v1`;

export function buildExamIndex({modules=officialModules,cumulative=blocks,catalog=entries}={}){
 const registry=createRegistry(catalog),records=new Map(),rewardKeys=new Set();
 assert.deepEqual(Object.keys(modules).sort(),catalog.map(e=>e.id).sort(),'Corpus officiel et manifeste divergents');

 // Les identifiants sont propres à chaque examen, pas à l'ensemble des langues.
 function add(id,reference,kind,rewardKey,requiredRewards){
  assert(!records.has(id)&&!rewardKeys.has(rewardKey),'Examen ou récompense dupliqué : '+id);
  assert(Array.isArray(reference.exam)&&reference.exam.length>0,'Examen vide : '+id);
  const questionIds=reference.exam.map(q=>q?.id);
  assert(questionIds.every(q=>typeof q==='string'&&q.trim()===q&&q.length>0),'Question sans identifiant valide : '+id);
  assert.equal(new Set(questionIds).size,questionIds.length,'Question dupliquée : '+id);
  records.set(id,{kind,language:reference.language,level:reference.level,questionIds,rewardKey,requiredRewards,referenceSha256:digest(reference)});
  rewardKeys.add(rewardKey);
 }

 for(const entry of catalog){
  const id=entry.id,reference=modules[id],p=registry.get(id);
  assert(reference&&reference.id===id&&reference.language===p.language&&reference.level===p.level,'Identité de module divergente : '+id);
  const requiredRewards=[];
  if(p.prerequisite){
   requiredRewards.push(reward(p.prerequisite));
   const previous=parseId(p.prerequisite);
   if(previous.number%5===0)requiredRewards.push(blockReward(previous.language,previous.level,previous.number/5));
  }
  add(id,reference,'module',reward(id),requiredRewards);
 }
 // Reprend le contrat cumulatif actuel (A1, modules 1 à 5) sans inventer de futurs bilans.
 const languages=[...new Set(catalog.map(e=>registry.get(e.id).language))];
 const expectedLanguages=languages.filter(language=>[1,2,3,4,5].every(n=>registry.get(`${language}-A1-${n}`)));
 assert.deepEqual(Object.keys(cumulative).sort(),expectedLanguages.sort(),'Bilans cumulatifs et manifeste divergents');
 for(const language of languages){
  if(!Object.hasOwn(cumulative,language))continue;
  const reference=cumulative[language],id=`${language}-A1-block-1`;
  assert(reference&&reference.id===id&&reference.language===language&&reference.level==='A1','Identité de bilan divergente : '+language);
  add(id,reference,'block',blockReward(language,'A1',1),[1,2,3,4,5].map(n=>reward(`${language}-A1-${n}`)));
 }
 // Un prérequis introuvable bloque la génération plutôt que d'ouvrir un examen.
 for(const [id,record] of records)for(const required of record.requiredRewards)
  assert(rewardKeys.has(required),'Prérequis sans référence : '+id+' / '+required);
 return Object.assign(Object.create(null),Object.fromEntries(records));
}

// Une ligne par examen : diff lisible, format compact et ordre déterministe.
export function renderExamIndex(index){
 const rows=Object.entries(index).map(([id,record])=>'  '+JSON.stringify(id)+': '+JSON.stringify(record));
 return '// Fichier généré : ne pas modifier manuellement.\n// Métadonnées uniquement : aucune preuve de réussite.\nconst records = {\n'+rows.join(',\n')+'\n};\n'+
  '// Protège aussi les tableaux internes avant une utilisation ultérieure.\n'+
  'Object.setPrototypeOf(records,null);\nfor(const record of Object.values(records)){\n  Object.freeze(record.questionIds);\n  Object.freeze(record.requiredRewards);\n  Object.freeze(record);\n}\nexport const examIndex=Object.freeze(records);\n';
}
export const outputPath=new URL('./generated/exam-index.js',import.meta.url);
export const runtimeOutputPath=new URL('../src/services/exam-index.generated.js',import.meta.url);
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2);
 assert(args.length===0||(args.length===1&&args[0]==='--check'),'Utiliser build-exam-index.mjs [--check]');
 const index=buildExamIndex(),output=renderExamIndex(index);
 // Les outils de développement et le shell utilisent exactement les mêmes métadonnées.
 for(const path of [outputPath,runtimeOutputPath]){
  if(args[0]==='--check')assert.equal(readFileSync(path,'utf8'),output,'Index des examens obsolète : '+path.pathname+' ; node scripts/build-exam-index.mjs');
  else{
   mkdirSync(new URL('.',path),{recursive:true});
   writeFileSync(path,output);
  }
 }
 console.log('Index des examens : '+Object.keys(index).length+' examens, '+Object.values(index).reduce((n,r)=>n+r.questionIds.length,0)+' questions.');
}
