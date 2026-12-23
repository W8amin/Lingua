export const answered=value=>typeof value==='string'&&/[\p{L}\p{N}]/u.test(value);
/* Compte les réponses renseignées. */ export function completion(items,responses){return items.filter(a=>answered(responses[a.id])).length;}
/* Sépare le texte source de la question. */ export function readingPrompt(a){if(a.section!=='reading')return {question:a.prompt};const i=a.prompt.indexOf('\n');if(i<0)return {question:a.prompt};return {source:a.prompt.slice(0,i),question:a.prompt.slice(i+1)};}
/* Regroupe les questions partageant un texte source. */ export function readingGroups(items){const groups=[];for(const a of items){const p=readingPrompt(a),last=groups.at(-1);if(p.source&&last?.source===p.source)last.items.push({...p,activity:a});else groups.push({source:p.source,items:[{...p,activity:a}]});}return groups;}


// Rend les contrôles réellement indisponibles pendant le commit, puis restitue leur état initial une seule fois.
export function lockExamControls(panel){
 const controls=Array.from(panel.querySelectorAll('button,input,textarea,select'),el=>[el,el.disabled]);
 const wasInert=panel.inert,oldBusy=panel.getAttribute('aria-busy');let restored=false;
 panel.inert=true;panel.setAttribute('aria-busy','true');for(const [el] of controls)el.disabled=true;
 return ()=>{if(restored)return;restored=true;for(const [el,disabled] of controls)el.disabled=disabled;panel.inert=wasInert;if(oldBusy===null)panel.removeAttribute('aria-busy');else panel.setAttribute('aria-busy',oldBusy);};
}
