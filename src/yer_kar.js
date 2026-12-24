/* Yer: karlı tepe. Düz katmanlar: vadi (tepeler, uzak çamlar), kar taneleri, öndeki kar kümeleri + gerçek hacimli çamlar, ev, duman (MV.boya) + kızaklı penguen ile kardan adam (sus_kar.js). Sahibi: kar ajanı.
   Her şey düz renkli üçgen; şekiller açılışta ya da ekran dönünce kurulur, oyun sırasında yalnız birkaç uniform değişir. Gök, gökkuşağı, bulut: arkaplan.js (palet).
   Şaka: penguen kızakla geçer, kardan adam şapkasını kaldırıp selam verir. */
(function () {
  'use strict';
  const PI = Math.PI, kis = MV.kis, yum = MV.yum, yak = MV.yak, H = s => { const n = parseInt(s, 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const kar3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const UZ = '6f7cc4', YK = '4d4f9b', MU = '2b1540';                                          // çizgi rengi: uzakta yumuşak mavi-mor, önde mürekkep

  /* ---------- çizim yardımcıları ---------- */
  const daire = (x, y, rx, ry, n, a) => { const L = [], c = Math.cos(a || 0), s = Math.sin(a || 0); for (let i = 0; i < n; i++) { const q = i / n * 2 * PI, u = Math.cos(q) * rx, v = Math.sin(q) * (ry || rx); L.push([x + u * c - v * s, y + u * s + v * c]); } return L; };
  function egri(P, k) { // kapalı yumuşak eğri; [x, y, 1] = sivri köşe
    const L = [], n = P.length; k = k || 6;
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], t1 = b[2] ? [0, 0] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], t2 = c[2] ? [0, 0] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
      for (let j = 0; j < k; j++) { const t = j / k, u = t * t, v = u * t, h1 = 2 * v - 3 * u + 1, h2 = v - 2 * u + t, h3 = 3 * u - 2 * v, h4 = v - u; L.push([b[0] * h1 + t1[0] * h2 + c[0] * h3 + t2[0] * h4, b[1] * h1 + t1[1] * h2 + c[1] * h3 + t2[1] * h4]); } }
    return L;
  }
  const alan2 = L => { let a = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
  function disa(L, e) { const n = L.length, y = alan2(L) > 0 ? 1 : -1, C = []; for (let i = 0; i < n; i++) { const a = L[(i + n - 1) % n], b = L[i], c = L[(i + 1) % n]; let x1 = b[1] - a[1], y1 = a[0] - b[0], x2 = c[1] - b[1], y2 = b[0] - c[0]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; let nx = x1 + x2, ny = y1 + y2; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const m = e * y / Math.max(.55, nx * x1 + ny * y1); C.push([b[0] + nx * m, b[1] + ny * m]); } return C; }
  const dik = (y0, a, y1, b) => { a = H(a); b = H(b); return (x, y) => kar3(a, b, kis((y - y0) / (y1 - y0), 0, 1)); };              // dikey geçiş
  const yan = (x0, a, x1, b) => { a = H(a); b = H(b); return (x) => kar3(a, b, kis((x - x0) / (x1 - x0), 0, 1)); };
  const duz = a => { a = H(a); return () => a; };
  class Ag {
    constructor(derin) { this.P = []; this.C = []; this.A = []; this.B = []; this.I = []; this.g = 0; this.kay = .5; this.sal = 0; this.sy0 = 0; this.faz = 0; this.al = 1; this.goz = 0; this.isik = 0; this.derin = derin; this.z = 0; this.yer(); }
    yer(x, y, s, a, ters) { this.x = x || 0; this.y = y || 0; this.s = s === undefined ? 1 : s; this.c = Math.cos(a || 0); this.si = Math.sin(a || 0); this.f = ters ? -1 : 1; return this; }
    nok(x, y, c, al) { const u = x * this.s * this.f, v = y * this.s, X = this.x + u * this.c - v * this.si, Y = this.y + u * this.si + v * this.c; this.P.push(X, Y, this.z); this.C.push(c[0], c[1], c[2], al === undefined ? this.al : al); this.A.push(this.g, this.kay, this.sal ? this.sal * Math.pow(Math.max(0, Y - this.sy0), 1.5) : 0, this.faz); this.B.push(this.goz, this.isik); return this.P.length / 3 - 1; }
    boya(L, r) { if (this.derin) this.z += .0012; const F = THREE.ShapeUtils.triangulateShape(L.map(p => new THREE.Vector2(p[0], p[1])), []), o = L.map(p => this.nok(p[0], p[1], r(p[0], p[1]))); F.forEach(t => this.I.push(o[t[0]], o[t[1]], o[t[2]])); return this; }
    murekkep(L, e, renk) { return this.boya(disa(L, e / this.s), duz(renk)); }
    sekil(L, r, e, renk) { if (e) this.murekkep(L, e, renk); return this.boya(L, r); }
    isima(x, y, rx, ry, renk, a, n) { const c = H(renk), m = this.nok(x, y, c, a); n = n || (MV.pc ? 24 : 12); const o = daire(x, y, rx, ry, n).map(p => this.nok(p[0], p[1], c, 0)), k = daire(x, y, rx * .5, ry * .5, n).map(p => this.nok(p[0], p[1], c, a * .42)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.I.push(m, k[i], k[j], k[i], o[i], k[j], k[j], o[i], o[j]); } return this; } // yumuşak leke
    cizgi(L, e, renk, uc) { const n = L.length, S = [], T = []; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = e * .5 * (uc ? Math.sin(PI * (.12 + .76 * i / (n - 1))) : 1); S.push([L[i][0] - dy / l * k, L[i][1] + dx / l * k]); T.unshift([L[i][0] + dy / l * k, L[i][1] - dx / l * k]); } return this.boya(T.concat(S), duz(renk)); }
    geo() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('aC', F(this.C, 4)); g.setAttribute('aA', F(this.A, 4)); g.setAttribute('aB', F(this.B, 2)); g.setIndex(this.I); return g; }
  }
  const yay = (x, y, rx, ry, a, b, n) => { const L = []; for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n; L.push([x + Math.cos(q) * rx, y + Math.sin(q) * ry]); } return L; };
  const hilal = (x, y, rx, ry, a, b, d, n) => { n = n || 12; const L = yay(x, y, rx, ry, a, b, n); for (let i = n; i >= 0; i--) { const t = i / n, q = a + (b - a) * t, k = 1 - d * Math.sin(PI * t); L.push([x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k]); } L.splice(n + 1, 1); L.pop(); return L; }; // kenarda gölge ayı

  /* ---------- sırt eğrileri (y: ekranın dibinden) ---------- */
  const tumsek = (x, T, taban) => { let s = 0; for (const [m, h, w] of T) { const d = (x - m) / w; s += Math.pow(h * Math.exp(-d * d), 3); } return taban + Math.cbrt(s); }; // yuvarlak tepeler, aralarında yumuşak vadi
  const T1 = [[-16, 1.25, 2.6], [-11.2, .95, 2.3], [-6.6, 1.45, 2.3], [-2.2, .85, 1.9], [2.6, 1.15, 2.1], [7.2, 1.55, 2.4], [11.8, 1.0, 2.2], [16.2, 1.35, 2.6]];
  const T2 = [[-14.5, .8, 2.8], [-9.2, .75, 2.5], [-4.2, .95, 2.4], [.4, .55, 2.0], [4.4, .95, 2.3], [9.4, .8, 2.6], [14.6, .9, 2.8]];
  const uzak = x => tumsek(x, T1, 3.55), orta = x => tumsek(x, T2, 3.02), tepe = x => 2.86 + .26 * Math.sin(x * .46 + 2.35) + .09 * Math.sin(x * .93 + .6) + .02 * Math.abs(x), cayir = x => 1.92 + .16 * Math.sin(x * .33 + 2.2) + .05 * Math.sin(x * .8); // zemin sırtı her yerde aynı (arkaplan.js)

  /* ---------- parçalar ---------- */
  function cam(k, x, y, b, o) { // kar şapkalı çam: b boy; o: {yumusak: uzaktaki sade hâli, faz}
    const uz = o.uzak, ink = uz ? .018 : .034, cz = uz ? '8ea6d8' : YK, n = uz ? 2 : 3, y1 = uz ? 'a9cfdc' : '86cdbd', y2 = uz ? '8fbad3' : '4f9fa6', ykoyu = uz ? '7fabcb' : '3f8397';
    k.yer(x, y, b); k.sal = uz ? 0 : .020; k.sy0 = y; k.faz = o.faz || 0;
    if (!uz) k.sekil([[-.05, -.03], [.05, -.03], [.04, .16], [-.04, .16]], yan(-.05, 'b98a78', .05, '8d6478'), ink, cz);
    for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1), a = uz ? .06 + .36 * i : .10 + .245 * i, w = (uz ? .30 : .355) * (1 - .42 * t), h = (uz ? .60 : .50) * (1 - .08 * t), u = a + h;
      const D = egri([[0, u, 1], [w * .42, a + h * .42], [w, a + .035], [w * .80, a - .02], [w * .42, a + .012], [0, a - .03], [-w * .42, a + .012], [-w * .80, a - .02], [-w, a + .035], [-w * .42, a + h * .42]], MV.pc ? 5 : 2);
      k.sekil(D, yan(-w, y1, w * .9, y2), ink, cz);
      if (!uz) k.boya(egri([[w * .10, a + h * .52], [w * .50, a + h * .30], [w * .93, a + .035], [w * .78, a - .008], [w * .42, a + .018], [w * .16, a - .008], [w * .34, a + h * .22]], 5), duz(ykoyu));          // sağ yan gölge
      const s = .40, K = egri([[0, u, 1], [w * .30, a + h * .56], [w * .66, a + h * .27], [w * .52, a + h * .20], [w * .30, a + h * .33], [w * .08, a + h * .20], [-w * .16, a + h * .34], [-w * .42, a + h * .17], [-w * .74, a + h * .22], [-w * .34, a + h * .54]], MV.pc ? 5 : 2);
      k.boya(K, uz ? duz('f3f7ff') : yan(-w * .3, 'ffffff', w * .5, 'dbe7ff'));
      if (!uz) k.boya(egri([[w * .06, a + h * .80], [w * .30, a + h * .54], [w * .66, a + h * .27], [w * .52, a + h * .20], [w * .34, a + h * .32], [w * .26, a + h * .46]], 4), duz('bcd0f7'));
    }
    k.yer(); k.sal = 0;
  }
  /* ---------- vadi: hepsi tek ağ, arkadan öne sırayla ---------- */
  function* vadiKur(a, oy) {
    const k = new Ag(), rnd = MV.rasgele(31), y0 = a.y0, W = a.w / 2, X = W + 1.6, F = f => x => y0 + f(x) * oy;
    const sirt = (f, renk, der, kay, pembe) => { // aydınlık kenar → gövde → mavi gölge
      k.kay = kay; const N = MV.pc ? 200 : 52, R = renk.map(H), PB = H('fff1ee'); let on = null;
      for (let i = 0; i <= N; i++) { const x = -X + 2 * X * i / N, y = f(x), eg = (f(x + .06) - f(x - .06)) / .12, is = kis(.45 + eg * 1.15, 0, 1), s = der.map((d, j) => { let c = R[Math.min(j, R.length - 1)]; c = kar3(c, PB, is * pembe * [1, 1, .55, .2, 0, 0][j]); c = kar3(c, H('9db4ec'), (1 - is) * pembe * [.0, .22, .28, .12, 0, 0][j]); return k.nok(x, Math.max(y - d * oy, y0 - .6), c); });
        if (on) for (let j = 0; j < s.length - 1; j++) k.I.push(on[j], on[j + 1], s[j], s[j], on[j + 1], s[j + 1]); on = s; } };
    const fu = F(uzak), fo = F(orta), ft = F(tepe), fc = F(cayir), gx = Math.min(2.85, W * .43), b = kis(a.w / 13.5, .80, 1.08) * Math.min(1.15, Math.sqrt(oy)); // gx: yavruların arasındaki boşluğun ortası
    sirt(fu, ['dde8fe', 'cddcfb', 'bcd0f8', 'c2d3f9', 'd0dafa', 'd9def8'], [0, .05, .30, .8, 1.7, 3.6], .20, .55);
    k.kay = .32; yield; const ns = MV.pc ? 18 : 12; for (let i = 0; i < ns; i++) { const x = -13.5 + 27 * (i + rnd() * .8) / ns; if (Math.abs(x) < X && Math.abs(x - gx - .1) > 1.0) cam(k, x, fo(x) - .05, (.34 + .30 * rnd()) * b, { uzak: 1 }); }
    sirt(fo, ['f6faff', 'eaf2ff', 'd8e6fd', 'c3d7fa', 'b8cdf7', 'b8cdf7'], [0, .035, .28, .75, 1.5, 3.2], .32, .6);
    [-4.55, 1.25, 5.5, -9.2, 9.0].forEach((x, i) => { if (Math.abs(x) < X) cam(k, x, fo(x) - .34 * oy, [.72, .58, .70, .7, .66][i] * b, { uzak: 1 }); }); k.isik = 1; k.isima(gx + .05, fo(gx + .1) - .24 * oy, 1.15 * b, .20 * b, 'ffd9a0', .75); k.isik = 0; yield;
    sirt(ft, ['ffffff', 'f8fbff', 'e9f1ff', 'd0dffb', 'b9cff8', 'b2c9f6'], [0, .035, .26, .62, 1.2, 2.6], .48, .55);
    const L = [[-W + .35, 2.15], [-W + 1.45, 1.55], [-W * .60 - .2, 1.15], [W * .58 + .2, 1.2], [W - 1.35, 1.65], [W - .30, 2.25]].map(q => [q[0], ft(q[0]) - (.10 + .16 * q[1]) * oy, q[1] * b, 1]); if (a.w > 19) [[-W * .5 - .1, 1.5], [W * .5 + .1, 1.35], [-W + 2.6, 1.25], [W - 2.5, 1.2]].forEach(q => L.push([q[0], ft(q[0]) - (.10 + .16 * q[1]) * oy, q[1] * b, 1]));
    L.forEach(([x, y, h]) => { k.yer(); k.isima(x + .12 * h, y, .42 * h, .075 * h, '8fabea', .6); }); yield; // çamlar gerçek hacimli: susKur
    const ka = { x: -gx + .58 * b, y: ft(-gx + .58 * b) - .74 * oy, b: 1.12 * b };
    k.kay = .70; sirt(fc, ['ffffff', 'fbfdff', 'f1f6ff', 'e4edfe', 'd5e2fc', 'c6d7f9'], [0, .03, .30, .8, 1.4, 2.3], .70, .30);
    for (let i = 0; i < 9; i++) { const x = -gx + .50 * b + (i % 2 ? .085 : -.085) + .10 * Math.sin(i * .7) + i * .10, y = fc(x) - (.12 + i * .125) * oy; k.boya(daire(x, y, .045 + .004 * i, .024 + .002 * i, 10), duz('b3c9f4')); } // minik ayak izleri
    [[-.80, .75, 1.1], [-.24, 1.15, .9], [.32, .62, 1.0], [.80, 1.0, 1.2], [.10, .42, .7]].forEach(([u, d, r]) => { const x = u * W, y = fc(x) - d * oy; k.cizgi(yay(x, y - .08, .55 * r, .13 * r, PI * .86, PI * .12, 12), .040, 'c3d5f7', 1); k.isima(x - .05, y + .0, .5 * r, .08 * r, 'ffffff', .8, 16); });  // küçük kar tümsekleri
    for (let i = 0; i < 16; i++) { const x = (-1 + 2 * (i + rnd()) / 16) * W, y = i % 3 ? fc(x) - (.15 + .9 * rnd()) * oy : ft(x) - (.12 + .4 * rnd()) * oy, r = .055 + .035 * rnd(); k.goz = rnd() * 6.2 + .1; k.boya([[0, r * 1.5], [-r * .22, r * .22], [-r, 0], [-r * .22, -r * .22], [0, -r * 1.5], [r * .22, -r * .22], [r, 0], [r * .22, r * .22]].map(p => [p[0] + x, p[1] + y]), duz(i % 2 ? 'ffffff' : '9fc4ff')); } k.goz = 0; // kar pırıltısı
    return { geo: k.geo(), cam: L, ev: [gx + .1, fo(gx + .1) - .20 * oy, 1.02 * b], ka, ft, fo, b, gx, oy, a };
  }

  /* ---------- önde kar kümeleri, donmuş otlar, kırmızı yemişli dal (z=2; y: ekran dibinden) ---------- */
  function onKur(a, oy) {
    const k = new Ag(true), rnd = MV.rasgele(47), cz = a.h / 2 / Math.tan(PI / 12), W = a.w / 2 * (1 - 2 / cz), ik = .036, C = MU; k.kay = 1;
    const ot = (x, y, b, n) => { for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * .30 + (rnd() - .5) * .12, L = b * (1 - .28 * Math.abs(i - (n - 1) / 2) + .1 * rnd()), w = .062 * Math.sqrt(b / .7); k.sal = .10; k.sy0 = y; k.faz = x * .8 + i * .3;
        const M = t => [x + (i - (n - 1) / 2) * .055 + Math.sin(e) * L * t * (1 + .5 * t), y + Math.cos(e * t) * L * t], S = [], T = []; for (let j = 0; j <= 7; j++) { const t = j / 7, p = M(t), q = M(t + .02), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), g = w * Math.pow(Math.sin(PI * Math.pow(.14 + .86 * t, .7)), .8) * (j === 7 ? 0 : 1); S.push([p[0] + dy / l * g, p[1] - dx / l * g]); if (j < 7) T.unshift([p[0] - dy / l * g, p[1] + dx / l * g]); }
        k.sekil(S.concat(T), dik(y + L * .1, '5fb0b4', y + L * .85, 'eafaff'), ik, C); } k.sal = 0; };
    const kume = (x, y, w, h, t) => { // yumuşak kar yığını: üstte ışık, altta mavi gölge
      const P = egri([[x - w, y - .5, 1], [x - w * .97, y - .02], [x - w * .72, y + h * .52], [x - w * .36, y + h * (.92 - .1 * t)], [x + w * .05, y + h], [x + w * .42, y + h * (.80 + .1 * t)], [x + w * .76, y + h * .44], [x + w * .97, y - .04], [x + w, y - .5, 1]], MV.pc ? 7 : 4);
      k.sekil(P, dik(y - .1, 'c3d6fa', y + h * .8, 'ffffff'), ik, C);
      k.boya(egri([[x + w * .20, y + h * .86], [x + w * .44, y + h * .74], [x + w * .74, y + h * .40], [x + w * .93, y - .04], [x + w * .93, y - .3], [x + w * .55, y - .2], [x + w * .52, y + h * .24], [x + w * .36, y + h * .60]], MV.pc ? 6 : 3), duz('b4caf6')); };
    const X = W + .9, sira = []; let x = -X; while (x < X) { const w = 1.0 + .75 * rnd(); sira.push([x + w * .6, w]); x += w * 1.22; }
    const yuk = x => { const t = Math.min(Math.abs(x) / W, 1.1); return .45 + .52 * t * t * t * t; };
    sira.forEach(([x], i) => { if ((i % 2 === 0 || Math.abs(x) > W * .82) && Math.abs(x + .3) > 1.1) ot(x + .3, yuk(x) * .55, (.55 + .22 * rnd()) * (1 + .35 * Math.min(1, Math.abs(x) / W)), 3 + (i % 3 === 0 ? 1 : 0)); });
    /* sağ köşe: yemişli dal */
    const dal = (bx, by, s, ters) => { k.yer(bx, by, s, 0, ters); k.sal = .045; k.sy0 = by; k.faz = bx; const D = [[.30, -.4], [.16, .25], [-.06, .82], [-.36, 1.28]], D2 = [[.03, .62], [.26, .96], [.34, 1.38]];
      const kal = (L, e) => { const Q = []; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < 5; j++) { const t = j / 5; Q.push([L[i][0] + (L[i + 1][0] - L[i][0]) * t, L[i][1] + (L[i + 1][1] - L[i][1]) * t]); } Q.push(L[L.length - 1]); k.cizgi(Q, e + ik * 2 / s, C); k.cizgi(Q, e, '9a6a5c'); };
      kal(D2, .06); kal(D, .085);
      const yap = (x, y, r, a) => { const c = Math.cos(a), n = Math.sin(a), T = p => [x + p[0] * r * c - p[1] * r * n, y + p[0] * r * n + p[1] * r * c], L = egri([[0, 0, 1], [.16, .17], [.34, .12, 1], [.52, .26], [.72, .12, 1], [.84, .11], [1.06, 0, 1], [.84, -.11], [.72, -.12, 1], [.52, -.26], [.34, -.12, 1], [.16, -.17]], MV.pc ? 4 : 2).map(T); k.sekil(L, dik(y - r * .4, '2f8f78', y + r * .8, '6fd08c'), ik / 1, C); k.cizgi([[.08, 0], [.5, .02], [.9, 0]].map(T), .022, '237064', 1); };
      yap(.02, .74, .52, 2.75); yap(.20, .86, .50, .42); yap(-.30, 1.20, .50, 1.95); yap(-.28, 1.16, .46, 3.35); yap(.33, 1.32, .46, 1.05); yap(.31, 1.24, .42, 2.35);
      [[-.10, .92], [.05, 1.00], [.10, .80], [-.33, 1.20], [-.20, 1.27], [.32, 1.30]].forEach(([x, y]) => { k.sekil(daire(x, y, .072, .072, 14), dik(y - .07, 'd92c58', y + .06, 'ff5f7c'), ik * .85, C); k.boya(daire(x - .024, y + .026, .018, .018, 8), duz('ffffff')); });
      k.sekil(egri([[-.52, 1.30], [-.44, 1.42], [-.30, 1.44], [-.17, 1.38], [-.13, 1.30], [-.24, 1.33], [-.34, 1.29], [-.43, 1.33]], 5), dik(1.28, 'cfdefb', 1.40, 'ffffff'), ik * .85, C); k.sekil(egri([[.10, 1.02], [.20, 1.11], [.34, 1.12], [.46, 1.05], [.36, 1.03], [.25, 1.05], [.18, .99]], 5), dik(.99, 'cfdefb', 1.08, 'ffffff'), ik * .85, C);
      k.yer(); k.sal = 0; };
    const dk = yum(.6, 1.8, a.w / 2 - 7.6 - (a.w - 16) * .16), db = MV.kar(a.w < 12.5 ? .60 : .78, 1.05, dk); dal(W - MV.kar(.16, .62, dk), .40, db, false); // dk: sağdaki yavrunun yanında boş yer varsa içeride ve iri, yoksa en kenarda
    sira.map((q, i) => [q, i % 2 ? .78 : 1.06]).sort((p, q) => q[1] - p[1]).forEach(([[x, w], h]) => kume(x, 0, w, yuk(x) * (h + .12 * rnd()), rnd())); // en önde kümeler
    return k.geo();
  }

  /* ---------- gölgelendiriciler ---------- */
  const v4 = (a, b, c, d) => new THREE.Vector4(a || 0, b || 0, c || 0, d || 0);
  const u = { uT: { value: 0 }, uKay: { value: new THREE.Vector2() }, uTon: { value: new THREE.Vector3(1, 1, 1) }, uIsik: { value: .8 }, uDalga: { value: [v4(0, 99), v4(0, 99), v4(0, 99), v4(0, 99)] }, uAlt: { value: -6 }, uAlan: { value: v4(16, 12, -6, 6) }, uRuz: { value: 0 }, uSal: { value: 1 } };
  const KARIS = { blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }; // transparent:false kalır: meyvelerden ÖNCE çizilsin
  const TITRE = 'vec3 dit(){ return vec3((fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.); }\n';
  const gerec = (v, f, ek) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, u), vertexShader: v, fragmentShader: 'precision highp float;\n' + TITRE + f, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }, ek));
  const VADI = () => gerec(`attribute vec4 aC,aA; attribute vec2 aB; uniform vec2 uKay; uniform vec3 uTon; uniform float uT,uIsik,uSal; varying vec4 vC;
    void main(){ vec2 p=position.xy;
      p.x+=aA.z*uSal*(sin(uT*1.05+aA.w)+.4*sin(uT*2.3+aA.w*1.7)); p+=uKay*aA.y;
      float k=aB.x>.05?pow(max(0.,sin(uT*.9+aB.x)),6.):1.; vC=vec4(aC.rgb*mix(uTon,vec3(1.),aB.y),aC.a*k*mix(1.,uIsik,aB.y*step(aC.a,.99)));
      vec4 q=projectionMatrix*viewMatrix*vec4(p,0.,1.); gl_Position=vec4(q.xy,q.w*.9997,q.w); }`, 'varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb+dit(),vC.a); }', KARIS);
  const ON = () => gerec(`attribute vec4 aC,aA; uniform vec4 uDalga[4]; uniform vec2 uKay; uniform vec3 uTon; uniform float uT,uAlt,uSal; varying vec3 vC;
    void main(){ vec2 p=position.xy; float e=0.,z=0.; for(int i=0;i<4;i++){ vec4 d=uDalga[i]; float dx=p.x-d.x,a=d.y-abs(dx)*.09; if(a>0.&&a<3.){ float g=d.z*exp(-a*2.6)*exp(-abs(dx)*.28); e+=g*sin(a*10.)*(dx<0.?-1.:1.); z+=g*sin(a*10.)*.10; } }
      p.x+=aA.z*(uSal*(sin(uT*1.15-aA.w)+.4*sin(uT*2.3-aA.w*1.7))*1.2+e*5.); p.y*=1.+z; vC=aC.rgb*uTon; gl_Position=projectionMatrix*viewMatrix*vec4(p.x+uKay.x,uAlt+p.y,2.+position.z,1.); }`, 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }', { depthTest: true, depthWrite: true });
  /* taneler: göğün ortasında daha soluk (meyveler seçilsin); biçim: çoğu yumuşak yuvarlak, birkaçı altı kollu */
  function tanelerKur() {
    const P = [], A = [], B = [], I = [], rnd = MV.rasgele(9), N = MV.pc ? 58 : 44; for (let i = 0; i < N; i++) { const yk = rnd(), kol = i % 6 === 0 ? 1 : 0, r = kol ? .13 + .05 * rnd() : .050 + .085 * yk * yk; for (let j = 0; j < 4; j++) { P.push(j % 2 ? 1 : -1, j > 1 ? 1 : -1, kol); A.push((i + rnd() * 0 + .5) / N, (i * .618034) % 1, r, .34 + .42 * yk); B.push(i * 2.4 % 6.28, .5 + .4 * (i * .37 % 1)); } const n = i * 4; I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(P, 3)); g.setAttribute('aA', F(A, 4)); g.setAttribute('aB', F(B, 2)); g.setIndex(I);
    return new THREE.Mesh(g, gerec(`attribute vec4 aA; attribute vec2 aB; uniform vec4 uAlan; uniform vec2 uKay; uniform float uT,uRuz; varying vec2 vU; varying vec2 vO;
      void main(){ float H=uAlan.y+1., W=uAlan.x+1.6, y=mod(aA.y*H-uT*aA.w,H), x=mod(aA.x*W+uRuz*(.6+aA.w),W)-W*.5; vec2 m=vec2(x+sin(uT*aB.y+aB.x)*.34+sin(uT*aB.y*.43+aB.x*2.)*.25,uAlan.z-.5+y)+uKay*.6;
        float a=uT*(aB.y-.7)*1.1+aB.x, c=cos(a),s=sin(a); vec2 q=position.xy; vU=q; vO.x=position.z; vec2 o=(m-vec2(0.,uAlan.z+uAlan.y*.60))/vec2(uAlan.x*.40,uAlan.y*.34); vO.y=mix(.42,.90,smoothstep(.35,1.25,length(o)));
        q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*aA.z; vec4 g=projectionMatrix*viewMatrix*vec4(m+q,0.,1.); gl_Position=vec4(g.xy,g.w*.9996,g.w); }`,
      `varying vec2 vU,vO; void main(){ float l=length(vU), a; if(vO.x<.5) a=1.-smoothstep(.45,1.,l);
        else { float t=atan(vU.y,vU.x), k=1.0472; t=abs(mod(t+k*.5,k)-k*.5); vec2 p=l*vec2(cos(t),sin(t)); float w=fwidth(l)+.02; float d=max(p.y-.075,p.x-.92); vec2 e=p-vec2(.52,0.); e=vec2(e.x*.5+e.y*.866,-e.x*.866+e.y*.5); d=min(d,max(abs(e.y)-.06,abs(e.x-.15)-.17)); a=(1.-smoothstep(-w,w,d)); a=max(a,(1.-smoothstep(.2,1.,l))*.25); }
        a*=vO.y; if(a<.004) discard; gl_FragColor=vec4(1.,1.,1.,a); }`, KARIS));
  }

  const PALET = {
      oyun: { gokUst: '7fc0f5', gokOrta: 'add6fb', gokUfuk: 'ffd3e2', gunes: 'ffe3dc', gun: [-.9, .95, .55, .030, 0], bulut: 'fbf8ff', buluto: 'e3e4fb', bulutg: 'c3caf2', yuz: '6f78b8', kusIz: 'ffffff', cim: 'ffffff' },
      menu: { gokUst: '88c6f6', gokOrta: 'bcdcfb', gokUfuk: 'ffd9e0', gun: [-.62, .30, .60, .030, 0] },
      dev: { gokUst: '8fb6f0', gokOrta: 'd3c9f3', gokUfuk: 'ffd2c4', gunes: 'ffd9a8', gun: [-.55, .95, .75, .020, 0], bulut: 'fffaf4', buluto: 'f6e6ee', bulutg: 'd9c6ea' },
      kutlama: { gokUst: '8a9cec', gokOrta: 'cdaeea', gokUfuk: 'ffbfb8', gunes: 'ffc7a0', gun: [.30, .17, .60, .030, 1], bulut: 'fff2f4', buluto: 'f7d9ea', bulutg: 'd3b4e4' },
      tepe: false, zemin: false, cim: false, golge: ['4a62b4', .34], perde: ['ffffff', 'd6e6ff', 'ffc4dc', '86b4f2']
    };

  /* ---------- gerçek hacimli süsler: çamlar, ev, kar tozu, baca dumanı ----------
     Hepsi tek boya: uv.x = renk sırası, uv.y = açıklık. Gölge basamakları karın mavisine göre burada hesaplanır (duz=1: ortak mor gölge karı kirletmesin). */
  const PAL = ['4fc8a2', '3fa197', 'ffffff', 'a8776c', 'ffcfa2', 'e08a64', 'd98a80', 'ffe488', 'c07a6e', '62c08c', 'ff8ab4', 'ffd45e', 'ffffff'], CIZ = '#3f4190', V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLGE = `vec3 n1=normalize(vN); if(!gl_FrontFacing) n1=-n1; bool ca=vU.x>11.5||vU.x<.5; float d1=dot(n1,ca?vec3(-.76,.42,.50):vec3(-.4834,.6961,.5317)), a1=ks(ca?.10:-.12,d1), b1=ks(ca?.47:.36,d1), al1=dot(n1,vec3(.66,-.66,.36)), fr1=1.-max(dot(n1,normalize(-vG)),0.);`; // ca: çam (ışık yandan: koni biçimi okunsun)
  const KARB = `c=mix(mix(R(160.,186.,243.),R(212.,226.,254.),a1),vec3(1.),b1); c=mix(c,R(196.,206.,255.),ks(.55,fr1)*ks(.45,al1)*.7);`;   // kar: mavi gölge, pembe-mavi yansıma
  let fidan = null, fidY = { a: 0, v: 0 }, SUS = null, PUF = null, camlar = null, evg = null, puf = null, camY = [], suslar = null;
  const uS = { uPal: { value: PAL.map(a => new THREE.Color('#' + a)) }, uTonS: u.uTon, uIsikS: u.uIsik };
  const V0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), M0 = new THREE.Matrix4(), E0 = new THREE.Euler(), S0 = new THREE.Vector3(), kamZ = () => MV.ctx.kamera.position.z;
  class Hacim { // aynı boyayı kullanan parçaları tek geometride toplar
    constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
    ekle(g, renk, m, o) { o = o || {}; if (m) g.applyMatrix4(m); if (o.kiv) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const r = o.kiv(q.getX(i), q.getY(i), q.getZ(i)); q.setXY(i, r[0], r[1]); } } if (o.puf) { MV.yumusakN(g); const d = g.attributes.dn; for (let i = 0; i < d.count; i++) { V0.set(d.getX(i), d.getY(i), d.getZ(i)).normalize(); g.attributes.normal.setXYZ(i, V0.x, V0.y, V0.z); } }
      const p = g.attributes.position, n = g.attributes.normal, b = this.P.length / 3, x = g.index; for (let i = 0; i < p.count; i++) { this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.U.push(renk, o.ac ? o.ac(p.getX(i), p.getY(i), p.getZ(i)) : 1); } const c = x ? x.count : p.count; for (let i = 0; i < c; i++) this.I.push(b + (x ? x.getX(i) : i)); g.dispose(); return this; }
    geo() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('uv', F(this.U, 2)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
  }
  function donel(H1, n, yay) { // halka halka yüzey: H1 = [(açı) → [yarıçap, y], …] yukarıdan aşağı; yay: önden iki yana açı (arka yüz hiç görünmez, kurulmaz)
    const P = [], I = [], m = H1.length; H1.forEach(f => { for (let j = 0; j <= n; j++) { const a = -yay + 2 * yay * j / n, q = f(a); P.push(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]); } });
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1; I.push(a, c, b, b, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const D = (x, y, z, sx, sy, sz, ry) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), V3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  function camGeo() { // üç katlı, her katı dalgalı etekli ve kalın kar yüklü çam; boy ~1
    const h = new Hacim(), n = MV.pc ? 42 : 18; h.ekle(new THREE.CylinderGeometry(.045, .065, .20, 7, 1).translate(0, .06, 0), 3);
    for (let i = 0; i < 3; i++) { const a = .11 + .25 * i, w = .37 * (1 - .24 * i), y = .47 - .02 * i, f = i * 1.9 + .4, u = a + y, YA = 2.35, dal = (q, f1) => { const t = .5 + .5 * Math.cos(q * (MV.pc ? 7 : 5.33) + f1); return 2 * Math.pow(t, .65) - 1; }, L = q => dal(q, f), K = q => dal(q, f + 1.1); // dal uçları yuvarlak, araları dar
      h.ekle(donel([q => [w * .56, a + y * .38], q => [w * (.95 + .055 * L(q)), a + .02 - .020 * L(q)], q => [w * (.90 + .05 * L(q)), a - .025 - .026 * L(q)], () => [w * .40, a + .0]], n, YA), 0, null, { ac: (x, yy) => kis((yy - a + .03) / y * 2.2, 0, 1) });
      h.ekle(donel([() => [.002, u + .04], () => [w * .27, a + y * .77], q => [w * (.50 + .02 * K(q)), a + y * .52], q => [w * (.72 + .055 * K(q)), a + y * .32 - .036 * K(q)], q => [w * (.67 + .05 * K(q)), a + y * .24 - .042 * K(q)]], n, YA), 12); }
    return h.geo();
  }
  function evGeo() { // bacalı minik ev: kalın kar çatı, yuvarlak ışıklı pencere, kapıda çelenk
    const h = new Hacim(), yp = L => { const s = new THREE.Shape(); L.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s; };
    const kati = (L, z0, dr, pah, adim) => new THREE.ExtrudeGeometry(yp(L), { depth: dr - 2 * pah, bevelEnabled: pah > 0, bevelThickness: pah, bevelSize: pah, bevelOffset: -pah, bevelSegments: MV.pc ? 3 : adim ? 2 : 1, steps: adim || 1 }).translate(0, 0, z0 + pah);
    h.ekle(kati([[-.52, -.12], [.52, -.12], [.52, .50], [0, .96], [-.52, .50]], -.48, .96, .02), 4);
    [[-.40, .40], [.40, .40]].forEach(([x]) => h.ekle(new THREE.BoxGeometry(.07, .60, .05).translate(x * 1.17, .19, .49), 8)); h.ekle(new THREE.BoxGeometry(.98, .06, .05).translate(0, .485, .49), 8);
    h.ekle(kati(egri([[-.70, .34, 1], [-.61, .28, 1], [0, .82, 1], [.61, .28, 1], [.70, .34, 1], [0, .97, 1]], 1), -.60, 1.20, .015), 8);                                                                       // saçak tahtası
    h.ekle(kati(egri([[-.79, .37], [-.70, .32], [-.56, .43], [-.30, .64], [0, .90], [.30, .64], [.56, .43], [.70, .32], [.79, .37], [.71, .55], [.38, .88], [.10, 1.13], [-.10, 1.13], [-.38, .88], [-.71, .55]], MV.pc ? 4 : 2), -.67, 1.34, .075, MV.pc ? 6 : 4), 2, null, { puf: 1, kiv: (x, y, z) => [x * (1 + .025 * Math.cos(z * 8.5 + 1) * yum(.75, .35, y)), y - .035 * Math.cos(z * 8.5 + 1) * yum(.75, .35, y) + .03 * Math.cos(z * 4.7) * yum(.8, 1.1, y)] }); // kar: saçağı dalgalı
    h.ekle(new THREE.BoxGeometry(.21, .50, .21).translate(.33, .98, -.16), 6); h.ekle(new THREE.SphereGeometry(.165, 10, 5).scale(1, .52, 1).translate(.33, 1.25, -.16), 2);
    h.ekle(kati(egri([[-.155, 0, 1], [-.155, .27], [0, .40], [.155, .27], [.155, 0, 1]], 3), 0, .06, .015), 5, D(-.21, -.08, .47)); h.ekle(new THREE.SphereGeometry(.024, 7, 5).translate(-.115, .08, .55), 11);
    h.ekle(new THREE.TorusGeometry(.068, .026, MV.pc ? 6 : 4, 10).translate(-.21, .185, .545), 9); h.ekle(new THREE.SphereGeometry(.026, 6, 5).scale(1.5, 1, 1).translate(-.21, .115, .57), 10);
    const ps = MV.pc ? 20 : 12, pen = (m) => { h.ekle(new THREE.CircleGeometry(.135, ps).translate(0, 0, .012), 7, m); h.ekle(new THREE.TorusGeometry(.142, .026, MV.pc ? 6 : 4, ps), 8, m.clone().multiply(D(0, 0, .015))); h.ekle(new THREE.BoxGeometry(.028, .27, .03), 8, m.clone().multiply(D(0, 0, .018))); h.ekle(new THREE.BoxGeometry(.27, .028, .03), 8, m.clone().multiply(D(0, 0, .018))); };
    pen(D(.225, .21, .485)); pen(D(-.525, .20, .02, 1, 1, 1, -PI / 2));
    [[-.42, -.10, .56, .24, .12], [.08, -.12, .62, .17, .08], [.42, -.10, .55, .28, .14], [-.62, -.11, .10, .22, .12], [.66, -.10, .2, .26, .13], [-.60, -.11, -.35, .24, .13]].forEach(([x, y, z, r, k]) => h.ekle(new THREE.SphereGeometry(1, MV.pc ? 16 : 9, MV.pc ? 9 : 4, 0, 2 * PI, 0, PI * .62).scale(r, k, r * .8).translate(x, y, z), 2));
    return h.geo();
  }
  async function susKur(grup) {
    SUS = MV.boya({ isl: 0, u: uS, desen: `int i=int(vU.x+.5); c=uPal[i]; ${GOLGE}
      if(i==2||i==12){ ${KARB} } else if(i==7){ c=mix(c*vec3(1.,.80,.50),c*1.05,smoothstep(-.12,.06,vP.y-.2)); c=mix(c,vec3(1.,.95,.72),clamp(uIsikS-.8,0.,1.)); }
      else { c*=mix(.80,1.06,vU.y); vec3 g1=doy(c,1.15)*vec3(.46,.50,.78)+vec3(.0,.004,.03), o1=doy(c,1.08)*vec3(.80,.82,.95); c=mix(mix(g1,o1,a1),c,b1); c=mix(c,c*.7+vec3(.16,.20,.42)*.5,ks(.60,fr1)*ks(.50,al1)*.6); }
      c=mix(c,R(196.,214.,250.),.05); if(i!=7) c*=uTonS; duz=1.;` });
    const g = camGeo(); await MV.yer.nefes(); fidan = new THREE.Mesh(g, SUS); fidan.frustumCulled = false; fidan.renderOrder = 4; MV.konturEkle(fidan, 7); suslar.add(fidan); camlar = new THREE.InstancedMesh(g, SUS, 14); camlar.count = 0; camlar.frustumCulled = false; camlar.renderOrder = -50; camlar.instanceMatrix.setUsage(THREE.DynamicDrawUsage); MV.konturEkle(camlar, 4.6, { renk: CIZ }); suslar.add(camlar); await MV.yer.nefes();
    evg = new THREE.Mesh(evGeo(), SUS); evg.frustumCulled = false; evg.renderOrder = -50; await MV.yer.nefes(); MV.konturEkle(evg, 3.8, { renk: CIZ }); suslar.add(evg); await MV.yer.nefes();
    /* yuvarlak kar tozu ve duman topları: iki üçgen, yüzü ve çizgisi pikselde hesaplanan gerçek top gölgesi */
    PUF = new THREE.ShaderMaterial({ uniforms: { uTon: u.uTon }, toneMapped: false, vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU=position.xy*1.12; vF=instanceMatrix[3].x*3.+instanceMatrix[3].z*9.; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.xy*1.12,0.,1.); }',
      fragmentShader: `precision highp float; uniform vec3 uTon; varying vec2 vU; varying float vF; float ks(float e,float x,float w){ return smoothstep(e-w,e+w,x); }
        void main(){ float l=length(vU), w=fwidth(l)*.9+1e-4, r=1.; if(l>1.10) discard; vec2 q=vU; vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q)))); float d=dot(n,vec3(-.4834,.6961,.5317)), al=dot(n,vec3(.66,-.66,.36));
          vec3 c=mix(vec3(.70,.78,.965),vec3(.86,.905,1.),ks(-.10,d,w*1.5)); c=mix(c,vec3(1.),ks(.34,d,w*1.5)); c=mix(c,vec3(.90,.84,1.),ks(.78,al,w*1.5)*.7); float k=ks(.90+.05*(q.x-q.y)*-.6,l,w); c=mix(c*uTon,vec3(.56,.62,.90),k); if(l>1.02) discard; gl_FragColor=vec4(c,1.); }` }); const kg = new THREE.PlaneGeometry(2, 2);
    puf = new THREE.InstancedMesh(kg, PUF, NP); puf.count = NP; puf.instanceMatrix.array.fill(0); puf.frustumCulled = false; puf.renderOrder = -48; puf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); suslar.add(puf); await MV.yer.nefes();
    try { SK = MV.susKar && await MV.susKar.kur(MV.ctx, grup) || null; } catch (e) { MV.hata(e, 'susKar'); SK = null; } if (SK && SK.kardan) onde.add(SK.kardan.g); if (SK) MV.susKar.toz = (x, y, g1) => camSars(x, .5 * kis(g1 || .5, .3, 1), 1.8); // penguenin inişi yakındaki çamı silkeler
  }
  const NP = 14, PF = []; for (let i = 0; i < NP; i++) PF.push({ o: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, r: 0, sn: 1 }); let pfS = 0;
  const pufKoy = (i, x, y, z, r, ry) => { const d = (kamZ() - z) / kamZ(), A = puf.instanceMatrix.array, k = i * 16; A[k] = r * d; A[k + 5] = (ry || r) * d; A[k + 10] = r * d; A[k + 15] = 1; A[k + 12] = x * d; A[k + 13] = y * d; A[k + 14] = z; };
  function toz(x, y, z, r, vx, vy, sn) { const p = PF[5 + pfS]; pfS = (pfS + 1) % (NP - 5); p.o = 0; p.x = x; p.y = y; p.z = z; p.r = r; p.vx = vx; p.vy = vy; p.sn = sn || .7; }
  function pufYuru(dt, t) {
    if (!puf) return; const kx = kay.x * .4, ky = kay.y * .4;
    for (let i = 0; i < 5; i++) { const k = (t * .15 + i / 5) % 1, b = V.b; pufKoy(i, V.baca[0] + kx + (.07 * Math.sin(k * 5 + i * 1.3) * k + .40 * k * k) * b, V.baca[1] + ky + (.98 * k - .02) * b, -13.5 + i * .02, (.060 + .135 * Math.pow(k, .7)) * b * yum(0, .10, k) * (1 - yum(.66, 1, k)) + 1e-4); } // baca dumanı: büyür, incelip kaybolur
    for (let i = 5; i < NP; i++) { const p = PF[i]; if (p.o >= 1) { pufKoy(i, 0, -99, -12, 1e-4); continue; } p.o += dt / p.sn; p.vy -= 3.2 * dt; p.vx *= 1 - 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.min(1, p.o); pufKoy(i, p.x + kx, p.y + ky, p.z, p.r * Math.sin(PI * Math.pow(.08 + .92 * k, .6)) + 1e-4); }
    puf.instanceMatrix.needsUpdate = true;
  }
  function camYuru(dt, t) { // her çamın kendi yayı var: rüzgârda ağır ağır, zıplayınca ya da penguen geçince silkinir, üstünden kar dökülür
    if (!camlar || !V.cam) return; const kz = kamZ(), A = u.uSal.value;
    for (let i = 0; i < camlar.count; i++) { const c = V.cam[i], s = camY[i]; s.v += (-46 * s.a - 3.4 * s.v) * dt; s.a += s.v * dt; const z = -10 - (i % 3) * .4, d = (kz - z) / kz, ru = (.014 * Math.sin(t * 1.05 + i * 1.7) + .006 * Math.sin(t * 2.3 + i * 2.9)) * A, e = Math.abs(s.a) * .10, k = .48;
      E0.set(.05, .22 * Math.sin(s.ry), -(ru + s.a)); Q0.setFromEuler(E0); S0.set(c[2] * d * (1 + e), c[2] * d * (1 - e), c[2] * d * (1 + e)); M0.compose(V0.set((c[0] + kay.x * k) * d, (c[1] + kay.y * k) * d, z), Q0, S0); M0.toArray(camlar.instanceMatrix.array, i * 16); } camlar.instanceMatrix.needsUpdate = true;
  }
  /* duraklar: menüde ve son ekranda düğmelerin gerçek yerine bakılır; kardan adam ve penguen yamaçtan aşağı, düğmelerin altına iner. Oyunda eski yerlerine dönerler. */
  const DR = { o: null, k: 0, kx: 0, p: 0, hk: 0, hx: 0, hp: 0, b: 1, hb: 1, hd: 0, zip: 0, mod: '', sure: 0, ilk: true };
  function dugmeAlti(D1, x, yar) { let y = 99; for (const q of D1) if (x + yar > q[0] && x - yar < q[1] && q[2] < y) y = q[2]; return y; } // bu sütundaki en alçak düğme altı (dünya y'si)
  /* yumurta sahnesi ve yumurtalı bitiş: yavrular yer değiştirir, ortada yumurta durur. Kardan adam ile penguen o anki boşluklardan birine geçer.
     Her aday durak için örtülen alan (baş ve şapka gövdeden önemli), uzaklık ve küçülme toplanır; en düşük olan seçilir, küçük farkta yer değişmez. */
  const ort = (a0, a1, b0, b1, q) => { const x = Math.min(a1, q[1]) - Math.max(a0, q[0]), y = Math.min(b1, q[3]) - Math.max(b0, q[2]); return x > 0 && y > 0 ? x * y / ((a1 - a0) * (b1 - b0)) : 0; };
  function yumurtaDurak(Y, D1) {
    const bk = DR.bk, o = Y.o, q = [], L = MV.dino && MV.dino.liste || [], kk = Y.gid ? Y.sonK : 1, tb = Y.gid ? Y.sonT : o.taban; if (!kk) return false;
    for (const D of L) { const x = D.g.position.x / (D.d || 1), r = .95 * bk; q.push([x - r, x + r, al.y0, (D.y0 + D.boy) / D.d + .12]); }
    const yr = o.boy * kk * .43; q.push([o.x - yr, o.x + yr, tb, tb + o.boy * kk * 1.2]); for (const g of D1) q.push([g[0], g[1], g[2] - .28 * bk, 99]);
    const W = DR.W, enAz = al.y0 + 1.12 * V.oy, ust = V.ft(DR.x0) + .25;
    const puan = (x, y, b) => { let c = 0; for (const k of q) c += 7 * ort(x - .30 * b, x + .30 * b, y + .48 * b, y + b, k) + 2.2 * ort(x - .32 * b, x + .32 * b, y, y + .48 * b, k) + .5 * ort(x - .56 * b, x + .56 * b, y + .4 * b, y + .66 * b, k); return c + .12 * Math.abs(x - DR.x0) + .25 * Math.abs(y - DR.y0) + 2.2 * (1 - b / (2.1 * bk)); };
    let en = 1e9, ex = 0, ey = 0, eb = 1; for (let x = -W + 1.2; x <= W - 1.2; x += .12) for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const b = 1 - i * .11, y = enAz + (ust - enAz) * j / 5, c = puan(x, y, 2.1 * bk * b); if (c < en) { en = c; ex = x; ey = y; eb = b; } }
    if (DR.yum !== (Y.gid ? 2 : 1) || en < puan(DR.x0 + DR.hx, DR.y0 - DR.hk, 2.1 * bk * DR.hb) - .45) { DR.hx = ex - DR.x0; DR.hk = DR.y0 - ey; DR.hb = eb; }
    /* penguen: indiği yer (duraktan 1,05 sağda) kızaktan önemli; kardan adamın yanı da dolu sayılır */
    const pb = 1.4 * bk, kx = DR.x0 + DR.hx; q.push([kx - .75 * bk, kx + .75 * bk, al.y0, 9]); const pp = x => { const in1 = sirtIn(D1, x, enAz), y = V.ft(x + .8 * pb) - in1, px = x + .8 * pb; let c = 0; for (const k of q) c += 6 * ort(px - .36 * pb, px + .36 * pb, y + .2, y + pb, k) + 1.2 * ort(x - .5 * pb, x + .5 * pb, y, y + .4 * pb, k); return c + .08 * Math.abs(x - DR.dur) + .1 * in1; };
    const sag = L.length ? L[L.length - 1] : 0, pSon = Math.min(W - 2.2, sag ? sag.g.position.x / (sag.d || 1) - .75 * bk - .8 * pb : 99); // en sağdaki yavrunun arkasına ve çamlara girmez
    let pe = 1e9, pz = Math.min(DR.dur, pSon); for (let x = Math.max(-W + 2, kx + .5); x <= pSon; x += .12) { const c = pp(x); if (c < pe) { pe = c; pz = x; } } if (DR.yum !== (Y.gid ? 2 : 1) || pe < pp(DR.hd) - .45) DR.hd = pz; DR.yum = Y.gid ? 2 : 1; return true;
  }
  const sirtIn = (D1, x0, enAz) => { let p = 0; for (let x = x0 - .3; x < x0 + 1.7 * DR.bk; x += .2) p = Math.max(p, V.ft(x) + 1.70 * DR.bk - dugmeAlti(D1, x, .1)); return kis(p, 0, V.ft(x0) - enAz - .35); }; // penguenin sırtı düğmelerin altına ne kadar inmeli
  function durakOku(mod) {
    const Y = (mod === 'yumurta' || mod === 'son') && MV.yumurta && MV.yumurta.S; if (Y && !Y.sil) { if (!Y.gid && Y.t < .8) { DR.ilk = false; return false; } } else { DR.yum = 0; DR.hk = DR.hx = 0; DR.hb = 1; DR.hd = DR.dur; } DR.hp = 0; if (mod === 'yumurta') return !Y || yumurtaDurak(Y, []); if (mod !== 'menu' && mod !== 'son') return true; const D1 = [], K1 = document.querySelectorAll('#arayuz .' + mod + ' .orta .dg'), kok = document.getElementById('arayuz');
    K1.forEach(e => { if (!e.offsetWidth) return; let x = 0, y = 0, n = e; while (n && n !== kok) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } const a = MV.dunya(x, y + e.offsetHeight), b = MV.dunya(x + e.offsetWidth, y); D1.push([a.x, b.x, a.y]); }); if (!D1.length) return false; if (Y && !Y.sil && !yumurtaDurak(Y, D1)) return false;
    const pay = .30 * DR.bk, enAz = al.y0 + 1.12 * V.oy, bk = DR.bk; let en = 1e9;
    if (!DR.yum) for (let i = -6; i <= 4; i++) { const x = DR.x0 + i * .1, in1 = Math.max(0, DR.y0 + 2.1 * bk + pay - dugmeAlti(D1, x, .52 * bk)), k = Math.min(in1, DR.y0 - enAz), c = k + (in1 - k) * 8 + Math.abs(i) * .035; if (c < en) { en = c; DR.hx = i * .1; DR.hk = k; } }
    DR.hp = sirtIn(D1, DR.hd, enAz); return true;
  }
  function durakYuru(dt) {
    if (!DR.o) return; const m = MV.durum.mod; if (m !== 'durdu' && m !== DR.mod) { DR.mod = m; DR.sure = 0; DR.oku = 0; } DR.sure -= dt;
    if (DR.sure <= 0 && (DR.oku < 3 || DR.yum)) { const a = DR.hk, b = DR.hx; if (durakOku(DR.mod)) { DR.oku++; if (DR.ilk) { DR.k = DR.hk; DR.kx = DR.hx; DR.p = DR.hp; DR.b = DR.hb; DR.ilk = false; } else if (Math.abs(a - DR.hk) + Math.abs(b - DR.hx) > .15) DR.zip = 0; } DR.sure = .5; } // yazı ve düğmeler yerleşene dek üç kez bakılır, yumurta varken hep
    const h = m === 'durdu' ? 0 : dt, git = (v, hd, k) => v + kis(yak(v, hd, k, h) - v, -2.3 * h, 2.3 * h), uz = Math.abs(DR.kx - DR.hx) + Math.abs(DR.k - DR.hk); DR.zip -= h; if (uz > .12 && DR.zip <= 0 && SK.kardan.yap) { DR.zip = 1.02; if (!SK.kardan.is) SK.kardan.yap('hop'); } // yer değiştirirken zıplaya zıplaya
    DR.k = git(DR.k, DR.hk, 3.2); DR.kx = git(DR.kx, DR.hx, 3.2); DR.p = yak(DR.p, DR.hp, 2.6, h); DR.b = yak(DR.b, DR.hb, 3, h); DR.o.kardan.x = DR.x0 + DR.kx; DR.o.kardan.y = DR.y0 - DR.k; DR.o.kardan.boy = 2.1 * DR.bk * DR.b;
    const P = SK.penguen, O = DR.o.penguen; if (P && Math.abs(O.dur - DR.hd) > .02) { if (P.hal === 'yok' || P.hal === 'git' || (P.hal === 'kay' && P.x < Math.min(O.dur, DR.hd) - 2.2 * O.boy)) O.dur = DR.hd; else if (P.hal === 'dur' && Math.abs(O.dur - DR.hd) > .5) P.kal = 0; } // durmuşken durak kaymaz: kızağına binip gider, dönüşte yeni yerinde iner
  }
  function fidanYuru(dt, t) { const s = fidY, W = al.w / 2, dar = al.w < 12.5; s.v += (-52 * s.a - 3.6 * s.v) * dt; s.a += s.v * dt; const e = Math.abs(s.a) * .1; yerles(fidan, -W + (dar ? .22 : .42) + kay.x, al.y0 + .22, .9, 1); fidan.scale.multiplyScalar((dar ? 1.0 : 1.55) * V.b).multiply(S0.set(1 + e, 1 - e, 1 + e)); fidan.rotation.set(.04, .2, -.05 - s.a - .016 * Math.sin(t * 1.15)); }
  function camSars(x, guc, cap) { if (!V || !V.cam) return; { const u2 = Math.abs(al.x0 + .4 - x); if (u2 < cap) fidY.v += guc * (1 - u2 / cap) * -2; } for (let i = 0; i < V.cam.length; i++) { const c = V.cam[i], s = camY[i], u1 = Math.abs(c[0] - x); if (!s || u1 > cap) continue; const k = guc * (1 - u1 / cap); s.v += (c[0] < x ? -1 : 1) * k * 1.6; if (c[3] && k > .28 && S.karB <= 0) { S.karB = .5; const h = c[2]; toz(c[0] - .22 * h, c[1] + .42 * h, -8.8, .085 * h, -.25, -.1, .8); toz(c[0] + .20 * h, c[1] + .62 * h, -8.8, .07 * h, .25, 0, .75); } } }

  /* ---------- durum ---------- */
  let SK = null, onde = new THREE.Group(), vadi = null, on = null, tane = null, V = null, anahtar = '', al = null, ton = [1, 1, 1], ruz = .10, ruzH = .10, kay = u.uKay.value;
  const S = { karB: 0 }; // çamdan kar dökülme arası
  const TON = { sabah: [1, 1, 1], gunduz: [1, 1, 1], altin: [1, .972, .925], batim: [1, .905, .945] }, MODTON = { menu: 'sabah', oyun: 'gunduz', dev: 'altin', kutlama: 'batim', yumurta: 'batim', son: 'batim' };

  function* ciz(a) { // ekran boyuna göre kurulum, parça parça
    const oy = 1 + (a.h / 12 - 1) * .45, n = a.w.toFixed(2) + '|' + a.h.toFixed(2); if (n === anahtar) return; const v = yield* vadiKur(a, oy); yield; const o = onKur(a, oy); yield;
    V = v; vadi.geometry.dispose(); vadi.geometry = v.geo; on.geometry.dispose(); on.geometry = o; anahtar = n; u.uAlan.value.set(a.w, a.h, a.y0, a.y1); u.uAlt.value = a.y0 * (1 - 2 / (a.h / 2 / Math.tan(PI / 12))) - .06;
   
    camY = v.cam.map((c, i) => ({ a: 0, v: 0, ry: i * 1.9 })); if (camlar) { camlar.count = v.cam.length; yerles(evg, v.ev[0], v.ev[1], -15, v.ev[2]); evg.rotation.set(.10, .46, 0); evg.updateMatrix(); V0.set(.33, 1.30, -.16).applyEuler(evg.rotation).multiplyScalar(v.ev[2]); v.baca = [v.ev[0] + V0.x, v.ev[1] + V0.y]; }
    if (SK) { const W = a.w / 2, bk = Math.min(1, v.b), dur = Math.max(v.gx - 2.6 * bk, 1.2); DR.bk = bk; DR.x0 = v.ka.x; DR.y0 = v.ka.y - .10; DR.dur = DR.hd = dur; DR.yum = 0; DR.W = W; DR.ilk = true; DR.sure = 0;
      DR.o = { zemin: x => v.ft(x) - DR.p * yum(-W * .64, -W * .30, x) * yum(DR.o.penguen.dur + 4.2, DR.o.penguen.dur + 1.7, x), kardan: { x: DR.x0, y: DR.y0, boy: 2.1 * bk }, penguen: { boy: 1.4 * bk, x0: -W - 1.3, x1: W + 1.3, dur } }; MV.susKar.yerlestir(DR.o); const cz = a.h / 2 / Math.tan(PI / 12), r = (cz + 9.4) / (cz + 12); onde.scale.setScalar(r); onde.position.z = cz * (1 - r); } // kardan adam ekranda aynı yerde ama penguenden önde: penguen arkasından geçer
  }
  function yerles(o, x, y, z, s) { const d = (al.h / 2 / Math.tan(PI / 12) - z) / (al.h / 2 / Math.tan(PI / 12)); o.position.set(x * d, y * d, z); o.scale.setScalar(s * d); o.userData.yer = [x, y, d]; return o; }
  MV.yer.ekle('kar', {
    palet: PALET,
    async kur(ctx, grup) {
      const mk = (m, s) => { m.frustumCulled = false; m.renderOrder = s; m.matrixAutoUpdate = false; grup.add(m); return m; };
      vadi = mk(new THREE.Mesh(new THREE.BufferGeometry(), VADI()), -97.5); tane = mk(tanelerKur(), -40); tane.onAfterRender = r => { if (!SK) r.clearDepth(); }; /* arka plan bitti (en son taneler çizilir): derinliği sil ki baloncuk, meyve, dilim hep ÖNDE kalsın (penguen varken bunu sus_kar.js yapar) */ on = mk(new THREE.Mesh(new THREE.BufferGeometry(), ON()), 5); grup.add(suslar = new THREE.Group(), onde);
      const U = MV.yer.u; kay = U.uKay.value; [vadi, tane, on].forEach(m => { m.material.uniforms.uKay = U.uKay; }); on.material.uniforms.uDalga = U.uDalga; await MV.yer.nefes();
      await susKur(suslar); al = al || MV.alan; const c = ciz(al); while (!c.next().done) await MV.yer.nefes();
      const burada = f => e => { if (MV.yer.simdi === 'kar' && V) f(e); };
      MV.on('seri', burada(e => { ruzH = .9; camSars(e.x, .45, 9); })); MV.on('zipla', burada(e => camSars(e.x, .5 * (e.guc === undefined ? .6 : e.guc), 3.2))); MV.on('mod', burada(e => { if (e.mod === 'kutlama') camSars(0, .6, 14); }));
    },
    guncelle(dt, t) {
      if (!V) return; const g = MV.ctx.dtGercek; u.uT.value += dt; t = u.uT.value; const mod = MV.durum.mod, T = TON[MODTON[mod] || 'gunduz']; S.karB -= dt;
      if (mod !== 'durdu') { for (let i = 0; i < 3; i++) ton[i] = yak(ton[i], T[i], 1.3, g); u.uTon.value.set(ton[0], ton[1], ton[2]); u.uIsik.value = yak(u.uIsik.value, T[2] < .96 ? 1.15 : .8, 1.3, g); }
      ruzH = yak(ruzH, .10, .8, dt); ruz = yak(ruz, ruzH, 1.6, dt); u.uRuz.value += ruz * dt; u.uSal.value = yak(u.uSal.value, mod === 'kutlama' ? 2.2 : 1, 1, dt);
      const e = evg.userData.yer; evg.position.x = (e[0] + kay.x * .32) * e[2]; evg.position.y = (e[1] + kay.y * .32) * e[2];
      camYuru(dt, t); fidanYuru(dt, t); pufYuru(dt, t); if (SK) { if (MV.susKar.ton) MV.susKar.ton(ton); durakYuru(g); MV.susKar.guncelle(dt, t); }
    },
    boyut(a) { al = a; if (vadi && V) for (const _ of ciz(a)); }
  });
})();
