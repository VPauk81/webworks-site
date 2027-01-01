const CACHE='zr-v4';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const req=e.request, url=new URL(req.url);
  if(req.method!=='GET'||url.pathname.startsWith('/api/')||url.pathname.startsWith('/admin')) return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE), old=await cache.match(req,{ignoreSearch:req.mode==='navigate'});
    const net=fetch(req).then(r=>{ if((r.ok&&!r.redirected)||r.type==='opaque') cache.put(req,r.clone()); return r; });
    // страницы и их код: сначала свежая из интернета, чтобы обновления доходили; без интернета из памяти
    if(req.mode==='navigate'||/\/(app|i18n)\.js$/.test(url.pathname)) return net.catch(()=>old||Response.error());
    if(old){ e.waitUntil(net.catch(()=>{})); return old; }
    return net;
  })());
});
