import {storageEnvironment,protectedIndexedPath,namespace} from './storage-environment.js';
import {schema,answerKey,allowed,examIds,questionKnown} from './storage-validation.js';
import {reviewStorage} from './review.js';
import {bindMutationValidator} from './pilot-mutation-context.js';
import {createStorageValidator} from './storage-validation.js';
import {createPedagogyProofGate} from './pedagogy-proof-gate.js';

// Les préférences et le personnage restent hors de ce périmètre pédagogique.
export const criticalKeys = Object.freeze(['lingua-pilot-v1','lingua-review-v1','lingua39progress','lingua23completed','lingua28secrets','linguaCollectReview','lingua24study']);
const pilotKey = criticalKeys[0], reviewKey = criticalKeys[1];
const recordId = (...parts) => JSON.stringify(parts);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const sameRecords=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.has(k)&&same(v,b.get(k)));
// Comparaison exacte des chaînes de la source historique, sans sérialiser de nouveau les historiques.
const sameLegacy=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&a[k]===b[k]);
const group = (map, key, value) => (map.get(key) || (map.set(key, []), map.get(key))).push(value);
const fromEntries = entries => Object.fromEntries(entries);

// Découpe les réponses, historiques et preuves par module, sans modifier leurs valeurs.
export function encodePedagogyWithValidator(data,{allKeys=false}={},valid) {
  if(typeof valid!=='function')throw Error('Validateur historique requis');
  for(const [key,value] of Object.entries(data))if(!(allKeys?allowed(key):criticalKeys.includes(key))||!valid(key,value))throw Error('Données pédagogiques invalides : '+key);
  return encodeValidatedPedagogy(data);
}
// Interne : uniquement pour une copie qui vient d'être entièrement vérifiée.
function encodeValidatedPedagogy(data){
  const records = new Map();
  for (const [key,value] of Object.entries(data)) {
    if (key === pilotKey) {
      const {answers, successProofs, ...metadata} = JSON.parse(value);
      records.set(recordId('pilot','meta'), {metadata, hasProofs: successProofs !== undefined});
      const byModule = new Map(), histories = new Map();
      for (const [k,v] of Object.entries(answers)) {
        const [module,kind] = answerKey(k);
        group(kind === 'history' ? histories : byModule, module, [k,v]);
      }
      for (const [module,entries] of byModule) records.set(recordId('answers',module), entries);
      for (const [module,entries] of histories) records.set(recordId('history',module), entries);
      for (const [module,proof] of Object.entries(successProofs || {})) records.set(recordId('proof',module),proof);
    } else if (key === reviewKey) {
      const {items,...metadata} = JSON.parse(value), byModule = new Map();
      records.set(recordId('review','meta'),metadata);
      for (const [k,v] of Object.entries(items)) {
        // Les anciennes clés non structurées sont conservées dans un compartiment dédié.
        const module = answerKey(k)?.[0] ?? null;
        group(byModule,module,[k,v]);
      }
      for (const [module,entries] of byModule) records.set(recordId('reviews',module),entries);
    } else records.set(recordId('legacy',key),value);
  }
  return records;
}

// Recompose le format JSON historique utilisé par les moteurs et les exports schema 3.
export function decodePedagogy(records) {
  const data = {}, answers = [], proofEntries = [], items = [];
  for (const [id,value] of [...records].sort(([a],[b])=>a<b?-1:a>b?1:0)) {
    const parsed=JSON.parse(id);if(!Array.isArray(parsed)||parsed.length!==2||!['answers','history','proof','reviews','pilot','review','legacy'].includes(parsed[0]))throw Error('Registre IndexedDB inconnu');
    const [kind,key] = parsed;
    if (kind === 'answers' || kind === 'history') answers.push(...value);
    if (kind === 'proof') proofEntries.push([key,value]);
    if (kind === 'reviews') items.push(...value);
    if (kind === 'legacy') data[key]=value;
  }
  const pilot = records.get(recordId('pilot','meta'));
  if (pilot) {
    const {hasProofs,metadata}=pilot;
    data[pilotKey]=JSON.stringify({...metadata,answers:fromEntries(answers),...(hasProofs?{successProofs:fromEntries(proofEntries)}:{})});
  } else if (answers.length || proofEntries.length) throw Error('Registre pédagogique incomplet');
  const review = records.get(recordId('review','meta'));
  if (review) data[reviewKey]=JSON.stringify({...review,items:fromEntries(items)});
  else if (items.length) throw Error('Registre de révisions incomplet');
  return data;
}

