import {test,expect} from './isolated-test.js';
// Mesure native sur develop : aucun historique réel ni CDN n'est utilisé.
test('IndexedDB natif : volume, persistance et restauration',async({page})=>{
 await page.goto('/Lingua-dev/pilot.html');await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 const result=await page.evaluate(async()=>{
 const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');
 const {officialModules}=await import('./content/official-exams.js');
 const {gradeExam}=await import('./src/services/pilot-exam.js');
 const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});
 try{
 const answers={};let remaining=1000;
 for(const [id,m] of Object.entries(officialModules)){
 if(!remaining)break;const responses=Object.fromEntries(m.exam.map(q=>[q.id,'zzzzwrong'])),r=gradeExam(m.exam,responses,m);
 const snapshot=r.details.map(d=>{const q=m.exam.find(q=>q.id===d.id);return {section:q.section,prompt:q.prompt,response:responses[q.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}});
 const count=Math.min(100,remaining);answers[JSON.stringify([id,'history','attempts'])]=JSON.stringify(Array.from({length:count},(_,i)=>({at:new Date(1700000000000+i*1000).toISOString(),passed:r.passed,total:r.total,scores:r.scores,snapshot,proofVersion:1,referenceVersion:'v1'})));remaining-=count;
 }
 const data={'lingua-pilot-v1':JSON.stringify({schema:1,answers,earned:[]})};const start=performance.now();await db.restore(data);const restoreMs=performance.now()-start;
 const t=performance.now();await db.setPractice('pt-BR-A1-1','practice','volume','olá');const writeMs=performance.now()-t;
 const saved=await db.snapshot(),actual=JSON.parse(saved.data['lingua-pilot-v1']);const intact=Object.entries(answers).every(([k,v])=>actual.answers[k]===v);
 const estimate=await navigator.storage?.estimate?.();return {remaining,intact,restoreMs,writeMs,bytes:new TextEncoder().encode(data['lingua-pilot-v1']).length,estimate};
 }finally{db.close();}
 });
 expect(result.remaining).toBe(0);expect(result.intact).toBe(true);console.log(JSON.stringify(result));
 const reloadStart=Date.now();await page.reload();await expect(page.locator('#save-status')).toContainText('IndexedDB active');
 console.log(JSON.stringify({reloadReadyMs:Date.now()-reloadStart}));
 const persisted=await page.evaluate(async()=>{const {createIndexedPedagogy}=await import('./src/services/indexed-pedagogy.js');const db=createIndexedPedagogy(localStorage,indexedDB,location.pathname,{allKeys:true});try{return (await db.readModule('pt-BR-A1-1')).answers['["pt-BR-A1-1","practice","volume"]'];}finally{db.close();}});expect(persisted).toBe('olá');
});
