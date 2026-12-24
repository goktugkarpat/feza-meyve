/* Bütün sesler: kesme, su, dinozorlar, çalgılar, müzik, anlatıcı. Sahibi: ses ajanı.
   Dosyalar base64 paket (file:// altında da çalışır): sesler/efekt.js, efekt2.js, muzik.js, yer.js (sesler/uretim/*.py üretir), anlatici.js (gen_voice.py).
   Bu modül kendisi yükler: açılış perdesi kalktıktan sonra, MV.nefes ile boş anlarda, küçük parçalarla; en gerekli sesler önce. Anlatıcı sözleri söylenecekleri an çözülür (bellekte en çok SOZ_EN söz).
   Yerlerin müziği: aynı eşlik, ezgi o yerin çalgısıyla; yer.js'teki birkaç nota örneğinden arka planda bir kez dizilir (yerDiz).
   ?sessiz : hiç ses bağlamı açılmaz.   ?sessiz&seskayit : (yalnız deneme) hoparlöre BAĞLANMADAN çalışır; MV.ses.kaydet() ile çıkan ses ölçülür.
   Dışarıya: MV.ses.ac() ilk dokunuşta (tekrar çağrılabilir) · MV.ses.cal(ad,{kaz,hiz,x,gecik}) · MV.ses.soyle(anahtar,{onem,omur,gecik})
   Kesme sesi üç katman: meyvenin kendi sesi (tok + çıtır + sulu, 3 çeşit) + su sıçraması (hıza bağlı) + nota (seride gam boyunca yükselir). Parmak hızı ayrıca 'vışş'ı sürer.
   Anlatıcı: iki cümle arası en az ARA sn, üst üste binmez, kaçan meyveye söz yok. */
