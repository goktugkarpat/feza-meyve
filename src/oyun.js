/* Oyunun akışı: mod makinesi, fırlatma yönetmeni (dalgalar), puan, gökkuşağı, dev meyve, ipucu, kendi oynayan parmak (&oto). Sahibi: oyun ajanı.
   Zaman: S.t oyun saniyesi (ağır çekimde yavaşlar). Yollar önceden hesaplanır (yol nesnesi), böylece çakışma ve kenar denetimi fırlatmadan önce yapılır. */
(function () {
  'use strict';
  var R = function () { return MV.rnd(); }, ar = function (a, b) { return a + (b - a) * R(); }, sec = function (a) { return a[Math.min(a.length - 1, R() * a.length | 0)]; };
  var HEDEF = 110, HAVADA = 5, D = MV.durum, S = null, tur = 0, modOnce = 'oyun', otoTur = MV.q.get('oto') || 'iyi';
  var SIRA = ['karpuz', 'portakal', 'cilek', 'muz', 'elma', 'ananas', 'kivi', 'seftali', 'armut', 'uzum'], DEVLER = ['karpuz', 'portakal', 'cilek', 'ananas', 'elma', 'seftali', 'kivi'], gorulen = {}; // gorulen: bu açılışta en az bir kez gelen güçler (ilk geliş tek başına)

  function yeniTur() { // her tur sıfırdan
    tur++;
    S = { t: 0, sure: 0, kesim: 0, kacan: 0, beceri: tur > 1 && S ? MV.kis(S.beceri, .3, .7) : .45, k: 0, kuyruk: [], ucan: [], sonTurler: [], torba: [], blok: 0, dalga: 0, dalgaList: null, sonraki: .35, bos: 0, sonAtis: 0,
      acik: tur === 1 ? 3 : 6, sira: null, yildiz: 0, yildizBekle: 34, bitiyor: 0, sonDokunus: 0, ipucuT: 0, ipucuSay: 0, dev: null, kutla: null, sonSekil: '', ayna: 1, enUzunBos: 0, ara: .1, ard: 0, ardT: 0, ardBos: 3, ardX: 0, ardY: 0, cizgiSay: 0, sonKesim: -9,
      perde: 'seri', perdeT: 0, sahne: 0, blokBitti: false, istekSon: 0, istekT: -9, gucT: -9, gucM: null, gucAd: '', gucTorba: [], gucSay: 0, istekSay: 0, havaTop: 0, bosTop: 0, havaCok: 0, atilan: 0, perdeSure: {}, gucEk: 0 };
    S.sira = tur === 1 ? SIRA.slice() : ['karpuz'].concat(karistir(SIRA.slice(1)));
    D.puan = 0; D.kesilen = 0; D.yenen = 0; D.gokkusagi = 0; D.tur = tur; D.sure = 0;
  }
  function karistir(a) { for (var i = a.length - 1; i > 0; i--) { var j = R() * (i + 1) | 0, b = a[i]; a[i] = a[j]; a[j] = b; } return a; }
  function modKoy(m) { var o = D.mod; if (o === m) return; D.mod = m; MV.olay('mod', { mod: m, once: o }); }
  function tanim(t) { return MV.meyve && MV.meyve.tanim && MV.meyve.tanim[t]; }
  function temizle() {
    var K = MV.kesme; if (!K) return; if (S) S.gosteri = null; O.c = null; if (K.birak) { K.birak('ipucu'); K.birak('oto'); }
    if (S && S.dev && S.dev.m.grup.parent) S.dev.m.grup.parent.remove(S.dev.m.grup);
    if (K.temizle) K.temizle(); else { (K.canli || []).slice().forEach(function (m) { if (m.grup.parent) m.grup.parent.remove(m.grup); }); if (K.canli) K.canli.length = 0; }
  }

  /* ---------- hangi meyve ---------- */
  function ozelMeyve() { var y = MV.YERLER && MV.kayit && MV.YERLER[MV.kayit.v.yer]; return y ? y.ozel.filter(tanim) : []; }
  MV.on('yer', function () { if (S) { S.torba.length = 0; S.sonTurler.length = 0; } });
  function turSec(istek) {
    if (istek && tanim(istek)) { S.sonTurler.push(istek); if (S.sonTurler.length > 3) S.sonTurler.shift(); return istek; }
    var A = S.sira.filter(tanim).slice(0, S.acik), O2 = ozelMeyve(), n; if (!A.length) return null;
    for (var i = 0; i < 3; i++) {
      if (!S.torba.length) { S.torba = karistir(A.slice()); for (n = O2.length ? Math.ceil(S.torba.length * .7) : 0; n > 0; n--) S.torba.splice(Math.min(S.torba.length, n * 1.7 | 0), 0, O2[(n + S.dalga) % O2.length]); } // yerin kendi meyveleri: her 5 meyvenin 2'si, araya serpilmiş
      var t = S.torba.pop(); if (S.sonTurler.indexOf(t) < 0 || A.length < 3) break;
    }
    S.sonTurler.push(t); if (S.sonTurler.length > Math.min(3, A.length - 1)) S.sonTurler.shift(); return t;
  }

  /* oyun bölgesi: üstte iPad'in kararan şeridi, altta dinozorların başı; tepe noktaları, çizgiler ve dev meyve bunun içinde */
  var B = { alt: 0, ust: 0, kes: 0 };
  function bolge() { var p = Math.min(1, MV.alan.w / 13.2); B.alt = MV.alan.y0 + .9 + 3.4 * p * MV.BOY.dino; B.kes = B.alt + .9; B.ust = MV.guvenli.ust; return B; }
  function icte(y) { return MV.kis(y, B.alt, B.ust - .25); }
  function boyUst(t) { return t === 'ananas' ? 1.62 : t === 'yildiz' ? 1.3 : 1.12; } // sap, taç ve ışıltı payı
  /* baş hizasının altında yalnız görüntüyü dinozorların arkasına it; perspektif ölçekle dengelenir, ekrandaki yeri ve boyu değişmez */
  function arkaya(g, x, y, r, olc, Z) {
    var z = Z * (1 - MV.yum(B.alt + r * .75, B.alt + r * 1.05, y)), D = MV.ctx.kamera.position.z, f = (D + z) / D;
    g.position.set(x * f, y * f, -z); g.scale.setScalar(olc * f);
  }
  /* meyve yavruların başının arkasından doğmasın, başlarının üstüne inmesin: baş hizasını hep aralarındaki boşluktan geçer. Tepe noktası (dalganın biçimi) değişmez, yalnız yayın genişliği. */
  function basAra(x) { var L = MV.dino && MV.dino.liste || [], en = 9; for (var i = 0; i < L.length; i++) en = Math.min(en, Math.abs(x - L[i].x0 / (L[i].d || 1))); return en; }
  function acikligi(y, d) { var s = MV.alan.w / 2 - y.r - .05, p = Math.max(0, Math.abs(y.xt - d) - s, Math.abs(y.xt + d) - s), h = y.r + .75; return Math.min(h, basAra(y.xt - d), basAra(y.xt + d)) - h - p * 3; } // 0: tertemiz
  function yayAc(y, d) { var yb = MV.kar(MV.alan.y0, B.alt, .68), k = Math.sqrt(MV.kis((y.yt - yb) / (y.yt - y.ys), .2, 1)); y.x0 = y.xt - d / k; y.vx = (y.xt - y.x0) / (y.T / 2); y.d = d; return y; }
  function yayD(y) { var yb = MV.kar(MV.alan.y0, B.alt, .68); return (y.xt - y.x0) * Math.sqrt(MV.kis((y.yt - yb) / (y.yt - y.ys), .2, 1)); }
  function boslukAc(Y, kacinci) { // bütün dalgaya ortak kayma (birbirlerine göre yerleri korunur); en temiz olanı, sonra ikinci en temizi…
    bolge(); var A = [], n = Y.length, i, s, d0 = Y.map(yayD);
    for (s = -2.6; s <= 2.61; s += .2) { var t = 0, en = 0; for (i = 0; i < n; i++) { var c = acikligi(Y[i], d0[i] + s); t += c; en = Math.min(en, c); } A.push({ s: s, p: t / n + en * 1.5 - Math.abs(s) * .07 }); }
    A.sort(function (a, b) { return b.p - a.p; }); s = A[Math.min(kacinci || 0, A.length - 1)].s; for (i = 0; i < n; i++) yayAc(Y[i], d0[i] + s); return Y;
  }
  function tekTekAc(Y) { // ortak kayma yetmeyen meyve: kendi yayını, gerekirse tepe noktasını biraz değiştir
    for (var i = 0; i < Y.length; i++) { var y = Y[i], x = y.xt, d = y.d, en = acikligi(y, d), iyi = en; if (en > -.3) continue; var ed = d, ex = x;
      for (var k = 0; k < 5; k++) for (var q = -2.8; q <= 2.81; q += .4) { y.xt = x + [0, .5, -.5, 1, -1][k]; var p = acikligi(y, q) - k * .03; if (p < iyi + .12) continue; yayAc(y, q); var ok = sigar([y], .12); for (var j = 0; ok && j < Y.length; j++) if (j !== i && aralik(Y[j], y) < .15) ok = false; if (ok) { iyi = p; ed = q; ex = y.xt; } }
      y.xt = ex; yayAc(y, ed);
    } return Y;
  }
  function icAralik(Y) { var en = 9; for (var i = 0; i < Y.length; i++) for (var j = 0; j < i; j++) en = Math.min(en, aralik(Y[j], Y[i])); return en; }

  /* ---------- yol: x(t), y(t); tepe noktası (xt, yt) T/2 anında ---------- */
  function yolYap(it, t0) { // it: {x:-1..1 tepe, y:0..1 tepe yüksekliği, dx: çıkış kayması, T, tur, olc}
    var a = MV.alan, tn = tanim(it.tur), dar = (a.w < 13 ? .84 : 1) * MV.BOY.meyve, olc = (it.olc || 1) * dar, r = (tn.r || 1) * olc, yan = a.w / 2 - r * (it.tur === 'ananas' ? 1.25 : 1.05) - .2; if (yan > 7) yan = 7 + (yan - 7) * .55;                 // geniş ekranda da parmak yetişsin
    bolge(); var ust = B.ust - r * boyUst(it.tur) - .12 - MV.yum(.45, .75, Math.abs(it.x)) * 1.15, alt = Math.max(a.y0 + a.h * .5, B.alt + r), ys = a.y0 - r * 1.15 - .1;  // köşelerde puan ve durdur düğmesinin altında kal
    if (a.h > 15) ust = Math.min(ust, a.y0 + a.h * .78);                                          // dikey ekranda çok yukarı kaçmasın, parmak yetişsin
    var xt = MV.kis(it.x, -1, 1), x0 = xt - (it.dx || 0); x0 = MV.kis(x0, Math.max(-1, 2 * xt - 1), Math.min(1, 2 * xt + 1));
    xt *= yan; x0 *= yan;
    var yt = Math.min(ust, MV.kar(alt, Math.max(alt, ust), MV.kis(it.y, 0, 1))), tu = it.T / 2, H = yt - ys;
    return { tur: it.tur, olc: olc, r: r, t0: t0, x0: x0, ys: ys, vx: (xt - x0) / tu, vy: 2 * H / tu, g: 2 * H / (tu * tu), T: it.T, xt: xt, yt: yt, don: it.don, guc: it.guc };
  }
  function birakildi(m) { // sürücüsü (balon, mıknatıs) bırakan meyve: bulunduğu yerden, o anki hızıyla serbest uçar
    m.suruldu = false; var g = 7, alt = MV.alan.y0 - m.r * 1.4, vy = MV.kis(m.vy, -6, 4), T = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(.1, m.y - alt))) / g;
    m.g = g; return m.yol = { tur: m.tur, olc: m.olc, r: m.r, t0: S.t, x0: m.x, ys: m.y, vx: MV.kis(m.vx, -2.5, 2.5), vy: vy, g: g, T: T, xt: m.x, yt: m.y, dalga: m.yol.dalga };
  }
  function yer(y, t) { var u = t - y.t0; P.x = y.x0 + y.vx * u; P.y = y.ys + y.vy * u - y.g * u * u / 2; return P; } var P = { x: 0, y: 0 };
  function aralik(a, b) { // iki yolun ekranda birbirine en çok yaklaştığı boşluk
    var s = Math.max(a.t0, b.t0), e = Math.min(a.t0 + a.T, b.t0 + b.T), alt = MV.alan.y0 - .2, en = 9;
    for (var t = s; t < e; t += .06) { yer(a, t); var ax = P.x, ay = P.y; yer(b, t); if (ay < alt && P.y < alt) continue; en = Math.min(en, Math.hypot(ax - P.x, ay - P.y) - a.r - b.r); }
    return en;
  }
  function duraninYani(y, m) { // asılı duran (balonlu) meyvenin sütununa girmesin
    var en = 9; for (var t = y.t0; t < y.t0 + y.T; t += .1) { yer(y, t); if (P.y < MV.alan.y0 - .2) continue; var dy = P.y - m.y, ust = m.r + (m.guc === 'balon' ? 1.6 : .2); dy = dy > ust ? dy - ust : dy < -m.r ? dy + m.r : 0; en = Math.min(en, Math.hypot(P.x - m.x, dy) - y.r - m.r); } return en;
  }
  function sigar(yollar, esik) { // yeni yollar havadakilerle ve sıradakilerle çakışmasın (kendi içi: ayikla)
    for (var i = 0; i < yollar.length; i++) {
      for (var j = 0; j < S.ucan.length; j++) if (S.ucan[j].surucu || S.ucan[j].serbest ? duraninYani(yollar[i], S.ucan[j]) < esik : aralik(yollar[i], S.ucan[j].yol) < esik) return false;
      for (j = 0; j < S.kuyruk.length; j++) if (aralik(yollar[i], S.kuyruk[j]) < esik) return false;
    }
    return true;
  }
  function ayikla(Y, dis) { // dalganın içinde sıkışan: önce biraz küçült, olmazsa çıkar
    var L = []; for (var i = 0; i < Y.length; i++) { var y = Y[i], en = 9; for (var j = 0; j < L.length; j++) en = Math.min(en, aralik(L[j], y));
      if (en < .15 && en > -.3) { var k = (y.r - (.17 - en)) / y.r; if (k > .8) { y.r *= k; y.olc *= k; en = .16; } }
      if (en >= .15 && (!dis || sigar([y], .12))) L.push(y); } return L;
  }

  /* ---------- dalgalar: elle ayarlanmış biçimler. Her biri [{t,x,y,dx,...}] verir ---------- */
  function T0() { return MV.kar(3.75, 2.95, S.beceri); }
  function yay() { return MV.kar(.62, 1, S.beceri); } // zorlanan çocukta her şey ortaya toplanır
  function kacTane(en, cok) { var s = MV.alan.w < 13 ? 3 : MV.alan.w > 19 ? 5 : 5; return Math.round(MV.kis(MV.kar(en, cok, MV.yum(.25, .8, S.beceri)), en, s)); }
  var DALGA = {
    tek: function () { S.ayna *= -1; var x = S.ayna * ar(.06, .42) * yay(); return [{ t: 0, x: x, y: ar(.55, .95), dx: S.ayna * ar(-.1, .32) }]; },
    ilk: function () { return [{ t: 0, x: 0, y: .62, dx: -.12, tur: ozelMeyve()[0] || 'karpuz', olc: 1.15, Tk: 1.15 }]; },
    buyuk: function () { return [{ t: 0, x: ar(-.15, .15), y: .6, dx: ar(-.2, .2), tur: sec(['karpuz', 'ananas', 'portakal'].concat(ozelMeyve())), olc: 1.45, Tk: 1.18 }]; },
    ikili: function () { var x = ar(.24, .46) * Math.max(.8, yay()), y = ar(.5, .95), e = R() < .5 ? turSec() : 0, d = ar(-.08, .2); return [{ t: 0, x: -x, y: y, dx: -d, tur: e }, { t: 0, x: x, y: y, dx: d, tur: e }]; },
    capraz: function () { S.ayna *= -1; var a = S.ayna; return [{ t: 0, x: -.12 * a, y: .95, dx: .55 * a }, { t: .55, x: .12 * a, y: .4, dx: -.55 * a }]; },
    ucgen: function () { var x = ar(.4, .54), ters = R() < .5; return [{ t: 0, x: -x, y: ters ? .95 : .2, dx: -.12 }, { t: 0, x: 0, y: ters ? .12 : 1, dx: 0 }, { t: 0, x: x, y: ters ? .95 : .2, dx: .12 }]; },
    uclu: function () { return [-.34, 0, .34].map(function (x, i) { return { t: 0, x: x, y: i === 1 ? .62 : .5, dx: 0, esT: 1 }; }); }, // yan yana, tek hareketle kesilir: ilk seri buradan
    yelpaze: function () { var n = kacTane(3, 4), L = []; S.ayna *= -1; for (var i = 0; i < n; i++) { var u = n < 2 ? 0 : i / (n - 1) * 2 - 1; L.push({ t: i * .24, x: S.ayna * u * .5, y: n === 4 ? [.55, 1, .45, .95][i] : 1 - .55 * Math.abs(u), dx: S.ayna * u * .36 }); } return L; },
    cizgi: function () { // "bir çizgide hepsi": hepsi aynı anda tepede, düzgün bir yay üstünde
      var n = kacTane(3, 5), s, L = [], ayni = R() < .3 ? sec(['cilek', 'portakal', 'kivi', 'elma'].concat(ozelMeyve())) : 0, gen = n === 3 ? .4 : n === 4 ? .62 : .8; if (ayni && turler().indexOf(ayni) < 0) ayni = 0;
      do s = sec(['duz', 'tepe', 'gulus', 'egik', 'egik2']); while (s === S.sonSekil); S.sonSekil = s;
      for (var i = 0; i < n; i++) { var u = i / (n - 1) * 2 - 1; L.push({ t: 0, x: u * gen, y: s === 'duz' ? .68 : s === 'tepe' ? 1 - .62 * u * u : s === 'gulus' ? .25 + .62 * u * u : s === 'egik' ? .55 + .42 * u : .55 - .42 * u, dx: u * gen * .06, tur: ayni, olc: 1, esT: 1 }); }
      return L;
    },
    kopru: function () { var n = kacTane(3, 5), L = []; S.ayna *= -1; for (var i = 0; i < n; i++) { var u = i / (n - 1) * 2 - 1; L.push({ t: i * .26, x: S.ayna * u * (n > 3 ? .78 : .48), y: .85 - .3 * Math.abs(u), dx: 0, olc: 1, esT: 1 }); } return L; },
    merdiven: function () { var n = kacTane(3, 4), L = []; S.ayna *= -1; for (var i = 0; i < n; i++) L.push({ t: i * .42, x: S.ayna * (i / (n - 1) * 1.24 - .62), y: .12 + .88 * i / (n - 1), dx: S.ayna * .05, esT: 1 }); return L; },
    nabiz: function () { var n = kacTane(3, 5), L = [], x = ar(.24, .38); for (var i = 0; i < n; i++) L.push({ t: i * .5, x: (i % 2 ? x : -x) * (1 + .25 * (i % 3 - 1)), y: [.9, .6, 1, .5, .8][i], dx: (i % 2 ? 1 : -1) * .1 }); return L; },
    patlama: function () { var n = kacTane(4, 5), L = []; for (var i = 0; i < n; i++) { var u = i / (n - 1) * 2 - 1; L.push({ t: 0, x: u * .84, y: i % 2 ? .1 : .98, dx: u * .06, olc: 1, esT: 1 }); } return L; },
    yildiz: function () { return [{ t: 0, x: ar(-.2, .2), y: .72, dx: ar(-.25, .25), tur: 'yildiz', Tk: 1.28 }]; }
  };
  /* tempo: sakin → artan → coşkulu → nefes … (sonu gelince ikinci yarı tekrar) ; ara: dalga bitince bekleme, ust: üst üste binme oranı */
  /* Turun iskeleti "perde"lerdir: seri (alttaki bloklardan biri) → istek ya da güç → seri … Böylece aynı anda yalnız biri öne çıkar. Son ~10 sn hep seri: gökkuşağı coşkuyla dolar. */
  var PROGRAM = [
    { ad: 'sakin', dal: ['ilk', 'tek', 'ikili'] }, { ad: 'artan', dal: ['uclu', 'capraz', 'ucgen'] }, { ad: 'cosku', dal: ['cizgi', 'kopru'] }, { ad: 'cosku', dal: ['yelpaze', 'patlama'] },
    { ad: 'nefes', dal: ['yildiz'] }, { ad: 'cosku', dal: ['cizgi', 'merdiven|nabiz'] }, { ad: 'artan', dal: ['capraz', 'buyuk', 'uclu'] }, { ad: 'cosku', dal: ['patlama', 'cizgi'] },
    { ad: 'artan', dal: ['nabiz|merdiven', 'yildiz'] }, { ad: 'cosku', dal: ['kopru', 'patlama', 'cizgi'] }, { ad: 'cosku', dal: ['yelpaze', 'cizgi', 'patlama', 'kopru'] } ];
  var SAHNE = ['istek', 'guc'];                                                                      // ~20 sn'de bir istek, ~20 sn'de bir güç; arada hep seri
  var TEMPO = { sakin: { ara: .1, ust: .68, Tk: 1.08 }, artan: { ara: .05, ust: .6, Tk: 1 }, cosku: { ara: .03, ust: .52, Tk: .95 }, nefes: { ara: .25, ust: .85, Tk: 1.05 } };
  var KOLAY = { cizgi: 'ucgen', yelpaze: 'ikili', kopru: 'ikili', patlama: 'ucgen', nabiz: 'tek', merdiven: 'ikili', capraz: 'tek', ucgen: 'ikili' };

  function sonrakiDalga() {
    if (S.blok >= PROGRAM.length) S.blok = 2; var b = PROGRAM[S.blok];
    var ad = b.dal[S.dalga]; if (ad.indexOf('|') > 0) ad = sec(ad.split('|'));
    if (S.beceri < .2) ad = KOLAY[KOLAY[ad]] || KOLAY[ad] || ad; else if (S.beceri < .34) ad = KOLAY[ad] || ad;
    if (tur > 1 && S.beceri > .5 && b.ad === 'sakin' && ad === 'tek') ad = sec(['tek', 'ikili', 'capraz']);          // tekrar oynayan daha çabuk ısınır
    if (S.yildizBekle < 0 && b.ad !== 'cosku') { ad = 'yildiz'; }
    if (ad === 'yildiz' && !tanim('yildiz')) ad = 'buyuk';
    return { ad: ad, blok: b };
  }
  function ilerlet() { if (++S.dalga >= PROGRAM[S.blok].dal.length) { S.dalga = 0; S.blok++; S.blokBitti = true; if (S.acik < SIRA.length) S.acik += 2; S.torba.length = 0; } }
  function havada() { var n = S.kuyruk.length; for (var i = 0; i < S.ucan.length; i++) { var m = S.ucan[i]; if (!m.bitti && (m.vy >= 0 || m.y > MV.alan.y0 - m.r * .5)) n++; } return n; } // düşerken de görünüyorsa sayılır: ekranda en çok 5 bütün meyve
  function inmis(m) { return m.vy < 0 && m.y < MV.alan.y0 + .6; }

  function dalgaAt(zorla, blok) { // zorla: dalga adı ya da hazır dizi (istek ve güç perdeleri)
    var hazir = typeof zorla === 'object', d = zorla ? { ad: hazir ? zorla.ad : zorla, blok: blok || PROGRAM[2] } : sonrakiDalga(), te = TEMPO[d.blok.ad], ham = hazir ? zorla.L : DALGA[d.ad](), n = ham.length, bos = HAVADA - havada();
    if (n > bos && S.ucan.length + S.kuyruk.length) return false;                       // yer açılsın
    var T = T0() * te.Tk * (MV.zaman.olcek < .75 && MV.kesme.yavasMi && MV.kesme.yavasMi() ? .8 : 1), i, k, Y, ok = false, once = d.ad === 'patlama' ? (havada() ? .45 : .2) : 0;      // patlama: kısa bir sessizlik, sonra hepsi birden
    var ist = istenen(); if (ist && !hazir && !havadaTur(ist)) ham[n >> 1].tur = ist;               // istek sürerken her dalgada istenen meyve olsun
    for (i = 0; i < n; i++) { var it = ham[i]; it.tur = turSec(it.tur); if (!it.tur) return true; it.T = T * (it.Tk || 1) * (it.esT ? 1 : ar(.97, 1.04)); }
    for (k = 0; k < 12 && !ok; k++) { // gerekirse dalgayı biraz geciktir ya da aynala
      Y = ham.map(function (it) { return yolYap(k % 2 ? Object.assign({}, it, { x: -it.x, dx: -it.dx }) : it, S.t + once + it.t + (k >> 1) * .1); });
      boslukAc(Y, k >> 1); ok = sigar(Y, k < 8 ? .32 : .15) && (k > 7 || icAralik(Y) >= .13);
    }
    Y = tekTekAc(ayikla(Y, !ok)); if (!Y.length || (hazir && ham[0].guc && !Y[0].guc) || (hazir && Y[0].tur !== ham[0].tur)) return false;
    Y.forEach(function (y) { y.dalga = d.ad; S.kuyruk.push(y); }); S.kuyruk.sort(function (a, b) { return a.t0 - b.t0; });
    var son = S.kuyruk[S.kuyruk.length - 1]; S.sonraki = son.t0 + son.T * te.ust; S.ara = te.ara; S.sonDalga = d.ad; S.blokAd = d.blok.ad;
    if (d.ad === 'yildiz') S.yildizBekle = 45; if (!zorla) ilerlet(); return true;
  }

  /* ---------- perdeler: seri | istek | guc ---------- */
  function turler() { return S ? S.sira.filter(tanim).slice(0, S.acik).concat(ozelMeyve()) : []; }
  function istenen() { var q = MV.istek && MV.istek.simdi; return q && !q.yolda && tanim(q.tur) ? q.tur : null; }
  function istekVar() { return !!(MV.istek && MV.istek.simdi); }
  function mesgul() { return !!(MV.ozel && MV.ozel.mesgul && MV.ozel.mesgul()); }
  function havadaTur(t) { var n = 0, i; for (i = 0; i < S.ucan.length; i++) if (S.ucan[i].tur === t && !inmis(S.ucan[i])) n++; for (i = 0; i < S.kuyruk.length; i++) if (S.kuyruk[i].tur === t) n++; return n; }
  function perdeKoy(ad) { S.perdeSure[S.perde] = (S.perdeSure[S.perde] || 0) + S.sure - (S.perdeS || 0); S.perdeS = S.sure; S.perde = ad; S.perdeT = S.t; S.istekSon = 0; S.blokBitti = false; S.gucAsama = 0; S.sonraki = Math.min(S.sonraki, S.t + (ad === 'seri' ? .1 : 1)); }
  function sonrakiPerde() { // seri bloğu bitti: sırada ne var?
    S.blokBitti = false; if (S.sure > HEDEF - 11 || S.k > .9) return; var zor = MV.q.get('guc'), ad = zor ? 'guc' : SAHNE[S.sahne++ % SAHNE.length];
    if (ad === 'istek' && !MV.istek) ad = 'guc'; if (ad === 'guc' && !MV.ozel) return; perdeKoy(ad);
  }
  function istekPerdesi() {
    var ist = istenen(), g = S.t - S.perdeT, yan;
    if (S.istekSon) { if (S.t > S.istekSon) return perdeKoy('seri'); } else if (!istekVar() && g > (S.istekVardi ? .6 : 3.6)) { S.istekVardi = false; return perdeKoy('seri'); } else if (g > 15) return perdeKoy('seri');
    if (istekVar()) S.istekVardi = true; else if (!S.istekVardi && !S.istekSon && g > .25 && MV.istek.iste) { try { MV.istek.iste(); } catch (e) { MV.hata(e, 'iste'); } } // pencere açıldı: istek hemen gelsin
    if (ist && !havadaTur(ist) && havada() < 4 && S.t > S.istekT + .5) { // istenen meyve hemen gelsin, ortaya yakın; yanında en çok bir başkası
      S.ayna *= -1; yan = S.ayna * ar(.02, .24); var L = [{ t: 0, x: yan, y: ar(.55, .85), dx: S.ayna * ar(-.05, .15), tur: ist, Tk: 1.08 }]; if (havada() < 2 && R() < .75) L.push({ t: .3, x: yan - S.ayna * ar(.42, .55), y: ar(.3, .8), dx: 0 });
      if (dalgaAt({ ad: 'istek', L: L }, PROGRAM[0])) { S.istekT = S.t; return; }
    }
    if (S.t >= S.sonraki && havada() < 2) dalgaAt(R() < .55 ? 'ikili' : 'tek', PROGRAM[0]);
  }
  function gucSec() { var z = MV.q.get('guc'); if (z) return z; if (!S.gucTorba.length) { S.gucTorba = karistir(['buz', 'balon', 'miknatis']); if (S.gucTorba[2] === S.gucAd) S.gucTorba.reverse(); if (!gorulen.balon) S.gucTorba = ['buz', 'miknatis', 'balon']; } return S.gucTorba.pop(); }
  function gucPerdesi() { // bekle: gök boşalsın → güçlü meyve → etkisi sürsün → seri
    var g = S.t - S.perdeT, h = havada(), m = S.gucM, ad = S.gucAd;
    if (!S.gucAsama) {
      if (mesgul() || (istekVar() && g < 6)) return; if (!S.gucSira) S.gucSira = gucSec(); ad = S.gucSira; var ilk = !gorulen[ad]; if (h > (ilk ? 0 : 1) && g < (ilk ? 7 : 3.5)) return;                              // her gücün ilk gelişi boş gökte, tek başına
      var uy = (MV.ozel.turler && MV.ozel.turler[ad] || ['karpuz', 'portakal', 'elma', 'seftali', 'kivi']).filter(function (t) { return turler().indexOf(t) >= 0; }), x = ar(-.16, .16); if (!uy.length) uy = ['portakal'];
      if (ad === 'balon') { var en = -9; [-.55, -.45, -.35, -.25, .25, .35, .45, .55].forEach(function (q) { var y = yolYap({ tur: uy[0], x: q, y: .7, dx: 0, T: 3 }, 0), p = Math.min(2.5, basAra(y.xt)) + ar(0, .15); if (p > en) { en = p; x = q; } }); } // balon dümdüz yükselir
      var L = [{ t: 0, x: x, y: ar(.62, .8), dx: ar(-.1, .1), tur: sec(uy), Tk: 1.2, guc: ad, olc: 1.12 }];
      if (ad === 'miknatis' && !ilk) [-.62, .62].forEach(function (q, i) { L.push({ t: .25 + i * .18, x: q, y: ar(.35, .8), dx: q * .1, Tk: 1.15 }); }); else if (ad === 'buz' && !ilk) [-.5, .5].forEach(function (q, i) { L.push({ t: .5 + i * .25, x: q, y: ar(.4, .9), dx: 0, Tk: 1.12 }); });
      if (dalgaAt({ ad: 'guc', L: L }, PROGRAM[0])) { S.gucM = null; S.gucAd = ad; S.gucSira = null; S.gucAsama = 1; S.gucT = S.t; S.gucGercek = S.sure; S.gucSay++; gorulen[ad] = ilk ? 1 : 2; }
      return;
    }
    var gec = S.sure - S.gucGercek, havadaMi = S.kuyruk.some(function (y) { return y.guc; }) || (m && !m.bitti && S.ucan.indexOf(m) >= 0);
    var top = MV.ozel.topluyor && MV.ozel.topluyor(), suren = ad === 'buz' ? mesgul() : top;            // uçup giden balonu beklemeyiz, gök boş kalmasın
    if ((!havadaMi && !suren && gec > .5) || gec > 15) { S.gucM = null; S.gucAsama = 0; return perdeKoy('seri'); }
    if (top) return;
    if (havadaMi) { if (ad === 'balon' && gec > (gorulen.balon === 1 ? 3.6 : 2) && h < 2 && S.t >= S.sonraki - 2) dalgaAt({ ad: 'yan', L: [{ t: 0, x: (m && m.x > 0 ? -1 : 1) * ar(.45, .7), y: ar(.3, .9), dx: 0 }] }, PROGRAM[0]); return; }
    if (ad === 'buz' && h < 2 && MV.kesme.yavasMi()) dalgaAt(sec(['uclu', 'cizgi', 'kopru']), PROGRAM[2]); // yavaş zamanda tek uzun çizgilik seriler
  }
  MV.on('istekOldu', function () { if (S) { S.istekSon = S.t + .9; S.istekVardi = false; S.istekSay++; } });   // sevinç dansı görünsün
  MV.on('istekBitti', function () { if (S) { S.istekSon = S.t + .1; S.istekVardi = false; } });
  MV.on('istek', function () { if (S && D.mod === 'oyun') { S.istekT = -9; if (S.perde === 'seri') perdeKoy('istek'); S.perdeT = S.t; if (S.perde === 'istek') S.kuyruk = S.kuyruk.filter(function (y) { return y.t0 < S.t + .3; }); } });
  MV.on('guc', function (e) { // mıknatıs: toplanacak en az üç meyve garanti
    if (!S || D.mod !== 'oyun' || e.guc !== 'miknatis') return; S.kuyruk.length = 0; var var1 = S.ucan.filter(function (m) { return m !== S.gucM && !m.bitti; }).length, n = Math.min(e.eksik !== undefined ? e.eksik : 3 - var1, HAVADA - var1);
    var dolu = S.ucan.filter(function (m) { return m !== S.gucM && !m.bitti; }).map(function (m) { return m.x; });                      // en boş sütunlardan çıksınlar; yükselirken mıknatıs sıraya dizer
    for (var i = 0; i < n; i++) { var en = -99, ey = null, t = turSec(), yk = ar(.45, .7); [0, -.13, .13, -.27, .27, -.4, .4, -.55, .55, -.7, .7].forEach(function (x) { var y = yolYap({ tur: t, x: x, y: yk, dx: 0, T: 2.5 }, S.t + i * .08), u = 4; y.d = 0; u += Math.min(0, acikligi(y, 0)) * 8; var ya = 4; dolu.forEach(function (q) { ya = Math.min(ya, Math.abs(q - y.x0)); }); u += ya - 4; if (u > en + .01) { en = u; ey = y; } }); dolu.push(ey.x0); S.kuyruk.push(ey); }
  });

  var E1 = new THREE.Euler(), Q1 = new THREE.Quaternion(), Z1 = new THREE.Vector3(0, 0, 1);
  function firlat(y) {
    var m = MV.meyve.uret(y.tur, y.olc), h = Math.sign(y.vx) || (R() < .5 ? -1 : 1), t = m.tanim || tanim(y.tur); if (!m) return;
    m.x = y.x0; m.y = y.ys; m.z = 0; m.vx = y.vx; m.vy = y.vy; m.vz = 0; m.g = y.g; m.r = y.r; m.olc = m.grup.scale.x; m.yol = y; m.ozel = y.tur === 'yildiz';
    m.donme = m.donme || new THREE.Vector3(); var hz = m.ozel ? .5 : ar(.45, 1.05); m.donme.set(ar(-.15, .15), m.ozel ? .1 : ar(-.35, .35), -h * hz);
    m.grup.position.set(m.x, m.y, 0); if (t.durus) E1.copy(t.durus); else E1.set(ar(.05, .35), ar(-.4, .4), 0);
    m.grup.quaternion.setFromEuler(E1); Q1.setFromAxisAngle(Z1, h * hz * y.T * .45 + ar(-.3, .3)); m.grup.quaternion.premultiply(Q1); // tepede aşağı yukarı dik dursun
    MV.kesme.ekle(m); S.ucan.push(m); if (y.guc && MV.ozel) { try { MV.ozel.giydir(m, y.guc); S.gucM = m; } catch (e) { MV.hata(e, 'giydir'); } } S.sonAtis = S.t; S.atilan++; MV.olay('firlat', { meyve: m, tur: y.tur, x: y.x0, dalga: y.dalga });
  }

  /* ---------- puan, gökkuşağı ---------- */
  function puanEkle(n, x, y) { D.puan += n; MV.olay('puan', { puan: D.puan, artis: n, x: x, y: y }); }
  function gokkusagi(ek) { // kesiş hızına göre pay: hızlı çocukta az az, yavaşta çok çok; tur hep ~2 dakika
    if (S.bitiyor || S.k >= 1) return;
    var hiz = (S.kesim + 4) / (S.sure + 7), kalan = Math.max(0, hiz * (HEDEF - S.sure)), once = Math.floor(S.k * 7 + 1e-6);
    var pay = (1 - S.k) / Math.max(1, kalan) * Math.exp(-7 * Math.max(0, S.k - S.sure / HEDEF)); S.k = Math.min(1, S.k + MV.kis(MV.kis(pay, .003, .085) + (ek || 0), 0, .14)); if (S.k > .985) S.k = S.perde === 'guc' || istekVar() ? .985 : 1;                    // isteğin ya da gücün ortasında dev meyve gelmesin
    D.gokkusagi = S.k; var simdi = Math.min(7, Math.floor(S.k * 7 + 1e-6)); MV.olay('gokkusagi', { k: S.k, renk: simdi > once ? simdi - 1 : -1 });
    if (S.k >= 1) { S.bitiyor = S.t; S.kuyruk.length = 0; }
  }
  MV.on('kes', function (e) {
    if (!S || (D.mod !== 'oyun' && D.mod !== 'dev' && D.mod !== 'kutlama')) return; var m = e.meyve;
    if (e.dev) return devVuruldu(e);
    var i = S.ucan.indexOf(m); if (i >= 0) S.ucan.splice(i, 1); D.kesilen++;
    if (D.mod === 'oyun') { S.kesim++; if (!S.gosteri) S.beceri += (1 - S.beceri) * .07; }
    puanEkle(e.tur === 'yildiz' ? 5 : 1, e.x, e.y); if (D.mod === 'oyun') gokkusagi(e.tur === 'yildiz' ? .055 : 0);
    if (D.mod === 'oyun' && !S.bitiyor && !S.kuyruk.length && havada() <= (S.blokAd === 'cosku' ? 2 : S.blokAd === 'artan' ? 1 : 0)) S.sonraki = Math.min(S.sonraki, S.t + S.ara); // (neredeyse) hepsi kesildi: yenisi hemen gelsin
    if (e.avuc) return; // dayanan avucun kesişi seri sayılmaz
    if (e.sira === 1) S.cizgiSay++; if (S.t - S.sonKesim > MV.kar(1.7, .85, S.beceri)) { S.ard = 0; S.cizgiSay = 1; } S.sonKesim = S.t; S.ard++; if (S.ard >= 3 && S.cizgiSay > 1 && S.t > S.ardBos) { S.ardT = S.t + .22; S.ardX = e.x; S.ardY = e.y; } // tek tek ama art arda kesen çocuk da seri kutlaması alsın
  });
  MV.on('seri', function (e) { if (S) { S.ard = 0; S.ardT = 0; S.ardBos = S.t + 5; } if (S && (D.mod === 'oyun' || D.mod === 'kutlama')) { puanEkle(e.n, e.x, e.y); if (D.mod === 'oyun') S.beceri = Math.min(1, S.beceri + .05); } });
  MV.on('kap', function () { D.yenen++; });
  MV.on('dustu', function (e) {
    var m = e.meyve; if (!S) return; var i = S.ucan.indexOf(m); if (i >= 0) S.ucan.splice(i, 1); if (m.sus) return;
    if (D.mod === 'oyun') { S.kacan++; S.beceri *= S.beceri > .5 ? .9 : .93; if (m.tur === 'yildiz') S.yildizBekle = Math.min(S.yildizBekle, 12); }
    MV.olay('kacti', { tur: m.tur, x: m.x });
  });
  MV.on('parmak', function (e) { if (S && e.id !== 'ipucu' && e.faz !== 'birak') { S.sonDokunus = S.t; S.dokundu = true; if (S.ipucuSay) { S.ipucuSay = 0; if (MV.iz && MV.iz.ipucuBitir) MV.iz.ipucuBitir(); } } });

  MV.on('parmak', function () { if (S) for (var i = 0; i < S.ucan.length; i++) { var m = S.ucan[i]; if (m.grup.position.z < 0) { m.grup.position.set(m.x, m.y, 0); m.grup.scale.setScalar(m.olc); } } }); // kesik gerçek boyda olsun

  /* ---------- dev meyve: yeri ve salınımı burada (geliş, vuruşta savrulma); esnemesi, çatlakları ve bölünmesi kesme.js'te ---------- */
  function devBaslat(hangi) {
    var uy = function (t) { var q = tanim(t); return q && q.govde && !q.ozelKes; }, oz = ozelMeyve().filter(function (t) { return uy(t) && tanim(t).iri; }), ad = DEVLER.filter(uy); if (!ad.length && !hangi) return kutlamaBaslat();
    var kacinci = MV.kayit && !MV.sessiz ? MV.kayit.v.tur : tur - 1; ad = hangi || (oz.length ? oz[kacinci % oz.length] : ad[kacinci % ad.length]);  // her yerin dev meyvesi kendi meyvelerinden
    var a = MV.alan, b = bolge(), rh = Math.min(2.75, a.w * .27, (b.ust - b.alt) * .35) * MV.BOY.dev * (ad === 'ananas' ? .84 : 1), pay = rh * (ad === 'ananas' ? 2.05 : 1.45), tn = tanim(ad), m = MV.meyve.uret(ad, rh / (tn.r || 1));
    m.dev = true; m.can = Math.round(MV.kis(MV.kar(6, 10, S.beceri), 6, 10)); m.r = rh; m.x = 0; m.y = a.y0 - rh * 1.4; m.z = 0; m.vx = 0; m.vy = 0; m.vz = 0; m.hy = a.h > 15 ? b.alt + rh + a.h * .12 : (b.alt + .3 + rh + Math.max(b.alt + .3 + rh, b.ust - .3 - pay)) / 2; // sapı ve tacı da üst şeride girmesin
    m.donme = m.donme || new THREE.Vector3(); m.donme.set(0, 0, 0); m.grup.position.set(m.x, m.y, 0); if (tn.durus) m.grup.rotation.copy(tn.durus); else m.grup.rotation.set(.2, 0, 0);
    S.dev = { m: m, t: 0, geldi: 0, ac: 0, y0: m.y, hx: 0, hy: 0, vx: 0, vy: 0, a: -.3, va: 0, q0: m.grup.quaternion.clone() }; m.olc = m.grup.scale.x; modKoy('dev'); MV.ctx.sahne.add(m.grup); arkaya(m.grup, m.x, m.y, rh, m.olc, 9.6); // yükselirken dinozorların arkasında, oturunca kesilebilir
  }
  function devVuruldu(e) {
    var v = S.dev; if (!v) return; var m = v.m, bitti = e.son; v.vx += (e.yx || 0) * 5; v.vy += (e.yy || 0) * 3.6; v.va += ((e.yx || 0) >= 0 ? -1 : 1) * 1.2; D.kesilen++; puanEkle(bitti ? 10 : 1, e.x, e.y);
    if (bitti) { S.dev = null; S.gosteri = null; MV.olay('devBitti', { x: m.x, y: m.y, tur: m.tur }); kutlamaBaslat(); }
  }
  function devYuru(dt) {
    var v = S.dev, m = v.m, a, u = MV.kis(v.t / 1.5, 0, 1) - 1, ey = m.y, ex = m.x; v.t += dt;
    v.vx += (-60 * v.hx - 6.5 * v.vx) * dt; v.vy += (-60 * v.hy - 6.5 * v.vy) * dt; v.hx += v.vx * dt; v.hy += v.vy * dt; v.va += (-14 * (v.a - Math.sin(v.t * .9) * .15) - 3.2 * v.va) * dt; v.a += v.va * dt;
    m.x = v.hx + Math.sin(v.t * .8) * .18; m.y = MV.kar(v.y0, m.hy, 1 + 2.1 * u * u * u + 1.1 * u * u) + v.hy + Math.sin(v.t * 1.6) * .14; if (dt > 0) { m.vx = (m.x - ex) / dt; m.vy = (m.y - ey) / dt; } // hafifçe taşıp oturan yükseliş
    Q1.setFromAxisAngle(Z1, v.a + (v.geldi ? MV.yum(9.5, 12, v.t - v.geldi) * Math.sin(v.t * 15) * .05 : 0)); E1.set(0, Math.sin(v.t * .6) * .3, 0); m.grup.quaternion.setFromEuler(E1).premultiply(Q1).multiply(v.q0);
    if (!v.geldi) arkaya(m.grup, m.x, m.y, m.r, m.olc, 9.6);
    if (!v.geldi && v.t > 1.1) { v.geldi = v.t; m.grup.scale.setScalar(m.olc); m.grup.position.set(m.x, m.y, 0); MV.kesme.ekle(m); MV.olay('devGeldi', { x: m.x, y: m.y, tur: m.tur }); }
    if (S.gosteri) return gosteriYuru(dt); if (!v.geldi) return; var g = v.t - v.geldi; v.ac -= dt;
    if (g > 12) { if (v.ac <= 0) { m.can = Math.min(m.can, g > 12.8 ? 1 : 2); v.ac = .55; goster(m, ar(.3, 1) * (R() < .5 ? 1 : -1), .24, 1.35); } }   // kesilmedi: sihirli ışık neşeyle kendisi açar
    else if (S.t - S.sonDokunus > 4 && g > 3 && v.ac <= 0) { v.ac = 4; a = m.r * .9; if (MV.iz && MV.iz.ipucu) MV.iz.ipucu(m.x - a, m.y - a * .5, m.x + a, m.y + a * .5, { meyve: m, tekrar: 1 }); }
  }

  /* ---------- kutlama: konfeti yatışırken ortada tek bir üçlü daha (kalabalık etmesin), sonra son ---------- */
  function kutlamaBaslat() { S.kutla = { t: 0, n: 0 }; S.kuyruk.length = 0; S.gosteri = null; modKoy('kutlama'); }
  function kutlamaYuru(dt) {
    var k = S.kutla; k.t += dt; var A = [2.6];
    if (k.n < A.length && k.t > A[k.n]) {
      var n = k.n++, L = DALGA.ucgen(); L.forEach(function (it) { it.tur = turSec(it.tur); it.T = 3.2; it.x *= .8; }); L = L.filter(function (i) { return i.tur; });
      tekTekAc(boslukAc(L.map(function (it) { return yolYap(it, S.t + it.t); }))).forEach(function (y) { if (sigar([y], .1)) { y.dalga = 'kutlama'; S.kuyruk.push(y); } }); S.kuyruk.sort(function (a, b) { return a.t0 - b.t0; });
    }
    if (k.t > 7.2 || (k.t > 5.2 && k.n && !S.kuyruk.length && !S.ucan.length)) kutlamaBitti();
  }
  /* yumurta: bu yerin yavrusu daha çıkmadıysa kutlamadan sonra; sahne yumurta.js'te, bitince 'yumurtaBitti'. Modül yoksa ya da takılırsa oyun yine 'son'a varır */
  function kutlamaBitti() { if (MV.kayit) { MV.kayit.v.tur++; MV.kayit.yaz(); } yumurtaBaslat(); }
  function yumurtaBaslat() {
    if (!MV.yumurta || !MV.yumurta.baslat || !MV.kayit || !MV.kayit.yumurtaVar()) return modKoy('son');
    S.kuyruk.length = 0; S.yumurtaT = 0; modKoy('yumurta'); try { MV.yumurta.baslat(MV.kayit.v.yer); } catch (e) { MV.hata(e, 'yumurta'); modKoy('son'); }
  }
  MV.on('yumurtaBitti', function () { if (D.mod === 'yumurta') modKoy('son'); });

  /* ---------- hiç dokunmayana ipucu: önce ışıklı yol, sonra ışık meyveyi gerçekten keser ---------- */
  function parmak(id, x, y, faz) { var K = MV.kesme; if (faz === 'bas') K.bas(id, x, y); else { K.cek(id, x, y); if (faz === 'birak') K.birak(id); } }
  function goster(m, aci, sn, kat) { S.gosteri = { m: m, t: 0, sn: sn, dx: Math.cos(aci) * m.r * kat, dy: Math.sin(aci) * m.r * kat, bas: false }; }
  function gosteriYuru(dt) { // sihirli ışık meyveyi gerçekten keser
    var g = S.gosteri, m = g.m; g.t += dt; var u = MV.kis(g.t / g.sn, 0, 1), e = (u * u * (3 - 2 * u)) * 2 - 1, x = m.x + g.dx * e - g.dy * .12 * (1 - e * e), y = icte(m.y + g.dy * e + g.dx * .12 * (1 - e * e));
    parmak('ipucu', x, y, g.bas ? 'cek' : 'bas'); g.bas = true; if (u >= 1) { parmak('ipucu', x, y, 'birak'); if (S.gosteri === g) S.gosteri = null; }
  }
  function ipucuYuru(dt) {
    if (S.gosteri) return gosteriYuru(dt);
    if (S.t - Math.max(S.sonDokunus, S.ipucuT) < (S.ipucuSay ? 4.2 : S.dokundu ? 9 : 4.5) || S.bitiyor) return;
    var en = null; for (var i = 0; i < S.ucan.length; i++) { var c = S.ucan[i], yy = c.surucu ? .4 : (S.t - c.yol.t0) / c.yol.T; if (yy > .3 && yy < .5 && c.y > B.kes && (!en || c.y > en.y)) en = c; } if (!en) return;
    S.ipucuT = S.t; S.ipucuSay++; var a = ar(.2, .7) * (R() < .5 ? -1 : 1), L = en.r * 1.9, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
    if (S.ipucuSay < 3 && MV.iz && MV.iz.ipucu) MV.iz.ipucu(en.x - dx, icte(en.y - dy), en.x + dx, icte(en.y + dy), { meyve: en, tekrar: 1 }); else goster(en, a, .42, 1.9);
    MV.olay('ipucu', { x: en.x, y: en.y, meyve: en, kacinci: S.ipucuSay });
  }

  /* ---------- &oto: gerçekçi parmak. oto=iyi (varsayılan) | yavas | rastgele | dokun ---------- */
  var O = { bekle: .8, c: null };
  function otoYuru(dt) {
    var K = MV.kesme; if (!K) return;
    if (O.c) { // çizgi sürüyor: yavaş başla, hızlan, yavaşla; hafif kavis ve küçük el titremesi
      var c = O.c; c.t += dt; var u = MV.kis(c.t / c.sn, 0, 1), e = u * u * (3 - 2 * u), v = 1 - e, x, y;
      x = v * v * c.x0 + 2 * v * e * c.xm + e * e * c.x1 + Math.sin(c.t * 41) * .02; y = v * v * c.y0 + 2 * v * e * c.ym + e * e * c.y1 + Math.cos(c.t * 37) * .02; y = icte(y);
      parmak('oto', x, y, c.bas ? 'cek' : 'bas'); c.bas = true; if (u >= 1) { parmak('oto', x, y, 'birak'); O.c = null; } return;
    }
    O.bekle -= dt; if (O.bekle > 0) return; var a = MV.alan;
    if (D.mod === 'yumurta') { O.bekle = 1; parmak('oto', ar(-.4, .4), a.y0 + 3, 'bas'); parmak('oto', .1, a.y0 + 3, 'birak'); return; }
    if (otoTur === 'dokun') { var q0 = K.canli.filter(function (m) { return m.y > B.kes; }); if (!q0.length) return; q0 = sec(q0); parmak('oto', q0.x + ar(-.3, .3), q0.y + ar(-.3, .3), 'bas'); parmak('oto', q0.x, q0.y, 'birak'); O.bekle = ar(.45, .9); return; } // yalnız dokunan çocuk
    if (otoTur === 'rastgele') { O.bekle = ar(.15, .9); cizgi(ar(a.x0, a.x1), ar(B.alt, B.ust), ar(a.x0, a.x1), ar(B.alt, B.ust), ar(.15, .6)); return; }
    var yavas = otoTur === 'yavas', L = K.canli.filter(function (m) { return !m.dev && m.y > B.kes; }), dev = K.canli.filter(function (m) { return m.dev; })[0], sn = yavas ? ar(.3, .5) : ar(.16, .26);
    if (dev) { if (dev.y < dev.hy - 1) return; var q = ar(0, 6.283), l = dev.r * 1.45; cizgi(dev.x - Math.cos(q) * l, dev.y - Math.sin(q) * l, dev.x + Math.cos(q) * l, dev.y + Math.sin(q) * l, sn); O.bekle = yavas ? ar(.8, 1.6) : ar(.2, .42); return; }
    if (!L.length) return; var oz = MV.ozel; if (oz && oz.topluyor && oz.topluyor() && oz.dizildi && !oz.dizildi()) { if ((O.diz = (O.diz || 0) + dt) < 3) return; } else O.diz = 0; // mıknatıs sıraya dizsin
    var y0 = L[0].yol; if (!yavas && y0 && L.length + S.kuyruk.length >= 3) { // bir çizgide hepsi: tepeye yaklaşmalarını bekle
      var gec = 0; L.forEach(function (m) { if (m.yol && S.t < m.yol.t0 + m.yol.T * .4) gec++; }); if (gec && L.every(function (m) { return m.vy > -2.5; })) return; }
    L.sort(function (p, q) { return p.x - q.x; }); var on = sn * .5, g = function (m) { return { x: m.x + m.vx * on, y: m.y + m.vy * on - (m.g || K.G || 7) * on * on / 2, r: m.r }; };
    if (!yavas && L.length >= 3) { var A = L.map(g), i = A[0], j = A[A.length - 1], o = A[A.length >> 1], ters = R() < .5, s = [i.x - 1.6, i.y - (o.y - i.y) * .4, j.x + 1.6, j.y - (o.y - j.y) * .4], xm = 2 * o.x - (s[0] + s[2]) / 2, ym = 2 * o.y - (s[1] + s[3]) / 2;
      cizgi(ters ? s[2] : s[0], ters ? s[3] : s[1], ters ? s[0] : s[2], ters ? s[1] : s[3], sn * 1.6, xm, ym); O.bekle = ar(.25, .5); return; }
    var h = L.reduce(function (p, q) { return q.y > p.y ? q : p; }), t = g(h), f = ar(-1, 1), k = t.r * 1.9, kay = yavas ? ar(-1.3, 1.3) * h.r : 0;
    cizgi(t.x - Math.cos(f) * k + kay, t.y - Math.sin(f) * k + kay, t.x + Math.cos(f) * k + kay, t.y + Math.sin(f) * k + kay, sn); O.bekle = yavas ? ar(.9, 2) : ar(.18, .5);
  }
  function cizgi(x0, y0, x1, y1, sn, xm, ym) { O.c = { x0: x0, y0: y0, x1: x1, y1: y1, sn: sn, t: 0, xm: xm === undefined ? (x0 + x1) / 2 + (y1 - y0) * ar(-.12, .12) : xm, ym: ym === undefined ? (y0 + y1) / 2 + (x1 - x0) * ar(-.12, .12) : ym }; }

  /* ---------- mod makinesi ---------- */
  function oyunuBaslat() { temizle(); yeniTur(); O.c = null; O.bekle = .5; if (D.mod === 'oyun') D.mod = 'menu'; modKoy('oyun'); MV.olay('gokkusagi', { k: 0, renk: -1 }); MV.olay('puan', { puan: 0, artis: 0, x: 0, y: 0 }); }
  MV.on('basla', function () { if (D.mod === 'menu' || D.mod === 'son') oyunuBaslat(); });
  MV.on('tekrar', oyunuBaslat);
  MV.on('menu', function () { temizle(); S = null; O.c = null; modKoy('menu'); });
  MV.on('durdur', function () { if (D.mod !== 'menu' && D.mod !== 'son' && D.mod !== 'durdu') { modOnce = D.mod; modKoy('durdu'); } });
  MV.on('devam', function () { if (D.mod === 'durdu') modKoy(modOnce); });
  MV.on('hazir', function () {
    var m = MV.q.get('mod'); if (!m) return; oyunuBaslat(); if (m === 'dev' || m === 'kutlama' || m === 'yumurta' || m === 'son') { S.k = D.gokkusagi = 1; D.puan = 40; MV.olay('gokkusagi', { k: 1, renk: 6 }); MV.olay('puan', { puan: 40, artis: 0, x: 0, y: 0 }); }
    if (m === 'dev') devBaslat(); if (m === 'kutlama') kutlamaBaslat(); if (m === 'son') { modKoy('kutlama'); modKoy('son'); } if (m === 'yumurta') { modKoy('kutlama'); yumurtaBaslat(); }
  });
  /* &atla 'basla' olayı &mod sonrasında gelebilir: o zaman mod menu olmadığı için yok sayılır */

  MV.oyun = { get S() { return S; }, turler: turler, get perde() { return S && S.perde; },
    olcu: function () { var f = function (x) { return +x.toFixed(2); }; return S && { sure: f(S.sure), perde: S.perde, perdeSure: Object.assign({}, S.perdeSure), istek: S.istekSay, guc: S.gucSay, atilan: S.atilan, kesim: S.kesim, kacan: S.kacan, havadaOrt: f(S.havaTop / (S.sure || 1)), havadaCok: S.havaCok, bosPay: f(S.bosTop / (S.sure || 1)), enUzunBos: f(S.enUzunBos), beceri: f(S.beceri), gokkusagi: f(S.k) }; }, // tur ölçüsü
    sakin: function () { return !!S && D.mod === 'oyun' && S.perde === 'istek' && !S.bitiyor && !S.istekSon && !istekVar(); }, // istek.js: yeni istek ancak şimdi başlasın
    dalgalar: DALGA, at: dalgaAt, dev: devBaslat, bolge: bolge, aralik: aralik };
  function yerlestir() { if (S && D.mod !== 'durdu') for (var i = 0; i < S.ucan.length; i++) { var m = S.ucan[i]; arkaya(m.grup, m.x, m.y, m.r, m.olc, 8.5); } }
  MV.ekle({ ad: 'oyunYer', sira: 20.5, guncelle: yerlestir }); // kesme.js yerini yazar yazmaz: yıldızın halesi gibi grubu izleyenler doğru derinliği görsün
  MV.ekle({
    ad: 'oyun', sira: 40,
    guncelle: function (dt) {
      if (!S || D.mod === 'durdu' || !MV.kesme || !MV.meyve) return; S.t += dt; var i;
      while (S.kuyruk.length && S.kuyruk[0].t0 <= S.t) firlat(S.kuyruk.shift());
      for (i = 0; i < S.ucan.length; i++) { var m = S.ucan[i], y = m.yol; if (m.surucu || m.serbest) { m.suruldu = true; continue; } if (m.suruldu) y = birakildi(m); yer(y, S.t); m.x = P.x; m.y = P.y; m.vx = y.vx; m.vy = y.vy - y.g * (S.t - y.t0); } // hazır yoldan şaşmaz: uçuş süresi çocuğa ve ekrana göre
      if (S.ardT && S.t > S.ardT) MV.olay('seri', { n: 3, x: S.ardX, y: S.ardY, ardisik: true });
      if (D.mod === 'oyun') {
        S.sure += MV.ctx.dtGercek; D.sure = S.sure; S.yildizBekle -= dt;
        for (i = S.ucan.length - 1; i >= 0; i--) if (S.ucan[i].bitti || (!S.ucan[i].surucu && !S.ucan[i].serbest && S.t > S.ucan[i].yol.t0 + S.ucan[i].yol.T + 1.5)) S.ucan.splice(i, 1); // olay kaçarsa takılmasın
        var bos = !S.ucan.some(function (m) { return !inmis(m); }); S.bos = bos ? S.bos + dt : 0; if (S.bos > S.enUzunBos) S.enUzunBos = S.bos; var hv = 0; for (i = 0; i < S.ucan.length; i++) if (S.ucan[i].y > B.alt - .8) hv++; S.havaTop += hv * MV.ctx.dtGercek; if (!hv) S.bosTop += MV.ctx.dtGercek; if (hv > S.havaCok) S.havaCok = hv;
        if (S.bitiyor) { if ((!S.ucan.length && S.t > S.bitiyor + .7) || S.t > S.bitiyor + 1.6) devBaslat(); }
        else {
          if (S.perde === 'seri' && istekVar()) perdeKoy('istek'); if (S.perde === 'seri' && S.blokBitti && S.sure - (S.perdeS || 0) > (MV.q.has('guc') ? 3 : S.sahne ? 5 : 8) && (S.t >= S.sonraki || havada() < 2)) sonrakiPerde();
          if (S.perde === 'istek') istekPerdesi(); else if (S.perde === 'guc') gucPerdesi(); else if (S.t >= S.sonraki || (S.bos > .12 && !S.kuyruk.length)) dalgaAt();
        }
        ipucuYuru(dt);
      } else if (D.mod === 'dev') { if (S.dev) devYuru(dt); }
      else if (D.mod === 'kutlama') kutlamaYuru(dt);
      else if (D.mod === 'yumurta') { S.yumurtaT += dt; if (S.yumurtaT > 26) modKoy('son'); }
      if (MV.oto && (D.mod === 'oyun' || D.mod === 'dev' || D.mod === 'kutlama' || D.mod === 'yumurta')) otoYuru(dt);
      yerlestir(); // en son: programlı parmak bu karede yerini değiştirmiş olabilir
    }
  });
})();
