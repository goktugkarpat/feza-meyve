/* Meyveler 2: elma, kivi, üzüm, armut, şeftali ve gökkuşağı meyvesi (yildiz). Sahibi: meyve2 ajanı.
   Her gövde tek bir "yön → uzaklık" formülüyle tanımlı (hem ağ hem gölgelendirici aynı formülü kullanır); bu yüzden nereden kesilirse kesilsin
   kabuk halkası gövdeye tam oturur, çekirdekler kesit düzleminde 2B çizildiği için yarım kalmaz. */
(function () {
  'use strict';
  const M = MV.meyve = MV.meyve || {}; M.tanim = M.tanim || {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, F = x => { const s = (+x).toFixed(4); return s.indexOf('.') < 0 ? s + '.' : s; };
  const { boya, supur, yaprak, yumusakN } = MV, zaman = { value: 0 };

  /* akan zamanı bilen boya (uT) */
  const GOKF = `vec3 gok(float h){ h=fract(h)*7.; float i=floor(h), f=smoothstep(.12,.88,h-i); vec3 K[8]; K[0]=R(255.,72.,92.); K[1]=R(255.,148.,40.); K[2]=R(255.,220.,48.); K[3]=R(92.,212.,84.); K[4]=R(56.,178.,255.); K[5]=R(132.,108.,255.); K[6]=R(238.,104.,226.); K[7]=K[0];
    vec3 a=K[0],b=K[1]; for(int k=1;k<7;k++) if(float(k)<=i){ a=K[k]; b=K[k+1]; } return mix(a,b,f); }`; // kırmızı → pembe yedi renk, yumuşak geçişli, başa döner
  const boya2 = o => boya(Object.assign({ u: { uT: zaman }, bas: o.desen.indexOf('gok(') >= 0 ? GOKF : '' }, o));

  /* ---------- gövde: ρ(cc=cosφ, ss=sinφ, aa=boylam) formülünden kapalı, dikişsiz ağ ---------- */
  function govde(f, R, oy, nb, ne, kay) { // nb boylam, ne enlem dilimi; kay: boylam sıklaştırma
    const fn = new Function('cc', 'ss', 'aa', 'with(Math){return ' + f + '}'), P = [], N = [], I = [];
    const nokta = (ph, a) => { const c = Math.cos(ph), s = Math.sin(ph), r = fn(c, Math.abs(s), a) * R; return V(r * s * Math.cos(a), r * c - oy * R, r * s * Math.sin(a)); };
    const dikme = (ph, a) => { const e = 2e-3, u = nokta(ph + e, a).sub(nokta(ph - e, a)), w = nokta(ph, a + e).sub(nokta(ph, a - e)); return w.cross(u).normalize(); };
    const ekle = (p, n) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); };
    ekle(nokta(0, 0), V(0, 1, 0));
    for (let i = 1; i < ne; i++) for (let j = 0; j < nb; j++) { const ph = PI * i / ne, u = 2 * PI * j / nb, a = kay ? kay(u) : u; ekle(nokta(ph, a), dikme(ph, a)); }
    ekle(nokta(PI, 0), V(0, -1, 0)); const son = P.length / 3 - 1, id = (i, j) => 1 + (i - 1) * nb + j % nb;
    for (let j = 0; j < nb; j++) { I.push(0, id(1, j + 1), id(1, j)); I.push(son, id(ne - 1, j), id(ne - 1, j + 1)); }
    for (let i = 1; i < ne - 1; i++) for (let j = 0; j < nb; j++) { const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1); I.push(a, b, c, b, d, c); }
    return bitir(P, N, null, I);
  }
  function bitir(P, N, U, I) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U || new Float32Array(P.length / 3 * 2), 2)); g.setIndex(Array.from(I)); if (!N) g.computeVertexNormals(); yumusakN(g); g.computeBoundingSphere(); return g;
  }
  function birles(L) { // [{g, m:Matrix4, u: uv.x kayması}] → tek ağ
    const P = [], N = [], U = [], I = [], v = V(), nm = new THREE.Matrix3();
    L.forEach(({ g, m, u = 0 }) => {
      const t = P.length / 3, p = g.attributes.position, n = g.attributes.normal, w = g.attributes.uv; m = m || new THREE.Matrix4(); nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push((w ? w.getX(i) : 0) + u, w ? w.getY(i) : 0); }
      const x = g.index ? g.index.array : [...Array(p.count).keys()]; for (let i = 0; i < x.length; i++) I.push(x[i] + t);
    }); return bitir(P, N, U, I);
  }
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s));

  /* ---------- ortak gölgelendirici parçaları ---------- */
  const YON = (f, R, oy) => `vec3 P=p/${F(R)}; P.y+=${F(oy)}; vec3 w=normalize(P+1e-5); float cc=w.y, ss=length(w.xz), aa=atan(w.z,w.x);`;
  const RHO = f => `(${f})`;
  /* kesit: N düzlem dikmesi (iki yarıda aynı), q merkezi kesitin ortasında 2B konum, t 0 orta → 1 kabuk, enine: eksene dik kesiş */
  const KESIT = (f, R, oy, ex, ust, alt) => YON(f, R, oy) + `
    vec3 N=normalize(vNo); if(dot(N,vec3(.137,1.,.311))<0.) N=-N; float D=dot(P,N); bool enine=abs(N.y)>.64;
    float S=length(P)/${RHO(f)}; float yb=D*N.y>0.?${F(ust)}:${F(alt)}; float mm=min(abs(D)/sqrt(${F(ex * ex)}*(1.-N.y*N.y)+yb*yb*N.y*N.y),.82); float kc=sqrt(1.-mm*mm);
    float t=sqrt(max(S*S-mm*mm,0.))/kc; vec3 up=enine?normalize(vec3(1.,0.,0.)-N*N.x):normalize(vec3(0.,1.,0.)-N*N.y), sg=cross(up,N);
    vec2 q=vec2(dot(P,sg),dot(P,up))/kc; float r=length(q), an=atan(q.x,q.y); duz=1.;`;
  /* ıslak parıltı şeridi */
  const ISLAK = (k = .10) => `{ float k=dot(q,vec2(.62,.78)); c+=vec3(${F(k)})*(ks(.42,k)*(1.-ks(.53,k))+ks(.59,k)*(1.-ks(.625,k)))*(1.-ks(.86,t)); }`;
  const PARLAK = '';
  /* benek(yön, sıklık, boy, renk, oran) */
  const BENEK = (sik, boy, renk, oran, guc) => `{ float NN=${F(sik)}; float la=asin(clamp(w.y,-1.,1.)); float sat=floor((la/3.14159+.5)*NN); float lt=((sat+.5)/NN-.5)*3.14159; float MM=max(floor(cos(lt)*NN*2.),3.); float u=aa/6.28318*MM+hs(vec2(sat,1.)); vec2 id=vec2(floor(u),sat);
    vec2 g2=vec2((fract(u)-.5)*6.28318/MM*cos(lt),la-lt)+(vec2(hs(id),hs(id+7.))-.5)*1.4/NN; c=mix(c,${renk},(1.-sb(${F(boy)}*(.6+.8*hs(id+5.)),length(g2)))*step(${F(1 - oran)},hs(id+3.))*${F(guc)}); }`;
  /* damla çekirdek: k yerel konum (sivri uç -y), b yarı boylar */
  const CEKIRDEK = (k, bx, by, kenar, renk) => `{ vec2 e=(${k})/vec2(${F(bx)},${F(by)}); e.x*=1.+.42*e.y*-1.; float dd=length(e); c=mix(c,${kenar},1.-sb(1.38,dd)); c=mix(c,${renk},1.-sb(1.,dd)); c=mix(c,vec3(1.,.93,.84),(1.-sb(.26,length((e-vec2(-.30,.30))*vec2(1.,.7))))*.95); }`;
  /* sap + yaprak malzemesi: uv.x>=2 sap (kahve), değilse yaprak */
  const YAPRAKLI = boya2({ isl: .25, desen: `if(vU.x>1.9){ c=mix(R(120.,74.,42.),R(176.,120.,66.),vU.y); c=mix(c,R(206.,160.,96.),ks(.93,vU.y)); } else {
    c=mix(R(44.,164.,74.),R(156.,226.,72.),vU.y); float od=abs(fract(vU.x*2.)-.5); float ya=abs(fract(vU.y*5.-od*2.2)-.5); c=mix(c,R(28.,128.,66.),(1.-ks(.07,ya))*step(.06,od)*ks(.1,vU.y)*(1.-ks(.86,vU.y))*.40); c=mix(c,R(210.,246.,130.),(1.-ks(.045,od))*step(vU.y,.92)*.9); }` });
  const sap = (R, y0, y1, r0, r1, egx, egz = 0) => supur(9, 9, t => V(egx * R * t * t, R * (y0 + (y1 - y0) * t), egz * R * t * t), t => (t <= 0 || t >= 1 ? 1e-3 : R * (r0 + (r1 - r0) * Math.pow(t, 2.2))), t => (t <= 0 || t >= 1 ? 1e-3 : R * (r0 + (r1 - r0) * Math.pow(t, 2.2))), () => ({ x: V(1, 0, 0), y: V(0, 0, -1) }));
  const yap = (R, L, w, eg) => yaprak(L * R, w * R * 1.12, eg, .075 * R, 1);
  const ek = (geo, kalin, merkez) => ({ geo, mat: YAPRAKLI, kalin, merkez });
  /* 2B biçimden tombul küçük dilim */
  function levha(sekil, kal, pah, seg = 14) { const g = new THREE.ExtrudeGeometry(sekil, { depth: kal, bevelEnabled: true, bevelSize: pah, bevelThickness: pah, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -kal / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); yumusakN(g); return g; }
  function egri(f, n = 48) { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = f(a); i ? s.lineTo(k * Math.sin(a), k * Math.cos(a)) : s.moveTo(k * Math.sin(a), k * Math.cos(a)); } s.closePath(); return s; }
  const DUZ = 'duz=step(.7,abs(vNo.z));';

  /* ================= ELMA ================= */
  MV.kurBol(function* () {
    const R = 1.16, f = '(.985+.055*cc-.37*exp(-ss*ss*7.5)*max(cc,0.)-.22*exp(-ss*ss*10.)*max(-cc,0.)+.030*cos(5.*aa)*max(-cc,0.)*ss)', oy = .02;
    const ET = `c=mix(R(255.,250.,226.),R(255.,240.,186.),smoothstep(.15,.95,t));`;
    const KENAR = `c=mix(c,R(226.,240.,150.),ks(.885,t)*.8); c=mix(c,R(232.,30.,58.),ks(.945,t));`;
    M.tanim.elma = {
      renk: '#ffd34d', renk2: '#fff4b8', r: R, yuvarlak: true, eksen: V(0, 1, 0), kalin: 8, govde: (yield, govde)(f, R, oy, 46, 27), sik: () => govde(f, R, oy, 56, 27),
      kabuk: (yield, boya2)({ isl: 1, desen: YON(f, R, oy) + `
        float ci=gr(w.xz/max(ss,.05)*8.+cc*.6)*.6+gr(w.xz/max(ss,.05)*17.+cc)*.4; c=mix(R(226.,18.,54.),R(255.,58.,60.),smoothstep(-.7,.75,cc+(ci-.5)*.5));
        c=mix(c,R(255.,126.,74.),ks(.66,ci)*smoothstep(-.5,.5,cc)*.55);
        float ta=1.-smoothstep(.20,.62,ss+(ci-.5)*.42); c=mix(c,R(255.,196.,72.),ta*step(0.,cc)); c=mix(c,R(178.,216.,74.),(1.-smoothstep(.10,.36,ss+(ci-.5)*.2))*step(0.,cc)); c=mix(c,R(150.,110.,50.),(1.-smoothstep(.03,.15,ss))*step(cc,0.));
        ` + BENEK(13, .016, 'R(255.,206.,130.)', .5, .8) + PARLAK }),
      ekler: [ek((yield, birles)([{ g: sap(R, .50, 1.27, .046, .088, .20), u: 2 }, { g: (yield, yap)(R, .78, .23, .9), m: mat4(.03 * R, .84 * R, 0, .62, 1.1, 0) }]), 5, V(0, .8 * R, 0))],
      ic: (yield, boya2)({ isl: 0, desen: KESIT(f, R, oy, 1, .74, .8) + ET + `
        if(enine){ float a5=mod(an+.6283,1.25664)-.6283; vec2 k=r*vec2(sin(a5),cos(a5)); float cv=.40+.035*cos(5.*an); c=mix(c,R(240.,222.,150.),(1.-ks(.010,abs(r-cv)))*.9); c=mix(c,R(255.,246.,206.),1.-ks(cv,r));
          vec2 e=(k-vec2(0.,.205))/vec2(.082,.165); e.x*=1.+.45*e.y*-1.; c=mix(c,R(226.,186.,104.),1.-sb(1.16,length(e))); c=mix(c,R(250.,222.,150.),1.-sb(.94,length(e)));
          ${CEKIRDEK('k-vec2(0.,.215)', .043, .092, 'R(150.,84.,36.)', 'R(98.,46.,30.)')} }
        else { vec2 k=vec2(abs(q.x),q.y+.02); float ko=length(vec2(k.x*1.12,k.y-.10*k.x-.04*exp(-k.x*8.)))-.40; c=mix(c,R(236.,216.,140.),(1.-ks(.010,abs(ko)))*.9); c=mix(c,R(255.,246.,206.),1.-ks(0.,ko));
          c=mix(c,R(214.,190.,110.),(1.-ks(.014,k.x))*ks(.30,abs(q.y))*(1.-ks(.9,t))*.9);
          float cs=.955,sn=.296; vec2 z=k-vec2(.125,0.); z=vec2(cs*z.x-sn*z.y,sn*z.x+cs*z.y); vec2 e=z/vec2(.092,.225); e.x*=1.+.3*e.y; c=mix(c,R(226.,186.,104.),1.-sb(1.12,length(e))); c=mix(c,R(250.,222.,150.),1.-sb(.94,length(e)));
          ${CEKIRDEK('vec2(z.x,-z.y-.03)', .050, .105, 'R(150.,84.,36.)', 'R(98.,46.,30.)')} }` + KENAR + ISLAK(.05) }),
      dilim: (yield, function () { // yarım ay elma dilimi
        const K = .62, s = new THREE.Shape(); s.absarc(0, 0, K, PI, 2 * PI, false); s.quadraticCurveTo(.30 * K, -.34 * K, 0, -.34 * K); s.quadraticCurveTo(-.30 * K, -.34 * K, -K, 0);
        const g = levha(s, .15, .045, 22); g.translate(0, .33 * K + .02, 0);
        return { geo: g, mat: boya2({ isl: .5, desen: `vec2 q=vec2(p.x,p.y-${F(.33 * K + .02)})/${F(K)}; float r=length(q); c=mix(R(255.,250.,226.),R(255.,238.,180.),smoothstep(.4,.95,r)); c=mix(c,R(240.,216.,140.),(1.-ks(.013,abs(length((q-vec2(0.,-.40))/vec2(1.5,1.))-.17)))*.8);
          ${CEKIRDEK('(vec2(abs(q.x)-.13,q.y+.50)*mat2(.80,-.6,.6,.80))', .052, .10, 'R(170.,100.,46.)', 'R(98.,46.,30.)')} c=mix(c,R(236.,34.,60.),ks(.945,r)); ${DUZ} if(duz<.5&&r<.93) c=R(255.,238.,184.);` }) };
      })()
    };
  });

  /* ================= ARMUT ================= */
  MV.kurBol(function* () {
    const R = 1.17, oy = .20, f = '(.84+.43*exp(-ss*ss*4.6)*max(cc,0.)-.055*exp(-pow((cc-.70)/.20,2.))-.10*exp(-ss*ss*60.)*max(cc,0.)-.10*exp(-ss*ss*14.)*max(-cc,0.)+.012*cos(5.*aa)*max(-cc,0.)*ss)';
    const KENAR = `c=mix(c,R(214.,236.,120.),ks(.885,t)*.8); c=mix(c,R(142.,196.,44.),ks(.945,t));`;
    M.tanim.armut = {
      renk: '#cdea4a', renk2: '#f4fba6', r: 1.16, yuvarlak: false, eksen: V(1, 0, 0), kalin: 8, govde: (yield, govde)(f, R, oy, 42, 29),
      kabuk: (yield, boya2)({ isl: 1, desen: YON(f, R, oy) + `
        c=mix(R(150.,206.,40.),R(226.,232.,60.),smoothstep(-.9,.9,P.y+.25*w.x)); float yn=smoothstep(.25,.95,dot(w,normalize(vec3(.75,-.12,.55)))); c=mix(c,R(255.,158.,78.),yn*.80);
        c=mix(c,R(190.,150.,60.),(1.-smoothstep(.10,.30,ss))*step(0.,cc)*.75); c=mix(c,R(120.,92.,44.),(1.-smoothstep(.03,.16,ss))*step(cc,0.));
        ` + BENEK(17, .014, 'R(126.,164.,30.)', .62, .75) + PARLAK }),
      ekler: [ek((yield, birles)([{ g: sap(R, .86, 1.36, .042, .075, -.14), u: 2 }, { g: (yield, yap)(R, .74, .22, .9), m: mat4(-.02 * R, 1.04 * R, 0, .55, 1.3, 0) }]), 5, V(0, 1.0 * R, 0))],
      ic: (yield, boya2)({ isl: 0, desen: KESIT(f, R, oy, .84, 1.2, .8) + `c=mix(R(255.,255.,236.),R(250.,248.,196.),smoothstep(.2,.95,t)); c=mix(c,R(232.,226.,160.),ks(.80,hs(floor(q*46.)))*(1.-smoothstep(.30,.56,r))*.55);
        if(enine){ float a5=mod(an+.6283,1.25664)-.6283; vec2 k=r*vec2(sin(a5),cos(a5)); c=mix(c,R(226.,218.,140.),(1.-ks(.009,abs(r-.335-.03*cos(5.*an))))*.9); vec2 e=(k-vec2(0.,.17))/vec2(.070,.135); c=mix(c,R(222.,196.,110.),1.-sb(1.16,length(e))); c=mix(c,R(248.,232.,164.),1.-sb(.94,length(e)));
          ${CEKIRDEK('k-vec2(0.,.18)', .037, .078, 'R(140.,84.,40.)', 'R(84.,44.,34.)')} }
        else { vec2 k=vec2(abs(q.x),q.y+.04); float ko=length(vec2(k.x*1.05,k.y>0.?k.y*.78:k.y))-.33; c=mix(c,R(226.,218.,140.),(1.-ks(.009,abs(ko)))*.9); c=mix(c,R(222.,210.,130.),(1.-ks(.012,k.x))*step(.36,abs(q.y-.02))*(1.-ks(.9,t))*.9);
          vec2 z=k-vec2(.105,0.); z=vec2(.955*z.x-.296*z.y,.296*z.x+.955*z.y); vec2 e=z/vec2(.078,.19); c=mix(c,R(222.,196.,110.),1.-sb(1.12,length(e))); c=mix(c,R(248.,232.,164.),1.-sb(.94,length(e)));
          ${CEKIRDEK('vec2(z.x,-z.y-.03)', .043, .092, 'R(140.,84.,40.)', 'R(84.,44.,34.)')} }` + KENAR + ISLAK(.045) }),
      dilim: (yield, function () { // armut biçimli ince dilim
        const K = .54, pf = a => { const c = Math.cos(a), s = Math.abs(Math.sin(a)); return K * (.84 + .43 * Math.exp(-s * s * 4.6) * Math.max(c, 0) - .055 * Math.exp(-Math.pow((c - .7) / .2, 2))); }, g = levha(egri(pf), .13, .04); g.translate(0, -.1, 0);
        return { geo: g, mat: boya2({ isl: .4, desen: `vec2 q=vec2(p.x,p.y+.1)/${F(K)}; float cc=normalize(q+1e-5).y, ss=sqrt(1.-cc*cc); float t=length(q)/(.92+.43*exp(-ss*ss*4.6)*max(cc,0.)-.055*exp(-pow((cc-.7)/.2,2.))); c=mix(R(255.,255.,234.),R(248.,246.,184.),t); vec2 k=vec2(abs(q.x),q.y+.04);
          c=mix(c,R(222.,212.,130.),1.-ks(.016,abs(length(vec2(k.x*1.05,k.y>0.?k.y*.78:k.y))-.36))); vec2 z=k-vec2(.13,0.); z=vec2(.955*z.x-.296*z.y,.296*z.x+.955*z.y); ${CEKIRDEK('vec2(z.x,-z.y-.03)', .066, .13, 'R(190.,140.,70.)', 'R(84.,44.,34.)')} c=mix(c,R(160.,208.,50.),ks(.90,t)); ${DUZ}` }) };
      })()
    };
  });

  /* ================= ŞEFTALİ ================= */
  MV.kurBol(function* () {
    const R = 1.10, oy = 0, f = '(1.-.20*exp(-ss*ss*9.)*max(cc,0.)+.075*exp(-ss*ss*26.)*max(-cc,0.)-.135*exp(-(1.-cos(aa-1.25))*16.)*ss*(.62+.38*cc)-.06*exp(-(1.+cos(aa-1.25))*16.)*ss*(.55+.45*cc))';
    M.tanim.seftali = {
      renk: '#ff9d3c', renk2: '#ffd489', r: R, yuvarlak: true, eksen: V(0, 1, 0), kalin: 8, govde: (yield, govde)(f, R, oy, 46, 27, u => 1.25 + u - .36 * Math.sin(2 * u)), sik: () => govde(f, R, oy, 56, 27, u => 1.25 + u - .36 * Math.sin(2 * u)),
      kabuk: (yield, boya2)({ isl: .9, yum: .10, desen: YON(f, R, oy) + `
        float nn=gr(w.xz*3.+w.y*2.)*.6+gr(w.zy*6.+4.)*.4; c=mix(R(255.,168.,84.),R(255.,206.,116.),smoothstep(-.7,.8,cc)); float al=smoothstep(-.35,.85,dot(w,normalize(vec3(.86,.22,.30)))+(nn-.5)*.7); c=mix(c,R(255.,112.,122.),al*.92); float al2=smoothstep(.0,.9,dot(w,normalize(vec3(-.62,-.1,-.75)))+(nn-.5)*.6); c=mix(c,R(255.,122.,122.),al2*.85);
        c=mix(c,R(255.,222.,120.),(1.-smoothstep(.12,.42,ss))*step(0.,cc)*.8); float ka=abs(sin(aa-1.25))*max(ss,.12), ark=step(cos(aa-1.25),0.); float bo=smoothstep(-.93,-.55,cc)*smoothstep(1.,.97,cc); c=mix(c,R(240.,66.,92.),(1.-smoothstep(.0,.26,ka))*.62*bo); c=mix(c,R(176.,28.,72.),(1.-ks(.016*(.35+.65*smoothstep(-.8,.5,cc))*(1.-.35*ark),ka))*bo*.95);
        float kn=1.-max(dot(normalize(vN),normalize(-vG)),0.); c=mix(c,R(255.,226.,196.),smoothstep(.55,1.,kn)*.6);` + PARLAK }), // kadife kenar
      ekler: [ek((yield, birles)([{ g: sap(R, .70, .99, .055, .085, .05), u: 2 }, { g: (yield, yap)(R, .92, .20, .95), m: mat4(.02 * R, .84 * R, 0, .62, 1.25, 0) }, { g: (yield, yap)(R, .66, .16, .95), m: mat4(-.02 * R, .84 * R, 0, .68, -1.7, 0) }]), 5, V(0, .8 * R, 0))],
      ic: (yield, boya2)({ isl: 0, desen: KESIT(f, R, oy, 1, .85, 1.02) + `
        float tk=enine?r/(.40+.012*cos(an*2.)):length(vec2(q.x*1.12,q.y*.92)+vec2(0.,0.))/(.40+.045*pow(abs(cos(an)),14.)); float tel=.5+.5*cos(an*26.+4.*gr(vec2(an*3.+9.,2.)));
        c=mix(R(255.,196.,74.),R(255.,212.,104.),smoothstep(.5,.95,t)); float ya=1.-smoothstep(1.0,1.55+.40*tel,tk); c=mix(c,R(255.,84.,96.),ya*.95); c=mix(c,R(255.,226.,140.),ks(.86,tel)*(1.-ya)*(1.-ks(.80,t))*.35);
        c=mix(c,R(196.,34.,66.),1.-ks(1.10,tk)); vec3 ck=mix(R(150.,82.,44.),R(206.,134.,74.),1.-ks(.40,length(q-vec2(-.085,.115)))); 
        vec2 o=q*13.; float yv=abs(gr(o*vec2(1.,.55)+vec2(3.,8.))-.5); ck=mix(ck,R(112.,56.,36.),(1.-ks(.055,yv))*.85*(1.-ks(.88,tk))); ck=mix(ck,R(240.,184.,120.),(1.-sb(1.,length((q-vec2(-.15,.19))/vec2(.075,.042)))));
        c=mix(c,ck,1.-ks(1.,tk)); c=mix(c,R(255.,170.,80.),ks(.90,t)); c=mix(c,R(244.,84.,86.),ks(.95,t));` + ISLAK(.07) }),
      dilim: (yield, function () { // yarım ay şeftali dilimi
        const K = .62, s = new THREE.Shape(); s.absarc(0, 0, K, PI, 2 * PI, false); s.lineTo(.42 * K, 0); s.absarc(0, 0, .42 * K, 2 * PI, PI, true); s.lineTo(-K, 0);
        const g = levha(s, .16, .045, 22); g.translate(0, .52 * K, 0);
        return { geo: g, mat: boya2({ isl: .5, desen: `vec2 q=vec2(p.x,p.y-${F(.52 * K)})/${F(K)}; float r=length(q), an=atan(q.x,-q.y); c=mix(R(255.,186.,64.),R(255.,214.,108.),smoothstep(.5,.95,r)); c=mix(c,R(255.,82.,94.),1.-smoothstep(.40,.66+.12*cos(an*18.),r)); c=mix(c,R(250.,96.,88.),ks(.95,r)); ${DUZ}` }) };
      })()
    };
  });

  /* ================= KİVİ ================= */
  MV.kurBol(function* () {
    const R = 1.06, EX = .93, EY = 1.09, oy = 0, f = `(1./sqrt(ss*ss/${F(EX * EX)}+cc*cc/${F(EY * EY)})+.035*exp(-ss*ss*30.)*max(cc,0.))`;
    /* q2: elipsoid uzayında tam çember; öz (açık göbek) boyuna kesitte uzar */
    const KIVI = (ka) => `float rc=1./length(vec2(sin(an)/${ka}.x,cos(an)/${ka}.y)); float gk=(r-rc)/(1.-rc);
        float u1=an/6.28318; float isin=pow(.5+.5*cos(6.28318*u1*26.),2.)*.7+pow(.5+.5*cos(6.28318*u1*13.+1.),3.)*.5;
        c=mix(R(176.,226.,62.),R(112.,200.,40.),smoothstep(.02,.45,gk)); c=mix(c,R(150.,220.,58.),smoothstep(.5,1.,gk)); c=mix(c,R(222.,246.,130.),isin*(1.-smoothstep(.10,.92,gk))*.85);
        c=mix(c,R(226.,244.,150.),1.-ks(.045,gk)); c=mix(c,R(255.,253.,222.),1.-ks(-.02,gk));
        for(int k=0;k<2;k++){ float MM=k==0?10.:14., rs=k==0?.19:.37; float u=u1*MM+(k==0?.15:.6); float id=mod(floor(u),MM); float ja=hs(vec2(id,float(k)*5.+3.)); vec2 e=vec2((fract(u)-.5-(ja-.5)*.25)*6.28318/MM*r,(gk-rs-(hs(vec2(id,8.))-.5)*.07)*(1.-rc)); ${CEKIRDEK('-e', .035, .062, 'R(84.,150.,34.)', 'R(44.,28.,48.)')} }`;
    M.tanim.kivi = {
      renk: '#8ee03a', renk2: '#e2fb8a', r: 1.08, yuvarlak: true, eksen: V(0, 1, 0), kalin: 8, govde: (yield, govde)(f, R, oy, 44, 28), sik: () => govde(f, R, oy, 56, 27),
      kabuk: (yield, boya2)({ isl: .55, yum: .06, desen: YON(f, R, oy) + `
        c=mix(R(190.,116.,54.),R(234.,172.,92.),smoothstep(-.9,.5,cc)); c=mix(c,R(174.,224.,72.),smoothstep(.36,.84,cc+(gr(w.xz*9.)-.5)*.16)); c=mix(c,R(120.,72.,38.),(1.-smoothstep(.04,.13,ss))*step(cc,0.)*.9);
        for(int k=0;k<2;k++){ float NN=k==0?15.:21.; float la=asin(clamp(cc,-1.,1.)); float sat=floor((la/3.14159+.5)*NN+hs(vec2(floor(aa*3.),float(k)))*0.); float lt=((sat+.5)/NN-.5)*3.14159; float MM=max(floor(cos(lt)*NN*2.2),4.); float u=aa/6.28318*MM+hs(vec2(sat,float(k)+1.)); vec2 id=vec2(floor(u),sat+float(k)*40.);
          vec2 e=vec2((fract(u)-.5-(hs(id)-.5)*.5)*6.28318/MM*cos(lt),la-lt-(hs(id+7.)-.5)*.5/NN); e.x+=e.y*(hs(id+2.)-.5)*.9; float kl=1.-sb(1.,length(e/vec2(.0085,.055))); vec3 kr=k==0?mix(R(128.,76.,40.),R(112.,170.,48.),smoothstep(.55,.9,cc)):mix(R(246.,196.,124.),R(224.,246.,140.),smoothstep(.55,.9,cc)); c=mix(c,kr,kl*(k==0?.75:.85)); }
        float kn=1.-max(dot(normalize(vN),normalize(-vG)),0.); c=mix(c,R(255.,214.,150.),smoothstep(.62,1.,kn)*.45);` + PARLAK }),
      ekler: [ek((yield, birles)([{ g: sap(R, 1.02, 1.24, .06, .085, .03), u: 2 }, { g: (yield, yap)(R, .74, .26, .95), m: mat4(.02 * R, 1.10 * R, 0, .72, 1.2, 0) }, { g: (yield, yap)(R, .44, .16, .95), m: mat4(-.02 * R, 1.10 * R, 0, .80, -1.6, 0) }]), 5, V(0, 1.05 * R, 0))],
      ic: (yield, boya2)({ isl: 0, desen: YON(f, R, oy) + `vec3 E=vec3(${F(EX)},${F(EY)},${F(EX)}); vec3 N=normalize(vNo); if(dot(N,vec3(.137,1.,.311))<0.) N=-N; P/=E; N=normalize(N*E); float D=clamp(dot(P,N),-.85,.85); vec3 K=(P-N*dot(P,N))/sqrt(1.-D*D);
        vec3 up=normalize(vec3(0.,1.,0.)+vec3(.02,0.,.0)-N*(N.y+.02*N.x)); vec3 sg=cross(up,N); vec2 q=vec2(dot(K,sg),dot(K,up)); float r=length(q), an=atan(q.x,q.y), t=r; duz=1.; float el=smoothstep(.95,.35,abs(N.y)); vec2 oz=mix(vec2(.235),vec2(.155,.44),el);
        ${KIVI('oz')} c=mix(c,R(206.,240.,110.),ks(.905,t)); c=mix(c,R(150.,92.,48.),ks(.95,t));` + ISLAK(.07) }),
      dilim: (yield, function () { const K = .50, g = levha(egri(() => K, 40), .13, .045); return { geo: g, mat: boya2({ isl: .5, desen: `vec2 q=vec2(p.x,p.y)/${F(K)}; float r=length(q), an=atan(q.x,q.y); vec2 oz=vec2(.24); ${KIVI('oz').replace('k<2', 'k<1').replace(/0\.0350/g, '.05').replace(/0\.0620/g, '.09')} c=mix(c,R(206.,240.,110.),ks(.90,r)); c=mix(c,R(170.,108.,56.),ks(.98,r)); ${DUZ}` }) }; })()
    };
  });

  /* ================= ÜZÜM ================= */
  const UZ = { R: 1.0, r: .43, yer: [] };
  MV.kurBol(function* () {
    const rs = MV.rasgele(11), hal = (n, y, k, b) => { for (let i = 0; i < n; i++) { const a = b + i / n * 2 * PI; UZ.yer.push(V(Math.cos(a) * k + (rs() - .5) * .07, y + (rs() - .5) * .12, Math.sin(a) * k + (rs() - .5) * .07)); } };
    hal(1, .86, 0, 0); hal(5, .52, .62, .3); hal(4, .0, .50, .9); hal(3, -.48, .33, .2); hal(1, -.95, .02, 0);
    const n = UZ.yer.length, boy = i => UZ.r * (1 + .10 * ((i * 7 % 5) / 4 - .5)); UZ.boy = boy;
    const top = d => { const g0 = new THREE.IcosahedronGeometry(1, d), p = g0.attributes.position, H = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 1e4)).join(); if (!H.has(k)) { H.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(H.get(k)); } return bitir(P, P.slice(), null, I); };
    const T3 = top(3); UZ.tane = T3;
    yield; const salkim = birles(UZ.yer.map((v, i) => ({ g: T3, m: mat4(v.x, v.y, v.z, 0, 0, 0, boy(i)), u: i + .5 })));
    yield; const TANE = `c=mix(R(138.,58.,214.),R(190.,104.,255.),tn); c=mix(c,R(236.,130.,240.),ks(.35,yk)*.0+smoothstep(.1,1.,yk)*.35);`;
    /* taneler arası mürekkep: temas çizgisi + öndeki tanenin kenarı */
    const MUR = `R(43.,21.,64.)`;
    const komsu = `float d1=9.,d2=9.,dq; ` + UZ.yer.map((v, i) => `dq=length(p-vec3(${F(v.x)},${F(v.y)},${F(v.z)}))-${F(boy(i))}; if(dq<d1){d2=d1;d1=dq;}else d2=min(d2,dq);`).join('\n');
    M.tanim.uzum = {
      renk: '#a950f0', renk2: '#e3a6ff', r: 1.22, yuvarlak: false, eksen: V(0, 0, 1), kalin: 8, govde: salkim, taneler: UZ.yer,
      kabuk: (yield, boya2)({ isl: 1, desen: `float id=floor(vU.x); float tn=hs(vec2(id,3.)); float yk=normalize(vNo).y; ${TANE} ${komsu}
        float nz=max(dot(normalize(vN),normalize(-vG)),0.); float ke=1.-sqrt(1.-nz*nz); float mk=max(1.-ks(.030,d2),1.-ks(.042,ke)); c=mix(c,R(96.,30.,168.),(1.-smoothstep(.02,.20,d2))*.55); c=mix(c,${MUR},mk); isl*=1.-mk;` + PARLAK }),
      ekler: [ek((yield, birles)([{ g: sap(1, 1.10, 1.62, .055, .10, .12), u: 2 }, { g: (yield, yap)(1, .82, .36, .9), m: mat4(.02, 1.30, .02, .68, 1.15, 0) }, { g: (yield, yap)(1, .58, .27, .9), m: mat4(-.02, 1.30, .02, .72, -1.35, 0) }]), 5, V(0, 1.3, 0))],
      ic: (yield, boya2)({ isl: 0, desen: `duz=1.; ${komsu} float t=clamp(1.+d1/.43,0.,1.); c=mix(R(238.,232.,176.),R(206.,150.,236.),smoothstep(.3,.95,t)); c=mix(c,R(126.,46.,200.),ks(.90,t));` })
    };
    /* yarım tane: kubbe -y'de, kesit yüzü y=0'da (+y'ye bakar) */
    yield; (function () { const P = [], N = [], I = [], nb = 22, ne = 8; for (let i = 0; i <= ne; i++) { const a = i / ne * PI / 2; for (let j = 0; j < nb; j++) { const b = j / nb * 2 * PI, x = Math.cos(a) * Math.cos(b), y = -Math.sin(a), z = Math.cos(a) * Math.sin(b); P.push(x, y, z); N.push(x, y, z); if (i < ne) { const k = (j + 1) % nb, q = i * nb; I.push(q + j, q + k, q + nb + j, q + k, q + nb + k, q + nb + j); } } }
      const t = P.length / 3; P.push(0, 0, 0); N.push(0, 1, 0); for (let j = 0; j < nb; j++) { const b = j / nb * 2 * PI; P.push(Math.cos(b), 0, Math.sin(b)); N.push(0, 1, 0); } for (let j = 0; j < nb; j++) I.push(t, t + 1 + (j + 1) % nb, t + 1 + j); UZ.yarim = bitir(P, N, null, I); })();
    const YT = `float yk=normalize(vNo).y, tn=.6; ${TANE} if(vNo.y>.9&&p.y>-.01){ duz=1.; vec2 q=p.xz; float t=length(q); c=mix(R(244.,250.,196.),R(214.,232.,140.),smoothstep(0.,.8,t)); c=mix(c,R(232.,176.,240.),ks(.80,t)); c=mix(c,R(140.,54.,212.),ks(.90,t)); vec2 k=vec2(abs(q.x)-.20,q.y); ${CEKIRDEK('k', .10, .24, 'R(196.,196.,96.)', 'R(128.,84.,50.)')} }`;
    yield; UZ.taneMat = boya2({ isl: 1, desen: `float yk=normalize(vNo).y, tn=.6; ${TANE}` + PARLAK }); UZ.yarimMat = boya2({ isl: .9, desen: YT }); UZ.kontur = MV.kontur(6);
    /* dilim: üç taneli minik salkım */
    yield; const T2 = top(2), kc = [[-.21, .10, 0], [.21, .12, .02], [0, -.22, .06]], g = birles(kc.map((k, i) => ({ g: T2, m: mat4(k[0], k[1], k[2], 0, 0, 0, .27), u: i + .5 })).concat([{ g: supur(5, 7, t => V(.05 * t, .24 + .26 * t, 0), t => t <= 0 || t >= 1 ? 1e-3 : .035 + .02 * t, t => t <= 0 || t >= 1 ? 1e-3 : .035 + .02 * t, () => ({ x: V(1, 0, 0), y: V(0, 0, -1) })), u: 9 }, { g: yaprak(.34, .12, .9, .03), m: mat4(.02, .34, 0, .9, 1.2, 0), u: 12 }]));
    yield; const kk = `float d1=9.,d2=9.,dq; ` + kc.map(k => `dq=length(p-vec3(${k.map(F).join()}))-.27; if(dq<d1){d2=d1;d1=dq;}else d2=min(d2,dq);`).join(' ');
    M.tanim.uzum.dilim = { geo: g, mat: boya2({ isl: 1, desen: `if(vU.x>11.5){ c=mix(R(60.,176.,76.),R(160.,228.,76.),vU.y); isl=0.; } else if(vU.x>8.5){ c=R(160.,106.,58.); isl=0.; } else { float tn=.3+.3*floor(vU.x), yk=normalize(vNo).y; ${TANE} ${kk} float nz=max(dot(normalize(vN),normalize(-vG)),0.); float mk=max(1.-ks(.022,d2),1.-ks(.05,1.-sqrt(1.-nz*nz))); c=mix(c,${MUR},mk); isl*=1.-mk; }` }) };
  });

  /* ================= GÖKKUŞAĞI MEYVESİ (yıldız meyvesi) ================= */
  const GOK = `vec3 gk=gok(hu);`;
  MV.kurBol(function* () {
    /* tombul yıldız: yüzü yerel +z'ye (kameraya) bakar, bir ucu yukarıda; formüller eksen=y uzayında, p.yzx ile çevrilir */
    const R = 1.32, H = .66, oy = 0, CEV = 'p=p.yzx;', ST = '(.52+.48*pow(.5+.5*cos(5.*aa),1.2))', f = `(1./pow(pow(ss/${ST},2.15)+pow(abs(cc)/${F(H)},2.15),1./2.15))`;
    const kay = u => u - .115 * Math.sin(5 * u); // sırtlarda sık köşe
    M.tanim.yildiz = {
      renk: '#ffd63a', renk2: '#fff6b0', r: 1.26, yuvarlak: true, ozel: true, eksen: V(0, 0, 1), durus: new THREE.Euler(.12, .25, .1), kalin: 8, govde: (g => { const p = g.attributes.position, n = g.attributes.normal; for (const q of [p, n]) for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); q.setXYZ(i, z, x, y); } return yumusakN(g); })((yield, govde)(f, R, oy, 50, 24, kay)),
      kabuk: (yield, boya2)({ isl: .62, yum: .10, desen: CEV + YON(f, R, oy) + `float sr=.5+.5*cos(5.*aa); float yk=length(P.xz)/${ST}; float mk=mix(acos(clamp(cc,-1.,1.))/3.14159,cc>0.?yk*.5:1.-yk*.5,.72); float hu=.84-mk*1.62+uT*.05; ${GOK} c=gk; c=mix(c,vec3(1.,.99,.86),smoothstep(.80,1.,sr)*.34*smoothstep(.1,.5,ss)); c=mix(doy(c,1.25)*.80,c,smoothstep(.0,.28,sr));
        c=mix(c,R(150.,214.,80.),(1.-smoothstep(.06,.24,ss))*.8);
        ${'{'} float NN=9.; float la=asin(clamp(cc,-1.,1.)); float sat=floor((la/3.14159+.5)*NN); float lt=((sat+.5)/NN-.5)*3.14159; float MM=max(floor(cos(lt)*NN*2.),3.); float u=aa/6.28318*MM+hs(vec2(sat,1.)); vec2 id=vec2(floor(u),sat); vec2 e=abs(vec2((fract(u)-.5)*6.28318/MM*cos(lt),la-lt)+(vec2(hs(id),hs(id+7.))-.5)*.14); float yp=.5+.5*sin(uT*1.3+hs(id+2.)*6.28); float bo=.055*yp*step(.45,hs(id+3.)); c=mix(c,vec3(1.),1.-ks(0.,sqrt(e.x)+sqrt(e.y)-sqrt(bo+1e-5))*1.); ${'}'}` }),
      ekler: [ek((yield, birles)([{ g: sap(R, .90, 1.16, .045, .075, .05), u: 2 }, { g: (yield, yap)(R, .44, .15, .9), m: mat4(.02 * R, .97 * R, 0, .75, 1.2, 0) }, { g: (yield, yap)(R, .36, .13, .9), m: mat4(-.02 * R, .97 * R, 0, .8, -1.5, 0) }]), 5, V(0, 1 * R, 0))],
      ic: (yield, boya2)({ isl: 0, desen: CEV + YON(f, R, oy) + `vec3 N=normalize(vNo.yzx); if(dot(N,vec3(.137,1.,.311))<0.) N=-N; float D=dot(P,N); float S=length(P)/${RHO(f)}; float mm=min(abs(D)/sqrt(.64*(1.-N.y*N.y)+${F(H * H)}*N.y*N.y),.80); float kc=sqrt(1.-mm*mm); float t=sqrt(max(S*S-mm*mm,0.))/kc; duz=1.; bool enine=abs(N.y)>.55;
        vec3 up=enine?normalize(vec3(1.,0.,0.)-N*N.x):normalize(vec3(0.,1.,0.)-N*N.y), sg=cross(up,N); vec2 q=vec2(dot(P,sg),dot(P,up))/kc; float r=length(q), an=atan(q.x,q.y);
        if(!enine){ float ys=mix(1.42,.80,pow(.5+.5*cos(5.*an),1.2)); t*=mix(ys,1.,smoothstep(.25,1.,t)); } // uzunlamasına kesitte de ortada beş köşeli yıldız
        float hu=clamp((1.-t)/.60,0.,1.)*.857; ${GOK} vec3 sari=mix(R(255.,252.,214.),R(255.,232.,110.),smoothstep(.0,.36,t)); c=mix(sari,gk,ks(.40,t)); c=mix(c,vec3(1.,1.,.94),1.-ks(.018,abs(t-.40)));
        float a5=mod(an+.6283,1.25664)-.6283; vec2 k=r*vec2(sin(a5),cos(a5)); ${CEKIRDEK('enine?k-vec2(0.,.20):(k-vec2(0.,.155))*1.15', .042, .085, 'R(236.,178.,50.)', 'R(150.,88.,40.)')}` + ISLAK(.08) }),
      dilim: (yield, function () { const K = .60, st = a => .52 + .48 * Math.pow(.5 + .5 * Math.cos(5 * a), 1.2), g = levha(egri(a => K * st(a), 60), .13, .045); return { geo: g, mat: boya2({ isl: .5, desen: `vec2 q=p.xy/${F(K)}; float r=length(q), an=atan(q.x,q.y); float t=r/(.57+.49*pow(.5+.5*cos(5.*an),1.2)); float hu=clamp((1.-t)/.60,0.,1.)*.857; ${GOK} c=mix(R(255.,246.,170.),gk,ks(.40,t)); c=mix(c,vec3(1.,1.,.94),1.-ks(.03,abs(t-.40))); float a5=mod(an+.6283,1.25664)-.6283; vec2 k=r*vec2(sin(a5),cos(a5)); ${CEKIRDEK('k-vec2(0.,.20)', .05, .10, 'R(236.,178.,50.)', 'R(150.,88.,40.)')} ${DUZ}` }) }; })()
    };
  });

  MV.kurBol(function* () { for (const k of ['elma', 'armut', 'seftali', 'kivi', 'uzum', 'yildiz']) { yield; const t = M.tanim[k]; if (M.ekle) M.ekle(k, t); yield; if (t.sik) t.iri = Object.assign({}, t, { govde: t.sik(), cizgi: null }); } M.tanim.uzum.ozelKes = ozelKes; }); // iri: dev meyve için sık ağ

  /* ---------- modül: gökkuşağı akışı, yıldız meyvesinin hâlesi, saçılan üzüm taneleri ---------- */
  const COK = 48, TN = []; let havuz = 0, tam, tamK, yar, yarK, hale; const mx = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = V(), vb = V(), vc = V(), YY = V(0, 1, 0);
  for (let i = 0; i < COK; i++) TN.push({ var: false, yarim: false, p: V(), v: V(), q: new THREE.Quaternion(), e: V(0, 0, 1), w: 0, r: .4, t: 0 });
  function tane() { const t = TN[havuz]; havuz = (havuz + 1) % COK; t.var = true; t.t = 0; return t; }
  const G = () => Math.abs((MV.kesme && +MV.kesme.G) || 9);
  /* kesme.js üzümü düzlemle kesmek yerine bunu çağırır: (meyve, yx, yy) kesiş yönü (dünya, birim). Salkım tanelere ayrılıp saçılır; kesiş çizgisindeki taneler ikiye bölünür. */
  function ozelKes(m, yx, yy) {
    m.grup.updateWorldMatrix(true, false); const W = m.grup.matrixWorld, ol = W.getMaxScaleOnAxis(), nx = -yy, ny = yx, R = MV.rnd; let bol = 0;
    for (let i = 0; i < UZ.yer.length; i++) {
      va.copy(UZ.yer[i]).applyMatrix4(W); const ox = va.x - m.x, oy = va.y - m.y, d = ox * nx + oy * ny, yan = d >= 0 ? 1 : -1, r = UZ.boy(i) * ol, u = Math.hypot(ox, oy) || 1;
      const ikiye = Math.abs(d) < r * .5 && bol < 3; if (ikiye) bol++;
      for (let k = ikiye ? -1 : 1; k <= 1; k += 2) {
        const s = ikiye ? k : yan, t = tane(), h = 1.8 + 2.0 * R(); t.yarim = ikiye; t.r = r; t.p.copy(va); t.p.z = MV.kis(va.z, -.9, .9); if (ikiye) { t.p.x += nx * s * .12; t.p.y += ny * s * .12; }
        t.v.set((m.vx || 0) * .5 + nx * s * 2.0 + ox / u * h, (m.vy || 0) * .35 + ny * s * 2.0 + oy / u * h + 1.4 + 1.4 * R(), (R() - .5) * .8);
        vb.set(-nx * s, -ny * s, .95).normalize(); t.q.setFromUnitVectors(YY, vb); t.e.set((R() - .5), (R() - .5), 1).normalize(); t.w = (R() - .5) * 5;
      }
    }
  }
  MV.uzumTaneleri = TN;
  MV.ekle({
    ad: 'meyve2', sira: 32,
    kur(ctx) {
      const k = (g, m) => { const o = new THREE.InstancedMesh(g, m, COK); o.count = 0; o.frustumCulled = false; ctx.sahne.add(o); return o; };
      tam = k(UZ.tane, UZ.taneMat); tamK = k(UZ.tane, UZ.kontur); yar = k(UZ.yarim, UZ.yarimMat); yarK = k(UZ.yarim, UZ.kontur);
      /* hâle: meyvenin arkasında tek dörtgen; yumuşak ışık, soluk gökkuşağı halkası, ağır dönen pırıltılar */
      hale = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: zaman, uG: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform float uT,uG; ${MV.GLSL} ${GOKF}
        void main(){ float r=length(vU), an=atan(vU.y,vU.x); float is=pow(max(0.,1.-r),1.5)*.95; float hu=.857*(1.-clamp((r-.58)/.34,0.,1.)); ${GOK} float ha=smoothstep(.58,.68,r)*(1.-smoothstep(.80,.92,r)); vec3 c=mix(vec3(1.,.99,.84),mix(gk,vec3(1.),.35),ha*.9); float a=max(is,ha*.42);
          for(int i=0;i<7;i++){ float f=float(i); float b=f*.8976+uT*.22, k=.74+.10*sin(f*2.4+uT*.5); vec2 e=abs(vU-vec2(cos(b),sin(b))*k); float bo=.085*(.35+.65*(.5+.5*sin(uT*1.6+f*2.1))); float y=1.-ks(0.,sqrt(e.x)+sqrt(e.y)-sqrt(bo)); c=mix(c,vec3(1.,1.,.96),y); a=max(a,y); }
          gl_FragColor=vec4(c,a*uG);
          #include <colorspace_fragment>
        }` })); hale.visible = false; hale.renderOrder = -1; ctx.sahne.add(hale);
    },
    guncelle(dt, t) {
      zaman.value = t % 4000; let a = 0, b = 0; const g = G() * 1.7, alt = MV.alan.y0 - 1.2;
      for (let i = 0; i < COK; i++) {
        const o = TN[i]; if (!o.var) continue; o.t += dt; o.v.y -= g * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < alt && o.v.y < 0) { o.var = false; continue; }
        const s = o.r * (1 + .22 * Math.exp(-o.t * 7) * Math.cos(o.t * 26)); vc.set(s, s, s); // saçılırken jöle gibi titrer
        if (o.yarim) { qb.setFromAxisAngle(o.e, o.w * o.t); qa.copy(qb).multiply(o.q); mx.compose(o.p, qa, vc); yar.setMatrixAt(b, mx); yarK.setMatrixAt(b++, mx); }
        else { qa.identity(); mx.compose(o.p, qa, vc); tam.setMatrixAt(a, mx); tamK.setMatrixAt(a++, mx); }
      }
      if (a || tam.count) { tam.count = tamK.count = a; tam.instanceMatrix.needsUpdate = tamK.instanceMatrix.needsUpdate = true; }
      if (b || yar.count) { yar.count = yarK.count = b; yar.instanceMatrix.needsUpdate = yarK.instanceMatrix.needsUpdate = true; }
      let y = null; const L = MV.kesme && MV.kesme.canli; if (L) for (let i = 0; i < L.length; i++) if (L[i].tur === 'yildiz' && !L[i].dev) { y = L[i]; break; }
      hale.visible = !!y; if (y) { hale.position.set(y.grup.position.x, y.grup.position.y, y.grup.position.z - 1.7); hale.scale.setScalar(y.r * 1.95); }
    }
  });
})();
