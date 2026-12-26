// La candidate reçoit une identité liée à ses fichiers lors de la construction.
const RELEASE=null;
const CACHE='lingua-shell-v083d2c3d1-'+encodeURIComponent(self.registration.scope);
const ASSETS=["./content/lesson-emphasis.js","./styles/account-layout.css","./styles/character-layout.css","./styles/course-layout.css","./styles/shell.css","./src/services/shell-navigation.js","./src/services/production-shell.js","./src/services/runtime-storage.js","./src/services/page-storage.js","./src/services/storage-recovery-ui.js","./src/services/indexed-pedagogy.js","./content/official-exams.js","./src/services/official-grading.js","./src/services/exam-lock.js","./src/exam-entry.js","./src/services/stroke-guide.js","./src/services/japanese-strokes.js","./src/services/lesson-layout.js","./content/cumulative-exams.js","./content/ja/A1/module-05.json","./content/ja/A1/module-04.json","./content/en/A1/module-05.json","./content/en/A1/module-04.json","./content/es/A1/module-05.json","./content/es/A1/module-04.json","./content/pt-BR/A1/module-05.json","./content/pt-BR/A1/module-04.json","./content/ja/A1/module-03.json","./content/en/A1/module-03.json","./content/es/A1/module-03.json","./content/pt-BR/A1/module-03.json","./src/services/japanese-display.js","./src/services/exam-display.js","./styles/pilot.css","./src/services/correction-policy.js","./content/enriched-manifest.js","./src/services/module-registry.js","./content/pt-BR/A1/module-02.json","./content/es/A1/module-02.json","./content/en/A1/module-02.json","./content/ja/A1/module-02.json","./content/pt-BR/A1/module-01.json","./content/es/A1/module-01.json","./content/en/A1/module-01.json","./content/ja/A1/module-01.json","./src/services/pilot-progression.js","./src/services/correction-router.js","./src/services/professional.js","./src/services/pilot-ux.js","./src/services/review.js","./src/services/pilot-storage.js","./src/japanese-lab.js","./src/services/japanese-writing.js","./src/services/pilot-exam.js","./pilot.html","./src/pilot.js","./src/services/pedagogy.js","./src/services/content.js","./src/services/correction-provider.js","./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./src/app.js", "./src/services/storage.js","./src/services/exam-index.generated.js","./src/services/exam-metadata.js", "./src/engines/animation.js", "./src/engines/correction.js", "./src/engines/exam.js", "./src/engines/immersion.js", "./src/engines/progression.js", "./src/engines/rewards.js", "./assets/concept.webp", "./styles/layer-01.css", "./styles/layer-05.css", "./styles/layer-04.css", "./styles/layer-06.css", "./styles/layer-03.css", "./styles/layer-02.css",     "./content/shared/advanced49.js", "./content/shared/native51.js", "./content/shared/notes44.js",        ];
// Develop et préproduction : une version du shell reste cohérente jusqu'à la fermeture de ses clients.
const DEVELOP=/^\/Lingua-(?:dev|preprod)(?:\/|$)/i.test(new URL(self.registration.scope).pathname);
const scope=new URL(self.registration.scope), shell=new Set(ASSETS.map(a=>new URL(a,scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(DEVELOP?ASSETS.map(a=>new Request(new URL(a,scope),{cache:'reload'})):ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lingua-shell-')&&k.endsWith(encodeURIComponent(self.registration.scope))&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(DEVELOP){
  // Pas de skipWaiting ni clients.claim : un ancien shell ne reçoit pas les modules de la version suivante.
  const url=new URL(e.request.url);url.search='';url.hash='';
  if(url.href===scope.href)url.href=new URL('./index.html',scope).href;
  if(shell.has(url.href)){e.respondWith(caches.open(CACHE).then(async c=>(await c.match(url.href))||Response.error()));return;}
  return;
}e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))))});

// Répond uniquement au protocole d'identité ; recense les pages de ce scope encore non contrôlées.
self.addEventListener('message',e=>{
  if(e.data?.type!=='lingua-shell-identity'||!e.ports[0])return;
  e.waitUntil((async()=>{
    const controlled=new Set((await self.clients.matchAll({type:'window'})).map(client=>client.id));
    const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const uncontrolled=all.filter(client=>client.url.startsWith(scope.href)&&!controlled.has(client.id)).length;
    e.ports[0].postMessage({release:RELEASE,scope:scope.href,uncontrolled});
  })());
});
