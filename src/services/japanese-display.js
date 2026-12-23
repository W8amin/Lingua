// Only annotate unambiguous single kanji runs; preserve full reading otherwise.
/* Associe les aides de lecture aux caractères japonais. */ export function readingParts(text,reading){
 if(!reading||text===reading)return {parts:[{text}],fallback:''};
 const runs=[...text.matchAll(/\p{Script=Han}+/gu)];
 if(runs.length===1){const r=runs[0],before=text.slice(0,r.index),after=text.slice(r.index+r[0].length);if(reading.startsWith(before)&&reading.endsWith(after)&&reading.length>before.length+after.length){return {parts:[{text:before},{text:r[0],reading:reading.slice(before.length,reading.length-after.length)},{text:after}].filter(p=>p.text),fallback:''}}}
 return {parts:[{text}],fallback:reading};
}
/* Répartit les caractères en rangées de cinq. */ export function kanaRows(items){return Array.from({length:Math.ceil(items.length/5)},(_,i)=>items.slice(i*5,i*5+5));}
