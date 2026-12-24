/* Yavru dinozorlar: yedi yavru, sofrada üçü. Yerleşim, canlandırma (tamamen kodla, yaylarla), huylar, şakalar, danslar, dilim yakalama. Sahibi: davranis ajanı.
   Dışarıya (MV.dino): liste (soldan sağa üç yavru) · sofra([ad,ad,ad])→Promise · yavru(ad)→Promise<{ad, grup, birak}> (oynatılmayan tek yavru) · bas(D)→{x,y,r,ust} (z=0'da)
   · sevin(D, güç) · yap(D|ad|'*', iş) (eski adı tepki) · odak = null|{x,y,z} (herkes oraya baksın) · temizle(). İşler: aşağıdaki HAR tablosu. Olay: dinoYap {dino, is, x, y}. */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, kis = MV.kis, kar = MV.kar, yum = MV.yum, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const say = (a, b) => a + (b - a) * MV.rnd(), birak1 = (p, a, b) => yum(0, a, p) * (1 - yum(b, 1, p)); // işin başında yumuşak gir, sonunda yumuşak çık

  /* ---------- kemik adları: sözleşmedeki ad → modelde aranacak adlar ---------- */
  const KEMIK = { govde: ['govde'], gogus: ['gogus'], kafa: ['kafa', 'bas'], cene: ['cene'], dil1: ['dil1'], dil2: ['dil2'], goz_L: ['goz_L'], goz_R: ['goz_R'], ibik: ['ibik', 'plaka_ibik1', 'ibik1'],
    kol_L: ['kol_L', 'on_ust_L'], kol_R: ['kol_R', 'on_ust_R'], kol2_L: ['kol2_L'], kol2_R: ['kol2_R'], el_L: ['el_L'], el_R: ['el_R'], bacak_L: ['bacak_L', 'ar_ust_L'], bacak_R: ['bacak_R', 'ar_ust_R'] };
  /* ---------- sofradaki üç yer ve yedi huy. don: [kenarda, ortada] gövdenin dönüklüğü (yüz hep ekranın ortasına dönük) ---------- */
  const YER = [{ yer: -1, z: -3.3 }, { yer: 0, z: -4.4 }, { yer: 1, z: -3.3 }];
  const YAVRU = {
    stego: { yedek: 'uc', don: [.92, .55], boy: 3.72, en: 4.7, // neşeli, hoplak, kuyruğunu kovalar
      huy: { gozSin: .74, hop: .95, hopHiz: 6.4, cigne: .85, cigHiz: 5.2, kuyruk: 1.25, bakHiz: 1.25, ac: .92, acErken: .50, kalk: .22, boyunPay: .35, esnek: .85, bosAra: [1.8, 4.2], isler: ['hop', 'hop', 'silkin', 'bak', 'ayak', 'yalan'], saka: ['kovala', 'kovala', 'sek'] } },
    uzun: { yedek: 'stego', don: [.30, -.16], boy: 3.88, en: 3.5, in: .2, // nazik, meraklı: burnunu uzatıp yakından bakar
      huy: { hop: .35, hopHiz: 4.6, cigne: 1.15, cigHiz: 3.7, kuyruk: .8, bakHiz: .8, ac: .80, acErken: .62, kalk: .12, boyunPay: .5, esnek: .6, bosAra: [2.2, 5], isler: ['egil', 'egil', 'bak', 'yalan', 'ayak'], saka: ['yakinBak', 'yakinBak', 'dalga'] } },
    uc: { yedek: 'stego', don: [.44, .20], boy: 3.72, en: 4.4, // obur: karnı guruldar, hapşırır
      huy: { hop: .6, hopHiz: 5.0, cigne: 1.25, cigHiz: 4.1, kuyruk: .9, bakHiz: 1, ac: .76, agizGul: .25, acErken: .72, kalk: .18, boyunPay: .35, esnek: .8, bosAra: [1.8, 4], isler: ['yalan', 'yalan', 'ayak', 'agizac', 'hop', 'silkin'], saka: ['gurul', 'hapsir', 'gurul'] } },
    anki: { yedek: 'uc', don: [.80, .50], boy: 3.55, en: 4.6, // ağırkanlı, uykucu, topuzuyla gururlu
      huy: { gozSin: .74, hop: .35, hopHiz: 4.5, cigne: 1.2, cigHiz: 3.6, kuyruk: .8, kuyBas: .3, bakHiz: .75, ac: .80, acErken: .64, kalk: .14, boyunPay: .35, esnek: .7, bosAra: [2.4, 5], isler: ['topuz', 'yalan', 'esne', 'silkin', 'bak'], saka: ['uyku', 'topuz', 'uyku'] } },
    para: { yedek: 'uzun', don: [.62, -.50], boy: 4.3, en: 3.5, // şarkıcı, süslü
      huy: { hop: .6, hopHiz: 5.2, cigne: .95, cigHiz: 4.6, kuyruk: 1, bakHiz: 1.1, ac: .82, acErken: .55, kalk: .14, boyunPay: .4, esnek: .75, bosAra: [1.8, 4.2], isler: ['egil', 'selam', 'bak', 'yalan', 'hop'], saka: ['ot', 'ot', 'dalga'] } },
    paki: { yedek: 'uc', don: [.42, .16], boy: 3.55, en: 3.4, // haylaz, enerjik: her şeye hafifçe tos
      huy: { hop: .85, hopHiz: 6.0, cigne: .85, cigHiz: 5.4, kuyruk: 1.1, bakHiz: 1.3, ac: .84, acErken: .50, kalk: .16, boyunPay: .35, esnek: .85, bosAra: [1.6, 3.8], isler: ['ayak', 'hop', 'silkin', 'bak', 'hop'], saka: ['tos', 'tosYildiz', 'sek'] } },
    igu: { yedek: 'uzun', don: [.42, .28], boy: 3.85, en: 3.7, // yüreklendiren arkadaş: aferin!
      huy: { hop: .7, hopHiz: 5.4, cigne: .95, cigHiz: 4.8, kuyruk: .9, bakHiz: 1.1, ac: .85, acErken: .55, kalk: .10, boyunPay: .4, esnek: .8, bosAra: [1.8, 4.2], isler: ['aferin', 'bak', 'hop', 'selam', 'yalan'], saka: ['aferin', 'sek', 'aferin'] } }
  };
  const dz = z => 1 - z / MV.ctx.kamera.position.z; // z derinliğindeki nokta → z=0 düzlemindeki karşılığı (efektler orada)
  const G = 21; // hoplama yerçekimi

  /* tam çözümlü yay: her dt'de kararlı. s={x,v}, f: sıklık (Hz), z: sönüm (<1 taşar) */
  function yay(s, h, f, z, dt) {
    if (dt <= 0) return s.x; const w = 2 * PI * f, k = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = cos(k * dt), q = sin(k * dt) / k, x = s.x - h, v = s.v;
    s.x = h + e * (x * c + (v + z * w * x) * q); s.v = e * (v * c - (z * w * v + w * w * x) * q); return s.x;
  }
  const KANAL = ['bx', 'by', 'nx', 'ny', 'gx', 'gy', 'yat', 'cene', 'ez', 'kalk', 'egim', 'yanak', 'gulus', 'saskin', 'dil', 'kuy', 'sal', 'gyat', 'kLx', 'kLz', 'kRx', 'kRz', 'kyY', 'kyX', 'bd', 'ib', 'dn', 'nex', 'dik', 'one'];

  const liste = [], el = {}, cikan = [], q0 = new THREE.Quaternion(), e0 = new THREE.Euler(0, 0, 0, 'YXZ'), v0 = V(), v1 = V(), v2 = V(), v3 = V();
  MV.dino = { liste, el, odak: null, adlar: Object.keys(YAVRU) };
  const yayinla = (D, is, x, y) => { olayV = { dino: D ? D.ad : '*', is, x: x === undefined ? (D ? (D.x0 + D.kx) / D.d : 0) : x, y: y === undefined ? (D ? D.agiz.y / dz(D.agiz.z) : 0) : y }; MV.olay('dinoYap', olayV); }; let olayV;

  /* ---------- işler: f(D, p 0..1, s saniye, h hedefler, z giriş-çıkış zarfı). Hedefler yaylardan geçer, bu yüzden her iş yumuşak girip çıkar.
     h: cene ez kalk yat egim gulus saskin yanak dil dilY kuy ekx eky tit gyat | kLx/kRx kol öne(-), kLz/kRz kol yana(+) | kyY kuyruk yukarı, kyX yana | bd boyun dalgası | ib ibik | dn gövde dönüşü
        nex boyun öne, kafa: baş öne/aşağı (ekx: baş yukarı) | dik şaha kalkma | one kameraya yaklaşma | tur doğrudan dönüş | goz (1: gözler kapalı) | bak ('es' | 'feza' | 'yok') ---------- */
  const yanYon = D => D.Y.yer ? -D.Y.yer : D.yon; // ekranın ortasına doğru
  const HAR = {
    silkin: { L: .7, f(D, p, s, h) { const z = sin(p * PI) * sin(s * 34); h.yat += .16 * z; h.eky += .16 * z; h.gyat += .05 * sin(p * PI) * sin(s * 34 - 1); h.tit = 1; h.goz = 1; h.ez -= .03 * sin(p * PI); } },
    yalan: { L: 1.05, f(D, p, s, h) { const c = sin(PI * p); h.dil = c * 1.25; h.dilY = sin(p * PI * 2) * .5; h.cene = Math.max(h.cene, .17 * c); h.gulus = .9; h.ekx += .05 * c; } },
    egil: { L: 1.7, f(D, p, s, h, z) { h.yat += .30 * D.yon * z; h.gulus = .6; } },
    ayak: { L: .9, f(D, p, s, h) { const c = sin(PI * p), a = sin(s * 15) * c; h.kLx -= Math.max(0, a) * .5; h.kRx -= Math.max(0, -a) * .5; h.ez += -.02 + .02 * sin(s * 30); h.kuy = .9; } },
    agizac: { L: .9, f(D, p, s, h) { const c = sin(PI * p); h.cene = Math.max(h.cene, .62 * c); h.dil = .5 * c; h.gulus = .8; h.ekx += .10 * c; } },
    bak: { L: 1.8, f(D, p, s, h) { h.bak = 'es'; h.gulus = .85; } },
    selam: { L: 2.2, f(D, p, s, h, z) { h.kRx -= .9 * z; h.kRz += (.55 + .35 * sin(s * 13)) * z; h.kalk = Math.max(h.kalk, .75 * z); h.gulus = 1; h.cene = Math.max(h.cene, .26 * z); h.yat += (-.12 + .05 * sin(s * 10)) * z; h.egim += .05 * z; h.kuy = 1.2; h.bak = 'feza'; } },
    /* istek ve ortak tepkiler */
    iste: { L: 2.0, f(D, p, s, h, z) { const a = sin(s * 9); h.bak = p < .62 ? 'feza' : h.bak; h.dil = 1.15 * birak1(kis(p * 2.2, 0, 1), .3, .7); h.dilY = sin(p * 14) * .5; h.cene = Math.max(h.cene, .2 * z); h.kalk = Math.max(h.kalk, .5 * z); h.kLx -= (.55 + .22 * a) * z; h.kRx -= (.55 - .22 * a) * z; h.kuy = 1.4; h.gulus = .9; h.saskin = Math.max(h.saskin, .25 * z); h.yat += .1 * D.yon * z; } },
    omuz: { L: 1.2, f(D, p, s, h, z) { h.kLz += .5 * z; h.kRz += .5 * z; h.kLx -= .35 * z; h.kRx -= .35 * z; h.yat += .2 * D.yon * z; h.ez += .035 * z; h.gulus = .75; h.bak = 'feza'; } },
    kikir: { L: 1.5, saka: 1, f(D, p, s, h, z) { h.gulus = 1; h.goz = p > .12 && p < .85 ? 1 : 0; h.ez += .035 * sin(s * 27) * z; h.cene = Math.max(h.cene, (.20 + .07 * sin(s * 27)) * z); h.kafa += (.10 + .05 * sin(s * 13)) * z; h.yat += .12 * D.yon * z; h.tit = .4 * z; h.kuy = 1.3; } },
    vay: { L: 2.6, f(D, p, s, h, z) { const o = p < .55 || p > .82; h.saskin = o ? 1 : .4; h.cene = Math.max(h.cene, (o ? .46 : .22) * z); h.kafa -= .06 * z; h.kalk = Math.max(h.kalk, .7 * z); h.gulus = o ? .5 : 1; h.kLz += .3 * z; h.kRz += .3 * z; h.ib += .4 * z; if (!o) h.bak = 'es'; } },
    sasir: { L: 1.0, f(D, p, s, h, z) { h.saskin = z; h.cene = Math.max(h.cene, .34 * z); h.ez += .03 * z; } },
    esne: { L: 1.9, f(D, p, s, h) { const c = birak1(p, .4, .72); h.cene = Math.max(h.cene, .72 * c); h.dil = .35 * c; h.goz = p > .2 && p < .78 ? 1 : 0; h.kafa -= .26 * c; h.ez += .05 * c; h.kLx -= .4 * c; h.kRx -= .4 * c; h.gulus = .3; if (p > .8) h.gulus = .9; } },
    arkaBak: { L: 2.3, saka: 1, f(D, p, s, h) { const c = birak1(kis(p / .62, 0, 1), .18, .82), yo = D.yon; h.dn += .75 * yo * c; h.bakY = 1.0 * yo * c; h.saskin = Math.max(h.saskin, c * .9); h.kafa -= .1 * c; if (p > .60) { const q = birak1((p - .6) / .4, .25, .7); h.bak = 'feza'; h.kLz += .45 * q; h.kRz += .45 * q; h.kLx -= .3 * q; h.kRx -= .3 * q; h.yat += .22 * yo * q; h.gulus = 1; } } }, // meyve arkaya düştü: "nereye gitti?"
    merak: { L: 1.7, saka: 1, f(D, p, s, h, z) { h.bakY = .85 * S.yon * z; h.bakX = .35 * z; h.saskin = .55 * z; h.kalk = Math.max(h.kalk, .4 * z); h.cene = Math.max(h.cene, .1 * z); } }, // hep birlikte aynı yöne
    /* yavruların kendi şakaları */
    kovala: { L: 2.9, saka: 1, f(D, p, s, h) { // stego: kuyruğunu görür, kovalar, başı döner
      const yo = D.yon, a = birak1(kis(p / .28, 0, 1), .3, .95); h.kyX = 1.1 * yo * (p < .72 ? 1 : 0); if (p < .28) { h.bakY = -1.0 * yo * a; h.dn -= .45 * yo * a; h.saskin = .8 * a; }
      else if (p < .72) { const q = (p - .28) / .44; h.tur = -2 * PI * yo * (q * q * (3 - 2 * q)); h.bakY = -.8 * yo; h.gulus = 1; h.cene = Math.max(h.cene, .25); bir(D, 1 + Math.floor(q * 3), () => hopla(D, .42)); }
      else { const q = (p - .72) / .28, w = 1 - q; h.yat += .26 * sin(q * 13) * w; h.egim += .10 * sin(q * 13 + 1) * w; h.gzx = .3 * sin(s * 15) * w; h.gzy = .3 * cos(s * 15) * w; h.gulus = 1; h.bak = 'yok'; } } },
    sek: { L: 1.7, saka: 1, f(D, p, s, h, z) { h.gulus = 1; h.kuy = 1.7; h.egim += .12 * sin(s * 11) * z; h.kLz += .5 * z; h.kRz += .5 * z; bir(D, 1 + Math.floor(p * 3.4), () => p < .8 && hopla(D, .6)); } },
    yakinBak: { L: 3.0, saka: 1, f(D, p, s, h) { const c = birak1(p, .22, .80), g = birak1(kis((p - .3) / .4, 0, 1), .2, .8); h.nex += .55 * c; h.one = 2.6 * c; h.kafa -= .50 * c; h.bak = 'feza'; h.yat += .24 * sin(g * PI) * D.yon * g; h.saskin = .5 * c; h.gulus = p > .45 ? 1 : .5; h.goz = p > .52 && p < .60 || p > .68 && p < .74 ? 1 : 0; } }, // uzunboyun Feza'ya burnunu uzatır, göz kırpar
    dalga: { L: 2.2, saka: 1, f(D, p, s, h, z) { h.bd = z; h.gulus = 1; h.yat += .1 * sin(s * 6) * z; h.goz = p > .3 && p < .7 ? 1 : 0; h.kuy = 1; } },
    gurul: { L: 2.6, saka: 1, f(D, p, s, h, z) { // üçboynuz: karnı guruldar, bakar, ovuşturur, yalanır
      if (p < .5) { const c = birak1(p * 2, .25, .85); h.bak = 'yok'; h.kafa += .34 * c; h.saskin = .8 * c; h.gyat += .035 * sin(s * 30) * c; h.gzx = -.25 * c; h.cene = Math.max(h.cene, .1 * c); bir(D, 1, () => yayinla(D, 'gurul')); }
      else { const c = birak1(p * 2 - 1, .2, .85); ov(D, s, h, c); h.bak = 'feza'; h.dil = 1.2 * c; h.dilY = .5 * sin(s * 8); h.cene = Math.max(h.cene, .16 * c); h.gulus = 1; } } },
    hapsir: { L: 2.5, saka: 1, f(D, p, s, h) { // hap... hap... HAPŞU! sonra utangaç gülüş
      if (p < .5) { const q = p / .5, k = q < .5 ? yum(0, .4, q) * .55 : .55 + .45 * yum(.55, .9, q); h.kafa -= .36 * k; h.cene = Math.max(h.cene, .34 * k); h.goz = q > .3 ? 1 : 0; h.ez += .07 * k; h.gulus = .1; h.kalk = Math.max(h.kalk, .6 * k); }
      else { bir(D, 1, () => { D.s.cene.v = -10; D.s.bx.v += 9; D.s.ez.v -= 5; yayinla(D, 'hapsir'); }); const q = (p - .5) / .5; if (q < .2) { h.kafa += .42; h.goz = 1; h.cene = Math.max(h.cene, .26); h.tit = 1; h.ez -= .10; } else if (q < .5) { h.saskin = 1; h.gulus = .4; h.bak = 'feza'; } else { h.gulus = 1; h.bak = 'feza'; h.yat += .2 * D.yon * (1 - yum(.85, 1, q)); } } } },
    uyku: { L: 4.2, saka: 1, f(D, p, s, h) { // ankilozor: içi geçer, başı düşer, kendi kendini uyandırır
      if (p < .70) { const q = p / .70, k = yum(.08, .9, q); h.bak = 'yok'; h.goz = q > .22 ? 1 : 0; h.kafa += .17 * k + .03 * sin(s * 4); h.yat += .16 * D.yon * k; h.ez += -.03 * k + .02 * sin(s * 4); h.gulus = 1; h.kuy = .05; h.cene = Math.max(h.cene, .05 + .04 * sin(s * 4)); h.kyY -= .2 * k; bir(D, 1 + Math.floor(q * 2.2), () => q > .3 && yayinla(D, 'uyku')); }
      else { bir(D, 9, () => { hopla(D, .55); yayinla(D, 'uyan'); }); const q = (p - .70) / .30; h.saskin = q < .5 ? 1 : 0; h.gulus = q < .5 ? .3 : 1; h.bak = 'feza'; h.cene = Math.max(h.cene, q < .4 ? .3 : 0); if (q > .5) h.yat += .16 * D.yon * (1 - yum(.8, 1, q)); } } },
    topuz: { L: 1.9, saka: 1, f(D, p, s, h, z) { h.dn += .35 * (Math.sign(D.Y.don) || 1) * z; h.bakY = -.75 * (Math.sign(D.Y.don) || 1) * z; tip(D, s, h, z, 2); h.gulus = 1; } },
    ot: { L: 1.9, saka: 1, f(D, p, s, h) { oter(D, h, birak1(kis((p - .12) / .72, 0, 1), .14, .86), s); if (p > .18) bir(D, 1, () => { yayinla(D, 'ot'); hepsi(.08, E => { if (E !== D && bos(E)) { E.es = D; isVer(E, 'sasir'); E.es = D; } }); }); if (p > .86) h.gulus = 1; } },
    tos: { L: 1.4, saka: 1, f(D, p, s, h) { tosla(D, s, h, 1); h.gulus = 1; } },
    tosYildiz: { L: 2.5, saka: 1, f(D, p, s, h) { if (p < .42) { tosla(D, s, h, 1); return; } const q = (p - .42) / .58, w = 1 - q; h.bak = 'yok'; h.yat += .24 * sin(q * 14) * w; h.egim += .08 * sin(q * 14 + 1) * w; h.gzx = .3 * sin(s * 14) * w; h.gzy = .3 * cos(s * 14) * w; h.gulus = 1; bir(D, 7, () => { const E = MV.efekt; if (E && E.yildiz) E.yildiz(D.x0 / D.d, D.yy + 1.15, 3, YIL); }); } },
    aferin: { L: 1.8, saka: 1, f(D, p, s, h, z) { parmak(D, s, h, z, 0); h.bak = D.es ? 'es' : 'feza'; h.gulus = 1; h.yat -= .22 * z; bir(D, 1, () => yayinla(D, 'aferin')); } },
    burun: { L: 9, f(D, p, s, h) { const E = D.es; h.bak = 'es'; h.gulus = 1; h.kuy = 1.3; if (!E) return; const yo = Math.sign(E.x0 + E.kx - D.x0 - D.kx) || 1; h.dn += (yo * .95 - D.Y.don) * .8; if (S.burun > 0) { h.goz = 1; h.kafa += .1 * sin(S.burun * 9) - .06; h.nex += .16; h.yat += .1 * yo; } } },
    /* istediği meyveyi alınca kendi dansı */
    dans_stego: { L: 2.5, dans: 1, f(D, p, s, h, z) { h.kuy = .4; h.kyX = (.3 * (Math.sign(D.Y.don) || 1) + 1.35 * sin(s * 2 * PI * 1.65)) * z; h.kyY = .5 * z; h.dn += .22 * (Math.sign(D.Y.don) || 1) * z + .36 * sin(s * 2 * PI * .82) * z; h.egim += .09 * sin(s * 2 * PI * .82 + 1) * z; h.tit = .8 * z; bir(D, 1 + Math.floor(s / .56), () => p < .85 && hopla(D, .78)); } },
    dans_uzun: { L: 2.9, dans: 1, f(D, p, s, h) { const e = birak1(kis(p / .40, 0, 1), .4, .75), w = birak1(kis((p - .30) / .70, 0, 1), .25, .8); h.nex += 1.05 * e; h.one = .6 * e; h.kafa -= .30 * e; h.goz = e > .55 || w > .7 && sin(s * 3) > .2 ? 1 : 0; h.kLz += .4 * e; h.kRz += .4 * e; h.bd = 1.9 * w; h.yat += .13 * sin(s * 6.5) * w; h.kalk = Math.max(h.kalk, .5 * w); h.kuy = 1.2; } }, // nazik selam, sonra boyun dalgası
    dans_uc: { L: 2.7, dans: 1, f(D, p, s, h, z) { ov(D, s, h, z); h.yat += .13 * sin(s * 5.5) * z; h.egim += .07 * sin(s * 5.5 + .8) * z; h.goz = p > .2 && p < .62 ? 1 : 0; const y = birak1(kis((p - .62) / .34, 0, 1), .3, .7); h.dil = 1.25 * y; h.dilY = .6 * sin(s * 8); h.cene = Math.max(h.cene, .17 * y); h.bak = 'feza'; } },
    dans_anki: { L: 2.6, dans: 1, f(D, p, s, h, z) { h.dn += .22 * (Math.sign(D.Y.don) || 1) * z; tip(D, s, h, z, 4); h.egim += .05 * sin(s * 2 * PI / 1.12) * z; } },
    dans_para: { L: 2.9, dans: 1, f(D, p, s, h, z) { const a = birak1(kis((p - .06) / .30, 0, 1), .2, .8), b = birak1(kis((p - .46) / .42, 0, 1), .15, .85); oter(D, h, Math.max(a, b), s); h.egim += .10 * sin(s * 4.4) * z; h.kLz += .45 * z; h.kRz += .45 * z; if (p > .10) bir(D, 1, () => yayinla(D, 'ot')); if (p > .50) bir(D, 2, () => yayinla(D, 'ot')); } },
    dans_paki: { L: 2.4, dans: 1, f(D, p, s, h) { tosla(D, s, h, 2); h.kuy = 1.6; if (p > .82) h.bak = 'feza'; } },
    dans_igu: { L: 2.6, dans: 1, f(D, p, s, h, z) { parmak(D, s, h, z, p < .3 ? 0 : p < .55 ? 1 : 2); h.bak = 'feza'; h.yat += (p < .3 ? -.24 : p < .55 ? .24 : 0) * z; bir(D, p < .3 ? 1 : p < .55 ? 2 : 3, () => { if (p > .5) hopla(D, .75); yayinla(D, 'aferin'); }); } }
  };
  function bir(D, n, f) { if (D.isN < n) { D.isN = n; f(); } } // işin n. anında tek kez
  function ov(D, s, h, z) { const w = s * 9; h.dik += .30 * z; h.kLx -= (1.05 + .34 * sin(w)) * z; h.kRx -= (1.05 + .34 * sin(w + PI)) * z; h.kLz -= (.42 + .26 * cos(w)) * z; h.kRz -= (.42 + .26 * cos(w + PI)) * z; h.gyat += .04 * sin(w) * z; h.kafa += .1 * z; } // karnını ovuşturur
  function tip(D, s, h, z, n) { const T = .56, i = Math.floor(s / T), f = s / T - i; h.kuy = .1; h.kyY = (f < .62 ? 1.0 * yum(0, .5, f) : -.42) * z; h.kyX = z * (.4 * (Math.sign(D.Y.don) || 1) + .25 * (i % 2 ? 1 : -1)); h.gulus = 1; if (f > .72 && i < n && z > .3) bir(D, i + 1, () => { D.s.ez.v += 1.5; D.s.bx.v -= 1.4; yayinla(D, 'tip'); MV.olay('zipla', { x: D.x0 / D.d, guc: .5, dino: D.ad }); }); } // topuz: kalkar, TIP!
  function oter(D, h, a, s) { h.ib += a; h.kafa -= .34 * a; h.nex -= .15 * a; h.cene = Math.max(h.cene, (.30 + .05 * sin(s * 24)) * a); h.saskin = Math.max(h.saskin, .65 * a); h.ez += .05 * a; h.kalk = Math.max(h.kalk, .7 * a); if (a > .5) { h.goz = 1; h.bak = 'yan'; h.gulus = .3; } }
  function tosla(D, s, h, n) { const T = 1.02, i = Math.floor(s / T), f = s / T - i; if (i >= n) { h.gulus = 1; h.kalk = Math.max(h.kalk, .8); return; } h.gulus = 1; if (f > .25 && f < .74) h.goz = 1; /* eğikken gözler TAM kapalı: yarı kapalı kapak kızgın okunur */ if (f < .36) { const c = yum(0, .3, f); h.kafa -= .22 * c; h.one = -.35 * c; h.ez -= .06 * c; } else if (f < .62) { h.kafa += .06; h.nex += .30; h.one = 1.3; h.ez -= .05; h.bak = 'yok'; if (f > .46) bir(D, i + 1, () => { D.s.ez.v -= 2; yayinla(D, 'tos'); }); } else { h.gulus = 1; h.cene = Math.max(h.cene, .26); h.kalk = Math.max(h.kalk, .6); } } // kubbeyle hafif tos selamı
  function parmak(D, s, h, z, k) { const v = .16 * sin(s * 12); if (k !== 1) { h.kRx -= (.62 + v) * z; h.kRz += .62 * z; } if (k !== 0) { h.kLx -= (.62 - v) * z; h.kLz += .62 * z; } h.kalk = Math.max(h.kalk, .45 * z); h.gulus = 1; }
  const YIL = { r0: .5, hiz: 1.6, boy: .15, omur: .8, g: 0, piril: 0, z: -2 };

  /* ---------- kemik iskeleti: her kemik, MODEL eksenlerinde döndürülür (yerel eksen farkı önemsiz) ---------- */
  function kemik(b, kok) {
    const P = new THREE.Quaternion(), K = new THREE.Quaternion(); b.parent.getWorldQuaternion(P); kok.getWorldQuaternion(K); P.premultiply(K.invert());
    return { b, A: P.clone().invert(), B: P.clone().multiply(b.quaternion), p: b.position.clone() };
  }
  function don(k, x, y, z) { if (!k) return; e0.set(x, y, z); q0.setFromEuler(e0); k.b.quaternion.copy(k.A).multiply(q0).multiply(k.B); }
  function kay(k, x, y, z) { if (!k) return; v3.set(x, y, z).applyQuaternion(k.A); k.b.position.copy(k.p).add(v3); }

  /* ---------- model yükleme: parça parça, kare atlatmadan; dosyası olmayan yavru yerine yedeği ---------- */
  const nefes = () => MV.nefes ? MV.nefes() : new Promise(r => { let b = 0; const f = () => { if (!b) { b = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
  let sira_ = Promise.resolve();
  function modelAl(ad) { // aynı dosyayı aynı anda iki kez çözmesin diye sırayla
    const is = sira_.then(async () => { for (const a of [ad, YAVRU[ad].yedek, 'stego']) { let g = null; try { g = await MV.modelYukle(a); } catch (e) { MV.hata(e, 'model ' + a); } if (g) return g; if (MV.eksik.indexOf('model ' + a) < 0) MV.eksik.push('model ' + a); } return null; });
    sira_ = is.catch(() => { }); return is;
  }
  function boyaTak(kok) {
    const ag = [], sekil = []; kok.traverse(o => { if (o.isMesh) ag.push(o); });
    ag.forEach(o => {
      const goz = /goz|eye/i.test(o.name + (o.material.name || '')), map = o.material.map; if (map) map.anisotropy = 8;
      const renk = o.material.color, eskiM = o.material; o.material = MV.boya({ map, isl: 0, yum: goz ? .3 : .13, desen: goz ? 'duz=.72;' : '' }); if (!map && renk) o.material.color.copy(renk); eskiM.dispose();
      o.frustumCulled = false; if (o.morphTargetInfluences) sekil.push(o);
      const k = goz && !o.isSkinnedMesh ? null : MV.konturEkle(o, goz ? 3.5 : 8); if (k) k.frustumCulled = false; // sade göz ağının çizgisi dokusunda
    }); return { ag, sekil };
  }
  function bosalt(kok) { // ekran kartı belleğini geri ver (çizgi malzemesi ortak, ona dokunma)
    kok.traverse(o => { if (!o.isMesh) return; if (o.name === 'kontur') { if (o.parent && o.geometry !== o.parent.geometry) o.geometry.dispose(); return; }
      const m = o.material, i = MV.boyalar ? MV.boyalar.indexOf(m) : -1; if (i >= 0) MV.boyalar.splice(i, 1); if (m.map) { m.map.dispose(); const r = m.map.image; if (r && r.close) r.close(); } m.dispose(); o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); });
  }
  async function hazirla(kok) { // görünmeden önce: doku ekran kartına, gölgelendirici arka planda
    if (MV.isitParca) return MV.isitParca(kok); const c = MV.ctx, L = []; kok.traverse(o => { if (o.isMesh && o.material.map && L.indexOf(o.material.map) < 0) L.push(o.material.map); });
    for (const m of L) { c.cizici.initTexture(m); await nefes(); }
    try { if (c.cizici.compileAsync) await Promise.race([c.cizici.compileAsync(kok, c.kamera, c.sahne), new Promise(r => setTimeout(r, 1500))]); } catch (e) { MV.hata(e, 'dino derleme'); }
  }
  const golgeG = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  function golge() {
    return new THREE.Mesh(golgeG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 }, uG: MV.yer && MV.yer.golge || { value: new THREE.Vector4(.06, .26, .20, .42) } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uA; uniform vec4 uG; varying vec2 vU; void main(){ float r=length(vU); gl_FragColor=vec4(uG.rgb,uA*uG.a*(1.-smoothstep(.35,1.,r))); }' }));
  }

  function sar(ad, gl) {
    const Y = YAVRU[ad], D = { ad, Y, huy: Y.huy, g: new THREE.Group(), ic: new THREE.Group(), K: {}, boyun: [], kuyruk: [], sus: [], gelen: [], yenen: 0, s: {}, h: {}, agiz: V(), on: V(0, 0, 1), bas: V(), yer_: { x: 0, y: 0, r: 1, ust: 0 }, x0: 0, y0: 0, d: 1, boy: 1, olcek: 1 };
    KANAL.forEach(k => D.s[k] = { x: 0, v: 0 });
    const kok = gl.scene, ada = {}; kok.updateMatrixWorld(true);
    kok.traverse(o => { if (!o.isMesh && o.name) ada[o.name] = o; });
    for (const k in KEMIK) for (const n of KEMIK[k]) if (ada[n] && !D.K[k]) D.K[k] = kemik(ada[n], kok);
    const zincir = (re, L) => Object.keys(ada).filter(n => re.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/))).forEach(n => L.push(kemik(ada[n], kok)));
    zincir(/^boyun\d+$/, D.boyun); zincir(/^kuyruk\d+$/, D.kuyruk);
    Object.keys(ada).forEach(n => { if (/^(yaka|plaka|kulak|fir|sirt)/.test(n) && !(D.K.ibik && D.K.ibik.b === ada[n])) D.sus.push({ k: kemik(ada[n], kok), yaka: n === 'yaka', s: { x: 0, v: 0 }, f: 3.2 + D.sus.length % 3 * .5 }); });
    const ham = []; kok.traverse(o => { if (o.isMesh) ham.push(o); });
    const kutu = new THREE.Box3().setFromObject(kok, true), boy = kutu.max.y - kutu.min.y || 1; D.kutu = kutu; D.birim = 1 / boy; D.boyutM = boy;
    agizBul(D, ham, kok); D.sekil = boyaTak(kok).sekil; D.kok = kok;
    D.ic.add(kok); D.g.add(D.ic); D.g.rotation.order = 'YXZ'; D.g.updateMatrixWorld(true); D.kafaT = new THREE.Quaternion(); if (D.agKb) D.agKb.getWorldQuaternion(D.kafaT).invert(); D.golge = golge(); D.golge.renderOrder = -1;
    D.kirpT = say(.5, 3); D.isT = say(1, 3); D.is = null; D.isS = 0; D.isN = 0; D.hal = 'bos'; D.halT = 0; D.dolu = 0; D.kisT = 0; D.hop = 0; D.hopT = 0; D.y = 0; D.vy = 0; D.hopSay = 0; D.spin = 0; D.faz = say(0, 6); D.sevT = 0; D.sasT = 0; D.sabir = 0; D.gozT = 0; D.gozx = 0; D.gozy = 0; D.bakim = null; D.bakT = 0; D.kx = 0; D.kxH = 0; D.yol = null; D.yon = 1; D.es = null; D.batar = 0; D.istT = 0; D.rep = 0;
    return D;
  }
  function birakD(D) { if (D.bitti) return; D.bitti = true; MV.ctx.sahne.remove(D.g); MV.ctx.sahne.remove(D.golge); D.golge.material.dispose(); bosalt(D.kok); if (el[D.ad] === D) delete el[D.ad]; }
  /* ağzın içi: çene kemiğine bağlı köşelerden bulunur; hem kafaya hem çeneye bağlı iki nokta saklanır */
  function agizBul(D, ag, kok) {
    const c = D.K.cene || D.K.kafa, b = new THREE.Box3(), p = V(); if (!c) { D.agK = null; return; } c.b.getWorldPosition(p); let n = 0;
    ag.forEach(o => { if (!o.isSkinnedMesh) return; const i = o.skeleton.bones.indexOf(c.b), a = o.geometry.attributes; if (i < 0) return;
      for (let j = 0; j < a.position.count; j++) { let w = 0; for (let t = 0; t < 4; t++) if (a.skinIndex.getComponent(j, t) === i) w += a.skinWeight.getComponent(j, t); if (w > .6) { b.expandByPoint(v0.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld)); n++; } } });
    if (n < 10) { b.min.set(p.x - .1, p.y - .1, p.z); b.max.set(p.x + .1, p.y, p.z + .25); }
    D.agizEn = (b.max.x - b.min.x) / 2 * D.birim; const q = V(0, b.max.y - (b.max.y - b.min.y) * .18, kar(p.z, b.max.z, .55));
    if (D.K.dil2) { D.K.dil2.b.getWorldPosition(v0); q.y = v0.y + .03 / D.birim; q.z = v0.z; }
    D.agC = c.b.worldToLocal(q.clone()); const k = (D.K.kafa || c).b; D.agK = k.worldToLocal(q.clone().add(V(0, .05 / D.birim, 0))); D.agKb = k; D.agCb = c.b;
  }

  /* ---------- yer: her ekran oranında üç yavru yan yana; ayaklar çimin içinde ---------- */
  function yerVer(D, i) { const T = YAVRU[D.ad]; D.Y = Object.assign({}, T, YER[i], { don: i === 1 ? T.don[1] : T.don[0] * -YER[i].yer }); }
  function boyut(a) {
    if (!liste.length || !MV.ctx) return; liste.forEach(D => yerlestir(D, a));
  }
  function yerlestir(D, a) {
    const kam = a.h / 2 / Math.tan(PI / 12), dar = a.w < 12.5, alt = MV.guvenli ? MV.guvenli.alt : a.y0, en = Math.min(1, a.w / 13.2), ayak = kis(alt - .6, a.y0 + .15 * en, a.y0 + 1.35), pay = Math.min(en, (a.h * .40 - (ayak - a.y0)) / 3.75) * MV.BOY.dino; // ayaklar alt şeride girebilir, yüzler hep üstünde
    const Y = D.Y, z = Y.z, d = (kam - z) / kam, s = Y.boy * pay * d; D.olcek = s * D.birim;
    const x = Y.yer * Math.min(a.w / 2 - Y.en * pay * .52, dar ? 9 : 5.6 + (a.w - 16) * .16);
    D.x0 = x * d; D.y0 = (ayak - (Y.in || 0) * pay) * d; D.g.position.set(D.x0 + D.kx, D.y0, z); D.g.scale.setScalar(D.olcek); D.d = d; D.boy = s;
    D.golge.position.set(D.x0 + D.kx, D.y0 + .02, z); D.golgeEn = Y.en * pay * d * .62;
  }

  /* ---------- bakış hedefi: gözler önce, sonra kafa, en son boyun ---------- */
  function hedefeBak(D, x, y, z, one) { // one: hedefi kameraya doğru çek ki yüz hep görünsün
    v0.set(x - D.bas.x, y - D.bas.y, Math.max(z - D.bas.z, 0) + one); const a = -(D.Y.don + D.s.dn.x), X = v0.x * cos(a) + v0.z * sin(a), Z = -v0.x * sin(a) + v0.z * cos(a);
    D.hy = kis(Math.atan2(X, Math.max(Z, .5)), -1.05, 1.05); D.hx = kis(Math.atan2(v0.y, Math.hypot(X, Z)), -.45, .95);
  }
  const istedi = D => { const i = MV.istek && MV.istek.simdi; return i && (i.dino === D.ad || i.dino === D) ? i : null; };
  function enYakin(D) {
    const L = MV.kesme && MV.kesme.canli; if (!L || !L.length) return null; let en = null, u = 1e9; const ist = istedi(D);
    for (let i = 0; i < L.length; i++) { const m = L[i]; if (m.y < MV.alan.y0 + 1) continue; let d = Math.hypot(m.x - D.x0, (m.y - D.bas.y) * .7); if (m === D.bakim) d -= 1.6; if (m.dev) d -= 9; if (ist && m.tur === ist.tur) d -= 20; if (d < u) { u = d; en = m; } } return en;
  }

  /* ---------- hoplama, yürüme (zıplaya zıplaya), iş verme ---------- */
  /* menü ve son ekranında: başın gerçek tepesi (ibik, kubbe, uzanma dahil) ile üstündeki düğmenin altı arasındaki boşluk (dünya birimi). Düğme yeri .15 sn'de bir okunur */
  function bosluk(D) {
    const mod = MV.durum.mod; if (mod !== 'menu' && mod !== 'son') return 9; const t = MV.zaman.gercek;
    if (!(abs(t - D.altT) < .15)) {
      D.altT = t; D.altY = 99; const B = document.querySelectorAll('#arayuz .' + mod + '.acik button'), x = MV.ekran(D.x0 / D.d, 0).x, yari = MV.ekran(D.boy / D.d * .3, 0).x - MV.ekran(0, 0).x;
      for (const b of B) { const q = b.getBoundingClientRect(), o = (q.left + q.right) / 2; if (abs(o - x) < b.offsetWidth / 2 + yari) D.altY = Math.min(D.altY, MV.dunya(0, (q.top + q.bottom) / 2 + b.offsetHeight / 2).y); } // düğme büyüyerek açılırken de son boyu sayılır
    }
    if (D.altY > 90) return 9; const m = D.sekil.find(o => o.isSkinnedMesh); if (!m) return .1;
    if (!D.ustN) { const p = m.geometry.attributes.position, L = []; for (let i = 0; i < p.count; i++) { m.getVertexPosition(i, v3); L.push([v3.applyMatrix4(m.matrixWorld).y, i]); } L.sort((a, b) => b[0] - a[0]); const u = D.boy * .16; D.ustN = L.filter((q, i) => q[0] > L[0][0] - u && i % 5 === 0).slice(0, 60).map(q => q[1]); } // en tepedeki noktalar bir kez seçilir
    let e = -99; for (const i of D.ustN) { m.getVertexPosition(i, v3); v3.applyMatrix4(m.matrixWorld); e = Math.max(e, v3.y / dz(v3.z)); } return (D.altY - e) * D.d - .36;
  }
  function hopla(D, k, spin) { if (D.yol || D.batar) return; if (D.hop) { D.hopSay = Math.min(2, D.hopSay + 1); return; } D.hop = 1; D.hopT = 0; D.hopG = k || 1; D.spin = spin ? 1 : 0; }
  function git(D, hedef, bit) { const u = abs(hedef - D.kx); D.kxH = hedef; D.yol = { n: Math.max(1, Math.ceil(u / 1.75)), vx: 0, bit, yon: Math.sign(hedef - D.kx) }; if (!D.hop) { D.hop = 1; D.hopT = 0; D.hopG = 1; } }
  const bos = D => D.hal === 'bos' && !D.gelen.length && !D.hop && !D.yol && !D.is && D.sevT < .2 && !D.gidiyor;
  function isVer(D, ad, es) {
    if (ad === 'dans') ad = 'dans_' + D.ad; if (ad === 'hop') { D.is = null; hopla(D, .7); return; } const T = HAR[ad]; if (!T || D.gidiyor && ad !== 'selam') return;
    D.is = ad; D.isS = 0; D.isN = 0; D.isL = T.L; D.yon = MV.rnd() < .5 ? -1 : 1; if (es !== undefined) D.es = es; else if (ad === 'bak' || ad === 'vay') { const i = liste.indexOf(D); D.es = i < 0 ? null : liste[i === 1 ? (MV.rnd() < .5 ? 0 : 2) : 1] || null; } else if (ad === 'aferin') D.es = null;
  }
  const coz = d => typeof d === 'string' ? el[d] || null : d;
  MV.dino.yap = MV.dino.tepki = (d, is) => { const f = D => { if (is === 'sevin') { D.sevT = 1.2; hopla(D, 1); } else isVer(D, is); }; if (d === '*') hepsi(.08, f); else { const D = coz(d); if (D) f(D); } };
  MV.dino.sevin = (d, guc = 1) => { const D = coz(d); if (!D) return; D.sevT = Math.max(D.sevT, .5 + .9 * guc); hopla(D, .6 + .5 * guc); };
  MV.dino.bas = d => { const D = coz(d); return D ? D.yer_ : null; };

  /* ---------- şaka yönetmeni: aynı anda TEK şaka. Kendi şakaları, birlikte gülme, aynı yöne bakma, burun değdirme ---------- */
  const S = { yon: 1, T: 5, bitis: 0, burun: 0, sahne: null, sonIs: '', n: 0 };
  function sakaYuru(dt) {
    const mod = MV.durum.mod; if (S.bitis > 0) S.bitis -= dt; if (S.sahne) return sahneYuru(dt);
    if (mod !== 'oyun' && mod !== 'menu' && mod !== 'son' || MV.dino.odak || gecis) return; S.T -= dt; if (S.T > 0 || S.bitis > 0) return;
    const B = liste.filter(D => bos(D) && !istedi(D)); if (!B.length) { S.T = .6; return; } const oyunda = mod === 'oyun', z = MV.rnd(); S.n++;
    if (B.length === liste.length && liste.length === 3) {
      if (S.sonIs !== 'burun' && S.n > 2 && MV.alan.w > 12.5 && z < (oyunda ? .13 : .2)) { const A = liste[MV.rnd() < .5 ? 0 : 2]; S.sahne = { A, B: liste[1], f: 0, t: 0 }; S.sonIs = 'burun'; S.T = say(9, 14); const e = Math.sign(A.x0 - liste[1].x0); isVer(liste[1], 'bak', A); A.is = null; git(A, liste[1].x0 / liste[1].d * A.d + e * A.boy * .92 - A.x0); return; }
    }
    if (B.length > 1 && S.sonIs !== 'merak' && z < .42) { S.yon = MV.rnd() < .5 ? -1 : 1; S.sahne = { f: 10, t: 0 }; S.sonIs = 'merak'; B.forEach(D => isVer(D, 'merak')); S.T = oyunda ? say(8, 13) : say(4, 7); return; }
    let D = B[MV.rnd() * B.length | 0]; if (D === S.sonD && B.length > 1) D = B[(B.indexOf(D) + 1) % B.length]; let ad = D.huy.saka[MV.rnd() * 3 | 0]; if (ad === 'uyku' && oyunda && D.bakim) ad = 'topuz'; S.sonD = D; S.sonIs = ad; isVer(D, ad); S.bitis = D.isL; S.T = D.isL + (oyunda ? say(5, 9) : say(2, 4));
    const K = liste.find(E => E !== D && bos(E) && abs(liste.indexOf(E) - liste.indexOf(D)) === 1); if (K && MV.rnd() < .6) K.bekleyen = { t: D.isL * .35, f: E => { if (bos(E)) isVer(E, 'bak', D); } }; // komşusu şakaya bakar, güler
  }
  function sahneYuru(dt) {
    const q = S.sahne; q.t += dt; S.bitis = .3;
    if (q.f >= 10) { if (q.f === 10 && q.t > 1.55) { q.f = 11; const A = liste.filter(bos).concat(liste.filter(D => D.is === 'merak')); A.forEach((D, i) => { isVer(D, 'kikir'); }); if (A.length) yayinla(null, 'kikir', 0, 0); } if (q.t > 3) S.sahne = null; return; }
    const A = q.A, B = q.B; if (A.gelen.length || B.gelen.length || MV.durum.mod === 'dev' || liste.indexOf(A) < 0 || liste.indexOf(B) < 0 || q.t > 9) { S.burun = 0; S.sahne = null; [A, B].forEach(D => { if (D.is === 'burun') D.is = null; }); if (!A.gidiyor && liste.indexOf(A) >= 0) eveDon(A); return; }
    if (q.f === 0 && !A.yol && !A.hop) { q.f = 1; q.t = 0; isVer(A, 'burun', B); isVer(B, 'burun', A); }
    if (q.f === 1) { // burunlar değene kadar yaklaş (ekranda ölç)
      const w = A.agiz.x / dz(A.agiz.z) - B.agiz.x / dz(B.agiz.z), e = Math.sign(A.x0 - B.x0); if (q.t > .55) A.kxH += kis((e * A.boy * .36 - w), -1, 1) * 2.4 * dt; if (q.t > 1.15) { if (!S.burun) { const x = (A.agiz.x / dz(A.agiz.z) + B.agiz.x / dz(B.agiz.z)) / 2, y = Math.max(A.yy + A.yr, B.yy + B.yr) + .2; if (MV.efekt && MV.efekt.kalp) MV.efekt.kalp(x, y); yayinla(A, 'burun', x, y); } S.burun += dt; }
      if (q.t > 2.5) { q.f = 2; q.t = 0; S.burun = 0; isVer(A, 'kikir'); isVer(B, 'kikir'); yayinla(A, 'kikir'); } }
    if (q.f === 2 && q.t > 1.4) { S.sahne = null; A.is = null; eveDon(A); }
  }
  function eveDon(D) { if (abs(D.kx) > .02) git(D, 0); else D.kxH = 0; }

  function kap(D, dl) { // ŞAP!
    const s = D.s; D.kap = .16; s.cene.v = -26; s.bx.v += 4.2; s.ez.v -= 2.6; s.yat.v += (dl.yon || 1) * 2.2; D.kisT = .27; D.hal = 'cigne'; D.halT = 0; D.dolu = Math.min(1, D.dolu + .75); D.yenen++; D.sabir = 0; D.is = null; D.isT = say(1.2, 2.4);
    MV.olay('kap', { dino: D.ad, tur: dl.tur, renk: dl.renk, x: D.agiz.x / dz(D.agiz.z), y: D.agiz.y / dz(D.agiz.z), yenen: D.yenen, istek: !!dl.istek });
    const i = liste.indexOf(D), K = liste[i === 1 ? (MV.rnd() < .5 ? 0 : 2) : 1]; if (K && K !== D && !S.sahne && MV.rnd() < .45 && bos(K) && !istedi(K)) { if (K.ad === 'igu') isVer(K, 'aferin', D); else { isVer(K, 'bak', D); if (MV.rnd() < .5) { K.sevT = .7; if (MV.rnd() < K.huy.hop) hopla(K, .5); } } } // komşusu adına sevinir
  }

  function yavruGuncelle(D, dt, t) {
    const s = D.s, H = D.huy, K = D.K, h = D.h, mod = MV.durum.mod, senlik = mod === 'kutlama'; let ilk = null, kalan = 9;
    for (const g of D.gelen) { const k = g.T * (1 - g.u); if (k < kalan) { kalan = k; ilk = g; } }
    D.faz += dt; D.halT += dt; D.kisT -= dt; D.sevT -= dt; D.sasT -= dt; D.kap = (D.kap || 0) - dt;
    h.cene = h.ez = h.kalk = h.yat = h.egim = h.saskin = h.dil = h.dilY = h.ekx = h.kafa = h.eky = h.tit = h.gyat = h.kLx = h.kLz = h.kRx = h.kRz = h.kyY = h.kyX = h.bd = h.ib = h.dn = h.nex = h.dik = h.one = h.tur = h.goz = h.gzx = h.gzy = 0; h.gulus = .5; h.yanak = D.dolu * .55; h.kuy = .35; h.bak = null; h.bakX = h.bakY = 0; if (H.kuyBas) h.kyX = H.kuyBas * (Math.sign(D.Y.don) || 1); let ceneF = 5, ceneZ = .55;
    const m = enYakin(D); D.bakim = m; const odak = MV.dino.odak, meyveVar = !!m || !!odak; if (meyveVar) h.gulus = .8; if (m && !ilk && D.hal === 'bos') D.sabir += dt; else if (!m) D.sabir = Math.max(0, D.sabir - dt);

    /* iş: boş zaman hareketi, şaka, dans */
    if (D.is) {
      const T = HAR[D.is]; D.isS += dt; const p = D.isS / D.isL; if (p >= 1 || ilk && kalan < H.acErken + .34) { if (T.dans) { D.sevT = Math.max(D.sevT, .5); if (p >= 1 && !D.hop) hopla(D, .9); } D.is = null; D.isT = say(H.bosAra[0], H.bosAra[1]); } else T.f(D, p, D.isS, h, birak1(p, .16, .82));
    } else if (!ilk && D.hal === 'bos' && !senlik && !D.gidiyor && !gecis && mod !== 'yumurta') {
      const ist = istedi(D); D.isT -= dt * (mod === 'oyun' ? 1 : .8);
      if (ist && mod === 'oyun') { D.istT -= dt; if (D.istT < 0 && !D.hop) { D.istT = say(1.4, 2.2); if (MV.rnd() < .7) isVer(D, 'iste'); else hopla(D, .6); } }
      else if (D.isT < 0 && !S.sahne) { D.isT = 2; isVer(D, mod === 'menu' && MV.rnd() < .4 ? 'selam' : H.isler[MV.rnd() * H.isler.length | 0]); if (D.is && HAR[D.is].saka) { if (S.bitis > 0) D.is = null; else S.bitis = D.isL; } }
      if (D.sabir > 2.2 && D.hop === 0 && !D.is && !ist) { D.sabir = say(-2, .3) / H.hop; if (MV.rnd() < .5) hopla(D, .55); else isVer(D, 'ayak'); } // sabırsız: "bana da!"
    }
    if (D.yol) { h.dn = (D.yol.yon * 1.15 - D.Y.don) * .8; h.gulus = 1; h.kuy = 1.3; }

    /* nereye bakıyor */
    if (ilk) hedefeBak(D, ilk.k.x, ilk.k.y, ilk.k.z, 3.2);
    else if (h.bakX || h.bakY) { D.hy = h.bakY - s.dn.x * .3; D.hx = h.bakX; }
    else if (h.bak === 'yok') { D.hx = 0; D.hy = -D.Y.don * .6; } // yüz yine Feza'ya yakın dursun
    else if (h.bak === 'yan') D.hx = D.hy = 0;
    else if (h.bak === 'es' && D.es) hedefeBak(D, D.es.bas.x, D.es.bas.y, D.es.bas.z, 3.4);
    else if (h.bak === 'feza') hedefeBak(D, D.bas.x * .35, D.bas.y + .9, 22, 6);
    else if (odak) { hedefeBak(D, odak.x, odak.y, odak.z || 0, 3); h.gulus = .9; h.kuy = 1; }
    else if (m) hedefeBak(D, m.x, m.y, m.z || 0, 5);
    else hedefeBak(D, D.bas.x * .35, D.bas.y + 1.2, 22, 6); // Feza'ya bak
    let dansCene = h.cene;

    /* dilim geliyor: hazırlık (çök) → uzan, ağzını kocaman aç */
    if (ilk && kalan < H.acErken + .24) {
      if (kalan > H.acErken) { h.ez = -.13; h.ekx = -.22; h.kafa = 0; h.cene = .06; h.saskin = .3; }
      else { const p = 1 - kalan / H.acErken; h.cene = H.ac; h.kalk = 1; h.ez = .055 + .03 * p; h.saskin = .35; h.gulus = .6; D.hx = kis(D.hx, .30, .62); D.hy = kis(D.hy, -.7, .7) * (1 - .6 * yum(.3, .8, p)); ceneF = 4.2; ceneZ = .5; h.kuy = .9; h.dil = .25; if (kalan < .045) { h.cene = 0; ceneF = 8; ceneZ = .7; s.cene.v = Math.min(s.cene.v, -13); } } // dilim içerideyken çene kapanmaya başlar
    } else if (D.hal === 'cigne') {
      const c = D.halT * H.cigHiz * PI, a = abs(sin(c)); h.yanak = D.dolu; h.cene = D.halT < .16 ? 0 : .01 + .12 * a * (1 - .35 * D.halT / H.cigne); h.dil = 0; ceneF = 9; ceneZ = .7; h.yat += .10 * sin(c) * (D.halT > .16 ? 1 : 0); h.ekx += -.05 + .06 * a; h.gulus = Math.max(h.gulus, .85); h.kuy = Math.max(h.kuy, .9); h.ez += .018 * cos(2 * c); h.eky += .04 * sin(c); D.hx = kis(D.hx, -.1, .3); D.hy *= .55;
      if (D.halT > H.cigne) { D.hal = 'yut'; D.halT = 0; }
    } else if (D.hal === 'yut') {
      const p = D.halT / .5; h.cene = Math.min(h.cene, .08); h.ekx += p < .45 ? .30 * sin(p / .45 * PI) : -.10 * sin((p - .45) / .55 * PI); h.yanak = (1 - yum(0, .35, p)) * D.dolu; h.gulus = Math.max(h.gulus, .7); D.hx = kis(D.hx, 0, .25); D.hy *= .6; h.kuy = Math.max(h.kuy, .6);
      if (D.halT > .5) { D.hal = 'bos'; D.dolu = 0; D.sevT = 1.15; if (!D.is) { if (MV.rnd() < H.hop) hopla(D, .8 + .3 * MV.rnd()); else isVer(D, MV.rnd() < .6 ? 'yalan' : 'silkin'); } }
    } else dansCene = 0;
    if (D.sevT > 0 && !D.is) { h.gulus = 1; h.kuy = 1.3; h.yat += .09 * sin(D.faz * 11); h.tit = .5; if (D.hal === 'bos' && !ilk) h.cene = Math.max(h.cene, .20 + .06 * sin(D.faz * 9)); }
    if (mod === 'dev' && D.hal === 'bos' && !ilk && !D.is) { h.gulus = 1; h.cene = Math.max(h.cene, .24 + .08 * sin(D.faz * 5)); h.kuy = 1.1; }
    if (D.sasT > 0 && !(D.is && HAR[D.is].dans)) { h.saskin = 1; if (!ilk && D.hal === 'bos') h.cene = Math.max(h.cene, .38); h.ekx += .06; }
    if (senlik) { // şölen dansı: sırayla hoplama, sağa sola sallanma, herkesin kendi süsü
      const v = t * 1.9 + liste.indexOf(D) * .33, f = v - Math.floor(v), T = HAR['dans_' + D.ad]; h.gulus = 1; h.kuy = 1.5; h.tit = .6; h.egim += .10 * sin(v * PI); h.yat += .14 * sin(v * PI + .6); h.kLz += .4 + .3 * sin(v * PI); h.kRz += .4 - .3 * sin(v * PI); h.ib += .5 + .5 * sin(v * PI); h.kyX += .5 * sin(v * PI); if (!ilk && D.hal === 'bos') h.cene = Math.max(h.cene, .34 + .12 * sin(v * 2 * PI));
      if (T && !D.is && !ilk && !S.sahne && S.bitis <= 0 && D.hal === 'bos' && !D.hop && D.dansNo !== S.senNo && S.senS === liste.indexOf(D)) { D.dansNo = S.senNo; S.senS++; isVer(D, 'dans'); S.bitis = D.isL * .8; }
      if (!D.is && f < .2 && Math.floor(v) !== D.vurus && !D.hop) { D.vurus = Math.floor(v); hopla(D, D.vurus % 2 ? .75 : 1.05, D.ad === 'stego' && D.vurus % 6 === 4); }
    }

    /* hoplama: çök → fırla → havada uza → yere bas, ezil. yol: zıplaya zıplaya yürüme */
    if (D.hop === 1) { D.hopT += dt; h.ez = -.20; h.ekx -= .12; if (D.hopT > (D.yol ? .09 : .13)) { D.hop = 2; D.vy = Math.min(D.yol ? 4.7 : H.hopHiz * D.hopG * .8, Math.max(D.yol ? 1.8 : .7, Math.sqrt(2 * G * Math.max(0, bosluk(D))))); D.vy0 = D.vy; s.ez.v += 4.5 * kis(D.vy / 3.6, .35, 1); if (D.yol) D.yol.vx = (D.kxH - D.kx) / D.yol.n / (2 * D.vy / G); } }
    if (D.hop === 2 && D.vy > 0 && D.y > -.1) D.vy = Math.min(D.vy, Math.sqrt(2 * G * Math.max(0, bosluk(D)))); // tepede düğme varsa yumuşakça alçalır
    if (D.hop === 2) { D.y += D.vy * dt; D.vy -= G * dt; if (D.yol) D.kx += D.yol.vx * dt; h.ez = .10 * kis(abs(D.vy) / 5, 0, 1);
      if (D.batar === 1) { if (D.y < -D.boy * 1.35) { D.batar = 2; D.hop = 0; D.vy = 0; D.g.visible = false; } }
      else if (D.y <= 0 && D.vy < 0) { s.ez.v = -Math.min(5, -D.vy * .85); s.bx.v -= 1.6; s.nx.v -= 1; MV.olay('zipla', { x: (D.x0 + D.kx) / D.d, guc: kis(-D.vy / 8, .2, 1), dino: D.ad }); D.y = 0; D.vy = 0; D.hop = 0; D.spin = 0; if (D.yol) { if (--D.yol.n > 0) { D.hop = 1; D.hopT = 0; } else { const b = D.yol.bit; D.yol = null; if (b) b(D); } } else if (D.hopSay > 0) { D.hopSay--; hopla(D, .85); } } }
    if (!D.yol) D.kx = MV.yak(D.kx, D.kxH, 9, dt); D.kz = MV.yak(D.kz || 0, D.yol && D.yol.arka ? -3.8 : 0, 7, dt); /* karşı kenara geçen, ortadakinin arkasından geçer */ const hava = D.hop === 2 && !D.batar ? kis(D.y / .35, 0, 1) : 0;

    if (!D.Y.yer && (mod === 'menu' || mod === 'son')) { h.ez = Math.min(h.ez, .02); h.kalk *= .4; if (K.ibik) { h.ib *= .15; h.ekx = kis(h.ekx, -.04, .03); h.kafa = Math.min(h.kafa, 0); D.hx = Math.max(D.hx, .10); } } // ortadaki, başının üstündeki düğmeye uzanmasın

    /* göz kırpma + küçük göz kaymaları */
    D.kirpT -= dt; if (ilk && kalan < .8) D.kirpT = Math.max(D.kirpT, .2); let kirp = 0; if (D.kirpT < .15) kirp = sin(PI * kis(1 - D.kirpT / .15, 0, 1)) > .35 ? 1 : 0; if (D.kirpT < 0) D.kirpT = MV.rnd() < .18 ? .3 : say(1.8, 4.6); if (D.kisT > 0 || D.hal === 'yut' && D.halT < .28) kirp = 1;
    if (s.cene.x > .3 || h.saskin > .7 || ilk && kalan < H.acErken) kirp = 0; if (h.goz && !ilk) kirp = 1; // ağız açıkken gözler hep açık (iş bilerek kapatmadıysa)
    D.goz = kis((D.goz || 0) + (kirp ? 1 : -1) * MV.ctx.dtGercek / .045, 0, 1); // yarı kapalı beklemez (kızgın okunur): 45 ms'de ya açık ya mutlu kapalı
    D.gozT -= dt; if (D.gozT < 0) { D.gozT = say(.5, 1.7); const b = ilk || meyveVar ? 0 : 1; D.gozx = say(-.07, .07) * b; D.gozy = say(-.16, .16) * b; }

    /* yaylar */
    const by = D.hy, bx = D.hx; yay(s.nx, bx * H.boyunPay, 1.9 * H.bakHiz, .62, dt); yay(s.ny, by * H.boyunPay, 1.7 * H.bakHiz, .6, dt); yay(s.bx, bx * (1 - H.boyunPay) + h.ekx - h.kafa, 2.9 * H.bakHiz, .55, dt); yay(s.by, by * (1 - H.boyunPay) + h.eky, 2.7 * H.bakHiz, .62, dt);
    yay(s.yat, h.yat, 2.6, .5, dt); yay(s.gyat, h.gyat, 3, .5, dt); yay(s.egim, h.egim, 2.2, .5, dt); yay(s.kalk, h.kalk, 2.8, .58, dt); yay(s.ez, h.ez, 3.6, .38, dt); yay(s.cene, h.cene, ceneF, ceneZ, dt); if (s.cene.x < 0) { s.cene.x = 0; s.cene.v *= -.18; }
    yay(s.yanak, h.yanak, 4.5, .4, dt); yay(s.gulus, h.gulus, 3, .8, dt); yay(s.saskin, h.saskin, 4, .7, dt); yay(s.dil, h.dil, 3.5, .6, dt); yay(s.kuy, h.kuy, 1.6, .8, dt); yay(s.sal, s.ny.x + s.egim.x * 2, 1.4, .3, dt);
    yay(s.kLx, h.kLx, 4.2, .5, dt); yay(s.kLz, h.kLz, 4.2, .5, dt); yay(s.kRx, h.kRx, 4.2, .5, dt); yay(s.kRz, h.kRz, 4.2, .5, dt); yay(s.kyY, h.kyY, 4.5, .55, dt); yay(s.kyX, h.kyX, 3, .5, dt); yay(s.bd, h.bd, 2, .7, dt); yay(s.ib, h.ib, 3.4, .4, dt); yay(s.dn, h.dn, 2, .72, dt); yay(s.nex, h.nex, 2.2, .7, dt); yay(s.dik, h.dik, 2.4, .6, dt); yay(s.one, h.one, 2.6, .65, dt);
    const gp = ilk || meyveVar ? .2 : 0, gx = kis(bx * (1 + gp) - s.bx.x - s.nx.x + D.gozx + h.gzx, -.30, .34), gy = kis(by * (1 + gp) - s.by.x - s.ny.x + D.gozy + h.gzy, -.42 * (H.gozSin || 1), .42 * (H.gozSin || 1)); yay(s.gx, gx, 7, .9, dt); yay(s.gy, gy, 7, .9, dt);

    /* gövde */
    const nef = sin(D.faz * (1.9 + .5 * (H.bakHiz - 1))), e = kis(s.ez.x, -.22, .2) * H.esnek + .012 * nef, sq = 1 / Math.sqrt(1 + e); D.ic.scale.set(sq, 1 + e, sq);
    const r = s.kalk.x * H.kalk + s.dik.x, zp = D.kutu.min.z * .28, Y = D.y / D.olcek; D.ic.rotation.set(-r, 0, s.egim.x); D.ic.position.set(0, Y - sin(r) * zp, zp * (1 - cos(r))); // arka ayaklar yerde kalsın
    if (h.tur) D.tur = h.tur; else { D.tur = (D.tur || 0) - 2 * PI * Math.round((D.tur || 0) / (2 * PI)); D.tur = MV.yak(D.tur, 0, 8, dt); } // dönüş yarıda kalırsa yumuşak toparlar
    const hv = D.hop === 2 ? kis((D.vy0 - D.vy) / (2 * D.vy0), 0, 1) : 0; D.g.rotation.y = D.Y.don + s.dn.x + D.tur + s.ny.x * .10 + (D.spin ? 2 * PI * yum(0, 1, hv) : 0); D.g.position.set(D.x0 + D.kx, D.y0, D.Y.z + s.one.x + D.kz);
    don(K.govde, -.02 * nef - s.nx.x * .10 + s.nex.x * .12, s.ny.x * .10, s.gyat.x); don(K.gogus, .025 * nef - s.nx.x * .14 + s.nex.x * .18, s.ny.x * .16, s.gyat.x * .5 - s.egim.x * .4);
    /* boyun + yutma dalgası */
    const n = D.boyun.length || 1, yp = D.hal === 'yut' ? kis(D.halT / .42, 0, 1) : -1; let ust = 1;
    for (let i = 0; i < D.boyun.length; i++) { const k = D.boyun[i], sw = n > 3 ? .035 * sin(D.faz * 1.3 - i * .55) : 0, dw = s.bd.x * (n > 3 ? .30 : .16) * sin(D.faz * 6.2 - i * 1.35); don(k, -s.nx.x * .76 / n + (n > 3 ? sw * .5 : 0) + s.nex.x * .8 / n, s.ny.x * .64 / n + sw, s.yat.x * .35 / n + dw);
      let b = 1; if (yp >= 0) { const w = (1 - yp) * (n + 1.4) - .7 - i; b = 1 + (n > 3 ? .20 : .07) * Math.exp(-w * w * 1.2); } k.b.scale.setScalar(b / ust); ust = b; }
    if (K.kafa) { don(K.kafa, -s.bx.x + r * .55 - s.nex.x * .55, s.by.x, s.yat.x - s.egim.x * .6 + s.bd.x * .10 * sin(D.faz * 6.2 - n * 1.1)); const by = 1 - .65 * e; K.kafa.b.scale.set((1 + .3 * e) / ust, by / ust, (1 + .3 * e) / ust); } // gövde ezilirken yüz az bozulur
    don(K.cene, Math.min(s.cene.x, 1), D.hal === 'cigne' ? .07 * sin(D.halT * H.cigHiz * PI) : 0, 0); don(K.ibik, Math.min(.5 * s.ib.x + kis((s.bx.x + s.nx.x) * .8, 0, .45), .62) - .04 * s.bx.v * .3, 0, 0);
    const dl = s.dil.x * D.boyutM; if (K.dil1) { don(K.dil1, -.12 * s.cene.x, 0, 0); kay(K.dil1, 0, 0, dl * .05); } if (K.dil2) { don(K.dil2, -.25 * s.dil.x, h.dilY * s.dil.x * 1.1, 0); kay(K.dil2, 0, dl * .004, dl * .05); }
    don(K.goz_L, -s.gx.x, s.gy.x, 0); don(K.goz_R, -s.gx.x, s.gy.x, 0);
    /* kollar, bacaklar */
    const kl = r * 1.0, hb = hava; don(K.kol_L, kl * .2 - hb * .55 + s.kLx.x - s.kalk.x * .25, 0, hb * .12 + s.kLz.x); don(K.kol_R, kl * .2 - hb * .45 + s.kRx.x - s.kalk.x * .25, 0, -hb * .12 - s.kRz.x);
    if (K.kol2_L) don(K.kol2_L, Math.min(0, s.kLx.x + .3) * .45, 0, 0); if (K.kol2_R) don(K.kol2_R, Math.min(0, s.kRx.x + .3) * .45, 0, 0);
    if (K.el_L) don(K.el_L, -s.kLx.x * .95, 0, -s.kLz.x * .8); if (K.el_R) don(K.el_R, -s.kRx.x * .95, 0, s.kRz.x * .8); // iguanodonun başparmağı hep dik dursun
    don(K.bacak_L, kl + hb * .5, 0, 0); don(K.bacak_R, kl + hb * .42, 0, 0);
    /* kuyruk: kökten uca geciken sallanma */
    const kn = D.kuyruk.length || 1, kw = s.kuy.x * H.kuyruk; D.kf = (D.kf || 0) + dt * (2.2 + 7.5 * kis(s.kuy.x, 0, 1.6)); for (let i = 0; i < D.kuyruk.length; i++) don(D.kuyruk[i], .05 * sin(D.faz * 1.7 - i * .5) + (e * .9 + kis(D.y, 0, 2) * .10) / kn * 2 - r * .6 / kn + s.kyY.x / kn * (1.25 - .5 * i / kn), (kw * .75 * sin(D.kf - i * 2.4 / kn) - s.sal.v * .05 + s.kyX.x) / kn * (1 + i / kn), 0);
    /* yaka/plaka titremesi */
    for (let i = 0; i < D.sus.length; i++) { const u = D.sus[i]; yay(u.s, h.tit * .10 * sin(D.faz * 27 + i * 1.7) - s.bx.v * .012 - s.ez.v * .03, u.f, .3, dt); const yk = u.yaka ? kis((s.bx.x + s.nx.x) * .5 + .15 * kis(Math.max(s.saskin.x, D.sevT > 0 ? 1 : 0), 0, 1), 0, .3) : 0; don(u.k, yay(u.y = u.y || { x: 0, v: 0 }, yk, 3, .6, dt) + kis(u.s.x, -.1, .1), 0, u.s.x * .4 * (i % 2 ? 1 : -1)); }
    /* şekiller */
    for (const o of D.sekil) { const d = o.morphTargetDictionary, a = o.morphTargetInfluences; if (d.kirp !== undefined) a[d.kirp] = D.goz < .5 ? D.goz * .4 : .6 + D.goz * .4; /* orta kapaklık (kızgın bakış) hiç görünmez */ if (d.gulus !== undefined) a[d.gulus] = kis(s.gulus.x, 0, 1) * (1 - (H.agizGul || .6) * kis(s.cene.x, 0, 1)); if (d.yanak !== undefined) a[d.yanak] = kis(s.yanak.x + (D.hal === 'cigne' ? .10 * sin(D.halT * H.cigHiz * 2 * PI) : 0), 0, 1.15); if (d.saskin !== undefined) a[d.saskin] = kis(s.saskin.x, 0, 1); }
    /* gölge: zıplayınca küçülür, açılır */
    const gy2 = Math.max(0, D.y), gk = 1 - .35 * kis(gy2 / 1.2, 0, 1); D.golge.visible = D.g.visible && D.y > -.3; D.golge.position.x = D.x0 + D.kx; D.golge.scale.set(D.golgeEn * gk * sq, 1, D.golgeEn * .95 * gk); D.golge.material.uniforms.uA.value = 1 - .55 * kis(gy2 / 1.2, 0, 1);
    /* ağız, baş ve yüz noktaları (dünya; yer_ ve yx/yy z=0 karşılığı) */
    D.g.updateMatrixWorld(true); if (D.agK) { D.agiz.copy(D.agK).applyMatrix4(D.agKb.matrixWorld); v1.copy(D.agC).applyMatrix4(D.agCb.matrixWorld); D.agiz.lerp(v1, .5); D.agKb.getWorldPosition(D.bas); v1.set(0, 0, 1).applyQuaternion(D.agKb.getWorldQuaternion(q0).multiply(D.kafaT)); D.on.copy(v1).multiplyScalar(.2); D.on.y += .12; D.on.z += 1; D.on.normalize(); } else { D.agiz.set(D.x0 + D.kx, D.y0 + D.boy * .7, D.Y.z + .6); D.bas.copy(D.agiz); }
    if (K.goz_L && K.goz_R) { K.goz_L.b.getWorldPosition(v1); K.goz_R.b.getWorldPosition(v2); const wl = dz(v1.z), wr = dz(v2.z); D.gl = D.gl || V(); D.gr = D.gr || V(); D.gl.set(v1.x / wl, v1.y / wl, v1.z); D.gr.set(v2.x / wr, v2.y / wr, v2.z); D.yx = (D.gl.x + D.gr.x) / 2; D.yy = (D.gl.y + D.gr.y) / 2; D.yr = 1.06 * D.boy / D.d / 3.72; const b = D.yer_, u = D.boy / D.d; b.x = D.yx; b.y = D.yy - .06 * u; b.r = .27 * u; b.ust = D.yy + .24 * u; }
  }

  /* ---------- dilimler ---------- */
  const havuz = [], ucan = [], dusen = []; let kareNo = 0; const isit = new THREE.Group();
  function dilimBos() { const g = new THREE.Group(), a = new THREE.Mesh(isit.geo, isit.mat), b = new THREE.Mesh(isit.geo, isit.kon); g.add(a, b); a.frustumCulled = b.frustumCulled = false; g.visible = false; MV.ctx.sahne.add(g); return { g, a, b, k: V(), p0: V(), v0: V(), w: V(), u: 0, T: 1, olc: { x: 0, v: 0 } }; }
  function sec(p) {
    let H = MV.istek && MV.istek.hedef && MV.istek.hedef(p.tur); if (typeof H === 'string') H = el[H]; sec.istek = !!(H && H.agK && !H.gidiyor);
    if (sec.istek) { let T = kis(.52 + Math.hypot(p.x - H.agiz.x, p.y - H.agiz.y) * .062, .72, 1.2); for (const g of H.gelen) { const k = g.T * (1 - g.u); if (abs(k - T) < .3) T = k + .3; } sec.T = T; return H; } // istenen dilim KESİN isteyene
 // en az yemiş, en boş, yakın yavru; varışlar arasında en az .5 sn
    let en = null, eu = 1e9, eT = 0; const bosluk = .52;
    for (const D of liste) {
      if (D.gidiyor || D.yol || D.gelen.length >= 2 || p.y < D.agiz.y - .5 || !D.agK) continue; const uz = Math.hypot(p.x - D.agiz.x, p.y - D.agiz.y); let T = kis(.52 + uz * .062, .72, 1.25);
      for (const g of D.gelen) { const k = g.T * (1 - g.u); if (abs(k - T) < bosluk) T = k + bosluk; } if (D.hal === 'cigne' && D.halT + T < .5) T = .5; if (T > 1.75) continue;
      let ara = 0; for (const E of liste) if (E !== D && (E.x0 - p.x) * (E.x0 - D.x0) < 0) ara += p.y < E.agiz.y + 3.2 ? 1.6 : .4; // alçaktan başka yavrunun önünden geçmek gerekiyorsa isteksiz
      const u = ara + D.yenen * 1.1 + D.gelen.length * 1.7 + uz * .16 + (D.hal === 'bos' ? 0 : .5) + (D.is && HAR[D.is].dans ? 2.6 : D.is && HAR[D.is].saka ? .6 : 0); if (u < eu) { eu = u; en = D; eT = T; }
    } if (en) { sec.T = eT; } return en;
  }
  function yakala(p, D) {
    const d = havuz.pop(); if (!d) return; const tn = p.tanim || (MV.meyve && MV.meyve.tanim && MV.meyve.tanim[p.tur]) || {}, dm = tn.dilim; p.kapildi = true; d.p = p; d.D = D; d.tur = p.tur; d.istek = sec.istek; d.renk = p.renk || tn.renk; d.u = 0; d.it = d.iy = 0; d.kk = 1; d.T = sec.T; d.don = false; d.erken = false; d.es = 0; d.r = p.r || 1; d.yon = p.x < D.agiz.x ? -1 : 1; d.yan = abs(p.x - D.agiz.x) > 1.2 && MV.alan.w > 12.5 ? d.yon : D.Y.yer ? -D.Y.yer : d.yon;
    d.p0.set(p.x, p.y, p.z || 0); d.k.copy(d.p0); d.v0.set(kis(p.vx || 0, -5, 5), kis(p.vy || 0, -3.5, 4), (p.vz || 0) * .3); d.w.copy(p.donme || v3.set(1.2, .8, 2 * -d.yon)); d.gs = p.grup ? p.grup.scale.x : 1;
    d.dm = dm; if (dm) { if (!dm.geo.attributes.dn) MV.yumusakN(dm.geo); if (!dm._r) { dm.geo.computeBoundingSphere(); dm._r = dm.geo.boundingSphere.radius || 1; } d.a.geometry = d.b.geometry = dm.geo; d.a.material = dm.mat; d.boy = .58 * MV.BOY.dilim / dm._r; } else d.boy = 0;
    D.gelen.push(d); ucan.push(d); MV.olay('dilim', { parca: p, dino: D.ad, tur: d.tur, renk: d.renk, x: p.x, y: p.y, sure: d.T, istek: d.istek });
  }
  function dilimGuncelle(d, dt) {
    /* yol: yukarıdan gelir, başın YANINDAN dolanır (gözlerin önünü kapatmaz), ağzın önünden içeri girer, dilin üstünde bir an durur, çene kapanır */
    const D = d.D; d.u = Math.min(1, d.u + dt / d.T); const u = d.u, UE = .93, q = Math.min(1, u / UE), T = d.T * UE, q2 = q * q, q3 = q2 * q, h0 = 2 * q3 - 3 * q2 + 1, h1 = q3 - 2 * q2 + q, h3 = q3 - q2, ol = D.boy / 3.2;
    d.k.copy(D.agiz).multiplyScalar(1 - h0).addScaledVector(d.p0, h0).addScaledVector(d.v0, h1 * T); d.k.x += d.yan * ol * (-h3 * T * 1.4 + 1.25 * 9.48 * q3 * (1 - q)); d.k.y += 2 * q * (1 - q) * (1 - q) + .9 * h3 * T * 1.5;
    d.k.addScaledVector(D.on, 1.35 * ol * yum(.2, .55, u) * (1 - yum(.76, UE, u)));
    /* yüzlerden kaçınma: hiçbir yavrunun gözünün önünden geçme; hedefin yanından dolan, ancak ağız hizasında içeri gir */
    const w = dz(d.k.z), rr = (d.don ? .5 : d.r * (d.kk || 1) * .9) / w; let it = 0, iy = 0, yakin = 9;
    for (const E of liste) { if (E.yr === undefined) continue; const X = d.k.x / w - E.yx, Y = d.k.y / w - E.yy, ic = E === D ? 1 - yum(.70, .90, u) : 1, R = (E.yr + rr) * (E === D ? ic : 1.25); yakin = Math.min(yakin, Math.hypot(X, Y) - E.yr - rr); if (E !== D) { if (abs(X) < R && Y > -R) iy = Math.max(iy, (Math.sqrt(R * R - X * X) - Y) * w); continue; } // başka yavrunun başının üstünden aş
      if (abs(Y) >= R) continue; const yn = d.yan, g = Math.sqrt(R * R - Y * Y) - X * yn; if (g > 0) it += yn * g * w; }
    const B = MV.istek && MV.istek.engel; if (B) { const X = d.k.x / w - B.x, Y = d.k.y / w - B.y, R = (B.r || .8) + rr + .12, sahibi = B.dino === D.ad || B.dino === D; if (sahibi && u < .5 && B.yan) d.yan = -B.yan; // istek baloncuğunun resmi hep görünsün: sahibine öteki yandan, başkasına üstünden
      if (abs(X) < R && abs(Y) < R) { if (sahibi) { const yn = d.yan, g = Math.sqrt(R * R - Y * Y) - X * yn; if (g > 0) it = yn > 0 ? Math.max(it, g * w) : Math.min(it, -g * w); } else iy = Math.max(iy, (Math.sqrt(R * R - X * X) - Y) * w); } }
    d.it = MV.yak(d.it, it, 16, dt); d.k.x += d.it; d.iy = MV.yak(d.iy, iy, 16, dt); d.k.y += d.iy;
    const a = MV.alan; d.k.x = kis(d.k.x, a.x0 + .5, a.x1 - .5);
    if (!d.don && yakin < 1.1) d.erken = true; const s = d.erken ? Math.min(d.es = d.es || u + .07, .26) : .26, p = d.p, son = yum(.52, .88, u), agizR = kis((D.agizEn || .12) * D.boy * .5, .24, .36);
    if (!d.don) { // yarım meyve küçülerek gelir
      const k = d.dm ? kar(1, .60 / d.r, yum(0, s, u)) : kar(1, agizR / d.r, yum(0, .9, u)); if (p.grup) { p.grup.position.copy(d.k); p.grup.scale.setScalar(d.gs * k); const w = d.w; d.kk = k; p.grup.rotateOnWorldAxis(v3.set(0, 0, 1), w.z * dt * .9); p.grup.rotateOnWorldAxis(v3.set(1, 0, 0), w.x * dt * .6); }
      p.x = d.k.x; p.y = d.k.y; p.z = d.k.z;
      if (d.dm && u > s) { d.don = true; if (p.grup) p.grup.visible = false; p.bitti = true; d.g.visible = true; d.olc.x = .7; d.olc.v = 9; d.aci = -d.yon * 1.1; d.g.rotation.set(0, 0, d.aci); MV.olay('dilimOldu', { x: d.k.x, y: d.k.y, renk: d.renk, tur: d.tur }); }
    }
    if (d.don) { yay(d.olc, 1, 4, .42, dt); const k = d.olc.x * kar(.58, agizR, son) / .58 * d.boy; d.g.position.copy(d.k); d.g.scale.setScalar(k * D.d); const q = (u - s) / (1 - s); d.g.rotation.set(-.35 * son, .25 * sin(u * 7) * (1 - son), d.aci * (1 - yum(0, .8, q)) + .12 * sin(u * 9)); }
    if (u >= 1) { birak(d); kap(D, d); return true; } return false;
  }
  function birak(d) { d.g.visible = false; if (d.p && !d.don) { d.p.bitti = true; if (d.p.grup) d.p.grup.visible = false; } d.p = null; const L = d.D.gelen, i = L.indexOf(d); if (i >= 0) L.splice(i, 1); havuz.push(d); }
  function temizle() { for (const d of ucan) birak(d); ucan.length = 0; for (const p of dusen) p.bitti = true; dusen.length = 0; for (const D of liste) { D.gelen.length = 0; D.yenen = 0; D.hal = 'bos'; D.dolu = 0; D.sabir = 0; if (D.is && HAR[D.is].dans) D.is = null; } S.T = Math.max(S.T, 3); }
  MV.dino.S = S; MV.dino.temizle = temizle; MV.dino.ucan = ucan; // (denetim için)


  /* ---------- sofra değişimi: eskisi el sallayıp hoplayarak çıkar, yenisi zıplayarak girer. Yükleme arka planda; hızlı art arda seçimde sonuncusu geçerli ---------- */
  let istenen = null, gecis = null; const bekleyenler = [];
  const bekle = f => new Promise(r => bekleyenler.push({ f, r }));
  const gecerli = L => { const o = []; (L || []).concat(liste.map(D => D.ad), 'stego', 'uzun', 'uc').forEach(a => { if (YAVRU[a] && o.indexOf(a) < 0 && o.length < 3) o.push(a); }); return o; };
  MV.dino.sofra = L => { istenen = gecerli(L); if (!gecis) gecis = (async () => { try { while (istenen) { const S_ = istenen; istenen = null; await uygula(S_); } } catch (e) { MV.hata(e, 'sofra'); } finally { gecis = null; } })(); return gecis; };
  MV.dino.yavru = async ad => { const gl = await modelAl(ad); if (!gl) return null; const g = new THREE.Group(); await nefes(); boyaTak(gl.scene); g.add(gl.scene); await nefes(); await hazirla(g); return { ad, grup: g, birak() { if (g.parent) g.parent.remove(g); bosalt(g); } }; };
  async function getir(ad) { const gl = await modelAl(ad); if (!gl) return null; if (MV.hazir) await nefes(); const D = sar(ad, gl); if (MV.hazir) { await nefes(); await hazirla(D.g); } return D; }
  function ekle(D, i) { yerVer(D, i); el[D.ad] = D; MV.ctx.sahne.add(D.g); MV.ctx.sahne.add(D.golge); yerlestir(D, MV.alan); }
  const disari = D => (MV.alan.w / 2 * D.d - abs(D.x0) + D.boy * .75) * D.Y.yer; // ekranın dışına kadar yan yol
  async function uygula(L) {
    if (L.every((a, i) => liste[i] && liste[i].ad === a)) return; S.sahne = null; S.burun = 0;
    const yeni = []; for (const a of L) if (!el[a]) { const D = await getir(a); if (D) yeni.push(D); } if (istenen) { yeni.forEach(D => bosaltD(D)); return; } // bu arada başka seçim yapıldı
    const bul = a => yeni.find(D => D.ad === a) || el[a], son = L.map(bul).filter(Boolean), giden = liste.filter(D => son.indexOf(D) < 0), canli = MV.durum.mod !== 'durdu' && MV.durum.mod !== 'dev'; if (son.length < 3) return;
    giden.forEach((D, i) => { D.is = null; if (canli) isVer(D, 'selam'); D.gidiyor = true; D.git_ = .85 + i * .12; cikan.push(D); });
    const eskiX = new Map(); liste.forEach(D => eskiX.set(D, D.x0 + D.kx)); if (!canli) giden.forEach(D => { D.batar = 2; });
    if (canli && giden.length) await bekle(() => giden.every(D => D.batar === 2 || D.git_ < -.45));
    liste.length = 0; son.forEach((D, i) => { const yeniMi = yeni.indexOf(D) >= 0; liste.push(D); if (yeniMi) ekle(D, i); else { const d0 = D.Y.yer; if (d0 !== YER[i].yer) { yerVer(D, i); D.kx = 0; yerlestir(D, MV.alan); if (canli) { D.kx = eskiX.get(D) - D.x0; D.is = null; git(D, 0); D.yol.arka = abs(d0 - YER[i].yer) > 1; } else D.kxH = 0; yerlestir(D, MV.alan); } } });
    if (canli) yeni.forEach((D, j) => { D.g.visible = D.golge.visible = false; D.bekleyen = { t: .05 + j * .22, f: E => { E.g.visible = true; yayinla(E, 'gel'); if (E.Y.yer) { E.kx = E.kxH = disari(E); git(E, 0, sevindir); } else { E.y = -E.boy * 1.25; E.hop = 2; E.vy = E.vy0 = Math.sqrt(2 * G * (E.boy * 1.25 + (MV.durum.mod === 'oyun' ? .9 : .2))); E.sevT = 1.4; } } }; });
    if (canli) await bekle(() => yeni.every(D => D.g.visible && !D.yol && D.y >= -.01 && !D.bekleyen) && liste.every(D => !D.yol)); MV.olay('sofra', { sofra: liste.map(D => D.ad) });
  }
  const sevindir = D => { D.sevT = 1.3; hopla(D, 1); };
  function bosaltD(D) { D.golge.material.dispose(); bosalt(D.kok); D.bitti = true; }
  function cikanYuru(dt, t) {
    for (let i = cikan.length - 1; i >= 0; i--) { const D = cikan[i]; if (D.batar !== 2) { D.git_ -= dt; if (D.git_ <= 0 && !D.cikti && !D.gelen.length && !D.hop) { D.cikti = true; D.is = null; yayinla(D, 'git'); if (D.Y.yer) git(D, disari(D), E => { E.batar = 2; }); else { D.batar = 1; D.hop = 1; D.hopT = 0; D.hopG = 1.1; } } yavruGuncelle(D, dt, t); } if (D.batar === 2 && !D.gelen.length) { cikan.splice(i, 1); birakD(D); } }
  }

  const hepsi = (k, f) => liste.forEach((D, i) => { if (!D.gidiyor && !(D.bekleyen && !D.g.visible)) D.bekleyen = { t: i * k, f }; });
  MV.ekle({
    ad: 'dino', sira: 60,
    async kur(ctx) {
      const L = gecerli(MV.kayit && MV.kayit.v.sofra); for (let i = 0; i < 3; i++) try { const D = await getir(L[i]); if (D) { ekle(D, liste.length); liste.push(D); } } catch (e) { MV.hata(e, 'dino ' + L[i]); }
      isit.geo = new THREE.SphereGeometry(.4, 8, 6); MV.yumusakN(isit.geo); isit.mat = MV.boya({ isl: .5 }); isit.kon = MV.kontur(5); for (let i = 0; i < 8; i++) havuz.push(dilimBos());
      const tn = MV.meyve && MV.meyve.tanim; if (tn) { isit.visible = false; ctx.sahne.add(isit); for (const k in tn) if (tn[k].dilim) isit.add(new THREE.Mesh(tn[k].dilim.geo, tn[k].dilim.mat)); } // açılışta ısıt: oyun sırasında derleme olmasın
    },
    boyut,
    guncelle(dt, t) {
      if (dt <= 0 || !liste.length) return; kareNo++; const L = MV.kesme && MV.kesme.parcalar;
      for (let i = bekleyenler.length - 1; i >= 0; i--) if (bekleyenler[i].f()) bekleyenler.splice(i, 1)[0].r();
      if (L) for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.kapildi || p.serbest || p.bitti) continue; if (p._no !== kareNo - 1) p._yas = 0; p._no = kareNo; p._yas += dt; if (p._yas > (p.yas0 || .34) && ((p.vy || 0) < 2.2 || p._yas > .7 || p.y < MV.alan.y0 + 6) && havuz.length) { const D = sec(p); if (D) yakala(p, D); } if (!p.kapildi && p._yas > .5 && p.grup) { p.kapildi = true; p.donme = p.donme || V(); dusen.push(p); } }
      for (const D of liste) { const b = D.bekleyen; if (b) { b.t -= dt; if (b.t <= 0) { D.bekleyen = null; b.f(D); } } if (D.g.visible) yavruGuncelle(D, dt, t); }
      cikanYuru(dt, t); sakaYuru(dt);
      for (let i = dusen.length - 1; i >= 0; i--) { // yetişilemeyen fazlası: yavruların ARKASINDAN çimin gerisine düşer, yüzleri örtmez
        const p = dusen[i], g = p.grup; p.vy -= (MV.kesme.G || 7) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = MV.yak(p.z || 0, -10.5, 5, dt); g.position.set(p.x * dz(p.z), p.y * dz(p.z), p.z); g.rotateOnWorldAxis(v3.set(0, 0, 1), 1.6 * dt);
        if (p.bitti || p.y < MV.alan.y0 - 1.5) { p.bitti = true; g.visible = false; dusen.splice(i, 1); } }
      for (let i = ucan.length - 1; i >= 0; i--) if (dilimGuncelle(ucan[i], dt)) ucan.splice(i, 1);
    }
  });
  /* ---------- olaylara tepkiler ---------- */
  MV.on('sofraSec', v => { if (v && v.sofra) MV.dino.sofra(v.sofra); });
  MV.on('seri', v => hepsi(.09, D => { D.sevT = 1.3; if (D.is && HAR[D.is].dans) return; if (D.ad === 'igu' && bos(D)) isVer(D, 'aferin'); hopla(D, v && v.n > 3 ? 1.15 : .95); }));
  MV.on('kes', v => { for (const D of liste) if (v.dev || abs(v.x - D.x0) < 3.2) { D.sasT = v.dev ? .35 : .22; if (v.dev && MV.rnd() < .4) hopla(D, .5); } });
  MV.on('devGeldi', () => { S.sahne = null; S.burun = 0; yayinla(null, 'vay', 0, 0); hepsi(.10, D => { if (D.kx) eveDon(D); D.s.ez.v -= 3; D.s.kalk.v += 3; isVer(D, 'vay'); }); });
  MV.on('devBitti', () => hepsi(.07, D => { D.sevT = 2; hopla(D, 1.2); }));
  MV.on('dustu', v => { const m = v && v.meyve; if (!m || S.bitis > 0 || S.sahne || MV.durum.mod !== 'oyun') return; for (const D of liste) if (abs(m.x - D.x0 / D.d) < 2.0 && bos(D) && !istedi(D) && (S.arka || -99) < MV.zaman.t - 12) { S.arka = MV.zaman.t; S.sonIs = 'arkaBak'; isVer(D, 'arkaBak'); D.yon = m.x < D.x0 / D.d ? -1 : 1; S.bitis = D.isL; S.T = Math.max(S.T, 5); break; } });
  MV.on('istek', v => { const D = v && coz(v.dino); if (D && !D.gelen.length && D.hal === 'bos') { isVer(D, 'iste'); D.istT = 1.5; } });
  MV.on('istekHavada', v => { const D = v && coz(v.dino); if (D && bos(D)) { D.sasT = .4; hopla(D, .6); } });
  MV.on('istekBitti', v => { const D = v && coz(v.dino); if (D && D.hal === 'bos' && !D.gelen.length) isVer(D, 'omuz'); });
  MV.on('istekOldu', v => { const D = v && coz(v.dino); if (!D) return; S.sahne = null; D.sevT = 0; D.bekleyen = { t: .22, f: E => { isVer(E, 'dans'); if (!E.is) return; S.bitis = E.isL; S.T = Math.max(S.T, E.isL + 4); yayinla(E, 'dans'); for (const K of liste) if (K !== E && bos(K)) { isVer(K, K.ad === 'igu' ? 'aferin' : 'bak', E); K.sevT = 1; } } }; });
  MV.on('mod', v => { if (v.mod === 'kutlama') { S.senNo = (S.senNo || 0) + 1; S.senS = 0; S.bitis = 1.2; } if (v.mod === 'menu') hepsi(.35, D => isVer(D, 'selam')); if (v.mod === 'son') hepsi(.3, D => { D.sevT = 1.5; isVer(D, 'selam'); }); if (v.mod === 'oyun' && v.once !== 'durdu') hepsi(.1, D => { D.sevT = .8; hopla(D, .8); }); });
  MV.on('hazir', () => { if (MV.durum.mod === 'menu') hepsi(.35, D => isVer(D, 'selam')); });
  MV.on('basla', temizle); MV.on('tekrar', temizle); MV.on('menu', temizle);
})();