const request = r => new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error || Error('Requête IndexedDB échouée'));});
// Attend la validation effective de la transaction, pas seulement le succès de put().
function completion(tx) {return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error || Error('Transaction annulée'));tx.onerror=()=>{};});}
async function transact(db,names,mode,operation) {
  const tx=db.transaction(names,mode), done=completion(tx);
  // Évite le rejet non géré si une requête échoue avant la fin de la transaction.
  done.catch(()=>{});
  try {const value=await operation(tx);await done;return value;}
  catch(e){try{tx.abort()}catch{} await done.catch(()=>{});throw e;}
}
async function allRecords(store) {
  const [keys,values]=await Promise.all([request(store.getAllKeys()),request(store.getAll())]);
  return new Map(keys.map((k,i)=>[k,values[i]]));
}
function writeDiff(store,before,after) {
  // Ne touche pas aux historiques des autres modules lors d’une réponse simple.
  for(const key of before.keys())if(!after.has(key))store.delete(key);
  for(const [key,value] of after)if(!before.has(key)||!same(before.get(key),value))store.put(value,key);
}
function normalize(data,parseBackup) {
  if(!Object.keys(data).length)return {};
  return parseBackup({app:'Lingua',schema,data});
}
function activeExam(data,validate) {
  const v=data[pilotKey];
  if(v===undefined)return false;
  if(!validate(pilotKey,v))throw Error('Sauvegarde pédagogique invalide');
  return !!JSON.parse(v).answers[recordId('global','exam-session','active')];
}
// Réservé à une copie dont toutes les preuves ont déjà été vérifiées.
const verifiedActiveExam=data=>!!(data[pilotKey]&&JSON.parse(data[pilotKey]).answers[recordId('global','exam-session','active')]);
// Les clés non officielles n'ont jamais besoin d'un référentiel d'examen.
const validOther=createStorageValidator(()=>false).valid;
function readLegacy(raw,prefix,allKeys=false) {
  const keys=allKeys?Array.from({length:raw.length},(_,i)=>raw.key(i)).filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length)).filter(allowed).sort():criticalKeys;
  return fromEntries(keys.flatMap(k=>{const v=raw.getItem(prefix+k);return v===null?[]:[[k,v]]}));
}