(function () {
  'use strict';
  var kis = MV.kis, KAYIT = MV.q.has('seskayit'), KAPALI = MV.sessiz && !KAYIT, AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  var c = null, N = {}, T = {}, bas = {}, canli = [], sonCal = {}, sonSec = {}, gizli = false, az = null, sonAyar = '', PAY = 0.15, ARA = 7, ARA_BOL = 12;
  var GAM = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], BOY = { karpuz: .8, ananas: .85, portakal: .97, elma: 1, armut: .95, seftali: 1, muz: .92, kivi: 1.1, cilek: 1.2, uzum: 1.15, yildiz: 1.25, hindistan: .84, mango: .95, nar: .98, ahududu: 1.22, ejder: .93, incir: 1.15 };
  var SOZ_EN = 14, SES_BOY = { uzun: .8, anki: .86, stego: 1, igu: 1.06, para: 1.1, paki: 1.18, uc: 1.25 };
  function rs(a, b) { return a + (b - a) * Math.random(); } function simdi() { return performance.now() / 1000; } function sec(L) { return L[Math.random() * L.length | 0]; }

  /* ---------- dosyalar ---------- */
  function betik(ad) { return new Promise(function (r) { var s = document.createElement('script'); s.src = 'sesler/' + ad + '.js'; s.onload = function () { r(true); }; s.onerror = function () { r(false); }; document.head.appendChild(s); }); }
  function nefes(ms) { return MV.nefes ? MV.nefes(ms) : new Promise(function (r) { setTimeout(r, 0); }); }
  async function bayt(b) { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b).buffer; if (MV.b64) return (await MV.b64(b)).buffer; var i = atob(b), u = new Uint8Array(i.length); for (var k = 0; k < u.length; k++) u[k] = i.charCodeAt(k); return u.buffer; }
  async function coz(b64, hz) { try { var o = az[hz] || (az[hz] = new OAC(1, 1, hz)), y = await bayt(b64); return await new Promise(function (r) { var p = o.decodeAudioData(y, r, function () { r(null); }); if (p && p.catch) p.catch(function () { r(null); }); }); } catch (e) { return null; } }
  function baslangic(b) { var x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * .12 | 0); for (var i = 0; i < n; i++) if (x[i] > .004 || x[i] < -.004) return Math.max(0, i / b.sampleRate - .001); return 0; } // mp3 başındaki boşluğu atla: ses parmakla aynı anda çıksın
  var ONCE = /^(dugme|baslat|nota|vis|su\d|pop|hava|ac$|kapat|otur|kalk|selam)/, basladi = false;
  async function paketAc(E) { // en gerekliler önce; dörderli gruplar, her grubun ardından bir kare ara
    if (!E) return; var L = Object.keys(E); L.sort(function (a, b) { return ONCE.test(b) - ONCE.test(a); });
    for (var i = 0; i < L.length; i += 4) { await nefes(0); await Promise.all(L.slice(i, i + 4).map(async function (k) { var b = await coz(E[k], 44100); E[k] = null; if (b) { T[k] = b; bas[k] = baslangic(b); } })); }
  }
  async function muzikAc(ad) { var M = window.SES_MUZIK && SES_MUZIK[ad]; if (!M || !M.b) return; await nefes(0); var m = await coz(M.b, 32000); M.b = null; if (m) { T['m_' + ad] = m; mz.sure[ad] = M.s; mz.vur[ad] = M.v; } }
  async function yukle() {
    if (!OAC || basladi) return; basladi = true; az = {};
    if (await betik('efekt')) await paketAc(window.SES_EFEKT);
    await nefes(0); if (await betik('muzik')) { await muzikAc('menu'); mz.menuVar = !!T.m_menu; }
    await nefes(0); await betik('anlatici');
    await nefes(0); if (await betik('efekt2')) await paketAc(window.SES_EFEKT2);
    await muzikAc('oyun_a'); await muzikAc('oyun_b'); await muzikAc('oyun_c'); mz.hazir = !!(T.m_oyun_a && T.m_oyun_b && T.m_oyun_c);
    await nefes(0); await betik('yer'); await yerDiz();
    MV.ses.hazir = true;
  }
  /* sözler: söylenecekken çöz (iPad'de birkaç on ms); en eski sözler bellekten atılır */
  var sozSira = [];
  function sozVar(ad) { return !!(window.SES_ANLATICI && SES_ANLATICI[ad]); }
  function sozHazirla(ad) {
    var a = 's_' + ad; if (T[a] || !az || !sozVar(ad) || sozSira.indexOf(ad) >= 0) return; sozSira.push(ad);
    coz(SES_ANLATICI[ad].b, 24000).then(function (b) { if (b) T[a] = b; else sozSira.splice(sozSira.indexOf(ad), 1); while (sozSira.length > SOZ_EN) { var e = sozSira.shift(); delete T['s_' + e]; } });
  }
  /* yerin ezgi katmanı: nota listesini arka planda (OfflineAudioContext, ana iş parçacığı dışında) tek ses dosyasına çevir; oyun_b ile aynı uzunlukta ve aynı dikişle */
  var yerNo = 0, yerAd = 'kir';
  async function yerDiz() {
    var ad = yerAd, Y = window.SES_YER && SES_YER[ad], no = ++yerNo; if (!Y || !mz.sure.oyun_b || (T.m_yer && T.m_yer.ad === ad)) return; var S = mz.sure.oyun_b, hz = 32000, B = [], F = [];
    for (var i = 0; i < Y.n.length; i++) { await nefes(0); B[i] = await coz(Y.n[i], hz); if (!B[i]) return; F[i] = baslangic(B[i]); if (no !== yerNo) return; }
    var o = new OAC(1, Math.round((S + 2 * PAY) * hz), hz), son = o.createGain(); son.gain.value = Y.g; son.connect(o.destination);
    function diz(n, t) { // t < 0: notanın başı döngünün öbür ucunda çalındı, burada kuyruğu sürer
      var r = Math.pow(2, n[2] / 12), s = o.createBufferSource(), k = o.createGain(), b = Math.max(0, t), at = F[n[1]] + (b - t) * r; if (at >= B[n[1]].duration) return; s.buffer = B[n[1]]; s.playbackRate.value = r; k.gain.value = n[3]; s.connect(k); k.connect(son); s.start(b, at);
      if (n[4]) { var u = t + n[4]; if (u + .12 <= b) return s.disconnect(); if (u >= b) { k.gain.setValueAtTime(n[3], u); } k.gain.linearRampToValueAtTime(0, Math.max(u, b) + .12); s.stop(Math.max(u, b) + .14); }
    }
    for (i = 0; i < Y.o.length; i++) { if (i % 24 === 0) { await nefes(0); if (no !== yerNo) return; } var n = Y.o[i], t = n[0] + PAY; diz(n, t); if (n[0] > S - 4) diz(n, t - S); if (n[0] < PAY) diz(n, t + S); }
    var b = await new Promise(function (r) { o.oncomplete = function (e) { r(e.renderedBuffer); }; var p = o.startRendering(); if (p && p.then) p.then(r, function () { r(null); }); }); if (!b || no !== yerNo) return;
    T.m_yer = { ad: ad, b: b }; if (c && mz.calan && mz.calan.tema === 'oyun') yerBagla(mz.calan);
  }

  /* ---------- ses yolu: efekt → sıkıştırıcı ┐
                          müzik (süzgeç, kısma) ┼→ tepe sınırlayıcı → çıkış
                          söz (netlik)          ┘ ---------- */
  function K(g, h) { var n = c.createGain(); n.gain.value = g; if (h) n.connect(h); return n; }
  function KS(esik, oran, on, bir, diz) { var k = c.createDynamicsCompressor(); k.threshold.value = esik; k.ratio.value = oran; k.attack.value = on; k.release.value = bir; k.knee.value = diz; return k; }
  function suz(tur, f, q, g) { var b = c.createBiquadFilter(); b.type = tur; b.frequency.value = f; if (q) b.Q.value = q; if (g) b.gain.value = g; return b; }
  function yak(p, v, sn) { p.setTargetAtTime(v, c.currentTime, sn); }
  function oturum() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } }
  function kurBaglam() {
    oturum(); c = new AC({ latencyHint: 'interactive' }); N = {}; canli = []; hava = null; sonCal = {};
    N.cikis = K(1); if (KAYIT) kayitKur(); else N.cikis.connect(c.destination);
    var lim = KS(-4, 20, .002, .1, 0); lim.connect(K(.86, N.cikis)); N.son = K(.8, lim);
    var sk = KS(-15, 3.2, .006, .14, 9); sk.connect(K(.72, N.son)); N.efKis = K(1, sk); N.efekt = K(1, N.efKis);
    N.mSuz = suz('lowpass', 18000, .5); N.mSuz.connect(N.son); N.mVur = K(1, N.mSuz); N.mKis = K(1, N.mVur); N.muzik = K(1, N.mKis); N.raf = suz('highshelf', 2200, 0, RAF[yerAd] || .01); N.raf.connect(N.muzik);
    var s1 = suz('highpass', 130, .7), s2 = suz('peaking', 2700, .8, 3), s3 = KS(-22, 2.2, .005, .15, 10); s1.connect(s2); s2.connect(s3); s3.connect(K(.95, N.son)); N.soz = K(1, s1);
    sonAyar = ''; ayarla(); c.onstatechange = function () { if (c && c.state === 'running') uyandi = simdi(); };
  }
  var uyandi = 0, takili = 0, RAF = { kir: 0, kumsal: 1.5, kar: 2, gece: -9 };
  function duz(v) { return v > .005 ? Math.pow(v, 1.4) : 0; }
  function ayarla() { var a = MV.ayar, s = a.muzik + '|' + a.efekt + '|' + a.ses; if (!c || s === sonAyar) return; var ilk = !sonAyar; sonAyar = s; [['muzik', .86 * duz(a.muzik / .7)], ['efekt', duz(a.efekt)], ['soz', duz(a.ses)]].forEach(function (q) { if (ilk) N[q[0]].gain.value = q[1]; else yak(N[q[0]].gain, q[1], .04); }); }

  /* ---------- tek seferlik sesler ---------- */
  function cesit(ad) { if (T[ad]) return ad; var n = 0; while (T[ad + (n + 1)]) n++; if (!n) return null; var i = 1 + (Math.random() * n | 0); if (n > 1 && i === sonSec[ad]) i = i % n + 1; sonSec[ad] = i; return ad + i; }
  function cal(ad, o) { // o: {kaz, hiz, x (dünya), gecik, ara, sabit}
    if (!c || c.state !== 'running' || gizli) return null; o = o || {}; var t = c.currentTime; if (o.ara && t - (sonCal[ad] === undefined ? -9 : sonCal[ad]) < o.ara) return null; var a = cesit(ad); if (!a) return null; sonCal[ad] = t;
    if (canli.length > 30) { var e = canli.shift(); try { e.k.gain.setTargetAtTime(0, t, .012); e.s.stop(t + .06); } catch (x) { } }
    var s = c.createBufferSource(), k = c.createGain(), son = k, q = null; s.buffer = T[a]; s.playbackRate.value = (o.hiz || 1) * (o.sabit ? 1 : rs(.965, 1.035)); k.gain.value = o.kaz === undefined ? 1 : o.kaz; s.connect(k);
    if (o.x !== undefined && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = kis(o.x / (MV.alan.w / 2), -1, 1) * .5; k.connect(q); son = q; }
    son.connect(N.efekt); s.start(t + (o.gecik || 0), bas[a] || 0); var z = { s: s, k: k }; canli.push(z); s.onended = function () { var i = canli.indexOf(z); if (i >= 0) canli.splice(i, 1); son.disconnect(); }; return z;
  }
  function nota(i, kaz, x, gecik) { i = kis(i, 0, GAM.length - 1); var y = GAM[i], u = y >= 12; cal(u ? 'nota2' : 'nota', { hiz: Math.pow(2, (u ? y - 12 : y) / 12), kaz: kaz, x: x, gecik: gecik || 0, sabit: true }); }

  /* ---------- parmak: havada 'vışş' ---------- */
  var hava = null, pHiz = 0, pT = -9, pYon = { x: 0, y: 0 }, visT = -9, visAz = true;
  MV.on('parmak', function (e) {
    if (!c || c.state !== 'running') return; var t = simdi(); if (e.faz === 'bas') { visAz = true; return; } if (e.faz === 'birak') { pHiz *= .5; return; }
    var h = e.hiz || 0, dx = e.x - e.px, dy = e.y - e.py, u = Math.sqrt(dx * dx + dy * dy); pHiz = Math.max(pHiz * .6, h); pT = t; if (h < 9) visAz = true; if (u < .02) return; dx /= u; dy /= u;
    var don = dx * pYon.x + dy * pYon.y < -.2; pYon.x += (dx - pYon.x) * .5; pYon.y += (dy - pYon.y) * .5;
    if (h > 15 && (visAz || don) && t - visT > .17) { visT = t; visAz = false; var g = kis((h - 10) / 45, .12, 1); cal('vis', { kaz: .35 + .75 * g, hiz: .82 + .5 * g, x: e.x }); }
  });
  function havaYuru() { // sürekli ince esinti: gürlüğü ve parlaklığı parmak hızıyla
    if (!hava) { if (!T.hava) return; hava = { s: c.createBufferSource(), f: suz('bandpass', 900, .8), k: K(0, N.efekt), v: 0 }; hava.s.buffer = T.hava; hava.s.loop = true; hava.s.loopStart = .06; hava.s.loopEnd = Math.min(1.9, T.hava.duration - .06); hava.s.connect(hava.f); hava.f.connect(hava.k); hava.s.start(); }
    if (simdi() - pT > .045) pHiz *= .72; var v = pHiz < 2 ? 0 : Math.pow(kis(pHiz / 55, 0, 1), 1.3) * .5; if (Math.abs(v - hava.v) > .004 || (!v && hava.v)) { hava.v = v; yak(hava.k.gain, v, .025); yak(hava.f.frequency, 700 + pHiz * 55, .03); }
  }

  /* ---------- kesme ---------- */
  var kesT = [], tekNota = 0, kesSay = 0, ovguSay = 0, tanit = {};
  MV.on('kes', function (v) {
    kesSay++; ovguSay++; sozKes(v); if (!c || c.state !== 'running') return; var t = c.currentTime, h = kis((v.hiz || 20) / 48, 0, 1), sira = v.sira || 1;
    while (kesT.length && t - kesT[0] > .09) kesT.shift(); var kalabalik = 1 / (1 + .28 * kesT.length); kesT.push(t); // aynı anda çok kesişte her biri biraz kısılır: patlamaz, ama hepsi duyulur
    var ad = T['k_' + v.tur + '1'] ? 'k_' + v.tur : 'k_portakal';
    if (v.dev) { var i = v.can === undefined ? 3 : Math.round((1 - (v.kalan || 0)) * 8); cal('devvur', { kaz: .95, x: v.x, hiz: 1 + .02 * i }); cal(ad, { kaz: .75, hiz: .8, x: v.x }); cal('su', { kaz: .5 + .4 * h, hiz: .8, x: v.x, gecik: .012 }); nota(i, .55, v.x, .01); }
    else {
      cal(ad, { kaz: (.8 + .3 * h) * kalabalik, hiz: 1 + .02 * Math.min(sira - 1, 5), x: v.x }); cal('su', { kaz: (.22 + .5 * h) * kalabalik, hiz: rs(.86, 1.2), x: v.x, gecik: .012 });
      if (sira > 1) nota(sira, Math.min(.85, .46 + .09 * sira), v.x, .008); else { tekNota = (tekNota + sec([1, 2, 3])) % 5; nota(tekNota, .30, v.x, .008); }
    }
    N.mVur.gain.cancelScheduledValues(t); N.mVur.gain.setTargetAtTime(.72, t, .008); N.mVur.gain.setTargetAtTime(1, t + .07, .11); // müzik kesişe yer açar
  });
  MV.on('seri', function (v) { cal(v.n >= 5 ? 'seri3' : v.n === 4 ? 'seri2' : 'seri1', { kaz: .85, sabit: true, gecik: .05, x: v.x * .4 }); if (v.n >= 4) mz.cosku = simdi() + 9; soyle(sirayla('seri', 3), { onem: 1, omur: 1.8, gecik: .7, olasi: .6 }); });
  MV.on('firlat', function (v) { cal('pop', { kaz: .5, hiz: BOY[v.tur] || 1, x: v.x === undefined ? (v.meyve ? v.meyve.x : 0) : v.x, ara: .04 }); });

  /* ---------- dinozorlar: 'hap' olayla, çiğneme/yutma/sevinç yavrunun hâline bakarak görüntüyle aynı anda ---------- */
  var hal = {}, sevT = -9, hapT = -9;
  function dn(ad) { return T['yut_' + ad] ? ad : 'stego'; }
  function sevin(ad, x, gecik) { var t = simdi(); if (t - sevT < 1.1) return; sevT = t; cal('sev_' + dn(ad), { kaz: rs(.55, .72), x: x, gecik: gecik || 0 }); }
  function dinoX(ad) { var L = MV.dino && MV.dino.liste; if (L) for (var i = 0; i < L.length; i++) if (L[i].ad === ad) return L[i].x0; return 0; }
  MV.on('kap', function (v) {
    var d = dn(v.dino), t = simdi(), sik = kis((t - hapT) / .7, .45, 1); hapT = t; cal('hap_' + d, { kaz: .8 * sik, x: v.x, ara: .12 }); // art arda kapışlarda hafifler
     if (!MV.dino || !MV.dino.liste) { for (var i = 0; i < 4; i++) cal('cig_' + d, { kaz: .5, x: v.x, gecik: .28 + i * .22 }); cal('yut_' + d, { kaz: .5, x: v.x, gecik: 1.2 }); sevin(d, v.x, 1.6); }
    if (!v.istek) soyle(sirayla('yedi', 5), { onem: 0, omur: 1.4, gecik: .5, olasi: .3 });
  });
  function dinoYuru() {
    var L = MV.dino && MV.dino.liste; if (!L) return;
    for (var i = 0; i < L.length; i++) {
      var D = L[i], h = hal[D.ad] || (hal[D.ad] = { hal: '', n: 0 }), d = dn(D.ad), x = D.x0;
      if (D.hal === 'cigne') { var n = Math.floor(D.halT * ((D.huy && D.huy.cigHiz) || 4.2)); if (h.hal !== 'cigne' || D.halT < .05) h.n = 0; if (n > h.n) { h.n = n; cal('cig_' + d, { kaz: .55 * rs(.8, 1), x: x }); } }
      else if (D.hal !== h.hal) { if (D.hal === 'yut') cal('yut_' + d, { kaz: .5, x: x }); else if (h.hal === 'yut') sevin(d, x, .06); }
      h.hal = D.hal;
    }
  }

  /* ---------- gökkuşağı, dev meyve, kutlama, düğmeler ---------- */
  MV.on('gokkusagi', function (v) {
    mz.k = v.k; if (!(v.renk >= 0)) return; if (v.renk >= 6) { cal('tamam', { kaz: .9, sabit: true }); return; }
    cal('renk', { kaz: .75, sabit: true, gecik: .12 }); nota(v.renk + 3, .3, 0, .42);
    if (v.renk === 0) soyle('gok1', { onem: 2, omur: 7, gecik: .5 }); else if (v.renk === 3) soyle('gok2', { onem: 1, omur: 4, gecik: .5 }); else if (v.renk === 5) soyle('gok3', { onem: 2, omur: 6, gecik: .5 });
  });
  MV.on('devGeldi', function () { cal('dev', { kaz: .9, sabit: true }); soyle('dev1', { onem: 3, omur: 5, gecik: .7 }); });
  MV.on('devBitti', function (v) { cal('devpatla', { kaz: 1.1, sabit: true, x: (v.x || 0) * .3 }); });
  MV.on('mod', function (v) {
    var devam = v.once === 'durdu'; if (v.mod === 'durdu') { sozSus(); return; }
    if (v.mod === 'oyun' && !devam) { hal = {}; kesSay = ovguSay = 0; mz.k = 0; if (soz.ad && /^(menu|son|harita|sofra|yeni)/.test(soz.ad)) { sozSus(); soz.izin = 0; } soyle(sirayla('basla', 2), { onem: 3, omur: 6, gecik: .75 }); }
    if (v.mod === 'kutlama' && !devam) { var g = vurusaKalan(.5); cal('kutla', { kaz: .95, sabit: true, gecik: g }); if (c) { N.mVur.gain.cancelScheduledValues(c.currentTime); N.mVur.gain.setTargetAtTime(.3, c.currentTime + Math.max(0, g - .1), .08); N.mVur.gain.setTargetAtTime(1, c.currentTime + g + 3.3, .4); } for (var i = 0; i < 6; i++) cal('konfeti', { kaz: rs(.25, .5), gecik: .15 + i * .38 + rs(0, .2), x: rs(-7, 7) }); (MV.kayit ? MV.kayit.v.sofra : ['stego', 'uc', 'uzun']).forEach(function (d, j) { cal('sev_' + dn(d), { kaz: .5, gecik: 1.0 + j * .45, x: -5 + j * 5 }); }); soyle(sec(['kutlama1', 'kutlama2', 'kutlama1', 'devbitti']), { onem: 3, omur: 6, gecik: 1.7 }); }
    if (v.mod === 'son') { cal('son', { kaz: .8, sabit: true, gecik: .2 }); soyle(MV.kayit && MV.kayit.v.yeni ? 'yeni1' : 'son1', { onem: 2, omur: 14, gecik: 2.2 }); }
    if (v.mod === 'menu') { sozSus(); }
  });
  MV.on('basla', function () { cal('baslat', { kaz: .8, sabit: true, ara: .5 }); }); MV.on('tekrar', function () { cal('baslat', { kaz: .8, sabit: true, ara: .5 }); });
  MV.on('ipucu', function (v) { if (v && v.kacinci > 2 && v.kacinci % 2) return; soyle(v && v.kacinci > 1 ? 'ipucu2' : 'ipucu1', { onem: 2, omur: 3 }); });
  MV.on('ayar', function () { ayarla(); });
  MV.on('arayuz', function (v) {
    if (v.ad === 'dugme') cal(sec(['dugme', 'dugme2']), { kaz: .8 }); else if (v.ad === 'say') cal('nota2', { kaz: .10 + .08 * (v.k || 0), hiz: Math.pow(2, GAM[Math.round((v.k || 0) * 8)] / 12) * .75, sabit: true, ara: .05 });
    else if (v.ad === 'rekor') { cal('tamam', { kaz: .8, sabit: true }); cal('pirilti', { kaz: .8, gecik: .5 }); }
    else if (v.ad === 'surgu') { if (v.tur === 'efekt') { cal('k_portakal', { kaz: 1 }); cal('su', { kaz: .5, gecik: .012 }); nota(2, .4, 0, .01); } else if (v.tur === 'ses') { sozSus(); soyle('ovgu' + (1 + (Math.random() * 3 | 0)), { onem: 3, omur: 2, hemen: true }); } }
  });

  /* ---------- istek, sürprizli meyveler, yerler, yumurta, seçim, yavru şakaları ---------- */
  function sozSil(re) { if (soz.bek && re.test(soz.bek.ad)) soz.bek = null; }
  MV.on('istek', function (v) { var x = dinoX(v.dino); cal('istek', { kaz: .75, x: x, sabit: true }); cal('selam_' + v.dino, { kaz: .5, x: x, gecik: .30 }); soyle('ist_' + v.tur, { onem: 2, omur: 3.5, gecik: .75, ara: 1.2 }); });
  MV.on('istekOldu', function (v) { sozSil(/^ist_/); cal('istekoldu', { kaz: .85, sabit: true, x: (v.x || 0) * .5 }); sevT = simdi(); cal('sev_' + dn(v.dino), { kaz: .75, x: v.x, gecik: .5 }); soyle(sirayla('oldu', 4), { onem: 1, omur: 2.2, gecik: 1.1, ara: 2.5, olasi: .75 }); });
  MV.on('istekBitti', function (v) { sozSil(/^ist_/); cal('istekbitti', { kaz: .5, sabit: true, x: dinoX(v.dino) }); });
  var gucN = {}, buzda = false;
  MV.on('guc', function (v) {
    var g = v.guc, n = gucN[g] = (gucN[g] || 0) + 1; cal(g, { kaz: g === 'buz' ? .95 : .85, x: v.x, sabit: true }); if (g === 'buz') { buzda = true; cal('yavasla', { kaz: .8, sabit: true, gecik: .16 }); }
    soyle(g + (n % 2 ? 1 : 2), { onem: n < 3 ? 2 : 1, omur: 2.5, gecik: g === 'miknatis' && n % 2 === 0 ? 1.3 : .8, ara: 1.5, olasi: n < 3 ? 1 : .35 });
  });
  MV.on('gucBitti', function (v) { if (v.guc === 'buz') { if (buzda) cal('hizlan', { kaz: .6, sabit: true }); buzda = false; } });
  MV.on('firlat', function (v) { if (v.meyve && v.meyve.guc) cal('pirilti', { kaz: .6, x: v.x, gecik: .1, ara: 1 }); });
  MV.on('yer', function (v) { yerAd = v.yer; if (c && N.raf) yak(N.raf.gain, RAF[yerAd] || 0, .3); if (T.m_yer && T.m_yer.ad !== yerAd) T.m_yer = null; if (basladi) yerDiz().catch(function (e) { MV.hata(e, 'yer müziği'); }); if (v.ilk) return; cal('yer_' + v.yer, { kaz: .85, sabit: true }); soyle('yer_' + v.yer, { onem: 2, omur: 4, gecik: .7, hemen: true }); });
  var ekranT = {};
  MV.on('secimSes', function (v) {
    var a = v.ad; if (a === 'ac') { cal('ac', { kaz: .7 }); var e = v.ekran || v.ne || (MV.secim && (MV.secim.simdi || (typeof MV.secim.acik === 'string' && MV.secim.acik))); if (e === 'harita' || e === 'sofra') { if (simdi() - (ekranT[e] || -99) > 45) { ekranT[e] = simdi(); soyle(e + '1', { onem: 2, omur: 3, gecik: .5, hemen: true }); } } }
    else if (a === 'kapa') { cal('kapat', { kaz: .6 }); sozSil(/^(harita|sofra)/); if (soz.calan && /^(harita|sofra)/.test(soz.ad)) sozSus(); }
    else if (a === 'yer') { cal('otur', { kaz: .8, sabit: true }); sozSil(/^harita/); }
    else if (a === 'otur') { cal('otur', { kaz: .8, sabit: true }); cal('selam_' + v.dino, { kaz: .7, gecik: .16 }); } else if (a === 'gidik') cal('kikir', { kaz: .75, hiz: SES_BOY[v.dino] || 1, ara: .5 });
    else if (a === 'yumurta') { cal('yumtik', { kaz: .7 }); cal('yumtik', { kaz: .4, gecik: .22 }); } else if (a === 'tut') cal('pop', { kaz: .5, hiz: 1.2 }); else if (a === 'birak') cal('kalk', { kaz: .6 });
  });
  var yumDok = 0;
  MV.on('yumurtaGeldi', function (v) { yumDok = 0; cal('yumyuvar', { kaz: .8, sabit: true }); soyle('yumurta1', { onem: 3, omur: 5, gecik: Math.max(.9, (v && v.sn || 1.7) - .2), ara: .8 }); });
  MV.on('yumurtaOturdu', function (v) { cal('tip', { kaz: .9, x: v && v.x }); cal('pirilti', { kaz: .5, gecik: .1 }); });
  MV.on('yumurtaDokun', function (v) { sozSil(/^yumurta1/); cal('yumtik', { kaz: .85, hiz: 1 + .06 * Math.min(yumDok, 8), x: v && v.x }); nota(2 + Math.min(yumDok, 8), .35, v && v.x || 0, .03); yumDok++; });
  MV.on('yumurtaKipir', function (v) { cal('yumtik', { kaz: .35, hiz: 1.25, x: v && v.x, ara: .25 }); });
  MV.on('yumurtaCit', function (v) { cal('yumcat', { kaz: .35 + .3 * (v && v.k || 0), hiz: 1.12, x: v && v.x, ara: .15 }); });
  MV.on('yumurtaCatla', function (v) { cal('yumcat', { kaz: .9 }); cal('pirilti', { kaz: .7, gecik: .25 }); nota(3 + (v.n || 1), .5, 0, .2); sozSil(/^yumurta/); soyle(v.n >= v.gerek ? 'yumurta4' : v.gerek - v.n === 1 ? 'yumurta3' : 'yumurta2', { onem: 3, omur: 2.5, gecik: .35, ara: .4 }); });
  MV.on('yumurtaKir', function () { cal('yumcik', { kaz: 1, sabit: true }); mz.cosku = simdi() + 14; });
  MV.on('yavruCikti', function (v) { sozSil(/^yumurta/); cal('sev_' + dn(v.dino), { kaz: .85, gecik: .15 }); soyle('yavru_' + v.dino, { onem: 3, omur: 6, gecik: 1.0, ara: .5 }); });
  MV.on('dinoYap', function (v) {
    var x = v.x === undefined ? dinoX(v.dino) : v.x, h = SES_BOY[v.dino] || 1, i = v.is;
    if (i === 'dans') { cal('sev_' + dn(v.dino), { kaz: .5, x: x, gecik: 1.25, ara: 1 }); } else if (i === 'kikir') cal('kikir', { kaz: .5, hiz: h, x: x, gecik: rs(0, .15) }); else if (i === 'vay') cal('vay', { kaz: .42, hiz: h, x: x, gecik: rs(0, .12) });
    else if (i === 'hapsir' || i === 'burun' || i === 'tip' || i === 'ot' || i === 'tos' || i === 'gurul' || i === 'uyku') cal(i, { kaz: i === 'tip' || i === 'gurul' ? .6 : .55, x: x, ara: .12 });
    else if (i === 'aferin') { cal('sev_igu', { kaz: .45, x: x, ara: 1.5 }); nota(5, .25, x, .1); nota(7, .25, x, .22); } else if (i === 'uyan') cal('selam_anki', { kaz: .55, hiz: 1.15, x: x }); else if (i === 'gel') { cal('otur', { kaz: .5, x: x }); cal('selam_' + v.dino, { kaz: .5, x: x, gecik: .25 }); } else if (i === 'git') cal('kalk', { kaz: .5, x: x });
  });

  /* ---------- müzik: katmanlar aynı anda döner; hangisinin ne kadar duyulduğu oyunun gidişine bağlı ---------- */
  var mz = { hazir: false, sure: {}, vur: {}, tema: null, calan: null, k: 0, cosku: 0 }, KAT = { menu: ['menu'], oyun: ['oyun_a', 'oyun_b', 'oyun_c'] };
  var EZGI = [1, 1, 1, .12, 1, 1, 1, .5, .12]; // 8 ölçülük bölümlerde ezginin payı: arada dinlenir, bıktırmaz
  function muzikBasla(tema) {
    var t = c.currentTime, e = mz.calan, y = { tema: tema, t0: t + .06, L: {} };
    if (e) for (var a in e.L) if (e.L[a]) { e.L[a].k.gain.cancelScheduledValues(t); e.L[a].k.gain.setTargetAtTime(0, t, .28); e.L[a].s.stop(t + 1.8); }
    KAT[tema].forEach(function (a) { if (!T['m_' + a]) return; var s = c.createBufferSource(), k = K(0, a === 'oyun_a' ? N.raf : N.muzik); s.buffer = T['m_' + a]; s.loop = true; s.loopStart = PAY; s.loopEnd = PAY + mz.sure[a]; s.connect(k); s.start(y.t0, PAY); s.onended = function () { k.disconnect(); }; y.L[a] = { s: s, k: k, v: 0 }; }); mz.calan = y; mz.tema = tema; if (tema === 'oyun') yerBagla(y);
  }
  function yerBagla(m) { // yerin ezgisi, çalan katmanlarla aynı vuruşa oturur
    var Y = T.m_yer, e = m.L.yer, t = c.currentTime; if (e && Y && e.ad === Y.ad) return; if (e) { e.k.gain.cancelScheduledValues(t); e.k.gain.setTargetAtTime(0, t, .3); e.s.stop(t + 2); m.L.yer = null; } if (!Y || Y.ad !== yerAd) return;
    var S = mz.sure.oyun_b, b = Math.max(t + .06, m.t0), s = c.createBufferSource(), k = K(0, N.muzik); s.buffer = Y.b; s.loop = true; s.loopStart = PAY; s.loopEnd = PAY + S; s.connect(k); s.start(b, PAY + (b - m.t0) % S); s.onended = function () { k.disconnect(); }; m.L.yer = { s: s, k: k, v: 0, ad: Y.ad };
  }
  function pay(a, v, sn) { var q = mz.calan.L[a]; if (q && Math.abs(q.v - v) > .01) { q.v = v; yak(q.k.gain, v, sn); } }
  function vurusaKalan(enAz) { var m = mz.calan; if (!m || !c) return enAz; var v = mz.vur[KAT[m.tema][0]], u = (c.currentTime + enAz - m.t0) / v; return enAz + (Math.ceil(u) - u) * v; }
  function muzikYuru() {
    if (!mz.menuVar && !mz.hazir) return; var m = MV.durum.mod, tema = m === 'menu' || m === 'son' ? 'menu' : m === 'durdu' ? (mz.tema || 'oyun') : 'oyun'; if (tema === 'oyun' ? !mz.hazir : !mz.menuVar) { if (mz.calan) pay('menu', 0, .4); return; } if (!mz.calan || mz.calan.tema !== tema) { if (m === 'son' && c.currentTime - (sonCal.son || 0) < 1.1) return; muzikBasla(tema); }
    var dur = m === 'durdu', sz = dur ? 650 : buzda && (m === 'oyun' || m === 'dev') ? 1100 : 18000; if (sz !== mz.sz) { mz.sz = sz; yak(N.mSuz.frequency, sz, sz === 1100 ? .3 : .12); } // buz: müzik de 'donar', sonra açılır
    if (tema === 'menu') pay('menu', 1, .5); else { var b = Math.floor((c.currentTime - mz.calan.t0) / (mz.sure.oyun_a / 3)), sen = m === 'dev' || m === 'kutlama'; var yum = m === 'yumurta', cik = yum && simdi() < mz.cosku, ez = sen || cik ? 1 : yum ? .15 : EZGI[Math.max(0, b) % EZGI.length], yk = mz.calan.L.yer, yv = yk && yk.ad === yerAd;
      if (yk && !yv) yerBagla(mz.calan); pay('oyun_a', yum && !cik ? .6 : 1, .3); pay('oyun_b', yv ? 0 : ez, .5); pay('yer', ez, .5); pay('oyun_c', m === 'kutlama' ? 1 : m === 'dev' ? .85 : cik ? .7 : yum ? 0 : simdi() < mz.cosku ? .5 : mz.k > .72 ? .32 : 0, .45); }
    var kisma = soz.calan ? .36 : dur ? .6 : 1; if (kisma !== mz.kisma) { mz.kisma = kisma; yak(N.mKis.gain, kisma, kisma < 1 ? .07 : .35); } var ek = soz.calan ? .55 : 1; if (ek !== mz.ek) { mz.ek = ek; yak(N.efKis.gain, ek, .08); }
  }

  /* ---------- anlatıcı ---------- */
  var soz = { calan: null, ad: '', izin: 0, son: -99, bek: null, gecmis: [], sayac: {}, menu: false };
  function sirayla(on, n) { var i = soz.sayac[on]; i = soz.sayac[on] = i === undefined ? 0 : (i + 1) % n; return on + (i + 1); }
  /* onem: 3 mutlaka, 0 sohbet · omur: bu süre içinde sıra gelmezse söylenmez (geciken söz yersiz kalır) · ara: son sözden sonra bu kadar sn yeter (yoksa ARA) · hemen: çalan daha önemsiz sözü keser (Feza bir şey seçince) */
  function soyle(ad, o) {
    if (KAPALI || !AC) return; o = o || {}; var t = simdi(), onem = o.onem || 0; if (o.olasi !== undefined && Math.random() > o.olasi) return; if (!onem && MV.istek && MV.istek.simdi) return; if (o.ara === undefined && MV.durum.mod === 'oyun' && (onem < 3 && mz.k > .91 || onem < 2 && mz.k > .77)) return; // 'gökkuşağı tamamlanıyor' ve dev meyve sözlerine yer kalsın
    if (onem < 2 && MV.durum.mod === 'kutlama') return;
    var b = t + (o.gecik || 0); if (onem < 2 && b < (o.ara === undefined ? soz.izin : soz.son + o.ara)) return; if (soz.gecmis.indexOf(ad) >= 0 && onem < 2) return; if (!onem && t < soz.son + ARA_BOL) return; if (soz.bek && soz.bek.onem > onem && soz.bek.bit > t) return;
    if (window.SES_ANLATICI && !sozVar(ad)) return; if (o.hemen && soz.calan && soz.onem <= onem) sozSus(); sozHazirla(ad);
    soz.bek = { ad: ad, onem: onem, bas: b, bit: b + (o.omur || 2), ara: o.hemen ? .3 : o.ara };
  }
  function sozYuru() {
    var q = soz.bek, t = simdi(); if (!q || soz.calan) return; if (t > q.bit) { soz.bek = null; return; } if (t < q.bas || t < (q.ara === undefined ? soz.izin : soz.son + q.ara) || t < uyandi + .35) return; if (!T['s_' + q.ad]) return sozHazirla(q.ad); soz.bek = null; sozCal(q.ad); soz.onem = q.onem;
  }
  function sozCal(ad, zorla) {
    var b = T['s_' + ad]; if (!b || !c || c.state !== 'running' || soz.calan) return; var s = c.createBufferSource(), k = K(1, N.soz), z = { s: s, k: k }; s.buffer = b; s.connect(k); s.start(c.currentTime + .05); soz.calan = z; soz.ad = ad; soz.gecmis.push(ad); if (soz.gecmis.length > 6) soz.gecmis.shift(); if (MV.ses.gunluk) MV.ses.gunluk.push([+MV.zaman.gercek.toFixed(2), +simdi().toFixed(2), ad, +b.duration.toFixed(2)]);
    s.onended = function () { k.disconnect(); if (soz.calan === z) { soz.calan = null; soz.son = simdi(); soz.izin = soz.son + (zorla ? 1 : ARA); } };
  }
  function sozSus() { soz.bek = null; var z = soz.calan; if (!z || !c) return; soz.calan = null; soz.son = simdi(); soz.izin = soz.son + ARA; try { z.k.gain.setTargetAtTime(0, c.currentTime, .04); z.s.stop(c.currentTime + .25); } catch (e) { } }
  function sozKes(v) {
    if (v.ozel) return soyle('yildiz', { onem: 2, omur: 3, gecik: .6 }); if (v.dev) { if (v.kalan > 0 && v.kalan <= .4) soyle('dev2', { onem: 1, omur: 1.5 }); return; } if (MV.durum.mod !== 'oyun') return;
    if (ovguSay > 24 && (v.sira || 1) < 2) { soyle(sirayla('ovgu', 3), { onem: 1, omur: 2, gecik: .5 }); if (soz.bek && /^ovgu/.test(soz.bek.ad)) ovguSay = -(Math.random() * 14 | 0); return; }
    if (kesSay > 3 && !tanit[v.tur] && sozVar(v.tur)) { soyle(v.tur, { onem: 0, omur: 1.2, gecik: .4 }); if (soz.bek && soz.bek.ad === v.tur) tanit[v.tur] = 1; }
  }

  /* ---------- açma, kesinti, arka plan ---------- */
  function ac() {
    if (KAPALI || !AC) return; if (!c) kurBaglam(); if (gizli) return; oturum();
    if (c.state !== 'running') {
      var b = c; c.resume().catch(function () { }); try { var s = c.createBufferSource(); s.buffer = c.createBuffer(1, 64, 22050); s.connect(N.cikis); s.start(0); } catch (e) { }
      setTimeout(function () { if (c === b && !gizli && c.state !== 'running') { if (++takili >= 2) { takili = 0; yenidenKur(); } } else takili = 0; }, 900); // iPad'de telefon/Siri sonrası takılı kalırsa: sonraki dokunuşta yeni bağlam
    }
    if (!soz.menu && MV.durum.mod === 'menu') { soz.menu = true; soyle('menu1', { onem: 1, omur: 9, gecik: .9 }); }
  }
  function yenidenKur() { try { c.onstatechange = null; c.close(); } catch (e) { } c = null; mz.calan = null; mz.sz = mz.kisma = mz.ek = undefined; soz.calan = null; kesT.length = 0; }
  function gizle(g) { if (g === gizli) return; gizli = g; if (!c) return; if (g) { sozSus(); try { c.suspend(); } catch (e) { } } else setTimeout(function () { if (!gizli) ac(); }, 60); }
  if (!KAPALI) {
    document.addEventListener('visibilitychange', function () { gizle(document.hidden); }); addEventListener('pagehide', function () { gizle(true); }); addEventListener('pageshow', function () { gizle(document.hidden); });
    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(function (a) { addEventListener(a, function () { if (!c || c.state !== 'running') { if (gizli && !document.hidden) gizli = false; ac(); } }, { capture: true, passive: true }); });
  }

  /* ---------- deneme: hoparlöre gitmeden çıkan sesi topla ---------- */
  var kay = null;
  function kayitKur() { var p = c.createScriptProcessor(4096, 2, 2), bos = c.createMediaStreamDestination(); N.cikis.connect(p); p.connect(bos); p.onaudioprocess = function (e) { if (!kay) return; for (var i = 0; i < 2; i++) kay[i].push(new Float32Array(e.inputBuffer.getChannelData(i))); }; }
  function kaydet(basla) { if (!KAYIT) return null; if (basla) { kay = [[], []]; return c && c.sampleRate; } var k = kay; kay = null; if (!k || !k[0].length) return null; var n = k[0].length * 4096, o = new Int16Array(n * 2); for (var j = 0; j < 2; j++) k[j].forEach(function (b, i) { for (var q = 0; q < 4096; q++) o[(i * 4096 + q) * 2 + j] = kis(b[q], -1, 1) * 32767; }); var u = new Uint8Array(o.buffer), s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }

  MV.ses = { hazir: false, ac: ac, cal: cal, soyle: soyle, kaydet: kaydet, gunluk: KAYIT ? [] : null, tamponlar: KAYIT ? T : null, get durumu() { return { baglam: c && c.state, hz: c && c.sampleRate, ses: canli.length, tampon: Object.keys(T).length, tema: mz.tema, soz: soz.ad, gizli: gizli }; } };
  MV.ekle({
    ad: 'ses', sira: 90,
    kur: function () {
      if (MV.kayit) yerAd = MV.kayit.v.yer; if (KAPALI || !AC) return; function git() { yukle().catch(function (e) { MV.hata(e, 'ses'); }); }
      MV.on('acildi', function () { setTimeout(git, 400); }); MV.on('hazir', function () { setTimeout(git, 4000); }); // perde kalkınca; olay gelmezse yedek
    },
    guncelle: function () { if (!c || c.state !== 'running' || gizli) return; ayarla(); havaYuru(); dinoYuru(); sozYuru(); muzikYuru(); }
  });
})();
