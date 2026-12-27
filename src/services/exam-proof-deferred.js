import {createExamChunkLoader} from './exam-chunk-loader.js';
import {examMetadata} from './exam-metadata.js';
import {validAttemptShape,replayExamCorrection} from './exam-proof-rules.js';

// Vérification isolée : aucune écriture ni attribution de récompense. Une erreur de
// chargement reste indéterminée et ne doit jamais provoquer une migration destructive.
export function createDeferredProofVerifier(){
 const load=createExamChunkLoader(),cache=new Map();
 return async function verify(id,serialized){
  if(!examMetadata(id)||typeof serialized!=='string')return 'invalid';
  let r;try{r=JSON.parse(serialized);if(!validAttemptShape(r))return 'invalid';}catch{return 'invalid';}
  if(r.snapshot===undefined)return 'informational';
  // La date a déjà été contrôlée ; seule la correction exacte détermine le rejeu.
  const {at,...correction}=r;const key=JSON.stringify([id,correction]);if(cache.has(key))return cache.get(key);
  let module;try{module=await load(id);}catch{return 'unavailable';}
  let status;try{status=replayExamCorrection(module,r)?(r.passed?'verified':'failed'):'invalid';}catch{return 'invalid';}
  // Cache borné par correction exacte, uniquement après chargement réussi.
  if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,status);return status;
 };
}
