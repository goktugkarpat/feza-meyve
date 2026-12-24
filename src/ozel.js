/* Sürprizli meyveler: buz küpü, balon, mıknatıs. Normal bir meyvenin üstüne giydirilir: MV.ozel.giydir(meyve, 'buz'|'balon'|'miknatis'). Sahibi: ozel ajanı.
   Her güçten sahnede tek takım vardır (havuz = 1): aynı anda en çok bir güçlü meyve gelir (MV.ozel.mesgul()). Hareketlerin çoğu gölgelendiricide; oyun sırasında nesne kurulmaz.
   Akış: giydir → (kesilir: 'kes') → 'guc' olayı + etki → 'gucBitti'. Kesilmezse: buz ve mıknatıs meyveyle düşer; balon ~5 sn sonra ipini bırakıp gider, meyve düşer. */
(function () {
  'use strict';
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, { sin, cos, min, max, abs, hypot, exp, sqrt } = Math;
  const kis = MV.kis, yum = MV.yum, kar = MV.kar, yak = MV.yak;
  const TUR = { // hangi meyveye hangi giysi yakışır (muz ve ananas buz küpüne sığmaz)
    buz: ['portakal', 'cilek', 'elma', 'seftali', 'kivi', 'karpuz', 'armut', 'mango', 'nar', 'incir'],
    balon: ['karpuz', 'portakal', 'cilek', 'muz', 'elma', 'ananas', 'kivi', 'seftali', 'armut', 'mango', 'nar', 'hindistan', 'ejder', 'incir'],
    miknatis: ['karpuz', 'portakal', 'cilek', 'elma', 'kivi', 'seftali', 'armut', 'mango', 'nar', 'hindistan', 'incir']
  };
  const BUZ_SN = 4, BUZ_ORAN = .45, BALON_SN = 5, TOPLA_SN = 5.5;
  let ctx, G = null;                                                  // G: giyili meyve {m, guc, t, ...}
  const bz = { t: -1, kar: 0, hedef: 0, kalan: 0, saat: 0 }, bl = { hal: 0 }, mk = { hal: 0, uye: [] };
  const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler(), Z1 = V(0, 0, 1), KP = { x: 0, y: 0, z: 0 }, M3 = new THREE.Matrix4();
  const SON = '\n#include <colorspace_fragment>\n';
  const say = (g, ad, d, n) => g.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(d), n));
  const bolge = () => MV.oyun && MV.oyun.bolge ? MV.oyun.bolge() : (KB.alt = MV.alan.y0 + .9 + 3.4 * min(1, MV.alan.w / 13.2) * MV.BOY.dino, KB.ust = MV.guvenli.ust, KB), KB = { alt: 0, ust: 0 };

  /* ================= 1) BUZ ================= */
  let kup, kupOn, parcaG, buzU, karAg, karU, kirag;
  function yuvarKutu(rad) { // kenarları yuvarlak küp, yarı boyu 1; uv = yüzdeki yer (-1..1)
    const A = [-1, -(1 - rad * .3), -(1 - rad * .62), -(1 - rad), 0, 1 - rad, 1 - rad * .62, 1 - rad * .3, 1], n = A.length, P = [], N = [], U = [], I = [], EK = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [a, b, c] of EK) for (const s of [1, -1]) { const t = P.length / 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [0, 0, 0]; p[a] = s; p[b] = A[j]; p[c] = A[i]; const q = p.map(x => kis(x, rad - 1, 1 - rad)), d = V(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize(), y = 1 + .022 * sin(p[0] * 5 + p[1] * 3.1) * cos(p[2] * 4.3 + p[1] * 2); P.push((q[0] + d.x * rad) * y, (q[1] + d.y * rad) * y, (q[2] + d.z * rad) * y); N.push(d.x, d.y, d.z); U.push(A[j] * s, A[i]); }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const k = t + i * n + j; s > 0 ? I.push(k, k + 1, k + n, k + 1, k + n + 1, k + n) : I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } }
    const g = new THREE.BufferGeometry(); say(g, 'position', P, 3); say(g, 'normal', N, 3); say(g, 'uv', U, 2); g.setIndex(I); return g;
  }
  const BUZ_V = 'varying vec2 vU; varying vec3 vN,vP; void main(){ vU=uv; vP=position; vN=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  function buzMal(arka) {
    return new THREE.ShaderMaterial({ side: arka ? THREE.BackSide : THREE.FrontSide, transparent: !arka, depthWrite: arka, vertexShader: BUZ_V, fragmentShader: 'varying vec2 vU; varying vec3 vN,vP;' + MV.GLSL + `
      void main(){ vec3 n=normalize(vN); vec2 q=abs(vU); float e=max(q.x,q.y), ko=length(max(q-.55,0.));
      ${arka ? `n=-n; float d=dot(n,vec3(-.4834,.6961,.5317)); vec3 c=mix(R(104.,186.,240.),R(142.,212.,250.),ks(-.05,d)); c=mix(c,R(182.,232.,255.),ks(.42,d));
        c=mix(c,R(222.,246.,255.),smoothstep(.70,.90,e)*.8); gl_FragColor=vec4(c,1.);` : `
        float d=dot(n,vec3(-.4834,.6961,.5317)), w=gr(vU*4.2+vP.zx*3.), w2=gr(vU*11.+vP.xy*7.);
        vec3 c=mix(R(70.,150.,226.),R(150.,214.,252.),ks(-.10,d)); c=mix(c,R(226.,247.,255.),ks(.44,d)); float a=mix(.36,.20,ks(-.10,d)); a=mix(a,.30,ks(.44,d));
        float k=smoothstep(.70,.84,e+(w-.5)*.10); c=mix(c,vec3(1.),k*(.45+.45*ks(-.1,d))); a=mix(a,.80,k);                       // kırağılı kenar
        float f=ks(.50,ko+(w-.5)*.34+(w2-.5)*.12); c=mix(c,vec3(1.),f*.8); a=mix(a,.86,f);                                       // köşede kar
        float s=(vU.x+vU.y)*.7071, t=(vU.x-vU.y)*.7071, b=max((ks(.10,s)-ks(.30,s))*(1.-ks(.62-abs(s-.2)*.5,abs(t))),(ks(.40,s)-ks(.47,s))*(1.-ks(.46,abs(t))));
        c=mix(c,vec3(1.),b); a=mix(a,.62,b*(1.-k));                                                                              // cam gibi iki parlak şerit
        vec2 h=vU-vec2(-.42,-.36); float r=length(h), r2=length(vU-vec2(-.24,-.56)); b=max((1.-ks(.10,r))*ks(.066,r),(1.-ks(.058,r2))*ks(.03,r2)); c=mix(c,vec3(1.),b); a=mix(a,.8,b); // kabarcık
        float sp=ks(.955,dot(n,normalize(vec3(-.4834,.6961,.5317)+vec3(0.,0.,1.)))); c=mix(c,vec3(1.),sp); a=max(a,sp);
        gl_FragColor=vec4(c,a);`}${SON}}` });
  }
  /* küpün gerçek parçaları: kutu birkaç düzlemle bölünür, her parça gölgelendiricide kendi yolunda uçar (tek çağrı + çizgisi) */
  function kirikGeo() {
    const K = [-1, 1], kose = [], yuz = []; for (const x of K) for (const y of K) for (const z of K) kose.push(V(x, y, z));
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) yuz.push([kose[a], kose[b], kose[c], kose[d]]);
    const bol = (P, n, d) => { const y = [[], []]; const U = []; for (const f of P) { const A = [[], []]; for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length], dp = p.dot(n) - d, dq = q.dot(n) - d; A[dp > 0 ? 0 : 1].push(p); if (dp > 0 !== dq > 0) { const x = p.clone().lerp(q, dp / (dp - dq)); A[0].push(x); A[1].push(x); U.push(x); } } A.forEach((a, i) => { if (a.length > 2) y[i].push(a); }); }
      if (U.length > 2) { const o = U.reduce((s, u) => s.add(u), V(0, 0, 0)).divideScalar(U.length), a = U[0].clone().sub(o).normalize(), b = V(0, 0, 0).crossVectors(n, a); const S = U.map(u => { const w = u.clone().sub(o); return { u, a: Math.atan2(w.dot(b), w.dot(a)) }; }).sort((p, q) => p.a - q.a).map(o => o.u).filter((u, i, L) => u.distanceTo(L[(i + 1) % L.length]) > 1e-4); /* her nokta iki yüzden gelir */ y[1].push(S); y[0].push(S.slice().reverse()); } return y.filter(k => k.length > 3); };
    const rn = MV.rasgele(41); let L = [yuz]; for (const [n, d] of [[V(1, .35, .2), .05], [V(-.3, 1, .25), -.08], [V(.25, -.3, 1), .06], [V(.8, .7, -.5), .62], [V(-.7, .6, .6), .55]]) { n.normalize(); L = L.flatMap(p => bol(p, n, d)); }
    const P = [], N = [], C = [], T = [], I = []; const ekle = (yuzler, o, olc, tip) => { const rs = [rn(), rn(), rn(), tip]; for (const f of yuzler) { const n = V(0, 0, 0); for (let i = 0; i < f.length; i++) n.add(V(0, 0, 0).crossVectors(f[i], f[(i + 1) % f.length])); if (n.lengthSq() < 1e-7) continue; const n0 = n.clone(); n.normalize(); if (n.dot(f[0]) < n.dot(o)) n.negate(); const b = P.length / 3; f.forEach(p => { P.push((p.x - o.x) * olc, (p.y - o.y) * olc, (p.z - o.z) * olc); N.push(n.x, n.y, n.z); C.push(o.x, o.y, o.z); T.push(...rs); }); const t = n0.dot(n) > 0; for (let i = 1; i < f.length - 1; i++) t ? I.push(b, b + i, b + i + 1) : I.push(b, b + i + 1, b + i); } };
    const orta = p => { const s = new Set(); p.forEach(f => f.forEach(v => s.add(v))); const o = V(0, 0, 0); s.forEach(v => o.add(v)); return o.divideScalar(s.size); };
    L.forEach(p => { const o = orta(p); ekle(p, o, .94, 0); });
    for (let i = 0; i < 22; i++) { const o = V(rn() * 2 - 1, rn() * 2 - 1, rn() * 2 - 1).multiplyScalar(.95), s = .07 + .11 * rn(), t = [V(0, 1.5, 0), V(1, -.5, .4), V(-.9, -.4, .6), V(0, -.6, -1)].map(v => v.multiplyScalar(s).add(o)); ekle([[t[0], t[2], t[1]], [t[0], t[1], t[3]], [t[0], t[3], t[2]], [t[1], t[2], t[3]]], o, 1, 1); } // kırıntılar
    const g = new THREE.BufferGeometry(); say(g, 'position', P, 3); say(g, 'normal', N, 3); say(g, 'merkez', C, 3); say(g, 'tohum', T, 4); g.setIndex(I); return g;
  }
  const PARCA_V = cizgi => `attribute vec3 merkez; attribute vec4 tohum; uniform float uT,uB; uniform vec3 uP,uV; uniform vec2 uN,uYz; uniform mat4 uD; varying vec3 vN,vP; varying float vR;
    mat3 don(vec3 a,float w){ float s=sin(w),c=cos(w),t=1.-c; return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c); }
    void main(){ mat3 D=mat3(uD); vec3 m=D*merkez, y=normalize(m+vec3(0.,.12,.10)); float k=tohum.w, yan=dot(m.xy,uN)>0.?1.:-1.;
      vec3 h=y*(6.2+3.6*tohum.x+k*4.)+vec3(uN*yan*(1.8+1.6*tohum.y),0.)+uV*.35+vec3(0.,1.6+1.5*tohum.z,0.); h.z*=.25; float ya=(1.-exp(-3.2*uT))/3.2;
      vec3 yer=uP+m*uB+h*ya*(.55+.45*uB)*1.25; yer.y-=4.6*uT*uT; float ol=uB*mix(1.,.74+.12*tohum.z,smoothstep(0.,.22,uT))*(1.-smoothstep(.62+.35*tohum.y,1.05+.45*tohum.y,uT))*smoothstep(uYz.x,uYz.y,yer.y); // yavruların başına yaklaşan parça erir gibi küçülür: yüzler hiç kapanmaz
      mat3 S=don(normalize(tohum.xyz-.5+vec3(.01)),uT*(3.+5.*tohum.x)*(tohum.z>.5?1.:-1.)); vec3 p=S*(D*position); vN=S*(D*normal); vP=position; vR=tohum.x; vec4 g=viewMatrix*vec4(yer+p*ol,1.); gl_Position=projectionMatrix*g;
      ${cizgi ? 'vec2 d=p.xy/max(length(p.xy),1e-4); float r=length(p)*ol; gl_Position.xy+=d*min(mix(.052,.026,k),r*.34)*vec2(projectionMatrix[0][0],projectionMatrix[1][1]); vec4 q=projectionMatrix*vec4(g.xy,g.z-.10*r-.02,1.); gl_Position.z=q.z/q.w*gl_Position.w;' : ''} }`;
  /* kar pırıltısı (meyvelerin arkasında) ve ekran köşelerinde kırağı */
  function karKur() {
    const n = 54, P = [], U = [], T = [], I = [], rn = MV.rasgele(9); for (let i = 0; i < n; i++) { const t = [rn(), (i + rn()) / n, rn(), rn()]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(0, 0, 0); U.push(x, y); T.push(...t); } const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); say(g, 'position', P, 3); say(g, 'uv', U, 2); say(g, 'tohum', T, 4); g.setIndex(I); karU = { uA: { value: 0 }, uT: { value: 0 }, uAl: { value: new THREE.Vector2(16, 12) } };
    karAg = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: karU, vertexShader: `attribute vec4 tohum; uniform float uA,uT; uniform vec2 uAl; varying vec2 vU; varying vec2 vS; void main(){ vU=uv; float b=step(.62,tohum.z), s=mix(.055+.07*tohum.w,.17+.13*tohum.w,b), w=uT*(.5+tohum.w)*(tohum.x>.5?1.:-1.); vec2 y=vec2(fract(tohum.x*7.13+sin(uT*.35+tohum.w*6.28)*.03)-.5,.5-fract(tohum.y+uT*(.035+.05*tohum.z)));
        vS=vec2(b,smoothstep(0.,1.,clamp(uA*1.6-tohum.w*.6,0.,1.))*(.62+.38*sin(uT*1.7+tohum.x*40.))*smoothstep(.5,.40,abs(y.y))); vec3 p=vec3(y*uAl*1.18,-2.6)+vec3(mat2(cos(w),sin(w),-sin(w),cos(w))*uv*s,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'varying vec2 vU; varying vec2 vS;' + MV.GLSL + `void main(){ float r=length(vU), a; vec3 c=vec3(1.); if(vS.x<.5){ a=smoothstep(1.,.1,r)*.95; } else { float g=atan(vU.y,vU.x), k=1.0471976; g=abs(mod(g+k*.5,k)-k*.5); vec2 q=r*vec2(cos(g),sin(g)); // altı kollu kar tanesi
          float d=max(q.y-.055,q.x-.92); vec2 u=q-vec2(.52,0.); d=min(d,max(abs(u.y*.5-u.x*.866)-.05,length(u)-.32)); d=min(d,r-.17); a=1.-smoothstep(.0,.05,d); float a2=1.-smoothstep(.02,.16,d); c=mix(R(120.,190.,244.),vec3(1.),a); a=max(a,a2*.55); } gl_FragColor=vec4(c,a*vS.y);${SON}}` }));
    const kg = new THREE.BufferGeometry(), kp = [], ku = [], ki = []; for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const b = kp.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { kp.push(x, y, 0); ku.push(u, v); } ki.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    say(kg, 'position', kp, 3); say(kg, 'uv', ku, 2); kg.setIndex(ki); kirag = new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: karU, vertexShader: 'uniform vec2 uAl; varying vec2 vU,vK; void main(){ vU=uv; vK=position.xy; vec2 b=vec2(.36*uAl.y/uAl.x,.36)*2.; gl_Position=vec4(position.xy*(1.-uv*b*.5),0.,1.); }',
      fragmentShader: 'varying vec2 vU,vK; uniform float uA;' + MV.GLSL + `void main(){ vec2 q=vU+vK*3.; float d=length(vU*vec2(1.,1.12)), g=atan(vU.y,vU.x); float w=gr(q*vec2(7.))*.5+gr(q*17.)*.3+gr(vec2(g*9.,d*3.)+vK*5.)*.5; float e=uA*.80+(w-.65)*.42-d; float a=smoothstep(0.,.42,e)*.62+ks(.02,e)*.16*smoothstep(0.,.1,e); a*=smoothstep(0.,.25,uA); gl_FragColor=vec4(mix(R(196.,234.,255.),vec3(1.),smoothstep(.05,.4,e)),a);${SON}}` }));
    karAg.frustumCulled = kirag.frustumCulled = false; karAg.renderOrder = -5; kirag.renderOrder = 58; karAg.visible = kirag.visible = false;
  }
  function buzKur() {
    const g = yuvarKutu(.24); kup = new THREE.Group(); MV.yumusakN(g); kup.add(new THREE.Mesh(g, MV.konturP(8)), new THREE.Mesh(g, buzMal(true))); kupOn = new THREE.Mesh(g, buzMal(false)); kupOn.renderOrder = 1; kup.add(kupOn);
    buzU = { uT: { value: 0 }, uB: { value: 1 }, uP: { value: V(0, 0, 0) }, uV: { value: V(0, 0, 0) }, uN: { value: new THREE.Vector2(0, 1) }, uD: { value: new THREE.Matrix4() }, uYz: { value: new THREE.Vector2(-9, -8) }, uM: { value: MV.MUREKKEP } }; const k = kirikGeo(); parcaG = new THREE.Group();
    parcaG.add(new THREE.Mesh(k, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: buzU, vertexShader: PARCA_V(true), fragmentShader: `uniform vec3 uM; void main(){ gl_FragColor=vec4(uM,1.);${SON}}` })),
      new THREE.Mesh(k, new THREE.ShaderMaterial({ uniforms: buzU, vertexShader: PARCA_V(false), fragmentShader: 'varying vec3 vN,vP; varying float vR;' + MV.GLSL + `void main(){ float d=dot(normalize(vN),vec3(-.4834,.6961,.5317)); vec3 c=mix(R(112.,188.,242.),R(172.,226.,253.),ks(-.10,d)); c=mix(c,R(232.,249.,255.),ks(.40,d)); float s=vP.x*.8+vP.y+vP.z*.3+vR; s=fract(s*1.1); c=mix(c,vec3(1.),(ks(.30,s)-ks(.44,s))*.75); gl_FragColor=vec4(c,1.);${SON}}` })));
    parcaG.children.forEach(o => { o.frustumCulled = false; }); karKur(); kup.visible = parcaG.visible = false; ctx.sahne.add(kup, parcaG, karAg, kirag);
  }
  function buzKir(e, m) {
    { const b = bolge(), ust = min(b.alt + 1.15, m.y - .35), D = ctx.kamera.position.z, k = (D + 1.5) / D; buzU.uYz.value.set(min(b.alt + .1, ust - .7) * k, ust * k); } // z=-1.5 düzleminde
    buzU.uT.value = 0; buzU.uB.value = G.boy; buzU.uP.value.copy(kup.position); buzU.uP.value.z -= 1.5; buzU.uV.value.set(m.vx || 0, m.vy || 0, 0); buzU.uN.value.set(-e.yy, e.yx); buzU.uD.value.makeRotationFromQuaternion(kup.quaternion); bz.t = 0; parcaG.visible = true;
    bz.hedef = 1; bz.kalan = BUZ_SN; if (MV.kesme.yavas) MV.kesme.yavas(BUZ_ORAN, BUZ_SN);
  }
  function buzYuru(dt, rdt) {
    if (bz.t >= 0) { bz.t += rdt * kar(1, max(.58, MV.zaman.olcek), yum(.10, .30, bz.t)); buzU.uT.value = bz.t; if (bz.t > 1.5) { bz.t = -1; parcaG.visible = false; } }
    if (bz.hedef) { bz.kalan -= rdt; if (bz.kalan <= 0) { bz.hedef = 0; MV.olay('gucBitti', { guc: 'buz' }); } }
    if (bz.hedef || bz.kar > 0) { bz.kar = kis(bz.kar + (bz.hedef ? rdt / .55 : -rdt / .9), 0, 1); bz.saat += rdt; karU.uA.value = bz.kar * bz.kar * (3 - 2 * bz.kar); karU.uT.value = bz.saat; karU.uAl.value.set(MV.alan.w, MV.alan.h); karAg.visible = kirag.visible = bz.kar > 0; }
  }

  /* ================= 2) BALON ================= */
  let balon, balU, fiyU, ip, ipU, fiyonk;
  const BRENK = ['#ff5f9e', '#a566ff', '#ffc62e', '#ff6a4d', '#3fd18b'], _c = new THREE.Color(), _d = new THREE.Color();
  function balonKur() {
    const P = [], n = 26; for (let i = 0; i <= n; i++) { const a = i / n * PI, s = sin(a), y = -cos(a); P.push(new THREE.Vector2(max(.0001, s * (1 - .10 * max(0, -y)) * .98), y < 0 ? y * 1.20 : y * 1.04)); } // alta doğru damla gibi
    const g = new THREE.LatheGeometry(P, 30), ucP = [[.0001, -1.40], [.13, -1.42], [.17, -1.38], [.10, -1.29], [.06, -1.22], [.10, -1.14]].map(q => new THREE.Vector2(q[0], q[1])), u = new THREE.LatheGeometry(ucP, 14);
    const b = birles([g, u]); balU = { uRenk: { value: new THREE.Color('#ff5f9e') }, uMutlu: { value: 0 }, uKirp: { value: 0 } }; fiyU = { uRenk: { value: new THREE.Color('#ffd23e') } };
    const mal = MV.boya({ isl: 0, yum: .03, u: balU, desen: `c=uRenk; c=mix(c,min(c*1.25+.10,1.),smoothstep(-.6,1.,p.y)*.5); float on=step(0.,p.z); vec2 q=p.xy;
      float al=smoothstep(-.35,-1.1,p.y)*smoothstep(-.2,.8,p.x+.6); c=mix(c,min(c*1.3+.16,1.),al*.45);                                         // içinden süzülen ışık
      { vec2 e=vec2(abs(q.x)-.27,q.y-.02); float ac=ks(1.,length(e/vec2(.088,.135*(1.-uKirp*.9)))); float mu=1.-ks(.026,abs(length(e+vec2(0.,.05))-.115)); mu*=ks(-.035,e.y); float g=mix(1.-ac,mu,step(.5,uMutlu)); c=mix(c,R(43.,21.,64.),g*on);
        float pi=(1.-ks(.036,length(e-vec2(-.02*sign(q.x)-.012,.05))))*(1.-step(.5,uMutlu))*(1.-uKirp); c=mix(c,vec3(1.),pi*on);
        vec2 a=q-vec2(0.,-.13); float ag=(1.-ks(.024,abs(length(a)-.125)))*ks(.055,-a.y); float ab=(1.-ks(.135,length(a+vec2(0.,.02))))*ks(.02,-a.y)*step(.5,uMutlu); c=mix(c,R(43.,21.,64.),ag*on); c=mix(c,R(150.,30.,70.),ab*on);
        float ya=1.-ks(1.,length(vec2(abs(q.x)-.46,q.y+.14)/vec2(.10,.065))); c=mix(c,mix(c,R(255.,120.,140.),.55),ya*on); }
      { vec2 a=q-vec2(-.42,.52); a=mat2(.72,.69,-.69,.72)*a; float w=1.-ks(1.,length(a/vec2(.27,.115))); vec2 b=q-vec2(-.70,.17); w=max(w,1.-ks(1.,length(b/vec2(.055,.085)))); c=mix(c,vec3(1.),w*on*.95); }` });
    MV.yumusakN(b); balon = new THREE.Group(); balon.add(new THREE.Mesh(b, mal), new THREE.Mesh(b, MV.konturP(8)));
    /* ip: ekrana dönük şerit, eğrisi gölgelendiricide */
    const S = 26, X = [], U = [], I = []; for (let i = 0; i <= S; i++) for (const y of [-1, 1]) { X.push(0, 0, 0); U.push(i / S, y); } for (let i = 0; i < S; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const ig = new THREE.BufferGeometry(); say(ig, 'position', X, 3); say(ig, 'uv', U, 2); ig.setIndex(I); ipU = { uA: { value: V(0, 0, 0) }, uB: { value: V(0, 0, 0) }, uC: { value: V(0, 0, 0) }, uK: { value: 1 }, uM: { value: MV.MUREKKEP } };
    ip = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: ipU, vertexShader: 'uniform vec3 uA,uB,uC; uniform float uK; varying float vY; void main(){ float t=uv.x,v=1.-t; vec3 p=v*v*uA+2.*v*t*uC+t*t*uB, d=normalize(2.*v*(uC-uA)+2.*t*(uB-uC)+vec3(0.,1e-4,0.)); vY=uv.y; p+=vec3(-d.y,d.x,0.)*uv.y*.055*uK; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `varying float vY; uniform vec3 uM; void main(){ float w=fwidth(vY); gl_FragColor=vec4(mix(vec3(1.,.97,.90),uM,smoothstep(.40-w,.40+w,abs(vY))),1.);${SON}}` })); ip.frustumCulled = false;
    /* fiyonk */
    const lob = s => { const k = new THREE.SphereGeometry(1, 16, 10); const p = k.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, h = .28 + .72 * sin(PI * min(1, .12 + u * .62)); p.setXYZ(i, s * (u * .44), y * .235 * h + u * .07, z * .10 * h); } if (s < 0) { const d = k.index.array; for (let i = 0; i < d.length; i += 3) { const t = d[i]; d[i] = d[i + 1]; d[i + 1] = t; } } k.computeVertexNormals(); return k; };
    const kuy = s => { const k = new THREE.BoxGeometry(.11, .34, .05, 1, 3, 1), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) + s * (.10 - y * .42), y - .17, p.getZ(i)); } k.computeVertexNormals(); return k; };
    const dg = new THREE.SphereGeometry(.105, 12, 8), fg = birles([lob(1), lob(-1), kuy(1), kuy(-1), dg]); MV.yumusakN(fg); fiyonk = new THREE.Group(); const fm = MV.boya({ isl: .3, u: fiyU, desen: 'c=min(uRenk*1.15+.05,1.); c=mix(c,c*.72,1.-ks(.10,abs(length(p.xy)-.16)*1.6));' }); fiyonk.add(new THREE.Mesh(fg, fm), new THREE.Mesh(fg, MV.konturP(5)));
    balon.visible = ip.visible = fiyonk.visible = false; ctx.sahne.add(balon, ip, fiyonk);
  }
  function birles(L) { const P = [], N = [], U = [], I = []; for (const g of L) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)); } const x = g.index; for (let i = 0; i < x.count; i++) I.push(b + x.getX(i)); } const g = new THREE.BufferGeometry(); say(g, 'position', P, 3); say(g, 'normal', N, 3); say(g, 'uv', U, 2); g.setIndex(I); return g; }
  function balonGiy(m) {
    const t = MV.meyve.tanim[m.tur] || {}; _c.set(t.renk || '#ffffff'); let en = -1, sec = 0; const kb = {}; _c.getHSL(kb); for (let i = 0; i < BRENK.length; i++) { const h = {}; _d.set(BRENK[i]).getHSL(h); let f = abs(h.h - kb.h); f = min(f, 1 - f); if (i === bl.sonRenk) f -= .2; if (f > en) { en = f; sec = i; } } bl.sonRenk = sec; balU.uRenk.value.set(BRENK[sec]); fiyU.uRenk.value.set(sec === 2 ? '#ff5f9e' : '#ffd23e'); // meyveden en ayrı renk
    const b = bolge(), R = bl.R = 1.18 * MV.BOY.meyve * (MV.alan.w < 13 ? .84 : 1), y = m.yol || m, ust = m.r * (t.boyUst || (m.tur === 'ananas' ? 1.78 : m.tur === 'muz' ? .75 : 1.02)); bl.ust = ust; bl.ip = .85; bl.L = ust + bl.ip + R * 1.36; // balon ortasından meyve ortasına
    bl.hal = 1; bl.t = 0; bl.th = 0; bl.thv = 0; bl.x0 = kis(y.xt !== undefined ? y.xt : m.x, MV.alan.x0 + 1.7, MV.alan.x1 - 1.7); bl.yH = min(b.ust - .8 - R * 1.08, (b.alt + b.ust) / 2 + bl.L - .2); bl.y0 = MV.alan.y0 - R * 1.3; bl.x = bl.x0; bl.y = bl.y0; bl.vx = bl.vy = 0; bl.es = 0; bl.esv = 0; bl.kir = 2; bl.faz = MV.rnd() * 6; bl.sus = 0; balU.uMutlu.value = balU.uKirp.value = 0;
    E1.set(0, 0, 0); if (t.durus) E1.copy(t.durus); else E1.set(.14, 0, 0); G.q0.setFromEuler(E1); m.grup.quaternion.copy(G.q0); m.donme.set(0, 0, 0); m.surucu = balonSur; m.vx = m.vy = 0; m.y = bl.y - bl.L; m.x = bl.x;
  }
  function balonSur(m, dt) { // balonu yürüt, meyveyi altında sarkaç gibi sallandır
    if (dt <= 0) return; bl.t += dt; const u = kis(bl.t / 2.5, 0, 1), e = 1 - Math.pow(1 - u, 2.6), ey = bl.y, ex = bl.x, s = bl.t * 1.05 + bl.faz * 0;
    bl.y = kar(bl.y0, bl.yH, e) + sin(bl.t * 1.7) * .13 * e; bl.x = bl.x0 + sin(s) * .85 * e * min(1, max(.35, (MV.alan.w / 2 - 1.6 - abs(bl.x0)) / .85)); const vx = (bl.x - ex) / dt, vy = (bl.y - ey) / dt, ax = kis((vx - bl.vx) / dt, -20, 20); bl.vx = vx; bl.vy = vy;
    bl.thv += (-9 * bl.th - 1.5 * bl.thv + ax * .55) * dt; bl.th += bl.thv * dt; const x = bl.x + sin(-bl.th) * -bl.L, y = bl.y - cos(bl.th) * bl.L; m.vx = (x - m.x) / dt; m.vy = (y - m.y) / dt; m.x = x; m.y = y; Q1.setFromAxisAngle(Z1, bl.th); m.grup.quaternion.copy(G.q0).premultiply(Q1); m.grup.position.set(x, y, m.z);
    if (bl.t > 2.5 + BALON_SN) { m.surucu = null; m.serbest = true; m.g = 7.5; m.guc = null; m.vx = bl.vx * .3; m.vy = 0; m.donme.set(0, .2, .5); balonBirak(false); G = null; } // kesilmedi: fiyonk çözülür
  }
  function balonBirak(neseli) { bl.hal = 2; bl.t = 0; { const k = ctx.kamera.position.z / (ctx.kamera.position.z - fiyonk.position.z); fiyonk.position.x *= k; fiyonk.position.y *= k; } // z=0 düzlemine çevir
     bl.neseli = neseli; bl.th0 = bl.th; bl.hiz = neseli ? 1.5 : .6; bl.yon = PI / 2 - bl.th; bl.esv = neseli ? 6 : 3; bl.ux = fiyonk.position.x; bl.uy = fiyonk.position.y; bl.uvx = 0; bl.uvy = neseli ? 3 : 0; bl.dy = bl.x > 0 ? 1 : -1; balU.uMutlu.value = neseli ? 1 : 0; }
  function balonYuru(dt, rdt) {
    if (!bl.hal) return; const R = bl.R; bl.es += bl.esv * rdt; bl.esv += (-160 * bl.es - 9 * bl.esv) * rdt; let k = 1, z = 0;
    if (bl.hal === 1) {
      const m = G && G.m; if (!m || m.bitti) return balonGizle(); z = m.grup.position.z; const D = ctx.kamera.position.z; k = (D - z) / D; bl.kir -= rdt; if (bl.kir < 0) bl.kir = 2.4 + MV.rnd() * 2; balU.uKirp.value = bl.kir < .16 ? sin(bl.kir / .16 * PI) : 0;
      const th = bl.th * .55; balon.position.set(bl.x * k, bl.y * k, z); balon.rotation.set(0, sin(bl.t * .7) * .16, th); const kx = bl.x + sin(th) * R * 1.36, ky = bl.y - cos(th) * R * 1.36, fx = m.x - sin(bl.th) * bl.ust, fy = m.y + cos(bl.th) * bl.ust; fiyonk.position.set(fx * k, fy * k, z + .35); fiyonk.rotation.set(0, 0, bl.th + sin(bl.t * 2.1) * .05);
      ipU.uA.value.set(kx * k, ky * k, z - .02); ipU.uB.value.set(fx * k, fy * k, z + .05); ipU.uC.value.set(((kx + fx) / 2 + sin(bl.t * 1.9) * .07) * k, (ky + fy) / 2 * k, z);
    } else { const DK = ctx.kamera.position.z; z = -2.8; k = (DK - z) / DK; // meyve yarımlarının arkasından geçer, içine girmez (ekrandaki yeri aynı)
      // neşeyle uçup gidiyor: zıplar, bir takla atar, yükselir
      bl.t += rdt; const t = bl.t; bl.hiz = yak(bl.hiz, bl.neseli ? 5.2 + 2.6 * yum(1.2, 2.2, t) : 4.2, 4.5, rdt); let h = PI / 2 + sin(t * 3.2) * .22 * bl.dy; if (bl.neseli) h += 2 * PI * (yum(-.3, 1.15, t) - TAK0) / (1 - TAK0) * bl.dy; bl.yon = h; bl.x += cos(h) * bl.hiz * rdt; bl.y += sin(h) * bl.hiz * rdt; const eg = h - PI / 2; balon.position.set(bl.x * k, bl.y * k, z); balon.rotation.set(0, 0, eg);
      const kx = bl.x + sin(eg) * R * 1.36, ky = bl.y - cos(eg) * R * 1.36; bl.uvy -= 9 * rdt; bl.uvx *= exp(-2.5 * rdt); bl.uvy *= exp(-2.5 * rdt); bl.ux += bl.uvx * rdt; bl.uy += bl.uvy * rdt; const dx = bl.ux - kx, dy = bl.uy - ky, l = hypot(dx, dy) || 1, lm = bl.ip; if (l > lm) { const nx = kx + dx / l * lm, ny = ky + dy / l * lm; if (rdt > 0) { bl.uvx += (nx - bl.ux) / rdt * .25; bl.uvy += (ny - bl.uy) / rdt * .25; const v = hypot(bl.uvx, bl.uvy); if (v > 14) { bl.uvx *= 14 / v; bl.uvy *= 14 / v; } } bl.ux = nx; bl.uy = ny; } // ipin ucu peşinden savrulur
      fiyonk.position.set(bl.ux * k, bl.uy * k, z + .35); fiyonk.rotation.set(0, 0, Math.atan2(ky - bl.uy, kx - bl.ux) - PI / 2); ipU.uA.value.set(kx * k, ky * k, z - .02); ipU.uB.value.set(bl.ux * k, bl.uy * k, z + .05); ipU.uC.value.set(((kx + bl.ux) / 2 + sin(eg) * .25) * k, ((ky + bl.uy) / 2 - cos(eg) * .25) * k, z);
      if (bl.y > MV.alan.y1 + R * 3.2) { balonGizle(); MV.olay('gucBitti', { guc: 'balon' }); return; }
    }
    balon.scale.set(R * k * (1 - bl.es * .5), R * k * (1 + bl.es * .6), R * k * (1 - bl.es * .5)); fiyonk.scale.setScalar(k * R * .95); ipU.uK.value = k; balon.visible = ip.visible = fiyonk.visible = true;
  }
  const TAK0 = yum(-.3, 1.15, 0);
  function balonGizle() { bl.hal = 0; balon.visible = ip.visible = fiyonk.visible = false; }

  /* ================= 3) MIKNATIS ================= */
  let mik, govU, gozU, dalga, dalU;
  function mikKur() {
    const r = .5, ay = .72, L = 2 * ay + PI * r, M = t => { let s = t * L; if (s < ay) return V(-r, s - ay, 0); s -= ay; if (s < PI * r) { const a = PI - s / r; return V(cos(a) * r, sin(a) * r, 0); } return V(r, -(s - PI * r), 0); };
    const C = t => { let s = t * L, a = PI; if (s > ay) a = s < ay + PI * r ? PI - (s - ay) / r : 0; return { x: V(cos(a), sin(a), 0), y: V(0, 0, 1) }; }, uc = t => { const u = min(t, 1 - t) * L; return u < .07 ? sqrt(max(.0, 1 - Math.pow(1 - u / .07, 2))) * .3 + .7 : 1; };
    const g = MV.supur(46, 18, M, t => .245 * uc(t), t => .235 * uc(t), C); govU = { uMutlu: { value: 0 } };
    const gm = MV.boya({ isl: .85, u: govU, desen: `float k=min(vU.y,1.-vU.y)*${L.toFixed(4)}; c=mix(R(255.,64.,84.),R(236.,34.,72.),smoothstep(.3,-.6,p.y)); float b=ks(.36,k); c=mix(R(246.,250.,255.),c,b); c=mix(c,R(43.,21.,64.),(1.-ks(.026,abs(k-.36)))); if(k<.36) c=mix(c,R(206.,216.,236.),ks(.05,k)*(1.-ks(.10,k))*.9);
      { vec2 a=p.xy-vec2(0.,.455); float w=mix(.10,.12,uMutlu), m=(1.-ks(.020,abs(length(a)-w)))*ks(.035,-a.y), d=(1.-ks(w+.012,length(a+vec2(0.,.015))))*ks(.012,-a.y)*uMutlu; float on=step(0.,p.z); c=mix(c,R(43.,21.,64.),m*on); c=mix(c,R(120.,14.,60.),d*on); if(m*on>.3||d*on>.3) isl=0.; }` });
    MV.yumusakN(g); mik = new THREE.Group(); mik.add(new THREE.Mesh(g, gm), new THREE.Mesh(g, MV.konturP(8)));
    const goz = x => { const s = new THREE.SphereGeometry(.205, 20, 14); s.translate(x, .60, .20); return s; }, eg = birles([goz(-.215), goz(.215)]); gozU = { uBak: { value: V(0, 0, 1) }, uKirp: { value: 0 }, uMutlu: { value: 0 } };
    const em = MV.boya({ isl: 0, yum: .05, u: gozU, desen: `vec3 v=normalize(vNo); float a=acos(clamp(dot(v,uBak),-1.,1.)); c=mix(R(43.,21.,64.),vec3(1.),ks(.62,a)); vec3 pa=normalize(uBak+vec3(-.26,.30,.10)); c=mix(c,vec3(1.),1.-ks(.21,acos(clamp(dot(v,pa),-1.,1.)))); c=mix(c,vec3(1.),(1.-ks(.10,acos(clamp(dot(v,normalize(uBak+vec3(.22,-.24,.1))),-1.,1.))))*.85);
      float kp=max(uKirp,uMutlu), y=v.y-.10*v.x*v.x, e=mix(1.1,-.30,kp); c=mix(c,R(255.,92.,108.),max(ks(e,y),step(.80,kp))); c=mix(c,R(43.,21.,64.),(1.-ks(.10,abs(y-e)))*step(.05,kp)*(1.-uMutlu)); float ar=1.-ks(.085,abs(length(vec2(v.x,v.y+.22))-.52)); c=mix(c,R(43.,21.,64.),ar*ks(-.12,y)*step(0.,v.z)*uMutlu);` });
    MV.yumusakN(eg); const eo = new THREE.Mesh(eg, em), ek = new THREE.Mesh(eg, MV.konturP(5)); mik.add(eo, ek);
    /* çekim dalgaları: uçlara doğru akan yumuşak yaylar */
    const dg = new THREE.PlaneGeometry(2, 1); dg.translate(0, -.5, 0); dalU = { uT: { value: 0 }, uA: { value: 0 }, uB: { value: new THREE.Vector2(1, 1) } };
    dalga = new THREE.Mesh(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: dalU, vertexShader: 'uniform vec2 uB; varying vec2 vP; void main(){ vP=position.xy*uB; gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.); }', fragmentShader: 'varying vec2 vP; uniform float uT,uA; uniform vec2 uB;' + MV.GLSL + `void main(){ vec2 q=vP+vec2(0.,-.55); float r=length(q)-.55, g=abs(atan(q.x,-q.y)), k=r*1.9+uT, f=fract(k), id=mod(floor(k),2.); float w=.17, d=abs(f-.5), in_=1.-ks(w,d), ck=1.-ks(w+.13,d); float ac=min(.62,atan(uB.x*.8,uB.y)); float m=(1.-smoothstep(ac-.10,ac,g+d*.25))*smoothstep(.02,.35,r)*(1.-smoothstep(uB.y*.62,uB.y*.94,r)); vec3 c=mix(R(255.,150.,190.),mix(vec3(1.),R(255.,236.,130.),id),in_); gl_FragColor=vec4(c,max(in_*.92,ck*.5)*m*uA);${SON}}` })); dalga.renderOrder = -4; dalga.frustumCulled = false; mik.add(dalga); dalga.position.set(0, -.72, -.5);
    mik.visible = false; ctx.sahne.add(mik);
  }
  function mikGiy(m) { mk.hal = 1; mk.t = 0; mk.yan = (m.yol ? m.yol.xt : m.x) > 0 ? -1 : 1; mk.boy = m.r * .98; mk.x = m.x + mk.yan * m.r; mk.y = m.y + m.r; mk.vx = mk.vy = 0; mk.a = 0; mk.va = 0; mk.es = mk.esv = 0; mk.kir = 1.5; mk.dal = 0; mk.hx = m.x; mk.hy = m.y; govU.uMutlu.value = gozU.uMutlu.value = gozU.uKirp.value = 0; mk.uye.length = 0; mk.bak = mk.bak || V(0, 0, 1); }
  function mikCek(e) { // çekim başlıyor
    const b = bolge(); mk.hal = 2; mk.t = 0; mk.tam = 0; mk.uye.length = 0; mk.cx = kis(e.x * .35, -1.2, 1.2); mk.cy = kar(b.alt, b.ust, .42); mk.esv = 10; mk.va += 6 * mk.yan; let n = 0; for (const q of MV.kesme.canli) if (alinir(q)) { uyeYap(q); n++; } mk.eksik = max(0, 3 - n); mk.bekle = mk.uye.length + mk.eksik; return mk.eksik;
  }
  const alinir = q => q && !q.dev && !q.sus && !q.bitti && !q.guc && !q.surucu && !q.serbest && q.y > bolge().alt - .3 && mk.uye.length < 5;
  function uyeYap(q) { q.surucu = uyeSur; q._mt = 0; q._mx = q.x; q._my = q.y; mk.uye.push(q); let i = mk.uye.length - 1; while (i > 0 && mk.uye[i - 1].x > q.x) { mk.uye[i] = mk.uye[i - 1]; i--; } mk.uye[i] = q; } // soldan sağa sıralı
  function uyeSur(m, dt) { // yumuşak yay: yerine süzülür
    if (dt <= 0) return; m._mt += dt; const k = 15 * yum(0, .45, m._mt), c = 6.4, n = max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { m.vx += ((m._mx - m.x) * k - m.vx * c) * h; m.vy += ((m._my - m.y) * k - m.vy * c) * h; m.x += m.vx * h; m.y += m.vy * h; } m.donme.multiplyScalar(exp(-1.2 * dt));
  }
  function sirala() { // yan yana, hafif gülümseyen bir yay; tek çizgi hepsinden geçer
    const U = mk.uye, n = U.length; let w = 0, i; for (i = 0; i < n; i++) w += U[i].r * 2 * (U[i].tur === 'muz' || U[i].tur === 'ananas' ? 1.04 : 1) + .13; let x = -w / 2; const s = min(1, (MV.alan.w - .8) / w);
    for (i = 0; i < n; i++) { const g = U[i].r * 2 * (U[i].tur === 'muz' || U[i].tur === 'ananas' ? 1.04 : 1) + .13; x += g / 2; U[i]._mx = mk.cx * (1 - yum(8, 13, w)) + x * s; U[i]._my = mk.cy + .30 * Math.pow(x / max(w / 2, 1), 2) + sin(MV.zaman.t * 1.9 + i * .8) * .07; x += g / 2; }
    for (i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = U[i], b = U[j], dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy) || 1e-3, e = a.r + b.r + .06 - l; if (e > 0) { const p = e * .32 / l; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } } // yolda birbirinin içinden geçmesin
  }
  function havadaVar() { for (const q of MV.kesme.canli) if (!q.dev && !q.bitti) return true; return !!(MV.oyun && MV.oyun.S && MV.oyun.S.kuyruk.length); }
  function birak() { for (const q of mk.uye) if (!q.bitti && q.surucu === uyeSur) { q.surucu = null; q.serbest = true; q.g = 7; q.vy = 1.6; q.vx *= .5; } mk.uye.length = 0; }
  function mikYuru(dt, rdt) {
    if (!mk.hal) return; mk.t += rdt; mk.es += mk.esv * rdt; mk.esv += (-190 * mk.es - 10 * mk.esv) * rdt; let k = 1, z = .35, tx, ty, ta, bx, by, uz, dal = 0, S = 40, C = 8.5; const saat = MV.zaman.gercek;
    if (mk.hal === 1) {
      const m = G && G.m; if (!m || m.bitti) return mikGizle(); const zz = m.grup.position.z, D = ctx.kamera.position.z; k = (D - zz) / D; z = zz + .35; const pay = yum(.2, 1.4, MV.guvenli.ust - m.y - m.r * 1.35), f = kar(-.15, .80, pay), u = m.r + mk.boy * 1.22; tx = m.x + mk.yan * cos(f) * u; ty = m.y + sin(f) * u + sin(saat * 2.4) * .05; ta = Math.atan2(m.x - tx, ty - m.y) * .85; bx = m.x; by = m.y; S = 220; C = 24; dal = .85; uz = m.r * 1.0;
      mk.x += m.vx * dt; mk.y += m.vy * dt; // meyveyle birlikte uçar, yayı yalnız gecikmesi için
    } else if (mk.hal === 2) {
      for (let i = mk.uye.length - 1; i >= 0; i--) if (mk.uye[i].bitti) mk.uye.splice(i, 1); for (const q of MV.kesme.canli) if (mk.tam < .5 && alinir(q)) { uyeYap(q); mk.esv += 3; }
      sirala(); let otur = mk.uye.length > 0; for (const q of mk.uye) if (hypot(q.x - q._mx, q.y - q._my) > .5) otur = false; if (otur && mk.uye.length >= min(3, mk.bekle)) mk.tam += rdt; const w = mk.uye.length; tx = w ? (mk.uye[0].x + mk.uye[w - 1].x) / 2 : mk.cx; tx = kar(tx, mk.cx, .5); ty = min(mk.cy + 2.05, MV.guvenli.ust - mk.boy * 1.15) + sin(saat * 2.2) * .07; ta = sin(saat * 1.7) * .10; bx = tx; by = mk.cy; dal = w || mk.t < 2.5 ? 1 : 0; uz = max(.6, ty - mk.cy);
      if ((!mk.uye.length && mk.t > .9 && !havadaVar()) || mk.tam > TOPLA_SN || mk.t > 9) { birak(); mk.hal = 3; mk.t = 0; mk.esv = 9; govU.uMutlu.value = gozU.uMutlu.value = 1; mk.vy = 1; mk.vx = 0; }
    } else { const t = mk.t; tx = mk.x; ty = mk.y; mk.vy += (t < .45 ? 0 : 16) * rdt; mk.x += sin(t * 5) * .6 * rdt; mk.y += mk.vy * rdt; mk.a = mk.a0 + 2 * PI * yum(.05, .75, t) * -mk.yan; bx = mk.x; by = mk.y + 2; if (mk.y > MV.alan.y1 + 1.6) { mikGizle(); MV.olay('gucBitti', { guc: 'miknatis' }); return; } }
    if (mk.hal < 3) { const n = max(1, Math.ceil(rdt / .01)), h = rdt / n; for (let i = 0; i < n; i++) { mk.vx += ((tx - mk.x) * S - mk.vx * C) * h; mk.vy += ((ty - mk.y) * S - mk.vy * C) * h; mk.x += mk.vx * h; mk.y += mk.vy * h; mk.va += ((ta - mk.a) * 90 - mk.va * 11) * h; mk.a += mk.va * h; } mk.a0 = mk.a; }
    /* gözler neye bakıyorsa oraya; arada kırpar */
    const dx = bx - mk.x, dy = by - mk.y, l = hypot(dx, dy) || 1, ca = cos(-mk.a), sa = sin(-mk.a), px = (dx * ca - dy * sa) / l, py = (dx * sa + dy * ca) / l; _b.set(px * .62, py * .62, .8).normalize(); mk.bak.lerp(_b, 1 - exp(-9 * rdt)); gozU.uBak.value.copy(mk.bak).normalize(); mk.kir -= rdt; if (mk.kir < 0) mk.kir = 2 + MV.rnd() * 2; gozU.uKirp.value = mk.hal < 3 && mk.kir < .15 ? sin(mk.kir / .15 * PI) : 0;
    mk.dal = yak(mk.dal, dal, 5, rdt); dalU.uA.value = mk.dal; dalU.uT.value += rdt * (mk.hal === 2 ? 1.5 : .9); dalga.visible = mk.dal > .02; const b = mk.boy; if (mk.hal === 1) dalU.uB.value.set(1.0, max(.5, uz / b * .95)); else dalU.uB.value.set(yak(dalU.uB.value.x, 2.6, 4, rdt), yak(dalU.uB.value.y, max(.7, uz / b - .55), 4, rdt));
    mik.position.set(mk.x * k, mk.y * k, z); mik.rotation.set(0, sin(saat * 1.3) * .12, mk.a); mik.scale.set(b * k * (1 - mk.es * .5), b * k * (1 + mk.es * .6), b * k); mik.visible = true;
  }
  const _b = V(0, 0, 1);
  function mikGizle() { mk.hal = 0; mk.uye.length = 0; mik.visible = false; }

  /* ================= ORTAK ================= */
  function giydir(m, guc) {
    if (!m || !TUR[guc] || !kup) return m; if (G) { const e = G.m; soy(); if (e) e.guc = null; } if (guc === 'balon' && bl.hal) balonGizle(); if (guc === 'miknatis' && mk.hal) { birak(); mikGizle(); }
    m.guc = guc; m.donme = m.donme || V(0, 0, 0); if (m.olc === undefined) m.olc = m.grup.scale.x; G = GG; G.m = m; G.guc = guc; G.t = 0;
    if (guc === 'buz') { const t = MV.meyve.tanim[m.tur] || {}, k = .84; m.olc *= k; m.grup.scale.multiplyScalar(k); G.boy = m.r * k * 1.03; if (t.durus) E1.copy(t.durus); else E1.set(.2, 0, 0); Q1.setFromEuler(E1); const w = (m.vx || 1) > 0 ? -.34 : .34, T = m.yol ? m.yol.T : 3.4; E1.set(.50, .62, 0); G.off.copy(Q1).invert().multiply(Q2.setFromEuler(E1)); Q2.setFromAxisAngle(Z1, -w * T * .5); m.grup.quaternion.copy(Q1).premultiply(Q2); m.donme.set(0, 0, w); } // küp tepe noktasında üç yüzünü gösterir
    else if (guc === 'balon') balonGiy(m); else mikGiy(m);
    return m;
  }
  const GG = { m: null, guc: '', t: 0, boy: 1, off: new THREE.Quaternion(), q0: new THREE.Quaternion() };
  function soy() { if (!G) return; if (G.guc === 'buz') kup.visible = false; else if (G.guc === 'balon' && bl.hal === 1) balonGizle(); else if (G.guc === 'miknatis' && mk.hal === 1) mikGizle(); G = null; }
  function sifirla() { soy(); if (!kup) return; balonGizle(); birak(); mikGizle(); bz.t = -1; bz.hedef = 0; bz.kar = 0; karU.uA.value = 0; parcaG.visible = karAg.visible = kirag.visible = kup.visible = false; }
  MV.on('kes', e => {
    const m = e.meyve; if (!G || G.m !== m) return; const v = { guc: G.guc, x: m.x, y: m.y, sn: 0, eksik: 0 };
    if (G.guc === 'buz') { buzKir(e, m); kup.visible = false; v.sn = BUZ_SN; } else if (G.guc === 'balon') { balonBirak(true); v.sn = 2.4; } else { v.eksik = mikCek(e); v.sn = TOPLA_SN; } G = null; MV.olay('guc', v);
  });
  MV.on('parmak', e => { if (bl.hal === 1 && e.faz !== 'birak' && hypot(e.x - bl.x, e.y - bl.y) < bl.R && abs(bl.esv) < 1) bl.esv = 5; }); // balona değince yaylanır, patlamaz
  MV.on('mod', e => { if (e.mod === 'menu' || (e.mod === 'oyun' && e.once !== 'durdu')) sifirla(); else if (e.mod === 'dev' && e.once === 'oyun' && mk.hal === 2) { birak(); mk.hal = 3; mk.t = 0; govU.uMutlu.value = gozU.uMutlu.value = 1; } });
  MV.ozel = { giydir, turler: TUR, mesgul: () => !!(G || bl.hal || mk.hal || bz.hedef), topluyor: () => mk.hal === 2, dizildi: () => mk.hal === 2 && mk.tam > .15, sifirla, get simdi() { return G ? { m: G.m, guc: G.guc } : null; }, _: { bz, bl, mk }, get _gruplar() { return [kup, parcaG, karAg, kirag, balon, ip, fiyonk, mik]; } };
  MV.ekle({
    ad: 'ozel', sira: 45, // oyun.js meyvenin yerini ve derinliğini yazdıktan sonra
    kur(c) { ctx = c; buzKur(); balonKur(); mikKur(); },
    guncelle(dt) {
      const rdt = MV.durum.mod === 'durdu' ? 0 : ctx.dtGercek; if (!rdt) return;
      if (G && G.m.bitti) soy(); if (G) { G.t += dt; if (G.guc === 'buz') { const g = G.m.grup; kup.position.copy(g.position); kup.quaternion.copy(g.quaternion).multiply(G.off); kup.scale.setScalar(G.boy * g.scale.x / G.m.olc); kup.visible = true; } }
      buzYuru(dt, rdt); balonYuru(dt, rdt); mikYuru(dt, rdt);
    }
  });
})();
