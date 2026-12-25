import {test,expect} from './isolated-test.js';
import {withOffline} from './offline-network.js';
const url='/Lingua/pilot.html',reference='v81-rc221-shellguard';
const status=p=>p.locator('#save-status');
// Le cache est lié à l'origine réelle du serveur de recette.
const cacheKey=(release,origin)=>'lingua-shell-'+release+'-'+encodeURIComponent(new URL('/Lingua/',origin).href);
const practice=p=>p.locator('main input[data-practice-id]').first();
const draft=p=>p.locator('[data-exam-id]').first();
const selectRelease=async(request,release)=>expect((await request.post('/__test/release',{params:{release},timeout:5000})).status()).toBe(204);
test.afterEach(async({request})=>{await selectRelease(request,'candidate');});
test.use({navigationTimeout:25000,actionTimeout:15000});

// Interroge le SW actif même depuis l'observateur hors scope ; ne charge aucune donnée pédagogique.
function shellState(page){return page.evaluate(async()=>{
 const r=await navigator.serviceWorker.getRegistration('/Lingua/');
 const identity=worker=>new Promise(resolve=>{
  if(!worker)return resolve(null);
  const c=new MessageChannel(),done=v=>{clearTimeout(timer);c.port1.close();resolve(v);};
  const timer=setTimeout(()=>done(null),1200);
  c.port1.onmessage=e=>done(e.data?.release??null);
  try{worker.postMessage({type:'lingua-shell-identity'},[c.port2]);}catch{done(null);}
 });
 const [active,waiting,controller]=await Promise.all([identity(r?.active),identity(r?.waiting),identity(navigator.serviceWorker.controller)]);
 return {active,waiting,controller,state:r?.active?.state,keys:(await caches.keys()).filter(k=>k.startsWith('lingua-shell-')).sort()};
});}
async function ready(page){await page.goto(url);await expect(status(page)).toContainText('IndexedDB active',{timeout:25000});}
async function vocabulary(page){
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();
 await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 return practice(page);
}
async function save(page,field,value){await field.fill(value);await expect(status(page)).toHaveText('Réponses sauvegardées.');}
async function ledger(page){return page.evaluate(async()=>{
 const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');
 const s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);
 try{
  await s.initialize();const p=s.readPilot();
  return {proofs:p.successProofs,earned:p.earned,raw:localStorage.getItem('lingua-pilot-v1'),witness:localStorage.getItem('indexed-runtime-established'),dev:localStorage.getItem('lingua-dev:lingua23completed')};
 }finally{s.close();}
});}
async function prove(page,moduleId){return page.evaluate(async id=>{
 const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');
 const {pilotStorage}=await import('./src/services/pilot-storage.js');
 const {officialModules}=await import('./content/official-exams.js');
 const {gradeExam}=await import('./src/services/pilot-exam.js');
 const m=officialModules[id],s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);
 try{
  await s.initialize();
  const ok=await s.withPilotWrite(tx=>{
   const store=pilotStorage(tx,location.pathname);
   if(!store.beginExam(id))return false;
   const generation=store.examGeneration(id),responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));
   for(const [qid,value] of Object.entries(responses))if(!store.set(id,'exam',qid,value,generation))return false;
   return store.finishExam(id,gradeExam(m.exam,responses,m),{generation});
  });
  if(!ok)throw Error('Échec de la tentative officielle '+id);
  return s.readPilot().successProofs[id];
 }finally{s.close();}
},moduleId);}

// Installer le nouveau shell en parallèle, vérifier que le cache de l'ancien
// est intact, puis fermer son dernier client pour autoriser l'activation naturelle.
async function swap({page,context,request,to,outgoing,expected,whileWaiting}){
 await selectRelease(request,to);
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
 const waiting=expect.poll(async()=> (await shellState(page)).waiting,{timeout:20000});
 if(typeof expected==='string')await waiting.toBe(expected);else await waiting.toMatch(expected);
 const pending=await shellState(page),next=pending.waiting,origin=page.url();
 expect(next).not.toBe(outgoing);expect(pending.controller).toBe(outgoing);expect(pending.active).toBe(outgoing);
 expect(pending.keys).toEqual([cacheKey(outgoing,origin),cacheKey(next,origin)].sort());
 // Un fetch contrôlé doit encore renvoyer le module de l'ancien cache.
 const source=await page.evaluate(async()=>await (await fetch('./src/services/production-shell.js')).text());
 expect(source).toContain("const RELEASE='"+outgoing+"';");
 if(whileWaiting)await whileWaiting();
 await page.close();
 const observer=await context.newPage();expect((await observer.goto('/__test/observer'))?.status()).toBe(200);
 // Ne pas réveiller l'ancien SW pendant sa désactivation : contrôler l'inscription
 // depuis le document neutre, puis vérifier l'identité sur le nouveau client.
 await expect.poll(()=>observer.evaluate(async()=>{
  const r=await navigator.serviceWorker.getRegistration('/Lingua/');
  const keys=(await caches.keys()).filter(k=>k.startsWith('lingua-shell-'));
  return {waiting:!!r?.waiting,state:r?.active?.state,keys};
 }),{timeout:25000}).toEqual({waiting:false,state:'activated',keys:[cacheKey(next,origin)]});
 await observer.close();
 const p=await context.newPage();await ready(p);
 expect((await shellState(p)).controller).toBe(next);
 return {page:p,release:next};
}

