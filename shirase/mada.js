/* まだ見ていない知らせ（2026-12-24 勝江さん「この通知があったから開いても、どれに通知があったのか分かりづらい」）
   受け取り役（sw.js）・手帳の入れ物（index.html）・トークの画面が、同じこの1枚を使う。
   控えはこのスマホの中だけ（caches の hs-conf）。横に払って消しても控えは残り、中身を見た時にだけ消える */
(function (W) {
  var SW = !W.document, BA = '/hs-mada', LK = 'hs-mada', TAMESHI = '花梨 配送の知らせ（試し）', KARA = '花梨 配送の知らせ';
  function reg() { return SW ? Promise.resolve(W.registration) : navigator.serviceWorker ? navigator.serviceWorker.getRegistration('/haiso-chumon/shirase/') : Promise.resolve(null); }
  function yomu() { return caches.open('hs-conf').then(function (c) { return c.match(BA); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); }
  /* 受け取り役と画面が同時に書いても、片方が消えないように1つずつ。f が返した物は、そのまま返す */
  function kaku(f) {
    var g = function () { return yomu().then(function (o) { var a = o || { m: [], s: [], hajime: 1 }, r = f(a); delete a.hajime; a.m = a.m.slice(-60); a.s = a.s.slice(-150);
      return caches.open('hs-conf').then(function (c) { return c.put(BA, new Response(JSON.stringify(a))); }).then(function () { return r; }); }); };
    return navigator.locks ? navigator.locks.request(LK, g) : g();
  }
  function id(x) { var s = [x.n || x.t, x.title, String(x.body || '').slice(0, 60), x.url].join('|'), h = 5381, k = 52711; for (var i = 0; i < s.length; i++) { h = h * 33 ^ s.charCodeAt(i); k = k * 31 ^ s.charCodeAt(i); } return (h >>> 0).toString(36) + (k >>> 0).toString(36); }
  function heya(u) { var m = String(u || '').match(/#talk\/([A-Za-z0-9_-]+)/); return m ? m[1] : ''; }
  /* 届いた分を控えに足す。x.mae＝圏外の間などに、先に来ていた分（送る側が付ける。無くても動く） */
  function tasu(x) {
    return kaku(function (a) {
      var L = (x.mae || []).concat([x]), atarashii = 0;
      a.m = a.m.filter(function (z) { return !z.kara; }); // 中身が取れなかった印は1つだけ。中身が取れたら要らない
      L.forEach(function (y, i) {
        if (!y || !y.title || y.title === TAMESHI) return; var k = id(y), saigo = i === L.length - 1;
        if (a.s.indexOf(k) >= 0 || a.m.some(function (z) { return z.i === k; })) return;
        if (a.hajime && !saigo) { a.s.push(k); return; } // 入れた日より前の分は、もう見た物として扱う
        a.m.push({ i: k, title: String(y.title), body: String(y.body || ''), url: String(y.url || ''), t: String(y.t || ''), at: Date.now() + i, kara: y.kara ? 1 : 0 }); atarashii++;
      });
      return atarashii;
    });
  }
  /* 見た。f が true を返した分だけ消す */
  function mita(f) { return kaku(function (a) { var n = 0; a.m = a.m.filter(function (z) { if (!f(z)) return true; a.s.push(z.i); n++; return false; }); return n; }).then(function (n) { return n ? soroeru().then(function () { return n; }) : 0; }); }
  function kazu(L) { try { if (L.length) { if (navigator.setAppBadge) navigator.setAppBadge(L.length).catch(function () {}); } else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {}); } catch (e) {} }
  function dasu(r, z, hoka, o) {
    o = o || {}; var p = { body: z.body + (hoka ? '\n（ほか' + hoka + '件）' : ''), icon: '/haiso-chumon/shirase/icon-192.png', badge: '/haiso-chumon/shirase/icon-192.png', tag: 'hs-' + z.i, renotify: !o.shizuka, silent: !!o.shizuka, requireInteraction: true, data: { i: z.i, url: z.url } };
    if (!o.shizuka) p.vibrate = o.furue || [400, 200, 400, 200, 800]; return r.showNotification(z.title, p);
  }
  /* スマホの上の知らせとアイコンの赤い印を、控えに合わせる。見た分の知らせだけ閉じる。
     閉じた時に、まだ見ていない分が残っていれば、その1通を音なしで出し直す（出さないと、残っているのに赤い印が消える） */
  function soroeru() {
    return Promise.all([reg(), yomu()]).then(function (v) {
      var r = v[0], L = (v[1] || { m: [] }).m; kazu(L); if (!r) return;
      return r.getNotifications().then(function (N) {
        var ima = L.map(function (z) { return z.i; }), tojita = 0, nokori = 0;
        N.forEach(function (n) { if (!/^hs-/.test(n.tag || '') || !(n.data && n.data.i)) return; if (ima.indexOf(n.data.i) >= 0) nokori++; else { n.close(); tojita++; } });
        if (tojita && !nokori && L.length) return dasu(r, L[L.length - 1], L.length - 1, { shizuka: 1 });
      });
    }).catch(function () {});
  }
  /* 今までの受け取り役が出した知らせ（控えに無い）も拾う */
  function hirou(shimau) {
    return reg().then(function (r) { return r ? r.getNotifications() : []; }).then(function (N) {
      N = N.filter(function (n) { return /^hs-/.test(n.tag || '') && !(n.data && n.data.i) && n.title !== TAMESHI; }); if (!N.length) return;
      return kaku(function (a) { N.forEach(function (n) { var y = { title: n.title, body: n.body || '', url: (n.data && n.data.url) || '', t: n.tag.replace(/^hs-(yoru-)?/, '') }; if (/^\d+$/.test(y.t)) y.t = ''; var k = id(y);
        if (a.s.indexOf(k) < 0 && !a.m.some(function (z) { return z.i === k; })) a.m.push({ i: k, title: y.title, body: y.body, url: y.url, t: y.t, at: n.timestamp || Date.now(), kara: y.title === KARA && !y.t ? 1 : 0 }); }); })
        .then(function () { return shimau ? null : reg(); }).then(function (r) { return r && yomu().then(function (o) { N.forEach(function (n) { n.close(); }); var z = o.m[o.m.length - 1]; if (z) return dasu(r, z, o.m.length - 1, { shizuka: 1 }); }); });
    }).catch(function () {});
  }
  /* 知らせの登録が切れていたら、自分で入れ直す（2026-12-24 勝江さんのスマホの登録が表から消えていて、だれも気づかず、知らせが1通も届かなくなっていた）
     直すのは、前にこの人の名前で登録できたスマホだけ（hs_reg）。ほかの人のリンクを開いただけのスマホは、今までどおりボタンを押してもらう。
     返す物：1＝入れ直した、0＝そのままでよい */
  var API = 'https://script.google.com/macros/s/AKfycbxhmF1yyM1WHMoPxTpy0WwhAjRyihEg6ayEUox88uUahafqHRHBz99_Q8pPKOdjYmiD/exec', VAPID = 'BJS662fRZ3US85fgWG1jukqRSNWi_Fk3w-YmutVHOh8swlYv2aQuHFHzCMHRrkZIWg95YW_PsY2AwmjrfTVpUvs', naoshiteiru = null;
  function g(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function api(fn, args) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ api: fn, args: args }) }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error); return j.result; }); }
  function kagi() { var x = VAPID.replace(/-/g, '+').replace(/_/g, '/'); x += '===='.slice(x.length % 4 || 4); var r = atob(x), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function naosu() {
    var N = g('hs_n'), T = g('hs_t'); if (naoshiteiru) return naoshiteiru;
    if (!N || !T || g('hs_reg') !== N || !W.Notification || Notification.permission !== 'granted') return Promise.resolve(0);
    return naoshiteiru = reg().then(function (r) { if (!r || !r.pushManager) return 0;
      var ireru = function () { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kagi() }).then(function (x) { return api('pushSubHaisou', [N, T, JSON.parse(JSON.stringify(x)), navigator.userAgent]); }).then(function () { s('hs_regT', String(Date.now())); return 1; }); };
      return r.pushManager.getSubscription().then(function (x) { if (!x) return ireru();
        if (Date.now() - Number(g('hs_regT')) < 3 * 36e5) return 0; // 確かめは3時間に1回
        return api('pushNext', [x.endpoint]).then(function (m) { if (m) { s('hs_regT', String(Date.now())); return 0; } return x.unsubscribe().then(ireru); }); }); // 表に無い＝宛先が死んで消された。同じ宛先を戻しても届かないので、新しく取り直す
    }).catch(function () { return 0; }).then(function (n) { naoshiteiru = null; return n; });
  }
  if (!SW) W.addEventListener('load', function () { setTimeout(naosu, 4000); });
  /* 2026-12-24 18:45 勝江さん「アイコンに2ってついてるけど見たら消えたり減ったりするんじゃないの？」：登録した時の試しの1通は、手帳を開いたら閉じる（中身が無いのに赤い数に入っていた） */
  function tameshiShimau() { return reg().then(function (r) { return r ? r.getNotifications({ tag: 'hs-tameshi' }) : []; }).then(function (N) { N.forEach(function (n) { n.close(); }); return N.length; }).catch(function () { return 0; }); }
  if (!SW) { W.addEventListener('load', function () { setTimeout(tameshiShimau, 1500); }); W.document.addEventListener('visibilitychange', function () { if (!W.document.hidden) tameshiShimau(); }); }
  W.HS = { naosu: naosu, yomu: function () { return yomu().then(function (o) { return o ? o.m : []; }); }, tasu: tasu, mita: mita, soroeru: soroeru, hirou: hirou, dasu: dasu, heya: heya, kazu: kazu, id: id, TAMESHI: TAMESHI, KARA: KARA };
  /* トークの画面から：その部屋の文を、つながった状態で本当に見た時だけ呼ぶ */
  W.hsYomu = function (r) { return mita(function (z) { return heya(z.url) === r; }); };
})(self);