// Pilote transactionnel : la base est isolée entre develop et production.
// D.1 conserve la source LocalStorage intacte pour la recette et le retour arrière.
export function createIndexedPedagogyCore(raw,idb,path,{allKeys=false}={},legacy) {
  const valid=legacy?.valid,parseBackup=legacy?.parseBackup;
  // La base intégrée est distincte du prototype D.1, qui n’est jamais une source utilisateur.
  const prefix=namespace(path), name=(allKeys?'lingua-active-':'lingua-pedagogy-')+storageEnvironment(path);
  const allowedKey=k=>allKeys?allowed(k):criticalKeys.includes(k),encode=data=>encodePedagogyWithValidator(data,{allKeys},valid);
  let baseline,baselineEpoch;
  // Témoin séparé des données historiques : empêche une migration silencieuse après éviction de la base.
  const protectedRuntime=allKeys&&protectedIndexedPath(path), witness=prefix+'indexed-runtime-established';
  // Le prototype de stockage et la source historique gardent leur contrat synchrone.
  if(!protectedRuntime&&(!valid||!parseBackup))throw Error('Adaptateur historique requis');
  const proofGate=protectedRuntime?createPedagogyProofGate():null;
  // Valide la lecture sans reconstruire des registres qui ne seront pas écrits.
  async function verifyData(data){
    for(const k of Object.keys(data))if(!allowedKey(k))throw Error('Données pédagogiques invalides : '+k);
    if(proofGate)return proofGate(data);
    for(const [k,v] of Object.entries(data))if(!valid(k,v))throw Error('Données pédagogiques invalides : '+k);
  }
  let invalidated=false;
  let opening, dbConnection;
  function open(allowMissing=false){
    if(invalidated)return Promise.reject(Error("Connexion IndexedDB invalidée : recharge Língua."));
    if(opening)return opening;
    opening=new Promise((resolve,reject)=>{
      if(!idb)return reject(Error('IndexedDB indisponible'));
      const r=idb.open(name,1);let failed=false;
      r.onupgradeneeded=()=>{if(failed){r.transaction?.abort();return;}if(protectedRuntime){
        try{if(!allowMissing&&raw.getItem(witness)!==null){failed=true;r.transaction?.abort();reject(Error('IndexedDB disparue : migration historique interdite.'));return;}}catch(e){failed=true;r.transaction?.abort();reject(e);return;}
      }for(const n of ['records','meta','backups'])r.result.createObjectStore(n);};
      r.onblocked=()=>{failed=true;reject(Error('IndexedDB bloquée : ferme les autres onglets'));};
      r.onerror=()=>reject(r.error || Error('Ouverture IndexedDB impossible'));
      r.onsuccess=()=>{if(failed){r.result.close();return;}dbConnection=r.result;const connection=dbConnection;
      // Une page ayant perdu sa connexion ne doit jamais rouvrir implicitement une nouvelle base.
      const lost=()=>{if(dbConnection!==connection)return;invalidated=protectedRuntime;connection.close();dbConnection=undefined;opening=undefined;};
      connection.onversionchange=lost;connection.onclose=lost;resolve(dbConnection);};
    }).catch(e=>{opening=undefined;throw e;});
    return opening;
  }
  async function run(names,mode,fn){return transact(await open(),names,mode,fn);}
  async function check(tx) {
    const meta=await request(tx.objectStore('meta').get('state'));
    if(!meta || !Number.isSafeInteger(meta.revision)||meta.revision<1)throw Error('Migration pédagogique non initialisée');
    return meta;
  }
  // Copie et valide une seule fois ; le marqueur et le contenu sont écrits ensemble.
  async function initialize(){
    let prepared;
    if(proofGate){
      // Aucune attente de fragment dans une transaction IndexedDB ; la source est comparée au commit.
      const current=await run(['meta'],'readonly',tx=>request(tx.objectStore('meta').get('state')));
      if(!current){
        const original=readLegacy(raw,prefix,allKeys),data=await proofGate.normalize(original);
        prepared={original,data};
      }
    }
    const result=await run(['records','meta','backups'],'readwrite',async tx=>{
      const meta=tx.objectStore('meta'), old=await request(meta.get('state'));
      if(old){
        if(!Number.isSafeInteger(old.revision)||old.revision<1)throw Error('Marqueur invalide');
        const original=await request(tx.objectStore('backups').get(old.reconciliationRevision?'reconcile-'+old.reconciliationRevision+'-historical':'before-migration'));
        if(!original||!sameLegacy(original.data,readLegacy(raw,prefix,allKeys)))throw Error('Source historique modifiée : migration à réconcilier');
        baseline=original.data;baselineEpoch=old.reconciliationRevision||0;
        return {revision:old.revision,migrated:false};
      }
      const original=readLegacy(raw,prefix,allKeys);
      if(proofGate&&(!prepared||!sameLegacy(original,prepared.original)))throw Error('Source historique modifiée : réessaie la migration');
      const originalData=prepared?prepared.data:normalize(original,parseBackup), records=prepared?encodeValidatedPedagogy(originalData):encode(originalData);
      baseline=original;baselineEpoch=0;
      const store=tx.objectStore('records');
      if(await request(store.count())||await request(tx.objectStore('backups').count())||(protectedRuntime&&raw.getItem(witness)!==null))throw Error('Données IndexedDB sans marqueur : récupération nécessaire');
      if(proofGate&&!sameLegacy(original,readLegacy(raw,prefix,allKeys)))throw Error('Source historique modifiée : réessaie la migration');
      writeDiff(store,new Map(),records);
      tx.objectStore('backups').put({schema,at:new Date().toISOString(),data:original},'before-migration');
      tx.objectStore('backups').put({schema,at:new Date().toISOString(),data:originalData},'initial');
      meta.put({revision:1,migratedAt:new Date().toISOString()},'state');
      return {revision:1,migrated:true};
    });
    if(protectedRuntime)raw.setItem(witness,'1');
    return result;
  }
  // Détecte les écritures d'une ancienne version sans jamais fusionner les deux sources.
  function assertLegacyUnchanged(meta){if(meta&&baselineEpoch!==(meta.reconciliationRevision||0))throw Error('Réconciliation effectuée dans un autre onglet : recharge Língua.');if(!baseline||!sameLegacy(baseline,readLegacy(raw,prefix,allKeys)))throw Error('Source historique modifiée : exporte les deux copies et ferme les anciens onglets.');}
  function legacySnapshot(){return readLegacy(raw,prefix,allKeys);}
  async function revision(){return run(['meta'],'readonly',async tx=>{const meta=await check(tx);if(baselineEpoch!==undefined&&baselineEpoch!==(meta.reconciliationRevision||0))throw Error('Réconciliation effectuée dans un autre onglet : recharge Língua.');return meta.revision;});}
  async function snapshot(){return run(['records','meta'],'readonly',async tx=>{const meta=await check(tx);return {revision:meta.revision,data:decodePedagogy(await allRecords(tx.objectStore('records')))};});}
  // Lecture destinée à l'écran : aucune preuve non vérifiée n'est publiée dans le cache actif.
  async function verifiedSnapshot(){
    if(!proofGate)return snapshot();
    for(let i=0;i<3;i++){
      const state=await snapshot();await verifyData(state.data);
      const current=await snapshot();
      if(current.revision===state.revision){
        if(!sameLegacy(current.data,state.data))throw Error('Données modifiées sans changement de révision');
        if(await revision()===state.revision)return state;
      }
    }
    throw Object.assign(Error('Révision obsolète : progression modifiée pendant la vérification'),{code:'LINGUA_STALE_VERIFICATION'});
  }
  // Lecture ciblée : aucun historique d’un autre module n’est chargé.
  async function readModule(module,{includeHistory=true}={}){
    return run(['records','meta'],'readonly',async tx=>{
      const meta=await check(tx), store=tx.objectStore('records');
      const [answers,history,proof,reviews,global,pilot]=await Promise.all([['answers',module],['history',module],['proof',module],['reviews',module],['answers','global'],['pilot','meta']].map(k=>!includeHistory&&['history','proof'].includes(k[0])?undefined:request(store.get(recordId(...k)))));
      return {revision:meta.revision,answers:fromEntries(answers||[]),history:fromEntries(history||[]),proof:proof??null,reviews:fromEntries(reviews||[]),global:fromEntries(global||[]),earned:pilot?.metadata?.earned||[]};
    });
  }
  // Le callback synchrone utilise les moteurs existants sur un état frais et révocable.
  // Toutes les mutations concurrentes des différents onglets sont sérialisées par IndexedDB.
  // Prépare une mutation sur une copie privée et révoque le contexte avant tout await.
  function stageMutation(data,operation,provisional){
      let live=true;
      const guard=()=>{if(!live)throw Error('Contexte révoqué');};
      const validate=(k,v)=>{guard();return provisional?provisional.valid(k,v):valid(k,v);};
      const context=Object.freeze({getItem(k){guard();return data[k]??null;},keys(){guard();return Object.keys(data);},setItem(k,v){guard();if(!allowedKey(k)||!validate(k,v))throw Error('Données pédagogiques invalides');data[k]=v;},removeItem(k){guard();if(!allowedKey(k)||activeExam(data,validate))throw Error('Suppression interdite');delete data[k];}});
      if(provisional)bindMutationValidator(context,validate);
      let result;
      try{result=operation(context);if(result&&typeof result.then==='function'){result.catch(()=>{});throw Error('Le callback doit être synchrone');}}finally{live=false;}
    return result;
  }
  async function mutateVerified(operation,{practice,expectedRevision,returnData,checkLegacy}){
    const base=await run(['records','meta'],'readonly',async tx=>{
      const meta=await check(tx);
      if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      if(checkLegacy)assertLegacyUnchanged(meta);
      return {meta,records:await allRecords(tx.objectStore('records'))};
    });
    const data=decodePedagogy(base.records);
    await verifyData(data);
    if(practice&&verifiedActiveExam(data))throw Error('Examen actif');
    const provisional=proofGate.stage(),result=stageMutation(data,operation,provisional);
    if(result!==false){await provisional.complete();await verifyData(data);}
    const after=result===false?base.records:encodeValidatedPedagogy(data);
    // Le callback ne sera jamais rejoué : révision, époque et octets de départ doivent toujours correspondre.
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx),store=tx.objectStore('records');
      if(meta.revision!==base.meta.revision||(meta.reconciliationRevision||0)!==(base.meta.reconciliationRevision||0))throw Error('Révision obsolète pendant la vérification');
      const current=await allRecords(store);
      if(!sameRecords(current,base.records))throw Error('Données modifiées pendant la vérification');
      if(checkLegacy)assertLegacyUnchanged(meta);
      if(result===false)return {result,revision:meta.revision,...(returnData?{data:decodePedagogy(current)}:{})};
      if(!sameRecords(current,after)){
        if(!Number.isSafeInteger(meta.revision+1))throw Error('Révision invalide');
        writeDiff(store,current,after);meta.revision++;tx.objectStore('meta').put(meta,'state');
      }
      return {result,revision:meta.revision,...(returnData?{data}:{})};
    });
  }
  async function mutate(operation,{practice=false,expectedRevision,returnData=false,checkLegacy=false}={}){
    if(proofGate)return mutateVerified(operation,{practice,expectedRevision,returnData,checkLegacy});
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx);
      if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'), before=await allRecords(store), data=decodePedagogy(before);
      if(checkLegacy)assertLegacyUnchanged(meta);
      if(practice&&activeExam(data,valid))throw Error('Examen actif');
      const result=stageMutation(data,operation);
      if(result===false)return {result,revision:meta.revision,...(returnData?{data:decodePedagogy(before)}:{})};
      const after=encode(data);
      if(checkLegacy)assertLegacyUnchanged(meta);
      const changed=before.size!==after.size||[...after].some(([k,v])=>!before.has(k)||!same(before.get(k),v));
      if(changed){writeDiff(store,before,after);meta.revision++;tx.objectStore('meta').put(meta,'state');}
      return {result,revision:meta.revision,...(returnData?{data}: {})};
    });
  }
  // Chemin rapide réservé aux réponses non notées : ne relit ni preuves ni historiques.
  async function setPractice(module,kind,id,value,{expectedRevision,checkLegacy=false}={}){
    if(typeof module!=='string'||!module||module==='global'||!['practice','navigation','profile'].includes(kind)||typeof id!=='string'||!id||typeof value!=='string')throw Error('Réponse non pédagogique ou non autorisée');
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx);
      if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'), key=recordId('answers',module);
      const [global,entries,pilot]=await Promise.all([request(store.get(recordId('answers','global'))),request(store.get(key)),request(store.get(recordId('pilot','meta')))]);
      if(checkLegacy)assertLegacyUnchanged(meta);
      if(global?.some(([k,v])=>k===recordId('global','exam-session','active')&&v))throw Error('Examen actif');
      if(entries&&!pilot)throw Error('Registre pédagogique incomplet');
      if(!pilot)store.put({metadata:{schema:1,earned:[]},hasProofs:false},recordId('pilot','meta'));
      const updated=new Map(entries||[]), answer=recordId(module,kind,id);
      if(updated.get(answer)===value)return meta.revision;
      updated.set(answer,value);store.put([...updated],key);
      meta.revision++;tx.objectStore('meta').put(meta,'state');return meta.revision;
    });
  }
  // Enregistre un brouillon officiel sans charger les preuves : session, génération et question sont contrôlées.
  async function setDraft(module,kind,id,value,generation,{expectedRevision,checkLegacy=false}={}){
    const answer=recordId(module,kind,id);
    if(!examIds.has(module)||typeof value!=='string'||typeof generation!=='string'||!((kind==='exam'&&questionKnown(module,id))||(kind==='exam-state'&&id==='focus'&&questionKnown(module,value))))throw Error('Brouillon officiel invalide');
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx);if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'),key=recordId('answers',module);
      const [global,entries,pilot]=await Promise.all([request(store.get(recordId('answers','global'))),request(store.get(key)),request(store.get(recordId('pilot','meta')))]);
      if(checkLegacy)assertLegacyUnchanged(meta);
      const row=new Map(entries||[]),session=new Map(global||[]);
      if(!pilot||session.get(recordId('global','exam-session','active'))!==module||row.get(recordId(module,'exam-session','status'))==='paused'||row.get(recordId(module,'exam-state','finished'))==='1'||(row.get(recordId(module,'exam-state','generation'))||'0')!==generation)throw Error('Tentative modifiée, suspendue ou terminée');
      if(row.get(answer)===value)return meta.revision;row.set(answer,value);store.put([...row],key);meta.revision++;tx.objectStore('meta').put(meta,'state');return meta.revision;
    });
  }
  // Réutilise les règles de révision espacée sur le seul compartiment concerné.
  async function recordReview(module,activity,status,{expectedRevision,checkLegacy=false}={}){
    if(typeof module!=='string'||!module||typeof activity?.section!=='string'||!activity.section||typeof activity?.id!=='string'||!activity.id)throw Error('Activité de révision invalide');
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx);if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'),key=recordId('reviews',module),metaKey=recordId('review','meta');
      const [global,entries,reviewMeta]=await Promise.all([request(store.get(recordId('answers','global'))),request(store.get(key)),request(store.get(metaKey))]);
      if(checkLegacy)assertLegacyUnchanged(meta);if(global?.some(([k,v])=>k===recordId('global','exam-session','active')&&v))throw Error('Examen actif');
      if((entries&&!reviewMeta)||(reviewMeta&&reviewMeta.schema!==1))throw Error('Registre de révisions incomplet');
      const original=JSON.stringify({...reviewMeta,schema:1,items:fromEntries(entries||[])});if(!validOther(reviewKey,original))throw Error('Révisions invalides');
      let serialized=original;
      const reviews=reviewStorage({getItem:()=>serialized,setItem:(_,v)=>{serialized=v;}},'/Lingua/');
      const result=reviews.record(module,activity,status);if(!result)return {result:false,revision:meta.revision};
      if(!validOther(reviewKey,serialized))throw Error('Révisions invalides');
      const {items}=JSON.parse(serialized);if(!reviewMeta)store.put({schema:1},metaKey);store.put(Object.entries(items),key);meta.revision++;tx.objectStore('meta').put(meta,'state');return {result:true,revision:meta.revision,items};
    });
  }
  // Écrit une clé non officielle sans relire les historiques ; comparaison avec la valeur connue de l'écran.
  async function setValue(k,v,{expectedValue,expectedRevision,checkLegacy=false}={}){
    if(!allowedKey(k)||[pilotKey,reviewKey].includes(k)||!validOther(k,v))throw Error('Écriture directe interdite ou invalide');
    return run(['records','meta'],'readwrite',async tx=>{
      const meta=await check(tx);if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'),key=recordId('legacy',k),previous=await request(store.get(key));
      if(checkLegacy)assertLegacyUnchanged(meta);
      if(criticalKeys.includes(k)){const global=await request(store.get(recordId('answers','global')));if(global?.some(([id,v])=>id===recordId('global','exam-session','active')&&v))throw Error('Examen actif');}
      if(expectedValue!==undefined&&(previous??null)!==expectedValue)throw Error('Données modifiées dans un autre onglet : actualise avant de sauvegarder.');
      if(previous===v)return meta.revision;store.put(v,key);meta.revision++;tx.objectStore('meta').put(meta,'state');return meta.revision;
    });
  }
  // Crée une sauvegarde cohérente de toutes les clés au sein d'une seule transaction.
  async function checkpoint(key='manual',{checkLegacy=false}={}){
    if(!['manual','latest'].includes(key))throw Error('Nom de sauvegarde non autorisé');
    // Le rejeu des preuves précède la transaction ; la copie ne peut pas changer entre les deux.
    const base=proofGate?await verifiedSnapshot():null;
    return run(['records','meta','backups'],'readwrite',async tx=>{
      const meta=await check(tx),data=decodePedagogy(await allRecords(tx.objectStore('records')));if(checkLegacy)assertLegacyUnchanged(meta);
      if(base){if(meta.revision!==base.revision||!sameLegacy(data,base.data))throw Error('Révision obsolète pendant la vérification');}
      else encode(data);
      tx.objectStore('backups').put({schema,at:new Date().toISOString(),data,revision:meta.revision},key);return meta.revision;
    });
  }
  // Restauration ou réinitialisation atomique, avec sauvegarde préalable dans la même transaction.
  async function restore(data,{expectedRevision,checkLegacy=false}={}){
    let prepared,base;
    if(proofGate){
      const captured={...data};
      base=await verifiedSnapshot();
      if(expectedRevision!==undefined&&expectedRevision!==base.revision)throw Error('Révision obsolète');
      if(verifiedActiveExam(base.data))throw Error('Examen actif');
      // Copie normalisée et vérifiée avant le commit, indépendante du fichier de l'appelant.
      prepared=await proofGate.normalize(captured);
    }
    return run(['records','meta','backups'],'readwrite',async tx=>{
      const meta=await check(tx);
      if(expectedRevision!==undefined&&expectedRevision!==meta.revision)throw Error('Révision obsolète');
      const store=tx.objectStore('records'), before=await allRecords(store), previous=decodePedagogy(before);
      if(checkLegacy)assertLegacyUnchanged(meta);
      if(base&&(meta.revision!==base.revision||!sameLegacy(previous,base.data)))throw Error('Révision obsolète pendant la vérification');
      if(base?verifiedActiveExam(previous):activeExam(previous,valid))throw Error('Examen actif');
      const after=prepared?encodeValidatedPedagogy(prepared):encode(normalize(data,parseBackup));
      tx.objectStore('backups').put({schema,at:new Date().toISOString(),data:previous,revision:meta.revision},'before-restore');
      writeDiff(store,before,after);meta.revision++;tx.objectStore('meta').put(meta,'state');
      return meta.revision;
    });
  }
  // Examine un conflit sans modifier les sources. La réconciliation est limitée aux runtimes protégés.
  function requireReconciliation(){if(!protectedRuntime)throw Error('Réconciliation réservée à develop ou préproduction');}
  // Capture les deux sources et la révision avant tout chargement de référentiel.
  async function reconciliationSource(){
    requireReconciliation();
    return run(['records','meta','backups'],'readonly',async tx=>{
      const meta=await check(tx),backups=tx.objectStore('backups');
      const original=await request(backups.get(meta.reconciliationRevision?'reconcile-'+meta.reconciliationRevision+'-historical':'before-migration'));
      if(!original)throw Error('Source de référence indisponible');
      const historical=legacySnapshot(),records=await allRecords(tx.objectStore('records')),indexed=decodePedagogy(records);
      if(sameLegacy(original.data,historical))throw Error('Aucune divergence historique à réconcilier');
      return {meta,historical,indexed,records};
    });
  }
  async function previewReconciliation(){
    const base=await reconciliationSource();
    await verifyData(base.indexed);
    let historicalProblem=null;
    try{await proofGate.normalize(base.historical);}catch(e){historicalProblem=e.message;}
    // Une source invalide peut être archivée, mais ne doit jamais devenir la progression active.
    const current=await reconciliationSource();
    if(current.meta.revision!==base.meta.revision||!sameRecords(current.records,base.records)||!sameLegacy(current.historical,base.historical))throw Error('Diagnostic obsolète : actualise le diagnostic');
    return {revision:base.meta.revision,historical:base.historical,indexed:base.indexed,historicalProblem,indexedExam:verifiedActiveExam(base.indexed)};
  }
  // Archive les deux versions et accepte uniquement le choix explicite sur une révision encore identique.
  // Aucun chargement de fragment dans la transaction d'écriture.
  async function reconcile(choice,preview){
    requireReconciliation();
    if(!['indexed','historical'].includes(choice)||!preview||!Number.isSafeInteger(preview.revision)||!preview.historical||!preview.indexed)throw Error('Choix de récupération invalide');
    const captured={revision:preview.revision,historical:{...preview.historical},indexed:{...preview.indexed}};
    const base=await reconciliationSource();
    if(base.meta.revision!==captured.revision||!sameLegacy(base.indexed,captured.indexed))throw Error('Révision obsolète : actualise le diagnostic');
    if(!sameLegacy(base.historical,captured.historical))throw Error('Source historique modifiée : actualise le diagnostic');
    await verifyData(base.indexed);
    if(choice==='historical'&&verifiedActiveExam(base.indexed))throw Error('Examen IndexedDB actif : conserve IndexedDB pour reprendre l’examen');
    let after=base.records;
    if(choice==='historical'){
      const normalized=await proofGate.normalize(base.historical);
      after=encodeValidatedPedagogy(normalized);
    }
    const result=await run(['records','meta','backups'],'readwrite',async tx=>{
      const meta=await check(tx),backups=tx.objectStore('backups'),store=tx.objectStore('records');
      if(meta.revision!==base.meta.revision||(meta.reconciliationRevision||0)!==(base.meta.reconciliationRevision||0))throw Error('Révision obsolète : actualise le diagnostic');
      const original=await request(backups.get(meta.reconciliationRevision?'reconcile-'+meta.reconciliationRevision+'-historical':'before-migration'));
      const historical=legacySnapshot();
      if(!original||sameLegacy(original.data,historical))throw Error('Aucune divergence historique à réconcilier');
      if(!sameLegacy(base.historical,historical))throw Error('Source historique modifiée : actualise le diagnostic');
      const before=await allRecords(store),indexed=decodePedagogy(before);
      if(!sameRecords(before,base.records))throw Error('Données IndexedDB modifiées : actualise le diagnostic');
      if(!sameLegacy(historical,legacySnapshot()))throw Error('Source historique modifiée : actualise le diagnostic');
      const next=meta.revision+1,at=new Date().toISOString();
      if(!Number.isSafeInteger(next))throw Error('Révision invalide');
      for(const [kind,data] of [['indexed',indexed],['historical',historical]])backups.put({schema,at,data,revision:meta.revision,choice},'reconcile-'+next+'-'+kind);
      if(choice==='historical')writeDiff(store,before,after);
      meta.revision=next;meta.reconciliationRevision=next;tx.objectStore('meta').put(meta,'state');
      return {revision:next,historical};
    });
    baseline=result.historical;baselineEpoch=result.revision;
    // Un ancien client peut encore écrire hors Web Locks : la prochaine ouverture reste bloquée si la source bouge.
    try{assertLegacyUnchanged();}catch{throw Error('Réconciliation archivée, mais la source historique a encore changé : actualise le diagnostic.');}return result.revision;
  }
  // Relit la paire archivée la plus récente, même après rechargement et sans toucher aux données.
  async function lastReconciliation(){
    requireReconciliation();
    return run(['meta','backups'],'readonly',async tx=>{
      const meta=await check(tx);if(!meta.reconciliationRevision)return null;
      const backups=tx.objectStore('backups'),rev=meta.reconciliationRevision;
      const [indexed,historical]=await Promise.all(['indexed','historical'].map(k=>request(backups.get('reconcile-'+rev+'-'+k))));
      if(!indexed||!historical)throw Error('Archives de réconciliation incomplètes');
      return {revision:rev,indexed,historical};
    });
  }
  // Un fichier de progression externe est une source explicite, jamais un diagnostic brut.
  async function previewExternalRecovery(backup){
    if(!protectedRuntime||raw.getItem(witness)!=='1')throw Error('Récupération externe réservée à une base develop ou préproduction précédemment activée');
    if(backup?.app!=='Lingua'||backup.schema!==schema||!backup.data||Array.isArray(backup.data)||typeof backup.data!=='object'||!Object.keys(backup.data).length)throw Error('Sauvegarde externe invalide : un export Lingua schema 3 est requis');
    // Capture des chaînes avant le digest ; le fichier et la source brute restent intacts.
    const captured={...backup.data},historical=legacySnapshot();
    // L'historique reste intact, mais un examen éventuellement actif exige une recette supervisée.
    if(Object.hasOwn(historical,pilotKey))await verifyData({[pilotKey]:historical[pilotKey]});
    if(verifiedActiveExam(historical))throw Error('Examen actif dans la source historique : récupération supervisée nécessaire');
    // Contrairement à une migration historique, le fichier externe doit être valide avant normalisation.
    try{await verifyData(captured);}catch(e){if(/Référentiel.*indisponible/.test(e.message))throw e;throw Error('Sauvegarde externe invalide : '+e.message);}
    const data=await proofGate.normalize(captured);
    if(raw.getItem(witness)!=='1'||!sameLegacy(historical,legacySnapshot()))throw Error('Source historique modifiée : actualise le diagnostic');
    return {data,historical,activeExam:verifiedActiveExam(data)};
  }
  // Création autorisée uniquement sur les trois magasins vides. Aucun effacement ni remplacement.
  async function recoverExternal(preview){
    if(!preview?.data||!preview.historical)throw Error('Diagnostic externe requis');
    const captured={data:{...preview.data},historical:{...preview.historical}};
    const verified=await previewExternalRecovery({app:'Lingua',schema,data:captured.data});
    if(!sameLegacy(verified.historical,captured.historical))throw Error('Source historique modifiée : actualise le diagnostic');
    const records=encodeValidatedPedagogy(verified.data);
    await transact(await open(true),['records','meta','backups'],'readwrite',async tx=>{
      const store=tx.objectStore('records'),meta=tx.objectStore('meta'),backups=tx.objectStore('backups');
      const counts=await Promise.all([store,meta,backups].map(s=>request(s.count())));
      if(counts.some(Boolean))throw Error('IndexedDB non vide : aucune donnée ne sera remplacée');
      if(raw.getItem(witness)!=='1'||!sameLegacy(verified.historical,legacySnapshot()))throw Error('Source historique modifiée : actualise le diagnostic');
      const at=new Date().toISOString();
      writeDiff(store,new Map(),records);
      backups.put({schema,at,data:verified.historical},'before-migration');
      backups.put({schema,at,data:verified.data},'initial');
      backups.put({schema,at,data:verified.data},'external-recovery');
      meta.put({revision:1,migratedAt:at,recoveredAt:at},'state');
    });
    baseline=verified.historical;baselineEpoch=0;
    try{assertLegacyUnchanged();}catch{throw Error('Sauvegarde externe enregistrée, mais source historique modifiée : recharge Língua.');}
    return 1;
  }
  // Export de diagnostic indépendant du marqueur et du décodage, jamais importé comme progression.
  async function rawDiagnostic(){
    requireReconciliation();
    return run(['records','meta','backups'],'readonly',async tx=>{
      const stores={};for(const k of ['records','meta','backups'])stores[k]=[...await allRecords(tx.objectStore(k))];
      return {format:'lingua-indexed-diagnostic-v1',database:name,stores};
    });
  }
  async function readBackup(key){return run(['backups'],'readonly',tx=>request(tx.objectStore('backups').get(key)));}
  function close(){dbConnection?.close();dbConnection=undefined;opening=undefined;}
  return {initialize,snapshot,verifiedSnapshot,revision,readModule,mutate,setPractice,setDraft,recordReview,setValue,checkpoint,restore,reset:options=>restore({},options),readBackup,rawDiagnostic,previewExternalRecovery,recoverExternal,previewReconciliation,reconcile,lastReconciliation,assertLegacyUnchanged,legacySnapshot,close};
}
