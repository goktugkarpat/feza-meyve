/* Karlı tepenin canlıları: kızaklı yavru penguen ve kardan adam (kemikli modeller, bütün hareket kodla). Sahibi: suskar ajanı; sahneye yer_kar.js bağlar.
   MV.susKar.kur(ctx, ust) → Promise<{penguen, kardan} | null>        modelleri yükler (model/sus_penguen.js, sus_kardan.js)
   MV.susKar.yerlestir({ zemin: x=>y, kardan:{x, y, boy}, penguen:{boy, x0, x1, dur, bekle} })   z=0 biriminde; ekran değişince yeniden çağrılır
   MV.susKar.guncelle(dt, t)   her kare · MV.susKar.gec()   penguen hemen gelsin · MV.susKar.ton([r,g,b])   ışık rengi (vadininkiyle aynı)
   kardan.yap('sapka'|'alkis'|'erime'|'hop') · penguen.yap('salla'|'silkin'|'hop') */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, kis = MV.kis, yum = MV.yum, yak = MV.yak, say = (a, b) => a + (b - a) * MV.rnd(), Z = -12;
  const v0 = new THREE.Vector3(), m0 = new THREE.Matrix4();
  let P = null, K = null, golge = null, top_ = null, kurulan = null, D = 1, yer = null, senlik = false, kesT = 0, kesX = 0, kesY = 0;

  /* ---------- araçlar ---------- */
  /* kare(t, [t0,d0, t1,d1, …]): yumuşak ara değer */
  function kare(t, A) { if (t <= A[0]) return A[1]; for (let i = 2; i < A.length; i += 2) if (t < A[i]) { const u = (t - A[i - 2]) / (A[i] - A[i - 2]), s = u * u * (3 - 2 * u); return A[i - 1] + (A[i + 1] - A[i - 1]) * s; } return A[A.length - 1]; }
  /* yaylı kanallar: hedefe f hızında gider, s<1 ise taşıp yerleşir */
  function yaylar(L) { const o = { ad: Object.keys(L), h: {}, x: {}, v: {}, f: {}, s: {} }; for (const k of o.ad) { o.h[k] = o.x[k] = L[k][2] || 0; o.v[k] = 0; o.f[k] = L[k][0] * 2 * PI; o.s[k] = L[k][1]; } return o; }
  function yaylan(o, dt) { const n = Math.max(1, Math.ceil(dt / .009)), d = dt / n; for (let i = 0; i < o.ad.length; i++) { const k = o.ad[i], f = o.f[k], c = 2 * f * o.s[k]; let x = o.x[k], v = o.v[k]; for (let j = 0; j < n; j++) { v += ((o.h[k] - x) * f * f - c * v) * d; x += v * d; } o.x[k] = x; o.v[k] = v; } }

  function dosya(ad) { return MV.model['sus_' + ad] ? Promise.resolve() : new Promise(t => { const e = document.createElement('script'); e.async = true; e.src = 'model/sus_' + ad + '.js'; e.onload = e.onerror = () => t(); document.body.appendChild(e); }); }
  async function model(ad, ust) {
    await dosya(ad); if (!MV.model['sus_' + ad]) return null; const g = await MV.modelYukle('sus_' + ad), C = { ad, g: new THREE.Group(), K: {}, bak: { x: 0, y: 0 }, kirpT: say(.6, 3), kirp: 0, is: null, isT: 0, bosT: say(1.5, 3), faz: say(0, 6) }, ag = [];
    g.scene.traverse(o => { if (o.isSkinnedMesh) ag.push(o); else if (o.name) { C.K[o.name] = o; o.rotation.order = 'YXZ'; o.userData.p = o.position.clone(); } });
    for (const o of ag) { // gözler dokunun alt köşesinde: gölge almaz; kar ve yüz beyazı kirli görünmesin diye yarı gölge
      o.material = MV.boya({ map: o.material.map, isl: 0, yum: .13, desen: 'if(vU.y>.736&&vU.x<.264) duz=.72; else duz=.42*smoothstep(.72,.90,min(c.r,min(c.g,c.b)));' }); o.material.map.anisotropy = 8; o.frustumCulled = false; o.renderOrder = -97;
      C.renk = o.material.color; C.i = o.morphTargetInfluences; C.d = o.morphTargetDictionary; MV.sadeGeo(o.geometry, .22); const k = MV.konturEkle(o, 5.2); k.frustumCulled = false; k.renderOrder = -97; }
    C.g.add(g.scene); C.g.visible = false; ust.add(C.g); return C;
  }
  const koy = (C, ad, x, y, z) => C.K[ad].rotation.set(x, y, z), otele = (C, ad, x, y, z) => { const b = C.K[ad], p = b.userData.p; b.position.set(p.x + x, p.y + y, p.z + z); }, olc = (C, ad, x, y, z) => C.K[ad].scale.set(x, y, z);
  const sekil = (C, ad, x) => { C.i[C.d[ad]] = x; };
  function ezil(C, ad, s) { const y = kis(1 + s, .55, 1.5), x = 1 / Math.sqrt(y); C.K[ad].scale.set(x, y, x); }
  function kirp(C, dt) { // göz kırpma: bazen çift
    C.kirpT -= dt; if (C.kirpT < 0) { C.kirp = .19; C.kirpT = MV.rnd() < .22 ? .30 : say(1.8, 4.6); } let k = 0; if (C.kirp > 0) { C.kirp -= dt; k = C.kirp > .13 ? (.19 - C.kirp) / .06 : C.kirp > .09 ? 1 : C.kirp / .09; } return kis(k, 0, 1);
  }
  /* bakış: yeni kesiş > en yakın meyve > (ox, oy); C.bak: başın bakacağı açı (x sağa, y yukarı), gözler önce varır */
  function bakis(C, dt, bx, by, ox, oy) {
    let x = ox, y = oy; const L = MV.kesme && MV.kesme.canli; C.dal = (C.dal || 0) - dt;
    if (kesT > 0) { x = kesX; y = kesY; } else if (L && L.length && C.dal < 0) { let u = 1e9; for (let i = 0; i < L.length; i++) { const m = L[i], q = abs(m.x - bx) + (m === C.hedef ? -2 : 0); if (m.y > by - 1 && q < u) { u = q; C.hedef = m; x = m.x; y = m.y; } } }
    const hx = kis(Math.atan2(x - bx, 4.2), -.95, .95), hy = kis(Math.atan2(y - by, 5.5), -.35, .60); C.gx = yak(C.gx || 0, hx, 16, dt); C.gy = yak(C.gy || 0, hy, 16, dt); C.bak.x = yak(C.bak.x, hx, 5.5, dt); C.bak.y = yak(C.bak.y, hy, 5.5, dt);
  }

  /* ---------- kar topakları (iniş, fren, silkelenme) ve yumuşak gölgeler ---------- */
  const N = 12, TOP = []; let sira = 0;
  function sac(x, y, n, g, yon) { for (let i = 0; i < n; i++) { const p = TOP[sira = (sira + 1) % N]; p.t = 0; p.l = say(.42, .72); p.x = x + say(-.12, .12) * g; p.y = y; p.vx = ((yon || 0) + say(-1, 1)) * g; p.vy = say(.7, 1.7) * g; p.r = say(.045, .095) * g; } if (MV.susKar.toz) MV.susKar.toz(x, y, g); }
  function topKur(ust) {
    for (let i = 0; i < N; i++) TOP.push({ t: 9, l: 1 }); const g = new THREE.SphereGeometry(1, 6, 4); top_ = new THREE.InstancedMesh(g, MV.boya({ isl: 0, yum: .2, renk: '#ffffff', desen: 'duz=.5;' }), N); top_.frustumCulled = false; top_.renderOrder = -96.8; top_.instanceMatrix.setUsage(THREE.DynamicDrawUsage); top_.instanceMatrix.array.fill(0); ust.add(top_);
    golge = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: false, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'varying vec2 vU; varying float vA; void main(){ vU=uv*2.-1.; vA=instanceMatrix[2][2]; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vU; varying float vA; void main(){ gl_FragColor=vec4(.36,.47,.84,vA*.50*(1.-smoothstep(.25,1.,length(vU)))); }' }), 3); golge.frustumCulled = false; golge.renderOrder = -97.2; golge.instanceMatrix.array.fill(0); golge.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ust.add(golge);
    /* karlı tepenin 3B süsleri bitince derinlik silinir: baloncuk, meyve ve dilimler her zaman önlerinde çizilir (kendisi hiçbir şey çizmez) */
    const bos = new THREE.BufferGeometry(); bos.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); bos.setDrawRange(0, 0); const sil = new THREE.Mesh(bos, new THREE.MeshBasicMaterial()); sil.frustumCulled = false; sil.renderOrder = -45; sil.name = 'derinlikSil';
    sil.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); }; ust.add(sil);
  }
  function matris(A, i, x, y, z, sx, sy, a) { i *= 16; A[i] = sx; A[i + 5] = sy; A[i + 10] = a; A[i + 12] = x * D; A[i + 13] = y * D; A[i + 14] = z; A[i + 15] = 1; }
  function topGuncelle(dt) { const A = top_.instanceMatrix.array; let c = 0; for (let i = 0; i < N; i++) { const p = TOP[i]; if (p.t >= p.l) { matris(A, i, 0, 0, Z, 0, 0, 0); continue; } c++; p.t += dt; p.vy -= 4.2 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.t / p.l, r = p.r * D * sin(PI * Math.pow(kis(k, 0, 1), .45)); matris(A, i, p.x, p.y, Z + 1.2, r, r, r); } top_.visible = c > 0; if (c) top_.instanceMatrix.needsUpdate = true; }
  const G = (i, x, y, en, a) => matris(golge.instanceMatrix.array, i, x, y, Z, en * D, en * .24 * D, a);

  /* hareket eğrileri: [an, değer, an, değer, …] (her karede yeni dizi kurulmasın diye burada) */
  const E = [
    /* 0 */ [0, 0, .42, 1, 2.05, 1, 2.5, 0],
    /* 1 */ [.42, 0, .80, 1, 1.45, 1, 1.85, 0],
    /* 2 */ [.6, 0, .85, 1, 1.25, 1, 1.5, 0],
    /* 3 */ [0, 0, .2, 1, .42, 0],
    /* 4 */ [0, 0, .24, 1, 1.6, 1, 1.9, 0],
    /* 5 */ [0, 0, .55, -.16, 1.0, -.16, 2.25, .92, 2.95, 1.0, 3.05, 1.05, 3.14, 0],
    /* 6 */ [.1, 0, .55, 1, 1.1, 1, 1.7, .25, 2.9, .12, 3.1, 0],
    /* 7 */ [.05, 0, .55, 1, 1.05, 1, 1.75, -.25, 2.9, -.3, 3.05, 0],
    /* 8 */ [.1, 0, .6, 1, 1.1, 0],
    /* 9 */ [1.2, 0, 1.6, 1, 2.45, 1, 2.6, 0],
    /* 10 */ [.3, 0, .5, 1, 1.0, 1, 1.15, 0],
    /* 11 */ [3.05, 0, 3.2, 1, 3.9, .7, 4.2, 0],
    /* 12 */ [3.05, .1, 3.2, 1.35, 3.8, 1.1, 4.2, .1],
    /* 13 */ [0, 0, .16, -.20, .24, -.20, .30, .10, .5, 0],
    /* 14 */ [.16, 0, .32, 1, .62, 1, .95, 0],
    /* 15 */ [0, 0, .16, 1, .26, 0],
    /* 16 */ [0, .5, 1.1, 2.6],
    /* 17 */ [0, 1, .22, .7, .34, 0],
    /* 18 */ [0, 0, .22, .25, .34, 1, .85, .8, 1.15, 0],
    /* 19 */ [0, 0, .20, -.14, .34, .05, 1.1, 0],
    /* 20 */ [0, 0, .16, -.18, .42, 1, 1.85, 1, 2.2, 0],
    /* 21 */ [0, 0, .16, 1, .34, 0]];

  /* ---------- KARDAN ADAM ---------- */
  const KIS = { sapka: 2.7, alkis: 1.9, erime: 4.3, hop: 1.0, dans: 2 };
  function kardanKur(C) {
    C.y = yaylar({ ez: [2.6, .28], y2: [3.0, .30], bas: [2.4, .32], yan: [1.5, .42], yan2: [1.9, .36], ky: [2.6, .5], kx: [2.6, .5], lz: [2.7, .50, 0], ly: [3.2, .6], l2z: [3.2, .46], l2y: [6.5, .5], rz: [2.7, .50], ry: [3.2, .6], r2z: [3.2, .46], r2y: [6.5, .5], uz: [3, .7, 1], ac: [4.2, .55], gul: [3, .7], eri: [2.0, .30], sap: [3.4, .32], bur: [4.6, .16], a1: [1.4, .22], a2: [1.8, .20] });
    C.tut = 0; C.h = 0; C.vh = 0; C.kuyruk = []; C.erT = say(9, 14);
    C.yap = (is, zor) => { if (C.is && !zor) { if (C.kuyruk.length < 2 && C.kuyruk[C.kuyruk.length - 1] !== is) C.kuyruk.push(is); return; } C.is = is; C.isT = 0; C.isL = KIS[is] || 1; C.fir = false; };
  }
  function kardanGuncelle(C, dt) {
    const y = C.y, h = y.h, bir = yer.kardan.boy, t = C.faz += dt, bx = yer.kardan.x, by = yer.kardan.y + bir * .75; let kp = kirp(C, dt);
    bakis(C, dt, bx, by, P && P.hal !== 'yok' ? P.x : bx + 1.2 * sin(t * .4), P && P.hal !== 'yok' ? by - .4 : by + .6);
    if (!C.is && C.kuyruk.length) C.yap(C.kuyruk.shift()); if (!C.is && senlik) C.yap('dans');
    C.bosT -= dt; C.erT -= dt; if (!C.is && C.bosT < 0) { C.bosT = say(3.6, 6.5); if (C.erT < 0 && MV.durum.mod !== 'dev') { C.erT = say(20, 30); C.yap('erime'); } else C.yap(MV.rnd() < .6 ? 'hop' : 'sapka'); }
    /* boşta: nefes, hafif salınma */
    h.ez = .012 * sin(t * 2.1); h.y2 = .014 * sin(t * 2.1 - .5); h.bas = .010 * sin(t * 2.1 - 1); h.yan = .025 * sin(t * .9); h.yan2 = .035 * sin(t * .9 - .7); h.lz = .10 + .05 * sin(t * 1.3); h.rz = .10 + .05 * sin(t * 1.3 + 1); h.ly = h.ry = .12; h.l2z = h.r2z = .12 + .05 * sin(t * 1.3 - .6); h.l2y = h.r2y = .15; h.uz = 1; h.ac = kesT > .35 ? .32 : 0; h.gul = kesT > 0 ? .9 : .25; h.eri = 0; h.sap = 0; h.kx = C.bak.x * .75; h.ky = C.bak.y * .55; let tut = 0;
    if (C.is) {
      const s = C.isT += dt, is = C.is;
      if (is === 'sapka') { // uzan → tut → kaldır, eğil → geri koy → pat pat
        const u = kare(s, E[0]), kal = kare(s, E[1]); h.lz = .10 + .78 * u + .42 * kal; h.l2z = .12 + 1.86 * u - 1.30 * kal + .12 * kal * sin(s * 9); h.ly = .12 - .25 * u; h.l2y = .1 * u; h.uz = 1 + .42 * u; h.yan2 = -.13 * u + .05 * kal; h.yan = -.05 * u; h.gul = u; h.ac = .75 * kal; tut = yum(.36, .46, s) * (1 - yum(1.92, 2.02, s)); h.ky += .18 * kare(s, E[2]) * -1; h.ez += .05 * kal - .05 * kare(s, E[3]); if (s > 2.0 && !C.fir) { C.fir = true; y.v.sap -= 1.6; y.v.bas -= .9; }
      } else if (is === 'alkis') { // kollar öne, avuçlar buluşur
        const u = kare(s, E[4]), c = .5 + .5 * cos((s - .24) * 2 * PI * 3.1); h.ly = h.ry = .12 + 1.02 * u; h.l2y = h.r2y = .15 + (.72 + .72 * c) * u; h.lz = h.rz = .10 + .42 * u; h.l2z = h.r2z = .12 + .25 * u; h.uz = 1 + .20 * u; h.gul = 1; h.ac = .85 * u; h.ez += .045 * c * u; h.yan = .07 * sin(s * 9.7) * u; h.yan2 = -.09 * sin(s * 9.7) * u;
      } else if (is === 'erime') { // gerinir, koca bir esneme, sonra erir gibi yayılır, sallanıp fırlayarak toparlanır
        const e = kare(s, E[5]), es = kare(s, E[6]); h.eri = e; if (s < 3) { y.x.eri = yak(y.x.eri, e, 14, dt); y.v.eri = 0; } h.ac = es; h.lz = h.rz = .1 + 1.55 * kare(s, E[7]); h.l2z = h.r2z = .12 + .5 * kare(s, E[8]); if (s > 1.2 && s < 3.02) { kp = Math.max(kp, kare(s, E[9])); h.yan2 = .12 * sin((s - 1.2) * 2.2); h.yan = .05 * sin((s - 1.2) * 2.2 + .6); h.ky -= .12; }
        else if (s <= 1.2) { kp = Math.max(kp, kare(s, E[10])); h.ky += .18 * es; } if (s > 2.62 && s < 3.05) h.yan = .10 * sin(s * 42) * yum(2.62, 2.8, s); if (s > 3.10 && !C.fir) { C.fir = true; y.v.eri = -9; C.vh = 1.7; C.h = .001; y.v.sap = 3.4; y.v.lz = y.v.rz = 14; sac(bx - .4, yer.kardan.y + .05, 3, 1, -1.2); sac(bx + .4, yer.kardan.y + .05, 3, 1, 1.2); } if (s > 3.05) { h.gul = 1; h.ac = kare(s, E[11]); h.lz = h.rz = kare(s, E[12]); }
      } else if (is === 'hop' || is === 'dans') {
        const T = is === 'hop' ? 1 : .5, q = s % T, i = Math.floor(s / T); if (is === 'hop') { h.ez = kare(q, E[13]); if (q > .24 && !C.fir) { C.fir = true; C.vh = 2.15; C.h = .001; } const u = kare(q, E[14]); h.lz = h.rz = .1 + 1.05 * u - .25 * kare(q, E[15]); h.gul = u; h.ac = .8 * u; }
        else { const b = sin(s * 2 * PI); if (C.ds !== i) { C.ds = i; C.vh = 1.45; C.h = .001; y.v.ez = -1.2; } h.yan = .11 * b; h.yan2 = -.14 * b; h.lz = .7 + .65 * b; h.rz = .7 - .65 * b; h.l2z = h.r2z = .45 + .3 * cos(s * 4 * PI); h.gul = 1; h.ac = .75; h.kx = .22 * b; if (s > C.isL - .1 && !senlik) C.is = null; else if (s > 1.9 && senlik) C.isT -= 1; }
      }
      if (C.isT > C.isL) C.is = null;
    }
    if (C.h > 0) { const oh = C.vh; C.vh -= 9.5 * dt; C.h += C.vh * dt; if (C.h <= 0) { C.h = 0; const g = kis(-oh / 2, .3, 1); y.v.ez -= 3.4 * g; y.v.y2 -= 3.2 * g; y.v.bas -= 3 * g; y.v.sap += 1.1 * g; y.v.bur -= 7 * g; y.v.a1 += 4 * g; sac(bx - .32 * bir, yer.kardan.y, 2, .75 * g, -1); sac(bx + .32 * bir, yer.kardan.y, 2, .75 * g, 1); } }
    h.bur = y.v.bas * -.05; h.a1 = -.4 * y.x.yan - C.vh * .08 * (C.h > 0); h.a2 = y.x.a1 * 1.2 + .05 * sin(t * 1.7); yaylan(y, dt);
    const x = y.x; C.tut = tut; ezil(C, 'kok', x.ez); olc(C, 'gogus', 1 - x.y2 * .5, 1 + x.y2, 1 - x.y2 * .5); koy(C, 'govde', 0, 0, x.yan * .6); koy(C, 'gogus', 0, x.kx * .18, x.yan * .7); koy(C, 'kafa', -x.ky, x.kx, x.yan2); otele(C, 'kafa', 0, x.bas * .5, 0); ezil(C, 'kafa', x.bas * .9);
    koy(C, 'kol_L', 0, -x.ly, x.lz); koy(C, 'kol2_L', 0, -x.l2y, x.l2z); koy(C, 'kol_R', 0, x.ry, -x.rz); koy(C, 'kol2_R', 0, x.r2y, -x.r2z); const uz = Math.max(x.uz, .8), sr = C.is === 'alkis' ? uz : 1; olc(C, 'kol_L', uz, uz, uz); olc(C, 'el_L', 1 / uz, 1 / uz, 1 / uz); olc(C, 'kol_R', sr, sr, sr); olc(C, 'el_R', 1 / sr, 1 / sr, 1 / sr);
    koy(C, 'burun', x.bur, 0, 0); koy(C, 'atki1', -.10 * x.a1, 0, x.a1 * .5); koy(C, 'atki2', 0, 0, x.a2 * .6);
    const gx = kis((C.gx - x.kx * .7), -.6, .6), gy = kis(C.gy, -.4, .5); otele(C, 'goz_L', gx * .020, gy * .020, -abs(gx) * .004); otele(C, 'goz_R', gx * .020, gy * .020, -abs(gx) * .004); sekil(C, 'kirp', kp); sekil(C, 'gulus', kis(x.gul, 0, 1.1)); sekil(C, 'ac', kis(x.ac, 0, 1.15)); sekil(C, 'eri', kis(x.eri, -.3, 1.1));
    C.g.position.set(bx * D, (yer.kardan.y + C.h * bir * .55) * D, Z); C.g.scale.setScalar(bir * D);
    /* şapka: başta oturur ya da eldivenle birlikte gider */
    const hs = Math.max(0, x.sap) * .10 + Math.min(0, x.sap) * .02; otele(C, 'sapka', 0, hs, 0); koy(C, 'sapka', 0, 0, .05 * x.yan2 + x.sap * .12);
    if (tut > 0) { C.g.updateMatrixWorld(true); m0.copy(C.K.kafa.matrixWorld).invert(); v0.set(.060, .025, .012).applyMatrix4(C.K.el_L.matrixWorld).applyMatrix4(m0); const a = -.30 * tut - .12 * x.lz * tut, b = C.K.sapka, ex = v0.x - .205 * cos(a), ey = v0.y - .205 * sin(a); b.position.x += (ex - b.position.x) * tut; b.position.y += (Math.max(ey, b.userData.p.y) - b.position.y) * tut; b.position.z += (v0.z * .5 - b.position.z) * tut; b.rotation.z += (a - b.rotation.z) * tut; }
    G(0, bx + .10 * bir, yer.kardan.y + .015, .42 * bir * (1 + .5 * Math.max(x.eri, 0)) * (1 - .25 * kis(C.h, 0, 1)), .9);
  }

  /* ---------- PENGUEN ----------  hal: yok → kay → fren → in → dur (silkin, salla, …) → geri → kos → bin → git → yok */
  function penguenKur(C) {
    C.y = yaylar({ ez: [3.0, .30], egx: [2.1, .38], egz: [2.0, .36], yon: [1.9, .55, 1.1], kyon: [1.5, .5, 1.1], kegz: [2.4, .4], kegx: [2.4, .35], egim: [2.6, .55], kx: [2.8, .5], ky: [2.8, .5], kz: [2.2, .38], lz: [3.0, .38], ly: [3, .5], l2: [3.4, .32], rz: [3.0, .38], ry: [3, .5], r2: [3.4, .32], bl: [4.4, .5], br: [4.4, .5], ot: [3.6, .5], ac: [4.6, .5], gul: [3, .7], a1: [2.0, .24], a2: [2.4, .20], ay: [2.0, .26], per: [3.6, .18], kuy: [3.4, .25] });
    C.hal = 'yok'; C.t = 0; C.bekle = 3; C.x = 0; C.vx = 0; C.px = 0; C.h = 0; C.vh = 0; C.kh = 0; C.kvh = 0; C.don = 0; C.tz = 0; C.kuyruk = [];
    C.yap = is => { if (C.hal !== 'dur') return; if (C.is) { if (C.kuyruk.length < 2) C.kuyruk.push(is); return; } C.is = is; C.isT = 0; C.fir = false; C.isL = { silkin: 1.25, salla: 2.3, hop: .95 }[is] || 1; };
    C.gec = b => { if (C.hal === 'yok') C.bekle = Math.min(C.bekle, b || 0); };
  }
  function hal(C, ad) { C.hal = ad; C.t = 0; C.fir = false; }
  function penguenGuncelle(C, dt) {
    const Y = yer.penguen, b = Y.boy, y = C.y, h = y.h, f = yer.zemin;
    if (C.hal === 'yok') { C.g.visible = false; C.bekle -= dt; G(1, 0, -99, 0, 0); G(2, 0, -99, 0, 0); if (C.bekle > 0) return; hal(C, 'kay'); C.x = Y.x0 - 1.1 * b; C.vx = 1.9 * b; C.px = 0; C.h = C.kh = C.vh = C.kvh = 0; C.is = null; C.kuyruk.length = 0; C.hopX = Y.hop; C.don = 0; y.x.ot = h.ot = 1; for (const k of ['yon', 'kyon']) { y.x[k] = h[k] = 1.1; y.v[k] = 0; } C.g.visible = true; }
    let s = C.t += dt; const t = C.faz += dt, eg = (f(C.x + .22 * b) - f(C.x - .22 * b)) / (.44 * b), yk = yer.kardan.x >= Y.dur ? -1 : 1, binik = C.hal === 'kay' || C.hal === 'fren' || C.hal === 'git'; let kp = kirp(C, dt), hiz = 0; // yk: kızaktan indiği yan (kardan adamın ters yanı)
    bakis(C, dt, C.x + C.px * b, f(C.x) + b * .75, binik ? C.x + .7 : yer.kardan.x, binik ? f(C.x) + b * .7 : yer.kardan.y + yer.kardan.boy * .8);
    h.ez = .014 * sin(t * 2.6); h.egx = 0; h.egz = 0; h.kegz = 0; h.kegx = 0; h.kz = .05 * sin(t * 1.1); h.lz = h.rz = .06 + .04 * sin(t * 2.6); h.ly = h.ry = 0; h.l2 = h.r2 = 0; h.bl = h.br = 0; h.ot = 0; h.ac = kesT > .3 ? .35 : 0; h.gul = kesT > 0 ? 1 : .3; h.ay = .1; h.kuy = 0; let taban = 0; // taban: penguenin altındaki yükseklik (oturak)
    if (binik) {
      const h0 = C.hal === 'git' ? kare(s, E[16]) : 2.15, yok = kis(1 - eg * .9, .72, 1.5); hiz = h0 * b * yok; if (C.hal === 'kay' && C.x > Y.dur - 1.45 * b) hal(C, 'fren'); if (C.hal === 'fren') { const kal = Y.dur - C.x; hiz = Math.max(0, Math.min(C.vx, 2.4 * Math.sqrt(Math.max(kal, 0) * b))); if (kal < .02 || hiz < .06) { hiz = 0; if (C.t0 === undefined) C.t0 = s; if (s - C.t0 > .45) { C.t0 = undefined; hal(C, 'in'); } } }
      C.vx = C.hal === 'fren' ? hiz : yak(C.vx, hiz, 3, dt); C.x += C.vx * dt; const w = sin(C.x * 1.9 / b + .6), hz = C.vx / b, fr = C.hal === 'fren' ? yum(0, .45, s) : 0;
      h.ot = 1; h.kyon = 1.12 + .26 * w * (1 - fr) - .82 * fr * (C.vx > .05 ? 1 : .8); h.yon = h.kyon - .06; h.kegz = -.13 * w * (1 - fr) + .20 * fr * kis(hz, 0, 1); h.egz = -.24 * w * (1 - fr) + .26 * fr * kis(hz, 0, 1); h.egx = -.10 - .05 * hz + (fr ? -.14 * kis(hz, 0, 1) : 0); h.lz = .75 + .30 * w + .12 * sin(t * 13); h.rz = .75 - .30 * w + .12 * sin(t * 13 + 1); h.l2 = h.r2 = .20 * sin(t * 13 - 1); h.ay = .75 + .38 * hz + .16 * sin(t * 12); h.gul = 1; h.ac = .45; h.kz = .12 * w;
      C.tz -= dt * hz; if (C.tz < 0 && C.kh <= 0) { C.tz = fr ? .16 : .75; sac(C.x + (fr ? .25 : -.38) * b, f(C.x) + .02, fr ? 2 : 1, (fr ? .8 : .5) * b, fr ? 1.1 : -.6); }
      /* tümsekte hoplama: önce çöker, sonra kızakla uçar */
      if (C.hopX !== undefined && C.hal !== 'fren') { const u = C.hopX - C.x; if (u < .42 * b && u > 0) h.ez = -.20; if (u <= 0) { C.hopX = undefined; C.kvh = 2.5; C.kh = .001; y.v.ez = 3; sac(C.x - .2 * b, f(C.x), 3, .9 * b, -.8); } }
      if (C.hal === 'git' && C.x > Y.x1 + 1.1 * b) { hal(C, 'yok'); C.bekle = senlik ? 1 : (Y.bekle || 9) + say(0, 4); C.g.visible = false; return; }
    } else C.vx = 0;
    if (C.kh > 0) { C.kvh -= 7.6 * dt; C.kh += C.kvh * dt; h.lz = h.rz = 1.75; h.ac = 1; h.ay = 1.5; h.kegx = -C.kvh * .07; if (C.kh <= 0) { C.kh = 0; y.v.ez -= 4.6; y.v.kegx += 2.5; y.v.egx += 2.4; y.v.per -= 8; y.v.a1 -= 6; sac(C.x + .1 * b, f(C.x), 4, 1 * b, -.2); } }
    /* in: çömel, kızaktan yere atla */
    s = C.t; const YERX = .80 * yk; if (C.hal === 'in') { h.ot = kare(s, E[17]); taban = 1 - yum(.34, .74, s); h.yon = kare(s, [0, .3, .3, .75 * yk]); h.kyon = .62; if (s < .28) { h.ez = -.22; h.lz = h.rz = -.05; h.egx = .16; } else { h.lz = h.rz = 1.7; h.ac = 1; h.gul = 1; if (!C.fir) { C.fir = true; C.vh = 2.25; C.h = .001; C.bx = C.px; } C.px = C.bx + (YERX - C.bx) * kis((s - .28) / .52, 0, 1); if (C.h <= 0) { C.px = YERX; C.is = null; hal(C, 'dur'); C.don = 0; C.yap('silkin'); C.kuyruk.push('salla'); C.kal = senlik ? 5 : say(5.6, 7.4); } } }
    /* yerde: bakınır, silkelenir, el sallar, senlikte dans eder */
    s = C.t; if (C.hal === 'dur') {
      h.kyon = .62; h.yon = .22 * yk; h.egz = .03 * sin(t * 1.5); if (!C.is && C.kuyruk.length) C.yap(C.kuyruk.shift());
      if (C.is) {
        const q = C.isT += dt;
        if (C.is === 'silkin') { const u = kare(q, E[18]), a = sin(q * 2 * PI * 6.2); h.ez = kare(q, E[19]); y.x.yon += a * .12 * u; h.kz = -.16 * a * u; h.lz = h.rz = .1 + .75 * u + .35 * a * u; h.r2 = -.4 * a * u; h.l2 = .4 * a * u; h.kuy = .7 * a * u; h.ay = .1 + .8 * u; y.v.a1 += a * 60 * u * dt; y.v.per += a * 120 * u * dt; if (q > .28 && q < .95) { kp = 1; C.tz -= dt; if (C.tz < 0) { C.tz = .11; sac(C.x + (C.px + say(-.25, .25)) * b, f(C.x) + say(.35, .8) * b, 1, .75 * b, say(-1.5, 1.5)); } } h.ac = 0; }
        else if (C.is === 'salla') { const u = kare(q, E[20]), a = sin((q - .42) * 2 * PI * 2.3); h.rz = .06 + 2.15 * u + .28 * a * kis(u, 0, 1); h.r2 = .10 * u + .55 * sin((q - .42) * 2 * PI * 2.3 - .9) * kis(u, 0, 1); h.lz = .06 + .28 * u; h.egz = -.10 * u; h.kz = .14 * u + .04 * a * u; h.gul = 1; h.ac = .75 * kis(u, 0, 1); h.ez = .05 * u - .05 * kare(q, E[21]); if (q > .3 && q < .34 && K) K.yap('sapka'); C.bak.x = yak(C.bak.x, .10 * yk, 7, dt); }
        else if (C.is === 'hop') { h.ez = q < .20 ? -.22 : 0; h.lz = h.rz = q < .20 ? -.05 : q < .7 ? 1.7 : .1; h.gul = 1; h.ac = q > .2 && q < .75 ? 1 : 0; if (q > .20 && !C.fir) { C.fir = true; C.vh = 2.2; C.h = .001; y.v.ez = 2.5; } }
        if (C.isT > C.isL) C.is = null;
      } else if (senlik) { const w = sin(t * 2 * PI), i = Math.floor(t * 2); if (C.ds !== i) { C.ds = i; C.vh = 1.35; C.h = Math.max(C.h, .001); } h.egz = .20 * w; h.kz = -.22 * w; h.lz = 1.0 + .7 * w; h.rz = 1.0 - .7 * w; h.yon = .5 * sin(t * PI); h.gul = 1; h.ac = .8; h.bl = .3 * w; h.br = -.3 * w; }
      else { C.bosT -= dt; if (C.bosT < 0) { C.bosT = say(2.6, 4); C.yap(MV.rnd() < .5 ? 'hop' : 'salla'); } }
      if (s > C.kal && !C.is && !senlik && C.h <= 0) hal(C, 'geri');
    }
    /* geri geri paytak adımlar (hız alacak), sonra koşu */
    s = C.t; if (C.hal === 'geri' || C.hal === 'kos') { const ge = C.hal === 'geri', ad = t * 2 * PI * (ge ? 2.2 : 4.2), a = sin(ad), L = ge ? .95 : .80; h.yon = -1.25 * yk; h.kyon = .8; h.bl = .75 * a; h.br = -.75 * a; h.egz = .15 * cos(ad) * (ge ? 1 : .6); h.egx = ge ? -.10 : .26; h.lz = h.rz = ge ? .35 : .95; h.ly = h.ry = ge ? 0 : -.5; h.ay = ge ? .2 : 1.2; h.ac = ge ? 0 : .5; h.gul = 1; if (C.h <= 0) h.ez += .05 * abs(a); C.bak.x = yak(C.bak.x, -.35 * yk, 7, dt); taban = 0; C.adim = abs(a) * .045;
      const u = kis(s / L, 0, 1); C.px = ge ? YERX + .42 * yk * u : YERX + yk * (.42 - .46 * u * (.35 + .65 * u)); if (!ge) { C.tz -= dt; if (C.tz < 0) { C.tz = .16; sac(C.x + (C.px + .1 * yk) * b, f(C.x), 1, .45 * b, yk); } } if (u >= 1) { if (ge) hal(C, 'kos'); else { hal(C, 'bin'); C.bx = C.px; C.vh = 2.35; C.h = .001; y.v.ez += 3.2; } } } else C.adim = 0;
    /* sıçrayıp oturağa kon: kızak itilir */
    s = C.t; if (C.hal === 'bin') { taban = kis(s / .3, 0, 1); C.px = C.bx * (1 - kis(s / .50, 0, 1)); h.yon = s < .2 ? -1.25 * yk : .95; h.kyon = 1.1; h.lz = h.rz = 1.8; h.ac = 1; h.gul = 1; h.ay = 1.3; h.ot = s > .22 ? 1 : 0; h.egx = s < .25 ? .2 : -.15; if (C.h <= 0 && s > .2) { C.px = 0; hal(C, 'git'); C.vx = .7 * b; y.v.kegx += 3; y.v.ez -= 5; y.v.kegz -= 2; sac(C.x - .3 * b, f(C.x), 4, .95 * b, -1); C.hopX = Y.dur + 1.7 * b; } }
    if (binik) taban = 1; if (C.h > 0) { const o = C.vh; C.vh -= 8.4 * dt; C.h += C.vh * dt; h.ay = Math.max(h.ay, .9 - C.vh * .3); if (C.h <= 0) { C.h = 0; const g = kis(-o / 2.2, .35, 1); if (C.hal !== 'git') { y.v.ez -= 4.6 * g; y.v.per -= 9 * g; y.v.a1 -= 5 * g; sac(C.x + C.px * b, f(C.x), g > .7 ? 3 : 1, .7 * b * g, 0); } } }
    h.egim = Math.atan(eg); h.a1 = h.ay; h.a2 = y.x.a1 * .55 + .1 * sin(t * 5); h.per = -y.v.ez * .06; h.kx = (C.bak.x - y.x.yon * .85); h.kx = kis(h.kx, -1.15, 1.15); h.ky = C.bak.y * .8; yaylan(y, dt);
    const x = y.x, ot = kis(x.ot, 0, 1), O = .165 * taban - .055 * ot; // oturunca gövde alçalır, ayaklar öne uzanır
    C.g.position.set(C.x * D, (f(C.x) + C.kh * b * .62) * D, Z + .4); C.g.scale.setScalar(b * D); C.g.rotation.z = x.egim * (binik ? 1 : .7);
    otele(C, 'kizak', 0, 0, 0); koy(C, 'kizak', x.kegx * .5, x.kyon, x.kegz); otele(C, 'kok', C.px, O + C.h * .62 + C.adim, 0); koy(C, 'kok', x.egx, x.yon, x.egz + x.kegz * taban * .6); ezil(C, 'kok', x.ez);
    koy(C, 'govde', 0, 0, 0); koy(C, 'gogus', 0, x.kx * .20, x.egz * .25); koy(C, 'kafa', -x.ky - x.egx * .7, x.kx * .8, x.kz - x.egz * .35); koy(C, 'percem', x.per, 0, x.per * .3); koy(C, 'cene', .62 * kis(x.ac, 0, 1.1), 0, 0); koy(C, 'kuyruk', 0, x.kuy, 0);
    koy(C, 'kol_L', 0, -x.ly, x.lz); koy(C, 'kol2_L', 0, 0, x.l2); koy(C, 'kol_R', 0, x.ry, -x.rz); koy(C, 'kol2_R', 0, 0, -x.r2); koy(C, 'bacak_L', x.bl - 1.15 * ot, .18 * ot, 0); koy(C, 'bacak_R', x.br - 1.15 * ot, -.18 * ot, 0); otele(C, 'bacak_L', 0, .035 * ot, .10 * ot); otele(C, 'bacak_R', 0, .035 * ot, .10 * ot);
    koy(C, 'atki1', x.a1, 0, -.10 * x.egz + .12 * (x.a1 - x.a2)); koy(C, 'atki2', x.a2 * .5, 0, .10 * sin(t * 6)); const gx = kis(C.gx - x.yon - x.kx, -.42, .42), gy = kis(C.gy - x.ky * .7, -.3, .35); koy(C, 'goz_L', -gy, gx, 0); koy(C, 'goz_R', -gy, gx, 0); sekil(C, 'kirp', kp); sekil(C, 'gulus', kis(x.gul, 0, 1));
    G(1, C.x + .04, f(C.x) + .015, .44 * b * (1 - .3 * kis(C.kh, 0, 1)), .85 * (1 - .5 * kis(C.kh, 0, 1))); const uz = kis(abs(C.px) * 3, 0, 1); G(2, C.x + C.px * b, f(C.x) + .015, .30 * b * (1 - .35 * kis(C.h, 0, 1)), uz * .85);
  }

  /* ---------- dışarıya ---------- */
  MV.susKar = {
    toz: null, get hazir() { return !!(P && K); },
    kur(ctx, ust) {
      if (kurulan) return kurulan; const g = ust || ctx.sahne; return kurulan = (async () => {
        const p = await model('penguen', g), k = await model('kardan', g); if (!p || !k) { kurulan = null; return null; } penguenKur(p); kardanKur(k); topKur(g); P = p; K = k;
        MV.on('kes', e => { kesT = .85; kesX = e.x; kesY = e.y; }); MV.on('seri', e => { K.kuyruk.length = 0; K.yap(e && e.n >= 4 ? 'hop' : MV.rnd() < .5 ? 'hop' : 'alkis'); if (e && e.n >= 4) K.yap('alkis'); P.yap('hop'); });
        MV.on('mod', e => { senlik = e.mod === 'kutlama'; if (senlik) { K.kuyruk.length = 0; P.gec(.2); } }); MV.on('devBitti', () => K.yap('alkis')); MV.on('yavruCikti', () => { K.kuyruk.length = 0; K.yap('hop', true); K.yap('alkis'); P.yap('hop'); }); return { penguen: P, kardan: K };
      })();
    },
    yerlestir(o) { yer = o; const c = MV.ctx.kamera.position.z; D = (c - Z) / c; if (K) K.g.visible = true; const p = o.penguen; if (p.hop === undefined) p.hop = p.dur - 3.0 * p.boy; if (P && P.hal !== 'yok') { P.hal = 'yok'; P.bekle = 1.5; P.g.visible = false; } },
    guncelle(dt) { if (!yer || !P || !K || dt <= 0) return; dt = Math.min(dt, .05); kesT -= dt; kardanGuncelle(K, dt); penguenGuncelle(P, dt); topGuncelle(dt); golge.instanceMatrix.needsUpdate = true; },
    gec() { if (P) P.gec(0); },
    ton(c) { if (P) { P.renk.setRGB(c[0], c[1], c[2]); K.renk.setRGB(c[0], c[1], c[2]); } }
  };
})();
