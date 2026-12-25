import {spawn} from 'node:child_process';
import {resolve} from 'node:path';

// Démarre un serveur privé par worker ; le port est réservé par listen(0), sans course entre processus.
export async function startWorkerServer({mode='develop',cwd=process.cwd(),timeout=45000}={}) {
 if(!['develop','production'].includes(mode))throw Error('Mode serveur de test inconnu : '+mode);
 const script=resolve(cwd,'tests',mode==='production'?'production-candidate-server.mjs':'server.js');
 const child=spawn(process.execPath,[script],{
  cwd,env:{...process.env,LINGUA_TEST_DYNAMIC_PORT:'1'},stdio:['ignore','pipe','pipe','ipc']
 });
 let output='',exited=false,stopPromise;
 const done=new Promise(resolveDone=>{
  child.once('close',()=>{exited=true;resolveDone();});
 });
 const append=chunk=>{output=(output+chunk.toString()).slice(-16000);};
 child.stdout.on('data',append);child.stderr.on('data',append);
 // Le processus de production relaie SIGTERM à son serveur et supprime ses répertoires temporaires.
 function stop(){
  if(!stopPromise)stopPromise=(async()=>{
   if(exited)return;
   child.kill('SIGTERM');
   let timer;
   try {
    await Promise.race([done,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Arrêt du serveur expiré')),10000);})]);
   }catch(error){child.kill('SIGKILL');await done;throw error;}
   finally{clearTimeout(timer);}
  })();
  return stopPromise;
 }
 try{
  const origin=await new Promise((resolveReady,reject)=>{
   const finish=(error,value)=>{
    clearTimeout(timer);
    child.stdout.off('data',onData);child.off('error',onError);child.off('close',onClose);
    if(error)reject(error);else resolveReady(value);
   };
   const onData=()=>{
    const match=output.match(/(?:^|\n)LINGUA_TEST_READY (\d+)\r?\n/);
    if(match)finish(null,'http://127.0.0.1:'+match[1]);
   };
   const onError=error=>finish(error);
   const onClose=()=>finish(Error('Serveur arrêté avant initialisation :\n'+output));
   const timer=setTimeout(()=>finish(Error('Démarrage du serveur expiré :\n'+output)),timeout);
   child.stdout.on('data',onData);child.once('error',onError);child.once('close',onClose);
  });
  const reset=async()=>{
   const response=await fetch(origin+'/__test/reset',{method:'POST',signal:AbortSignal.timeout(5000)});
   if(response.status!==204)throw Error('Réinitialisation du serveur refusée : '+response.status);
  };
  return {origin,reset,stop};
 }catch(error){await stop();throw error;}
}
