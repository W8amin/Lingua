import {LESSON_EMPHASIS} from '../../content/lesson-emphasis.js';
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
// Valide les repères sans couper une séquence japonaise ni modifier le texte canonique.
export function validEmphasis(text,marks=[]){
  const runs=[...text.matchAll(/[\u3041-\u3096\u30a1-\u30fa\u30fc\u4e00-\u9fff]+/gu)];
  const cuts=pos=>runs.some(r=>pos>r.index&&pos<r.index+r[0].length);
  let end=0;const result=[];
  for(const m of [...marks].sort((a,b)=>a.start-b.start)){
    if(!['b','i','u'].includes(m.type)||!Number.isInteger(m.start)||!Number.isInteger(m.end)||m.start<end||m.end>text.length||m.end<=m.start||text.slice(m.start,m.end)!==m.phrase||cuts(m.start)||cuts(m.end))continue;
    result.push(m);end=m.end;
  }
  return result;
}
// Construit uniquement des nœuds DOM autorisés ; les aides japonaises restent intactes.
export function appendEmphasis(parent,text,marks,readings){
  let end=0;const tags={b:'strong',i:'em',u:'u'};
  for(const m of validEmphasis(text,marks)){
    appendRomanized(parent,text.slice(end,m.start),readings);
    const node=parent.ownerDocument.createElement(tags[m.type]);node.className='lesson-emphasis';
    appendRomanized(node,m.phrase,readings);parent.append(node);end=m.end;
  }
  appendRomanized(parent,text.slice(end),readings);
}
// Sépare les titres des explications et applique les repères propres à la leçon.
export function renderLessonText(parent,lesson,moduleId,index){
  const doc=parent.ownerDocument;
  const body=doc.createElement('div');body.className='lesson-body';parent.append(body);
  const marks=LESSON_EMPHASIS[moduleId+':'+index]||[];
  for(const [i,block] of lessonBlocks(lesson).entries()){
    const group=doc.createElement('div');group.className='lesson-block lesson-block--'+block.kind;body.append(group);
    const p=doc.createElement('p');
    if(block.label){const heading=doc.createElement('h3');appendRomanized(heading,block.label,lesson.inlineRomaji);group.append(heading);appendEmphasis(p,block.text.slice(block.label.length).replace(/^\s*:\s*/,''),marks.filter(m=>m.block===i),lesson.inlineRomaji);}
    else appendEmphasis(p,block.text,marks.filter(m=>m.block===i),lesson.inlineRomaji);
    group.append(p);
  }
}
