const CACHE="bank-v5";
const CORE=["./index.html","./manifest.json","./icon-192.png","./icon-512.png","./badge-96.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("bank-")&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// network first, cache only when offline
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==="navigate"?caches.match("./index.html"):Response.error()))));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();const go=e.notification.data&&e.notification.data.go;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{
    if(l.length){if(go)l[0].postMessage({go});return l[0].focus()}
    return self.clients.openWindow("./index.html"+(go?"?go="+(go.chat?"chat&id="+encodeURIComponent(go.chat):go.tab):""));
  }));
});

// push from the server (app closed or in background)
self.addEventListener("push",e=>{
  let d={};try{d=e.data.json().data||{}}catch(x){}
  if(!d.title)return;
  let go=null;try{go=JSON.parse(d.go)}catch(x){}
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{
    if(l.some(c=>c.visibilityState==="visible"))return;
    return self.registration.showNotification(d.title,{body:d.body,tag:d.tag,icon:"icon-192.png",badge:"badge-96.png",vibrate:[120,60,120],data:{go}});
  }));
});
