const CACHE='honban-v16';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('honban-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function put(req,res){if(res&&res.ok&&!res.redirected)await (await caches.open(CACHE)).put(req,res.clone());return res}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const page=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('.html');
 if(page){
  // ページ本体：まず最新版を取りに行く（ブラウザの一時保存も確認し直す）。電波がない・遅いときだけ手元の版
  e.respondWith((async()=>{
   const net=fetch(req,{cache:'no-cache'}).then(r=>put(req,r));
   const slow=new Promise(ok=>setTimeout(ok,4000,null));
   try{const r=await Promise.race([net,slow]);if(r)return r}catch(err){}
   const hit=await caches.match(req,{ignoreSearch:true})||await caches.match('./index.html');
   if(hit){e.waitUntil(net.catch(()=>{}));return hit}
   return net;
  })());
  return;
 }
 // アイコンなど：手元の版をすぐ返し、裏で新しくする
 const net=fetch(req).then(r=>put(req,r));e.waitUntil(net.then(()=>{},()=>{}));
 e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||net));
});
