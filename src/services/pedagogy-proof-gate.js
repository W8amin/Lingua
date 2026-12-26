import {createDeferredProofVerifier} from './exam-proof-deferred.js';
import {answerKey} from './storage.js';

// Contrôle supplémentaire, après la validation globale synchrone. Ne modifie ni état ni droits.
export function createPedagogyProofGate(){
 const verify=createDeferredProofVerifier();
 async function requireStatus(id,row,permanent=false){
  const status=await verify(id,JSON.stringify(row));
  if(status==='unavailable')throw Error('Référentiel d’examen indisponible : réessaie sans modifier la sauvegarde.');
  const expected=permanent?'verified':row.snapshot===undefined?'informational':row.passed?'verified':'failed';
  if(status!==expected)throw Error('Preuve d’examen invalide : '+id);
 }
 return async function verifyData(data){
  const raw=data['lingua-pilot-v1'];
  if(raw===undefined)return;
  // Capture les chaînes avant toute attente ; les preuves permanentes exigent une réussite rejouée.
  const state=JSON.parse(raw);
  for(const [key,value] of Object.entries(state.answers)){
   const [id,kind]=answerKey(key);
   if(kind==='history')for(const row of JSON.parse(value))await requireStatus(id,row);
  }
  for(const [id,row] of Object.entries(state.successProofs||{}))await requireStatus(id,row,true);
 };
}
