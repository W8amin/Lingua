import {certify,completed} from './services/pilot-progression.js';
import {routeCorrection} from './services/correction-router.js';
import {createStorage,namespace,valid} from './services/storage.js';
import {profiles,professionalActivities} from "./services/professional.js";
import {shuffled,locales,accents} from './services/pilot-ux.js';
import {reviewStorage} from './services/review.js';
import {pilotStorage} from './services/pilot-storage.js';
import {japaneseLab} from './japanese-lab.js';
import {gradeExam,weights} from './services/pilot-exam.js';
import {loadPilot,vocabularyActivities} from './services/pedagogy.js';
const root=document.querySelector('#pilot'),select=document.querySelector('#language');let generation=0;
const notice=document.querySelector("#save-status");
const shared=createStorage(window.localStorage,window.indexedDB,location.pathname);
const prefix=namespace(location.pathname);
const adapter={getItem:k=>shared.getItem(k.slice(prefix.length)),setItem:(k,v)=>shared.setItem(k.slice(prefix.length),v)};
shared.initialize().catch(()=>{notice.textContent='Sauvegarde IndexedDB indisponible.'});
const requested=new URLSearchParams(location.search).get('lang');if(['pt-BR','es','en','ja'].includes(requested))select.value=requested;
const store=pilotStorage(adapter,location.pathname,()=>{notice.textContent="Sauvegarde indisponible : les nouvelles réponses peuvent être perdues."});
const reviews=reviewStorage(adapter,location.pathname,()=>{notice.textContent="Sauvegarde des révisions indisponible."});
function bindAnswer(input,m,kind,id){input.value=store.get(m,kind,id);input.addEventListener("input",()=>store.set(m,kind,id,input.value));}
function el(parent,tag,text=''){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;}
function button(parent,text,fn){const b=el(parent,'button',text);b.onclick=fn;return b;}
let voiceChoice={},readingAid=true;const orders=new Map();let recognition=null;
function stopMic(){const old=recognition;recognition=null;old?.abort();}
const prefKey='lingua-pilot-ux-v1';
try{const old=localStorage.getItem(prefKey+':'+location.pathname);const current=shared.getItem(prefKey);const value=current??old;if(value&&valid(prefKey,value)){voiceChoice=JSON.parse(value);if(current===null)shared.setItem(prefKey,value)}}catch{}
function savePrefs(){try{shared.setItem(prefKey,JSON.stringify(voiceChoice))}catch{notice.textContent='Préférences non sauvegardées.'}}
function speak(text,lang,slow=false){if(!('speechSynthesis' in window)){notice.textContent='Audio indisponible.';return}const u=new SpeechSynthesisUtterance(text);u.lang=locales[lang]||lang;u.rate=slow?.65:1;const v=speechSynthesis.getVoices().find(v=>v.voiceURI===voiceChoice[lang]);if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u);}
function voiceUI(parent,lang){const label=el(parent,'label','Voix de lecture');const sel=el(label,'select');function refresh(){sel.replaceChildren();el(sel,'option','Voix par défaut').value='';for(const v of window.speechSynthesis?.getVoices()||[]){if(v.lang.toLowerCase().split('-')[0]!==lang.toLowerCase().split('-')[0])continue;el(sel,'option',v.name+' ('+v.lang+')').value=v.voiceURI}sel.value=voiceChoice[lang]||''}refresh();sel.onchange=()=>{try{const current=shared.getItem(prefKey);if(current&&valid(prefKey,current))voiceChoice=JSON.parse(current)}catch{}voiceChoice[lang]=sel.value;savePrefs()};button(parent,'Actualiser les voix',refresh);}
function mic(box,input,lang){const status=el(box,'p');input.addEventListener('input',()=>{if(recognition&&recognition.input===input)stopMic()});button(box,'Dicter ma réponse',()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){status.textContent='Reconnaissance indisponible : saisis ta réponse.';return}stopMic();const r=new R();recognition=r;r.input=input;r.lang=locales[lang];r.onresult=e=>{if(recognition!==r||!input.isConnected)return;recognition=null;input.value=e.results[0][0].transcript;input.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Transcription à vérifier.'};r.onerror=e=>status.textContent='Micro indisponible ('+e.error+'). Saisis ta réponse.';r.onend=()=>{if(recognition===r)recognition=null};try{r.start();status.textContent='Parle maintenant…'}catch{status.textContent='Impossible de démarrer le micro.'}});}
function activity(parent,a,m,revision=false,onChecked){const box=el(parent,'section');const label=el(box,'label',a.prompt);const input=el(label,a.kind==='open'?'textarea':'input');if(!revision)bindAnswer(input,m.id,'practice',a.section+':'+a.id);if(a.direction==='target-fr'&&m.language==='ja'&&readingAid&&a.reading)el(box,'p','Lecture : '+a.reading);if(a.targetAudio&&a.direction==='target-fr')button(box,'Écouter le mot',()=>speak(a.targetAudio,m.language));if(a.audio){button(box,'Écouter',()=>speak(a.audio,m.language));button(box,'Écouter lentement',()=>speak(a.audio,m.language,true));}if(a.section==='speaking')mic(box,input,m.language);if(accents[m.language]){const keys=el(box,'div');for(const c of accents[m.language])button(keys,c,()=>{const i=input.selectionStart??input.value.length;input.setRangeText(c,i,input.selectionEnd??i,'end');input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()})}const feedback=el(box,'p');button(box,a.kind==='open'?'Voir un exemple':'Vérifier',()=>{const r=routeCorrection(a,input.value,m);reviews.record(m.id,a,r.status);feedback.textContent=r.status==='manual'?'Exemple de réponse (non corrigée) : '+r.reference:r.status==='empty'?'Écris une réponse.':(r.status==='correct'?'Correct. ':r.status==='accent'?'Accent à corriger. ':'À revoir. ')+r.explanation;if(a.targetAudio&&a.direction==='fr-target'&&r.status==='correct'&&!box.querySelector('[data-word-audio]')){const b=button(box,'Écouter le mot',()=>speak(a.targetAudio,m.language));b.dataset.wordAudio='1'}onChecked?.(r);});}
function sequence(parent,items,m){let i=0;const controls=el(parent,'nav'),body=el(parent,'div');const prev=button(controls,'Précédent',()=>{i--;show()}),count=el(controls,'span'),next=button(controls,'Suivant',()=>{i++;show()});function show(){stopMic();body.replaceChildren();count.textContent=(i+1)+' / '+items.length;prev.disabled=i===0;next.disabled=i>=items.length-1;if(items[i])activity(body,items[i],m)}show()}
async function render(){stopMic();const token=++generation;root.replaceChildren();el(root,'p','Chargement…');try{const m=await loadPilot(select.value);if(token!==generation)return;root.replaceChildren();el(root,'h2',m.title);if(completed(store,m.id))el(root,'p','Module validé ✓');voiceUI(root,m.language);if(m.language==='ja'){const b=button(root,readingAid?'Masquer les aides à la lecture':'Afficher les aides à la lecture',()=>{readingAid=!readingAid;render()});}m.objectives.forEach(x=>el(root,'p','• '+x));const nav=el(root,'nav'),panel=el(root,'div');function tab(name,fn){button(nav,name,()=>{stopMic();panel.replaceChildren();fn()})}const lessons=()=>m.lessons.forEach(l=>{const s=el(panel,'section');el(s,'h2',l.title);el(s,'p',l.text).style.whiteSpace='pre-line';for(const [i,phrase] of (l.audioExamples||[]).entries()){if(m.language==='ja'&&readingAid&&l.audioReadings?.[i])el(s,'p','Lecture : '+l.audioReadings[i]);button(s,'Écouter : '+phrase,()=>speak(phrase,m.language))}});tab('Leçons',lessons);tab('Vocabulaire',()=>{const modes=el(panel,'nav'),questions=el(panel,'div');function mode(v){questions.replaceChildren();const key=m.id+':'+v;if(!orders.has(key))orders.set(key,shuffled(vocabularyActivities(m,v)));sequence(questions,orders.get(key),m)}for(const [v,t] of [['fr-target','FR → cible'],['target-fr','Cible → FR'],['mixed','Mixte']])button(modes,t,()=>mode(v));button(modes,'Liste des mots',()=>{questions.replaceChildren();for(const v of m.vocabulary){const b=el(questions,'section');el(b,'p',v.target+' — '+v.fr);if(readingAid&&v.reading)el(b,'p',v.reading);button(b,'Écouter le mot',()=>speak(v.target,m.language))}});mode('fr-target')});tab('Grammaire',()=>{m.grammar.forEach(g=>{el(panel,'h2',g.title);g.forms.forEach(f=>el(panel,'p',f.target+' — '+f.fr))});sequence(panel,m.activities.filter(a=>a.section==='grammar'),m)});if(m.activities.some(a=>a.section==='conjugation'))tab('Conjugaison',()=>sequence(panel,m.activities.filter(a=>a.section==='conjugation'),m));if(m.activities.some(a=>a.section==='writing')&&!m.scripts.length)tab('Expression écrite',()=>sequence(panel,m.activities.filter(a=>a.section==='writing'),m));tab('Écoute',()=>sequence(panel,m.activities.filter(a=>a.section==='listening'),m));tab('Expression',()=>sequence(panel,m.activities.filter(a=>a.section==='speaking'),m));if(m.scripts.length)tab('Écritures',()=>{m.scripts.forEach(s=>{const b=el(panel,'section');el(b,'h2',s.symbol+' — '+s.reading);button(b,'Écouter',()=>speak(s.symbol,m.language))});sequence(panel,m.activities.filter(a=>a.section==='writing'),m)});if(m.language==='ja')tab('Laboratoires japonais',()=>japaneseLab(panel,speak,store));tab('Révisions',()=>reviewUI(panel,m));tab('Parcours professionnel',()=>{const label=el(panel,'label','Domaine professionnel');const choice=el(label,'select');for(const [k,v] of Object.entries(profiles))el(choice,'option',v).value=k;choice.value=store.get(m.id,'profile','domain')||'none';const body=el(panel,'div');function show(){body.replaceChildren();const items=professionalActivities(m.language,choice.value);if(items.length)sequence(body,items,m);else el(body,'p','Choisis un domaine pour pratiquer.');}choice.onchange=()=>{store.set(m.id,'profile','domain',choice.value);show()};show()});tab('Examen pilote',()=>examUI(panel,m));lessons();}catch(e){if(token===generation){root.replaceChildren();el(root,'p','Impossible de charger le module.');button(root,'Réessayer',render)}}}select.onchange=render;render();

function examUI(panel,m){
 const responses=Object.fromEntries(m.exam.map(a=>[a.id,store.get(m.id,'exam',a.id)]));
 el(panel,'p','Examen du module 1. Productions guidées : le contenu de la transcription est évalué, pas la prononciation.');
 const controls=el(panel,'nav'),form=el(panel,'div'),result=el(panel,'div');
 const labels={vocabulary:'Vocabulaire',grammar:'Grammaire',reading:'Compréhension écrite',writing:'Expression écrite',listening:'Compréhension orale',speaking:'Expression orale'};
 const sections=Object.keys(weights);let step=0;
 const prev=button(controls,'Étape précédente',()=>{step--;show()}),counter=el(controls,'span'),next=button(controls,'Étape suivante',()=>{step++;show()});
 function show(){stopMic();form.replaceChildren();result.replaceChildren();const section=sections[step];counter.textContent='Étape '+(step+1)+' / 6';prev.disabled=step===0;next.disabled=step===5;
 el(form,'h2',labels[section]+' — '+weights[section]+' pts');
 for(const a of m.exam.filter(a=>a.section===section)){
 const box=el(form,'section'),label=el(box,'label',a.prompt),input=el(label,a.kind==='open'?'textarea':'input');
 label.style.whiteSpace='pre-line';input.dataset.examId=a.id;bindAnswer(input,m.id,'exam',a.id);input.oninput=()=>{responses[a.id]=input.value;result.replaceChildren()};
 if(a.audio){button(box,'Écouter',()=>speak(a.audio,m.language));button(box,'Écouter lentement',()=>speak(a.audio,m.language,true));}if(a.section==='speaking')mic(box,input,m.language);if(accents[m.language]){const keys=el(box,'div');for(const c of accents[m.language])button(keys,c,()=>{const i=input.selectionStart??input.value.length;input.setRangeText(c,i,input.selectionEnd??i,'end');input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()})}
 }
 }
 show();
 button(controls,'Terminer l’examen',()=>{
  for(const a of m.exam)responses[a.id]=store.get(m.id,'exam',a.id);
  const r=gradeExam(m.exam,responses,m);result.replaceChildren();
  if(r.status==='incomplete'){el(result,'p','Examen incomplet : '+r.missing.length+' réponse(s) manquante(s).');return;}
  el(result,'h2',(r.total===null?'Résultat partiel : ':'Résultat : ')+r.evaluatedTotal.toFixed(1)+'/'+r.evaluatedMax);
  el(result,'p',r.passed===null?'Productions libres en attente de correction.':r.passed?'Examen réussi.':'Examen pilote non réussi — seuil global 80 %, grammaire 75 %, autres compétences 60 %.');
  if(r.passed===true){if(certify(store,m,responses)){el(result,'p',m.language==='ja'?'Module 1 validé — module 2 en préparation.':'Module 1 validé — module 2 débloqué et récompenses disponibles dans Personnage.');const a=el(result,'a','Retour à Língua');a.href='./index.html';}else el(result,'p','Validation non sauvegardée. Réessaie.');}
  for(const [s,n] of Object.entries(r.scores))el(result,'p',labels[s]+' : '+(n===null?'Non notée':n.toFixed(1)+'/'+weights[s]));
  for(const d of r.details){const a=m.exam.find(x=>x.id===d.id),box=el(result,'section');el(box,'h2',a.prompt);el(box,'p','Ta réponse : '+responses[d.id]);if(d.answers){el(box,'p',(d.status==='correct'?'Correct':d.status==='accent'?'Accent à corriger':d.status==='partial'?'Partiel ('+Math.round(d.fraction*100)+' %)':'À revoir')+' — '+d.answers.join(' / ')+' — '+d.explanation);}else{el(box,'p','En attente de correction');el(box,'p','Exemple : '+d.reference);}}
 });
}

function reviewUI(panel,m){
 const all=[...vocabularyActivities(m,'mixed'),...m.activities.filter(a=>a.kind!=='open'),...Object.keys(profiles).flatMap(k=>professionalActivities(m.language,k).filter(a=>a.kind!=='open'))];
 const rows=reviews.items(m.id,all),due=rows.filter(r=>r.due<=Date.now()).sort((a,b)=>a.due-b.due);
 el(panel,'h2','Révisions à faire : '+due.length);el(panel,'p','Une erreur rend la notion immédiatement disponible. Une réussite espace les prochaines révisions.');
 const queue=el(panel,'div');for(const r of due)activity(queue,r.activity,m,true,result=>{if(result.status==='correct'){panel.replaceChildren();reviewUI(panel,m)}});
 if(!due.length)el(queue,'p','Aucune révision prévue maintenant.');
 el(panel,'h2','Carnet d’erreurs');for(const r of rows.filter(r=>r.errors>0)){const b=el(panel,'section');el(b,'p',r.activity.prompt);el(b,'p','Erreurs : '+r.errors+' · '+(r.due<=Date.now()?'À revoir': 'Prochaine révision : '+new Date(r.due).toLocaleDateString('fr-FR')));}
 button(panel,'Actualiser les révisions',()=>{panel.replaceChildren();reviewUI(panel,m)});
}
