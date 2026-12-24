/* Çekirdek: ad alanı, olay hattı, sahne/kamera/çizici, döngü, zaman ölçeği, model yükleme. Sahibi: ana oturum (değişiklik isteği: istek/ana.md). */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), dokunmatik = /iPad|iPhone|Android/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  var MV = window.MV = {
    q: Q, sessiz: Q.has('sessiz'), oto: Q.has('oto'), pc: Q.has('pc') || (!Q.has('ipad') && !dokunmatik),
    hatalar: [], eksik: [], hazir: false, elle: false,            // elle: denemede döngü durur, MV.adim(dt) ve MV.ciz() ile sürülür
    zaman: { t: 0, gercek: 0, olcek: 1 },                           // olcek: ağır çekim (yalnız kesme.js yazar)
    alan: { x0: -8, x1: 8, y0: -6, y1: 6, w: 16, h: 12 },           // z=0 düzleminde görünen alan (birim); boyut değişince güncellenir
    durum: { mod: 'menu', puan: 0, kesilen: 0, yenen: 0, gokkusagi: 0 }, // mod: menu | oyun | dev | kutlama | son | durdu
    BOY: { meyve: .46, dev: .58, dilim: .60, dino: .70 },             // ebeveyn 24 Aralık: 'biraz küçültelim', sonra 'meyveler hâlâ büyük'; boylar yalnız buradan ayarlanır (1 = ilk hâl)
    kalite: 1,                                                       // çözünürlük payı: yalnız iPad'de ve yalnız gerekirse 1 → .85 → .72 (uyarla)
    ayar: { muzik: 0.7, efekt: 1, ses: 1 }, ctx: null, modul: {}, model: window.MV_MODEL = window.MV_MODEL || {}
  };
  var dinle = {}, L = [];
  function hata(e, n) { var s = (n ? n + ': ' : '') + (e && e.stack || e); if (MV.hatalar.length < 40) MV.hatalar.push(String(s).slice(0, 500)); console.error(s); }
  addEventListener('error', function (e) { hata(e.error || e.message); }); addEventListener('unhandledrejection', function (e) { hata(e.reason); });
  MV.hata = hata;
  MV.on = function (ad, f) { (dinle[ad] = dinle[ad] || []).push(f); };
  MV.olay = function (ad, v) { var a = dinle[ad]; if (a) for (var i = 0; i < a.length; i++) try { a[i](v); } catch (e) { hata(e, 'olay ' + ad); } };
  /* modül: {ad, sira, kur: async(ctx), guncelle(dt, t), ciz(dt), boyut(alan)}  dt oyun zamanı (ağır çekimde küçülür); ctx.dtGercek gerçek süre */
  MV.ekle = function (m) { L.push(m); L.sort(function (a, b) { return (a.sira || 50) - (b.sira || 50); }); MV.modul[m.ad] = m; };
  MV.kis = function (x, a, b) { return x < a ? a : x > b ? b : x; }; MV.kar = function (a, b, t) { return a + (b - a) * t; };
  MV.yum = function (a, b, x) { x = MV.kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  MV.yak = function (a, b, hiz, dt) { return a + (b - a) * (1 - Math.exp(-hiz * dt)); };
  MV.rasgele = function (tohum) { var s = (tohum | 0) || 1; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  MV.rnd = MV.rasgele(MV.sessiz ? +(Q.get('tohum') || 7) : (Date.now() & 0xffffff));
  /* ekran pikseli → z=0 düzlemi */
  MV.dunya = function (px, py) { var a = MV.alan; return { x: a.x0 + px / (MV.en || innerWidth) * a.w, y: a.y1 - py / (MV.boy || innerHeight) * a.h }; };
  MV.ekran = function (x, y) { var a = MV.alan; return { x: (x - a.x0) / a.w * (MV.en || innerWidth), y: (a.y1 - y) / a.h * (MV.boy || innerHeight) }; };
  /* ---------- iş bölücü: uzun iş ekranı dondurmasın ----------
     await MV.nefes(ms): bu parçada ms'den çok çalışıldıysa ara verir (yoksa hemen sürer, ucuzdur). Açılışta ekrana nefes verir; oyun sürerken iş, bir sonraki karenin çiziminden SONRAKİ boş anda sürer
     (bütçe: açılışta 9 ms, menüde 4, oyunda 2,5; 0 = kesin ara ver). Ekran kartına çizen parça hep bir nefesin hemen ardından gelsin. */
  var kanal = new MessageChannel(), bek = [], dilim = 0, pompa = false, sonKare = 0, donguT = -1e9;
  function dongude() { return !MV.elle && !document.hidden && performance.now() - donguT < 250; }
  function uyandir() { var f = bek.shift(); dilim = performance.now(); if (f) f(); }
  function iste() { // döngü yokken: mesajla sür, ~50 ms'de bir gerçek kare bekle
    if (pompa) return; pompa = true; var t = performance.now(); if (t - sonKare < 50 || document.hidden) return kanal.port2.postMessage(0);
    var bir = function () { if (!bir) return; bir = null; clearTimeout(z); sonKare = performance.now(); kanal.port2.postMessage(0); }, z = setTimeout(function () { bir && bir(); }, 60); requestAnimationFrame(function () { bir && bir(); });
  }
  kanal.port1.onmessage = function () { pompa = false; if (!bek.length) return; uyandir(); if (bek.length && !dongude()) iste(); };
  MV.nefes = function (ms) {
    if (ms === undefined) ms = !MV.hazir ? 9 : MV.durum.mod === 'menu' || MV.durum.mod === 'durdu' ? 4 : 2.5; if (ms > 0 && performance.now() - dilim < ms) return Promise.resolve();
    return new Promise(function (t) { bek.push(t); if (!dongude()) iste(); });
  };
  /* dosya yüklenirken yapılan ağır kurulum: MV.kurBol(function* () { … yield; … }). yukle.js altında sıraya girer, yield'lerde ekrana nefes verir; tek başına deneme sayfasında hemen biter */
  MV.kurulum = []; MV.kurBol = function (g) { if (MV.parcali) MV.kurulum.push(g); else for (var i = g(); !i.next().done;); };
  MV.kurulumBitir = async function (pay) { var n = MV.kurulum.length, k = 0; while (MV.kurulum.length) { try { for (var i = MV.kurulum.shift()(); !i.next().done;) await MV.nefes(); } catch (e) { hata(e, 'kurulum'); } if (pay) pay(++k / n); await MV.nefes(); } };
  MV.hazirlik = [];                                                  // açılışta (perde altında) sırayla beklenecek ek hazırlıklar: MV.hazirlik.push(async function () { … await MV.nefes() … })
  /* base64 metni parça parça bayta çevirir */
  MV.b64 = async function (b) { var n = b.length, u = new Uint8Array(n / 4 * 3 - (b.endsWith('==') ? 2 : b.endsWith('=') ? 1 : 0)), P = 65536; for (var i = 0, y = 0; i < n; i += P) { var s = atob(b.substr(i, P)), m = s.length; for (var j = 0; j < m; j++) u[y++] = s.charCodeAt(j); await MV.nefes(); } return u; };
  /* model/dino_<ad>.js → MV_MODEL.<ad> = base64 GLB; dosya yalnız gerekince iner (MV.modelGetir önceden istetir) */
  var inen = {};
  MV.modelGetir = function (ad) { return MV.model[ad] ? Promise.resolve() : inen[ad] || (inen[ad] = new Promise(function (t) { var e = document.createElement('script'); e.async = true; e.src = 'model/dino_' + ad + '.js'; e.onload = e.onerror = function () { inen[ad] = null; t(); }; document.body.appendChild(e); })); };
  MV.modelYukle = async function (ad) {
    await MV.modelGetir(ad); var b = MV.model[ad]; if (!b) return null; MV.model[ad] = null; // metin kopyası bellekte durmasın
    var u = await MV.b64(b), y = new THREE.GLTFLoader(); if (THREE.MeshoptDecoder) y.setMeshoptDecoder(THREE.MeshoptDecoder); await MV.nefes(0); var g = await y.parseAsync(u.buffer, ''); await MV.nefes(0); return g;
  };
  /* iPad'in üstteki saat/pil şeridi (kararıyor) ve alttaki ana ekran çizgisi: buralarda dokunulacak/önemli bir şey olmaz.
     MV.guvenli: {ust, alt} dünya biriminde y sınırları (y1 yerine ust, y0 yerine alt kullan), {ustPx, altPx} piksel payları */
  MV.guvenli = { ust: 5, alt: -5, ustPx: 36, altPx: 64 };
  function guvenliOlc(h) {
    var g = MV.guvenli, d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'; document.body.appendChild(d);
    var k = getComputedStyle(d), u = parseFloat(k.paddingTop) || 0, b = parseFloat(k.paddingBottom) || 0; d.remove();
    g.ustPx = Math.max(u, 24) + 12; g.altPx = Math.max(b + 44, 64); g.ust = MV.alan.y1 - g.ustPx / h * MV.alan.h; g.alt = MV.alan.y0 + g.altPx / h * MV.alan.h;
    if (Q.has('serit')) { var e = document.getElementById('serit') || document.body.appendChild(document.createElement('div')); e.id = 'serit'; e.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99;box-sizing:border-box;border:solid #0009;border-width:' + g.ustPx + 'px 0 ' + g.altPx + 'px'; }
  }
  function boyut() {
    var c = MV.ctx, kap = document.getElementById('sahne'), w = MV.en = kap.clientWidth || innerWidth, h = MV.boy = kap.clientHeight || innerHeight, o = w / h, a = MV.alan; // iPad'de innerHeight açılışta/dönüşte bir an yanlış olabilir: gerçek kutuyu ölç
    c.cizici.setPixelRatio(Math.min(devicePixelRatio || 1, MV.pc ? 3 : 2) * MV.kalite); if (MV.ekranOlcu) MV.ekranOlcu.value.x = h; c.cizici.setSize(w, h, false);
    a.h = Math.max(12, 11 / o); a.w = a.h * o; a.x0 = -a.w / 2; a.x1 = a.w / 2; a.y0 = -a.h / 2; a.y1 = a.h / 2;   // yatayda yükseklik 12 birim; dikeyde genişlik en az 11
    guvenliOlc(h); c.kamera.aspect = o; c.kamera.position.set(0, 0, a.h / 2 / Math.tan(15 * Math.PI / 180)); c.kamera.updateProjectionMatrix();
    L.forEach(function (m) { if (m.boyut) try { m.boyut(a); } catch (e) { hata(e, m.ad); } });
  }
  MV.adim = function (dtG) {
    dtG = Math.min(dtG, 1 / 20); var z = MV.zaman, c = MV.ctx; c.dtGercek = dtG; z.gercek += dtG; var dt = MV.durum.mod === 'durdu' ? 0 : dtG * z.olcek; z.t += dt;
    for (var i = 0; i < L.length; i++) if (L[i].guncelle && L[i].hazir) try { L[i].guncelle(dt, z.t); } catch (e) { hata(e, L[i].ad); }
  };
  MV.ciz = function () { MV.ctx.cizici.render(MV.ctx.sahne, MV.ctx.kamera); };
  /* uyarlamalı çözünürlük (yalnız iPad): 1,5 sn boyunca kare süresi ortalaması 60 FPS'i tutturamıyorsa çözünürlük bir basamak iner; işe yaramıyorsa (ör. düşük güç kipi 30 FPS'e kilitler) geri alır ve bırakır */
  var UY = { n: 0, top: 0, bekle: 2, once: 0, bitti: false }, BAS = [1, .85, .72];
  function uyarla(dt) {
    if (MV.pc || UY.bitti || bek.length || MV.durum.mod === 'menu' || MV.durum.mod === 'durdu') return; if (dt > .1) { UY.n = UY.top = 0; return; }
    if (UY.bekle > 0) { UY.bekle -= dt; return; } UY.n++; UY.top += dt; if (UY.top < 1.5) return;
    var o = UY.top / UY.n; UY.n = UY.top = 0; var i = BAS.indexOf(MV.kalite);
    if (UY.once && o > UY.once * .93) { MV.kalite = BAS[i - 1]; UY.bitti = true; boyut(); return; } UY.once = 0;
    if (o > .0195) { if (i + 1 < BAS.length) { UY.once = o; MV.kalite = BAS[i + 1]; UY.bekle = .6; boyut(); } else UY.bitti = true; }
  }
  /* iPad'de bellek daralınca (çoğu kez oyun arkadayken) ekran kartı bağlamı düşer: donuk resim kalmasın, açılış resmi gelsin, sayfa kendini yenilesin. Art arda en çok 3 kez dener. */
  function yenile() {
    MV.kayip = true; perde(true); if (document.hidden) return; // öne gelince
    clearTimeout(yenile.z); yenile.z = setTimeout(function () {
      if (document.hidden) return; var k = [0, 0]; try { k = JSON.parse(sessionStorage.getItem('fezaMeyveYenile')) || k; } catch (e) { }
      var t = Date.now(), n = t - k[0] < 30000 ? k[1] + 1 : 1; if (n > 3) return; try { sessionStorage.setItem('fezaMeyveYenile', JSON.stringify([t, n])); } catch (e) { return; } location.reload();
    }, 500);
  }
  /* internetsiz çalışma: kaydet; yeni sürüm inmişse bütün dosyalar yüklendikten SONRA etkinleşsin (eski ve yeni dosyalar karışmasın), bir sonraki açılışta görünür */
  function internetsiz() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || Q.has('sw0')) return;
    navigator.serviceWorker.register('sw.js').then(function (k) {
      function gec() { if (!k.waiting) return; if (!MV.sessiz && MV.ses && !MV.ses.hazir && performance.now() < 60000) return setTimeout(gec, 2000); k.waiting.postMessage('gec'); }
      gec(); k.addEventListener('updatefound', function () { var y = k.installing; if (y) y.addEventListener('statechange', function () { if (y.state === 'installed') gec(); }); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden && navigator.onLine) k.update().catch(function () { }); });
    }).catch(function () { });
    try { if (navigator.storage && navigator.storage.persist && !MV.pc) navigator.storage.persist().catch(function () { }); } catch (e) { } // iPad yer açarken oyunu silmesin
  }
  /* ---------- yükleme perdesi (#acilis, index.html): gökkuşağı gerçek hazırlık payı kadar dolar ---------- */
  var pay = 0, GERCEK = !MV.sessiz || Q.has('acilis');               // sessiz denemede perde hemen kalkar; perdeyi görmek için &acilis
  function yuk(k) { if (k < pay + .004 && k < 1 && pay) return; pay = MV.kis(k, 0, 1); MV.olay('yukle', { k: pay }); }
  MV.yuk = yuk; MV.on('yukle', function (v) { var e = document.getElementById('gkd'); if (e) e.style.transform = 'rotate(' + (-180 + 180 * v.k).toFixed(1) + 'deg)'; });
  function perde(kapali) { var s = document.documentElement.classList, e = document.getElementById('acilis'); clearTimeout(perde.z); if (e) { e.style.display = ''; } if (kapali) { s.remove('hazir', 'acildi', 'bitti'); pay = 0; yuk(.02); } else { s.add('acildi'); perde.z = setTimeout(function () { if (e) e.style.display = 'none'; }, GERCEK ? 420 : 0); } }
  function sinirli(soz, ad) { return Promise.race([soz, new Promise(function (t) { setTimeout(function () { t('gec'); }, 60000); })]).then(function (s) { if (s === 'gec') hata('hazırlık bitmedi, beklenmiyor', ad); }); } // bir modül takılırsa oyun yine açılsın
  MV.baslat = async function () {
    document.addEventListener('visibilitychange', function () { if (MV.kayip) yenile(); }); yuk(.35);
    if (MV.kayit) MV.kayit.v.sofra.forEach(MV.modelGetir); await MV.nefes(0);
    try { var r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: MV.sessiz }); } catch (e) { hata(e, 'ekran kartı'); return yenile(); } await MV.nefes(0);
    r.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); yenile(); }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.debug.checkShaderErrors = Q.has('denetle'); /* yoksa ilk kullanılan her gölgelendirici ekran kartını bekletir */
    document.getElementById('sahne').appendChild(r.domElement); r.domElement.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    MV.ctx = { cizici: r, sahne: new THREE.Scene(), kamera: new THREE.PerspectiveCamera(30, 4 / 3, 1, 220), dtGercek: 0 }; boyut(); addEventListener('resize', boyut); addEventListener('orientationchange', function () { setTimeout(boyut, 350); });
    if (window.ResizeObserver) new ResizeObserver(function () { var k = document.getElementById('sahne'); if (MV.hazir && !MV.kayip && (k.clientWidth !== MV.en || k.clientHeight !== MV.boy)) { boyut(); MV.ciz(); } }).observe(document.getElementById('sahne'));
    for (var i = 0; i < L.length; i++) { await MV.nefes(3); try { if (L[i].kur) await sinirli(L[i].kur(MV.ctx), L[i].ad); L[i].hazir = true; } catch (e) { hata(e, L[i].ad); } if (MV.derle) MV.derle(MV.ctx.sahne).catch(hata); yuk(.36 + .22 * (i + 1) / L.length); } // kurulan her şeyin gölgelendiricisi hemen ekran kartına gider: koşut derlenir
    for (i = 0; i < MV.hazirlik.length; i++) { await MV.nefes(0); try { await sinirli(MV.hazirlik[i](MV.ctx), 'hazırlık ' + i); } catch (e) { hata(e, 'hazırlık'); } yuk(.58 + .05 * (i + 1) / MV.hazirlik.length); }
    await MV.nefes(0); boyut(); try { await sinirli(MV.isit(function (k) { yuk(.63 + .35 * k); }), 'ısıtma'); } catch (e) { hata(e, 'ısıtma'); } if (MV.kayip) return;
    await MV.nefes(0); MV.hazir = true; MV.olay('hazir'); internetsiz(); donguBasla();
    if (GERCEK) await otur(); yuk(1); if (GERCEK) { document.documentElement.classList.add('bitti'); await new Promise(function (t) { setTimeout(t, 420); }); } if (MV.kayip) return; perde(false); MV.olay('acildi'); // gökkuşağı tamamlanır, yavru sevinir, perde kalkar
    if (Q.has('atla')) MV.olay('basla');
  };
  /* perde altında oyun döner: ilk ağır kareler görünmeden biter; yükleme ekranı da en az ~1,2 sn durur */
  function otur() { return new Promise(function (t) { var n = 0, s = 0, b = performance.now(); (function f(z) { var a = z - s; s = z; n = a > 0 && a < 30 ? n + 1 : 0; var g = performance.now(); if (document.hidden || g - (window.MV_T0 || 0) > 850 && (n >= 8 || g - b > 900)) return t(); requestAnimationFrame(f); })(0); }); }
  function donguBasla() {
    /* Döngü: zaman damgası yuvarlamasından doğan titremeyi düzelt (60 Hz'e yakınsa tam 1/60 ver, farkı yavaşça öde). iPad 120 Hz verirse ve kareler yetişmiyorsa her ikinci kare atlanır → düzenli 60. */
    var son = 0, borc = 0, yari = false, tek = false, yavas = 0, hizli = 0;
    (function dongu(t) {
      requestAnimationFrame(dongu); if (MV.elle || document.hidden || MV.kayip) { son = 0; borc = 0; if (bek.length) iste(); return; } donguT = performance.now();
      if (yari && (tek = !tek)) return;
      var ham = son ? (t - son) / 1000 : 1 / 60; son = t; if (ham <= 0) return;
      if (!MV.pc && !yari) { if (ham < .0105) hizli++; else if (ham < .03) { if (hizli > 60 && ++yavas > 40) yari = true; } if (hizli > 1200) { hizli = 61; yavas = 0; } }
      var dt = ham; if (Math.abs(ham - 1 / 60) < .0035) { borc += ham - 1 / 60; var o = borc * .08; borc -= o; dt = 1 / 60 + o; }
      MV.adim(dt); if (!(MV.secim && MV.secim.ortuyor)) { MV.ciz(); uyarla(ham); } if (bek.length) uyandir(); // harita/sofra ekranı her yeri örterken boşuna çizilmez
    })(0);
  };
})();
