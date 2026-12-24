/* Feza Meyve Şöleni — internetsiz çalışma (service worker). tools/sw_uret.py yazar; elle değiştirme.
   index.html önce ağdan (güncel kalsın), diğer dosyalar önce önbellekten.
   Eski önbellekleri silerken YALNIZ 'feza-meyve-' ile başlayanları siler (aynı sitedeki diğer oyunlara dokunmaz). */
'use strict';
const PREFIX = 'feza-meyve-';
const CACHE = PREFIX + 'vd1d88f8b96';
const DOSYALAR = [
  './',
  'index.html',
  'manifest.webmanifest',
  'secim.css',
  'style.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'lib/three.js',
  'model/dino_anki.js',
  'model/dino_igu.js',
  'model/dino_paki.js',
  'model/dino_para.js',
  'model/dino_stego.js',
  'model/dino_uc.js',
  'model/dino_uzun.js',
  'model/sus_balina.js',
  'model/sus_kardan.js',
  'model/sus_penguen.js',
  'model/sus_yunus.js',
  'resim/isik_ay.png',
  'resim/isik_isin.png',
  'resim/isik_madalyon.png',
  'resim/isik_pembe.png',
  'resim/isik_top.png',
  'resim/isik_turkuaz.png',
  'resim/yavru_anki.png',
  'resim/yavru_anki_kirp.png',
  'resim/yavru_igu.png',
  'resim/yavru_igu_kirp.png',
  'resim/yavru_paki.png',
  'resim/yavru_paki_kirp.png',
  'resim/yavru_para.png',
  'resim/yavru_para_kirp.png',
  'resim/yavru_stego.png',
  'resim/yavru_stego_kirp.png',
  'resim/yavru_uc.png',
  'resim/yavru_uc_kirp.png',
  'resim/yavru_uzun.png',
  'resim/yavru_uzun_kirp.png',
  'sesler/anlatici.js',
  'sesler/efekt.js',
  'sesler/efekt2.js',
  'sesler/muzik.js',
  'sesler/yer.js',
  'src/arayuz.js',
  'src/arkaplan.js',
  'src/cekirdek.js',
  'src/dino.js',
  'src/efekt.js',
  'src/goruntu.js',
  'src/istek.js',
  'src/iz.js',
  'src/kayit.js',
  'src/kesme.js',
  'src/meyve.js',
  'src/meyve2.js',
  'src/meyve3.js',
  'src/meyve4.js',
  'src/oyun.js',
  'src/ozel.js',
  'src/secim.js',
  'src/ses.js',
  'src/su.js',
  'src/sus_deniz.js',
  'src/sus_kar.js',
  'src/yer_gece.js',
  'src/yer_kar.js',
  'src/yer_kumsal.js',
  'src/yukle.js',
  'src/yumurta.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    var eksik = 0;
    return Promise.all(DOSYALAR.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { eksik++; }); })).then(function () {
      if (!eksik) return;
      // Yarım inen güncelleme eskiyle karışmasın: çalışan eski sürüm varsa o kalsın, sonraki açılışta yeniden denensin. İlk kurulumda eksikler oynarken tamamlanır.
      if (self.registration.active) return caches.delete(CACHE).then(function () { throw new Error(eksik + ' dosya inmedi'); });
    });
  }));
});
// Yeni sürüm, sayfa bütün dosyalarını yükleyip haber verince etkinleşir (yükleme ortasında sürüm değişmesin).
self.addEventListener('message', function (e) { if (e.data === 'gec') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function sayfaMi(req) {
  if (req.mode === 'navigate') return true;
  var p = new URL(req.url).pathname;
  return /\/$/.test(p) || /\/index\.html$/.test(p);
}

/* Safari ses dosyalarını parça parça (Range) ister; önbellekteki tam dosyadan o parçayı ver */
function parca(req, r) {
  var a = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!a || r.status !== 200) return r;
  return r.arrayBuffer().then(function (b) {
    var n = b.byteLength, i = +a[1], j = a[2] ? Math.min(+a[2], n - 1) : n - 1;
    if (i >= n) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
    return new Response(b.slice(i, j + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Content-Range': 'bytes ' + i + '-' + j + '/' + n, 'Content-Length': String(j - i + 1), 'Accept-Ranges': 'bytes' } });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (sayfaMi(req)) {
    // index.html: önce ağ; ağ yoksa, hata verirse ya da 3 saniyede yanıt gelmezse (zayıf internet) önbellek
    var eldeki = function () { return caches.open(CACHE).then(function (c) { return c.match('index.html').then(function (r) { return r || c.match('./'); }); }); };
    var ag = fetch(req);
    e.respondWith(Promise.race([ag, new Promise(function (_, yok) { setTimeout(yok, 3000); })]).then(function (r) { return r.ok ? r : eldeki().then(function (k) { return k || r; }); })
      .catch(function () { return eldeki().then(function (k) { return k || ag; }); }));
    return;
  }
  // diğerleri: önce önbellek, yoksa ağ (ve önbelleğe koy)
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return parca(req, hit);
      return fetch(req).then(function (r) {
        if (r && r.status === 200 && r.type === 'basic') c.put(req, r.clone());
        return r;
      });
    });
  }));
});
