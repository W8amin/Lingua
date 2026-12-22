import {reviewStorage} from './services/review.js';
import {pilotStorage} from './services/pilot-storage.js';
import {japaneseLab} from './japanese-lab.js';
import {gradeExam,weights} from './services/pilot-exam.js';
import {loadPilot,assess,vocabularyActivities} from './services/pedagogy.js';
const root=document.querySelector('#pilot'),select=document.querySelector('#language');let generation=0;
const notice=document.querySelector("#save-status");
const store=pilotStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},location.pathname,()=>{notice.textContent="Sauvegarde indisponible : les nouvelles réponses peuvent être perdues."});
const reviews=reviewStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},location.pathname,()=>{notice.textContent="Sauvegarde des révisions indisponible."});
function bindAnswer(input,m,kind,id){input.value=store.get(m,kind,id);input.addEventListener("input",()=>store.set(m,kind,id,input.value));}
function el(parent,tag,text=''){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;}
function button(parent,text,fn){const b=el(parent,'button',text);b.onclick=fn;return b;}
function speak(text,lang,slow=false){if(!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(text);u.lang=({es:'es-ES',en:'en-GB',ja:'ja-JP'})[lang]||lang;u.rate=slow?.65:1;speechSynthesis.cancel();speechSynthesis.speak(u);}
function activity(parent,a,m,revision=false){const box=el(parent,'section');const label=el(box,'label',a.prompt);const input=el(label,a.kind==='open'?'textarea':'input');if(!revision)bindAnswer(input,m.id,'practice',a.section+':'+a.id);if(a.audio){button(box,'Écouter',()=>speak(a.audio,m.language));button(box,'Écouter lentement',()=>speak(a.audio,m.language,true));}const feedback=el(box,'p');button(box,a.kind==='open'?'Voir un exemple':'Vérifier',()=>{const r=assess(a,input.value);reviews.record(m.id,a,r.status);feedback.textContent=r.status==='manual'?'Exemple de réponse (non corrigée) : '+r.reference:r.status==='empty'?'Écris une réponse.':(r.status==='correct'?'Correct. ':r.status==='accent'?'Accent à corriger. ':'À revoir. ')+r.explanation;});}
async function render(){const token=++generation;root.replaceChildren();el(root,'p','Chargement…');try{const m=await loadPilot(select.value);if(token!==generation)return;root.replaceChildren();el(root,'h2',m.title);m.objectives.forEach(x=>el(root,'p','• '+x));const nav=el(root,'nav'),panel=el(root,'div');function tab(name,fn){button(nav,name,()=>{panel.replaceChildren();fn()})}const lessons=()=>m.lessons.forEach(l=>{const s=el(panel,'section');el(s,'h2',l.title);el(s,'p',l.text).style.whiteSpace='pre-line';for(const phrase of l.audioExamples||[]){button(s,'Écouter : '+phrase,()=>speak(phrase,m.language))}});tab('Leçons',lessons);tab('Vocabulaire',()=>{const modes=el(panel,'nav'),questions=el(panel,'div');function mode(v){questions.replaceChildren();vocabularyActivities(m,v).forEach(a=>activity(questions,a,m))}for(const [v,t] of [['fr-target','FR → cible'],['target-fr','Cible → FR'],['mixed','Mixte']])button(modes,t,()=>mode(v));mode('fr-target')});tab('Grammaire',()=>{m.grammar.forEach(g=>{el(panel,'h2',g.title);g.forms.forEach(f=>el(panel,'p',f.target+' — '+f.fr))});m.activities.filter(a=>a.section==='grammar').forEach(a=>activity(panel,a,m))});if(m.activities.some(a=>a.section==='conjugation'))tab('Conjugaison',()=>m.activities.filter(a=>a.section==='conjugation').forEach(a=>activity(panel,a,m)));if(m.activities.some(a=>a.section==='writing')&&!m.scripts.length)tab('Expression écrite',()=>m.activities.filter(a=>a.section==='writing').forEach(a=>activity(panel,a,m)));tab('Écoute',()=>m.activities.filter(a=>a.section==='listening').forEach(a=>activity(panel,a,m)));tab('Expression',()=>m.activities.filter(a=>a.section==='speaking').forEach(a=>activity(panel,a,m)));if(m.scripts.length)tab('Écritures',()=>{m.scripts.forEach(s=>{const b=el(panel,'section');el(b,'h2',s.symbol+' — '+s.reading);button(b,'Écouter',()=>speak(s.symbol,m.language))});m.activities.filter(a=>a.section==='writing').forEach(a=>activity(panel,a,m))});if(m.language==='ja')tab('Laboratoires japonais',()=>japaneseLab(panel,speak,store));tab('Révisions',()=>reviewUI(panel,m));tab('Examen pilote',()=>examUI(panel,m));lessons();}catch(e){if(token===generation){root.replaceChildren();el(root,'p','Impossible de charger le module.');button(root,'Réessayer',render)}}}select.onchange=render;render();

function examUI(panel,m){
 const responses={};
 el(panel,'p','Examen pilote : aucun déblocage officiel. Les productions libres restent non notées, en attente de correction.');
 const form=el(panel,'div'),result=el(panel,'div');
 const labels={vocabulary:'Vocabulaire',grammar:'Grammaire',reading:'Compréhension écrite',writing:'Expression écrite',listening:'Compréhension orale',speaking:'Expression orale'};
 for(const [section,weight] of Object.entries(weights)){
  el(form,'h2',labels[section]+' — '+weight+' pts');
  for(const a of m.exam.filter(a=>a.section===section)){
   const box=el(form,'section'),label=el(box,'label',a.prompt),input=el(label,a.kind==='open'?'textarea':'input');
   label.style.whiteSpace='pre-line';input.dataset.examId=a.id;bindAnswer(input,m.id,'exam',a.id);responses[a.id]=input.value;input.oninput=()=>{responses[a.id]=input.value;result.replaceChildren()};
   if(a.audio){button(box,'Écouter',()=>speak(a.audio,m.language));button(box,'Écouter lentement',()=>speak(a.audio,m.language,true));}
  }
 }
 button(form,'Terminer l’examen',()=>{
  const r=gradeExam(m.exam,responses);result.replaceChildren();
  if(r.status==='incomplete'){el(result,'p','Examen incomplet : '+r.missing.length+' réponse(s) manquante(s).');return;}
  el(result,'h2','Résultat partiel : '+r.evaluatedTotal.toFixed(1)+'/'+r.evaluatedMax);
  el(result,'p','Note finale sur 100 et réussite : non déterminées. Productions libres en attente de correction.');
  for(const [s,n] of Object.entries(r.scores))el(result,'p',labels[s]+' : '+(n===null?'Non notée':n.toFixed(1)+'/'+weights[s]));
  for(const d of r.details){const a=m.exam.find(x=>x.id===d.id),box=el(result,'section');el(box,'h2',a.prompt);el(box,'p','Ta réponse : '+responses[d.id]);if(d.answers){el(box,'p',(d.status==='correct'?'Correct':d.status==='accent'?'Accent à corriger':'À revoir')+' — '+d.answers.join(' / ')+' — '+d.explanation);}else{el(box,'p','En attente de correction');el(box,'p','Exemple : '+d.reference);}}
 });
}

function reviewUI(panel,m){
 const all=[...vocabularyActivities(m,'mixed'),...m.activities.filter(a=>a.kind!=='open')];
 const rows=reviews.items(m.id,all),due=rows.filter(r=>r.due<=Date.now()).sort((a,b)=>a.due-b.due);
 el(panel,'h2','Révisions à faire : '+due.length);el(panel,'p','Une erreur rend la notion immédiatement disponible. Une réussite espace les prochaines révisions.');
 const queue=el(panel,'div');for(const r of due)activity(queue,r.activity,m,true);
 if(!due.length)el(queue,'p','Aucune révision prévue maintenant.');
 el(panel,'h2','Carnet d’erreurs');for(const r of rows.filter(r=>r.errors>0)){const b=el(panel,'section');el(b,'p',r.activity.prompt);el(b,'p','Erreurs : '+r.errors+' · '+(r.due<=Date.now()?'À revoir': 'Prochaine révision : '+new Date(r.due).toLocaleDateString('fr-FR')));}
 button(panel,'Actualiser les révisions',()=>{panel.replaceChildren();reviewUI(panel,m)});
}
