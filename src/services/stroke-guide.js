import {strokeData} from './japanese-strokes.js';
// Récupère le modèle sans toucher à la notation ou aux récompenses.
export function strokesFor(item){return strokeData[item.symbol]?.paths||[];}
// Construit un guide numéroté, avec flèches et animation déclenchée explicitement.
export function strokeGuide(parent,item,{visible=true,onVisibility=()=>{}}={}){
 const paths=strokesFor(item);if(!paths.length){const p=parent.ownerDocument.createElement("p");p.textContent="Guide de tracé indisponible : données de référence non installées.";parent.append(p);return;}
 const doc=parent.ownerDocument,ns='http://www.w3.org/2000/svg';
 const html=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;parent.append(e);return e};
 const svgEl=(tag,attrs,container)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);container.append(e);return e};
 html('h3',`Ordre des traits — ${paths.length}`);html('p','Suis les numéros et les flèches. Source : KanjiVG — Ulrich Apel, CC BY-SA 3.0.');
 const svg=svgEl('svg',{viewBox:'-8 -8 125 125',class:'stroke-guide',role:'img','aria-label':`Ordre des ${paths.length} traits de ${item.symbol}`},parent);
 const defs=svgEl('defs',{},svg),marker=svgEl('marker',{id:'stroke-arrow',markerWidth:5,markerHeight:5,refX:4,refY:2.5,orient:'auto'},defs);svgEl('path',{d:'M0 0 L5 2.5 L0 5',fill:'currentColor'},marker);
 const lines=paths.map(d=>svgEl('path',{d,fill:'none',stroke:'currentColor','stroke-width':2.8,'stroke-linecap':'round','stroke-linejoin':'round','marker-end':'url(#stroke-arrow)'},svg));
 const numbers=paths.map((d,i)=>{const [x,y]=strokeData[item.symbol].labels[i];const t=svgEl('text',{x,y,'font-size':8,stroke:'#fff','stroke-width':2,'paint-order':'stroke fill',class:'stroke-number'},svg);t.textContent=i+1;return t});
 const status=html('p','Tous les traits');status.setAttribute('role','status');let step=paths.length;let animations=[];
 // Synchronise les commandes et annule les animations avant chaque changement.
 function show(n){animations.forEach(a=>a.cancel());animations=[];step=n;lines.forEach((p,i)=>{p.style.opacity=i<n?'1':'.12';p.setAttribute('marker-end',i<n?'url(#stroke-arrow)':'none')});numbers.forEach((t,i)=>{t.style.opacity=i<n?'1':'0'});status.textContent=n===paths.length?'Tous les traits':`Trait ${n} / ${paths.length}`;sync();}
 function sync(){svg.style.display=visible?'':'none';hide.textContent=visible?'Masquer le guide':'Afficher le guide';hide.setAttribute('aria-pressed',String(!visible));prev.disabled=!visible||step<=1;next.disabled=!visible||step>=paths.length;all.disabled=play.disabled=!visible;status.hidden=!visible;}
 const hide=html('button','Masquer le guide');hide.onclick=()=>{visible=!visible;show(step);onVisibility(visible)};
 const prev=html('button','Trait précédent');prev.onclick=()=>show(Math.max(1,step-1));
 const next=html('button','Trait suivant');next.onclick=()=>show(Math.min(paths.length,step+1));
 const all=html('button','Tous les traits');all.onclick=()=>show(paths.length);
 const play=html('button','Animer le tracé');play.onclick=()=>{show(paths.length);if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;lines.forEach((p,i)=>{if(!p.animate)return;const len=p.getTotalLength();animations.push(p.animate([{opacity:0,strokeDasharray:`${len} ${len}`,strokeDashoffset:len},{opacity:1,strokeDasharray:`${len} ${len}`,strokeDashoffset:0}],{duration:650,delay:i*700,fill:'both'}));animations.push(numbers[i].animate([{opacity:0},{opacity:1}],{duration:150,delay:i*700,fill:'both'}))})};
 sync();
}
