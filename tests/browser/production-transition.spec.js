import {test,expect} from './isolated-test.js';
import {withOffline} from './offline-network.js';
const url='/Lingua/pilot.html';
// Restaure le serveur dans un hook distinct : un timeout du scénario ne doit pas masquer sa cause.
const selectRelease=async(request,release)=>expect((await request.post('/__test/release',{params:{release},timeout:5000})).status()).toBe(204);
test.afterEach(async({request})=>{await selectRelease(request,'candidate');});
test.use({navigationTimeout:25000,actionTimeout:15000});
async function openObserver(context){
 const page=await context.newPage();
 const response=await page.goto('/__test/observer');
 expect(response?.status()).toBe(200);
 expect(await page.evaluate(()=>navigator.serviceWorker.controller===null)).toBe(true);
 return page;
}
const status=p=>p.locator('#save-status');
const practice=p=>p.locator('main input[data-practice-id]').first();
async function vocabulary(p){
 await p.getByRole('button',{name:'Apprendre',exact:true}).click();
 await p.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 return practice(p);
}
async function save(p,field,value){
 await field.fill(value);await expect(status(p)).toHaveText('Réponses sauvegardées.');
}
const legacyRaw=p=>p.evaluate(()=>localStorage.getItem('lingua-pilot-v1'));
const witness=p=>p.evaluate(()=>localStorage.getItem('indexed-runtime-established'));
const shell=p=>p.evaluate(async()=>{
 const registration=await navigator.serviceWorker.getRegistration();
 return {controlled:!!navigator.serviceWorker.controller,waiting:!!registration?.waiting,keys:(await caches.keys()).filter(k=>k.startsWith('lingua-shell-'))};
});
test('transition RC2.15 complète de référence : ancien onglet, migration, examen et hors ligne',async({page,context,browserName,request})=>{
 await selectRelease(request,'legacy');
  await context.addInitScript(()=>{Math.random=()=>0.999999;});
  await page.goto(url);
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW historique non installé')),15000))]);});
  await page.reload();await expect.poll(async()=> (await shell(page)).controlled).toBe(true);
  const old=await vocabulary(page),id=await old.getAttribute('data-practice-id');expect(id).toBeTruthy();
  await save(page,old,'historique RC2.15');
  expect(await witness(page)).toBeNull();
  expect((await shell(page)).keys).toEqual([expect.stringContaining('rc2c2d1-hotfix')]);
  await page.evaluate(()=>localStorage.setItem('lingua-dev:lingua23completed','7'));
  // Une vraie réussite historique, générée par les moteurs de l'ancienne RC2.15, doit survivre.
  const proof=await page.evaluate(async()=>{
    const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');
    const {pilotStorage}=await import('./src/services/pilot-storage.js');
    const {officialModules}=await import('./content/official-exams.js');
    const {gradeExam}=await import('./src/services/pilot-exam.js');
    const m=officialModules['en-A1-1'],s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);
    try{
      await s.initialize();
      const ok=await s.withPilotWrite(tx=>{
        const store=pilotStorage(tx,location.pathname),id=m.id;
        if(!store.beginExam(id))return false;
        const generation=store.examGeneration(id),responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));
        for(const [qid,value] of Object.entries(responses))if(!store.set(id,'exam',qid,value,generation))return false;
        return store.finishExam(id,gradeExam(m.exam,responses,m),{generation});
      });
      if(!ok)throw Error('Échec de la tentative historique de référence');
      return JSON.parse(localStorage.getItem('lingua-pilot-v1')).successProofs['en-A1-1'];
    }finally{s.close();}
  });
  expect(proof.total).toBe(100);
  await selectRelease(request,'candidate');
  // Un onglet contrôlé par le SW network-first peut recevoir le nouveau HTML/JS : l'ouverture reste bloquée.
  const newer=await context.newPage();await newer.goto(url);
  await expect(newer.getByRole('heading',{name:'Mise à jour de Língua'})).toBeVisible();
  await expect(status(newer)).toContainText('Ferme toutes les pages',{timeout:25000});
  const mixed=await newer.evaluate(async()=>{const {protectedIndexedPath}=await import('./src/services/storage.js');try{protectedIndexedPath(location.pathname);return 'autorisé';}catch(e){return e.message;}});
  expect(mixed).toContain('shell de production non confirmé');
  expect(await witness(newer)).toBeNull();
  await expect.poll(async()=> (await shell(page)).waiting,{timeout:20000}).toBe(true);
  // L'ancien onglet peut encore sauvegarder tant que la migration n'a pas démarré.
  await save(page,old,'dernière réponse historique');
  await page.getByRole('button',{name:'Examen',exact:true}).click();
  await page.getByRole('button',{name:'Commencer l’examen'}).click();
  const draft=page.locator('[data-exam-id]').first(),examId=await draft.getAttribute('data-exam-id');expect(examId).toBeTruthy();
  await save(page,draft,'brouillon historique');
  const raw=await legacyRaw(page);
  expect(raw).toContain('dernière réponse historique');expect(raw).toContain('brouillon historique');
  await newer.close();await page.close();
  // Le dernier client fermé autorise l'activation naturelle, sans forcer le SW.
  const observer=await openObserver(context);
  await expect.poll(()=>observer.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/Lingua/');return !r?.waiting&&r?.active?.state==='activated'&&(await caches.keys()).some(k=>k.includes('rc221-shellguard'));}),{timeout:20000}).toBe(true);
  await observer.close();
  const p=await context.newPage();await p.goto(url);
  await expect(status(p)).toContainText('IndexedDB active',{timeout:25000});
  expect(await witness(p)).toBe('1');expect(await legacyRaw(p)).toBe(raw);
  const migrated=await p.evaluate(async()=>{
    const {createRuntimeStorage}=await import('./src/services/runtime-storage.js');
    const s=createRuntimeStorage(localStorage,indexedDB,location.pathname,navigator.locks);
    try{await s.initialize();return {proof:s.readPilot().successProofs['en-A1-1'],earned:s.readPilot().earned};}finally{s.close();}
  });
  expect(migrated.proof).toEqual(proof);expect(migrated.earned).toContain('official:en-A1-1:v1');
  await expect(p.locator('[data-exam-id]').first()).toHaveAttribute('data-exam-id',examId);
  await expect(p.locator('[data-exam-id]').first()).toHaveValue('brouillon historique');
  await expect.poll(async()=> (await shell(p)).keys).toEqual([expect.stringContaining('rc221-shellguard')]);
  await save(p,p.locator('[data-exam-id]').first(),'brouillon IndexedDB');
  await withOffline({context,browserName,prefix:'/Lingua/'},async()=>{
   await p.reload();await expect(status(p)).toContainText('IndexedDB active');
   await expect(p.locator('[data-exam-id]').first()).toHaveValue('brouillon IndexedDB');
  });
  expect(await legacyRaw(p)).toBe(raw);
  p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Abandonner l’examen'}).click();
  const current=await vocabulary(p);await expect(current).toHaveAttribute('data-practice-id',id);await expect(current).toHaveValue('dernière réponse historique');
  await save(p,current,'progression IndexedDB');
  await p.reload();await expect(await vocabulary(p)).toHaveValue('progression IndexedDB');
  expect(await legacyRaw(p)).toBe(raw);
  expect(await p.evaluate(()=>localStorage.getItem('lingua-dev:lingua23completed'))).toBe('7');
  // Une écriture tardive d'une ancienne version reste détectée sans fusion ni écrasement.
  await p.evaluate(()=>localStorage.setItem('lingua23completed','2'));
  await p.reload();await expect(p.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();
  await expect(status(p)).toContainText('Source historique modifiée');
});

