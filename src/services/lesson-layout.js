// Ajoute une aide contextuelle sans modifier le texte japonais ni injecter du HTML.
export function appendRomanized(parent,text,readings={}){
  const doc=parent.ownerDocument;let end=0;
  for(const match of text.matchAll(/[\u3041-\u3096\u30a1-\u30fa\u30fc\u4e00-\u9fff]+/gu)){
    parent.append(doc.createTextNode(text.slice(end,match.index)));
    const value=match[0];const reading=readings[value];
    if(reading){const span=doc.createElement('span');span.lang='ja';span.textContent=value;parent.append(span);const hint=doc.createElement('span');hint.className='ja-reading ja-inline-romaji';if(value==='っ'||value==='ー')hint.classList.add('ja-phonetic-note');hint.textContent=' ('+((value==='っ'||value==='ー')?'Repère phonétique : ':'')+reading+')';parent.append(hint);}
    else parent.append(doc.createTextNode(value));
    end=match.index+value.length;
  }
  parent.append(doc.createTextNode(text.slice(end)));
}
// Découpe le texte canonique en blocs sans injection HTML.
export function lessonBlocks(lesson){
  const text=lesson.text;
  if(!Array.isArray(lesson.layoutBlocks)||!lesson.layoutBlocks.length)return text.split(/\n+/).filter(Boolean).map(text=>({kind:'paragraph',text}));
  return lesson.layoutBlocks.map(({start,end,kind,label})=>({kind,label,text:text.slice(start,end).trim()}));
}
// Sépare les titres des explications.
export function renderLessonText(parent,lesson){
  const doc=parent.ownerDocument;
  const body=doc.createElement('div');body.className='lesson-body';parent.append(body);
  for(const block of lessonBlocks(lesson)){
    const group=doc.createElement('div');group.className='lesson-block lesson-block--'+block.kind;body.append(group);
    const p=doc.createElement('p');
    if(block.label){const heading=doc.createElement('h3');appendRomanized(heading,block.label,lesson.inlineRomaji);group.append(heading);appendRomanized(p,block.text.slice(block.label.length).replace(/^\s*:\s*/,''),lesson.inlineRomaji);}
    else appendRomanized(p,block.text,lesson.inlineRomaji);
    group.append(p);
  }
}