test('repli compatible IndexedDB : A → B → A → B sans perte de brouillon, preuve ni XP',async({page,context,request,browserName})=>{
 await selectRelease(request,'rollback');
 await context.addInitScript(()=>{Math.random=()=>0.999999;});
 const observer=await context.newPage();expect((await observer.goto('/__test/observer'))?.status()).toBe(200);
 await observer.evaluate(()=>localStorage.setItem('lingua-dev:lingua23completed','7'));await observer.close();
 await ready(page);expect((await shellState(page)).controller).toBe(reference);
 const a=await vocabulary(page),id=await a.getAttribute('data-practice-id');expect(id).toBeTruthy();
 await save(page,a,'écriture A');
 const en=await prove(page,'en-A1-1');expect(en.total).toBe(100);
 const initial=await ledger(page);expect(initial.witness).toBe('1');expect(initial.earned).toContain('official:en-A1-1:v1');
 // A garde la main sur le cache et accepte une dernière écriture après installation de B.
 const b=await swap({page,context,request,to:'candidate',outgoing:reference,expected:/^v81-rc221-shellguard-[0-9a-f]{64}$/,whileWaiting:()=>save(page,a,'dernière écriture A')});
 const current=await vocabulary(b.page);await expect(current).toHaveAttribute('data-practice-id',id);await expect(current).toHaveValue('dernière écriture A');
 await save(b.page,current,'écriture B');
 const es=await prove(b.page,'es-A1-1');expect(es.total).toBe(100);
 await b.page.getByRole('button',{name:'Examen',exact:true}).click();
 await b.page.getByRole('button',{name:'Commencer l’examen'}).click();
 const examId=await draft(b.page).getAttribute('data-exam-id');expect(examId).toBeTruthy();
 await save(b.page,draft(b.page),'brouillon B');
 const before=await ledger(b.page);
 expect(before.proofs['en-A1-1']).toEqual(en);expect(before.proofs['es-A1-1']).toEqual(es);
 expect(before.earned).toContain('official:es-A1-1:v1');
 expect(before.raw).toBe(initial.raw);expect(before.dev).toBe('7');
 // Repli exact de la candidate IndexedDB A, pas de retour au runtime LocalStorage.
 const back=await swap({page:b.page,context,request,to:'rollback',outgoing:b.release,expected:reference});
 await expect(draft(back.page)).toHaveAttribute('data-exam-id',examId);
 await expect(draft(back.page)).toHaveValue('brouillon B');expect(await ledger(back.page)).toEqual(before);
 await save(back.page,draft(back.page),'brouillon A après repli');
 await withOffline({context,browserName,prefix:'/Lingua/'},async()=>{
  await back.page.reload();await expect(status(back.page)).toContainText('IndexedDB active');
  await expect(draft(back.page)).toHaveValue('brouillon A après repli');
  expect(await ledger(back.page)).toEqual(before);
 });
 // Le redéploiement de B ne redémarre ni migration ni compteur.
 const again=await swap({page:back.page,context,request,to:'candidate',outgoing:reference,expected:b.release});
 await expect(draft(again.page)).toHaveAttribute('data-exam-id',examId);
 await expect(draft(again.page)).toHaveValue('brouillon A après repli');
 expect(await ledger(again.page)).toEqual(before);
 again.page.once('dialog',d=>d.accept());await again.page.getByRole('button',{name:'Abandonner l’examen'}).click();
 await expect(await vocabulary(again.page)).toHaveValue('écriture B');
});
