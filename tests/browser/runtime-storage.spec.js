import {test,expect} from './isolated-test.js';
import {pilotStorage} from '../../src/services/pilot-storage.js';
import {fill} from '../official-fixture.js';
// Recette native des écrans sur develop : elle ne touche pas aux sauvegardes production.
const path='/Lingua-dev/';
async function stored(page){return page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return (await db.snapshot()).data;}finally{db.close();}});}
async function begin(page){await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();await expect(page.locator('[data-exam-id]').first()).toBeVisible();}
test('develop IndexedDB : écrans, examen, concurrence, reprise et preuve',async({page,context})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{Math.random=()=>0.999999;if(!localStorage.getItem('lingua-dev:lingua23completed'))localStorage.setItem('lingua-dev:lingua23completed','2');});
 await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();const field=page.locator('main input[data-practice-id]').first(),practiceId=await field.getAttribute('data-practice-id');expect(practiceId).toBeTruthy();await field.fill('essai IndexedDB');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 // Vérifie la donnée réellement commitée et non seulement un message de succès.
 const savedPractice=JSON.parse((await stored(page))['lingua-pilot-v1']);expect(savedPractice.answers[JSON.stringify(['pt-BR-A1-1','practice',practiceId])]).toBe('essai IndexedDB');
 await page.reload();await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();await expect(page.locator('main input[data-practice-id]').first()).toHaveAttribute('data-practice-id',practiceId);await expect(page.locator('main input[data-practice-id]').first()).toHaveValue('essai IndexedDB');
 const other=await context.newPage();await other.goto(path+'pilot.html?lang=ja');await expect(other.locator('#save-status')).toContainText('IndexedDB active');
 await begin(page);await expect(other.locator('#language')).toBeDisabled();await page.locator('[data-exam-id]').first().fill('brouillon');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.getByRole('button',{name:'Suspendre l’examen'}).click();await expect(other.getByRole('heading',{name:'Examen suspendu'})).toBeVisible();
 await page.goto(path+'index.html');await expect(page).toHaveURL(/pilot.html/);await page.getByRole('button',{name:'Reprendre mon examen'}).click();await expect(page.locator('[data-exam-id]').first()).toHaveValue('brouillon');
 const m=await page.evaluate(async()=>await (await fetch('./content/pt-BR/A1/module-01.json')).json());
 for(const [i,s] of ['vocabulary','grammar','reading','writing','listening','speaking'].entries()){if(i){await page.getByRole('button',{name:'Étape suivante'}).click();await expect(page.getByText('Étape '+(i+1)+' / 6',{exact:true})).toBeVisible();}for(const q of m.exam.filter(q=>q.section===s))await page.locator(`[data-exam-id="${q.id}"]`).fill(q.answers[0]);}
 await page.getByRole('button',{name:'Terminer l’examen'}).click();await expect(page.getByRole('heading',{name:'Résultat : 100.0/100'})).toBeVisible();await expect(page.getByRole('button',{name:'Accéder au module 2'})).toBeVisible();await expect(other.locator('#language')).toBeEnabled();
 const data=await stored(page),state=JSON.parse(data['lingua-pilot-v1']);expect(state.earned).toContain('official:pt-BR-A1-1:v1');expect(state.successProofs['pt-BR-A1-1']).toBeTruthy();expect(await page.evaluate(()=>localStorage.getItem('lingua-dev:lingua-pilot-v1'))).toBeNull();
 await page.getByRole('button',{name:'Accéder au module 2'}).click();await expect(page.getByRole('button',{name:'A1 · Module 2'})).toBeDisabled();
});
test('develop IndexedDB : divergence historique bloquée et deux exports préservés',async({page})=>{
 await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 await page.evaluate(()=>localStorage.setItem('lingua-dev:lingua23completed','3'));await page.reload();await expect(page.getByRole('heading',{name:'Sauvegarde à protéger'})).toBeVisible();await expect(page.getByRole('button',{name:'Exporter la source historique'})).toBeVisible();await expect(page.getByRole('button',{name:'Exporter la source IndexedDB'})).toBeVisible();
});

