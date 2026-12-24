/* Meyve suyu: kesişte iki yana fışkıran, kolları birbirine kaynaşan (SDF) konturlu çizgi roman suyu + damla, çekirdek, kabuk kırığı, köpük + arkada soluk leke.
   Üç çizim çağrısı (leke, fışkırma, taneler); hepsi örneklemeli ve havuzlu, oyun sırasında bellek ayrılmaz. Sahibi: su ajanı.
   Dinler: kes, kap. Dışarıya: MV.su.fiskir({x,y,r,yx,yy,hiz,renk,renk2,tur,dev,ozel,guc}), MV.su.damlat(x,y,renk,renk2,n,guc,z). */
(function () {
  'use strict';
  const NF = 6, NK = 12, NT = 260, NL = 4;            // aynı anda fışkırma, kol/fışkırma, tane, leke
  const kis = MV.kis, yum = MV.yum, PI = Math.PI, rnd = MV.rasgele(1 + Math.floor(MV.rnd() * 1e9)), ar = (a, b) => a + (b - a) * rnd(), isa = () => rnd() < .5 ? -1 : 1;
  const ARKA = -5.5;                                   // su yalnız derinlikte burada: meyvelerin ve dinozorların arkasında, yüzleri örtmez
  const DUR = .265;                                     // fışkırmanın ömrü (sn); uçlar bitince damla olur

  /* ---------- meyve huyları: su miktarı ve saçılan küçük parçalar ---------- */
  // parça: [tip, sayı, boy, renk, ikinci renk]  tip 1 çekirdek · 2 kabuk kırığı · 3 köpük · 4 yıldız · 5 meyve eti
  const HUY = {
    karpuz: { su: 1.05, p: [[1, 7, .137, '#3a2038', '#6b4a66'], [2, 4, .204, '#2f9e4a', '#dff5b0'], [3, 2, .08]] },
    portakal: { su: 1.05, p: [[2, 4, .192, '#ff9420', '#fff0c8'], [3, 5, .085]] },
    cilek: { su: .95, p: [[1, 9, .081, '#ffd75e', '#fff3b8'], [2, 2, .180, '#4cc04e', '#b8ee7a'], [3, 2, .08]] },
    muz: { su: .62, p: [[5, 5, .15, '#fff0b4', '#fffbe6'], [2, 3, .216, '#ffd83a', '#fff6c4']] },
    ananas: { su: .95, p: [[5, 4, .15, '#ffd23f', '#fff2a0'], [2, 3, .192, '#e0962c', '#ffe08a'], [3, 4, .08]] },
    elma: { su: .78, p: [[1, 4, .117, '#7a4526', '#b9784a'], [2, 4, .192, '#f0404e', '#fff6d0'], [3, 6, .085]] },
    kivi: { su: .95, p: [[1, 13, .078, '#2c2230', '#6a5a66'], [2, 3, .192, '#9a6a3c', '#cdeb7c'], [3, 3, .08]] },
    uzum: { su: .95, p: [[2, 4, .180, '#8a4fd0', '#e9d2ff'], [1, 3, .091, '#8a5a3a', '#c79a6c'], [3, 4, .09]] },
    armut: { su: .78, p: [[1, 3, .111, '#7a4526', '#b9784a'], [2, 4, .192, '#a8d64a', '#fdfbd8'], [3, 5, .085]] },
    seftali: { su: .95, p: [[2, 4, .192, '#ff9a6a', '#ffe9b8'], [3, 5, .085]] },
    hindistan: { su: 1.0, p: [[2, 4, .21, '#8a5a34', '#fffdf4'], [5, 3, .15, '#ffffff', '#eef8ff'], [3, 5, .09]] },
    mango: { su: 1.0, p: [[5, 4, .16, '#ffb52e', '#ffe48a'], [2, 3, .19, '#ff7a3c', '#ffd45e'], [3, 3, .085]] },
    nar: { su: .85, p: [[1, 14, .125, '#ff3d8c', '#ffc4e0'], [2, 3, .19, '#f0479a', '#fff0d8']] },
    ahududu: { su: .95, p: [[1, 9, .13, '#ff5c96', '#ffd0e2'], [2, 2, .17, '#4cc04e', '#b8ee7a'], [3, 3, .08]] },
    ejder: { su: .85, p: [[1, 13, .066, '#2c2230', '#6a5a66'], [2, 5, .2, '#ff4fb0', '#b8ee5a'], [5, 3, .14, '#ffffff', '#fdf2fa']] },
    incir: { su: .75, p: [[1, 9, .07, '#ffd98a', '#fff3cf'], [2, 4, .19, '#8a55c0', '#fff0dc'], [3, 3, .08]] },
    yildiz: { su: 1.25, gok: 1, p: [[4, 9, .17, '#ffe066', '#fffbe0'], [3, 6, .09]] }
  }, HUY0 = { su: .9, p: [[3, 4, .085]] };
  const GOK = ['#ff6f91', '#ff9f45', '#ffd93d', '#7ddc5a', '#4fc3ff', '#7d8bff', '#c77dff'];

  /* ---------- renk takımı: koyu, orta, açık (bir kez hesaplanır) ---------- */
  const takimlar = new Map(), H = {};
  function takim(renk, renk2) {
    const a = renk || '#ff7096', k = a + '|' + (renk2 || ''); let t = takimlar.get(k); if (t) return t;
    const o = new THREE.Color(a); o.getHSL(H, THREE.SRGBColorSpace); let h = H.h, s = H.s, l = H.l;
    if ((h > .92 || h < .045) && s > .35) { h = .952; s = 1; l = Math.max(l, .70); }                         // kırmızı → açık pembe (kan gibi durmasın)
    else if (h > .095 && h < .19) { s = Math.max(s, .98); l = kis(l, .54, .70); }                            // sarılar bej durmasın
    else { s = Math.min(1, s * 1.05); l = kis(l, .54, .76); }
    o.setHSL(h, s, l, THREE.SRGBColorSpace);
    const yesil = h > .18 && h < .45, koyu = new THREE.Color().setHSL((h + (yesil ? .035 : h > .1 && h < .18 ? -.045 : -.028) + 1) % 1, Math.min(1, s * (yesil ? .95 : 1)), l * (h > .08 && h < .18 ? .88 : .80), THREE.SRGBColorSpace);
    const acik = new THREE.Color(renk2 || a); acik.getHSL(H, THREE.SRGBColorSpace); acik.setHSL((H.h > .92 || H.h < .045) ? .96 : H.h, Math.min(1, H.s * 1.05), Math.max(H.l, l + (1 - l) * .42), THREE.SRGBColorSpace);
    t = { orta: o, koyu: koyu, acik: acik }; takimlar.set(k, t); return t;
  }
  const renkler = new Map(); function rk(s) { let c = renkler.get(s); if (!c) renkler.set(s, c = new THREE.Color(s)); return c; }

  /* ---------- gölgelendiriciler ---------- */
  // Yer z=0 düzleminde hesaplanır, yalnız derinliği başka: kesiş çizgisiyle hep çakışır ama meyvelerin arkasında/önünde durabilir.
  const KOS = `vec4 yer(vec2 w,float z){ vec4 a=projectionMatrix*viewMatrix*vec4(w,0.,1.), b=projectionMatrix*viewMatrix*vec4(0.,0.,z,1.); a.z=b.z/b.w*a.w; return a; }`;
  const INK = `vec3(${MV.MUREKKEP.r.toFixed(4)},${MV.MUREKKEP.g.toFixed(4)},${MV.MUREKKEP.b.toFixed(4)})`;
  // n: şişkin su yüzeyinin dikmesi (xy kenarda 1). Üç basamak + alttan süzülen ışık (saydamlık hissi) + beyaz parıltı.
  const BOYA = `
  float es(float e,float x,float w){ return smoothstep(e-w,e+w,x); }
  vec3 suBoya(vec2 q,vec3 k,vec3 o,vec3 a,float w){
    float m=min(dot(q,q),1.); vec3 n=vec3(q,sqrt(1.-m)); float l=dot(n,vec3(-.483,.695,.532));
    vec3 c=mix(k,o,es(-.06,l,w)); c=mix(c,a,es(.80,l,w)*.9);
    float s=dot(q,vec2(.57,-.82)); c=mix(c,a,es(.84,s,w)*(1.-es(.95,s,w))*.55);     // karşı kenarda içinden geçen ışık
    c=mix(c,vec3(1.),es(.955,l,w*.6)); return c; }`;
  const VF = `attribute vec4 iM,iY,iT; attribute vec3 iK,iO,iA; varying vec2 vP; flat varying vec4 vT; flat varying vec3 vK,vO,vA; flat varying int vI;` + KOS + `
  void main(){ vec2 u=iY.xy, d=u*position.x*iM.z+vec2(-u.y,u.x)*position.y*iM.w; vP=iM.xy+d; vT=iT; vK=iK; vO=iO; vA=iA; vI=int(iT.x+.5); gl_Position=yer(uMrk[vI].xy+vP,iY.z); }`;
  const FF = `uniform vec4 uK[${NF * NK}], uR[${NF * NK}]; uniform int uN[${NF}]; varying vec2 vP; flat varying vec4 vT; flat varying vec3 vK,vO,vA; flat varying int vI;` + BOYA + `
  vec3 gok(float x){ return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67))); }
  void main(){
    float d=1e3, rb=0.; vec2 q=vec2(0.); int b=vI*${NK}, n=uN[vI];
    for(int i=0;i<${NK};i++){ if(i>=n) break; vec4 K=uK[b+i], R=uR[b+i]; vec2 pa=vP-K.xy, ba=K.zw-K.xy;
      float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.); vec2 v=pa-ba*h-vec2(-ba.y,ba.x)*R.w*h*(1.-h);
      float r=mix(mix(R.x,R.y,smoothstep(0.,.72,h)),R.z,smoothstep(.70,1.,h)), l=length(v), e=l-r;
      float k=.30, g=clamp(.5+.5*(d-e)/k,0.,1.); d=mix(d,e,g)-k*g*(1.-g)*.55; q=mix(q,v/max(r,.02),g); rb=mix(rb,r,g); }   // yumuşak birleşme
    float ka=vT.w*clamp(rb/.07,0.,1.)*(1.+.35*dot(normalize(q+1e-5),vec2(.6,-.8)));                                          // mürekkep: gölge tarafında kalın
    float w=fwidth(d)*.8+1e-5; if(d>ka+w) discard;
    vec3 ko=vK, o=vO, a=vA; if(vT.z>.5){ vec3 g=gok(dot(vP,vec2(.13,.09))+vT.z); g=g*g; o=mix(g,vec3(1.),.16); ko=g*.72; a=mix(g,vec3(1.),.55); }
    vec3 c=suBoya(q,ko,o,a,.035); c=mix(c,vec3(1.),vT.y);
    c=mix(c,${INK},es(0.,d,w)); gl_FragColor=vec4(c,1.-es(ka,d,w));
    #include <colorspace_fragment>
  }`;
  const VT = `attribute vec4 iM,iY; attribute vec3 iK,iO,iA; varying vec2 vP; flat varying vec4 vT; flat varying vec2 vY; flat varying vec3 vK,vO,vA;` + KOS + `
  void main(){ float R=iY.x, uz=iY.y; vec2 y=vec2(cos(iM.w),sin(iM.w)), d=vec2(position.x*(R+uz*.5+.09)-uz*.5,position.y*(R+.09)); vP=d; vT=iY; vY=y; vK=iK; vO=iO; vA=iA; gl_Position=yer(iM.xy+y*d.x+vec2(-y.y,y.x)*d.y,iM.z); }`;
  // tane: yerel +x hareket yönü; damla kuyruğu -x'e uzar
  const FT = `varying vec2 vP; flat varying vec4 vT; flat varying vec2 vY; flat varying vec3 vK,vO,vA;` + BOYA + `
  void main(){ float R=vT.x, uz=vT.y, tip=vT.z; vec2 p=vP, q; float d, r=R; vec3 c; float ka=min(.050,R*.42);
    if(tip<.5){ float r2=max(R*.13,R-uz*.92), B=(R-r2)/(uz+1e-4), A=sqrt(max(1.-B*B,0.)); vec2 v=vec2(abs(p.y),-p.x); float k=dot(v,vec2(-B,A)), h=clamp(k/(A*uz+1e-4),0.,1.);   // tam gözyaşı biçimi: iki daire + teğetleri
      d=k<0.?length(v)-R:k>A*uz?length(v-vec2(0.,uz))-r2:dot(v,vec2(A,B))-R; q=vec2(p.x+uz*h,p.y)/mix(R,r2,h); q*=min(1.,1./max(length(q),1e-4)); }
    else if(tip>4.5){ d=length(p)*(1.+.13*cos(atan(p.y,p.x)*3.+R*90.))-R; q=p/R; }
    else if(tip<1.5){ vec2 v=p; float h=clamp(-p.x/(R*1.1)+.35,0.,1.); r=R*mix(.62,.12,h*h); v.x+=R*1.1*(h-.35); d=length(v)-r; q=v/r; ka*=.8; }           // çekirdek
    else if(tip<2.5){ vec2 v=vec2(abs(p.x),p.y+p.x*p.x/R*.22-R*.08); v.x+=v.y*.35; vec2 e=vec2(v.x,abs(v.y))-vec2(R*.78,R*.40)+R*.22; d=length(max(e,0.))+min(max(e.x,e.y),0.)-R*.22; q=vec2(v.x/R,v.y/R*2.2); } // kabuk kırığı
    else if(tip<3.5){ d=length(p)-R; q=p/R; ka*=.7; }                                                                                                           // köpük
    else { float a=atan(p.y,p.x), s=6.28318/5.; a=abs(mod(a+s*.5,s)-s*.5); vec2 v=length(p)*vec2(cos(a),sin(a)); vec2 A=vec2(R,0.), B=R*.50*vec2(cos(s*.5),sin(s*.5)), n=normalize(vec2(A.y-B.y,B.x-A.x)); d=-dot(v-A,n)*sign(dot(n,B))*1.; d=dot(v-A,normalize(vec2(B.y-A.y,A.x-B.x))); q=p/R*.7; } // yıldız
    float w=fwidth(d)*.8+1e-5; if(d>ka+w) discard;
    vec2 g=vec2(q.x*vY.x-q.y*vY.y,q.x*vY.y+q.y*vY.x);                                   // ışık yönü ekranda sabit kalsın
    if(tip>1.5&&tip<2.5) { c=mix(vA,vO,es(-.12,q.y,.07)); c=mix(c,vec3(1.),.75*es(.42,q.y,.07)*(1.-es(.62,q.y,.07))*(1.-es(.36,q.x,.07))); } else c=suBoya(g,vK,vO,vA,.07);
    if(tip>2.5&&tip<3.5) c=mix(c,vA,.5+.5*(1.-es(.62,length(q),.1)));
    c=mix(c,${INK},es(0.,d,w)); gl_FragColor=vec4(c,1.-es(ka,d,w));
    #include <colorspace_fragment>
  }`;
  const VL = `attribute vec4 iM,iY; attribute vec3 iO; varying vec2 vP; flat varying vec4 vT; flat varying vec3 vO;` + KOS + `
  void main(){ vP=position.xy*1.5; vT=iY; vO=iO; vec2 u=vec2(cos(iM.w),sin(iM.w)), d=vP*iM.z*vec2(1.25,.9); gl_Position=yer(iM.xy+u*d.x+vec2(-u.y,u.x)*d.y,-9.); }`;
  const FL = `varying vec2 vP; flat varying vec4 vT; flat varying vec3 vO;
  void main(){ float s=vT.y, d=length(vP)-.52;
    for(int i=0;i<8;i++){ float f=float(i), b=s+f*.785+.35*sin(s*3.+f*2.1), u=.72+.30*fract(sin(s+f*12.9)*43.7); vec2 y=vec2(cos(b),sin(b)); float h=clamp(dot(vP,y)/u,0.,1.), e=length(vP-y*u*h)-mix(.16,.085+.05*fract(f*.37+s),h), g=clamp(.5+.5*(d-e)/.16,0.,1.); d=mix(d,e,g)-.16*g*(1.-g); }
    float w=fwidth(d)+.012; float al=(1.-smoothstep(-w,w,d))*vT.x; if(al<.004) discard; gl_FragColor=vec4(mix(vO,vec3(1.),.55),al);
    #include <colorspace_fragment>
  }`;

  /* ---------- ağlar ---------- */
  function ag(n, alanlar, vs, fs, uni, sira) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 1;
    const A = {}; for (const k in alanlar) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * alanlar[k]), alanlar[k]); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); A[k] = b; }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni || {}, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = sira; return { m, g, A };
  }
  const dizi4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  const uK = dizi4(NF * NK), uR = dizi4(NF * NK), uN = new Int32Array(NF), uMrk = dizi4(NF);
  let F, T, L, isit = 4;
  const fis = Array.from({ length: NF }, () => ({ canli: false, t: 0, x: 0, y: 0, ux: 1, uy: 0, r: 1, z: -2.2, n: 0, tk: null, gok: 0, no: 0, s: 1, sey: 1, w: .055, kol: Array.from({ length: NK }, () => ({ bu: 0, bv: 0, au: 1, av: 0, L: 1, r0: 0, rn: 0, r1: 0, eg: 0, gec: 0, hx: 0, hy: 0, boy: 0 })) }));
  const tan = Array.from({ length: NT }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, a: 0, da: 0, r: .1, e: 0, ve: 0, t: 0, om: 1, tip: 0, k: null, o: null, ac: null, gec: 0, sur: 1 })); let nt = 0;
  const lek = Array.from({ length: NL }, () => ({ canli: false, t: 0, x: 0, y: 0, r: 1, a: 0, s: 0, o: null }));
  let sayac = 0, sonLeke = 0;

  function tane(tip, x, y, z, vx, vy, r, om, k, o, ac) {
    let p; if (nt < NT) p = tan[nt++]; else { p = tan[sayac++ % NT]; }
    p.tip = tip; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.r = r; p.om = om; p.t = 0; p.e = 0; p.ve = 0; p.k = k; p.o = o; p.ac = ac; p.a = tip ? ar(0, 6.28) : Math.atan2(vy, vx); p.da = tip ? ar(4, 13) * isa() : 0; p.gec = 0; p.sur = tip === 3 ? 3.4 : tip ? 1.5 : 1.1; return p;
  }
  function gokTakim(i) { return takim(GOK[((i % 7) + 7) % 7]); }

  /* ---------- fışkırma ---------- */
  function fiskir(v) {
    const huy = HUY[v.tur] || HUY0, tk = takim(v.renk, v.renk2), guc = v.guc || 1, hz = yum(5, 42, v.hiz || 20), dev = !!v.dev;
    const r = dev ? 1.6 : kis(v.r || 1, .5, 1.7), L0 = Math.min(5.2, r * (1.55 + 1.35 * hz) * (.62 + .38 * huy.su) * guc * (v.ozel ? 1.12 : 1) + .25);
    let ux = v.yx, uy = v.yy; const b = Math.hypot(ux, uy) || 1; ux = ux / b || 1; uy = uy / b || 0;
    let kal = 0; for (const a of fis) if (a.canli) kal++; const sey = 1 / (1 + .28 * kal);                 // aynı anda çok kesiş varsa kırıntı azalsın, göz yorulmasın
    let f = null; for (const a of fis) if (!a.canli) { f = a; break; } if (!f) { f = fis[0]; for (const a of fis) if (a.t > f.t) f = a; birak(f); }
    f.canli = true; f.t = 0; f.x = v.x; f.y = v.y; f.ux = ux; f.uy = uy; f.r = r; f.s = hz; f.sey = sey * (dev ? .65 : 1); f.tk = tk; f.gok = huy.gok ? 1 + rnd() : 0; f.no = ++sayac; f.z = dev && !v.son ? 4.5 : ARKA;                 // devin son patlamasında su dilimlerin arkasında
    f.w = .052;
    const kalin = (.55 + .45 * huy.su) * (.78 + .22 * hz), cok = Math.round(6 + 6 * hz * Math.min(1, huy.su + .15)); f.n = Math.min(kal > 1 ? 9 : NK, cok);                  // kalabalıkta kol azalt: iPad ekran kartı rahat etsin
    for (let i = 0; i < f.n; i++) {
      const k = f.kol[i], on = i % 2 ? -1 : 1, sira = i >> 1;                              // çiftler: ileri / geri
      let a, l, r0, r1; if (sira === 0) { a = ar(-.07, .07); l = on > 0 ? 1 : .86; r0 = .34; r1 = .20; }
      else { const ta = ((sira + (on > 0 ? 0 : 1)) % 2 ? 1 : -1), kat = Math.ceil(sira / 2); a = ta * (.13 + .245 * kat + ar(-.04, .05)); l = (on > 0 ? 1 : .88) * (1.06 - .22 * kat + ar(-.08, .08)); r0 = .27; r1 = ar(.10, .185); }
      k.au = Math.cos(a) * on; k.av = Math.sin(a); k.bu = on * (sira === 0 ? -.12 : ar(.05, .38)) * r; k.bv = (sira ? Math.sign(a) * .06 : 0) * r; k.L = l * L0; k.r0 = r0 * r * kalin; k.r1 = r1 * (.35 + .65 * r) * kalin; k.rn = k.r1 * ar(.30, .5); k.eg = ar(-.16, .16) + (sira ? Math.sign(a) * on * .10 : 0); k.gec = sira * .004 + ar(0, .012);
      if (dev) { const wy = uy * k.au + ux * k.av, ky = v.y + uy * k.bu + ux * k.bv, alt = MV.alan.y0 + 5.2 + k.r1; if (wy < 0 && ky + wy * k.L < alt) k.L = Math.max(.5, (ky - alt) / -wy); }   // öndeki dev suyu yavruların başına kadar uzanmasın
    }
    /* küçük damlalar: kesiş yönünde fırlar, yayla düşer */
    const nd = Math.round((4 + 7 * hz) * (.5 + .5 * huy.su) * sey * (dev ? .55 : 1));
    for (let i = 0; i < nd; i++) {
      const on = rnd() < .56 ? 1 : -1, a = ar(-.62, .62), h = L0 * ar(3.2, 6.6), cu = Math.cos(a) * on, sv = Math.sin(a), t = huy.gok ? gokTakim(i) : tk;
      const o0 = r * .6 + L0 * ar(.1, .3), q = tane(0, v.x + (ux * cu - uy * sv) * o0, v.y + (uy * cu + ux * sv) * o0, dev && !v.son ? 4.6 : rnd() < .35 ? 2.2 : ARKA + .1, (ux * cu - uy * sv) * h, (uy * cu + ux * sv) * h + 1.5, ar(.06, .135) * (.6 + .4 * r), ar(.42, .72), t.koyu, t.orta, t.acik); q.gec = ar(.02, .07);
    }
    /* türe göre küçük parçalar */
    for (const [tip, n, boy, c1, c2] of huy.p) { const m = Math.max(1, Math.round(n * (.55 + .45 * hz) * (dev ? .4 : 1) * sey));
      for (let i = 0; i < m; i++) { const a = rnd() * 6.283, h = ar(2.4, 6.2) * (.7 + .4 * hz), on = isa(), t = tip === 3 ? (huy.gok ? gokTakim(i) : tk) : null;
        tane(tip, v.x + ux * on * ar(0, .7) * r, v.y + uy * on * ar(0, .7) * r, dev && !v.son ? 4.7 : rnd() < .6 ? 2.3 : ARKA + .1, Math.cos(a) * h + ux * on * h * .7, Math.sin(a) * h * .8 + uy * on * h * .7 + 2.6, boy * ar(.8, 1.2), tip === 3 ? ar(.35, .6) : ar(.6, .85), t ? t.orta : rk(c1), t ? t.acik : rk(c1), t ? t.acik : rk(c2)).gec = ar(.015, .05); } }
    /* arkada soluk leke */
    if (!dev && MV.zaman.t - sonLeke > .12) { let k = lek[0]; for (const a of lek) { if (!a.canli) { k = a; break; } if (a.t > k.t) k = a; } sonLeke = MV.zaman.t; k.canli = true; k.t = 0; k.x = v.x + ux * r * .3; k.y = v.y + uy * r * .3; k.r = r * (1.05 + .45 * hz); k.a = Math.atan2(uy, ux); k.s = rnd() * 6.28; k.o = tk.acik; }
  }
  const kolBas = t => 1 - Math.exp(-(t + .008) * 34);
  /* fışkırma biterken her kolun ucu damlaya dönüşür */
  function birak(f) {
    const t = f.t, n = Math.ceil(f.n * f.sey); for (let i = 0; i < n; i++) { const k = f.kol[i], r = k.r1 * basR(t); if (r < .03) continue; const wx = f.ux * k.au - f.uy * k.av, wy = f.uy * k.au + f.ux * k.av, h = k.L * .95; const tk = f.gok ? gokTakim(i) : f.tk; const p = tane(0, k.hx, k.hy, f.z, wx * h, wy * h - 6 * t, r, ar(.20, .33), tk.koyu, tk.orta, tk.acik); p.a = Math.atan2(wy, wx); p.e = Math.min(4, k.boy / (r * 1.15)); p.r *= Math.sqrt(1 + p.e * .28); }
    f.canli = false;
  }
  const basR = t => .55 + .45 * yum(0, .05, t) + .10 * Math.sin(kis(t / .12, 0, 1) * PI) - .28 * yum(.2, .42, t);
  function fisYaz(f, j) {
    const t = Math.max(f.t, .012), A = F.A, ux = f.ux, uy = f.uy; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    const govde = yum(0, .035, t) * (1 - yum(.12, .29, t)), kay = yum(.11, .36, t), boyun = 1 - 1.5 * yum(.17, .36, t), y = -.5 * 13 * t * t;
    for (let i = 0; i < f.n; i++) {
      const k = f.kol[i], tt = Math.max(0, t - k.gec), s = k.L * (kolBas(tt) * .93 + tt * .28), kk = kay * kis(1 - k.r1 * 1.5 / (s + .01), .5, .95);
      const hu = k.bu + k.au * s, hv = k.bv + k.av * s, bu = k.bu + (hu - k.bu) * kk, bv = k.bv + (hv - k.bv) * kk;
      const hx = ux * hu - uy * hv, hy = uy * hu + ux * hv + y, bx = ux * bu - uy * bv, by = uy * bu + ux * bv + y * kk * kk;
      k.boy = Math.hypot(hx - bx, hy - by); k.hx = f.x + hx; k.hy = f.y + hy; const r1 = k.r1 * basR(t), r0 = k.r0 * govde * 1.05 - (1 - govde) * .05 + kay * (r1 * .16 + .05), rn = MV.kar(k.rn * Math.max(0, boyun) * (.6 + .4 * govde), r1 * .52, yum(.17, .30, t));
      uK[j * NK + i].set(bx, by, hx, hy); uR[j * NK + i].set(r0, rn, r1, k.eg);
      const g = Math.max(r0, r1) + .12 + Math.abs(k.eg) * s * .3, yu = ux * hx + uy * hy, yv = -uy * hx + ux * hy, cu = ux * bx + uy * by, cv = -uy * bx + ux * by;
      u0 = Math.min(u0, yu - g, cu - g); u1 = Math.max(u1, yu + g, cu + g); v0 = Math.min(v0, yv - g, cv - g); v1 = Math.max(v1, yv + g, cv + g);
    }
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; uN[j] = f.n; uMrk[j].set(f.x, f.y, 0, 0);
    A.iM.setXYZW(j, ux * cu - uy * cv, uy * cu + ux * cv, (u1 - u0) / 2, (v1 - v0) / 2); A.iY.setXYZW(j, ux, uy, f.z, 0); A.iT.setXYZW(j, j, .75 * (1 - yum(.01, .06, t)), f.gok, f.w);
    A.iK.setXYZ(j, f.tk.koyu.r, f.tk.koyu.g, f.tk.koyu.b); A.iO.setXYZ(j, f.tk.orta.r, f.tk.orta.g, f.tk.orta.b); A.iA.setXYZ(j, f.tk.acik.r, f.tk.acik.g, f.tk.acik.b);
  }
  function bitir(a, n) { a.g.instanceCount = n; a.m.visible = n > 0; if (n) for (const k in a.A) { const b = a.A[k]; b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } }

  /* ağızda şap: minik damlacıklar yukarı-yana */
  function damlat(x, y, renk, renk2, n, guc, z) {
    const tk = takim(renk, renk2); for (let i = 0; i < n; i++) { const a = PI * .5 + (i / (n - 1 || 1) - .5) * 2.3 + ar(-.14, .14), h = ar(3.2, 5.4) * guc; tane(0, x + Math.cos(a) * .22, y + Math.sin(a) * .12, z, Math.cos(a) * h, Math.sin(a) * h + .6, ar(.05, .095), ar(.38, .55), tk.koyu, tk.orta, tk.acik); }
  }
  MV.su = { fiskir, damlat, takim, sayi: () => ({ fis: fis.filter(f => f.canli).length, tane: nt }) };
  MV.on('kes', fiskir);
  /* kapma: ağzın iki yanından dışa-aşağı 4-6 damlacık; başın ARKASINDAN çıkar (derinlik ARKA), yüzün önüne hiç geçmez. Çekirdek/kırıntı yok. */
  MV.on('kap', v => {
    const t = MV.meyve && MV.meyve.tanim && MV.meyve.tanim[v.tur], gok = (HUY[v.tur] || HUY0).gok, tk = takim(v.renk || (t && t.renk), t && t.renk2);
    for (let y = -1; y < 2; y += 2) for (let i = 0, n = rnd() < .5 ? 2 : 3; i < n; i++) { const c = gok ? gokTakim(i * 2 + y) : tk, h = 4.2 + i * 1.7 + ar(-.3, .3); tane(0, v.x + y * (.62 + i * .12), v.y - i * .2, ARKA, y * h, 3.0 - i * 1.7 + ar(-.3, .3), ar(.085, .125), ar(.40, .50), c.koyu, c.orta, c.acik); }
  });

  MV.ekle({
    ad: 'su', sira: 62,
    kur(ctx) {
      L = ag(NL, { iM: 4, iY: 4, iO: 3 }, VL, FL, {}, 1);
      F = ag(NF, { iM: 4, iY: 4, iT: 4, iK: 3, iO: 3, iA: 3 }, `uniform vec4 uMrk[${NF}];` + VF, FF, { uK: { value: uK }, uR: { value: uR }, uN: { value: uN }, uMrk: { value: uMrk } }, 2);
      T = ag(NT, { iM: 4, iY: 4, iK: 3, iO: 3, iA: 3 }, VT, FT, {}, 3);
      ctx.sahne.add(L.m, F.m, T.m); for (const k in HUY) for (const p of HUY[k].p) if (p[3]) { rk(p[3]); rk(p[4]); }
    },
    guncelle(dt) {
      const durdu = MV.durum.mod === 'durdu', dg = durdu ? 0 : MV.ctx.dtGercek;
      let n = 0; fis.sort((a, b) => a.no - b.no);                                          // yeni olan üstte
      for (const f of fis) { if (!f.canli) continue; f.t += f.t < .06 ? Math.max(dt, dg * .9) : Math.max(dt, dg * .4); if (f.t >= DUR) { fisYaz(f, 0); birak(f); continue; } }
      for (const f of fis) if (f.canli) fisYaz(f, n++);
      if (isit > 0) isit--; bitir(F, isit > 0 ? Math.max(1, n) : n);
      const d = Math.max(dt, dg * .4), A = T.A, yer = MV.alan.y0 - 1, bas = MV.alan.y0 + 5;
      for (let i = 0; i < nt; i++) {
        const p = tan[i]; p.t += d; if (p.t >= p.om || p.y < yer) { tan[i] = tan[--nt]; tan[nt] = p; i--; continue; }
        const g = p.tip === 3 ? 2.5 : p.tip ? 15 : 18, s = Math.exp(-p.sur * d); p.vx *= s; p.vy = p.vy * s - g * d; p.x += p.vx * d; p.y += p.vy * d; if (p.y < bas && p.z > ARKA) p.z = ARKA;                      // dinozor boyuna inince arkalarına geçer: yüzde leke/böcek gibi durmasın
       
        const hiz = Math.hypot(p.vx, p.vy); if (!p.tip) { let da = Math.atan2(p.vy, p.vx) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); p.a += da * (1 - Math.exp(-11 * d)); p.ve += ((kis(.55 + hiz * .11, .95, 1.9) - p.e) * 230 - p.ve * 12) * d; p.e = kis(p.e + p.ve * d, .85, 4); } else p.a += p.da * d;   // damla yay gibi esner
        const kuc = (p.gec ? yum(p.gec, p.gec + .06, p.t) : Math.min(1, .5 + p.t * 14)) * (1 - yum(p.om * .62, p.om, p.t)), r = Math.max(.001, p.r * kuc * (p.tip ? 1 : 1 / Math.sqrt(1 + Math.max(0, p.e) * .28)));
        A.iM.setXYZW(i, p.x, p.y, p.z, p.a); A.iY.setXYZW(i, r, p.tip ? 0 : Math.max(0, p.r * kuc * p.e * 1.15), p.tip, 0); A.iK.setXYZ(i, p.k.r, p.k.g, p.k.b); A.iO.setXYZ(i, p.o.r, p.o.g, p.o.b); A.iA.setXYZ(i, p.ac.r, p.ac.g, p.ac.b);
      }
      bitir(T, isit > 0 ? Math.max(1, nt) : nt);
      n = 0; for (const k of lek) { if (!k.canli) continue; k.t += dt; if (k.t > .95) { k.canli = false; continue; } const b = 1 - Math.exp(-k.t * 16); L.A.iM.setXYZW(n, k.x, k.y - k.t * .25, k.r * (.45 + .55 * b), k.a); L.A.iY.setXYZW(n, .32 * yum(0, .06, k.t) * (1 - yum(.28, .95, k.t)), k.s, 0, 0); L.A.iO.setXYZ(n, k.o.r, k.o.g, k.o.b); n++; }
      bitir(L, isit > 0 ? Math.max(1, n) : n);
    }
  });
})();
