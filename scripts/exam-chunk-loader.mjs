import {examIndex} from './generated/exam-index.js';
// Prototype hors runtime : une promesse partagée par examen, jamais de validation de preuve.
export function createExamChunkLoader(importer=id=>import(`./generated/exam-chunks/${id}.js`)){
 const pending=new Map();
 return async function load(id){
  if(typeof id!=='string'||!Object.hasOwn(examIndex,id))throw new Error('Examen inconnu');
  if(!pending.has(id)){
   const task=Promise.resolve().then(()=>importer(id)).then(async ({default:ref})=>{
    const meta=examIndex[id];
    if(ref?.id!==id||ref.language!==meta.language||ref.level!==meta.level||!Array.isArray(ref.exam)||JSON.stringify(ref.exam.map(q=>q.id))!==JSON.stringify(meta.questionIds))throw new Error('Référentiel incohérent');
    // Vérifie aussi les réponses et explications, pas uniquement les identifiants.
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(ref)));
    const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==meta.referenceSha256)throw new Error('Empreinte du référentiel incohérente');
    // Copie immuable : le consommateur ne peut pas altérer les réponses partagées.
    function freeze(value){if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
    return freeze(structuredClone(ref));
   });
   pending.set(id,task);
   // Un échec ne devient pas une référence valide et permet une nouvelle tentative.
   task.catch(()=>{if(pending.get(id)===task)pending.delete(id);});
  }
  return pending.get(id);
 };
}
