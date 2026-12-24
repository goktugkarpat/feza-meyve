/* Yumurta sahnesi: tur sonunda desenli kocaman yumurta yuvarlanıp gelir, dokundukça tıngırdar ve tur tur çatlar; son turda kabuk açılır, yavru çıkar. Sahibi: yumurta ajanı.
   MV.yumurta.baslat(yer) → olaylar: yumurtaGeldi, yumurtaOturdu, yumurtaDokun, yumurtaKipir, yumurtaCit, yumurtaCatla, yumurtaKir, yavruCikti, kap (ilk dilim), yumurtaBitti {cikti}
   Karnındaki yıldızlar = gereken tur; yanan yıldız = oynanan tur; çatlak yanan yıldızdan başlar. Bir tur kala küçük bir delikten iki göz bakar.
   Yumurtanın kendi birimi: yarı boy 1.3, en şişkin yer ~1. Kabuk parçaları ile çatlak çizgileri aynı kırık ağından üretilir. */
(function () {
  'use strict';
  const PI = Math.PI, TUR = 2 * PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, kis = MV.kis, kar = MV.kar, yum = MV.yum, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const BOY = 1.3, FS = -.42;                                         // yarı boy; yıldız kuşağının enlemi
  const RENK = { // a: kabuk, a2: kabuğun altı, b: kuşaklar, c: tepe, d: süs, e: ikinci süs, tip: süsün biçimi
    kir: { a: '#fff3bf', a2: '#ffdf8e', b: '#54c96a', c: '#ff8f5e', d: '#ff7fae', e: '#ffe254', tip: 0 },
    kumsal: { a: '#fff1cf', a2: '#ffd9a6', b: '#2fb8cf', c: '#ff8f7d', d: '#ff8a9c', e: '#ffd1c4', tip: 1 },
    kar: { a: '#e4f2ff', a2: '#a9c6f2', b: '#5f97ea', c: '#ffffff', d: '#5f97ea', e: '#ff9fc6', tip: 2 },
    gece: { a: '#e6dbff', a2: '#b7a3f2', b: '#7a5fe0', c: '#ff9cc4', d: '#ffd65a', e: '#7df0e6', tip: 3 } };

  function yay(s, h, f, z, dt) { // tam çözümlü yay
    if (dt <= 0) return s.x; const w = 2 * PI * f, k = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = cos(k * dt), q = sin(k * dt) / k, x = s.x - h, v = s.v;
    s.x = h + e * (x * c + (v + z * w * x) * q); s.v = e * (v * c - (z * w * v + w * w * x) * q); return s.x;
  }
  /* ---------- yumurtanın yüzeyi: t boylam (0 = ön), f enlem ---------- */
  const rr = f => cos(f) * (1 - .13 * sin(f)), yz = (t, f) => { const r = rr(f); return V(sin(t) * r, BOY * sin(f), cos(t) * r); };
  const dik = (t, f) => { const e = 1e-3, dr = (rr(f + e) - rr(f - e)) / (2 * e), dy = BOY * cos(f), l = Math.hypot(dr, dy) || 1; return V(sin(t) * dy / l, -dr / l, cos(t) * dy / l); };
  /* yuvarlanma: a kadar yatınca merkezin yerden yüksekliği h(a) ve kaymadan aldığı yol X(a) */
  const NT = 360, HT = [], XT = [0];
  for (let i = 0; i <= NT; i++) { const a = i / NT * TUR; let h = 0; for (let j = 0; j <= 90; j++) { const f = -PI / 2 + PI * j / 90; h = Math.max(h, rr(f) * abs(sin(a)) - BOY * sin(f) * cos(a)); } HT.push(h); if (i) XT.push(XT[i - 1] + (h + HT[i - 1]) / 2 * TUR / NT); }
  const oku = (T, a) => { const u = a / TUR * NT, i = Math.min(NT - 1, Math.floor(u)); return kar(T[i], T[i + 1], u - i); };
  const hA = a => oku(HT, abs(a) % TUR), xA = a => { const s = a < 0 ? -1 : 1; a = abs(a); const n = Math.floor(a / TUR); return s * (n * XT[NT] + oku(XT, a - n * TUR)); };

  /* ---------- kırık ağı ---------- */
  const rnd = MV.rasgele(41), sap = g => (rnd() - .5) * 2 * g;
  function kirik(p, q, genlik, kat) { // iki nokta arasında sivri, düzensiz kırık çizgisi [boylam, enlem]
    let L = [p, q]; for (let k = 0; k < kat; k++) { const Y = [L[0]]; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], c = cos((a[1] + b[1]) / 2) || .1, dx = (b[0] - a[0]) * c, dy = b[1] - a[1], u = kar(.36, .64, rnd()), s = (k ? (i % 2 ? 1 : -1) : (rnd() < .5 ? 1 : -1)) * genlik * (.55 + .7 * rnd()); Y.push([a[0] + (b[0] - a[0]) * u - dy * s / c, a[1] + dy * u + dx * s], b); } L = Y; }
    return L;
  }
  const TA = [-2.75, -1.98, -1.22, -.47, .44, 1.2, 1.95], TC = [-2.4, -1.02, .08, 1.36, 2.55], DELIK = 3; // DELIK: önde ortadaki hücre; bir tur kala düşer, gözler buradan bakar
  const dA = TA.map((t, i) => [t, i === 3 ? -.10 : i === 4 ? -.06 : -.10 + sap(.06)]), dBa = TA.map((t, i) => [t + (i === 3 ? .04 : i === 4 ? .02 : sap(.09)), i === 3 ? .37 : i === 4 ? .45 : .42 + sap(.07)]), dBc = TC.map((t, i) => [t + sap(.05), i === 2 ? .52 : .46 + sap(.07)]), dC = TC.map(t => [t + sap(.16), .93 + sap(.07)]);
  const halka = (D, g) => D.map((p, i) => kirik(p, i + 1 < D.length ? D[i + 1] : [D[0][0] + TUR, D[0][1]], g, 3));
  const HA = halka(dA, .15), HC = halka(dC, .17), dB = dBa.map((p, i) => ({ p, i })).concat(dBc.map((p, k) => ({ p, k }))).sort((a, b) => a.p[0] - b.p[0]), HB = halka(dB.map(o => o.p), .17);
  const EA = dA.map((p, i) => kirik(p, dBa[i], .14, 2)), EC = dBc.map((p, k) => kirik(p, dC[k], .13, 2)), nB = dB.length;
  const kay = (L, d) => L.map(p => [p[0] + d, p[1]]), ters = L => L.slice().reverse().slice(1);
  function yol(H, i, j) { const n = H.length, L = []; for (let k = i; k < j; k++) { const s = kay(H[k % n], k >= n ? TUR : 0); L.push(...(L.length ? s.slice(1) : s)); } return L; } // halkanın i..j parçası
  const HUCRE = [], bul = f => dB.findIndex(f), ara = (f, g) => { const a = bul(f); let b = bul(g); if (b <= a) b += nB; return yol(HB, a, b); };
  const kapat = (alt, sag, ust, sol) => { const L = alt.concat(sag.slice(1), ters(ust), ters(sol)); L.pop(); return L; };
  TA.forEach((_, i) => { const n = TA.length, s = (i + 1) % n, d = i + 1 === n ? TUR : 0; HUCRE.push(kapat(HA[i], kay(EA[s], d), ara(o => o.i === i, o => o.i === s), EA[i])); });
  TC.forEach((_, k) => { const n = TC.length, s = (k + 1) % n, d = k + 1 === n ? TUR : 0; HUCRE.push(kapat(ara(o => o.k === k, o => o.k === s), kay(EC[s], d), HC[k], EC[k])); });

  /* ---------- kabuk ağları: dış yüz + iç yüz + kalınlık kenarı; uv.x=1 iç yüz ---------- */
  const KAL = .075, v3 = V();
  function geoYap(P, N, U, I, cizgi) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(U, 2)); g.setIndex(I); if (cizgi) MV.yumusakN(g); g.computeBoundingSphere(); return g; }
  function agYap(dis, tri, kenar, ust) { // dis: [t,f] noktaları, tri: dizin, kenar: sınırdaki noktalar sırayla (kapalı); ust: kâsede kenarın baktığı yön (1 yukarı, -1 aşağı), parçada 0
    const P = [], N = [], U = [], I = [], ek = (p, n, u) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(u, 0); return P.length / 3 - 1; }, n = dis.length;
    const S = dis.map(q => yz(q[0], q[1])), D = dis.map(q => dik(q[0], q[1])), IC = S.map((s, i) => s.clone().addScaledVector(D[i], -KAL)); let yon = 0;
    for (let i = 0; i < tri.length; i += 3) { const a = S[tri[i]], b = S[tri[i + 1]], c = S[tri[i + 2]]; yon += b.clone().sub(a).cross(c.clone().sub(a)).dot(D[tri[i]]); }
    if (yon < 0) for (let i = 0; i < tri.length; i += 3) { const t = tri[i + 1]; tri[i + 1] = tri[i + 2]; tri[i + 2] = t; }
    for (let i = 0; i < n; i++) ek(S[i], D[i], 0); for (let i = 0; i < n; i++) ek(IC[i], D[i].clone().negate(), 1);
    for (let i = 0; i < tri.length; i += 3) I.push(tri[i], tri[i + 1], tri[i + 2], n + tri[i], n + tri[i + 2], n + tri[i + 1]);
    const m = kenar.length, orta = V(0, 0, 0); kenar.forEach(k => orta.add(S[k])); orta.divideScalar(m);
    const DK = kenar.map((a, j) => S[kenar[(j + 1) % m]].clone().sub(S[a]).cross(D[a])), isaret = DK.reduce((t, d, j) => t + (ust ? d.y * ust : d.dot(v3.copy(S[kenar[j]]).sub(orta))), 0) < 0 ? -1 : 1;
    for (let j = 0; j < m; j++) { const a = kenar[j], b = kenar[(j + 1) % m], d = DK[j].normalize().multiplyScalar(isaret);
      const q = [ek(S[a], d, 1), ek(S[b], d, 1), ek(IC[a], d, 1), ek(IC[b], d, 1)], w = S[b].clone().sub(S[a]).cross(IC[a].clone().sub(S[a])).dot(d) > 0; w ? I.push(q[0], q[1], q[2], q[2], q[1], q[3]) : I.push(q[0], q[2], q[1], q[2], q[3], q[1]); }
    return geoYap(P, N, U, I, true);
  }
  const ucgenle = L => THREE.ShapeUtils.triangulateShape(L.map(p => new THREE.Vector2(p[0], p[1])), []).flat();
  function bol(P, T) { const M = new Map(), Y = [], an = (a, b) => a < b ? a * 1e5 + b : b * 1e5 + a, or = (a, b) => { const k = an(a, b); let i = M.get(k); if (i === undefined) { i = P.push([(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]) - 1; M.set(k, i); } return i; }; for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2], x = or(a, b), y = or(b, c), z = or(c, a); Y.push(a, x, z, x, b, y, z, y, c, x, y, z); } return { T: Y, or: (a, b) => M.get(an(a, b)) }; }
  function hucreGeo(L) { const P = L.slice(); let T = ucgenle(L), K = L.map((_, i) => i); for (let k = 0; k < (MV.pc ? 2 : 1); k++) { const b = bol(P, T), Y = []; T = b.T; K.forEach((a, i) => { const c = b.or(a, K[(i + 1) % K.length]); Y.push(a); if (c !== undefined) Y.push(c); }); K = Y; } return agYap(P, T, K, 0); }
  function kaseGeo(H, kutup, M) { const r = yol(H, 0, H.length); r.pop(); const n = r.length, P = [], T = []; for (let i = 0; i <= M; i++) r.forEach(p => P.push([p[0], kar(p[1], kutup, Math.min(.999, i / M))])); for (let i = 0; i < M; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; T.push(a, b, a + n, a + n, b, b + n); } return agYap(P, T, r.map((_, i) => i), kutup < 0 ? 1 : -1); }
  function tamGeo() { const A = MV.pc ? 72 : 56, B = MV.pc ? 44 : 34, P = [], N = [], U = [], I = []; for (let i = 0; i <= B; i++) for (let j = 0; j <= A; j++) { const f = -PI / 2 + PI * i / B, t = PI + j / A * TUR, p = yz(t, f), n = dik(t, f); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(0, 0); if (i < B && j < A) { const a = i * (A + 1) + j, b = a + A + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } } return geoYap(P, N, U, I, true); }

  /* ---------- çatlak şeritleri: yüzeyin hemen üstünde, sivrilerek biten çizgiler ---------- */
  const YILDIZ = { 2: [-.36, .36], 3: [-.60, 0, .60] }, ERIM = { 2: [1.45, 9], 3: [.80, 1.45, 9] };
  function catlakGeo(gerek) {
    const P = [], NO = [], S = [], U = [], I = [], Y = YILDIZ[gerek].map(t => yz(t, FS)); let kok = 0;
    const serit = (L, w0, w1, pay) => { // w0→w1 yarı kalınlık, pay: uzaklığa ek (dallar biraz geç çıksın)
      const n = L.length, X = L.map(p => yz(p[0], p[1])); let on = -1;
      for (let i = 0; i < n; i++) { const p = X[i], d = dik(L[i][0], L[i][1]), t = X[Math.min(n - 1, i + 1)].clone().sub(X[Math.max(0, i - 1)]).normalize(), y = d.clone().cross(t).normalize(), w = kar(w0, w1, i / (n - 1)) * 1.12 * (.8 + .5 * ((i * 7919 + kok * 31) % 10) / 10), z = Y.map(s => s.distanceTo(p) + pay);
        for (const s of [-1, 1]) { P.push(p.x + d.x * .012, p.y + d.y * .012, p.z + d.z * .012); NO.push(y.x * w, y.y * w, y.z * w); S.push(s); U.push(z[0], z[1], z[2] === undefined ? 99 : z[2]); }
        const a = P.length / 3 - 2; if (on >= 0) I.push(on, on + 1, a, a, on + 1, a + 1); on = a; } kok++;
    };
    HA.forEach(L => serit(L, .030, .030, 0)); HB.forEach(L => serit(L, .024, .024, .05)); HC.forEach(L => serit(L, .024, .024, .1)); EA.forEach(L => serit(L, .027, .024, 0)); EC.forEach(L => serit(L, .022, .020, .05));
    YILDIZ[gerek].forEach((t, i) => { // yıldızdan çıkan kırıklar: biri yukarı ana halkaya, ötekiler ince dallar
      let en = null, u = 9; HA.forEach(L => L.forEach(p => { const d = Math.hypot(p[0] - t, (p[1] - FS - .25) * .6); if (d < u) { u = d; en = p; } })); serit(kirik([t + .02, FS + .16], en, .22, 2), .020, .030, -.1);
      [[-1, .04], [1, -.02], [i % 2 ? -1 : 1, 0]].forEach(([y, f], k) => { const uz = .24 + .12 * rnd(), b = k === 2 ? [t + y * .10, FS - .17] : [t + y * .17, FS + f]; serit(kirik(b, [b[0] + y * uz * (k === 2 ? .45 : 1), b[1] + (k === 2 ? -.26 : sap(.10))], .26, 2), .020, .002, .05); });
    });
    [[HA, 1, -1], [HA, 3, -1], [HA, 4, 1], [HB, 4, 1], [HB, 6, -1], [EA, 3, 1], [EA, 4, 1], [EC, 2, -1], [HB, 7, 1]].forEach(([H, i, y]) => { const L = H[i % H.length], p = L[L.length >> 1]; serit(kirik(p, [p[0] + y * (.12 + .14 * rnd()), p[1] + (H === HA ? -.16 : .15) * (.7 + .6 * rnd())], .28, 2), .017, .002, .15); }); // kılcal dallar
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(P, 3)); g.setAttribute('aY', F(NO, 3)); g.setAttribute('aS', F(S, 1)); g.setAttribute('aU', F(U, 3)); g.setIndex(I); return g;
  }
  const uC = { uP: { value: 0 }, uE: { value: V(.8, 1.45, 9) }, uIsik: { value: 0 } };
  function catlakMal(hale) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: hale ? -1 : -2, polygonOffsetUnits: hale ? -1 : -2, uniforms: uC,
      vertexShader: `attribute vec3 aY,aU; attribute float aS; uniform float uP; uniform vec3 uE; varying float vS,vW; void main(){ float w=0.;
        for(int i=0;i<3;i++){ float k=clamp(uP-float(i),0.,1.); if(k<=0.) continue; bool son=uE[i]>5.; float e=son?k*4.2:uE[i]*k; w=max(w,smoothstep(0.,son?.5:.55,e-aU[i])*(1.+.16*float(i))); }
        vS=aS; vW=w; vec3 p=position+aY*w*aS*${hale ? '6.5' : '1.'}; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); if(w<.02) gl_Position=vec4(0.,0.,2.,1.); }`,
      fragmentShader: `uniform float uIsik; varying float vS,vW; void main(){ ${hale ? 'float a=1.-abs(vS); gl_FragColor=vec4(1.,.62,.12,a*a*uIsik*.80*vW);' : 'float w=fwidth(vS)+1e-4, k=.42*vW*smoothstep(.25,.95,uIsik); float ic=1.-smoothstep(k-w,k+w,abs(vS)); vec3 s=mix(vec3(1.,.55,.10),vec3(1.,.96,.62),smoothstep(.2,1.,uIsik)); gl_FragColor=vec4(mix(vec3(.024,.007,.05),s,ic),1.);'}
        #include <colorspace_fragment>
        }` });
  }

  /* ---------- boya ---------- */
  const rk = () => ({ value: new THREE.Color('#ffffff') }), uK = { uA: rk(), uA2: rk(), uB: rk(), uCc: rk(), uD: rk(), uEe: rk(), uTip: { value: 0 }, uG: { value: 3 }, uN: { value: 0 }, uPar: { value: 0 }, uIs: { value: 0 } };
  const BAS = `
  float y5(vec2 p,float r,float rf){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252); p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r; vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0.,1.); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }
  float sus(vec2 q,float tip){ // <0 içeride; yarıçap ~1
    float l=length(q),a=atan(q.x,q.y);
    if(tip<.5) return l-(.62+.36*cos(a*5.));
    if(tip<1.5) return l-(.60+.40*cos(a*5.)*(.65+.35*cos(a*5.)));
    if(tip<2.5){ float s=mod(a+.5235988,1.0471976)-.5235988; vec2 e=vec2(sin(s),cos(s))*l; float d=max(abs(e.x)-.12,e.y-1.); vec2 f=e-vec2(0.,.62); f.x=abs(f.x); d=min(d,max(abs(dot(f,vec2(.707,-.707)))-.10,length(f)-.40)); return min(d,l-.26); }
    return l-(.44+.56*pow(abs(cos(a*2.)),2.6)); }`;
  const DESEN = `
    if(vU.x>.5){ c=mix(R(255.,247.,226.),R(255.,214.,120.),uIs*.8); isl=0.; }
    else { float y=p.y, th=atan(p.x,p.z), rad=length(p.xz)+1e-4, ON=6.2831853;
      c=mix(uA,uA2,smoothstep(.5,-1.25,y));
      float e=y+.80+.055*abs(sin(th*7.)); c=mix(c,uB,1.-ks(0.,e)); c=mix(c,mix(uB,vec3(1.),.72),1.-ks(.045,abs(e)));                       // alt kuşak
      { float n=9.,u=th/ON*n,i=floor(u); vec2 q=vec2((u-i-.5)/n*ON*rad,y+1.02)/.062; c=mix(c,mix(uB,vec3(1.),.62),1.-ks(1.,length(q))); }
      float z=abs(fract(th/ON*11.)-.5)*2., yk=y-.70-.115*z; c=mix(c,uB,1.-ks(0.,max(-yk,yk-.19))); c=mix(c,mix(uB,vec3(1.),.75),1.-ks(.026,abs(yk-.095)));   // zikzak kuşak
      float t2=y-1.06+.05*cos(th*6.); c=mix(c,uCc,ks(0.,t2)); c=mix(c,mix(uCc,vec3(1.),.75),1.-ks(.026,abs(t2)));
      { float n=8.,u=th/ON*n+.5,i=floor(u),al=mod(i,2.); vec2 q=vec2((u-i-.5)/n*ON*rad,y-.20-al*.23+.03)/(.150+.02*al); float d=sus(q,uTip); c=mix(c,uD,1.-ks(0.,d)); c=mix(c,uEe,1.-ks(uTip>2.5?.20:.30,length(q)));
        float bi=floor(u+.5); vec2 b=vec2((u-bi)/n*ON*rad,y-.46+mod(bi,2.)*.50)/.042; c=mix(c,uEe,1.-ks(1.,length(b))); }
      for(int j=0;j<3;j++){ if(float(j)>=uG) break; float t0=uG<2.5?(j==0?-.36:.36):(float(j)-1.)*.60, yan=clamp(uN-float(j),0.,1.), pat=uPar*(1.-step(.5,abs(uN-float(j)-1.)));  // tur yıldızları
        if(abs(th-t0)>1.) continue; vec2 q=vec2((th-t0)*rad,(y+.53)*1.02)/(1.+.32*pat); float s=y5(q,.150,.50)-.034;
        c=mix(c,R(43.,21.,64.),1.-ks(.030,s)); vec3 ic=mix(mix(uA2,vec3(.60,.52,.72),.42),mix(R(255.,196.,36.),R(255.,240.,120.),smoothstep(-.12,.14,q.y)),yan); c=mix(c,ic,1.-ks(0.,s));
        c=mix(c,vec3(1.),(1.-ks(.030,length((q-vec2(-.052,.062))*vec2(1.,1.5))))*yan*(1.-ks(0.,s))); if(s<.034) isl=0.; }
      c=mix(c,min(c*1.25+vec3(.22,.14,.0),1.),uIs*.55); }`;
  /* delikten bakan gözler: düz yüz üstünde, içeride gibi */
  const YUZ = { anki: '#ff9d5c', para: '#ff8a80', paki: '#f2c14a', igu: '#a5dc52' };
  const uD = { uBak: { value: new THREE.Vector2() }, uKirp: { value: 0 }, uAc: { value: 0 }, uYz: rk(), uIs: uK.uIs };
  const GOZ = `duz=1.; isl=0.; if(vU.x>1.5){ c=R(255.,244.,214.); } else { vec2 q=vP.xy-vec2(-.01,.315); c=mix(R(150.,78.,44.),R(255.,176.,84.),smoothstep(.20,-.34,q.y)); c=mix(c,R(255.,214.,120.),uIs*.45);
    q-=uBak*vec2(.045,.03); q.y-=(uAc-1.)*.36;
    { vec2 y=q-vec2(0.,-.02); y.y*=1.10; float r=length(y); vec3 t=mix(uYz,c,.30); t=mix(t,c,smoothstep(.20,.40,r)*.45); c=mix(c,t,1.-smoothstep(.375,.395,r));                       // yüz: içerisi loş, kenarı yumuşak
      for(int i=0;i<2;i++){ vec2 k=q-vec2(i==0?-.235:.235,-.135); c=mix(c,R(255.,120.,120.),.38*exp(-dot(k,k)*420.)); }
      float gl=abs(q.y+.178-q.x*q.x*4.2); c=mix(c,R(86.,34.,48.),(1.-ks(.0125,gl))*(1.-ks(.088,abs(q.x)))); }                                            // gülümseme
    for(int i=0;i<2;i++){ vec2 e=q-vec2(i==0?-.135:.135,0.); float ka=mix(1.,.10,uKirp); if(uKirp>.75){ float yy=abs(e.y+.02+e.x*e.x*4.)-.014; c=mix(c,R(86.,34.,48.),(1.-ks(0.,yy))*(1.-ks(.10,abs(e.x)))); continue; }
      vec2 k=vec2(.108,.142*ka); c=mix(c,R(86.,34.,48.),1.-ks(1.,length(e/(k+.013)))); float ic=1.-ks(1.,length(e/k)); c=mix(c,vec3(1.),ic); vec2 b=e-uBak*vec2(.030,.035); c=mix(c,R(43.,21.,64.),(1.-ks(.078,length(b)))*ic); c=mix(c,vec3(1.),(1.-ks(.028,length(b-vec2(-.024,.032))))*ic); c=mix(c,vec3(1.),(1.-ks(.013,length(b-vec2(.026,-.026))))*ic); } }`;

  /* ---------- nesneler ---------- */
  let G = null, S = null; const Y = { ad: null, soz: null, hazir: false };
  const v0 = V(), v1 = V(), v2 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), m0 = new THREE.Matrix4(), nefes = n => MV.nefes ? MV.nefes(n) : Promise.resolve();
  const acik = o => { o.traverse(m => { m.frustumCulled = false; }); return o; };
  function duzlem(f, u) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; ' + f })); m.frustumCulled = false; return m; }
  async function kurHepsi(ctx) {
    const s = ctx.sahne, mal = MV.boya({ u: uK, bas: BAS, desen: DESEN, isl: .5 }), g0 = { kok: new THREE.Group(), parca: [] }, ek = (g, ka) => acik(MV.parca(g, mal, ka));
    g0.tam = ek(tamGeo(), 9); await nefes(); g0.kase = ek(kaseGeo(HA, -PI / 2, MV.pc ? 16 : 10), 8); await nefes(); g0.kok.add(g0.tam, g0.kase);
    g0.cat = {}; const cm = catlakMal(false), hm = catlakMal(true); [2, 3].forEach(n => { const g = catlakGeo(n), a = new THREE.Mesh(g, hm), b = new THREE.Mesh(g, cm), o = new THREE.Group(); a.renderOrder = 2; b.renderOrder = 3; o.add(b, a); g0.cat[n] = acik(o); g0.kok.add(o); }); await nefes();
    { // delik: kabuk kalınlığı (krem) + içerisi (koyu, gözlü)
      const L = HUCRE[DELIK], P = [], U = [], I = [], N = [], o = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]);
      [[.020, 1, 2], [.030, .84, 1]].forEach(([d, k, u]) => { const D = L.map(p => [kar(o[0], p[0], k), kar(o[1], p[1], k) + (k < 1 ? .012 : 0)]); let T = ucgenle(D); for (let i = 0; i < 3; i++) T = bol(D, T).T; const b = P.length / 3; D.forEach(p => { const x = yz(p[0], p[1]), n = dik(p[0], p[1]); P.push(x.x + n.x * d, x.y + n.y * d, x.z + n.z * d); N.push(n.x, n.y, n.z); U.push(u, 0); }); T.forEach(i => I.push(b + i)); });
      g0.delik = acik(new THREE.Mesh(geoYap(P, N, U, I), MV.boya({ u: uD, desen: GOZ, isl: 0, cift: true }))); g0.kok.add(g0.delik); }
    for (let i = 0; i < HUCRE.length; i++) { const g = hucreGeo(HUCRE[i]), c = g.boundingSphere.center.clone(), a = new THREE.Group(), b = ek(g, 6); b.position.copy(c).negate(); a.add(b); s.add(a); g0.parca.push({ g: a, c, v: V(), w: V(), t: -1, i, sek: 0, k0: 1 }); await nefes(); }
    { const b = ek(kaseGeo(HC, PI / 2, 5), 7); g0.sapkaY = BOY * sin(.93); b.position.y = -g0.sapkaY; g0.sapka = new THREE.Group(); g0.sapka.add(b); s.add(g0.sapka); }
    g0.isin = duzlem(`uniform float uA,uT; void main(){ float l=length(vU), a=atan(vU.x,vU.y); float s=.5+.5*sin(a*9.+uT*.35); s=smoothstep(.30,.75,s); float k=max(0.,1.-l); gl_FragColor=vec4(mix(vec3(1.,.80,.34),vec3(1.,.96,.76),k),clamp(k*k*1.5+k*s*.75,0.,1.)*uA);
      #include <colorspace_fragment>
      }`, { uA: { value: 0 }, uT: { value: 0 } }); g0.isin.renderOrder = -15; s.add(g0.isin);
    g0.golge = duzlem('void main(){ float r=length(vU); gl_FragColor=vec4(.05,.20,.20,.46*(1.-smoothstep(.30,1.,r))); }', {}); g0.golge.renderOrder = -14; s.add(g0.golge);
    s.add(g0.kok); g0.dilim = new THREE.Group(); s.add(g0.dilim); G = g0; gizle();
  }
  function gizle() { [G.kok, G.isin, G.golge, G.sapka, G.dilim].forEach(o => { o.visible = false; }); G.parca.forEach(p => { p.t = -1; p.sek = 0; p.g.visible = false; }); if (Y.kok) Y.kok.visible = false; }

  /* ---------- yer ve boy ---------- */
  function olcu() {
    const a = MV.alan, dar = a.w < 13, z = -5, kz = MV.ctx.kamera.position.z, f = (kz - z) / kz, ust = MV.guvenli ? MV.guvenli.ust : a.y1 - .5, taban = a.y0 + (dar ? 2.3 : 1.62), boy = Math.min(5.7, a.w * .43, (ust - taban) * .66);
    return { z, f, taban, boy, k: boy / (2 * BOY) * f, x: dar ? .5 : Math.min(1.15, a.w * .07), dar };
  }
  function dinoYer(k) { // ortadaki yavru yana kayar, yumurtaya yer açar
    const L = MV.dino && MV.dino.liste; if (!L || L.length < 3) return; const D = L[1]; if (!S.d0 || S.d0.D !== D) S.d0 = { D, x: D.x0 }; const o = S.o, d = D.d || 1, sol = L[0].x0 / (L[0].d || 1), h = o.dar ? kar(sol, o.x - o.boy / 2 / BOY, .72) : kar(sol, o.x - o.boy / 2 / BOY, .60), x = kar(S.d0.x, h * d, k);
    D.x0 = x; if (D.g) D.g.position.x = x; if (D.golge) D.golge.position.x = x;
    if (S.yer === 'gece' && D.Y && D.olcek) { // mantarların (z 1,15) önü: derinlik değişir, ekrandaki yeri ve boyu aynı kalır
      const kz = MV.ctx.kamera.position.z, z = D.Y.z, z2 = kar(z, 3.6, k), m = (kz - z2) / (kz - z), P = D.g.position, G2 = D.golge; // dino.js (sıra 60) yerini her karede yeniden yazar; burası 62
      P.set(x * m, P.y * m, z2 + P.z - z); D.g.scale.setScalar(D.olcek * m); if (G2) { G2.position.set(x * m, (D.y0 + .02) * m, z2); G2.scale.multiplyScalar(m); }
    }
  }
  /* bitiş ekranı: düğmelerin altında kalan boşluğa göre yer ve boy (dönüşümden etkilenmesin diye offset ile ölçülür) */
  function sonYer() {
    const A = MV.alan, o = S.o, e = document.querySelector('.son .orta'); S.sonT = Math.min(o.taban, A.y0 + .75); S.sonK = .5; if (!e || !e.offsetHeight) return;
    let alt = 0; for (const d of e.querySelectorAll('.dg')) { let y = d.offsetHeight, n = d; while (n) { y += n.offsetTop; n = n.offsetParent; } alt = Math.max(alt, y); }
    if (!alt) return; const yer = A.y1 - (alt + 20) / innerHeight * A.h; S.sonK = kis((yer - S.sonT) / (o.boy * 1.02), .30, .5); S.sonT = Math.max(S.sonT, Math.min(o.taban - .12, yer - S.sonK * o.boy * 1.02));
  }
  const odakN = { bas: V(), x: 0, y: 0, z: 0 };
  function odak(x, y, z) { const dn = MV.dino; if (!dn || !dn.liste) return; odakN.x = odakN.bas.x = x; odakN.y = odakN.bas.y = y; odakN.z = odakN.bas.z = z; if ('odak' in dn) { dn.odak = odakN; return; } for (const D of dn.liste) { D.is = 'bak'; D.isS = 0; D.isL = 99; D.es = odakN; } }
  function odakBirak() { const dn = MV.dino; if (!dn || !dn.liste) return; if ('odak' in dn) dn.odak = null; for (const D of dn.liste) if (D.es === odakN) { D.is = null; D.es = null; D.isT = 1; } }
  function yavrular(ara, f) { const L = MV.dino && MV.dino.liste; if (L) L.forEach((D, i) => S.is.push({ t: S.t + i * ara, f: () => f(D) })); }
  const sevinsinler = (guc, ara) => yavrular(ara || .1, D => MV.dino.sevin ? MV.dino.sevin(D, guc) : MV.dino.tepki(D.ad, 'sevin')), yapsinlar = (is, ara) => { if (MV.dino && MV.dino.yap) yavrular(ara || .15, D => MV.dino.yap(D.ad, is)); };

  /* ---------- yavru: model arkada yüklenir, parça parça ısıtılır ---------- */
  function yavruYukle(ad) {
    if (Y.ad === ad && Y.soz) return Y.soz; yavruBirak(); Y.ad = ad;
    return Y.soz = (async () => {
      let g = null, b = null; if (MV.dino && MV.dino.yavru) try { const y = await MV.dino.yavru(ad); if (y) { g = y.grup; b = y.birak; } } catch (e) { MV.hata(e, 'yavru ' + ad); }
      if (!g) for (const a of [ad, 'uzun', 'stego']) { const gl = await MV.modelYukle(a); if (!gl) continue; g = gl.scene; const ag = []; g.traverse(o => { if (o.isMesh) ag.push(o); });
        for (const o of ag) { const goz = /goz|eye/i.test(o.name + (o.material.name || '')), map = o.material.map, r = o.material.color; if (map) map.anisotropy = 8; o.material = MV.boya({ map, isl: 0, yum: goz ? .3 : .13, desen: goz ? 'duz=.72;' : '' }); if (!map && r) o.material.color.copy(r); await nefes(); if (!goz || o.isSkinnedMesh) MV.konturEkle(o, goz ? 3.5 : 8); await nefes(); } break; }
      if (!g || Y.ad !== ad) return null; acik(g); iskelet(g); await nefes(); const kok = new THREE.Group(); kok.add(g); if (MV.isitParca) await MV.isitParca(kok); if (Y.ad !== ad) return null;
      kok.visible = false; MV.ctx.sahne.add(kok); Y.kok = kok; Y.birak = b; Y.hazir = true; return Y;
    })().catch(e => { MV.hata(e, 'yavru yükleme'); return null; });
  }
  function yavruBirak() { if (Y.kok && Y.kok.parent) Y.kok.parent.remove(Y.kok); if (Y.birak) try { Y.birak(); } catch (e) { MV.hata(e, 'yavru bırak'); } Y.kok = Y.birak = Y.soz = Y.ad = null; Y.hazir = false; }
  function iskelet(g) {
    g.updateMatrixWorld(true); const K = Y.K = {}, ada = {}, ag = []; Y.g = g; Y.sekil = []; g.traverse(o => { if (o.isMesh) { ag.push(o); if (o.morphTargetInfluences && o.name !== 'kontur') Y.sekil.push(o); } else if (o.name) ada[o.name] = o; });
    const kr = new THREE.Quaternion(); g.getWorldQuaternion(kr).invert(); const kem = b => { const P = new THREE.Quaternion(); b.parent.getWorldQuaternion(P); P.premultiply(kr); return { b, A: P.clone().invert(), B: P.clone().multiply(b.quaternion) }; };
    ['govde', 'gogus', 'kafa', 'cene', 'dil1', 'dil2', 'goz_L', 'goz_R', 'kol_L', 'kol_R'].forEach(n => { if (ada[n]) K[n] = kem(ada[n]); }); const z = re => Object.keys(ada).filter(n => re.test(n)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/)).map(n => kem(ada[n])); Y.boyun = z(/^boyun\d+$/); Y.kuyruk = z(/^kuyruk\d+$/);
    const kutu = new THREE.Box3(), b = new THREE.Box3(), kf = K.kafa.b, N = []; ag.forEach(o => { if (!o.isSkinnedMesh || o.name === 'kontur') return; const a = o.geometry.attributes, i = o.skeleton.bones.indexOf(kf); for (let j = 0; j < a.position.count; j++) { v0.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld); kutu.expandByPoint(v0); if (i < 0) continue; let w = 0; for (let t = 0; t < 4; t++) if (a.skinIndex.getComponent(j, t) === i) w += a.skinWeight.getComponent(j, t); if (w > .6) { b.expandByPoint(v0); N.push(v0.x, v0.y, v0.z); } } });
    const B = Y.boy = kutu.max.y - kutu.min.y || 1; Y.alt = kutu.min.y; const gz = V(0, b.max.y * .85, b.max.z * .7); if (K.goz_L && K.goz_R) { K.goz_L.b.getWorldPosition(gz); K.goz_R.b.getWorldPosition(v1); gz.lerp(v1, .5); }
    let ty = gz.y, gen = .05; for (let i = 0; i < N.length; i += 3) { const dz = N[i + 2] - gz.z; if (abs(N[i]) < .05 * B && dz < .06 * B && dz > -.26 * B) ty = Math.max(ty, N[i + 1]); if (abs(N[i + 1] - gz.y) < .08 * B) gen = Math.max(gen, abs(N[i])); }
    const sk = gen * .92 / .56, M = new THREE.Matrix4().compose(V(.02 * B, ty - .025 * B, gz.z - .15 * B), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.10, .5, -.13)), V(sk, sk, sk)); Y.sapB = kf; if (ada.ibik2) { // ibikli yavru: şapka ibiğin ucuna yan oturur, ucu taşıyan kemiğe bağlanır
      v1.set(0, -9e9, 0); ag.forEach(o => { if (!o.isSkinnedMesh || o.name === 'kontur') return; const a = o.geometry.attributes, ib = o.skeleton.bones.indexOf(ada.ibik2); for (let j = 0; j < a.position.count; j++) { let w = 0; for (let t = 0; t < 4; t++) if (a.skinIndex.getComponent(j, t) === ib) w += a.skinWeight.getComponent(j, t); if (w < .6) continue; v0.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld); if (v0.y > v1.y) v1.set(0, v0.y, v0.z); } });
      const k = sk * .80; Y.sapB = ada.ibik2; M.compose(v0.set(.012 * B, v1.y + .012 * B, v1.z + .03 * B), new THREE.Quaternion().setFromEuler(new THREE.Euler(.10, .5, -.20)), V(k, k, k)); }
    Y.sapM = Y.sapB.matrixWorld.clone().invert().multiply(M); // tepe kabuğunun kafadaki yeri
    const c = K.dil2 || K.cene; v0.set(0, gz.y - .15 * B, b.max.z); if (c) { c.b.getWorldPosition(v0); v0.y += .03 * B; } Y.agizL = kf.worldToLocal(v0.clone()); Y.gozL = kf.worldToLocal(gz.clone());
  }
  const donK = (k, x, y, z) => { if (!k) return; e0.set(x, y, z, 'YXZ'); q0.setFromEuler(e0); k.b.quaternion.copy(k.A).multiply(q0).multiply(k.B); };
  const KAN = ['cik', 'ez', 'bx', 'by', 'yat', 'cene', 'sas', 'gul', 'yan', 'gx', 'gy', 'kol', 'dil'];
  function yavruSifir() { Y.s = {}; KAN.forEach(k => { Y.s[k] = { x: 0, v: 0 }; }); Y.goz = 1; Y.kirpT = 1.5; Y.zip = 0; Y.zipV = 0; Y.faz = 0; }
  const zipla = v => { Y.zipV = v; Y.zip = .01; };
  /* yavrunun oyunu: b = kabuk açıldığından beri geçen süre */
  const SN = { goz: .62, sol: .95, sag: 1.55, feza: 2.15, dilim: 2.75, yut: 4.55, cigne: 1.25, son: 7.3 };
  function yavruOyna(b, dt) {
    const s = Y.s, K = Y.K; Y.faz += dt; let kirp = 0, cene = .04, sas = 0, gul = .3, yan = 0, bx = 0, by = 0, yat = 0, gx = 0, gy = 0, dil = 0, kol = 1, ez = 0; const cg = b - SN.yut;
    if (b < SN.goz) { kirp = 1; bx = .12; yat = .06 * sin(b * 16) * yum(.25, .5, b); }
    else if (b < SN.feza) { sas = 1; cene = .20; by = b < SN.sol ? 0 : b < SN.sag ? -.62 : .62; gy = by * .5; bx = -.04; if (abs(b - SN.sag - .10) < .07 || abs(b - SN.goz - .16) < .07) kirp = 1; } // şaşkın: sola, sağa
    else if (b < SN.dilim + .1) { const p = b - SN.feza; gul = yum(.1, .4, p); sas = 1 - gul; yat = .24 * yum(.05, .35, p); cene = .10 + .14 * gul; bx = -.02; if ((p > .20 && p < .30) || (p > .42 && p < .53)) kirp = 1; } // Feza'yı görür, iki kez göz kırpar
    else if (cg < 0) { // dilimi gözüyle izler, ağzını açar
      v0.copy(Y.gozL).applyMatrix4(K.kafa.b.matrixWorld); v1.copy(G.dilim.position).sub(v0); by = kis(Math.atan2(v1.x, Math.max(1.6, v1.z + 2.4)), -.7, .7); bx = kis(-Math.atan2(v1.y, 2.6), -.62, .1); gx = bx * .4; gy = by * .4; gul = .8; const a = yum(1.15, .62, -cg); sas = .5 * (1 - a); cene = cg > -.05 ? 0 : .12 + .72 * a; dil = .5 * a; ez = .05 * a; bx = kar(bx, -.24, a * .8); }
    else if (cg < SN.cigne) { const c = cg * 3.6 * TUR; yan = 1; cene = cg < .14 ? 0 : .02 + .11 * abs(sin(c / 2)); gul = 1; yat = .08 * sin(c / 2); kirp = cg < .42 ? 1 : 0; ez = .02 * cos(c); bx = .05; }
    else if (b < SN.son) { const p = cg - SN.cigne; gul = 1; cene = .30 + .10 * sin(p * 9); yat = .13 * sin(p * 7); bx = -.08; dil = .3; if ((p > .5 && p < .62) || (p > 1.1 && p < 1.3)) kirp = 1; kol = 1 + .6 * sin(p * 14); }
    else { Y.kirpT -= dt; if (Y.kirpT < 0) Y.kirpT = 2 + 2 * MV.rnd(); kirp = Y.kirpT < .13 ? 1 : 0; yat = .08 * sin(Y.faz * 2.1); cene = .16; gul = 1; by = .22 * sin(Y.faz * .9); }
    if (S.gul > 0) { S.gul -= dt; kirp = 1; gul = 1; cene = .34; yat += .12 * sin(Y.faz * 15); }
    yay(s.cik, 1, 1.75, .42, dt); yay(s.ez, ez, 3.4, .34, dt); yay(s.bx, bx, 2.6, .55, dt); yay(s.by, by, 2.3, .62, dt); yay(s.yat, yat, 2.6, .5, dt); yay(s.cene, cene, 6, .6, dt); yay(s.sas, sas, 4, .7, dt); yay(s.gul, gul, 3, .8, dt); yay(s.yan, yan, 4.5, .45, dt); yay(s.gx, gx, 6, .9, dt); yay(s.gy, gy, 6, .9, dt); yay(s.kol, kol, 3, .6, dt); yay(s.dil, dil, 4, .7, dt);
    Y.goz = kis(Y.goz + (kirp ? 1 : -1) * dt / .07, 0, 1); if (Y.zip > 0) { Y.zipV -= 15 * dt; Y.zip += Y.zipV * dt; if (Y.zip <= 0) { s.ez.v -= 2.4; Y.zip = 0; Y.zipV = 0; } }
    /* yerleşim: kâsenin içinde, onunla sallanır; ayaklar içeride görünmez */
    const bk = kar(.50, 1, kis(s.cik.x, 0, 1.06)), olc = 1.62 / Y.boy * bk, e = kis(s.ez.x, -.2, .2) + .010 * sin(Y.faz * 2.4), sq = 1 / Math.sqrt(1 + e);
    m0.compose(v0.set(0, -.76 + (s.cik.x - 1) * .34 + Y.zip, -.10 * bk), q0.setFromEuler(e0.set(-.10, -.10, 0, 'XYZ')), v1.set(olc * sq, olc * (1 + e), olc * sq)); m0.premultiply(G.kok.matrixWorld); m0.decompose(Y.kok.position, Y.kok.quaternion, Y.kok.scale); Y.g.position.y = -Y.alt; Y.kok.visible = true;
    const n = Y.boyun.length || 1, nef = sin(Y.faz * 2.2); donK(K.govde, -.02 * nef, s.by.x * .08, 0); donK(K.gogus, .03 * nef + s.bx.x * .15, s.by.x * .14, 0); Y.boyun.forEach(k => donK(k, s.bx.x * .3 / n, s.by.x * .4 / n, s.yat.x * .3 / n)); donK(K.kafa, s.bx.x * .6, s.by.x * .5, s.yat.x * .8);
    donK(K.cene, kis(s.cene.x, 0, 1), 0, 0); donK(K.dil1, -.12 * s.cene.x, 0, 0); donK(K.dil2, -.25 * s.dil.x, 0, 0); donK(K.goz_L, s.gx.x, s.gy.x, 0); donK(K.goz_R, s.gx.x, s.gy.x, 0); const kl = s.kol.x; donK(K.kol_L, -.95 * kl, 0, .10); donK(K.kol_R, -.95 * kl, 0, -.10);
    Y.kuyruk.forEach((k, i) => donK(k, .1, .5 * sin(Y.faz * 6 - i * .7) / Y.kuyruk.length, 0));
    for (const q of Y.sekil) { const d = q.morphTargetDictionary, a = q.morphTargetInfluences; if (!d) continue; if (d.kirp !== undefined) a[d.kirp] = yum(0, 1, Y.goz); if (d.gulus !== undefined) a[d.gulus] = kis(s.gul.x, 0, 1) * (1 - .6 * kis(s.cene.x, 0, 1)); if (d.yanak !== undefined) a[d.yanak] = kis(s.yan.x, 0, 1.15); if (d.saskin !== undefined) a[d.saskin] = kis(s.sas.x, 0, 1) * (1 - Y.goz); }
    Y.kok.updateMatrixWorld(true);
  }
  function sapkaOyna(b, dt) { // tepe kabuğu havaya fırlar, 'tok' diye yavrunun başına oturur
    const u = kis(b / .78, 0, 1), P = S.sap0, k = u * u * (3 - 2 * u), g = G.sapka; m0.copy(Y.sapB.matrixWorld).multiply(Y.sapM); m0.decompose(v0, q0, v1); g.visible = true;
    if (u >= 1 && !S.sapS) { Y.s.ez.v -= 2.2; Y.s.bx.v += 1.6; S.sapS = { x: 0, v: 3.2 }; MV.olay('yumurtaKipir', { x: S.o.x }); }
    g.position.lerpVectors(P.p, v0, k); g.position.y += 4 * u * (1 - u) * 1.75 * S.o.f; g.quaternion.copy(P.q).slerp(q0, k); if (u < 1) { q1.setFromAxisAngle(v2.set(0, 0, 1), sin(u * PI) * .5); g.quaternion.premultiply(q1); } g.scale.copy(P.s).lerp(v1, k);
    if (S.sapS) { yay(S.sapS, 0, 2.6, .28, dt); q1.setFromAxisAngle(v2.set(0, 0, 1), S.sapS.x); g.quaternion.multiply(q1); }
  }

  /* ---------- ilk dilim ---------- */
  function dilimKur(yer) {
    const T = MV.meyve && MV.meyve.tanim || {}, L = ((MV.YERLER && MV.YERLER[yer] || {}).ozel || []).concat(['cilek', 'karpuz', 'portakal']), tur = L.find(t => T[t] && T[t].dilim); G.dilim.clear(); S.tur = tur; if (!tur) return; const d = T[tur].dilim; if (!d.geo.boundingSphere) d.geo.computeBoundingSphere(); S.dilR = d.geo.boundingSphere.radius || 1; G.dilim.add(acik(MV.parca(d.geo, d.mat, 6))); S.renk = T[tur].renk;
  }
  function dilimOyna(b, dt) { // gökten yaprak gibi salınarak iner
    const u = (b - SN.dilim) / (SN.yut - SN.dilim), g = G.dilim; if (!S.tur || u < 0) { g.visible = false; return; }
    if (u >= 1) { if (!S.yedi) { S.yedi = 1; g.visible = false; const a = S.agiz || v2.copy(Y.agizL).applyMatrix4(Y.K.kafa.b.matrixWorld), w = 1 - a.z / MV.ctx.kamera.position.z; Y.s.cene.v = -20; Y.s.ez.v -= 2.4; MV.olay('kap', { dino: S.ad, tur: S.tur, renk: S.renk, x: a.x / w, y: a.y / w, yenen: 1, ilk: true }); } return; }
    const A = MV.alan, a = (S.agiz = S.agiz || V()).copy(Y.agizL).applyMatrix4(Y.K.kafa.b.matrixWorld), us = Math.min(A.y1 + 1, a.y / S.o.f + 6.5) * S.o.f, sal = 1 - yum(.45, .75, u), yan = 1 - yum(.70, 1, u); g.visible = true;
    g.position.set(a.x + (2.15 * yan + sin(u * 9.5 + .6) * .8 * sal) * S.o.f, kar(us, a.y, 1 - Math.pow(1 - Math.min(1, u / .86), 1.45)) + .35 * sin(PI * yum(.70, 1, u)) * S.o.f, a.z + kar(1.6, .15, yum(.75, 1, u))); g.scale.setScalar(Math.max(1e-3, .62 * S.o.f * kar(1, .55, yum(.80, 1, u)) * yum(0, .1, u) / S.dilR)); g.rotation.set(.15, sin(u * 6) * .5, -cos(u * 9.5 + .6) * .55 * sal);
    if ((S.izT -= dt) < 0 && MV.efekt) { S.izT = .16; MV.efekt.yildiz(g.position.x / S.o.f, g.position.y / S.o.f, 1, { hiz: .8, boy: .15, omur: .7, piril: 1, g: .6 }); }
  }

  /* ---------- akış ---------- */
  function boyaSec(yer) { const r = RENK[yer] || RENK.kir; uK.uA.value.set(r.a); uK.uA2.value.set(r.a2); uK.uB.value.set(r.b); uK.uCc.value.set(r.c); uK.uD.value.set(r.d); uK.uEe.value.set(r.e); uK.uTip.value = r.tip; uD.uYz.value.set(YUZ[(MV.YERLER && MV.YERLER[yer] || {}).yumurta] || YUZ.anki); }
  const durum = yer => { const k = MV.kayit, g = kis(k && k.gerek ? k.gerek(yer) : 3, 2, 3); return { gerek: g, eski: kis(k && k.v.yumurta[yer] || 0, 0, g - 1), ad: (MV.YERLER && MV.YERLER[yer] || {}).yumurta || 'anki' }; };
  function hazirla(yer) { const d = durum(yer || MV.kayit.v.yer); if (d.eski + 1 >= d.gerek) return yavruYukle(d.ad); }
  function baslat(yer) {
    yer = yer || (MV.kayit ? MV.kayit.v.yer : 'kir'); if (!G) return MV.olay('yumurtaBitti', { cikti: false }); if (S) bitir(); const d = durum(yer), o = olcu(), n = d.eski + 1, cik = n >= d.gerek;
    S = { yer, ad: d.ad, gerek: d.gerek, n, cik, o, t: 0, a: { x: 0, v: 0 }, oturdu: 0, adim: 0, p: n - 1, pH: n - 1, adimT: 0, bitT: 0, kirT: 0, kipT: 2.7, isik: 0, isikV: 0, iA: 0, gk: 0, is: [], dok: -9, gul: 0, gid: 0, izT: 0, gozT: 0, kr: 1.3, bx: 0, by: 0, parT: 0, dokunan: {}, delikT: 0, ex: 99, ey: 0 };
    { let a = PI * 1.2; const uzak = MV.alan.w / 2 + 2.6; while (xA(a) * o.boy / 2 / BOY + o.x < uzak) a += .1; S.a0 = a; } if (cik) { yavruSifir(); Y.s.cik.x = .3; hazirla(yer); dilimKur(yer); }
    if (MV.kayit) { MV.kayit.v.yumurta[yer] = n; MV.kayit.yaz(); }          // tur kazanıldı: sahne yarıda kesilse de kaybolmasın
    boyaSec(yer); uK.uG.value = d.gerek; uK.uN.value = n - 1; uK.uPar.value = 0; const E = ERIM[d.gerek]; uC.uE.value.set(E[0], E[1], E[2] || 9); gizle(); G.kok.visible = G.golge.visible = G.isin.visible = G.tam.visible = true; G.kase.visible = false; [2, 3].forEach(k => { G.cat[k].visible = k === d.gerek; });
    S.delik = cik; G.delik.visible = cik; uD.uAc.value = cik ? 1 : 0; guncelle(0); MV.olay('yumurtaGeldi', { sn: 1.6 });
  }
  function ilerle() { // bir çatlama adımı
    if (S.adim >= 3 || !S.oturdu) return; S.adim++; S.adimT = S.t; const h = [0, .42, .74, 1][S.adim]; S.pH = S.n - 1 + (S.cik ? h * .55 : h); MV.olay('yumurtaCit', { k: h, x: S.o.x }); S.isikV = 1;
    if (S.adim < 3) return; S.bitT = S.t; MV.olay('yumurtaCatla', { yer: S.yer, n: S.n, gerek: S.gerek }); S.parT = .7; const q = yz(YILDIZ[S.gerek][S.n - 1], FS).applyMatrix4(G.kok.matrixWorld);
    if (MV.efekt) MV.efekt.yildiz(q.x / S.o.f, q.y / S.o.f, 9, { r0: .4, hiz: 6.5, boy: .2, omur: .8, z: -4 }); if (S.cik) yapsinlar('vay', .1); else { sevinsinler(.9, .13); if (S.gerek - S.n === 1) S.delikT = S.t + .35; }
  }
  function dokun(x, y) {
    const o = S.o; S.dok = S.t; if (S.kirT) { const b = S.t - S.kirT; if (b > SN.feza && S.gul <= 0 && !(b > SN.dilim && b < SN.yut + SN.cigne)) { S.gul = .8; zipla(2.6); if (MV.efekt) MV.efekt.kalp(o.x + .9, o.taban + o.boy * .8); } return; }
    const yon = x < S.ex - .25 ? 1 : x > S.ex + .25 ? -1 : (S.yon = -(S.yon || 1)); S.a.v += yon * 1.75; S.isikV = 1; MV.olay('yumurtaDokun', { x, y, guc: .5 + .2 * S.adim }); if (MV.efekt) MV.efekt.yildiz(x, y, 5, { hiz: 5, boy: .16, omur: .55, piril: .6, z: 2.2 }); S.cevap = S.t + .55; if (S.t - S.adimT > .38) ilerle();
  }
  MV.on('parmak', e => { if (!S || MV.durum.mod !== 'yumurta' || S.gid) return; if (e.faz === 'birak') { delete S.dokunan[e.id]; return; } const dx = (e.x - S.ex) / (S.o.boy * .46), dy = (e.y - S.ey) / (S.o.boy * .58), ic = dx * dx + dy * dy < 1; if (ic && S.oturdu && !S.dokunan[e.id] && S.t - S.dok > .16) dokun(e.x, e.y); S.dokunan[e.id] = ic; });

  function kir() { // kabuk açılıyor
    S.kirT = S.t; const M = G.kok.matrixWorld, o = S.o; G.tam.visible = G.cat[S.gerek].visible = G.delik.visible = false; G.kase.visible = true;
    G.parca.forEach(p => { if (p.i !== DELIK) atParca(p); }); G.sapka.position.set(0, G.sapkaY, 0).applyMatrix4(M); S.sap0 = { p: G.sapka.position.clone(), q: G.kok.quaternion.clone(), s: G.kok.scale.clone() }; S.a.v += .5;
    const x = o.x, y = o.taban + o.boy * .58, E = MV.efekt; if (E) { E.patla(x, y, 3.1, { omur: .42, z: -9.5 }); E.dalga(x, y, 7.5); E.yildiz(x, y, 16, { r0: 1.2, hiz: 11, boy: .27, omur: 1.1, z: -9 }); E.konfeti(x - 1.6, y, 16, 11, PI * .62, .8); E.konfeti(x + 1.6, y, 16, 11, PI * .38, .8); }
    MV.olay('yumurtaKir', { x, y }); if (MV.kayit) { const v = MV.kayit.v; if (v.acik.indexOf(S.ad) < 0) v.acik.push(S.ad); v.yeni = S.ad; MV.kayit.yaz(); } sevinsinler(1.2, .09);
  }
  function atParca(p) { const g = p.g, x = p.c.x, on = p.c.z > .2; g.position.copy(p.c).applyMatrix4(G.kok.matrixWorld); g.quaternion.copy(G.kok.quaternion); g.scale.copy(G.kok.scale); g.visible = true; p.t = 0; p.sek = 0; p.v.set((x + sap(.25)) * (on ? 7.5 : 6) + (abs(x) < .3 && on ? (x < 0 ? -4 : 4) : 0), 4.2 + p.c.y * 4.5 + 2 * rnd(), on ? 1.2 : -2.5); p.w.set(sap(4), sap(4), sap(6)); p.k0 = g.scale.x; }
  function parcaYuru(dt) {
    for (const p of G.parca) {
      if (p.t < 0) continue; p.t += dt; const g = p.g, l = p.w.length(); p.v.y -= 15 * dt; g.position.addScaledVector(p.v, dt); g.position.z = kis(g.position.z, S.o.z - 2.2, S.o.z + 2.5 - Math.min(3.4, p.t * 7)); if (l > .01) g.rotateOnWorldAxis(v0.copy(p.w).divideScalar(l), l * dt);
      if (g.position.y < (S.o.taban - .1) * S.o.f && p.v.y < 0 && !p.sek) { p.sek = 1; p.v.y *= -.34; p.v.x *= .5; p.w.multiplyScalar(.4); } const k = 1 - yum(.95, 1.45, p.t); g.scale.setScalar(p.k0 * Math.max(.001, k)); if (k <= 0) { p.t = -1; g.visible = false; }
    }
  }

  function guncelle(dt) {
    if (!S) return; const o = S.o; S.t += dt; const t = S.t;
    for (let i = S.is.length - 1; i >= 0; i--) if (S.is[i].t <= t) S.is.splice(i, 1)[0].f();
    /* yuvarlanma → oturma → sallanma */
    const T1 = 1.62, vs = 2.15; let a;
    if (t < T1) { const u = t / T1, u2 = u * u, u3 = u2 * u; a = S.a0 * (2 * u3 - 3 * u2 + 1) - S.a0 * 1.12 * (u3 - 2 * u2 + u) - vs * T1 * (u3 - u2); a -= .16 * sin(2 * a) * (1 - u); }
    else { if (!S.oturdu) { S.oturdu = t; S.a.x = 0; S.a.v = -vs; MV.olay('yumurtaOturdu', { x: o.x }); MV.olay('zipla', { x: o.x, guc: 1, yumurta: true }); sevinsinler(.6, .12); } a = yay(S.a, 0, .80, S.kirT ? .30 : .24, dt); }
    /* içeriden kıpırtı */
    if (S.oturdu && !S.kirT && !S.gid) { if (S.cevap && t > S.cevap) { S.cevap = 0; S.kipT = t; } if (t > S.kipT) { S.a.v += (rnd() < .5 ? -1 : 1) * (S.cik ? 1.25 : .8) * (.7 + .3 * rnd()); S.kipT = t + (S.cik ? .8 : 1.15) + .5 * rnd(); MV.olay('yumurtaKipir', { x: o.x }); S.isikV = Math.max(S.isikV, .6); } }
    /* dokunulmazsa kendi ilerler */
    if (S.oturdu && S.adim < 3 && ((t > 4.05 && t - Math.max(S.dok, S.adimT) > (S.dok > 0 ? 1.5 : .8)) || (t > 7 && t - S.adimT > .55))) { S.a.v += (S.adim % 2 ? -1 : 1) * 1.25; ilerle(); }
    /* son turda: birikme ve açılış */
    let bir = 0; if (S.cik && S.bitT && !S.kirT) { bir = kis((t - S.bitT) / 1.25, 0, 1); S.pH = S.n - .45 + .45 * yum(0, .7, bir); a += .035 * bir * sin(t * 38) + .05 * bir * sin(t * 23); if (bir >= 1) { if (Y.hazir) kir(); else if (t - S.bitT > 5) { MV.hata('yavru yüklenemedi: ' + S.ad); if (MV.kayit) { MV.kayit.v.yumurta[S.yer] = S.gerek - 1; MV.kayit.yaz(); } S.cik = false; } } }
    S.p = MV.yak(S.p, S.pH, 9, dt); uC.uP.value = S.p; S.parT = Math.max(0, S.parT - dt); uK.uPar.value = sin(kis(S.parT / .7, 0, 1) * PI); uK.uN.value = MV.yak(uK.uN.value, S.bitT ? S.n : S.n - 1, 8, dt);
    /* ışık */
    S.isikV = Math.max(0, S.isikV - dt * 1.6); const pay = S.p <= .02 ? 0 : kis(.34 + .30 * S.p / S.gerek, 0, .7), H = S.kirT ? 0 : kis(pay * (1 + .16 * sin(t * 2.6)) + .4 * S.isikV * (S.p > .05 ? 1 : 0) + bir, 0, 1.25); S.isik = MV.yak(S.isik, H, 7, dt); uC.uIsik.value = kis(S.isik, 0, 1); uK.uIs.value = S.kirT ? .35 * Math.exp(-(t - S.kirT) * 1.2) : kis(bir * .9 + S.isikV * .12, 0, 1);
    const iA = S.kirT ? .30 + .65 * Math.exp(-(t - S.kirT) * 1.4) : .10 * kis(S.p * 3, 0, 1) + .16 * S.p / S.gerek + .55 * bir; S.iA = MV.yak(S.iA, S.gid ? 0 : iA * (S.oturdu ? 1 : 0), 5, dt);
    /* sahneden çekilme: küçülüp yavruların yanında kalır */
    if (S.gid) { if (S.sonK === undefined && MV.durum.mod === 'son') sonYer(); S.gk = kis(S.gk + dt / .75, 0, 1); } const gk = yum(0, 1, S.gk), kk = kar(1, S.sonK || .5, gk) * (S.sil ? Math.max(.001, 1 - kis((t - S.sil) / .28, 0, 1)) : 1), kz = MV.ctx.kamera.position.z, oz = kar(-9.5, o.z, yum(.45, .95, t / T1)), of = (kz - oz) / kz, k = o.k * kk * of / o.f, tb = kar(o.taban, S.sonT === undefined ? o.taban - .12 : S.sonT, gk);
    const X = o.x * of + xA(a) * k, yy = tb * of + hA(a) * k; G.kok.position.set(X, yy, oz); G.kok.rotation.set(0, 0, -a); G.kok.scale.setScalar(k); S.ex = X / of; S.ey = yy / of; G.kok.updateMatrixWorld(true);
    const ge = k * (1.02 + .12 * abs(sin(a))); G.golge.position.set(X, tb * of + .06 * k, oz - 1.6); G.golge.scale.set(ge * 1.15, ge * .20, 1); G.isin.position.set(X, kar(yy, (tb + o.boy * .55 * kk) * of, .5), oz - 2.6); G.isin.scale.setScalar(o.boy * of * .98); G.isin.material.uniforms.uA.value = S.iA; G.isin.material.uniforms.uT.value = t; G.isin.visible = S.iA > .004;
    /* delikten bakan gözler */
    if (S.delikT && t > S.delikT) { S.delikT = 0; S.delik = true; S.delikA = t; G.delik.visible = true; const p = G.parca[DELIK]; atParca(p); p.v.set(1.5, 4.5, 2); MV.olay('yumurtaKipir', { x: o.x }); }
    if (G.delik.visible) { S.gozT -= dt; if (S.gozT < 0) { S.gozT = .55 + .8 * rnd(); S.bx = [-1, 1, 0, 0, .7, -.7][rnd() * 6 | 0]; S.by = [0, .4, 0, -.6][rnd() * 4 | 0]; } const b = uD.uBak.value; b.x = MV.yak(b.x, S.bx, 14, dt); b.y = MV.yak(b.y, S.by, 14, dt); uD.uAc.value = MV.yak(uD.uAc.value, S.delikA && t < S.delikA + .35 ? 0 : 1, 7, dt); S.kr -= dt; if (S.kr < 0) S.kr = 1.3 + 1.4 * rnd(); uD.uKirp.value = S.kr < .16 ? sin(PI * S.kr / .16) : 0; }
    if (!S.sil) { dinoYer(yum(.15, .75, t)); if (MV.durum.mod === 'yumurta') odak(X, S.kirT ? yy + 1.2 * k : yy + .2 * k, oz + 3); }
    if (S.kirT) {
      const b = t - S.kirT; if (S.sil) { Y.kok.visible = G.sapka.visible = false; } else { yavruOyna(b, dt); sapkaOyna(b, dt); dilimOyna(b, dt); }
      const an = (ad, z, f) => { if (b > z && !S[ad]) { S[ad] = 1; f(); } }; an('e1', .95, () => MV.olay('yavruCikti', { dino: S.ad, yer: S.yer })); an('e2', SN.yut + .15, () => sevinsinler(1.1, .1));
      an('e3', SN.yut + SN.cigne, () => { zipla(3); sevinsinler(1.2, .14); const E = MV.efekt; if (E) { E.konfeti(o.x, o.taban + o.boy * .9, 14, 9, PI / 2, 1.6); for (let i = 0; i < 3; i++) S.is.push({ t: t + i * .22, f: () => E.kalp(S.o.x + (i - 1) * 1.1, S.o.taban + S.o.boy * .92) }); } }); an('e4', SN.yut + SN.cigne + .62, () => zipla(2.6));
      if (!S.gid && b > SN.son - .1) cik();
    } else if (S.bitT && !S.cik && !S.gid && t > S.bitT + 2.7) cik();
    parcaYuru(dt); if (S.sil && t > S.sil + .3) bitir();
  }
  function cik() { S.gid = S.t; odakBirak(); MV.olay('yumurtaBitti', { cikti: !!S.kirT, dino: S.ad, yer: S.yer }); }
  function dinoGeri() { odakBirak(); if (S && S.d0 && MV.modul.dino && MV.modul.dino.boyut) MV.modul.dino.boyut(MV.alan); }
  function bitir() { if (!S) return; const kirildi = S.kirT; if (!S.sil) dinoGeri(); gizle(); S = null; if (kirildi) yavruBirak(); }
  MV.on('mod', e => {
    if ((e.mod === 'dev' || e.mod === 'kutlama') && e.once !== 'durdu' && G && MV.kayit && MV.kayit.yumurtaVar()) hazirla(MV.kayit.v.yer); // yavru dev meyve sırasında arkada hazırlansın
    if (!S || S.sil) return; if (e.mod === 'menu') bitir(); else if ((e.mod === 'oyun' && e.once !== 'durdu') || e.mod === 'dev') { dinoGeri(); S.sil = S.t; } // yeni tur: hızla küçülüp kaybolur
    else if (e.mod === 'son' && !S.gid) { S.gid = S.t; odakBirak(); }
  });

  MV.yumurta = { baslat, hazirla, bitir, get S() { return S; }, yavru: Y, SN, RENK };
  MV.ekle({ ad: 'yumurta', sira: 62, kur: kurHepsi, boyut() { if (S && G) { S.d0 = null; S.o = olcu(); S.sonK = S.sonT = undefined; } }, guncelle });
})();