// Chaque choix repart d'un contexte vierge et vérifie les archives, le commit et la réouverture.
for(const choice of ['indexed','historical'])test('develop IndexedDB : réconciliation explicite '+choice,async({page})=>{
 await page.addInitScript(()=>{Math.random=()=>0.999999;});
 await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 const first=page.locator('main input[data-practice-id]').first(),qid=await first.getAttribute('data-practice-id');await first.fill('donnée IndexedDB');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.evaluate(()=>localStorage.setItem('lingua-dev:lingua23completed','3'));await page.reload();
 await page.getByRole('button',{name:'Comparer et réconcilier les sauvegardes'}).click();
 const select=page.getByRole('button',{name:choice==='indexed'?'Conserver IndexedDB':'Utiliser la source historique',exact:true});await expect(select).toBeEnabled();
 // Le choix doit rester sans effet tant que l'utilisateur n'a pas confirmé.
 page.once('dialog',d=>d.dismiss());await select.click();await expect(select).toBeEnabled();
 page.once('dialog',d=>d.accept());await select.click();await expect(page.getByText('Réconciliation enregistrée. Recharge Língua pour reprendre.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Recharger',exact:true}).click();await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const data=await page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return {active:(await db.snapshot()).data,archive:await db.lastReconciliation(),raw:localStorage.getItem('lingua-dev:lingua23completed')};}finally{db.close();}});
 expect(data.raw).toBe('3');expect(data.archive.historical.data.lingua23completed).toBe('3');expect(JSON.parse(data.archive.indexed.data['lingua-pilot-v1']).answers[JSON.stringify(['pt-BR-A1-1','practice',qid])]).toBe('donnée IndexedDB');
 if(choice==='indexed')expect(JSON.parse(data.active['lingua-pilot-v1']).answers[JSON.stringify(['pt-BR-A1-1','practice',qid])]).toBe('donnée IndexedDB');
 else{expect(data.active.lingua23completed).toBe('3');expect(data.active['lingua-pilot-v1']).toBeUndefined();}
});

// Une empreinte incorrecte interdit l'ouverture ; le fragment valide peut être rechargé sans mutation.
test('develop IndexedDB : fragment officiel contrôlé avant ouverture et reprise',async({page})=>{
 await page.addInitScript(()=>{
  window.rejectExamRef=true;
  const digest=crypto.subtle.digest.bind(crypto.subtle);
  crypto.subtle.digest=async(...args)=>{if(window.rejectExamRef)return new Uint8Array(32).buffer;if(window.delayExamRef)await new Promise(resolve=>{window.releaseExamRef=resolve;});return digest(...args);};
 });
 await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const before=await stored(page);
 await page.getByRole('button',{name:'Examen',exact:true}).click();
 await expect(page.getByText('Référentiel d’examen indisponible. Aucune tentative n’a été modifiée.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Commencer l’examen'})).toHaveCount(0);expect(await stored(page)).toEqual(before);
 await page.evaluate(()=>{window.rejectExamRef=false;window.delayExamRef=true;});
 await page.getByRole('button',{name:'Réessayer',exact:true}).click();
 await page.waitForFunction(()=>typeof window.releaseExamRef==='function');
 await page.getByRole('button',{name:'Apprendre',exact:true}).click();
 await page.evaluate(()=>{window.delayExamRef=false;window.releaseExamRef();});
 await expect(page.getByRole('button',{name:'Vocabulaire',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Commencer l’examen'})).toHaveCount(0);
 await page.getByRole('button',{name:'Examen',exact:true}).click();
 await page.getByRole('button',{name:'Commencer l’examen'}).click();await expect(page.locator('[data-exam-id]').first()).toBeVisible();
 await page.locator('[data-exam-id]').first().fill('brouillon');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.reload();await expect(page.getByText('Référentiel d’examen indisponible. Aucune tentative n’a été modifiée.')).toBeVisible();
 await expect(page.locator('#language')).toBeDisabled();
 await page.evaluate(()=>{window.rejectExamRef=false;});
 await page.getByRole('button',{name:'Réessayer',exact:true}).click();
 await expect(page.locator('[data-exam-id]').first()).toHaveValue('brouillon');
});

// Le bilan utilise l'index pour ses prérequis, mais conserve un vrai référentiel pour la tentative.
test('develop IndexedDB : bilan cumulatif, suspension et reprise',async({page})=>{
 const raw=new Map(),fixture=pilotStorage({getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)},path);
 for(let n=1;n<=5;n++){
  const id='en-A1-'+n;expect(fixture.beginExam(id)).toBe(true);
  expect(fixture.finishExam(id,fill(fixture,id),{generation:'0'})).toBe(true);
 }
 await page.goto(path+'pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 await page.evaluate(async data=>{
  const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');
  const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});
  try{await db.restore(data);}finally{db.close();}
 },{'lingua-pilot-v1':[...raw.values()][0]});
 await page.goto(path+'pilot.html?lang=en&module=5');
 await page.getByRole('button',{name:'Examen',exact:true}).click();
 await page.getByRole('button',{name:'Bilan des modules 1 à 5',exact:true}).click();
 await page.getByRole('button',{name:'Commencer l’examen'}).click();
 const input=page.locator('[data-exam-id]').first();
 await input.fill('brouillon du bilan');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await page.getByRole('button',{name:'Suspendre l’examen'}).click();
 // Le clic déclenche une transaction asynchrone : attendre sa confirmation avant le rechargement.
 await expect(page.getByRole('heading',{name:'Examen suspendu'})).toBeVisible();
 await page.reload();await page.getByRole('button',{name:'Reprendre mon examen'}).click();
 await expect(input).toHaveValue('brouillon du bilan');await expect(page.locator('#language')).toBeDisabled();
 const state=JSON.parse((await stored(page))['lingua-pilot-v1']);
 expect(state.answers[JSON.stringify(['global','exam-session','active'])]).toBe('en-A1-block-1');
 expect(state.earned).not.toContain('official:block:en:A1:1:v1');
});
