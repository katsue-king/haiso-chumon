// 画面をスマホに保存して、開いた瞬間に出す（ネットを待たない）
// 同じ置き場所のほかの手帳の保存分は消さない（自分の「tk-」で始まる古い分だけ消す）
const V='tk-6';
const SHELL=['./','./app.js','./firebase-config.js','./icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tk-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // ファイアベースの通信はそのまま
  const key=u.origin+(u.pathname.endsWith('/index.html')?u.pathname.slice(0,-10):u.pathname); // リンクの後ろは保存しない
  // まず保存した画面を出し、裏で新しい版を取っておく（次に開いたとき新しくなる）
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(key);
    const net=fetch(key,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}));
});
// 圏外で書いて画面を閉じたとき：電波が戻ったら「押すと送ります」と知らせる（画面が開いていれば画面が自分で送る）
self.addEventListener('sync',e=>{if(e.tag!=='tk-mada')return;e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(c=>{if(c.some(x=>x.url.startsWith(self.registration.scope)))return;return self.registration.showNotification('まだ送れていない文があります',{body:'押すと送ります',icon:'icon-192.png',tag:'tk-mada',requireInteraction:true}).catch(()=>{})}))});
self.addEventListener('notificationclick',e=>{if(e.notification.tag!=='tk-mada')return;e.notification.close();e.waitUntil(self.clients.openWindow('./'))});
