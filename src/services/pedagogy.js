// V0.67 — independent, versioned teaching format; no legacy progress writes.
export const languages=['pt-BR','es','en','ja'];
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
export function validateModule(m){
 if(m?.schemaVersion!==2||!languages.includes(m.language)||!['A1','A2','B1','B2','C1'].includes(m.level)||!nonempty(m.id)||!nonempty(m.title))throw Error('Module invalide');
 const check=(xs,p)=>Array.isArray(xs)&&xs.every(p);
 if(!check(m.objectives,nonempty)||!m.objectives.length||!check(m.lessons,x=>nonempty(x.title)&&nonempty(x.text))||!m.lessons.length||!check(m.vocabulary,x=>[x.id,x.target,x.fr].every(nonempty))||!check(m.grammar,x=>nonempty(x.title)&&check(x.forms,f=>nonempty(f.target)&&nonempty(f.fr)))||!check(m.scripts,x=>[x.symbol,x.reading,x.type].every(nonempty))||!check(m.activities,x=>nonempty(x.id)&&nonempty(x.prompt)&&nonempty(x.section)&&(['text','listen'].includes(x.kind)?check(x.answers,nonempty)&&x.answers.length>0&&nonempty(x.explanation)&&(x.kind!=='listen'||nonempty(x.audio)):x.kind==='open'&&nonempty(x.reference))))throw Error('Contenu invalide');
 for(const xs of [m.vocabulary,m.activities])if(new Set(xs.map(x=>x.id)).size!==xs.length)throw Error('Identifiant dupliqué');return m;
}
export function normalize(s){return String(s??'').normalize('NFC').trim().toLocaleLowerCase().replace(/[.!?。！？]+$/u,'').replace(/\s+/gu,' ').trim()}
export function assess(activity,response){if(activity.kind==='open')return {status:'manual',reference:activity.reference};if(!normalize(response))return {status:'empty'};return {status:activity.answers.some(a=>normalize(a)===normalize(response))?'correct':'incorrect',explanation:activity.explanation};}
export function vocabularyActivities(m,mode){if(!['fr-target','target-fr','mixed'].includes(mode))throw Error('Mode inconnu');return m.vocabulary.flatMap(v=>(mode==='mixed'?['fr-target','target-fr']:[mode]).map(dir=>({id:v.id+'-'+dir,kind:'text',section:'vocabulary',prompt:dir==='fr-target'?v.fr:v.target,answers:[dir==='fr-target'?v.target:v.fr],explanation:v.target+' — '+v.fr})));}
export async function loadPilot(language,fetcher=fetch){if(!languages.includes(language))throw Error('Langue inconnue');const r=await fetcher(new URL('../../content/pilot/'+language+'.json',import.meta.url));if(!r.ok)throw Error('Contenu inaccessible');const m=validateModule(await r.json());if(m.language!==language)throw Error('Langue incohérente');return m;}
