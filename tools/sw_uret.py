#!/usr/bin/env python3
"""sw.js'yi yeniden yazar: oyunun bütün dosyalarının listesi + içerikten hesaplanan sürüm.
Çalıştır (oyun klasöründe ya da herhangi bir yerden):  python3 tools/sw_uret.py
Bir dosya eklenince/değişince yeniden çalıştırın; sürüm değişince iPad'deki internetsiz kopya kendini yeniler."""
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREFIX = "feza-meyve-"
KLASORLER = ["src", "lib", "model", "sesler", "icons", "resim"]
UZANTI = {".js", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".mp3", ".json", ".css", ".txt", ".m4a", ".ogg", ".wav", ".ktx2", ".bin", ".glb"}
KOK = ["index.html", "style.css", "secim.css", "manifest.webmanifest"]


def dosyalar():
    out = [f for f in KOK if os.path.exists(os.path.join(ROOT, f))]
    for k in KLASORLER:
        d = os.path.join(ROOT, k)
        if not os.path.isdir(d):
            continue
        for kok, alt, adlar in os.walk(d):
            alt[:] = [x for x in alt if x not in ("uretim", "__pycache__") and not x.startswith(".")]  # üretim malzemesi oyuna gerekmez
            for a in sorted(adlar):
                if a.startswith(".") or os.path.splitext(a)[1].lower() not in UZANTI:
                    continue
                out.append(os.path.relpath(os.path.join(kok, a), ROOT).replace(os.sep, "/"))
    return sorted(set(out), key=lambda x: (x not in KOK, x))


SABLON = r"""/* Feza Meyve Şöleni — internetsiz çalışma (service worker). tools/sw_uret.py yazar; elle değiştirme.
   index.html önce ağdan (güncel kalsın), diğer dosyalar önce önbellekten.
   Eski önbellekleri silerken YALNIZ 'feza-meyve-' ile başlayanları siler (aynı sitedeki diğer oyunlara dokunmaz). */
'use strict';
const PREFIX = '__PREFIX__';
const CACHE = PREFIX + 'v__SURUM__';
const DOSYALAR = [
__LISTE__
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
"""


def main():
    liste = dosyalar()
    h = hashlib.sha256()
    for f in liste:
        h.update(f.encode())
        with open(os.path.join(ROOT, f), "rb") as fp:
            h.update(hashlib.sha256(fp.read()).digest())
    surum = h.hexdigest()[:10]
    satirlar = ",\n".join(["  './'"] + [f"  '{f}'" for f in liste])
    metin = SABLON.replace("__PREFIX__", PREFIX).replace("__SURUM__", surum).replace("__LISTE__", satirlar)
    with open(os.path.join(ROOT, "sw.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(metin)
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    print(f"sw.js yazıldı: {len(liste)} dosya, önbellek {PREFIX}v{surum}")
    # sayfanın istediği her dosya gerçekten var mı ve listede mi?
    istenen = set()
    for f in ["index.html", "src/yukle.js"]:
        with open(os.path.join(ROOT, f), encoding="utf-8") as fp:
            istenen |= set(re.findall(r"[\"']((?:src|lib|model|sesler|icons)/[\w./-]+\.\w+)[\"']", fp.read()))
    eksik = sorted(istenen - set(liste))
    if eksik:
        print("EKSİK DOSYA (oyun bunları istiyor ama klasörde yok): " + ", ".join(eksik))
        sys.exit(1)


if __name__ == "__main__":
    main()
