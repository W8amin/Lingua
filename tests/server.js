import {testPort} from './test-origin.js';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(), types={'.json':'application/json','.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
// Coupure réseau ciblée pour la recette : aucun fichier applicatif ne peut être servi.
const prefixes=['/Lingua/','/Lingua-dev/','/Lingua-preprod/'];
const unavailable=new Set();
// Uniquement la recette de transition peut choisir la référence historique vérifiée.
const legacy=process.env.LINGUA_LEGACY_ROOT?path.resolve(process.env.LINGUA_LEGACY_ROOT):null;
const observed=process.env.LINGUA_OBSERVED_ROOT?path.resolve(process.env.LINGUA_OBSERVED_ROOT):null;
const rollback=process.env.LINGUA_ROLLBACK_ROOT?path.resolve(process.env.LINGUA_ROLLBACK_ROOT):null;
let selected=root;
const server=http.createServer((req,res)=>{try{let u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(u==='/__test/observer'){
 // Document neutre, hors du scope /Lingua/ : Firefox ne doit pas naviguer vers une page d'erreur 404.
 if(req.method!=='GET'){res.writeHead(404).end();return}
 const body='<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Observateur de test</title></head><body>Observateur de test</body></html>';
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(body);return
}if(u==='/__test/reset'){
 // Un scénario neuf retrouve la candidate et un réseau ouvert, même après un échec.
 if(req.method!=='POST'){res.writeHead(405).end();return}
 selected=root;unavailable.clear();res.writeHead(204).end();return
}if(u==='/__test/release'){const release=new URL(req.url,'http://localhost').searchParams.get('release');if(!legacy||req.method!=='POST'||!['legacy','observed','candidate','rollback'].includes(release)||(release==='observed'&&!observed)||(release==='rollback'&&!rollback)){res.writeHead(400).end();return}selected=release==='legacy'?legacy:release==='observed'?observed:release==='rollback'?rollback:root;res.writeHead(204).end();return}if(u==='/__test/network'){const q=new URL(req.url,'http://localhost').searchParams,p=q.get('prefix'),state=q.get('state');if(req.method!=='POST'||!prefixes.includes(p)||!['down','up'].includes(state)){res.writeHead(400).end();return}if(state==='down')unavailable.add(p);else unavailable.delete(p);res.writeHead(204).end();return}const prefix=prefixes.find(p=>u.startsWith(p));if(unavailable.has(prefix)){req.socket.destroy();return}if(!prefix){res.writeHead(404).end();return}const serving=prefix==='/Lingua/'?selected:root;let f=path.resolve(serving,u.slice(prefix.length)||'index.html');if(!f.startsWith(serving+path.sep)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream',...(legacy?{'Cache-Control':'no-store'}:{})});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
// Le système attribue atomiquement un port libre au serveur de chaque worker.
const dynamic=process.env.LINGUA_TEST_DYNAMIC_PORT==='1';
server.listen(dynamic?0:testPort(),'127.0.0.1',()=>{
 if(dynamic)console.log('LINGUA_TEST_READY '+server.address().port);
});

// Un worker interrompu ne doit pas laisser son serveur privé vivant.
if(process.connected)process.once('disconnect',()=>process.exit(0));
