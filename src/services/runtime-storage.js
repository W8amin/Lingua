import {protectedIndexedPath,allowed,answerKey,createStorage,namespace,parseBackup,schema,snapshot,valid} from './storage.js';
import {createIndexedPedagogy} from './indexed-pedagogy.js';
import {examLock} from './exam-lock.js';
import {reviewStorage} from './review.js';
import {pilotStorage} from './pilot-storage.js';

const PILOT='lingua-pilot-v1', REVIEW='lingua-review-v1';
export const usesIndexedRuntime=protectedIndexedPath;
const emptyPilot=()=>({schema:1,answers:{},earned:[]});
const keyOf=(module,kind,id)=>JSON.stringify([module,kind,id]);

// La production reste sur l'ancienne source jusqu'à validation de la recette develop.
function legacyRuntime(raw,idb,path,manager){
  const storage=createStorage(raw,idb,path,manager,true),prefix=namespace(path);
  // Compte aussi les mutations historiques asynchrones pour protéger une fermeture immédiate.
  const legacyWrite=storage.withPilotWrite.bind(storage);let writePending=0;
  async function trackedWrite(operation,options){writePending++;try{return await legacyWrite(operation,options);}finally{writePending--;}}
  return Object.assign(storage,{indexed:false,withPilotWrite:trackedWrite,async setItemAsync(k,v){storage.setItem(k,String(v));return true;},
    async savePractice(module,kind,id,value){return storage.withPilotWrite(tx=>pilotStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).set(module,kind,id,value),{practice:true});},
    async saveExamDraft(module,kind,id,value,generation){return storage.withPilotWrite(tx=>pilotStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).set(module,kind,id,value,generation));},
    async recordReview(module,activity,status){return storage.withPilotWrite(tx=>reviewStorage({getItem:k=>tx.getItem(k.slice(prefix.length)),setItem:(k,v)=>tx.setItem(k.slice(prefix.length),v)},path).record(module,activity,status),{practice:true});},
    snapshotCached(){return snapshot(storage);},async snapshotFresh(){return snapshot(storage);},async refresh(){return false;},subscribe(){return ()=>{};},pending:()=>writePending,
    async emergencyCopies(){return {historical:snapshot(storage),indexed:null};},close(){}});
}

