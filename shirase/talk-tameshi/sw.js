// 画面をスマホに保存して、開いた瞬間に出す（ネットを待たない）
// 同じ置き場所のほかの手帳の保存分は消さない（自分の「tt-」で始まる古い分だけ消す）
const V='tt-12';
const SHELL=['./','./app.js','./matome.js','./michi.js','./michi.css','./suta.js','./tameshi.js','./hana.css','./hana.js','./jimu.css','./firebase-config.js','./icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tt-')&&k!==V&&k!=='tt-ura').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // ファイアベースの通信はそのまま
  const key=u.origin+(u.pathname.endsWith('/index.html')?u.pathname.slice(0,-10):u.pathname); // リンクの後ろは保存しない
  // まず保存した画面を出し、裏で新しい版を取っておく（次に開いたとき新しくなる）
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(key);
    const net=fetch(key,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}));
});
// 圏外で書いて画面を閉じたとき（2026-12-23）：電波が戻ったら、閉じたままでも裏で送る。
// 文の番号は画面と同じ物を使い、「まだ無いときだけ作る」で送るので、2回届くことはない。送れなかった分だけ「押すと送ります」と知らせる
async function uraOkuru(){const c=await caches.open('tt-ura'),x=await c.match('/tt-ura');const L=x?await x.json():[],nokori=[],TK={},GK=new Set();let ok=0;
  for(const o of L){try{if(!o.rt)throw 0;
    const t=TK[o.rt]||await(await fetch('https://securetoken.googleapis.com/v1/token?key='+o.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(o.rt)})).json();if(!t.id_token)throw 0;TK[o.rt]=t;
    // まとめて送った分（2026-12-25）：写真は1枚だけ置いた物をみんなで使う。まだ話したことの無い相手は、先に部屋を作る（もう有れば断られるだけ）
    let PI=o;if(o.phk){const h=await c.match(o.phk);if(!h)throw 0;PI=await h.json()}
    if(o.mem)await fetch('https://firestore.googleapis.com/v1/projects/'+o.pj+'/databases/(default)/documents:commit',{method:'POST',headers:{Authorization:'Bearer '+t.id_token,'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:'projects/'+o.pj+'/databases/(default)/documents/rooms/'+o.r,fields:{kind:{stringValue:'d'},members:{arrayValue:{values:o.mem.map(x=>({stringValue:x}))}},by:{stringValue:o.from},unread:{mapValue:{fields:{}}}}},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
    const n='projects/'+o.pj+'/databases/(default)/documents/rooms/'+o.r+'/messages/'+o.m,q=await fetch('https://firestore.googleapis.com/v1/projects/'+o.pj+'/databases/(default)/documents:commit',{method:'POST',headers:{Authorization:'Bearer '+t.id_token,'Content-Type':'application/json'},body:JSON.stringify({writes:[...(PI.img?[{update:{name:n.replace('/messages/','/photos/'),fields:{from:{stringValue:o.from},img:{stringValue:PI.img}}},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]:[]),{update:{name:n,fields:{text:{stringValue:o.text},...(PI.th?{th:{stringValue:PI.th}}:{}),...(o.re?{re:{stringValue:o.re}}:{}),from:{stringValue:o.from},fromName:{stringValue:o.fromName},readBy:{arrayValue:{values:[{stringValue:o.from}]}}}},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
    if(!q.ok&&q.status!==409)throw 0;if(!GK.has(o.g))ok++;if(o.g)GK.add(o.g);if(q.ok&&!o.shi&&o.nu)await fetch(o.nu,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[o.r,o.m,t.id_token]})}).catch(()=>{})}catch(e){nokori.push(o)}}
  await c.put('/tt-ura',new Response(JSON.stringify(nokori)));return{ok,nokori:nokori.length}}
self.addEventListener('sync',e=>{if(e.tag!=='tk-mada')return;e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async c=>{if(c.some(x=>x.url.startsWith(self.registration.scope)))return;const k=await uraOkuru();
  if(k.nokori)return self.registration.showNotification('まだ送れていない文があります',{body:'押すと送ります',icon:'icon-192.png',tag:'tk-mada',requireInteraction:true}).catch(()=>{});
  if(k.ok)return self.registration.showNotification('送りました',{body:'圏外で書いた文を'+k.ok+'つ送りました',icon:'icon-192.png',tag:'tk-mada',silent:true}).catch(()=>{})}))});
self.addEventListener('notificationclick',e=>{if(e.notification.tag!=='tk-mada')return;e.notification.close();e.waitUntil(self.clients.openWindow('./'))});
