import fs from 'node:fs';
import {entries} from '../content/enriched-manifest.js';
import {parseId} from '../src/services/module-registry.js';
// Génère le référentiel synchrone depuis les contenus pédagogiques de référence.
const catalog=Object.fromEntries(entries.map(e=>{const p=parseId(e.id);const {id,language,level,objectives,exam}=JSON.parse(fs.readFileSync(new URL(`../content/${p.language}/${p.level}/module-${String(p.number).padStart(2,'0')}.json`,import.meta.url)));return [id,{id,language,level,objectives,exam}]}));
const output='// Fichier généré : ne pas modifier manuellement.\nexport const officialModules = '+JSON.stringify(catalog,null,2)+';\n';
const path=new URL('../content/official-exams.js',import.meta.url);
if(process.argv.includes('--check')){if(fs.readFileSync(path,'utf8')!==output)throw Error('Référentiel officiel obsolète');}else fs.writeFileSync(path,output);