// Adaptateur asynchrone utilisé par les écrans. Toutes les clés autorisées vivent dans une seule base,
// afin que restauration/réinitialisation (progression et préférences) soient réellement atomiques.
export function createRuntimeStorage(raw,idb,path,manager,{channelFactory,onError=()=>{}}={}){
  if(!usesIndexedRuntime(path))return legacyRuntime(raw,idb,path,manager);
  const prefix=namespace(path), backend=createIndexedPedagogy(raw,idb,path,{allKeys:true}),lock=examLock(manager,prefix);
  let cache=null,pilot=null,pilotDirty=false,revision=0,initPromise,blocked=null,pending=0,writePending=0,tail=Promise.resolve();
  const listeners=new Set(),pendingValues=new Map(),writeBaseline=new Map();
  let channel,broadcastDirty=false,broadcastJob=null,closed=false;
  try{channel=channelFactory?.('lingua-active-'+prefix);}catch{/* Le rafraîchissement au focus reste disponible. */}
  // La file locale préserve l'ordre des interactions et IndexedDB sérialise les autres onglets.
  function enqueue(fn){pending++;const job=tail.then(fn);tail=job.catch(()=>{}).finally(()=>{pending--;});return job;}
  function report(e){try{onError(e)}catch{}}
  function fail(e){blocked=e;report(e);throw e;}
  function usable(){if(!cache)throw blocked||Error('Sauvegarde en cours de chargement');}
  function guard(){usable();if(blocked)throw blocked;try{backend.assertLegacyUnchanged()}catch(e){fail(e);}}
  function adopt(state,{trusted=false}={}){
    const {data,revision:next}=state;
    if(!trusted&&Object.entries(data).some(([k,v])=>!valid(k,v)))throw Error('Sauvegarde IndexedDB invalide : exporte une copie avant récupération.');
    if(!cache)for(const [k,v] of Object.entries(data))if(![PILOT,REVIEW].includes(k))writeBaseline.set(k,v);
    cache={...data};pilot=Object.hasOwn(data,PILOT)?JSON.parse(data[PILOT]):emptyPilot();pilotDirty=false;revision=next;
  }
  function readCache(k){usable();if(k===PILOT&&pilotDirty){cache[PILOT]=JSON.stringify(pilot);pilotDirty=false;}return Object.hasOwn(cache,k)?cache[k]:null;}
  function getItem(k){const v=readCache(k);if(![PILOT,REVIEW].includes(k))writeBaseline.set(k,v);return v;}
  function keys(){usable();return Object.keys(cache);}
  function publish(){try{channel?.postMessage({revision});}catch{}}
  function notify(){for(const f of listeners){try{f(revision)}catch(e){report(e)}}}
  async function refreshCore(){
    let rev;try{rev=await backend.revision();}catch(e){fail(e);}if(cache&&rev===revision)return false;
    try{const state=await backend.verifiedSnapshot();backend.assertLegacyUnchanged();adopt(state,{trusted:true});}catch(e){
      // Une révision concurrente ne signifie pas une corruption : le prochain rafraîchissement peut réussir.
      if(e.code==='LINGUA_STALE_VERIFICATION')throw e;fail(e);
    }return true;
  }
  function initialize(){
    if(initPromise)return initPromise;
    initPromise=enqueue(async()=>{
      if(!lock.supported)throw Error('Mode lecture seule : Web Locks est nécessaire pour protéger la migration.');
      await lock.run(async()=>{await backend.initialize();adopt(await backend.verifiedSnapshot(),{trusted:true});guard();});
      return true;
    }).catch(e=>fail(e));return initPromise;
  }
  // La réussite n'est annoncée qu'après la fin de transaction, jamais après le seul put().
  function write(operation){writePending++;return enqueue(async()=>{guard();return lock.run(async()=>{guard();const external=await refreshCore();let result;try{result=await operation();}finally{if(external)setTimeout(notify,0);}try{backend.assertLegacyUnchanged()}catch(e){blocked=Error('Écriture IndexedDB validée, mais ancienne source modifiée : exporte les deux copies et ferme les anciens onglets.');report(blocked);publish();throw blocked;}publish();return result;});}).finally(()=>{writePending--;});}
  async function withPilotWrite(operation,{practice=false}={}){
    return write(async()=>{
      const state=await backend.mutate(operation,{practice,expectedRevision:revision,returnData:true,checkLegacy:true});
      adopt(state,{trusted:state.result!==false});return state.result;
    });
  }
  function savePractice(module,kind,id,value){
    return write(async()=>{
      const next=await backend.setPractice(module,kind,id,String(value),{expectedRevision:revision,checkLegacy:true});
      // Actualise uniquement la réponse concernée, sans reconstruire ni revalider les preuves.
      if(next!==revision){pilot.answers[keyOf(module,kind,id)]=String(value);if(!Object.hasOwn(cache,PILOT))cache[PILOT]='';pilotDirty=true;revision=next;}
      return true;
    });
  }
  function saveExamDraft(module,kind,id,value,generation){return write(async()=>{
    const next=await backend.setDraft(module,kind,id,String(value),generation,{expectedRevision:revision,checkLegacy:true});
    if(next!==revision){pilot.answers[keyOf(module,kind,id)]=String(value);pilotDirty=true;revision=next;}return true;
  });}
  function recordReview(module,activity,status){return write(async()=>{
    const result=await backend.recordReview(module,activity,status,{expectedRevision:revision,checkLegacy:true});
    if(!result.result)return false;
    const review=cache[REVIEW]?JSON.parse(cache[REVIEW]):{schema:1,items:{}};
    for(const k of Object.keys(review.items))if(answerKey(k)?.[0]===module)delete review.items[k];
    Object.assign(review.items,result.items);cache[REVIEW]=JSON.stringify(review);revision=result.revision;return true;
  });}
  function setItemAsync(k,value){
    try{guard();const v=String(value);if(!allowed(k)||[PILOT,REVIEW].includes(k)||!valid(k,v))throw Error('Écriture directe non autorisée');
      // Compare à la dernière valeur connue par cet écran, y compris les écritures locales encore en file.
      const previous=pendingValues.has(k)?pendingValues.get(k).value:(writeBaseline.get(k)??null);
      if(previous===v&&pendingValues.has(k))return pendingValues.get(k).job;
      if(previous===v&&readCache(k)===v)return Promise.resolve(true);
      const entry={value:v};const job=write(async()=>{
        const next=await backend.setValue(k,v,{expectedValue:previous,expectedRevision:revision,checkLegacy:true});
        cache[k]=v;writeBaseline.set(k,v);revision=next;return true;
      }).finally(()=>{if(pendingValues.get(k)===entry)pendingValues.delete(k);});entry.job=job;pendingValues.set(k,entry);return job;
    }catch(e){return Promise.reject(e)}
  }
  // Une lecture de progression expose uniquement les données déjà validées en mémoire.
  function readPilot(){usable();return pilot;}
  // Les lectures vérifiées partagent le verrou des écritures, sans le reprendre dans write().
  function refresh(){return enqueue(()=>lock.run(async()=>{guard();const changed=await refreshCore();if(changed)notify();return changed;})).catch(e=>{if(blocked)notify();report(e);throw e});}
  // Regroupe les notifications d'une rafale de réponses ; conserve la dernière révision à lire.
  if(channel)channel.onmessage=()=>{
    if(closed||blocked)return;
    broadcastDirty=true;if(broadcastJob)return;
    broadcastJob=(async()=>{
      while(broadcastDirty&&!closed&&!blocked){
        broadcastDirty=false;
        try{await refresh();}catch(e){
          // Une seule nouvelle tentative en cas de contention hors verrou ou attente expirée.
          if(!closed&&!blocked&&(e.code==='LINGUA_STALE_VERIFICATION'||e.name==='AbortError'))
            try{await refresh();}catch{/* Un prochain événement ou focus relancera la lecture. */}
        }
      }
    })().finally(()=>{broadcastJob=null;});
  };
  function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
  function snapshotCached(){return Object.fromEntries(keys().map(k=>[k,readCache(k)]));}
  function snapshotFresh(){return enqueue(()=>lock.run(async()=>{guard();const changed=await refreshCore();if(changed)notify();return snapshotCached();}));}
  function checkpoint(key='manual'){return write(()=>backend.checkpoint(key,{checkLegacy:true}));}
  async function read(key){if(key==='latest'){const data=await snapshotFresh();return {schema,at:new Date().toISOString(),data,revision};}return backend.readBackup(key);}
  function restore(data,{expectedRevision}={}){
    const captured={...data};
    return write(async()=>{
      if(expectedRevision!==undefined&&expectedRevision!==revision)throw Error('La progression a changé : ouvre de nouveau la restauration.');
      const normalized=Object.keys(captured).length?parseBackup({app:'Lingua',schema,data:captured}):{};
      await backend.restore(normalized,{expectedRevision:revision,checkLegacy:true});adopt(await backend.verifiedSnapshot(),{trusted:true});writeBaseline.clear();for(const [k,v] of Object.entries(cache))if(![PILOT,REVIEW].includes(k))writeBaseline.set(k,v);return true;
    });
  }
  // Copie les deux sources en cas de divergence ou de corruption, sans écriture implicite.
  async function emergencyCopies(){let indexed=null,indexedError=null,historical=null,historicalError=null;try{historical=backend.legacySnapshot()}catch(e){historicalError=e.message;}try{indexed=(await backend.snapshot()).data}catch(e){indexedError=e.message;}return {historical,indexed,historicalError,indexedError};}
  // Accessible même si l'initialisation a échoué ; l'utilisateur doit recharger après le commit.
  function previewReconciliation(){return enqueue(()=>lock.run(()=>backend.previewReconciliation()));}
  function reconcile(choice,preview){
    const captured=preview?.historical&&preview.indexed?{...preview,historical:{...preview.historical},indexed:{...preview.indexed}}:preview;
    writePending++;return enqueue(()=>lock.run(async()=>{
      if(!blocked)throw Error('Récupération réservée au mode bloqué');
      revision=await backend.reconcile(choice,captured);
      // Aucun cache ancien ne peut reprendre les écritures après ce choix.
      blocked=Error('Réconciliation enregistrée : recharge Língua.');publish();return true;
    })).finally(()=>{writePending--;});
  }
  // Le diagnostic est conservé en mémoire et ne peut pas être remplacé entre lecture et confirmation.
  let externalPreview;
  function previewExternalRecovery(backup){const captured=backup?.data&&typeof backup.data==='object'&&!Array.isArray(backup.data)?{...backup,data:{...backup.data}}:backup;return enqueue(()=>lock.run(async()=>{
    if(!blocked||cache)throw Error('Récupération externe réservée à une initialisation bloquée');
    externalPreview=undefined;
    const preview=await backend.previewExternalRecovery(captured);
    externalPreview=preview;
    return {keys:Object.keys(preview.data).length,activeExam:preview.activeExam, historicalKeys:Object.keys(preview.historical).length};
  }));}
  function recoverExternal(){
    writePending++;return enqueue(()=>lock.run(async()=>{
      if(!blocked||cache||!externalPreview)throw Error('Diagnostic externe requis');
      const preview=externalPreview;externalPreview=undefined;
      revision=await backend.recoverExternal(preview);
      blocked=Error('Sauvegarde externe enregistrée : recharge Língua.');publish();return true;
    })).finally(()=>{writePending--;});
  }
  function close(){closed=true;channel?.close();backend.close();listeners.clear();}
  return {indexed:true,lockSupported:lock.supported,initialize,keys,getItem,readPilot,get revision(){return revision},get blocked(){return blocked},
    setItem(){throw Error('Utilise une sauvegarde asynchrone')},removeItem(){throw Error('Suppression directe interdite')},setItemAsync,savePractice,saveExamDraft,recordReview,withPilotWrite,refresh,subscribe,snapshotCached,snapshotFresh,checkpoint,read,restore,reset:options=>restore({},options),
    pending:()=>writePending,emergencyCopies,rawDiagnostic:()=>backend.rawDiagnostic(),previewReconciliation,reconcile,previewExternalRecovery,recoverExternal,lastReconciliation:()=>backend.lastReconciliation(),readModule:(m,options)=>backend.readModule(m,options),close};
}
