import {createDeferredProofVerifier} from './exam-proof-deferred.js';
import {createStorageValidator} from './storage-validation.js';

// Le contrôle structurel collecte les corrections ; aucun état n'est accepté avant leur rejeu.
// La capture contient uniquement des chaînes immuables, le collecteur reste privé à chaque appel.
export function createPedagogyProofGate(){
 const verify=createDeferredProofVerifier();
 // Les écritures intermédiaires sont contrôlées elles aussi, même si elles sont remplacées.
 function stage(){
  const pending=new Map();
  function valid(key,value){
   const captured=[];
   const validator=createStorageValidator((id,row)=>{
    captured.push({id,serialized:JSON.stringify(row),expected:row.passed?'verified':'failed'});
    return true;
   });
   if(!validator.valid(key,value))return false;
   for(const row of captured)pending.set(JSON.stringify([row.id,row.serialized]),row);
   return true;
  }
  async function complete(){
   for(const {id,serialized,expected} of pending.values()){
    const status=await verify(id,serialized);
    if(status==='unavailable')throw Error('Référentiel d’examen indisponible : réessaie sans modifier la sauvegarde.');
    if(status!==expected)throw Error('Preuve d’examen invalide : '+id);
   }
  }
  return {valid,complete};
 }
 async function verifyData(data){
  const validation=stage();
  for(const [key,value] of Object.entries(data))if(!validation.valid(key,value))throw Error('Données pédagogiques invalides : '+key);
  await validation.complete();
 }
 // Une migration reste provisoire jusqu'au contrôle complet des preuves de sa sortie.
 async function normalize(data){
  const captured={...data};
  if(!Object.keys(captured).length)return {};
  const provisional=createStorageValidator(()=>true).parseBackup({app:'Lingua',schema:3,data:captured});
  await verifyData(provisional);
  return provisional;
 }
 async function parseBackup(backup){
  const provisional=createStorageValidator(()=>true).parseBackup(backup);
  await verifyData(provisional);
  return provisional;
 }
 return Object.assign(verifyData,{normalize,stage,parseBackup});
}
