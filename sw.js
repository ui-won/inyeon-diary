// 매칭메이커 서비스워커: 휴대폰 푸시 알림만 처리해요 (페이지 캐시는 하지 않아요)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

// 열려 있는 앱 화면에 "알림을 받아서 띄웠어요(또는 못 띄웠어요)"라고 알려 줘요.
// 앱은 이걸로 알림이 실제로 도착했는지 확인해요.
function tellClients(msg) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    list.forEach(function (c) { try { c.postMessage(msg); } catch (_) {} });
  }).catch(function () {});
}

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  var title = d.title || '매칭메이커';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'badge-96.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || './' }
  }).then(function () {
    return tellClients({ type: 'mm-push', shown: 1, tag: d.tag || '' });
  }, function () {
    return tellClients({ type: 'mm-push', shown: 0, tag: d.tag || '' });
  }));
});

// 앱이 "도착을 알려 주는 버전인가요?" 하고 물으면 답해요
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'mm-ping' && e.source) {
    try { e.source.postMessage({ type: 'mm-pong', v: 2 }); } catch (_) {}
  }
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0 && 'focus' in list[i]) return list[i].focus();
    }
    return self.clients.openWindow(url);
  }));
});
