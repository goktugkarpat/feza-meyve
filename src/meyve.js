/* Meyveler: çatı (MV.meyve) + karpuz, portakal, çilek, muz, ananas. Sahibi: meyve1. meyve2.js aynı çatıya eklenir.
   Yöntem: gövde tek kapalı ağ (dikişsiz). Yıldız biçimli meyveler ρ(φ) kosinüs dizisiyle tarif edilir; aynı dizi GLSL'e de yazılır
   (fF(p): merkezde 0, kabukta 1), böylece iç boya her kesitte kabuğa uzaklığı bilir. Çekirdekler kesit düzleminde 2B çizilir. */
(function () {
  'use strict';
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, F = x => { const s = (+x).toFixed(5); return s.indexOf('.') < 0 ? s + '.' : s; };
  const tanim = {}, konturlar = {};
  const konturMat = k => konturlar[k] || (konturlar[k] = MV.kontur(k));

  /* ---------- GLSL yardımcıları ---------- */
  const EK = `
  float kw(float e,float x,float w){ return smoothstep(e-w,e+w,x); }                       // kenarı w kadar yumuşak basamak (türev sıçraması yok)
  vec2 dn2(vec2 p,float a){ float s=sin(a),c=cos(a); return vec2(c*p.x+s*p.y,-s*p.x+c*p.y); }
  float dam(vec2 q,vec2 b){ q/=b; q.x*=1.+.42*q.y; return length(q); }                      // damla biçimi (<1 içi), sivri ucu +y
  `;
  /* motorun boyası + kendi GLSL işlevlerimiz (on) */
  const boya = o => MV.boya(Object.assign({}, o, { bas: EK + (o.on || '') + (o.bas || '') }));
  /* kesit yüzü ön hazırlığı: N düzlem dikmesi (iki yarıda aynı), q düzlemdeki konum (q.y meyve ekseni yönü), h düzlemin merkeze uzaklığı */
  const KESIT = `float px=length(fwidth(p))*.55+1e-6; vec3 N=normalize(vNo); N*=dot(N,vec3(.137,1.,.313))<0.?-1.:1.; vec3 e1=vec3(0.,1.,0.)-N*N.y; float my=length(e1); e1=my>.06?e1/my:normalize(vec3(1.,0.,0.)-N*N.x);
    vec3 e2=cross(N,e1); float h=dot(p,N); vec2 q=vec2(dot(p,e2),dot(p,e1)); float r2=length(q)+1e-5; vec2 yon=q/r2; float en=abs(N.y); duz=1.;`;
  /* kabuğa düzlem içi uzaklık: dk (birim: R0) */
  const KABUK = `float f=fF(p); vec2 gf=vec2(fF(p+e2*.012)-f,fF(p+e1*.012)-f)/.012; float dk=max(1.-f,0.)/max(length(gf),.25);`;
  /* ıslak parıltı: yarım döndükçe yüzün üstünde kayan ışık bandı */
  const PARILTI = (R, m) => `{ float w=(dot(q,vec2(.80,.60)))/${F(R)}+(vN.x*1.5-vN.y*1.1); w=fract(w*.42+.16)/.42; float e=px/${F(R)}; float s=kw(.62,w,e)*(1.-kw(.80,w,e))+kw(.88,w,e)*(1.-kw(.93,w,e)); c+=(vec3(1.)-c)*s*.20*(${m}); }`;

  /* ---------- gövde kurucuları ---------- */
  /* rho(φ): φ=0 tepe, π dip; merkezden kabuğa uzaklık. n terimli kosinüs dizisine oturtulur. */
  function dizi(rho, n = 12) { const a = [], M = 400; for (let k = 0; k < n; k++) { let t = 0; for (let i = 0; i < M; i++) { const f = (i + .5) / M * PI; t += rho(f) * Math.cos(k * f); } a.push(t * (k ? 2 : 1) / M); } return a; }
  const diziDeger = (a, f) => a.reduce((s, v, k) => s + v * Math.cos(k * f), 0);
  /* nokta listesi [[yarıçap, y],…] tepeden dibe → rho */
  function profil(P) {
    const eg = new THREE.CatmullRomCurve3(P.map(p => V(p[0], p[1], 0)), false, 'centripetal').getPoints(600).map(v => [Math.atan2(Math.max(v.x, 0), v.y), Math.hypot(v.x, v.y)]); eg[0][0] = 0; eg[eg.length - 1][0] = PI;
    return f => { for (let i = 1; i < eg.length; i++) if (eg[i][0] >= f) { const a = eg[i - 1], b = eg[i], t = (f - a[0]) / Math.max(b[0] - a[0], 1e-6); return a[1] + (b[1] - a[1]) * MV.kis(t, 0, 1); } return eg[eg.length - 1][1]; };
  }
  const diziGLSL = a => { // Clenshaw: Σ a_k T_k(c)
    let s = 'float ro(float x){ float b1=0.,b2=0.,t;'; for (let k = a.length - 1; k > 0; k--) s += `t=2.*x*b1-b2+(${F(a[k])}); b2=b1; b1=t;`; return s + `return x*b1-b2+(${F(a[0])}); }\nfloat fF(vec3 p){ float l=length(p)+1e-5; return l/ro(p.y/l); }`;
  };
  /* dikişsiz kapalı küre ızgarası; R(φ, θ) uzaklık; egim(i,j) → çapraz yönü */
  function kure(R, seg = 48, hal = 26, capraz) {
    const P = [0, R(0, 0), 0], I = [], id = (j, i) => 1 + (j - 1) * seg + (i % seg);
    for (let j = 1; j < hal; j++) for (let i = 0; i < seg; i++) { const f = j / hal * PI, t = i / seg * 2 * PI, r = R(f, t); P.push(r * Math.sin(f) * Math.cos(t), r * Math.cos(f), r * Math.sin(f) * Math.sin(t)); }
    P.push(0, -R(PI, 0), 0); const son = P.length / 3 - 1;
    for (let i = 0; i < seg; i++) { I.push(0, id(1, i + 1), id(1, i)); I.push(son, id(hal - 1, i), id(hal - 1, i + 1)); }
    for (let j = 1; j < hal - 1; j++) for (let i = 0; i < seg; i++) { const a = id(j, i), b = id(j, i + 1), c = id(j + 1, i), d = id(j + 1, i + 1); if (capraz && capraz(i, j)) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
    return ag(P, I);
  }
  function ag(P, I, U) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return MV.yumusakN(g); }
  /* geometrileri tek ağda birleştir (çizim çağrısı azalsın) */
  function birlestir(L) {
    const P = [], N = [], D = [], U = [], I = []; let k = 0;
    for (const g of L) { if (!g.attributes.dn) MV.yumusakN(g); const p = g.attributes.position, n = p.count, u = g.attributes.uv; P.push(...p.array); N.push(...g.attributes.normal.array); D.push(...g.attributes.dn.array); if (u) U.push(...u.array); else for (let i = 0; i < n; i++) U.push(0, 0); const ix = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i); for (const i of ix) I.push(i + k); k += n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('dn', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  /* yaprak: kökten +y'ye uzanır, +z'ye kıvrılır; L boy, w yarı en, eg kıvrım (radyan), bic(t) en eğrisi; oluk: ortası çukur */
  function yaprak(L, w, eg, o = {}) {
    const n = o.n || 10, m = o.kes || 6, kal = o.kalin || .05, bic = o.bic || (t => Math.pow(Math.sin(PI * Math.pow(.10 + .90 * t, .62)), .85)), don = o.don || 0;
    const M = t => V(0, L * Math.sin(eg * t) / (eg || 1e-3), L * (1 - Math.cos(eg * t)) / (eg || 1e-3));
    const g = MV.supur(n, m, M, t => w * bic(t) + .004, t => kal * (1 - .8 * t) + .004, t => { const a = eg * t, d = don * t, x = V(-Math.cos(d), 0, 0), y = V(0, -Math.sin(a), Math.cos(a)); const c = Math.cos(d), s = Math.sin(d), z = V(0, Math.cos(a), Math.sin(a)); return { x: V(-1, 0, 0).multiplyScalar(c).addScaledVector(y, s), y: y.clone().multiplyScalar(c).addScaledVector(V(1, 0, 0), s), z }; });
    if (o.oluk) { const p = g.attributes.position; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, x = p.getX(k); p.setZ(k, p.getZ(k) + o.oluk * x * x / w); } g.computeVertexNormals(); }
    return g;
  }
  /* gövdeye sarılan çanak yaprağı: tepeden φ=f0'dan uz kadar iner; kal(t): kabuktan yükseklik */
  function sarma(RO, az, f0, uz, w, yuk, o = {}) {
    const n = o.n || 9, m = o.kes || 6, bic = o.bic || (t => Math.pow(Math.sin(PI * Math.pow(.12 + .88 * t, .72)), .8)), M = t => { const f = f0 + uz * t, r = RO(f) + yuk(t); return V(r * Math.sin(f) * Math.sin(az), r * Math.cos(f), r * Math.sin(f) * Math.cos(az)); };
    const yan = V(Math.cos(az), 0, -Math.sin(az));
    return MV.supur(n, m, M, t => w * bic(t) + .004, t => (o.kalin || .045) * (1 - .8 * t) + .004, t => { const d = M(Math.min(1, t + .02)).sub(M(Math.max(0, t - .02))).normalize(), y = V().crossVectors(d, yan).normalize(); if (V().crossVectors(yan, y).dot(d) < 0) y.negate(); return { x: yan, y }; });
  }
  const don = (g, rx, ry, rz, x = 0, y = 0, z = 0, sira = 'YXZ') => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, sira)), V(1, 1, 1)));
  const sapYap = (yol, kal, n = 8, kes = 8) => MV.supur(n, kes, yol, kal, kal, t => { const d = yol(Math.min(1, t + .02)).sub(yol(Math.max(0, t - .02))).normalize(), z = Math.abs(d.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), x = V().crossVectors(d, z).normalize(); return { x, y: V().crossVectors(d, x) }; });
  /* 2B biçimden küçük kalın dilim (dinozorun lokması) */
  function lokma(s, d, eg = .05, parca = 18) { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: eg, bevelThickness: eg, bevelSegments: 2, curveSegments: parca }); g.translate(0, 0, -d / 2); return MV.yumusakN(g); }

  const YAPRAK = boya({ isl: 0, desen: `c=mix(R(44.,164.,74.),R(150.,226.,76.),smoothstep(.0,.95,vU.y)); float od=abs(fract(vU.x*2.)-.5); c=mix(c,R(30.,126.,70.),(1.-ks(.05,od))*step(vU.y,.9)*.7);` });
  const SAP = boya({ isl: 0, desen: `c=mix(R(96.,168.,58.),R(150.,196.,84.),vU.y); c=mix(c,R(214.,206.,140.),step(.999,vU.y)*.0);` });

  /* ---------- ekleme ve üretme ---------- */
  function ekle(tur, t) {
    t.tur = tur; t.eksen = t.eksen || V(0, 1, 0); t.kalin = t.kalin ?? 7; t.ekler = t.ekler || []; for (const g of [t.govde, ...t.ekler.map(e => e.geo), t.dilim.geo]) { if (!g.attributes.dn) MV.yumusakN(g); g.computeBoundingSphere(); }
    for (const e of t.ekler) { e.kalin = e.kalin ?? 5; e.merkez = e.merkez || e.geo.boundingSphere.center.clone(); } t.dilim.kalin = t.dilim.kalin ?? 5; tanim[tur] = t; return t;
  }
  function uret(tur, olcek = 1) {
    let t = tanim[tur]; if (!t) { MV.hata && MV.hata('meyve yok: ' + tur); return null; } if (olcek > 1.7 && t.iri) t = t.iri;
    if (!t.cizgi) { const L = [{ geo: t.govde, kalin: t.kalin }, ...t.ekler.map(e => ({ geo: e.geo, kalin: e.kalin }))].filter(q => q.kalin); t.cizgi = L.length ? { geo: MV.konturBirles(L, L[0].kalin), kalin: L[0].kalin } : { geo: null }; } // gövde + ek çizgileri tek çağrıda
    const grup = new THREE.Group(); grup.add(new THREE.Mesh(t.govde, t.kabuk)); for (const e of t.ekler) grup.add(new THREE.Mesh(e.geo, e.mat)); if (t.cizgi.geo) grup.add(new THREE.Mesh(t.cizgi.geo, konturMat(t.cizgi.kalin)));
    grup.scale.setScalar(olcek); grup.userData.tur = tur; return { grup, tur, r: t.r * olcek, tanim: t, olcek };
  }
  function dilimUret(tur, olcek = 1) { const d = tanim[tur].dilim, g = new THREE.Group(); g.add(new THREE.Mesh(d.geo, d.mat)); g.add(new THREE.Mesh(MV.sadeGeo(d.geo), konturMat(d.kalin))); g.scale.setScalar(olcek); return g; }
  MV.meyve = { tanim, uret, dilimUret, ekle, konturMat, boya, dizi, diziDeger, diziGLSL, profil, kure, ag, birlestir, yaprak, sarma, don, sapYap, lokma, YAPRAK, SAP, GL: { KESIT, KABUK, PARILTI, EK } };

  /* ================= KARPUZ ================= */
  MV.kurBol(function* () {
    const R = 1.5, a = dizi(f => R * (1 - .035 * Math.pow(Math.cos(f), 2) - .05 * Math.exp(-f * f * 14)), 14), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    yield; const kabuk = boya({ isl: 1, on: gl, desen: `float px=length(fwidth(p))*.55; vec3 d=normalize(p); float an=atan(d.z,d.x), e=acos(clamp(d.y,-1.,1.)), rs=max(length(p.xz),.02);
      float N=9., z=an/6.28318*N, k=floor(z), u=fract(z)-.5;                                                      // dilim başına bir koyu şerit, şerit sınırı açık renkte: dikiş görünmez
      float tis=(abs(fract(e*3.1+hs(vec2(k,1.)))-.5)*2.-.5)*.13+(abs(fract(e*7.7+hs(vec2(k,2.)))-.5)*2.-.5)*.07+(gr(vec2(e*5.,k*3.))-.5)*.10;
      float au=abs(u+(gr(vec2(e*2.3,k*7.))-.5)*.10); float g=(.225+tis)*smoothstep(.0,.42,e)*smoothstep(3.14,2.70,e)+.02; float br=6.28318/N*rs, w=px/br;
      c=mix(R(126.,216.,66.),R(158.,232.,84.),smoothstep(.30,.5,abs(u)));
      c=mix(c,R(188.,242.,112.),(1.-kw(.018,.5-abs(u)+.02*sin(e*9.+k),w))*.75*smoothstep(.12,.4,e));
      c=mix(c,R(70.,182.,70.),1.-kw(g+.055,au,w)); c=mix(c,R(16.,128.,70.),1.-kw(g,au,w)); c=mix(c,R(8.,98.,62.),1.-kw(g*.45-.02,au,w));
      float ince=1.-smoothstep(.0055,.0085,px); float kum=gr(vec2(z*16.,e*30.)); c=mix(c,c*1.22+.012,smoothstep(.66,.78,kum)*ince*.55*smoothstep(.2,.5,e)); c=mix(c,c*.86,smoothstep(.30,.20,kum)*ince*.5*smoothstep(.2,.5,e));   // yakından ince benek
      c=mix(c,R(196.,232.,128.),(1.-smoothstep(.10,.26,e))*.8); c=mix(c,R(240.,226.,140.),(1.-kw(.13,3.14159-e,.03))*.9);` });
    yield; const ic = boya({ isl: 0, islak: .85, r: R, on: gl, desen: KESIT + KABUK + `float R0=${F(R)}; float s=r2+dk, s0=sqrt(max(R0*R0-h*h,.01)), ol=clamp(s0/(R0*.62),.35,1.); float k=dk/R0/ol, w=px/R0/ol, t=r2/s;
      c=mix(R(255.,58.,88.),R(255.,92.,108.),smoothstep(.15,.86,t)); c=mix(c,R(255.,126.,136.),(1.-smoothstep(.0,.55,t+.22*(gr(yon*2.6+3.)-.5)))*.55);
      float lif=gr(yon*15.+r2*1.3)*.6+gr(yon*31.-r2*2.)*.4; c=mix(c,R(255.,134.,142.),smoothstep(.56,.86,lif)*.34*smoothstep(.12,.4,t)); c=mix(c,R(238.,34.,74.),smoothstep(.50,.18,lif)*.22);
      float tan2=hs(floor(q*22./R0)); vec2 tq=fract(q*22./R0)-.5; c=mix(c,R(255.,176.,176.),step(.86,tan2)*(1.-smoothstep(.10,.22,length(tq)))*.35);   // şeker taneleri
      for(int i=0;i<2;i++){ float A=i==0?.40:.665; float M=floor((i==0?7.:12.)*clamp(s0/R0*1.05,.45,1.)+.5); float u=atan(q.y,q.x)/6.28318*M+(i==0?.2:.55), id=mod(floor(u),M), j=hs(vec2(id,float(i)*9.+2.)), j2=hs(vec2(id,float(i)+4.));
        float aci=(fract(u)-.5-(j-.5)*.26)*6.28318/M; vec2 z=vec2(sin(aci)*r2,cos(aci)*r2-s*(A+(j2-.5)*.06)); z=dn2(z,(j2-.5)*.5); z.y=-z.y; vec2 b=vec2(.050,.082)*R0*(.62+.38*ol); float ww=px/b.x;
        float d=dam(z,b); c=mix(c,R(214.,24.,66.),(1.-kw(1.42,d,ww+.06))*.75); c=mix(c,R(62.,24.,44.),1.-kw(1.,d,ww)); c=mix(c,R(112.,52.,66.),(1.-kw(.62,dam(z-b*vec2(.12,-.12),b),ww))*.8); c=mix(c,vec3(1.),1.-kw(.21,length((z-b*vec2(-.30,-.28))/b),ww)); }
      c=mix(c,R(255.,150.,150.),1.-kw(.195,k,.018)); c=mix(c,R(255.,206.,186.),1.-kw(.155,k,.010)); c=mix(c,R(252.,252.,218.),1.-kw(.138,k,w)); c=mix(c,R(214.,244.,150.),1.-kw(.088,k,.012)); c=mix(c,R(150.,222.,92.),1.-kw(.066,k,w)); c=mix(c,R(24.,138.,72.),1.-kw(.034,k,w));
      islak*=kw(.17,k,w);` });
    yield; const sapci = (n, k) => sapYap(t => V(.15 * R * t * t, R * (.89 + .26 * t - .07 * t * t), .05 * R * Math.sin(t * 3)), t => R * (.066 - .014 * t + .06 * Math.pow(1 - t, 5) + .012 * MV.yum(.75, .95, t)), n, k), sap = sapci(10, 8);
    const s = new THREE.Shape(), aa = .60, Rd = .92; s.moveTo(0, 0); for (let i = 0; i <= 16; i++) { const t = -aa + 2 * aa * i / 16; s.lineTo(Math.sin(t) * Rd, -Math.cos(t) * Rd); } s.lineTo(0, 0); yield; const dg = lokma(s, .20, .05); dg.translate(0, .52, 0);
    const dm = boya({ isl: 0, on: '', desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y-.52)/${F(Rd)}; float r=length(q), an=atan(q.x,-q.y), w=px/${F(Rd)}; c=mix(R(255.,60.,90.),R(255.,104.,118.),r); c=mix(c,R(255.,160.,156.),kw(.74,r,.02)); c=mix(c,R(252.,252.,218.),kw(.80,r,w)); c=mix(c,R(150.,222.,92.),kw(.885,r,w)); c=mix(c,R(24.,138.,72.),kw(.955,r,w));
      vec2 K[4]; K[0]=vec2(0.,.34); K[1]=vec2(-.21,.55); K[2]=vec2(.21,.55); K[3]=vec2(0.,.64); if(abs(vNo.z)>.7) for(int i=0;i<4;i++){ vec2 z=vec2(an*r,-(r-K[i].y)); z.x-=K[i].x; vec2 b=vec2(.052,.085); float d=dam(z,b), ww=w/b.x; c=mix(c,R(214.,24.,66.),(1.-kw(1.4,d,ww))*.7); c=mix(c,R(62.,24.,44.),1.-kw(1.,d,ww)); c=mix(c,vec3(1.),1.-kw(.22,length((z-b*vec2(-.3,-.25))/b),ww)); } duz=step(.7,abs(vNo.z));` });
    yield; const t = ekle('karpuz', { renk: '#ff5f86', renk2: '#ffa3b8', r: R, yuvarlak: true, govde: (yield, kure(RO, 48, 26)), kabuk, kalin: 8, ekler: [{ geo: sap, mat: SAP, kalin: 6 }], ic, dilim: { geo: dg, mat: dm } });
    yield; const iri = Object.assign({}, t, { cizgi: null, govde: (yield, kure(RO, 56, 27)), ekler: [{ geo: (yield, sapci(22, 16)), mat: SAP, kalin: 6 }] }); iri.govde.computeBoundingSphere(); { const g = iri.ekler[0].geo; MV.yumusakN(g); g.computeBoundingSphere(); iri.ekler[0].merkez = g.boundingSphere.center.clone(); } t.iri = iri; // dev meyve: daha sık ağ, aynı boya
  });

  /* ================= PORTAKAL ================= */
  MV.kurBol(function* () {
    const R = 1.18, a = dizi(f => R * (1 - .06 * Math.pow(Math.cos(f), 2) - .075 * Math.exp(-f * f * 14) - .05 * Math.exp(-(PI - f) * (PI - f) * 30)), 16), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    yield; const kabuk = boya({ isl: 1, desen: `float px=length(fwidth(p))*.55; vec3 q=normalize(p); float lt=asin(clamp(q.y,-1.,1.)); c=mix(R(255.,126.,16.),R(255.,168.,38.),smoothstep(-.8,.9,q.y));
      float N=15., sat=floor((lt/3.14159+.5)*N), la=((sat+.5)/N-.5)*3.14159, M=max(floor(cos(la)*N*2.),3.), u=atan(q.z,q.x)/6.28318*M+hs(vec2(sat,1.)); vec2 id=vec2(mod(floor(u),M),sat);
      vec2 f=vec2((fract(u)-.5)*6.28318/M*cos(la),lt-la); f+=(vec2(hs(id),hs(id+7.))-.5)*.08; float b=.017+.012*hs(id+5.), w=px/${F(R)}; float gz=step(.30,hs(id+3.)); c=mix(c,R(240.,98.,8.),(1.-kw(b,length(f),w))*gz*.85); c=mix(c,R(255.,206.,110.),(1.-kw(b*.55,length(f+vec2(-.3,.9)*b),w))*gz*.6);
      float g=acos(clamp(-q.y,-1.,1.)); c=mix(c,R(232.,92.,10.),(1.-kw(.085,g,.012))*.9); c=mix(c,R(255.,190.,80.),1.-kw(.05,g,.01));` });
    yield; const ic = boya({ isl: 0, islak: .85, r: R, on: gl, desen: KESIT + KABUK + `float R0=${F(R)}, k=dk/R0, w=px/R0; float rr=length(p.xz)/R0; 
      float faz=atan(N.z,N.x)+1.5708, u=(atan(p.z,p.x)-faz)/6.28318*10.+.5, id=mod(floor(u),10.); float ac=(fract(u)-.5)*.628318, yar=.314159-abs(ac);         // boyuna kesitte düzlem hep dilimin ortasından geçer
      float sinir=(id+(ac>0.?1.:0.))*.628318-.314159+faz; vec3 nb=vec3(-sin(sinir),0.,cos(sinir)); float zar=rr*sin(yar)/max(sqrt(1.-dot(N,nb)*dot(N,nb)),.35);
      float gob=mix(.05,.085,en)+.05*my*smoothstep(.55,.95,abs(p.y)/R0); float goz=rr-gob; float ici=min(min(zar-.020,k-.118),goz);                       // dilim etinin sınırına uzaklık
      ici=min(ici,(zar-.02+k-.118)*.7071-.022); ici=min(ici,(zar-.02+goz)*.7071-.012);                                                        // köşeleri yuvarla
      vec3 et=mix(R(255.,170.,34.),R(255.,138.,14.),smoothstep(.15,.85,r2/R0)); float tn=gr(yon*13.+vec2(id*3.,r2*2.2)), t2=gr(yon*21.+vec2(id*5.,-r2*4.)); et=mix(et,R(255.,206.,92.),smoothstep(.55,.85,tn)*.75); et=mix(et,R(250.,112.,6.),smoothstep(.46,.18,t2)*.45); et=mix(et,R(255.,236.,170.),smoothstep(.80,.95,t2)*.5);
      et=mix(et,R(255.,204.,96.),(1.-kw(.030,ici,.012))*.65);
      c=R(255.,244.,210.); c=mix(c,R(255.,226.,164.),1.-smoothstep(.0,.05,abs(k-.05))); c=mix(c,et,kw(0.,ici,w)); c=mix(c,R(255.,176.,52.),1.-kw(.052,k,w)); c=mix(c,R(255.,132.,16.),1.-kw(.034,k,w));
      islak*=kw(0.,ici,w)*1.5;` });
    const L = []; for (let i = 0; i < 5; i++) { yield; L.push(sarma(RO, i / 5 * 2 * PI, .02, .30, .115, t => .03 + .02 * t * t, { n: 5, kalin: .035 })); }
    L.push(sapYap(t => V(.05 * t * t, R * (.80 + .27 * t), 0), t => .085 * (1 + .30 * t * t), 4, 8), don(yaprak(1.15, .42, .95, { n: 14, kes: 8, kalin: .05, oluk: .35 }), .42, .75, -.25, .03, .87 * R, .02));
    const s = new THREE.Shape(); s.absarc(0, 0, .72, PI, 2 * PI, false); s.lineTo(-.72, 0); yield; const dg = lokma(s, .20, .05, 26); dg.translate(0, .32, 0);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y-.32)/.77; float r=length(q), an=atan(-q.y,q.x), w=px/.77; float u=fract(an/3.14159*5.), k=min(u,1.-u)*3.14159/5.*r; float ici=min(min(k-.022,.83-r),min(r-.10,-q.y-.03)); ici=min(ici,(k-.022+.83-r)*.7071-.02);
      vec3 et=mix(R(255.,178.,46.),R(255.,140.,16.),smoothstep(.2,.9,r)); et=mix(et,R(255.,212.,104.),smoothstep(.55,.85,gr(vec2(an*16.,r*5.)))*.7); et=mix(et,R(255.,204.,96.),(1.-kw(.03,ici,.012))*.6); c=mix(R(255.,244.,210.),et,kw(0.,ici,w)); c=mix(c,R(255.,132.,16.),kw(.94,r,w)); duz=step(.7,abs(vNo.z));` });
    yield; ekle('portakal', { renk: '#ff9d1f', renk2: '#ffd35c', r: R, yuvarlak: true, govde: (yield, kure(RO, 48, 26)), kabuk, kalin: 8, ekler: [{ geo: (yield, birlestir(L)), mat: YAPRAK, kalin: 5 }], ic, dilim: { geo: dg, mat: dm } });
  });

  /* ================= ÇİLEK ================= */
  MV.kurBol(function* () {
    const B = 1.22, a = dizi(profil([[0, .80], [.28, .86], [.62, .80], [.90, .52], [.96, .16], [.82, -.24], [.55, -.66], [.27, -.98], [.10, -1.10], [0, -1.12]].map(p => [p[0] * B * .98, p[1] * B])), 16), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    const CEK = `float N=13., v=fi*7.6/3.14159, st=floor(v), u=an/6.28318*N+mod(st,2.)*.5; vec2 z=vec2((fract(u)-.5)*6.28318/N*rs,-(fract(v)-.5)*3.14159/7.6*ln);`;
    yield; const kabuk = boya({ isl: 1, desen: `float px=length(fwidth(p))*.55; float ln=length(p), fi=acos(clamp(p.y/ln,-1.,1.)), an=atan(p.z,p.x), rs=length(p.xz), y=p.y/${F(B)}; c=mix(R(250.,28.,66.),R(255.,72.,84.),smoothstep(-.6,.6,y)); c=mix(c,R(255.,128.,112.),smoothstep(.62,.86,y)*.8);
      ` + CEK + ` z*=1.; float ol=smoothstep(.10,.55,rs)*.45+.55; vec2 b=vec2(.056,.090)*ol; float ww=px/b.x, go=step(.5,st)*step(st,6.5); c=mix(c,R(206.,10.,58.),(1.-kw(1.55,dam(z-vec2(0.,.018),b),ww))*go); c=mix(c,R(255.,216.,78.),(1.-kw(1.,dam(z,b),ww))*go); c=mix(c,R(255.,246.,176.),(1.-kw(.38,length((z-b*vec2(-.2,-.2))/b),ww))*go);` });
    yield; const ic = boya({ isl: 0, islak: .85, r: B, on: gl, desen: KESIT + KABUK + `float B=${F(B)}, k=dk/B, w=px/B; float yc=.02*B; vec3 pc=p-vec3(0.,yc,0.); vec2 qc=vec2(dot(pc,e2),dot(pc,e1)*mix(.62,1.,en)); float rc=length(qc)+1e-4; vec2 yn=qc/rc; float t=clamp(1.-dk/(rc+dk),0.,1.);
      c=mix(R(255.,150.,150.),R(255.,66.,88.),smoothstep(.25,.80,t)); c=mix(c,R(246.,28.,66.),smoothstep(.70,1.,t));
      float ay=atan(yn.y,yn.x)*18./6.28318, af=abs(fract(ay)-.5)*2., en2=.10+.10*hs(vec2(mod(floor(ay),18.),3.)); float lif=(1.-smoothstep(en2,en2+.14,af))*smoothstep(.22,.40,t)*(1.-smoothstep(.72,.90,t+.1*hs(vec2(mod(floor(ay),18.),8.)))); c=mix(c,R(255.,226.,214.),lif*.85);      // özden kabuğa beyaz damarlar
      vec3 g3=vec3(p.x,(p.y-.10*B)*.40,p.z)/B; float oz=length(g3)/.215; c=mix(c,R(255.,206.,198.),1.-smoothstep(1.,1.75,oz)); c=mix(c,R(255.,246.,232.),1.-kw(1.,oz,w/.2)); c=mix(c,R(255.,214.,204.),1.-kw(.50,oz,.12));
      c=mix(c,R(224.,14.,56.),1.-kw(.030,k,w));
      { float M=floor(20.*mix(1.25,1.,en)), uu=atan(yn.y,yn.x)/6.28318*M; float aci=(fract(uu)-.5)*6.28318/M*(rc); vec2 b=vec2(.030,.046)*B; float d=length(vec2(aci,k*B-.062*B)/b.yx*vec2(1.25,1.)); c=mix(c,R(255.,222.,110.),(1.-kw(1.,d,px/b.x))*step(p.y,.52*B)*.95); }
      islak*=kw(.05,k,w);` });
    const L = []; for (let i = 0; i < 7; i++) { const u = i % 2; yield; L.push(sarma(RO, i / 7 * 2 * PI + .14 * Math.sin(i * 5), .03, 1.0 + .14 * Math.sin(i * 3 + 1), .265, t => .05 + .05 * Math.sin(t * PI) + (.13 + .12 * u) * Math.pow(t, 4), { n: 10, kes: 6 })); }
    yield; const cal = birlestir([...L, sapYap(t => V(.20 * t * t, B * (.72 + .46 * t), .05 * t), t => .075 * (1 + .5 * t * t), 7, 8)]);
    const s = new THREE.Shape(), pr = []; for (let i = 0; i <= 26; i++) { const f = i / 26 * PI, r = RO(f) * .60; pr.push([r * Math.sin(f), r * Math.cos(f)]); } s.moveTo(pr[0][0], pr[0][1]); for (let i = 1; i <= 26; i++) s.lineTo(pr[i][0], pr[i][1]); for (let i = 25; i > 0; i--) s.lineTo(-pr[i][0], pr[i][1]);
    yield; const dg = lokma(s, .20, .05); const dm = boya({ isl: 0, on: gl, desen: `float px=length(fwidth(p))*.55; vec3 P=vec3(p.xy/.63,0.); float f=fF(P), w=px*1.4, an=atan(P.y*.7,P.x); c=mix(R(255.,150.,150.),R(255.,60.,84.),smoothstep(.25,.8,f)); float af=abs(fract(an*14./6.28318)-.5)*2.; c=mix(c,R(255.,226.,214.),(1.-smoothstep(.12,.28,af))*smoothstep(.25,.4,f)*(1.-smoothstep(.62,.76,f))*.85);
      float oz=length(vec2(P.x,(P.y-.1)*.42))/.24; c=mix(c,R(255.,246.,232.),1.-kw(1.,oz,w/.2)); c=mix(c,R(232.,18.,58.),kw(.90,f,w)); duz=step(.7,abs(vNo.z)); if(duz<.5){ vec2 z=vec2(p.z,(fract(p.y*4.)-.5)/4.); c=mix(c,R(255.,216.,78.),1.-kw(1.,dam(z,vec2(.04,.06)),px/.04)); }` });
    yield; ekle('cilek', { renk: '#ff4f74', renk2: '#ff9db0', r: 1.2, yuvarlak: false, eksen: V(0, 0, 1), govde: (yield, kure(RO, 48, 26)), kabuk, kalin: 8, ekler: [{ geo: cal, mat: YAPRAK, kalin: 5 }], ic, dilim: { geo: dg, mat: dm } });
  });

  /* ================= MUZ ================= */
  MV.kurBol(function* () {
    const R = 1.85, A = 1.82, CY = 1.80, us = (a, b, x) => { x = MV.kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, K0 = .56;
    const kal = t => { const e = MV.kis((t - .60) / .388, 0, 1); let k = MV.kar(.125 + .035 * (1 - us(0, .06, t)), K0, us(.05, .36, t)) * Math.sqrt(1 - .985 * e * e * e); return Math.max(k, .088 * us(.85, .95, t)); };
    const gl = `float kal(float t){ float e=clamp((t-.60)/.388,0.,1.); float k=mix(.125+.035*(1.-smoothstep(0.,.06,t)),${F(K0)},smoothstep(.05,.36,t))*sqrt(1.-.985*e*e*e); return max(k,.088*smoothstep(.85,.95,t)); }
      vec3 mz(vec3 p){ vec2 d=vec2(p.x,p.y-${F(CY)}); return vec3((atan(d.x,-d.y))/${F(A)}+.5,length(d)-${F(R)},p.z); }                 // t, dışa kayma, z
      float fF(vec3 p){ vec3 m=mz(p); float r=length(m.yz)+1e-5, b=atan(m.z,m.y); return r/(kal(clamp(m.x,0.,1.))*(1.+.040*cos(5.*b))); }`;
    const n = 40, kes = 30, P = [], I = [], yer = (t, x, z) => { const a = -PI / 2 + (t - .5) * A; P.push((R + x) * Math.cos(a), (R + x) * Math.sin(a) + CY, z); };
    yer(0, 0, 0); for (let i = 0; i <= n; i++) { const u = i / n, t = u - .04 * Math.sin(2 * PI * u) + .012 * Math.sin(PI * u); for (let j = 0; j < kes; j++) { const b = j / kes * 2 * PI, k = kal(t) * (1 + .040 * Math.cos(5 * b)) * (i === 0 ? .8 : 1); yer(t, Math.cos(b) * k, Math.sin(b) * k); } } yer(1.012, 0, 0); const son = P.length / 3 - 1, id = (i, j) => 1 + i * kes + j % kes;
    for (let j = 0; j < kes; j++) { I.push(0, id(0, j), id(0, j + 1)); I.push(son, id(n, j + 1), id(n, j)); for (let i = 0; i < n; i++) I.push(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)); }
    yield; const govde = ag(P, I);
    yield; const kabuk = boya({ isl: 1, on: gl, desen: `float px=length(fwidth(p))*.55; vec3 m=mz(p); float t=clamp(m.x,0.,1.), b=atan(m.z,m.y), K=max(length(m.yz),.03); c=mix(R(255.,206.,28.),R(255.,228.,66.),smoothstep(-.4,.9,cos(b)*-1.+.3)); c=mix(R(170.,208.,64.),c,smoothstep(.10,.34,t)); c=mix(c,R(214.,220.,70.),smoothstep(.86,.95,t)*.7);
      float s5=b/6.28318*5., kd=abs(fract(s5+.5)-.5)/5.*6.28318*K; float go=smoothstep(.14,.30,t)*smoothstep(.95,.84,t); c=mix(c,R(255.,240.,120.),(1.-kw(.030,abs(kd-.045),.012))*go*.65); c=mix(c,R(222.,150.,20.),(1.-kw(.006+.008*go,kd,px))*go);
      float l=0.; for(int i=0;i<8;i++){ float fi=float(i); float tt=.30+.56*hs(vec2(fi,2.)), bb=(hs(vec2(fi,1.))-.5)*6.28; vec2 z=vec2((t-tt)*3.0,(mod(b-bb+3.14159,6.28318)-3.14159)*K); float bo=.016+.026*hs(vec2(fi,3.)); l=max(l,1.-kw(1.,length(z/vec2(bo*2.,bo)),px/bo)); } c=mix(c,R(176.,112.,34.),l*.8);
      c=mix(c,R(112.,72.,40.),max(1.-kw(.030+.008*sin(b*3.),t,.006),kw(.972+.005*sin(b*4.),t,.004)));` });
    yield; const ic = boya({ isl: 0, islak: .85, r: .8, on: gl, desen: KESIT + KABUK + `vec3 m=mz(p); float t=clamp(m.x,0.,1.), K=kal(t), w=px; float kk=dk, rm=length(m.yz)/K, te=0., Kc=K; vec2 dz=vec2(0.); float nl=length(N.xy), vv=(h-N.y*${F(CY)})/(${F(R)}*max(nl,1e-4));
      if(nl>.05&&abs(vv)<1.){ float ps=atan(N.y,N.x), ac=acos(vv), yk=99.; for(int i=0;i<2;i++){ float g=ps+(i==0?ac:-ac), al=mod(g+1.570796+3.14159265,6.2831853)-3.14159265; if(abs(al)>${F(A * .33)}) continue; vec2 e=vec2(cos(g),sin(g)); vec3 T=vec3(-e.y,e.x,0.); if(abs(dot(N,T))<.42) continue; vec3 W=p-vec3(e*${F(R)}+vec2(0.,${F(CY)}),0.); float u=length(W); if(u<yk){ yk=u; te=abs(dot(N,T)); W-=T*dot(W,T); dz=vec2(dot(W.xy,e),W.z); Kc=kal(al/${F(A)}+.5); } } } // düzlem muzun ortasını nerede kesiyor: yıldız oraya
      float rd=length(dz)/Kc;
      float ol=clamp(K/.3,.4,1.); c=mix(R(255.,247.,200.),R(255.,230.,146.),smoothstep(.15,.85,rm)); c=mix(c,R(255.,252.,226.),(1.-smoothstep(.0,.05,abs(rm-.62)))*.5);
      if(te>.34){ float b=atan(dz.y,dz.x); float uc=abs(fract(b/6.28318*3.+.25)-.5)*2.; c=mix(c,R(240.,206.,122.),(1.-kw(.05/max(rd,.1),uc,.05))*smoothstep(.75,.3,rd)*.7); c=mix(c,R(248.,218.,136.),(1.-smoothstep(.22,.40,rd))*.8);
        float ub=b/6.28318*6.+.5; vec2 z=vec2((fract(ub)-.5)*6.28318/6.*rd,-(rd-.24-.05*mod(floor(ub),2.)))*Kc; vec2 bo=vec2(.027,.050)*ol; c=mix(c,R(112.,68.,34.),1.-kw(1.,dam(z,bo),.18)); }
      else { float y=length(m.yz)*sign(abs(N.z)>.5?m.y:m.z), kn=abs(y)/K; c=mix(c,R(248.,218.,136.),(1.-smoothstep(.16,.34,kn))*.85*smoothstep(.16,.3,t)*smoothstep(.94,.84,t)); float ub=t*14.; float yy=y-(mod(floor(ub),2.)-.5)*.10*K; vec2 z=vec2(yy,(fract(ub)-.5)/14.*${F(A * R)}); vec2 bo=vec2(.026,.046); c=mix(c,R(150.,100.,52.),(1.-kw(1.,dam(z,bo),w/bo.x))*step(.22,t)*step(t,.90)); }
      c=mix(c,R(255.,250.,226.),1.-kw(.082*ol,kk,w)); c=mix(c,R(255.,214.,44.),1.-kw(.056*ol,kk,w)); c=mix(c,R(150.,110.,50.),max(1.-kw(.03,t,.01),kw(.975,t,.008))*.9);
      islak*=kw(.07,kk,w);` });
    const s = new THREE.Shape(); s.absarc(0, 0, .50, 0, 2 * PI, false); yield; const dg = lokma(s, .22, .06, 26);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; float r=length(p.xy)/.56, b=atan(p.y,p.x), w=px/.56; c=mix(R(255.,240.,180.),R(255.,248.,214.),smoothstep(.2,.7,r)); c=mix(c,R(250.,216.,128.),(1.-smoothstep(.20,.42,r))*.9); float uc=abs(fract(b/6.28318*3.+.25)-.5)*2.; c=mix(c,R(240.,206.,122.),(1.-kw(.04/max(r,.1),uc,.04))*smoothstep(.75,.3,r)*.8);
      float ub=b/6.28318*6.+.5; vec2 z=vec2((fract(ub)-.5)*6.28318/6.*r,-(r-.25-.05*mod(floor(ub),2.))); vec2 bo=vec2(.036,.064); c=mix(c,R(122.,78.,40.),1.-kw(1.,dam(z,bo),w/bo.x)); c=mix(c,R(255.,252.,232.),kw(.80,r,w)); c=mix(c,R(255.,212.,40.),kw(.87,r,w)); duz=step(.7,abs(vNo.z));` });
    yield; ekle('muz', { renk: '#ffe05a', renk2: '#fff4b0', r: 1.45, yuvarlak: false, eksen: V(1, 0, 0), govde, kabuk, kalin: 8, ekler: [], ic, dilim: { geo: dg, mat: dm } });
  });

  /* ================= ANANAS ================= */
  MV.kurBol(function* () {
    const B = 1.15, a = dizi(profil([[0, .98], [.42, .97], [.72, .80], [.90, .38], [.93, -.10], [.86, -.55], [.66, -.90], [.34, -1.03], [0, -1.05]].map(p => [p[0] * B * .94, p[1] * B])), 14), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    const goz = (f, t) => { const u = t / (2 * PI) * 8, s = f / PI * 4, x = u + s, y = u - s, fa = Math.abs(x - Math.round(x)) * 2, fb = Math.abs(y - Math.round(y)) * 2, k = Math.min(fa, fb); return Math.sqrt(Math.max(k * (2 - k), 0)); }; // kenarda 0, ortada 1
    yield; const cap = (i, j) => ((i - j) % 6 + 6) % 6 === 0, govde = kure((f, t) => RO(f) + (.058 * goz(f, t) - .030) * Math.pow(Math.sin(f), 1.6), 48, 24, cap), duzg = (yield, kure(RO, 48, 24, cap));
    yield; { const a = govde.attributes.normal, b = duzg.attributes.normal; for (let i = 0; i < a.count; i++) { const v = V().fromBufferAttribute(a, i).lerp(V().fromBufferAttribute(b, i), .5).normalize(); a.setXYZ(i, v.x, v.y, v.z); } govde.setAttribute('dn', duzg.attributes.dn); } // sakin gölge, çizgi oluklardan sızmaz
    yield; const kabuk = boya({ isl: .42, desen: `float px=length(fwidth(p))*.55; float ln=length(p), fi=acos(clamp(p.y/ln,-1.,1.)), rs=max(length(p.xz),.03); float u=atan(p.z,p.x)/6.28318*8., s=fi/3.14159*4.; vec2 ab=vec2(u+s,u-s); vec2 fa=fract(ab)-.5; vec2 z=vec2((fa.x+fa.y)*.5*6.28318/8.*rs,-(fa.x-fa.y)*.5*3.14159/4.*ln);
      float kn=(.5-max(abs(fa.x),abs(fa.y))); float bo=min(6.28318/8.*rs,3.14159/4.*ln)*.8, w=px/bo; float y=p.y/${F(B)};
      c=mix(R(255.,176.,30.),R(255.,208.,54.),smoothstep(.0,.34,kn)); c=mix(c,R(206.,204.,58.),smoothstep(.50,1.,y)*.6); c=mix(c,R(255.,152.,30.),smoothstep(-.4,-1.,y)*.5); float kut=smoothstep(.10,.34,rs); c=mix(c,R(196.,112.,22.),(1.-kw(.040,kn,w))*kut); c=mix(c,R(255.,232.,120.),kw(.075,kn,w)*(1.-kw(.115,kn,w))*step(fa.x-fa.y,0.)*.8*kut); c=mix(c,R(214.,140.,40.),(1.-kw(.24+.02*sin(u*6.28318),rs,.014))*step(y,0.)); c=mix(c,R(176.,104.,30.),(1.-kw(.13,rs,.012))*step(y,0.));
      vec2 b=vec2(.070,.105)*smoothstep(.0,.6,rs); float ww=px/max(b.x,.01); float d=dam(z,b+1e-4); c=mix(c,R(204.,112.,20.),1.-kw(1.,d,ww)); c=mix(c,R(255.,240.,160.),1.-kw(.60,dam(z-b*vec2(0.,.10),b+1e-4),ww));` });
    yield; const ic = boya({ isl: 0, islak: .85, r: B, on: gl, desen: KESIT + KABUK + `float B=${F(B)}, k=dk/B, w=px/B; float rr=length(p.xz)/B; vec2 qf=vec2(q.x,(q.y-(p.y-p.y))*mix(.55,1.,en)); vec2 yn=normalize(qf+1e-5); float t=r2/(r2+dk);
      c=mix(R(255.,226.,84.),R(255.,206.,46.),smoothstep(.2,.9,t)); vec2 ld=mix(vec2(yn*17.),vec2(yn*13.),my); float l1=gr(ld+vec2(r2*1.6,0.)), l2=gr(yn*34.-vec2(0.,r2*2.)); c=mix(c,R(255.,246.,164.),smoothstep(.54,.84,l1)*.75*smoothstep(.04,.24,r2)); c=mix(c,R(246.,172.,22.),smoothstep(.40,.14,l2)*.5*smoothstep(.10,.30,r2)); c=mix(c,R(255.,226.,96.),1.-smoothstep(.0,.26,r2));
      float cg=.185*smoothstep(1.02,.55,abs(p.y)/B); float oz=rr-cg; c=mix(c,R(240.,180.,40.),(1.-kw(.018,abs(oz-.012),.010))*step(.02,cg)*.6); c=mix(c,mix(R(255.,244.,176.),R(255.,234.,136.),gr(q*9.)),1.-kw(0.,oz,w)); 
      float sN=floor(mix(15.,12.,en)); float uu=atan(yn.y,yn.x)/6.28318*sN, aci=(fract(uu)-.5)*6.28318/sN*(r2+dk); vec2 b=vec2(.052,.085)*B; vec2 z=vec2(aci,-(k*B-.150*B)); float dc=dam(z,b); c=mix(c,R(238.,158.,24.),(1.-kw(1.5,dc,px/b.x+.05))*.6); c=mix(c,R(176.,98.,26.),1.-kw(1.,dc,px/b.x)); c=mix(c,R(226.,150.,50.),1.-kw(.45,length((z-b*vec2(-.2,-.2))/b),px/b.x));
      float tir=.018*sin(uu*6.28318); c=mix(c,R(255.,240.,170.),1.-kw(.082+tir,k,w)); c=mix(c,R(222.,150.,36.),1.-kw(.056+tir,k,w)); c=mix(c,R(168.,96.,28.),1.-kw(.026,k,w));
      islak*=kw(.09,k,w);` });
    const TAC = boya({ isl: 0, desen: `c=mix(R(28.,150.,88.),R(142.,226.,86.),smoothstep(.05,1.,vU.y)); float od=abs(fract(vU.x*2.)-.5); c=mix(c,R(20.,118.,80.),(1.-ks(.05,od))*step(vU.y,.86)*.6);` });
    const L = [], bic = t => (.72 + .5 * t) * Math.pow(1 - Math.pow(t, 2.2), .9); // geniş dip, sivri uç
    let k = -1; for (const [m, eg, boy, kv, kay] of [[6, 1.02, .86, .95, 0], [5, .62, 1.10, .70, .5], [4, .26, 1.28, .45, .2], [1, .0, 1.30, .1, 0]]) { k++; for (let i = 0; i < m; i++) { yield; const y = (i + kay) / m * 2 * PI; L.push(don(yaprak(boy * B * (i % 2 ? .93 : 1), .215 * B, kv, { n: 9, kes: 6, kalin: .045, oluk: .30, bic }), eg, y, 0, Math.sin(y) * .10 * (1 - k / 3), (.90 + .04 * k) * B, Math.cos(y) * .10 * (1 - k / 3))); } }
    const s = new THREE.Shape(); s.absarc(0, 0, .56, 0, 2 * PI, false); const de = new THREE.Path(); de.absarc(0, 0, .19, 0, 2 * PI, true); s.holes.push(de); yield; const dg = lokma(s, .18, .05, 24);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; float r=length(p.xy)/.61, b=atan(p.y,p.x), w=px/.61; vec2 yn=normalize(p.xy+1e-5); c=mix(R(255.,234.,110.),R(255.,206.,46.),smoothstep(.25,.95,r)); c=mix(c,R(255.,248.,176.),smoothstep(.54,.8,gr(yn*11.+r))*.8); c=mix(c,R(246.,172.,22.),smoothstep(.4,.14,gr(yn*23.-r))*.5);
      float u=b/6.28318*10.; vec2 z=vec2((fract(u)-.5)*6.28318/10.*r,r-.80), bo=vec2(.05,.085); c=mix(c,R(196.,116.,26.),1.-kw(1.,dam(z,bo),w/bo.x)); c=mix(c,R(226.,152.,36.),kw(.93,r,w)); c=mix(c,R(255.,246.,180.),1.-kw(.39,r,w)); duz=step(.7,abs(vNo.z));` });
    yield; ekle('ananas', { renk: '#ffc928', renk2: '#fff08a', r: 1.3, yuvarlak: false, govde, kabuk, kalin: 7, ekler: [{ geo: (yield, birlestir(L)), mat: TAC, kalin: 5 }], ic, dilim: { geo: dg, mat: dm } });
  });
})();
