import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {examIndex} from './generated/exam-index.js';
import {createHash} from 'node:crypto';
const dirs=[new URL('./generated/exam-chunks/',import.meta.url),new URL('../src/services/exam-chunks/',import.meta.url)];
const refs=Object.assign(Object.create(null),officialModules,Object.fromEntries(Object.values(blocks).map(b=>[b.id,b])));
assert.deepEqual(Object.keys(refs).sort(),Object.keys(examIndex).sort());
// Chaque fragment conserve le référentiel intégral et son ordre historique.
const files=new Map();
for(const [id,ref] of Object.entries(refs)){
 assert.match(id,/^[a-zA-Z0-9-]+$/);
 assert.equal(createHash('sha256').update(JSON.stringify(ref)).digest('hex'),examIndex[id].referenceSha256);
 files.set(`${id}.js`,`// Fichier généré : ne pas modifier manuellement.\nexport default ${JSON.stringify(ref)};\n`);
}
const check=process.argv.includes('--check');
// Les deux destinations doivent contenir les octets exacts du même référentiel.
for(const dir of dirs){
 if(!check)mkdirSync(dir,{recursive:true});
 for(const [name,source] of files){
  const path=new URL(name,dir);
  if(check)assert.equal(readFileSync(path,'utf8'),source,`Fragment obsolète : ${path.pathname}`);
  else writeFileSync(path,source);
 }
 assert.deepEqual(readdirSync(dir).sort(),[...files.keys()].sort(),'Fragments inattendus');
}
console.log(`${files.size} fragments officiels vérifiés.`);
