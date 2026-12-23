/* 花梨 配送の知らせ（2026-12-16 営業手帳の範囲の外へ移した：営業手帳のアプリが入っていると、知らせが営業手帳の名前と声で出てしまうため）：配送員さんのスマホを鳴らす受け取り役（2026-12-16 勝江さんの指示「配送員さんにも通知を出す仕組みを作る」）
   営業手帳と同じ仕組み。知らせの中身は営業手帳のプログラム（pushNext）から取ってくる */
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
      m = m || { title: '花梨 配送の知らせ', body: '新しい知らせがあります。開いて見てください', url: '' };
      // 前の知らせを閉じて1通だけにする（たまるとスマホが音なしにするため。2026-12-16 営業手帳で確かめた）
      return yoruka(m.body).then(function (yo) { return self.registration.getNotifications().then(function (ns) { ns.forEach(function (n) { n.close(); }); }).catch(function () {}).then(function () {
        return self.registration.showNotification(m.title || '花梨 配送の知らせ', {
          body: m.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: (yo ? 'hs-yoru-' : 'hs-') + (m.t || Date.now()),
          renotify: !yo, silent: yo, requireInteraction: true, vibrate: yo ? undefined : [400, 200, 400, 200, 800], data: { url: m.url || '' }
        }).then(function () {
          // 2026-12-21 勝江さん「アプリのアイコンにも通知があるってのがわかるようにして」：アイコンに印を付ける（読んだら消す）
          if (self.navigator && self.navigator.setAppBadge) return self.navigator.setAppBadge(1).catch(function () {});
        });
      }); });
    })
  );
});
// 2026-12-23 本人が設定で「夜は鳴らさない」にしたスマホだけ、22時から朝5時は音を出さずに届ける（知らせ自体は残る）
function yoruka(b) { if (/【急ぎ】/.test(b || '')) return Promise.resolve(false); var n = new Date().getHours(), yo = n < 5 || n >= 22; return caches.open('hs-conf').then(function (c) { return Promise.all(['/hs-yoru', '/hs-yasumi'].map(function (k) { return c.match(k).then(function (r) { return r ? r.text() : '0'; }); })); }).then(function (t) { return (yo && t[0] === '1') || Number(t[1]) > Date.now(); }).catch(function () { return false; }); }
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (self.navigator && self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(function () {});
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.openWindow(url));
});
