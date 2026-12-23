import assert from 'node:assert/strict';
import fs from 'node:fs';
import {entries} from '../content/enriched-manifest.js';
import {validateModule} from '../src/services/pedagogy.js';
const report=[];
const tokens={ 'pt-BR':['eu','tu','você','ele','ela','nós','a gente','vocês','eles','elas'],es:['yo','tú','vos','él','ella','usted','nosotros','vosotros','ellos','ellas','ustedes'],en:['i','you','he','she','it','we','they']};
const has=(s,t)=>s.toLowerCase().split(/[^\p{L}]+/u).includes(t)|| (t.includes(' ')&&s.toLowerCase().includes(t));
for(const e of entries){
 const [,lang,level,n]=e.id.match(/^(.*)-(A1|A2|B1|B2|C1)-(\d+)$/);
 const m=validateModule(JSON.parse(fs.readFileSync(`content/${lang}/${level}/module-${n.padStart(2,'0')}.json`)));
 assert.equal(m.id,e.id); assert.equal(m.language,lang); assert.equal(m.level,level);
 const warnings=[];
 if(level==='A1')for(const [key,min] of [['lessons',7],['vocabulary',48],['exam',42]])if(m[key].length<min)warnings.push({id:'COM-06',detail:`${key}: ${m[key].length}/${min}`});
 for(const g of m.grammar){if(tokens[lang]&&g.forms.length>=6){const missing=tokens[lang].filter(t=>!g.forms.some(f=>has(f.target,t)||(lang==='es'&&g.title.startsWith('Gustar —')&&((t==='yo'&&has(f.target,'mí'))||(t==='tú'&&has(f.target,'ti'))))));if(missing.length)warnings.push({id:'COM-07',detail:g.title+' : formes à vérifier : '+missing.join(', ')});}}
 for(const l of m.lessons)if(!l.audioExamples?.length)warnings.push({id:'COM-08',detail:'Exemples audio absents : '+l.title});
 const manual=['COM-02/06 correspondance notions et questions','COM-07 sens, contexte, traductions et registre','COM-08 qualité phonétique','COM-09 diversité professionnelle','COM-01/04 variantes indépendantes','COM-05/12/15 consignes et diversité'];
 report.push({id:e.id,prerequisite:e.prerequisite,warnings,manualReview:manual,status:'pending-manual-review'});
}
assert.equal(report.length,entries.length);
assert.equal(has('Você tem','tu'),false);assert.equal(has('Él / Ella / Usted es','usted'),true);assert.equal(has('A gente tem','a gente'),true);
fs.writeFileSync('docs/reports/v0.80/STANDARD-REPORT.json',JSON.stringify(report,null,2)+'\n');
console.log(`Core 3: ${report.length} modules, ${report.reduce((s,m)=>s+m.warnings.length,0)} avertissements de standard, revue manuelle requise`);
