// Double de test déterministe : sérialisation, copie transactionnelle, abort et panne injectée.
// Ne prétend pas reproduire le cycle de vie ou les quotas d'IndexedDB des navigateurs.
// Le crochet de lecture simule les révisions externes sans toucher aux données persistées.
export function idbDouble({transformRead=(value)=>value}={}){
 const databases=new Map();let injectFailure=false;
 const reads={point:0,bulk:0};
 const api={reads,failNextWrite(){injectFailure=true;},open(name){
  const r={};setImmediate(()=>{
   const fresh=!databases.has(name);
   if(fresh)databases.set(name,{stores:new Map(),queue:Promise.resolve()});
   const db=databases.get(name);
   r.result={close(){},createObjectStore(k){db.stores.set(k,new Map());},transaction(names,mode){
    let staged,active=false,aborted=false,finished=false,pending=0,release;const queued=[];
    const tx={error:null,abort(){if(finished||aborted)throw Error('Transaction inactive');aborted=true;if(active)finish(false)},objectStore(k){return{
     get:key=>req(()=>{reads.point++;return transformRead(structuredClone(staged.get(k).get(key)),{store:k,key,names,mode});}),getAllKeys:()=>req(()=>{reads.bulk++;return [...staged.get(k).keys()]}),getAll:()=>req(()=>{reads.bulk++;return structuredClone([...staged.get(k).values()]);}),count:()=>req(()=>staged.get(k).size),
     put:(v,key)=>req(()=>{if(mode!=='readwrite')throw Error('Lecture seule');if(injectFailure){injectFailure=false;throw Error('Quota simulé');}staged.get(k).set(key,structuredClone(v));}),
     delete:key=>req(()=>{if(mode!=='readwrite')throw Error('Lecture seule');staged.get(k).delete(key);})
    }}};
    function finish(ok){if(finished)return;finished=true;if(ok&&mode==='readwrite')for(const [k,v] of staged)db.stores.set(k,v);release?.();if(ok)tx.oncomplete?.();else tx.onabort?.();}
    function idle(){setImmediate(()=>{if(!pending&&!finished&&!aborted)finish(true);});}
    function req(fn){const r={};if(aborted||finished)throw Error('Transaction inactive');pending++;const execute=()=>setImmediate(()=>{if(aborted||finished)return;try{r.result=fn();r.onsuccess?.();}catch(e){r.error=e;tx.error=e;r.onerror?.();tx.abort();}finally{pending--;idle();}});if(active)execute();else queued.push(execute);return r;}
    const previous=db.queue;db.queue=new Promise(r=>release=r);previous.then(()=>{active=true;staged=new Map(names.map(k=>[k,structuredClone(db.stores.get(k))]));if(aborted)finish(false);else{queued.forEach(fn=>fn());idle()}});return tx;
   }};
   if(fresh){let aborted=false;r.transaction={abort(){aborted=true;}};r.onupgradeneeded?.();if(aborted){databases.delete(name);r.error=Error('Upgrade annulé');r.onerror?.();return;}}r.onsuccess?.();
  });return r;
 }};return api;
}
