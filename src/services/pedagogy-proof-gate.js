import {createDeferredProofVerifier} from './exam-proof-deferred.js';
import {createStorageValidator} from './storage-validation.js';

// Le contrôle structurel collecte les corrections ; aucun état n'est accepté avant leur rejeu.
// La capture contient uniquement des chaînes immuables, le collecteur reste privé à chaque appel.
export function createPedagogyProofGate(){
 const verify=createDeferredProofVerifier();
 async function verifyData(data){
  const entries=Object.entries(data),pending=[];
  const validator=createStorageValidator((id,row)=>{
   pending.push({id,serialized:JSON.stringify(row),expected:row.passed?'verified':'failed'});
   return true;
  });
  for(const [key,value] of entries)if(!validator.valid(key,value))throw Error('Données pédagogiques invalides : '+key);
  // Les notes sans instantané ont été contrôlées par les règles communes ; elles ne sont jamais des preuves.
  for(const {id,serialized,expected} of pending){
   const status=await verify(id,serialized);
   if(status==='unavailable')throw Error('Référentiel d’examen indisponible : réessaie sans modifier la sauvegarde.');
   if(status!==expected)throw Error('Preuve d’examen invalide : '+id);
  }
 }
 // Une migration reste provisoire jusqu'au contrôle complet des preuves de sa sortie.
 async function normalize(data){
  const captured={...data};
  if(!Object.keys(captured).length)return {};
  const provisional=createStorageValidator(()=>true).parseBackup({app:'Lingua',schema:3,data:captured});
  await verifyData(provisional);
  return provisional;
 }
 return Object.assign(verifyData,{normalize});
}
