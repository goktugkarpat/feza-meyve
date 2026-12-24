/* Kesme: parmak, isabet, gerçek düzlemle ağ kesme, yarımların uçuşu, dev meyve. Sahibi: kesme ajanı.
   MV.kesme.ekle(meyve) · .canli · .parcalar · .G (aşağı, birim/sn²) · .sil(parca) · .temizle()
   meyve.surucu = function(m, dt): varsa yerçekimi yerine bu yürütür (m.x, m.y yazar; vx, vy yazmazsa hızı ben ölçerim); null yapılınca meyve o anki hızıyla serbest uçar
   MV.kesme.yavas(oran, sn): zamanı sn gerçek saniye boyunca yavaşlat (yumuşak giriş/çıkış; kesişteki kısa ağır çekimle çarpışmaz, yavaş olan geçerli)
   MV.kesme.bas/cek/birak(id,x,y[,ms]) : dünya biriminde yapay parmak (oto oyun için) */
(function () {
  'use strict';
  const V = (x, y, z) => new THREE.Vector3(x, y, z), kis = MV.kis, yum = MV.yum, AD = 11; // AD: tepe başına sayı (konum3 dikme3 uv2 dn3)
  const K = MV.kesme = { G: 7, canli: [], parcalar: [], olcum: { n: 0, son: 0, enCok: 0, top: 0 } };
  let ctx = null;
  const tn = m => m.tanim || (MV.meyve && MV.meyve.tanim[m.tur]) || {};

  /* ================= 1) AĞ HAZIRLIĞI: bitişik tepeler ve kenar numaraları (tür başına bir kez) ================= */
  const HAZIR = new Map();
  function hazirla(g) {
    let h = HAZIR.get(g); if (h) return h;
    if (!g.index) { const n = g.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); }
    if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.dn) MV.yumusakN(g);
    const A = g.attributes, nv = A.position.count, v = new Float32Array(nv * AD);
    for (let i = 0, o = 0; i < nv; i++, o += AD) {
      v[o] = A.position.getX(i); v[o + 1] = A.position.getY(i); v[o + 2] = A.position.getZ(i); v[o + 3] = A.normal.getX(i); v[o + 4] = A.normal.getY(i); v[o + 5] = A.normal.getZ(i);
      if (A.uv) { v[o + 6] = A.uv.getX(i); v[o + 7] = A.uv.getY(i); } v[o + 8] = A.dn.getX(i); v[o + 9] = A.dn.getY(i); v[o + 10] = A.dn.getZ(i);
    }
    h = ag(v, nv, g.index.array, g.index.count, null); HAZIR.set(g, h); return h;
  }
  function ag(v, nv, ix, ni, etiket) {
    let b = 0; for (let i = 0; i < nv; i++) b = Math.max(b, Math.abs(v[i * AD]), Math.abs(v[i * AD + 1]), Math.abs(v[i * AD + 2]));
    const S = 2e4 / (b || 1), M = new Map(), tek = new Uint32Array(nv), I = [], KE = [], ET = [], E = new Map(); let ne = 0, acik = 0;
    for (let i = 0; i < nv; i++) { const o = i * AD, a = Math.round(v[o] * S) + 32768, c = Math.round(v[o + 1] * S) + 32768, d = Math.round(v[o + 2] * S) + 32768, k = (a * 65536 + c) * 65536 + d; const w = M.get(k); if (w === undefined) { M.set(k, i); tek[i] = i; } else tek[i] = w; }
    const kenar = (a, c) => { const k = a < c ? a * nv + c : c * nv + a; let e = E.get(k); if (e === undefined) { e = [ne++, 0]; E.set(k, e); } e[1] += a < c ? 1 : -1; return e[0]; };
    for (let t = 0; t < ni; t += 3) { const a = ix[t], c = ix[t + 1], d = ix[t + 2], A = tek[a], B = tek[c], C = tek[d]; if (A === B || B === C || A === C) continue; I.push(a, c, d); KE.push(kenar(A, B), kenar(B, C), kenar(C, A)); ET.push(etiket ? etiket[t / 3] : 0); }
    E.forEach(e => { if (e[1]) acik++; });
    const h = { v, nv, I: Uint32Array.from(I), nt: I.length / 3, kenar: Uint32Array.from(KE), et: Uint8Array.from(ET), ne, tek, acik, m: V(0, 0, 0), hacim: 0, rb: b };
    h.hacim = hacimMerkez(v, h.I, I.length, h.m); return h;
  }
  function hacimMerkez(v, I, n, m) {
    let H = 0, x = 0, y = 0, z = 0;
    for (let t = 0; t < n; t += 3) { const a = I[t] * AD, b = I[t + 1] * AD, c = I[t + 2] * AD, ax = v[a], ay = v[a + 1], az = v[a + 2], bx = v[b], by = v[b + 1], bz = v[b + 2], cx = v[c], cy = v[c + 1], cz = v[c + 2];
      const h = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); H += h; x += h * (ax + bx + cx); y += h * (ay + by + cy); z += h * (az + bz + cz); }
    if (Math.abs(H) > 1e-9) m.set(x / H / 4, y / H / 4, z / H / 4); return H / 6;
  }

  /* ================= 2) TAMPON HAVUZU: yarımların geometrisi yeniden kullanılır ================= */
  const TV = 4200, TI = 12600, bos = []; let nTampon = 0;
  function tamponYap() {
    const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(new Float32Array(TV * AD), AD); ib.setUsage(THREE.DynamicDrawUsage);
    [['position', 3, 0], ['normal', 3, 3], ['uv', 2, 6], ['dn', 3, 8]].forEach(a => g.setAttribute(a[0], new THREE.InterleavedBufferAttribute(ib, a[1], a[2])));
    const ix = new THREE.BufferAttribute(new Uint16Array(TI), 1); ix.setUsage(THREE.DynamicDrawUsage); g.setIndex(ix); g.addGroup(0, 3, 0); g.addGroup(0, 3, 1); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 50);
    nTampon++; return { g, ib, ix, v: ib.array, I: ix.array, nv: 0, ni: 0, kabuk: 0, m: V(0, 0, 0), hacim: 0 };
  }
  const tamponAl = () => bos.pop() || tamponYap(), tamponVer = t => { if (t && bos.indexOf(t) < 0) bos.push(t); };

  /* ================= 3) DÜZLEMLE KESME: n·p = d.  A: + taraf, B: - taraf ================= */
  let MESAFE = new Float32Array(4096), HARITA = new Uint32Array(4096), SONRA = new Int32Array(16384), KN = new Int32Array(16384), KP = new Float32Array(2048 * 8); // KP: kesişim noktası konum3, dikme3
  const KIB = new Uint16Array(4096), KIA = new Uint16Array(4096), HALKA = []; let nHalka = 0, nNokta = 0;
  function nokta(T, h, a, b, t, nx, ny, nz, ilk) { // a→b kenarında yeni tepe
    const v = h.v, w = T.v, o = T.nv * AD, i = a * AD, j = b * AD; for (let k = 0; k < AD; k++) w[o + k] = v[i + k] + (v[j + k] - v[i + k]) * t;
    let l = Math.hypot(w[o + 3], w[o + 4], w[o + 5]) || 1; w[o + 3] /= l; w[o + 4] /= l; w[o + 5] /= l;
    if (ilk >= 0) { const p = ilk * 8; KP[p] = w[o]; KP[p + 1] = w[o + 1]; KP[p + 2] = w[o + 2]; KP[p + 3] = w[o + 8]; KP[p + 4] = w[o + 9]; KP[p + 5] = w[o + 10]; }
    const b0 = Math.hypot(w[o + 8], w[o + 9], w[o + 10]) || 1, x = w[o + 8] / b0 + nx, y = w[o + 9] / b0 + ny, z = w[o + 10] / b0 + nz; l = b0 / (Math.hypot(x, y, z) || 1); w[o + 8] = x * l; w[o + 9] = y * l; w[o + 10] = z * l; return T.nv++; // kontur dikmesi: kabukla kesitin ortası (çizgi kopmaz); boyu = yarıçap ölçüsü, korunur
  }
  function kes(h, nx, ny, nz, d, A, B) { // → dış halka sayısı
    if (MESAFE.length < h.nv) { MESAFE = new Float32Array(h.nv * 2); HARITA = new Uint32Array(h.nv * 2); } if (SONRA.length < h.ne) { SONRA = new Int32Array(h.ne * 2); KN = new Int32Array(h.ne * 2); }
    const v = h.v, D = MESAFE, tek = h.tek, eps = h.rb * 2e-4; A.nv = B.nv = 0; let ia = 0, ib = 0, ka = 0, kb = 0; nNokta = 0; nHalka = 0;
    for (let i = 0; i < h.nv; i++) { const q = tek[i], o = q * AD; let s = q < i ? D[q] : v[o] * nx + v[o + 1] * ny + v[o + 2] * nz - d; if (s < eps && s > -eps) s = eps; D[i] = s; const T = s > 0 ? A : B; T.v.set(v.subarray(i * AD, i * AD + AD), T.nv * AD); HARITA[i] = T.nv++; }
    SONRA.fill(-1, 0, h.ne); KN.fill(-1, 0, h.ne); const I = h.I, E = h.kenar;
    for (let t = 0, i = 0; t < h.nt; t++, i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], sa = D[a] > 0, sb = D[b] > 0, sc = D[c] > 0, et = h.et[t];
      if (sa === sb && sb === sc) { if (sa) { if (et) { KIA[ka++] = HARITA[a]; KIA[ka++] = HARITA[b]; KIA[ka++] = HARITA[c]; } else { A.I[ia++] = HARITA[a]; A.I[ia++] = HARITA[b]; A.I[ia++] = HARITA[c]; } } else if (et) { KIB[kb++] = HARITA[a]; KIB[kb++] = HARITA[b]; KIB[kb++] = HARITA[c]; } else { B.I[ib++] = HARITA[a]; B.I[ib++] = HARITA[b]; B.I[ib++] = HARITA[c]; } continue; }
      let x = a, y = b, z = c, e1 = E[i], e2 = E[i + 2]; if (sb !== sa && sb !== sc) { x = b; y = c; z = a; e1 = E[i + 1]; e2 = E[i]; } else if (sc !== sa && sc !== sb) { x = c; y = a; z = b; e1 = E[i + 2]; e2 = E[i + 1]; } // x tek başına kalan köşe
      const ust = D[x] > 0, T = ust ? A : B, U = ust ? B : A, s = ust ? -1 : 1, t1 = D[x] / (D[x] - D[y]), t2 = D[x] / (D[x] - D[z]);
      let i1 = -1, i2 = -1; if (KN[e1] < 0) { i1 = KN[e1] = nNokta++; } if (KN[e2] < 0) { i2 = KN[e2] = nNokta++; } if (nNokta * 8 > KP.length - 16) { const yeni = new Float32Array(KP.length * 2); yeni.set(KP); KP = yeni; }
      const P = nokta(T, h, x, y, t1, nx * s, ny * s, nz * s, i1), Q = nokta(T, h, x, z, t2, nx * s, ny * s, nz * s, i2), P2 = nokta(U, h, x, y, t1, -nx * s, -ny * s, -nz * s, -1), Q2 = nokta(U, h, x, z, t2, -nx * s, -ny * s, -nz * s, -1), X = HARITA[x], Y = HARITA[y], Z = HARITA[z];
      if (ust) { if (et) { KIA[ka++] = X; KIA[ka++] = P; KIA[ka++] = Q; KIB[kb++] = P2; KIB[kb++] = Y; KIB[kb++] = Z; KIB[kb++] = P2; KIB[kb++] = Z; KIB[kb++] = Q2; } else { A.I[ia++] = X; A.I[ia++] = P; A.I[ia++] = Q; B.I[ib++] = P2; B.I[ib++] = Y; B.I[ib++] = Z; B.I[ib++] = P2; B.I[ib++] = Z; B.I[ib++] = Q2; } SONRA[e2] = e1; }
      else { if (et) { KIB[kb++] = X; KIB[kb++] = P; KIB[kb++] = Q; KIA[ka++] = P2; KIA[ka++] = Y; KIA[ka++] = Z; KIA[ka++] = P2; KIA[ka++] = Z; KIA[ka++] = Q2; } else { B.I[ib++] = X; B.I[ib++] = P; B.I[ib++] = Q; A.I[ia++] = P2; A.I[ia++] = Y; A.I[ia++] = Z; A.I[ia++] = P2; A.I[ia++] = Z; A.I[ia++] = Q2; } SONRA[e1] = e2; }
    }
    A.kabuk = ia; B.kabuk = ib; for (let i = 0; i < ka; i++) A.I[ia++] = KIA[i]; for (let i = 0; i < kb; i++) B.I[ib++] = KIB[i]; A.ni = ia; B.ni = ib;
    const say = kapak(h, nx, ny, nz, A, B); A.hacim = hacimMerkez(A.v, A.I, A.ni, A.m); B.hacim = hacimMerkez(B.v, B.I, B.ni, B.m); return say;
  }
  function kapak(h, nx, ny, nz, A, B) { // kenar zincirlerini halkaya çevir, üçgenle, iki yarıya da ekle
    let ux = Math.abs(nx) < .8 ? 1 : 0, uy = ux ? 0 : 1, uz = 0, k = ux * nx + uy * ny; ux -= k * nx; uy -= k * ny; uz -= k * nz; let l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
    const wx = -(ny * uz - nz * uy), wy = -(nz * ux - nx * uz), wz = -(nx * uy - ny * ux), dis = [], delik = []; // u×w = -n: + yarının kapağı buraya bakar
    for (let e = 0; e < h.ne; e++) { if (SONRA[e] < 0) continue; const H = []; let q = e, g = 0; while (q >= 0 && g++ < 4000) { const s = SONRA[q]; if (KN[q] >= 0) { const p = KN[q] * 8, y = new THREE.Vector2(KP[p] * ux + KP[p + 1] * uy + KP[p + 2] * uz, KP[p] * wx + KP[p + 1] * wy + KP[p + 2] * wz), o = H[H.length - 1]; y.i = KN[q]; if (!o || Math.abs(o.x - y.x) + Math.abs(o.y - y.y) > h.rb * 1e-5) H.push(y); } SONRA[q] = -1; q = s; }
      while (H.length > 3 && Math.abs(H[0].x - H[H.length - 1].x) + Math.abs(H[0].y - H[H.length - 1].y) < h.rb * 1e-5) H.pop(); if (H.length < 3) continue; let a = 0; for (let i = 0; i < H.length; i++) { const p = H[i], r = H[(i + 1) % H.length]; a += p.x * r.y - r.x * p.y; } if (Math.abs(a) < h.rb * h.rb * 2e-5) continue; H.alan = a; (a > 0 ? dis : delik).push(H); }
    HALKA.length = 0; let toplam = 0; for (const H of dis) toplam += H.alan; let anlamli = 0;
    for (const H of dis) {
      HALKA.push(H); if (H.alan > toplam * .05) anlamli++; const D = delik.filter(q => icinde(q[0], H)); let F; try { F = THREE.ShapeUtils.triangulateShape(H.slice(), D.map(d => d.slice())); } catch (e) { continue; }
      const N = D.length ? H.concat(...D) : H, a0 = A.nv, b0 = B.nv;
      for (const p of N) { const o = p.i * 8; for (let s = 0; s < 2; s++) { const T = s ? B : A, q = s ? 1 : -1, w = T.v, j = T.nv++ * AD; w[j] = KP[o]; w[j + 1] = KP[o + 1]; w[j + 2] = KP[o + 2]; w[j + 3] = nx * q; w[j + 4] = ny * q; w[j + 5] = nz * q; w[j + 6] = p.x / h.rb; w[j + 7] = p.y / h.rb; const b0 = Math.hypot(KP[o + 3], KP[o + 4], KP[o + 5]) || 1, X = KP[o + 3] / b0 + nx * q, Y = KP[o + 4] / b0 + ny * q, Z = KP[o + 5] / b0 + nz * q, L = b0 / (Math.hypot(X, Y, Z) || 1); w[j + 8] = X * L; w[j + 9] = Y * L; w[j + 10] = Z * L; } }
      for (const f of F) { const p = N[f[0]], q = N[f[1]], r = N[f[2]], a = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y); const y = a >= 0 ? 1 : 2, z = 3 - y; A.I[A.ni++] = a0 + f[0]; A.I[A.ni++] = a0 + f[y]; A.I[A.ni++] = a0 + f[z]; B.I[B.ni++] = b0 + f[0]; B.I[B.ni++] = b0 + f[z]; B.I[B.ni++] = b0 + f[y]; }
    } return anlamli;
  }
  const icinde = (p, H) => { let c = false; for (let i = 0, j = H.length - 1; i < H.length; j = i++) { const a = H[i], b = H[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
  function yukle(T) { // yalnız kullanılan bölüm ekran kartına gider
    const g = T.g; T.ib.clearUpdateRanges(); T.ib.addUpdateRange(0, T.nv * AD); T.ib.needsUpdate = true; T.ix.clearUpdateRanges(); T.ix.addUpdateRange(0, T.ni); T.ix.needsUpdate = true;
    g.groups[0].start = 0; g.groups[0].count = T.kabuk; g.groups[1].start = T.kabuk; g.groups[1].count = T.ni - T.kabuk; g.setDrawRange(0, T.ni);
  }
  K.ag = { hazirla, ag, kes, tamponAl, tamponVer };

  /* ================= 4) PARÇA NESNELERİ (havuzlu) ================= */
  const KONTUR = new Map(), kontur = (k, geri) => { const ad = k + (geri ? 'g' : ''); let m = KONTUR.get(ad); if (!m) { m = MV.kontur(k, geri ? { geri: .16 } : {}); KONTUR.set(ad, m); } return m; }, parcaBos = [];
  let IC = null; const icMalzeme = t => t.ic || IC || (IC = MV.boya({ isl: 0, desen: 'c=R(255.,214.,120.); duz=1.;' }));
  function parcaYap() { const grup = new THREE.Group(), ic = new THREE.Group(), et = new THREE.Mesh(undefined, []), kn = new THREE.Mesh(); et.frustumCulled = kn.frustumCulled = false; ic.add(et, kn); grup.add(ic); return { grup, ic, et, kn, mats: [null, null], donme: V(0, 0, 0), cm: V(0, 0, 0), ek: [], q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), eks: V(1, 0, 0), havuz: true }; }
  function ekMesh(p, i) { let e = p.ek[i]; if (!e) { e = { a: new THREE.Mesh(), b: new THREE.Mesh() }; e.a.frustumCulled = e.b.frustumCulled = false; p.ic.add(e.a, e.b); p.ek[i] = e; } return e; }
  function giydir(p, t, g, sc, mrk, ekler) { // geometri + malzeme + ekler; mrk: parçanın ağırlık merkezi (yerel)
    p.et.geometry = g; p.mats[0] = t.kabuk; p.mats[1] = icMalzeme(t); p.et.material = p.mats; p.kn.geometry = g; p.kn.material = kontur(t.kalin || 8, true); // geri itilmiş çizgi: kesit kenarından siyah kırık sızmasın
    p.ic.scale.setScalar(sc); p.ic.position.copy(mrk).multiplyScalar(-sc);
    let j = 0; if (ekler) for (const e of ekler) { const m = ekMesh(p, j++); m.a.geometry = m.b.geometry = e.geo; m.a.material = e.mat; m.a.visible = true; if ((m.b.visible = !!e.kalin)) { if (!e.geo.attributes.dn) MV.yumusakN(e.geo); m.b.geometry = MV.sadeGeo(e.geo); m.b.material = kontur(e.kalin); } } for (; j < p.ek.length; j++) p.ek[j].a.visible = p.ek[j].b.visible = false;
  }
  /* parçayı uçuşa hazırla: (x,y,z) ağırlık merkezi, yon: ayrıldığı yön (birim), kesitN: kesitin dünyadaki dikmesi */
  const _v = V(0, 0, 0), _w = V(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _o = V(0, 0, 0), _s = V(1, 1, 1);
  function ucur(p, m, x, y, z, o) {
    Object.assign(p, { tur: m.tur, tanim: tn(m), _yas: 0, silindi: false, serbest: !!m.sus, x, y, z, vx: o.vx, vy: o.vy, vz: 0, renk: o.renk, renk2: o.renk2, kapildi: false, r: o.r, ilk: o.r, yas: 0, gz: o.gz || 0, nx: o.nx, ny: o.ny, vn: o.vn, dx: o.dx, dy: o.dy, aci: 0, acHiz: 0, hedef: o.hedef, don: 0, donH: o.donH, bek: o.bek, esne: o.esne, kucuk: !!o.kucuk, buyu: o.buyu || 0, dev: !!o.dev, coskun: o.coskun || 0, z0: z, bitti: false });
    if (o.kesitN) { _v.set(ctx.kamera.position.x - x, ctx.kamera.position.y - y, ctx.kamera.position.z).normalize(); p.eks.crossVectors(o.kesitN, _v); const l = p.eks.length(); if (l > .02) p.eks.divideScalar(l); else p.eks.set(1, 0, 0); p.hedef = Math.max(0, Math.acos(kis(o.kesitN.dot(_v), -1, 1)) - o.egik); } else p.eks.set(o.dx, o.dy, 0);
    p.grup.scale.setScalar(1); p.grup.visible = p.ic.visible = true; ctx.sahne.add(p.grup); K.parcalar.push(p); ciz(p); return p;
  }
  function ciz(p) { // konum + dönüş + esneme → matris
    const t = Math.max(0, p.yas - p.bek), g = p.grup; _q.copy(p.q0).slerp(p.q1, yum(-.012, .034, p.yas)); _o.set(0, 0, 0); if (p.cm && p.yas < .05) { _o.copy(p.cm).applyQuaternion(_q); _s.copy(p.cm).applyQuaternion(p.q1); _o.sub(_s); } _q2.setFromAxisAngle(p.eks, p.aci); _q.premultiply(_q2); _q2.setFromAxisAngle(_v.set(0, 0, 1), p.don); _q.premultiply(_q2); g.quaternion.copy(_q); g.position.set(p.x + _o.x, p.y + _o.y, p.z + _o.z); // hizalanırken iki yarı birlikte döner
    const e = p.yas < p.bek ? yum(0, p.bek, p.yas) : Math.exp(-9 * t) * Math.cos(25 * t); if (t > .5 || !p.esne) { g.matrixAutoUpdate = true; return; }
    esnet(g, p.dx, p.dy, 1 + e * p.esne, 1 - e * p.esne * 1.15);
  }
  function esnet(g, dx, dy, sd, sn) { // dünya düzleminde (dx,dy) boyunca sd, ona dik sn ölçek
    g.matrixAutoUpdate = false; _m.compose(_o.set(0, 0, 0), g.quaternion, g.scale); const nx = -dy, ny = dx, a = 1 + (sd - 1) * dx * dx + (sn - 1) * nx * nx, b = (sd - 1) * dx * dy + (sn - 1) * nx * ny, c = 1 + (sd - 1) * dy * dy + (sn - 1) * ny * ny;
    _m2.set(a, b, 0, 0, b, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); g.matrix.multiplyMatrices(_m2, _m).setPosition(g.position); g.matrixWorldNeedsUpdate = true;
  }
  K.sil = function (p) { const i = K.parcalar.indexOf(p); if (i >= 0) K.parcalar.splice(i, 1); if (p.silindi) return; p.silindi = p.bitti = true; p.grup.visible = false; p.grup.matrixAutoUpdate = true; if (p.grup.parent) p.grup.parent.remove(p.grup); if (p.birak) p.birak(p); if (p.tampon) { tamponVer(p.tampon); p.tampon = null; } if (p.havuz) parcaBos.push(p); };
  function meyveSil(m) { const i = K.canli.indexOf(m); if (i >= 0) K.canli.splice(i, 1); m.grup.matrixAutoUpdate = true; if (m.grup.parent) m.grup.parent.remove(m.grup); if (m._cizik) { m._cizik.forEach(cizikVer); m._cizik = null; } m.bitti = true; if (MV.meyve && MV.meyve.birak) MV.meyve.birak(m); }
  K.temizle = function () { while (K.canli.length) meyveSil(K.canli[0]); while (K.parcalar.length) K.sil(K.parcalar[0]); };
  K.kirik = t => kirik(t);
  K.ekle = function (m) {
    m.x = m.x || 0; m.y = m.y || 0; m.z = m.z || 0; m.vx = m.vx || 0; m.vy = m.vy || 0; m.vz = m.vz || 0; m.donme = m.donme || V(0, 0, 0); m.bitti = false; m._p = {}; m._b = {}; m._es = 0; m._esH = 0; m._ex = 1; m._ey = 0; m._yas = 0; m._can0 = m.can; m._cizik = m.dev ? [] : null;
    const t = tn(m); if (t.govde && !t.ozelKes) hazirla(t.govde); if (m.dev) { if (!m.can) m.can = m._can0 = 6; if (t.govde && !t.ozelKes) kirik(t); }
    if (!m.grup.parent) ctx.sahne.add(m.grup); m.grup.position.set(m.x, m.y, m.z); K.canli.push(m); return m;
  };

  /* ================= 5) KESİŞ ANI ================= */
  const _n = V(0, 0, 0), _nl = V(0, 0, 0), _p = V(0, 0, 0), _sc = V(1, 1, 1), _gq = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _iq = new THREE.Quaternion(), _e = V(0, 1, 0), _k = V(0, 0, 0);
  let agir = null, taraf = 1, yv = null, taban = 1;
  K.yavas = function (oran, sn) { yv = { t: 0, oran: kis(oran, .2, 1), sn: sn || 4 }; }; K.yavasMi = () => !!yv && yv.t < yv.sn;
  function agirCekim(en, tut, don) { if (agir && agir.t < agir.tut + agir.don * .5 && agir.en <= en) return; agir = { t: 0, en, tut, don }; }
  function vur(m, f, dx, dy, px, py, hiz, dokunus) { // (dx,dy) kesiş yönü birim; (px,py) çizginin geçtiği nokta
    const t = tn(m), nx = -dy, ny = dx; let s = (px - m.x) * nx + (py - m.y) * ny; s = kis(s, -.28 * m.r, .28 * m.r);
    f.sira++; f.sonKes = MV.zaman.gercek; f.kx += m.x; f.ky += m.y; const cosk = kis(.18 + hiz / 48 * .6 + (f.sira - 1) * .15, .18, 1.25), son = !m.dev || --m.can <= 0;
    const o = { meyve: m, tur: m.tur, x: m.x + nx * s, y: m.y + ny * s, r: m.r, yx: dx, yy: dy, hiz, renk: t.renk || '#ff5a82', renk2: t.renk2 || '#ffc0d0', sira: f.sira, dev: !!m.dev, guc: m.guc || null, ozel: !!(t.ozel || m.ozel || m.tur === 'yildiz'), son, can: m.can || 0, kalan: m.dev ? kis(m.can / m._can0, 0, 1) : 0, coskun: cosk, dokunus: !!dokunus, avuc: dokunus === 2 };
    if (son) ayir(m, t, dx, dy, nx, ny, s, cosk, o); else { m._es = 0; m._esH = 3 + 1.6 * cosk; m._ex = dx; m._ey = dy; cizikAc(m, t, dx, dy, nx, ny, s); }
    if (m.dev) son ? agirCekim(.20, .16, .34) : agirCekim(.38, .035, .10); else agirCekim(.34 - .06 * Math.min(f.sira - 1, 3), .045 + .006 * Math.min(f.sira - 1, 3), .13);
    MV.olay('kes', o);
  }
  function govdeDonusum(m, t) { // gövde ağının dünyadaki yeri: _p, _gq, _sc
    m.grup.position.set(m.x, m.y, m.z); m.grup.matrixAutoUpdate = true; m.grup.updateMatrixWorld(true); let g = m._govde; if (!g) { m.grup.traverse(q => { if (!g && q.isMesh && q.geometry === t.govde) g = q; }); m._govde = g = g || m.grup; } g.matrixWorld.decompose(_p, _gq, _sc);
  }
  function ayir(m, t, dx, dy, nx, ny, s, cosk, o) {
    const t0 = performance.now(); govdeDonusum(m, t); const sc = _sc.x; _n.set(nx, ny, 0); _iq.copy(_gq).invert();
    if (t.ozelKes || !t.govde) { // üzüm gibi: tür kendi tanelerini saçar; dizi döndürürse taneleri ben uçururum, yoksa iki küçük dilim eklerim
      const L = t.ozelKes ? t.ozelKes(m, dx, dy, cosk) : null; if (Array.isArray(L)) dagit(m, L, sc, nx, ny, dx, dy, cosk, o); else if (t.dilim) for (let y = 1; y > -2; y -= 2) dilimParca(m, t, nx * y, ny * y, m.r * .3, 1, m.r * (6 + 4 * cosk) + 1.5, 1.2 + cosk, 2 + 1.5 * cosk + kis(m.vy, -3, 4) * .3, y * (1 + 1.5 * cosk), o, false); meyveSil(m); return; }
    if (m.dev) { devDagit(m, t, sc, dx, dy, cosk, o); meyveSil(m); return; }
    const h = hazirla(t.govde), A = tamponAl(), B = tamponAl(); _nl.copy(_n).applyQuaternion(_iq); if (t.eksen) _e.copy(t.eksen).normalize(); else _e.set(0, 1, 0); if (_e.dot(_nl) < 0) _e.negate();
    if (t.yuvarlak) _nl.copy(_e);
    const kay = kis(s / sc, -.28 * h.rb, .28 * h.rb); // düzlem hacim merkezinden kayar; iki parça da anlamlı kalsın
    let d = 0; for (let i = 0; i < 5; i++) { d = _nl.dot(h.m) + kay * (i ? .5 : 1) * (i > 2 ? 0 : 1); const say = kes(h, _nl.x, _nl.y, _nl.z, d, A, B), az = Math.min(A.hacim, B.hacim) / (h.hacim || 1); if (say === 1 && az > .2) break; if (say !== 1 && i < 4) _nl.lerp(_e, i > 2 ? 1 : .4).normalize(); }
    yukle(A); yukle(B); _hq.copy(_gq); _w.copy(_nl).applyQuaternion(_gq); _q.setFromUnitVectors(_w, _n); _hq.premultiply(_q); // kesit düzlemi parmak çizgisine hizalanır
    const usteki = ny >= 0 ? 1 : -1, C = _k.set(m.x, m.y, m.z);
    for (let i = 0; i < 2; i++) {
      const T = i ? B : A, y = i ? -1 : 1, p = parcaBos.pop() || parcaYap(), ek = t.ekler ? t.ekler.filter(e => ((e.merkez ? e.merkez.dot(_nl) : 1) - d > 0) === (y > 0)) : null; p.tampon = T; giydir(p, t, T.g, sc, T.m, ek); p.q0.copy(_gq); p.q1.copy(_hq); p.cm.copy(T.m).multiplyScalar(sc);
      _w.copy(T.m).multiplyScalar(sc).applyQuaternion(_hq); const ust = y === usteki, ry = MV.rnd();
      ucur(p, m, C.x + _w.x, C.y + _w.y, C.z + _w.z, { r: m.r * .8, renk: o.renk, renk2: o.renk2, nx: nx * y, ny: ny * y, dx, dy, vn: m.r * (7.2 + 4.2 * cosk) + 1.6 + 1.5 * kis(1 - m.r, 0, 1), buyu: .2 * kis(1.25 - m.r, 0, 1), vx: m.vx * .35 + nx * y * (.7 + .9 * cosk) + dx * (.35 + .9 * cosk) * (ust ? 1 : .5), vy: kis(m.vy, -3, 4) * .35 + (ust ? 2.4 : 1.2) + 1.5 * cosk, gz: ust ? -.75 : .55,
        kesitN: _v.copy(_n).multiplyScalar(-y).clone(), egik: .70 + .14 * ry, donH: (ust ? 1 : -1) * (dx >= 0 ? -1 : 1) * (.7 + 1.5 * cosk) * (.8 + .4 * ry), bek: .030, esne: .15 + .05 * cosk, coskun: cosk });
    }
    meyveSil(m); const ms = performance.now() - t0, q = K.olcum; q.n++; q.son = ms; q.top += ms; q.enCok = Math.max(q.enCok, ms);
  }
  /* özel türler (üzüm): meyve.js'in verdiği hazır parçalar dağılır: {grup, merkez (yerel), r, birak?} */
  function dagit(m, L, sc, nx, ny, dx, dy, cosk, o) {
    for (const e of L) { const p = e; p.q0 = p.q0 || new THREE.Quaternion(); p.q1 = p.q1 || new THREE.Quaternion(); p.eks = p.eks || V(1, 0, 0); p.donme = p.donme || V(0, 0, 0); p.ek = p.ek || []; p.havuz = false; p.q0.copy(_gq); p.q1.copy(_gq); _w.copy(e.merkez).multiplyScalar(sc).applyQuaternion(_gq); const l = Math.hypot(_w.x, _w.y) || 1, y = (_w.x * nx + _w.y * ny) >= 0 ? 1 : -1, a = MV.rnd(); let ax = _w.x / l * .6 + nx * y * .7, ay = _w.y / l * .6 + ny * y * .7; const q = Math.hypot(ax, ay) || 1; ax /= q; ay /= q;
      const sk = e.grup.scale.x; ucur(p, m, m.x + _w.x, m.y + _w.y, m.z + _w.z, { r: (e.r || .3) * sc, renk: o.renk, renk2: o.renk2, nx: ax, ny: ay, dx, dy, vn: m.r * (4 + 5 * a + 3 * cosk) + 1, vx: m.vx * .3 + ax * (1 + 2.2 * a) + dx * cosk, vy: kis(m.vy, -3, 4) * .3 + 1.5 + ay * 1.5 + 2.2 * a, gz: (a - .5) * 1.6, hedef: 0, donH: (a - .5) * 9, bek: .02, esne: .16, kucuk: e.kucuk !== false }); e.grup.scale.setScalar(e.olcek || sc || sk); }
  }

  /* ================= 6) DEV MEYVE: hazır kırık parçalar + kabukta parlak çizik ================= */
  const KIRIK = new Map();
  function kirik(t) { // üç eğik düzlemle 8 iri parça; bir kez hesaplanır
    let L = KIRIK.get(t.govde); if (L) return L; let P = [hazirla(t.govde)]; const c = P[0].m.clone(), e = (t.eksen || V(0, 1, 0)).clone().normalize(), a = Math.abs(e.x) < .8 ? V(1, 0, 0) : V(0, 0, 1); a.addScaledVector(e, -a.dot(e)).normalize(); const b = V(0, 0, 0).crossVectors(e, a);
    for (const n of [e.clone().addScaledVector(a, .16), a.clone().addScaledVector(b, .35).addScaledVector(e, -.10), b.clone().addScaledVector(a, -.30).addScaledVector(e, .14)]) { n.normalize(); const Y = []; for (const h of P) { const A = tamponAl(), B = tamponAl(); kes(h, n.x, n.y, n.z, n.dot(c), A, B); for (const T of [A, B]) { if (T.ni > 30 && T.hacim > P[0].hacim * .004) { const et = new Uint8Array(T.ni / 3).fill(1); et.fill(0, 0, T.kabuk / 3); Y.push(ag(T.v.slice(0, T.nv * AD), T.nv, T.I.slice(0, T.ni), T.ni, et)); } tamponVer(T); } } P = Y; }
    L = P.map(h => { const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(h.v, AD); [['position', 3, 0], ['normal', 3, 3], ['uv', 2, 6], ['dn', 3, 8]].forEach(q => g.setAttribute(q[0], new THREE.InterleavedBufferAttribute(ib, q[1], q[2]))); const k = [], i = []; for (let j = 0; j < h.nt; j++) (h.et[j] ? i : k).push(h.I[j * 3], h.I[j * 3 + 1], h.I[j * 3 + 2]); g.setIndex(k.concat(i)); g.addGroup(0, k.length, 0); g.addGroup(k.length, i.length, 1); return { g, m: h.m.clone(), hacim: h.hacim }; });
    KIRIK.set(t.govde, L); return L;
  }
  function devDagit(m, t, sc, dx, dy, cosk, o) {
    const L = kirik(t), c = hazirla(t.govde).m;
    L.forEach((e, i) => { const p = parcaBos.pop() || parcaYap(), ek = t.ekler ? t.ekler.filter(q => { let en = 0, uz = 1e9; L.forEach((w, j) => { const u = q.merkez ? w.m.distanceTo(q.merkez) : j; if (u < uz) { uz = u; en = j; } }); return en === i; }) : null; p.tampon = null; giydir(p, t, e.g, sc, e.m, ek); p.q0.copy(_gq); p.q1.copy(_gq); p.cm.set(0, 0, 0);
      _w.copy(e.m).sub(c).applyQuaternion(_gq).normalize(); const kn = _w.clone().negate(), a = MV.rnd(), l = Math.hypot(_w.x, _w.y) || 1, ax = _w.x / l, ay = _w.y / l; _w.copy(e.m).multiplyScalar(sc).applyQuaternion(_gq);
      ucur(p, m, m.x + _w.x, m.y + _w.y, m.z + _w.z, { r: m.r * .45, renk: o.renk, renk2: o.renk2, nx: ax, ny: ay, dx: ax, dy: ay, vn: m.r * (8 + 3.5 * a) + 3, vx: ax * (3.4 + 2.6 * a) + dx * .6, vy: ay * 1.6 + 3.2 + 1.8 * a, gz: _w.z * .3, kesitN: kn, egik: .45, donH: (a - .5) * 3.4, bek: .04, esne: .14, dev: true, coskun: 1 }); });
    if (t.dilim) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + MV.rnd() * .5, b = MV.rnd(); dilimParca(m, t, Math.cos(a), Math.sin(a), m.r * .7, .55 + .25 * b, m.r * (9 + 6 * b) + 3, 3 + 3 * b, 5 + 2 * b, (b - .5) * 9, o, true); }
  }
  function dilimParca(m, t, ax, ay, uz, y, vn, vx, vy, donH, o, dev) { // meyvenin hazır küçük dilimi parça olarak uçar
    const p = parcaBos.pop() || parcaYap(), g = t.dilim.geo; if (!g.attributes.dn) MV.yumusakN(g); p.tampon = null; p.et.geometry = g; p.kn.geometry = MV.sadeGeo(g); /* iPad: çizgi az üçgenli */ p.et.material = t.dilim.mat; p.kn.material = kontur(t.dilim.kalin || 6); p.ic.scale.setScalar(y); p.ic.position.set(0, 0, 0); p.ek.forEach(q => { q.a.visible = q.b.visible = false; }); p.q0.identity(); p.q1.identity(); p.cm.set(0, 0, 0);
    return ucur(p, m, m.x + ax * uz, m.y + ay * uz, dev ? 1.2 : .6, { r: .6 * y, renk: o.renk, renk2: o.renk2, nx: ax, ny: ay, dx: ax, dy: ay, vn, vx: ax * vx, vy: ay * 3 + vy, gz: dev ? 1.2 : .8, hedef: 0, donH, bek: .02, esne: .1, kucuk: true, dev });
  }
  /* çizik: gerçek bir yarık gibi. Üç kat (önce bütün mürekkepler, sonra kabuk açıkları, sonra etler) → kesişen çizikler tek oyuk gibi birleşir. En çok 3; eskisi kapanır. */
  const cizikBos = [], CN = 32, ET = { karpuz: ['#ff4a6c', '#f4fbd2', '#3e182c'], portakal: ['#ffa62e', '#fff2cf', ''], cilek: ['#ff7f8c', '#ffdcd8', ''], ananas: ['#ffdc52', '#fff2a6', ''], elma: ['#fff0c0', '#fffdf0', ''], seftali: ['#ffb84a', '#ffe3a6', ''], kivi: ['#86cf36', '#dcf392', '#2c2030'],
    hindistan: ['#ffffff', '#d8a06a', ''], mango: ['#ff9d22', '#ffd866', ''], nar: ['#ff3f7c', '#fff0c4', ''], ahududu: ['#ff6f9f', '#ffd0df', ''], ejder: ['#fff6fb', '#ff8cc8', '#2c2030'], incir: ['#ff6f86', '#ffe6cf', '#ffe08a'] };
  const CV = 'attribute float yan; varying vec3 vU; void main(){ vU=vec3(uv,yan); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const CF = `varying vec3 vU; uniform float uT,uB,uL,uKat,uCek,uTo; uniform vec3 uE,uP,uM,uC; float h1(float x){ return fract(sin(x*127.1+uTo)*43758.5453); }
    void main(){ float ac=min(1.,uT/.09), t=vU.x, y=vU.y, b=pow(max(0.,sin(3.14159*clamp(t/ac,0.,1.))),.72)*step(t,ac)*uB, w=fwidth(y)*.9+1e-4, k=b-abs(y)-uKat*.17; float al=smoothstep(0.,w*1.6,k); if(al<=0.) discard;
      vec3 c=uM; if(uKat>.5) c=uP; if(uKat>1.5){ float ust=k-y*vU.z*.9; c=mix(uE,min(uE*1.12+.06,1.),smoothstep(.1,-.5,y*vU.z)); c=mix(uE*vec3(.70,.58,.66),c,smoothstep(.02,.02+w+.05,b-.34-.20-y*vU.z)); // üst dudağın gölgesi: içeri oyuk
        if(uCek>.5){ float N=max(2.,floor(uL/1.15)), q=t*N, id=floor(q); vec2 z=vec2((fract(q)-.5-(h1(id)-.5)*.3)*uL/N,y*vU.z+.10+(h1(id+9.)-.5)*.16); z.x+=z.y*(h1(id+3.)-.5)*.5; vec2 e=z/vec2(.115,.19); e.x*=1.+.4*e.y; float dd=length(e), ww=w/.12, ic=step(.62,b)*step(.2,h1(id+5.)+.15); c=mix(c,uC,(1.-smoothstep(1.-ww,1.+ww,dd))*ic); c=mix(c,vec3(1.),(1.-smoothstep(.30-ww,.30+ww,length(e-vec2(-.3,.35))))*ic*.9); } }
      if(uKat>.5) c=mix(c,vec3(1.,.99,.92),exp(-max(0.,uT-.05)*9.)); // ilk an ışıl ışıl
      gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
    }`;
  function cizikYap() {
    const g = new THREE.BufferGeometry(), I = [], n = (CN + 1) * 3; for (let i = 0; i < CN; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('yan', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(I);
    const u = { uT: { value: 0 }, uB: { value: 1 }, uL: { value: 10 }, uCek: { value: 0 }, uTo: { value: 0 }, uE: { value: new THREE.Color() }, uP: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uM: { value: MV.MUREKKEP } }, o = new THREE.Group();
    for (let k = 0; k < 3; k++) { const mt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, uniforms: Object.assign({ uKat: { value: k } }, u), vertexShader: CV, fragmentShader: CF }), q = new THREE.Mesh(g, mt); q.frustumCulled = false; q.renderOrder = 3 + k * .1; o.add(q); }
    return { o, u, g, kapan: 0, n: V(0, 0, 0) };
  }
  const cizikVer = c => { if (c.o.parent) c.o.parent.remove(c.o); cizikBos.push(c); };
  function cizikAc(m, t, dx, dy, nx, ny, s) { // kesişin kabukta bıraktığı parlak yarık: gerçek düzlem-kabuk kesişimi
    if (!t.govde || t.ozelKes) return; govdeDonusum(m, t); const h = hazirla(t.govde), A = tamponAl(), B = tamponAl(); _iq.copy(_gq).invert(); const eg = s >= 0 ? -.34 : .34, ek = Math.hypot(1, eg), s0 = s / _sc.x, d0 = (s0 + eg * Math.sqrt(Math.max(0, h.rb * h.rb * .8 - s0 * s0))) / ek; _nl.set(nx / ek, ny / ek, eg / ek).applyQuaternion(_iq); kes(h, _nl.x, _nl.y, _nl.z, _nl.dot(h.m) + d0, A, B); /* eğik düzlem: yarık kürenin yuvarlağını izleyen yay olur */ tamponVer(A); tamponVer(B);
    let H = HALKA[0]; for (const q of HALKA) if (q.alan > H.alan) H = q; if (!H) return; const cam = _v.set(ctx.kamera.position.x - m.x, ctx.kamera.position.y - m.y, ctx.kamera.position.z).normalize().applyQuaternion(_iq), yl = _w.set(dx, dy, 0).applyQuaternion(_iq);
    const Y = []; for (const p of H) { const o = p.i * 8; const b0 = Math.hypot(KP[o + 3], KP[o + 4], KP[o + 5]) || 1; if ((KP[o + 3] * cam.x + KP[o + 4] * cam.y + KP[o + 5] * cam.z) / b0 > .40) Y.push([KP[o] * yl.x + KP[o + 1] * yl.y + KP[o + 2] * yl.z, KP[o], KP[o + 1], KP[o + 2], KP[o + 3] / b0, KP[o + 4] / b0, KP[o + 5] / b0]); } if (Y.length < 4) return; Y.sort((a, b) => a[0] - b[0]);
    const c = cizikBos.pop() || cizikYap(), P = c.g.attributes.position.array, U = c.g.attributes.uv.array, W = c.g.attributes.yan.array, a0 = Y[0][0], a1 = Y[Y.length - 1][0], en = h.rb * .115, ust = ny >= 0 ? 1 : -1; let j = 0;
    for (let i = 0; i <= CN; i++) { const q = a0 + (a1 - a0) * i / CN; while (j < Y.length - 2 && Y[j + 1][0] < q) j++; const a = Y[j], b = Y[j + 1], k = kis((q - a[0]) / (b[0] - a[0] || 1), 0, 1), f = z => a[z] + (b[z] - a[z]) * k, X = f(1) - h.m.x, Q = f(2) - h.m.y, Z = f(3) - h.m.z, R = Math.hypot(X, Q, Z);
      for (let y = 0; y < 3; y++) { const e = (1 - y) * en, x1 = X + _nl.x * e, y1 = Q + _nl.y * e, z1 = Z + _nl.z * e, l = (R + h.rb * (m.tur === 'ananas' ? .05 : .022)) / (Math.hypot(x1, y1, z1) || 1), v = i * 3 + y, o = v * 3; P[o] = h.m.x + x1 * l; P[o + 1] = h.m.y + y1 * l; P[o + 2] = h.m.z + z1 * l; U[v * 2] = i / CN; U[v * 2 + 1] = 1 - y; W[v] = ust; } } // kenarlar kürenin üstüne oturur
    c.g.attributes.position.needsUpdate = c.g.attributes.uv.needsUpdate = c.g.attributes.yan.needsUpdate = true; const rk = ET[m.tur] || [t.renk || '#ff5a82', t.renk2 || '#ffe0e8', '']; c.u.uT.value = 0; c.u.uB.value = 1; c.kapan = 0; c.u.uL.value = (a1 - a0) * 1.15 / en; c.u.uTo.value = Math.floor(MV.rnd() * 50); c.u.uE.value.set(rk[0]); c.u.uP.value.set(rk[1]); c.u.uCek.value = rk[2] ? 1 : 0; if (rk[2]) c.u.uC.value.set(rk[2]);
    c.n.copy(_nl); let acik = 0; for (let i = m._cizik.length - 1; i >= 0; i--) { const q = m._cizik[i]; if (!q.kapan && (Math.abs(q.n.dot(_nl)) > .90 || ++acik > 2)) q.kapan = 1; } // aynı yöndeki de kapanır: çift uç olmasın. // en çok 3 yarık: en eskisi kapanır
    (m._govde.isMesh ? m._govde.parent : m._govde).add(c.o); if (m._govde.isMesh) { c.o.position.copy(m._govde.position); c.o.quaternion.copy(m._govde.quaternion); c.o.scale.copy(m._govde.scale); } m._cizik.push(c);
  }

  /* ================= 7) PARMAK VE İSABET ================= */
  const P = new Map(), simdi = e => MV.elle || !e ? MV.zaman.gercek * 1000 : e.timeStamp;
  const isabetR = m => m.dev ? m.r * 1.02 : m.r * 1.1 + .66; // küçük parmak ıskalamasın
  K.bas = function (id, x, y, t) {
    t = t == null ? MV.zaman.gercek * 1000 : t; const f = { id, x, y, t, t0: t, bx: x, by: y, yol: 0, iz: [[x, y, t]], sira: 0, kx: 0, ky: 0, sonKes: 0, aday: null, hiz: 0 }; P.set(id, f); let en = 1e9;
    if (MV.durum.mod !== 'durdu') for (const m of K.canli) { const u = Math.hypot(m.x - x, m.y - y); if (u < isabetR(m) + .12 && u < en) { en = u; f.aday = m; } } MV.olay('parmak', { id, x, y, px: x, py: y, hiz: 0, faz: 'bas' });
  };
  K.cek = function (id, x, y, t) {
    const f = P.get(id); if (!f) return; t = t == null ? MV.zaman.gercek * 1000 : t; const px = f.x, py = f.y, L = Math.hypot(x - px, y - py); if (L < 1e-3) return;
    f.x = x; f.y = y; f.t = t; f.yol += L; const z = f.iz; z.push([x, y, t]); while (z.length > 2 && (z.length > 40 || (t - z[0][2] > 90 && Math.hypot(z[1][0] - x, z[1][1] - y) > .7))) z.shift();
    let i = z.length - 2, u = L; while (i > 0 && t - z[i][2] < 45) { u += Math.hypot(z[i][0] - z[i - 1][0], z[i][1] - z[i - 1][1]); i--; } f.hiz = Math.min(140, u / Math.max(.006, (t - z[i][2]) / 1000));
    MV.olay('parmak', { id, x, y, px, py, hiz: f.hiz, faz: 'cek' }); if (MV.durum.mod === 'durdu') return;
    i = z.length - 2; while (i > 0 && Math.hypot(z[i][0] - x, z[i][1] - y) < .7) i--; let dx = x - z[i][0], dy = y - z[i][1], l = Math.hypot(dx, dy); if (l < .05) { dx = x - px; dy = y - py; l = L; } dx /= l; dy /= l; // titremesiz yön
    for (let k = K.canli.length - 1; k >= 0; k--) { const m = K.canli[k]; if (m && kesilir(m)) dene(f, m, px, py, x, y, L, dx, dy); }
  };
  const kesilir = m => m.sus || MV.durum.mod === 'oyun' || MV.durum.mod === 'dev' || MV.durum.mod === 'kutlama';
  function dene(f, m, px, py, x, y, L, dx, dy) {
    const R = isabetR(m), ux = (x - px) / L, uy = (y - py) / L, tx = m.x - px, ty = m.y - py, yk = tx * ux + ty * uy, d2 = tx * tx + ty * ty - yk * yk; let g = m._p[f.id]; const kok = R * R - d2;
    let a = 0, b = -1; if (kok > 0) { const w = Math.sqrt(kok); a = Math.max(0, yk - w); b = Math.min(L, yk + w); } // doğru parçasının daire içindeki bölümü a..b
    if (b < a) { m._p[f.id] = null; return; }
    if (!g) g = m._p[f.id] = { x: px + ux * a, y: py + uy * a, vurdu: false, dx: 0, dy: 0, t: 0 };
    const ox = px + ux * b, oy = py + uy * b, yer = Math.hypot(ox - g.x, oy - g.y), ters = g.vurdu && g.dx * dx + g.dy * dy < -.2;
    if (g.vurdu) { if (!(ters ? yer > m.r * .45 : yer > m.r * (g.bas ? .7 : 1.5)) || MV.zaman.gercek - g.t < .24) { if (b < L) m._p[f.id] = null; return; } }
    const gecti = yk <= b + 1e-6 && yer > m.r * .22, girdi = yer > (R - m.r) + m.r * .10; // en yakın noktayı geçti ya da görünen kabuğa girdi
    if ((gecti || girdi) && !(m.dev && MV.zaman.gercek - (m._sonVur || -1) < .12)) { m._sonVur = MV.zaman.gercek; vur(m, f, dx, dy, ox, oy, f.hiz, false); g.vurdu = true; g.x = ox; g.y = oy; g.dx = dx; g.dy = dy; g.bas = false; g.t = MV.zaman.gercek; m._b[f.id] = { t: 0, en: 1e9, vurdu: g.t }; } if (b < L) m._p[f.id] = null;
  }
  /* duran parmak: ~0,16 sn meyvenin üstündeyse ya da meyve üstünden geçip gidiyorsa kes; aynı meyveye (dev) ~0,6 sn sonra yeniden */
  function hazirYon() { taraf = -taraf; return (taraf > 0 ? .62 : 2.52) + (MV.rnd() - .5) * .3; }
  const devYon = m => m._yon = (m._yon == null ? .5 : m._yon) + 1.05 + MV.rnd() * .5; // dev: her dokunuş başka yönde
  function basili(f, rdt) { // f.basT: ne zamandır basılı; uzun süredir duran parmak (dayanan avuç) yalnız dinozorların üstündeki meyveyi keser, seriye sayılmaz
    f.basT = (f.basT || 0) + rdt; const avuc = f.basT > 1.2;
    for (let k = K.canli.length - 1; k >= 0; k--) {
      const m = K.canli[k]; if (!m || !kesilir(m)) continue; if (avuc && !m.dev && m.y < MV.alan.y0 + 1.3 + 3.9 * MV.BOY.dino) { m._b[f.id] = null; continue; } const u = Math.hypot(m.x - f.x, m.y - f.y), b = m._b[f.id], g = m._p[f.id]; if (u > m.r * 1.05) { if (b) { if (b.en < m.r * .9 && b.t > 0 && !b.vurdu) dokunKes(f, m, b); else if (!m.dev) m._b[f.id] = null; else b.t = 0; } continue; }
      if (!b) { m._b[f.id] = { t: rdt, en: u, vurdu: 0 }; continue; } b.t += rdt; b.en = Math.min(b.en, u);
      if (MV.zaman.gercek - Math.max(b.vurdu || -9, g && g.vurdu ? g.t : -9) < .6) continue; if (b.t >= .16) dokunKes(f, m, b);
    }
  }
  function dokunKes(f, m, b) { // meyve hızlıysa parmağın meyveye göre yönünde, değilse hazır çapraz
    const v = Math.hypot(m.vx, m.vy), z = MV.zaman.gercek; let a = m.dev ? devYon(m) : hazirYon(); if (!m.dev && v > 3.5) a = Math.atan2(-m.vy, -m.vx); b.vurdu = z; b.t = 0; b.en = 1e9; m._sonVur = z; m._p[f.id] = { x: f.x, y: f.y, vurdu: true, bas: true, dx: Math.cos(a), dy: Math.sin(a), t: z }; const avuc = f.basT > 1.2; vur(m, f, Math.cos(a), Math.sin(a), f.x, f.y, 20, avuc ? 2 : true); if (avuc) { f.sira = 0; f.kx = f.ky = 0; }
  }
  function seriBitir(f) { if (f.sira >= 3) MV.olay('seri', { n: f.sira, x: f.kx / f.sira, y: f.ky / f.sira }); f.sira = 0; f.kx = f.ky = 0; }
  K.parmak = function (id, x, y, faz) { if (faz === 'bas') K.bas(id, x, y); else { if (!P.has(id)) K.bas(id, x, y); K.cek(id, x, y); if (faz === 'birak') K.birak(id); } };
  K.kes = function (m, yx, yy) { const l = Math.hypot(yx, yy) || 1; if (K.canli.indexOf(m) >= 0) vur(m, { sira: 0, kx: 0, ky: 0 }, yx / l, yy / l, m.x, m.y, 22, false); };
  K.birak = function (id, t) {
    const f = P.get(id); if (!f) return; P.delete(id); t = t == null ? MV.zaman.gercek * 1000 : t; const m = f.aday;
    if (MV.durum.mod !== 'durdu') { if (m && !m.bitti && kesilir(m) && Math.hypot(f.x - f.bx, f.y - f.by) < .6 && t - f.t0 < 600 && !(m._p[id] && m._p[id].vurdu) && !(m._b[id] && m._b[id].vurdu)) { const a = m.dev ? devYon(m) : hazirYon(); vur(m, f, Math.cos(a), Math.sin(a), m.x, m.y, 20, true); } // kısa dokunuş: hazır çapraz kesiş
      else for (let k = K.canli.length - 1; k >= 0; k--) { const q = K.canli[k], g = q && q._p[id]; if (g && !g.vurdu && kesilir(q)) { const dx = f.x - g.x, dy = f.y - g.y, l = Math.hypot(dx, dy); if (l > q.r * .2) vur(q, f, dx / l, dy / l, f.x, f.y, f.hiz, false); } } }
    for (const q of K.canli) if (q._p) { delete q._p[id]; delete q._b[id]; } MV.olay('parmak', { id, x: f.x, y: f.y, px: f.x, py: f.y, hiz: f.hiz, faz: 'birak' }); seriBitir(f);
  };
  function dinle() {
    const dugme = e => e.target && e.target.closest && e.target.closest('button,a,input,[data-dugme],.dugme'), S = { passive: false };
    addEventListener('pointerdown', e => { if (dugme(e) || (e.pointerType === 'mouse' && e.button !== 0)) return; const p = MV.dunya(e.clientX, e.clientY); K.bas(e.pointerId, p.x, p.y, simdi(e)); }, S);
    addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (L && L.length > 1) for (const c of L) { const p = MV.dunya(c.clientX, c.clientY); K.cek(e.pointerId, p.x, p.y, simdi(c)); } const p = MV.dunya(e.clientX, e.clientY); K.cek(e.pointerId, p.x, p.y, simdi(e)); }, S);
    const son = e => K.birak(e.pointerId, simdi(e)); addEventListener('pointerup', son); addEventListener('pointercancel', son);
    ['touchstart', 'touchmove', 'gesturestart', 'dblclick'].forEach(a => addEventListener(a, e => { if (!dugme(e) && e.cancelable) e.preventDefault(); }, S)); // kaydırma, yakınlaştırma, büyüteç yok
    const hepsiniBirak = () => Array.from(P.keys()).forEach(id => { if (typeof id === 'number') K.birak(id); }); // iPad'de uygulama değişince parmak takılı kalmasın
    addEventListener('blur', hepsiniBirak); addEventListener('pagehide', hepsiniBirak); document.addEventListener('visibilitychange', () => { if (document.hidden) hepsiniBirak(); });
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.isPrimary) Array.from(P.keys()).forEach(id => { if (typeof id === 'number' && id !== e.pointerId) K.birak(id); }); }, true);
  }

  /* ================= 8) HAREKET ================= */
  function guncelle(dt) {
    const rdt = MV.durum.mod === 'durdu' ? 0 : ctx.dtGercek, z = MV.zaman, a = MV.alan;
    let ol = 1; if (agir) { agir.t += rdt; const k = agir.t < agir.tut ? 0 : (agir.t - agir.tut) / agir.don; if (k >= 1) agir = null; else ol = agir.en + (1 - agir.en) * k * k * (3 - 2 * k); }
    if (yv) { yv.t += rdt; const ic = yv.t < yv.sn; taban = MV.yak(taban, ic ? yv.oran : 1, ic ? 7 : 3.5, rdt); if (!ic && taban > .985) { taban = 1; yv = null; } } z.olcek = Math.min(ol, taban);
    if (!rdt) return;
    P.forEach(f => { if (f.sira && z.gercek - f.sonKes > .5) seriBitir(f); }); // parmağını hiç kaldırmayan çocuk da seriyi alsın
    for (let i = K.canli.length - 1; i >= 0; i--) {
      const m = K.canli[i], g = m.grup; m._yas += dt;
      if (m.dev) { // yerini ve dönüşünü oyun.js yürütür; ben yalnız vuruş yaylanması ve çizikler
        const n = Math.max(1, Math.ceil(rdt / .012)), h = rdt / n; for (let j = 0; j < n; j++) { m._esH += (-m._es * 420 - m._esH * 11) * h; m._es += m._esH * h; } if (m._cizik) for (let j = m._cizik.length - 1; j >= 0; j--) { const c = m._cizik[j]; c.u.uT.value += rdt; if (c.kapan && (c.u.uB.value -= rdt * 5) <= 0) { m._cizik.splice(j, 1); cizikVer(c); } }
      } else if (m.surucu) { const ox = m.x, oy = m.y, hx = m.vx, hy = m.vy; try { m.surucu(m, dt); } catch (e) { m.surucu = null; MV.hata(e, 'surucu'); } if (dt > 0 && m.vx === hx && m.vy === hy) { m.vx = kis((m.x - ox) / dt, -30, 30); m.vy = kis((m.y - oy) / dt, -30, 30); } if (m.bitti) continue;
      } else { const G = m.g || K.G; m.vy -= G * dt; m.x += m.vx * dt; m.y += m.vy * dt + G * dt * dt * .5; m.z += m.vz * dt; }
      const w = m.donme, wz = w.z, l = Math.hypot(w.x, w.y, wz); if (l > 1e-4 && dt) { _q.setFromAxisAngle(_v.set(w.x / l, w.y / l, wz / l), l * dt); g.quaternion.premultiply(_q); } g.position.set(m.x, m.y, m.z);
      if (m.dev && Math.abs(m._es) + Math.abs(m._esH) * .02 > .002) esnet(g, m._ex, m._ey, 1 + m._es * .55, 1 - m._es * .6); else g.matrixAutoUpdate = true;
      if (!m.dev && !m.surucu && m.vy < 0 && m.y < a.y0 - m.r * 1.3 - .3) { meyveSil(m); MV.olay('dustu', { meyve: m }); }
    }
    P.forEach(f => basili(f, rdt)); uzumKucult(rdt); const tavan = MV.guvenli ? MV.guvenli.ust : a.y1;
    for (let i = K.parcalar.length - 1; i >= 0; i--) {
      const p = K.parcalar[i]; if (p.bitti) { K.sil(p); continue; } if (p.kapildi) { p.grup.matrixAutoUpdate = p.ic.visible = true; continue; } // artık dino.js yürütüyor
      p.yas += rdt; const t = p.yas - p.bek; if (t > 0) {
        const s = Math.exp(-12.5 * rdt), yol = p.vn * (1 - s) / 12.5; p.vn *= s; const y0 = p.y; p.x += p.nx * yol; p.y += p.ny * yol; // "pat": gerçek zamanda, ağır çekimden etkilenmez
        p.vy = Math.max(-13.5, p.vy - 19 * yum(0, .38, t) * dt); p.vx *= Math.exp(-.35 * dt); p.x += p.vx * dt; p.y += p.vy * dt; const ta = tavan - p.r, yu = p.y - y0; if (yu > 0 && p.y > ta - 1.6) { const kal = 1 - yum(ta - 1.6, ta, p.y); p.y = y0 + yu * kal; p.x += yu * (1 - kal) * .7 * (Math.abs(p.nx) > .15 ? Math.sign(p.nx) : p.vx < 0 ? -1 : 1); if (p.vy > 0) p.vy *= Math.exp(-9 * (1 - kal) * dt); } // üstte kararan şeride girmesin: yukarı itiş yana döner
        if (p.y > ta) p.y = MV.yak(p.y, ta, 5, rdt); p.z = p.z0 + p.gz * yum(0, .22, t);
        const n = Math.max(1, Math.ceil(rdt / .012)), h = rdt / n; for (let j = 0; j < n; j++) { p.acHiz += ((p.hedef - p.aci) * 150 - p.acHiz * 15) * h; p.aci += p.acHiz * h; } p.donH *= Math.exp(-.5 * dt); p.don += p.donH * (dt * .5 + rdt * .5); p.donme.copy(p.eks).multiplyScalar(p.acHiz); p.donme.z += p.donH;
      } else { p.x += p.vx * dt * .3; p.y += p.vy * dt * .3; }
      if (p.dev && !p.kucuk) p.grup.scale.setScalar(1 - .36 * yum(.02, .38, t)); // iri parçalar uçarken küçülür: ekranı ve yavruları kapatmasın
      else if (p.buyu) p.grup.scale.setScalar(1 + p.buyu * yum(.01, .13, p.yas)); // küçük meyvenin yarımları açılırken biraz irileşir: içi görünsün, kesiş doyursun
      p.ic.visible = Math.abs(p.x) - p.r * 1.4 < a.x1 && p.y + p.r * 1.4 > a.y0; /* ekran dışındaki yarım çizilmesin */ ciz(p); if (p.y < a.y0 - 1.6 && p.vy < 0) K.sil(p);
    }
  }
  function uzumKucult(rdt) { // saçılan üzüm taneleri yavruların yüzünü kapatmasın: başlarının üstünde küçülüp kaybolur
    const L = MV.uzumTaneleri, y = MV.alan.y0 + 4.5; if (L) for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.var && o.v.y < 0 && o.p.y < y) { o.r *= Math.exp(-14 * rdt); if (o.r < .03) o.var = false; } }
  }
  /* açılışta: ağ hazırlığı, tamponlar ve gölgelendiriciler ısınır; ilk kesişte takılma olmaz */
  const nefes = () => MV.nefes ? MV.nefes() : null;
  const baskaYerin = ad => { if (MV.YERLER && MV.kayit) for (const y in MV.YERLER) if (MV.YERLER[y].ozel.indexOf(ad) >= 0) return y !== MV.kayit.v.yer; return false; };
  MV.on('yer', () => { if (!K.isindi) return; let i = 0; for (const ad of (MV.YERLER[MV.kayit.v.yer] || { ozel: [] }).ozel) { const t = MV.meyve.tanim[ad]; if (t && t.govde && !t.ozelKes && !KIRIK.has(t.govde)) setTimeout(() => kirik(t), 60 * ++i); } }); // o yerin dev meyvesi şimdiden hazır
  async function isit() {
    const T = MV.meyve && MV.meyve.tanim, s = new THREE.Scene(), L = []; for (let i = 0; i < 20; i++) L.push(tamponYap()); const g = new THREE.BoxGeometry(.01, .01, .01); MV.yumusakN(g);
    for (const ad in T || {}) { const t = T[ad]; if (t.govde && !t.ozelKes) { const h = hazirla(t.govde); if (h.acik) console.warn('kesme: ' + ad + ' gövdesi kapalı değil, açık kenar ' + h.acik); if (h.nt * 1.4 > TI / 3 || h.nv * 1.3 > TV) console.warn('kesme: ' + ad + ' gövdesi çok ayrıntılı ' + h.nt); const A = L[0], B = L[1], e = (t.eksen || _e).clone().normalize(); for (let k = 0; k < 6; k++) kes(h, e.x, e.y, e.z, e.dot(h.m), A, B); await nefes(); if (!baskaYerin(ad)) { kirik(t); await nefes(); if (t.iri) { kirik(t.iri); await nefes(); } } /* dev meyvenin parçaları da açılışta: her turun dev anında 15-22 ms takılıyordu */ } [t.kabuk, t.ic].forEach(m => { if (m) s.add(new THREE.Mesh(g, m)); }); kontur(t.kalin || 8, true); (t.ekler || []).forEach(e => { if (e.kalin) kontur(e.kalin); }); }
    kontur(6); KONTUR.forEach(m => s.add(new THREE.Mesh(g, m))); L.forEach(t => { t.nv = 3; t.ni = t.kabuk = 3; yukle(t); s.add(new THREE.Mesh(t.g, kontur(6))); }); for (let i = 0; i < 6; i++) { const c = cizikYap(); s.add(c.o); cizikBos.push(c); }
    s.traverse(o => { o.frustumCulled = false; }); try { if (MV.isitParca) await MV.isitParca(s); else ctx.cizici.render(s, ctx.kamera); } catch (e) { MV.hata(e, 'kesme ısıtma'); } cizikBos.forEach(c => c.o.parent && c.o.parent.remove(c.o)); L.forEach(tamponVer); for (let i = 0; i < 20; i++) parcaBos.push(parcaYap()); g.dispose(); K.isindi = true;
  }
  K.bilgi = () => ({ tampon: nTampon, bosTampon: bos.length, parca: K.parcalar.length, bosParca: parcaBos.length, canli: K.canli.length });
  MV.ekle({ ad: 'kesme', sira: 20, kur(c) { ctx = c; dinle(); }, guncelle });
  if (MV.hazirlik) MV.hazirlik.push(isit); else MV.on('hazir', isit); const hizla = () => { agir = yv = null; taban = 1; MV.zaman.olcek = 1; }; MV.on('tekrar', hizla); MV.on('menu', hizla); MV.on('basla', () => { if (MV.durum.mod === 'son') hizla(); });
  MV.on('mod', e => { if (yv && e.mod !== 'oyun' && e.mod !== 'durdu') yv.t = yv.sn; }); // dev meyve gelirken zaman yine olağan
})();
