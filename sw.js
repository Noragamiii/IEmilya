/* Bộ nhớ đệm cho bản điện thoại: giữ sẵn giao diện (1 trang, bộ báo kỹ thuật, 2 ảnh; phông chữ và ma.json lưu khi đã tải) để lần sau mở là hiện ngay, kể cả khi mạng yếu.
 * KHÔNG giữ dữ liệu: mọi lượt gọi tới GitHub / nguồn giá luôn đi thẳng ra mạng. Đổi V khi sửa giao diện để điện thoại lấy bản mới. */
const V = 'qm-v53', SHELL = ['./', 'index.html', 'ptkt.js', 'emilya.webp', 'app-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => { /* thiếu một tệp trên kho thì vẫn dùng được các tệp còn lại */ })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(L => (L[0] ? L[0].focus() : self.clients.openWindow('./')))); });      // đợt 137: bấm thông báo của mục Báo → mở lại trang
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;          // dữ liệu: không đụng tới
  const page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname) || u.pathname.endsWith('sw.js');
  if (page) {                                                                       // trang chính: luôn lấy bản mới trên mạng trước, mất mạng mới dùng bản lưu
    e.respondWith(caches.open(V).then(c => fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request, { ignoreSearch: true }).then(h => h || c.match('index.html')))));
    return;
  }
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;                                                              // có sẵn thì trả ngay, đồng thời lấy bản mới cho lần sau
  }));
});
