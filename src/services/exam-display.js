export const answered=value=>typeof value==='string'&&/[\p{L}\p{N}]/u.test(value);
export function completion(items,responses){return items.filter(a=>answered(responses[a.id])).length;}
export function readingPrompt(a){if(a.section!=='reading')return {question:a.prompt};const i=a.prompt.indexOf('\n');if(i<0)return {question:a.prompt};return {source:a.prompt.slice(0,i),question:a.prompt.slice(i+1)};}
export function readingGroups(items){const groups=[];for(const a of items){const p=readingPrompt(a),last=groups.at(-1);if(p.source&&last?.source===p.source)last.items.push({...p,activity:a});else groups.push({source:p.source,items:[{...p,activity:a}]});}return groups;}
