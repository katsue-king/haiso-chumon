// 画面をスマホに保存して、開いた瞬間に出す（ネットを待たない）
// 同じ置き場所のほかの手帳の保存分は消さない（自分の「nt-」で始まる古い分だけ消す）
const V='nt-techou-6';
const SHELL=['./','./app.js','./firebase-config.js','./manifest.webmanifest','./icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('nt-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // ファイアベースの通信はそのまま
  const key=u.origin+(u.pathname.endsWith('/index.html')?u.pathname.slice(0,-10):u.pathname); // リンクの後ろは保存しない
  // まず保存した画面を出し、裏で新しい版を取っておく（次に開いたとき新しくなる）
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(key);
    const net=fetch(key,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}));
});
self.addEventListener('push',e=>{let d={};try{d=(e.data.json()||{}).data||{}}catch(x){}
  e.waitUntil(self.registration.getNotifications().then(ns=>ns.forEach(n=>n.close())).then(()=>self.registration.showNotification(d.title||'配送手帳',{body:d.body||'新しい知らせがあります',icon:'icon-192.png',tag:d.room||'talk',renotify:true,vibrate:[400,200,400],data:{room:d.room||''}})).then(()=>self.navigator.setAppBadge&&self.navigator.setAppBadge(1).catch(()=>{})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./'+(e.notification.data.room?'#talk/'+e.notification.data.room:'')))});
