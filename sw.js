/* Subichess without a connection: keeps every file on the device. A new version is downloaded whole and used when you accept it. */
const V='subichess-40b8d50a62',F=["archivo.woff2", "chess.js", "core.js", "data.json", "icona-180.png", "icona-192.png", "icona-512.png", "icona-plena-512.png", "index.html", "manifest.webmanifest", "pos-bl.json", "pos-it.json", "pos-jb.json", "pos-ka.json", "pos-ki.json", "pos-x.json", "stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(['./',...F].map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('subichess-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='ara')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