// L'archive exportée de main est incomplète : on vérifie le défaut, puis la récupération
// de données générées par son propre service LocalStorage, sans compléter les imports manquants.
test('archive main reçue : installation historique impossible et migration sans ancien onglet contrôlé',async({page,context,request})=>{
 await selectRelease(request,'observed');
  await page.goto(url);
  expect((await context.request.get('/Lingua/src/services/lesson-layout.js')).status()).toBe(404);
  expect((await context.request.get('/Lingua/src/exam-entry.js')).status()).toBe(404);
  await expect(page.getByRole('button',{name:'Apprendre',exact:true})).toHaveCount(0);
  const oldWorker=await page.evaluate(async()=>{
    let reg;try{reg=await navigator.serviceWorker.register('./sw.js');}catch{return 'registration-refused';}const installing=reg.installing;
    if(!installing)return reg.active?.state||'absent';
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Installation historique sans résultat')),15000);
      const check=()=>{if(['redundant','activated'].includes(installing.state)){clearTimeout(timer);resolve(installing.state);}};
      installing.addEventListener('statechange',check);check();
    });
  });
  expect(['redundant','registration-refused','absent']).toContain(oldWorker);
  expect(await page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.active)).toBe(false);
  // Le graphe ESM du pilot historique est incomplet. Firefox peut conserver l'échec
  // de chargement dans ce document : utiliser une page neutre de la même origine.
  // Le code de sauvegarde est toujours celui de l'archive reçue, sans reconstituer ses imports.
  const seed=await openObserver(context);
  const raw=await seed.evaluate(async()=>{
    const {pilotStorage}=await import('/Lingua/src/services/pilot-storage.js');
    const storage=pilotStorage(localStorage,'/Lingua/pilot.html');
    if(!storage.set('pt-BR-A1-1','practice','grammar:g1','sou'))throw Error('Écriture historique refusée');
    return localStorage.getItem('lingua-pilot-v1');
  });
  expect(raw).toContain('sou');
  expect(await legacyRaw(page)).toBe(raw);
  expect(await witness(page)).toBeNull();
  await seed.close();
  // La véritable page historique, non contrôlée, reste ouverte jusqu'au blocage de la candidate.
  await selectRelease(request,'candidate');
  const p=await context.newPage();await p.goto(url);
  await expect(status(p)).toContainText('Ferme toutes les autres pages',{timeout:25000});
  expect(await witness(p)).toBeNull();expect(await legacyRaw(p)).toBe(raw);
  await page.close();
  await p.getByRole('button',{name:'Réessayer la mise à jour'}).click();
  await expect(status(p)).toContainText('IndexedDB active',{timeout:25000});
  expect(await witness(p)).toBe('1');expect(await legacyRaw(p)).toBe(raw);
  await p.getByRole('button',{name:'Apprendre',exact:true}).click();
  await p.getByRole('button',{name:'Grammaire',exact:true}).click();
  await p.getByRole('button',{name:'Exercices',exact:true}).click();
  await expect(p.locator('[data-practice-id="grammar:g1"]')).toHaveValue('sou');
});
