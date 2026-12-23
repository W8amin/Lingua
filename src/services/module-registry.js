import {entries} from '../../content/enriched-manifest.js';
export const levels=['A1','A2','B1','B2','C1'];
export function parseId(id){const m=/^(pt-BR|es|en|ja)-(A1|A2|B1|B2|C1)-([1-9][0-9]{0,2})$/.exec(id);return m?{language:m[1],level:m[2],number:Number(m[3])}:null;}
export function createRegistry(items){const map=new Map();for(const item of items){const p=parseId(item.id);if(!p||map.has(item.id)||!item.title)throw Error('Manifeste invalide');const previous=[...map.values()].filter(x=>x.language===p.language).at(-1);if(item.prerequisite!==(previous?.id??null)||(!previous&&(p.level!=='A1'||p.number!==1))||(previous&&!(p.level===previous.level&&p.number===previous.number+1||levels.indexOf(p.level)===levels.indexOf(previous.level)+1&&p.number===1)))throw Error('Prérequis invalide');map.set(item.id,Object.freeze({...item,...p}));}return Object.freeze({get:id=>map.get(id),list:language=>[...map.values()].filter(x=>x.language===language),next:id=>[...map.values()].find(x=>x.prerequisite===id)});}
export const registry=createRegistry(entries);
export const moduleUrl=e=>'./pilot.html?lang='+e.language+'&level='+e.level+'&module='+e.number;
