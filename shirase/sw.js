/* 花梨 配送の知らせ（2026-12-16 営業手帳の範囲の外へ移した：営業手帳のアプリが入っていると、知らせが営業手帳の名前と声で出てしまうため）：配送員さんのスマホを鳴らす受け取り役（2026-12-16 勝江さんの指示「配送員さんにも通知を出す仕組みを作る」）
   営業手帳と同じ仕組み。知らせの中身は営業手帳のプログラム（pushNext）から取ってくる */
importScripts('mada.js'); // 2026-12-24 まだ見ていない知らせの控え
var API = 'https://script.google.com/macros/s/AKfycbxhmF1yyM1WHMoPxTpy0WwhAjRyihEg6ayEUox88uUahafqHRHBz99_Q8pPKOdjYmiD/exec';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
// アプリとして入れられる条件（取りに行く受け口が1つ要る）。中身は何もしない（2026-12-16）
self.addEventListener('fetch', function () {});
self.addEventListener('push', function (e) {
  e.waitUntil(
    self.registration.pushManager.getSubscription().then(function (sub) {
      if (!sub) return null;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ api: 'pushNext', args: [sub.endpoint] }) })
        .then(function (r) { return r.json(); }).then(function (j) { return j && j.ok ? j.result : null; }).catch(function () { return null; });
    }).then(function (m) {
      m = m || { title: HS.KARA, body: '新しい知らせがあります。開いて見てください', url: '', t: String(Date.now()), kara: 1 };
      if (m.title === HS.TAMESHI) return HS.dasu(self.registration, { i: 'tameshi', title: m.title, body: m.body || '', url: '' }, 0);
      // 2026-12-24 控えに足してから鳴らす。スマホの上に出すのは今までどおり1通だけ（たまるとスマホが音なしにするため）
      return HS.hirou(1).then(function () { return HS.tasu(m); }).then(function (n) { return Promise.all([HS.yomu(), yoruka(m.body, m.url), self.registration.getNotifications()]).then(function (v) {
        var L = v[0], z = L[L.length - 1], mou = !n; HS.kazu(L);
        if (!z) return HS.dasu(self.registration, { i: 'mita', title: m.title, body: m.body || '', url: m.url || '' }, 0, { shizuka: 1 }).then(function () { return HS.soroeru(); }); // もう見た物しか無い時は、出してすぐ閉じる
        return HS.dasu(self.registration, z, L.length - 1, { shizuka: v[1] || mou }).then(function () { v[2].forEach(function (x) { if (x.tag !== 'hs-' + z.i) x.close(); }); });
      }); }).then(function () { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); }).then(function (c) { c.forEach(function (x) { x.postMessage({ hs: 'kita' }); }); })
        .catch(function () { return HS.dasu(self.registration, { i: HS.id(m), title: m.title, body: m.body || '', url: m.url || '' }, 0); }); // 控えでつまずいても、知らせだけは必ず出す
    })
  );
});
// 2026-12-23 本人が設定で「夜は鳴らさない」にしたスマホだけ、22時から朝5時は音を出さずに届ける（知らせ自体は残る）
function yoruka() { var h = new Date().getHours(); if (h >= 5 && h < 22) return Promise.resolve(false); return caches.open('hs-conf').then(function (c) { return c.match('/hs-yoru'); }).then(function (r) { return r ? r.text() : '0'; }).then(function (t) { return t === '1'; }).catch(function () { return false; }); }
// 2026-12-24 押したら、その中身へまっすぐ。ここでは「見た」にしない（中身が本当に出た画面が、見たと言う）
self.addEventListener('notificationclick', function (e) {
  var d = e.notification.data || {}, base = self.registration.scope;
  if (!d.i || d.i === 'tameshi') e.notification.close();
  if (!d.i) return e.waitUntil(self.clients.openWindow(d.url || './')); // 入れ替え前に届いていた知らせ
  if (HS.heya(d.url)) return e.waitUntil(self.clients.openWindow(d.url));
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (c) {
    var w = c.filter(function (x) { return x.url.split(/[?#]/)[0].replace(/index\.html$/, '') === base; })[0];
    if (w && w.focus) return w.focus().then(function (x) { (x || w).postMessage({ hs: 'hiraku', i: d.i }); }).catch(function () { return self.clients.openWindow(base + '#m=' + d.i); });
    return self.clients.openWindow(base + '#m=' + d.i);
  }));
});
