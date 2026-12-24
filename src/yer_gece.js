/* Gece: parlak mor-mavi gök, gülümseyen uykulu ay, usul yıldızlar, ağır kayan yıldız, ışıldayan mantarlar ve fener çiçekleri, süzülen sıcak ışık topları. 14 çizim çağrısı. Sahibi: gece ajanı.
   Gök, tepe, çimen ve gökkuşağı ortak çerçeveden (arkaplan.js) gelir; burada yalnız gecenin süsleri var. */
(function () {
  'use strict';
  const PI = Math.PI, H = s => { const n = parseInt(s, 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const v4 = (a, b, c, d) => new THREE.Vector4(a || 0, b || 0, c || 0, d || 0);
  const kendi = { uAy: { value: v4(4, 2, 1.7, 0) }, uYol: { value: v4(0, 0, 0, 0) }, uIsil: { value: 0 }, uDar: { value: 1 } };
  // uAy: ayın yeri ve yarıçapı | uYol: kayan yıldızın yeri, yönü, görünürlüğü | uIsil: mantarların ışıltısı (yavrular yedikçe parlar)
  let U = null; const rnd = MV.rasgele(41);
  const BASL = `precision highp float; uniform vec4 uAlan,uAy,uYol,uKus; uniform float uT,uUfuk,uOy,uSevinc,uK,uKusB,uKusG,uIsil,uDar; uniform vec2 uKay;\n`;
  const TITRE = 'float dit(){ return (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }\n';
  const gerec = (v, f, ek) => new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: BASL + v, fragmentShader: BASL + TITRE + f, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, ek)); // renkler örtmeyle çarpılmış: hem örten hem ışıyan parça tek malzemede; transparent:false kalmalı (meyvelerden önce çizilsin)
  const ag = (g, m, sira) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = sira; o.matrixAutoUpdate = false; return o; };
  const geo = (d, I) => { const g = new THREE.BufferGeometry(); for (const a in d) g.setAttribute(a, new THREE.Float32BufferAttribute(d[a][0], d[a][1])); g.setIndex(I); return g; };
  function kareler() { const P = [], A = [], B = [], I = []; return { ekle(tur, a, b) { const n = P.length / 3; for (let j = 0; j < 4; j++) { P.push(j % 2 ? 1 : -1, j > 1 ? 1 : -1, tur); A.push(...a); B.push(...b); } I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }, geo: () => geo({ position: [P, 3], aA: [A, 4], aB: [B, 4] }, I) }; }

  /* ---------- gök süsleri: yıldızlar, kayan yıldız, ay ---------- */
  function gok() {
    const K = kareler();
    for (let i = 0, n = 0; n < 74 && i < 400; i++) { const x = -1.04 + 2.08 * ((i * .7549 + .11) % 1), y = .10 + .90 * ((i * .5698 + .37) % 1); if (rnd() > .35 + y * .7) continue; n++; const iri = rnd() < .24; K.ekle(1, [x, y, iri ? .15 + .10 * rnd() : .045 + .04 * rnd(), rnd() * 6.28], [iri ? 1 : 0, .35 + .5 * rnd(), rnd(), 0]); }
    K.ekle(2, [0, 0, 1, 0], [0, 0, 0, 0]); K.ekle(0, [0, 0, 1, 0], [0, 0, 0, 0]);
    return ag(K.geo(), gerec(`attribute vec4 aA,aB; varying vec2 vU,vW; varying vec4 vB; varying float vN;
      void main(){ float n=position.z; vec2 m,k; vB=aB; vN=n; vU=position.xy;
        if(n<.5){ m=uAy.xy+uKay*.06; k=position.xy*uAy.z*2.5; vU*=2.5; }
        else if(n<1.5){ m=vec2(aA.x*uAlan.x*.5,uUfuk+aA.y*(uAlan.w-uUfuk))+uKay*.05; float g=.5+.5*sin(uT*aB.y+aA.w); vB.w=mix(.42,1.,g); k=position.xy*aA.z*(1.+aB.x*.35)*mix(.86,1.1,g)*uDar; vec2 u=m-uAy.xy; vB.w*=smoothstep(1.05,1.5,length(u)/uAy.z); }
        else { float c=cos(uYol.z),s=sin(uYol.z); k=vec2(position.x*2.1-1.7,position.y*.42)*uDar; vU=k/uDar; k=vec2(k.x*c-k.y*s,k.x*s+k.y*c); m=uYol.xy; if(uYol.w<.002) k*=0.; }
        vW=m+k; vec4 q=projectionMatrix*viewMatrix*vec4(vW,0.,1.); gl_Position=vec4(q.xy,q.w*.9998,q.w); }`, `
      varying vec2 vU,vW; varying vec4 vB; varying float vN;
      float cz(float d,float k){ float w=fwidth(d)*.9+.004; return smoothstep(k+w,k-w,d); }
      float kusak(vec2 w){ vec2 q=w-uKus.xy-uKay*.12; q.x/=uKusB; float b=(uKus.z-length(q))/uKus.w; if(b<0.||b>7.) return 0.;           // gökkuşağı ayın ve yıldızların ÖNÜNDE kalsın
        float s=clamp((1.-atan(max(q.y,0.),q.x)/3.14159265-.03)/.94,0.,1.), p=uK*7.-floor(b); return smoothstep(0.,.022,p*1.03-s)*step(.0001,p)*uKusG*smoothstep(0.,.25,b)*smoothstep(7.,6.75,b); }
      vec4 ay(){ float r=length(vU), h=max(0.,1.-max(0.,r-.9)/1.6); return vec4(vec3(1.,.84,.70)*h*h*h*.30,h*h*h*.16); }                       // ayın yumuşak ışıması (ayın kendisi 3B: ayKur)
      void main(){ vec4 o; if(vN<.5){ o=ay(); if(o.a<.002&&o.r<.002) discard; }
        else if(vN<1.5){ vec2 p=abs(vU); float d=vB.x>.5?pow(p.x,.58)+pow(p.y,.58):length(p)*1.25; float w=fwidth(d)+.05; float a=smoothstep(1.,1.-w-.12,d)*vB.w*mix(.72,.95,vB.x); vec3 c=mix(vec3(1.,.97,.86),vec3(.90,.94,1.),vB.z); float h=max(0.,1.-length(vU)); o=vec4(c*a,a)+vec4(c,0.)*h*h*.16*vB.w; }
        else { float t=clamp(-vU.x/3.2,0.,1.), en=.13*(1.-t)*(1.-t)+.012; float a=smoothstep(en,en*.25,abs(vU.y))*step(vU.x,.02)*(1.-t)*(1.-t)*.72; vec3 c=mix(vec3(1.,.95,.74),vec3(.95,.72,1.),t*1.4);
          float q=atan(vU.x,vU.y)+uT*.6, s=1.256637; q=mod(q+s*.5,s)-s*.5; float r=length(vU), y=dot(vec2(r*cos(q)-.27,abs(r*sin(q))),vec2(.443,.896)); float yl=smoothstep(.030,.010,y); // yuvarlak uçlu beş köşeli yıldız
          vec2 tz=vec2(vU.x*3.2+uT*1.4,vU.y*9.); vec2 ti=floor(tz); tz=fract(tz)-.5; float tr=fract(sin(dot(ti,vec2(12.7,78.2)))*437.5); a+=smoothstep(.22,.05,length(tz-vec2(tr-.5,0.)*.4))*step(.62,tr)*step(abs(ti.y+.5),1.)*step(vU.x,-.3)*(1.-t)*.55; // kuyruktaki tozlar
          float h=exp(-r*r*14.)*.5; // yumuşak beş köşeli yıldız
          o=vec4(c*a,a); o=mix(o,vec4(1.,.97,.80,1.),yl); o.rgb+=vec3(1.,.86,.62)*h*(1.-yl)*.8; o*=uYol.w; }
        o*=1.-.93*kusak(vW)*(vN>1.5?0.:1.); gl_FragColor=vec4(o.rgb+dit()*o.a,o.a); }`), -99.5);
  }

  /* ---------- çayırdaki ışıklar: uzak küçük mantarlar, mantar ışığı, süzülen ışık topları ---------- */
  function isiklar() {
    const K = kareler();
    [[-.93, 1.30, .30], [-.80, .78, .36], [-.52, 1.42, .26], [-.20, 1.10, .30], [-.13, 1.22, .22], [.17, 1.44, .25], [.42, 1.20, .31], [.49, 1.08, .22], [.86, 1.36, .27], [.95, .92, .36]].forEach((a, i) => K.ekle(1, [a[0], a[1], a[2], i * 1.7], [i % 2, 0, 0, 0]));
    BITKI.forEach((b, i) => { if (b.isik) K.ekle(2, [b.x, b.k, b.isik, i * 1.3], [b.renk ? 1 : 0, b.iy, b.ix || 0, 0]); });
    for (let i = 0; i < 24; i++) { const yan = i % 3 === 0, x = yan ? (i % 2 ? 1 : -1) * (.80 + .18 * rnd()) : -.95 + 1.9 * ((i * .618 + .2) % 1), y = yan ? 2.6 + 3.4 * rnd() : .95 + 2.1 * rnd(); K.ekle(3, [x, y, .15 + .12 * rnd(), rnd() * 6.28], [.5 + .5 * rnd(), .6 + .6 * rnd(), rnd(), 0]); }
    return ag(K.geo(), gerec(`attribute vec4 aA,aB; varying vec2 vU; varying vec4 vB; varying float vN;
      void main(){ float n=position.z; vN=n; vB=aB; vU=position.xy; vec2 m,k; float y0=uAlan.z;
        if(n<1.5){ m=vec2(aA.x*uAlan.x*.5,y0+aA.y*uOy)+uKay*.7; vU.y=position.y*.5+.5; k=vec2(position.x,vU.y*2.)*aA.z*.62; k.x+=k.y*.06*sin(uT*.9+aA.w); vB.w=.5+.5*sin(uT*.8+aA.w); }
        else if(n<2.5){ m=vec2(aA.x*uAlan.x*.5+(aA.y+aB.z)*min(1.,uAlan.x/16.),y0-.1+aB.y*uOy)+uKay; k=position.xy*aA.z*mix(1.,smoothstep(11.6,14.6,uAlan.x),step(.9,abs(aA.x))); vB.w=(.80+.20*sin(uT*.8+aA.w))*(1.+.7*uIsil); }
        else { float t=uT*.16*aB.x, f=aA.w; m=vec2(aA.x*uAlan.x*.5,y0+aA.y*uOy); m+=vec2(sin(t+f)*.9+.35*sin(t*2.7+f*3.),.42*sin(t*1.6+f*2.)+.16*sin(t*3.7+f)); m.y+=uSevinc*(.7+.9*aB.z)*(1.+.3*sin(uT*.7+f)); m+=uKay*.8;
          float g=.5+.5*sin(uT*.75*aB.y+f*5.); vB.w=mix(.30,1.,smoothstep(.05,.75,g))*(1.+.35*uSevinc); vB.w*=smoothstep(1.15,1.75,length(m-uAy.xy)/uAy.z); k=position.xy*aA.z*3.*mix(.9,1.06,g); }
        vec4 q=projectionMatrix*viewMatrix*vec4(m+k,0.,1.); gl_Position=vec4(q.xy,q.w*.9996,q.w); }`, `
      varying vec2 vU; varying vec4 vB; varying float vN;
      float cz(float d,float k){ float w=fwidth(d)*.9+.004; return smoothstep(k+w,k-w,d); }
      void main(){ vec4 o; float r=length(vU);
        if(vN<1.5){ vec2 p=vec2(vU.x,vU.y*2.); vec3 a=vB.x>.5?vec3(.60,1.,.95):vec3(1.,.72,.86), b=vB.x>.5?vec3(.36,.82,.90):vec3(.93,.52,.76);        // uzak mantar: mürekkepsiz, yumuşak
          float s=cz(abs(p.x)-.02*sin(p.y*3.),.17+.08*smoothstep(.6,0.,p.y))*step(p.y,1.)*smoothstep(0.,.25,p.y); vec2 c=p-vec2(0.,.92); float e=length(c/vec2(.78,c.y>0.?.80:.17)); float k=cz(e,1.);
          vec3 kr=mix(b,a,cz(length(c-vec2(-.18,.20)),.62)); kr=mix(kr,vec3(1.,1.,.95),max(cz(length(c-vec2(-.28,.42)),.12),max(cz(length(c-vec2(.24,.30)),.15),cz(length(c-vec2(-.02,.10)),.08)))*.85);
          o=vec4(mix(vec3(.80,.80,1.),vec3(1.,.97,.86),smoothstep(.1,.9,p.y))*s,s); o=mix(o,vec4(kr,1.),k); float h=max(0.,1.-length((p-vec2(0.,.9))/vec2(1.,1.1))); o.rgb+=a*h*.22*(1.-o.a)*(.6+.4*vB.w); }
        else if(vN<2.5){ float h=max(0.,1.-r); h*=h; vec3 c=vB.x>.5?vec3(.55,1.,.95):vec3(1.,.80,.72); o=vec4(c*h*.46,h*.12)*vB.w; }
        else { float h=max(0.,1.-r); float i=smoothstep(.33,.12,r); float a=clamp(h*h*.62+i*.62,0.,.95)*min(vB.w,1.3); vec3 c=mix(vec3(1.,.78,.36),vec3(1.,.97,.74),i); o=vec4(c*a,a*mix(.55,.92,i)); }
        gl_FragColor=vec4(o.rgb+dit()*o.a,o.a); }`), -90);
  }

  /* ---------- 3B parçalar: oyunun boyası + mürekkep çizgisi ---------- */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), YUZ = `
    float cz(float d,float k){ float w=length(vec2(dFdx(d),dFdy(d)))*.8+.002; return 1.-smoothstep(k-w,k+w,d); }
    float goz(vec2 e,vec2 b,float a,float sev,float yn,float kl,inout vec3 c,inout float z,vec3 mr){                                        // e: göz ortasına göre yer (göz ~ .15 x .20), a açıklık, sev sevinç (^ ^), b bakış
      a*=1.-sev; vec2 y=e/vec2(.150,.205); float el=length(y), kp=.205*(a*2.05-1.)+.05*(1.-y.x*y.x), ac=smoothstep(.08,.22,a);
      float alt=-.205+.060*(1.-y.x*y.x)*1.6, go=cz(el,1.)*(1.-smoothstep(-.012,.012,e.y-kp))*smoothstep(-.012,.012,e.y-alt)*ac;
      vec3 g=mix(R(48.,24.,92.),R(134.,84.,200.),smoothstep(.02,-.17,e.y-b.y*.03)); vec2 h=e-b*.030;
      g=mix(g,vec3(1.),max(cz(length(h-vec2(-.045,.068)),.056),max(cz(length(h-vec2(.052,-.060)),.028),cz(length(h-vec2(-.050,-.075)),.014)))); c=mix(c,g,go); z=max(z,go);
      float eb=mix(-1.,1.,smoothstep(.35,.65,sev)), xx=e.x/.135, eg=eb*.120*(1.-xx*xx)-eb*.050-e.y, kc=cz(length(vec2(max(abs(e.x)-.135,0.),eg/sqrt(1.+3.2*xx*xx*eb*eb))),kl)*(1.-ac);
      c=mix(c,mr,kc); z=max(z,kc); return kc; }
    float gulus(vec2 m,float r,float kl){ float xx=m.x/r, eg=-r*.72*(1.-xx*xx)-m.y; return cz(length(vec2(max(abs(m.x)-r,0.),eg/sqrt(1.+2.07*xx*xx))),kl); }\n`;
  /* parçaları tek ağda birleştirir: [{g, m: Matrix4, renk, bayrak}] → uv.x'e bayrak*2 eklenir (desen bununla ayırır) */
  function birles(L) { const P = [], N = [], T = [], C = [], I = [], v = V3(), M3 = new THREE.Matrix3(); for (const o of L) { const g = o.g, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, b = P.length / 3, c = new THREE.Color(o.renk || '#ffffff'), x = g.index; if (o.m) M3.getNormalMatrix(o.m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.m) v.applyMatrix4(o.m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (o.m) v.applyMatrix3(M3).normalize(); N.push(v.x, v.y, v.z); T.push(t.getX(i) + (o.bayrak || 0) * 2, t.getY(i)); C.push(c.r, c.g, c.b); } for (let i = 0; i < x.count; i++) I.push(b + x.getX(i)); }
    const g = geo({ position: [P, 3], normal: [N, 3], uv: [T, 2], color: [C, 3] }, I); return g; }
  const torna = (P, n) => new THREE.LatheGeometry(P.map(a => new THREE.Vector2(a[0], a[1])), n);
  const cogul = (g, m, n, k, grup) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); MV.konturEkle(o, k).frustumCulled = false; grup.add(o); return o; };
  const uI = kendi.uIsil;

  /* ---------- mantarlar: şapka ve sap ayrı çoğaltma; şapka sapın hareketini gecikerek izler ---------- */
  // x: ekran payı (-1..1), k: birim kayma, b: boy, tur 0 mantar 1 fener çiçeği, yuz: yüzü var; isik: hale yarıçapı, iy: halenin yüksekliği
  const BITKI = [
    { tur: 1, x: -1, k: .02, b: 2.75, yon: 1, isik: 1.5, iy: 2.0, ix: .74 }, { tur: 0, x: -1, k: 1.12, b: .92, renk: 1, isik: 1.1, iy: .85 },
    { tur: 0, x: -.44, k: -.05, b: 1.36, renk: 0, yuz: 1, isik: 1.9, iy: 1.6 }, { tur: 0, x: -.44, k: 1.12, b: .96, renk: 1, isik: 1.1, iy: .9 },
    { tur: 0, x: .42, k: .10, b: 1.26, renk: 1, yuz: 1, isik: 1.8, iy: 1.5 }, { tur: 0, x: .42, k: -1.06, b: .92, renk: 0, isik: 1.05, iy: .85 },
    { tur: 0, x: 1, k: -1.06, b: 1.0, renk: 0, isik: 1.2, iy: .9 }, { tur: 1, x: 1, k: .02, b: 2.60, yon: -1, isik: 1.5, iy: 1.85, ix: -.72 }
  ];
  const MAN = BITKI.filter(b => b.tur === 0), FEN = BITKI.filter(b => b.tur === 1), M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EU = new THREE.Euler(), VA = V3(), VB = V3(), RC = new THREE.Color();
  let sapka, sap, dal, can;
  async function bitkiKur(grup) {
    const n = MV.pc ? 30 : 20, P = [[0, -.02], [.16, -.035], [.34, -.075], [.455, -.115], [.505, -.10], [.525, -.045]]; for (let i = 1; i <= (MV.pc ? 11 : 8); i++) { const q = i / (MV.pc ? 11 : 8) * PI / 2; P.push([i === (MV.pc ? 11 : 8) ? 0 : .525 * Math.pow(Math.cos(q), .92), -.045 + .445 * Math.sin(q)]); }
    sapka = cogul(torna(P, n), MV.boya({ isl: .75, u: { uI }, bas: YUZ, desen: `
      float r=length(p.xz); vec3 ko=c; vec3 k=normalize(vec3(p.x,(p.y+.045)*1.18,p.z)); c=mix(ko*vec3(.86,.74,.90),ko,smoothstep(-.05,.22,p.y));
      float be=9.; be=min(be,length(k-vec3(-.10,.62,.778))-.235); be=min(be,length(k-vec3(-.70,.36,.617))-.165); be=min(be,length(k-vec3(.56,.44,.702))-.180); be=min(be,length(k-vec3(.25,.20,.947))-.095); be=min(be,length(k-vec3(-.33,.17,.929))-.105); be=min(be,length(k-vec3(.40,.88,.25))-.17); be=min(be,length(k-vec3(-.50,.83,.24))-.13); be=min(be,length(k-vec3(.93,.22,.29))-.13); be=min(be,length(k-vec3(0.,.55,-.835))-.24);
      float bn=1.-ks(0.,be); c=mix(c,R(255.,249.,222.),bn*step(-.04,p.y)); duz=max(duz,bn*(.35+.4*uI)*step(-.04,p.y));
      float al=1.-ks(-.088,p.y+.02*step(.50,r)); float at=atan(p.z,p.x)*9./3.14159; float yv=smoothstep(.30,.46,abs(fract(at)-.5));                       // altı: sıcak ışık + ince yapraklar
      c=mix(c,mix(R(255.,240.,150.),R(255.,206.,112.),yv*.7),al); duz=max(duz,al*.9); isl*=1.-al; c=min(c*(1.+.16*uI),1.);` }), MAN.length, 6, grup); await MV.yer.nefes();
    const S = [[0, 0], [.20, 0], [.225, .08], [.205, .22], [.172, .40], [.150, .58], [.158, .70], [.10, .74], [0, .74]];
    sap = cogul(torna(S, MV.pc ? 22 : 14), MV.boya({ isl: .25, u: { uI }, bas: YUZ, desen: `
      vec3 d=c; c=mix(R(226.,214.,255.),R(255.,248.,218.),smoothstep(.05,.42,p.y)); c=mix(c,R(255.,226.,140.),smoothstep(.56,.72,p.y)*.8); duz=max(duz,smoothstep(.60,.70,p.y)*.7);
      if(d.b>.5&&p.z>0.){ vec3 mr=R(74.,40.,110.); vec2 q=vec2(atan(p.x,p.z)*.215,(p.y-.462)*1.02)/.40; float z=0.;                                        // sapta minik yüz
        for(int i=0;i<2;i++){ float yn=i==0?-1.:1.; vec2 y=(q-vec2(yn*.50,-.19))/vec2(.13,.085); c=mix(c,R(255.,150.,170.),.70*exp(-dot(y,y)*1.2)); goz((q-vec2(yn*.285,.03))/.92,vec2(0.,.6),d.r,d.g,yn,.034,c,z,mr); }
        float ag=gulus(q-vec2(0.,-.19),.095,.030); c=mix(c,mr,ag); duz=max(duz,max(z,ag)); }` }), MAN.length, 6, grup); await MV.yer.nefes();
    MAN.forEach((b, i) => { sapka.setColorAt(i, RC.set(b.renk ? '#46dfe2' : '#ff74ae')); sap.setColorAt(i, RC.setRGB(1, 0, b.yuz ? 1 : 0)); b.s = b.sv = b.t = b.tv = b.c = b.cv = b.e = b.ev = b.sev = 0; b.kirp = 1.5 + 3 * rnd(); b.faz = rnd() * 6.28; });
    /* fener çiçeği: kıvrık sap + yapraklar, ucunda sallanan çan */
    const eg = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(.02, .25, 0), V3(.045, .50, 0), V3(.085, .72, 0), V3(.165, .83, 0), V3(.245, .80, 0), V3(.270, .745, 0)]), yap = (x, y, d, l, t) => ({ g: new THREE.SphereGeometry(1, 12, 8), bayrak: 0, renk: '#6fe0a0', m: new THREE.Matrix4().compose(V3(x + Math.cos(d) * l * .5, y + Math.sin(d) * l * .5, t), QQ.setFromEuler(EU.set(.5, 0, d)).clone(), V3(l * .5, l * .17, .022)) });
    const mD = MV.boya({ isl: .3, desen: 'c=mix(c*vec3(.55,.78,.86),c,smoothstep(.05,.6,p.y));' }); mD.vertexColors = true;
    dal = cogul(birles([{ g: new THREE.TubeGeometry(eg, MV.pc ? 30 : 20, .021, 8, false), renk: '#58cf98' }, yap(.03, .20, .75, .20, .01), yap(.02, .13, PI - .55, .17, .01)]), mD, FEN.length, 6, grup); await MV.yer.nefes();
    const pr = [[0, .02], [.085, -.005], [.150, -.07], [.185, -.17], [.205, -.28], [.250, -.37], [.300, -.42], [.285, -.43], [.225, -.37], [.180, -.27], [.14, -.14], [0, -.08]], nc = MV.pc ? 30 : 24, cg = torna(pr.slice().reverse(), nc), po = cg.attributes.position;
    for (let i = 0; i < po.count; i++) { const y = po.getY(i), a = Math.atan2(po.getZ(i), po.getX(i)), k = MV.yum(-.24, -.43, y), w = Math.cos(a * 6); po.setY(i, y - .035 * k * w); po.setX(i, po.getX(i) * (1 + .07 * k * w)); po.setZ(i, po.getZ(i) * (1 + .07 * k * w)); } cg.computeVertexNormals();
    can = cogul(birles([{ g: cg }, { g: new THREE.SphereGeometry(.082, 14, 10), bayrak: 1, m: new THREE.Matrix4().makeTranslation(0, -.40, 0) }, { g: new THREE.SphereGeometry(.10, 14, 8), bayrak: 2, m: new THREE.Matrix4().makeScale(1, .55, 1).setPosition(0, .03, 0) }]), MV.boya({ isl: .7, u: { uI }, desen: `
      if(vU.x>3.5) c=R(88.,214.,150.); else if(vU.x>1.5){ c=R(255.,244.,170.); duz=1.; }
      else { float ic=step(dot(vNo.xz,p.xz),0.)*step(p.y,-.05); c=mix(R(255.,222.,120.),R(255.,122.,170.),smoothstep(-.42,-.08,p.y)); float a=atan(p.z,p.x)*6./6.28318; c=mix(c,R(255.,238.,190.),smoothstep(.40,.47,abs(fract(a)-.5))*.55*smoothstep(-.02,-.2,p.y));
        c=mix(c,R(255.,226.,110.),ic); duz=max(ic,.25+.35*uI*smoothstep(-.1,-.4,p.y)); }` }), FEN.length, 6, grup);
    FEN.forEach(b => { b.a = b.av = b.t = b.tv = 0; b.faz = rnd() * 6.28; });
  }
  const yay = (o, a, v, hedef, k, c, dt) => { o[v] += ((hedef - o[a]) * k - o[v] * c) * dt; o[a] += o[v] * dt; }; // yaylı izleme: taşar, yerleşir
  function bitkiYurut(dt, T, sv) {
    const al = MV.ctx && alan; if (!al || !can) return; dt = Math.min(dt, 1 / 30); const cz = MV.ctx.kamera.position.z, z = 1.15, f = 1 - z / cz, en = Math.min(1, al.w / 16), dar = MV.yum(11.6, 14.6, al.w), oy = MV.kar(1, U.uOy.value, .6), kx = U.uKay.value.x, y0 = al.y0 - .16 + U.uKay.value.y;
    MAN.forEach((b, i) => {
      const kn = Math.abs(b.x) > .9 ? MV.kar(.7, 1, dar) : 1, L = b.b * oy * kn, x = b.wx = b.x * al.w * .5 + b.k * en; b.wy = y0 + L * (b.yuz ? 1.05 : .8); b.wr = L * (b.yuz ? .72 : .55);
      const uz = b.yuz ? 1.45 : 1, u = b.yuz ? 1.42 : 1, kp = b.yuz ? 1.12 : 1; const dans = sv * Math.sin(T * 6.2 + (b.x < 0 ? 0 : PI)); yay(b, 's', 'sv', sv * .07 * Math.sin(T * 12.4) + .012 * Math.sin(T * 1.7 + b.faz), 190, 11, dt); yay(b, 't', 'tv', .035 * Math.sin(T * .95 + b.faz) + dans * .13, 90, 8, dt); yay(b, 'c', 'cv', b.s * 1.2, 120, 7, dt); yay(b, 'e', 'ev', b.t * 1.5, 60, 5.5, dt);
      const sq = MV.kis(1 + b.s, .62, 1.35), gen = 1 / Math.sqrt(sq), cq = MV.kis(1 + b.c, .7, 1.3), cg = 1 / Math.sqrt(cq);
      M4.compose(VA.set((x + kx) * f, y0 * f, z), QQ.setFromEuler(EU.set(.10, 0, -b.t)), VB.set(L * gen * u, L * sq * uz, L * gen * u)); sap.setMatrixAt(i, M4);
      M5.compose(VA.set(0, .715, 0), QQ.setFromEuler(EU.set(.02, b.faz * .12, -(b.e - b.t) - (i % 2 ? .07 : -.07))), VB.set(cg / gen / u * kp, cq / sq / uz * kp, cg / gen / u * kp)); M4.multiply(M5); sapka.setMatrixAt(i, M4);
      if (b.yuz) { b.kirp -= dt; if (b.kirp < 0) b.kirp = 2.5 + 3.5 * rnd(); b.sev -= dt; const kr = b.kirp < .2 ? Math.abs(b.kirp - .1) / .1 : 1, hs = b.sev > 0 || sv > .5 ? 1 : 0; b.hs = MV.yak(b.hs || 0, hs, 12, dt); sap.setColorAt(i, RC.setRGB(kr, b.hs, 1)); sap.instanceColor.needsUpdate = true; }
    });
    FEN.forEach((b, i) => {
      const L = b.b * oy * Math.max(.001, dar), x = b.x * al.w * .5 + b.k + kx, y = b.yon > 0 ? 0 : PI; const ot = b.t; yay(b, 't', 'tv', .022 * Math.sin(T * .8 + b.faz) + sv * .05 * Math.sin(T * 6.2 + b.faz), 60, 6, dt);
      M4.compose(VA.set(x * f, y0 * f, z), QQ.setFromEuler(EU.set(0, y, 0)), VB.set(L, L, L)); M5.makeRotationZ(-b.t); M4.multiply(M5); dal.setMatrixAt(i, M4);
      if (dt > 0) yay(b, 'a', 'av', -b.t * 1.4 - (b.t - ot) / dt * .5 + .05 * Math.sin(T * 1.3 + b.faz), 26, 1.5, dt); VA.set(.270, .735, 0).applyMatrix4(M4); b.wx = VA.x / f; b.wy = (VA.y - .45 * L / 2.7) / f; b.wr = .5;
      const o = L / 2.7 * 1.15; M4.compose(VA, QQ.setFromEuler(EU.set(.12, 0, MV.kis(b.a, -1, 1))), VB.set(o, o, o)); can.setMatrixAt(i, M4);
    });
    sapka.instanceMatrix.needsUpdate = sap.instanceMatrix.needsUpdate = dal.instanceMatrix.needsUpdate = can.instanceMatrix.needsUpdate = true;
  }
  function durt(x, g) { if (!can) return; MAN.forEach(b => { const u = (b.wx || 0) - x, k = g * Math.exp(-Math.abs(u) * .30); b.sv -= 2.6 * k; b.tv += (u < 0 ? -1 : 1) * 1.1 * k; }); FEN.forEach(b => { const u = (b.wx || 0) - x, k = g * Math.exp(-Math.abs(u) * .22); b.av += (u < 0 ? -1 : 1) * 2.6 * k; }); }
  function dokun(e) { if (!can) return; const ces = e.faz === 'bas' ? 1 : .35; for (const b of BITKI) { const u = Math.hypot(e.x - b.wx, e.y - b.wy); if (u > b.wr + .25 || (b.dk || 0) > performance.now()) continue; b.dk = performance.now() + 260; if (b.tur) b.av += MV.kis((e.x - e.px) * 6, -4, 4) + (e.faz === 'bas' ? 4 : 0); else { b.sv -= 5.5 * ces; b.tv += MV.kis((e.x - e.px) * 3, -2.5, 2.5); b.sev = 1.4; } K.isil = 1; } } // Feza dokununca zıplar, ışıldar

  /* ---------- ay: gerçek küre, yanaklar, minik burun, çukurlar; başında ponponlu uyku başlığı ---------- */
  const uAyB = { uG: { value: new THREE.Vector4(1, 1, 0, 0) }, uY: { value: new THREE.Vector4(0, 0, 0, 0) } }; let ayG, bas, kulah;
  const CUK = [[.62, .50, .60, .17], [.86, .10, .50, .10], [-.72, -.42, .55, .15], [-.86, .28, .42, .12], [.40, -.66, .64, .11], [.70, .42, -.57, .3]].map(c => { const l = Math.hypot(c[0], c[1], c[2]); return [c[0] / l, c[1] / l, c[2] / l, c[3]]; });
  function ayKur(grup) {
    ayG = new THREE.Group(); const g = new THREE.SphereGeometry(1, MV.pc ? 64 : 44, MV.pc ? 48 : 32), p = g.attributes.position, v = V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let r = 1; for (const c of CUK) { const d = Math.hypot(v.x - c[0], v.y - c[1], v.z - c[2]) / c[3]; r += -.024 * (1 - MV.yum(.55, 1, d)) + .012 * Math.exp(-Math.pow((d - 1.1) / .25, 2)); }
      for (const y of [-1, 1]) { const d = Math.hypot(v.x - y * .50, v.y + .16, v.z - .85) / .30; r += .055 * Math.exp(-d * d); } const b = Math.hypot(v.x, v.y + .045, v.z - 1) / .085; r += .055 * Math.exp(-b * b); p.setXYZ(i, v.x * r * 1.03, v.y * r * .97, v.z * r); }
    g.computeVertexNormals(); { const n = g.attributes.normal, W = MV.pc ? 65 : 45; for (let i = 0; i < p.count; i += W) { const j = i + W - 1; v.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z); } } // dikiş yeri düz
    bas = new THREE.Mesh(g, MV.boya({ yum: .10, isl: .45, ortam: false, u: uAyB, bas: YUZ, desen: `
      c=R(255.,246.,200.); duz=.34; float cu=9.; ${CUK.map(c => `cu=min(cu,length(normalize(p)-vec3(${c.slice(0, 3).map(a => a.toFixed(3)).join(',')}))-${(c[3] * .86).toFixed(3)});`).join('')} c=mix(c,R(250.,212.,150.),(1.-ks(0.,cu))*.8);
      if(p.z>0.){ vec3 mr=R(92.,52.,132.); vec2 q=p.xy-vec2(0.,.03); float z=0.;
        for(int i=0;i<2;i++){ float yn=i==0?-1.:1.; vec2 y=(q-vec2(yn*.52,-.17))/vec2(.17,.115); c=mix(c,R(255.,140.,150.),.62*exp(-dot(y,y)*1.25)); goz(q-vec2(yn*.315,.085),uG.zw,i==0?uG.x:uG.y,uY.x,yn,.026,c,z,mr); }
        float es=uY.w, ac=uY.z; vec2 m=q-vec2(0.,-.20); float ka=gulus(m,.130+.03*uY.y,.022)*(1.-smoothstep(.05,.2,max(es,ac)));
        if(max(es,ac)>.05){ vec2 b=vec2(.175,.215*ac); float D=es>ac?length((m-vec2(0.,-.075))/vec2(.085+.03*es,.02+.125*es)):max(length(m/b),1.+m.y*9.); D=(D-1.)*(es>ac?.10:.13); float di=cz(D,.022), ic=cz(D,-.012);   // sevinçli ağız ya da esneme
          vec3 a=mix(R(150.,42.,92.),R(255.,128.,146.),cz(length((m-vec2(0.,es>ac?-.19*es:-.22*ac))/vec2(.11,.085)),1.)); c=mix(c,mr,di*smoothstep(.05,.2,max(es,ac))); c=mix(c,a,ic*smoothstep(.05,.2,max(es,ac))); z=max(z,di); }
        c=mix(c,mr,ka); duz=max(duz,max(z,ka)); isl*=1.-duz; }` })); bas.renderOrder = -98.5; MV.konturEkle(bas, 10, { renk: '#4a2b78', geri: .12 });
    /* başlık: eğri boyunca halkalar; eğri her karede yaydan hesaplanır (kumaş gibi savrulur) */
    const N = 12, M = MV.pc ? 20 : 14, pg = new THREE.SphereGeometry(.17, 14, 10), hg = new THREE.TorusGeometry(.70, .115, 8, MV.pc ? 30 : 22), hn = hg.attributes.position.count, pn = pg.attributes.position.count, top = (N + 1) * (M + 1) + hn + pn, Po = new Float32Array(top * 3), No = new Float32Array(top * 3), Dn = new Float32Array(top * 3), Uv = [], I = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) Uv.push(j / M, i / N); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    let o = (N + 1) * (M + 1); for (let i = 0; i < hn; i++) { v.fromBufferAttribute(hg.attributes.position, i); const k = (o + i) * 3; Po[k] = v.x; Po[k + 1] = v.z; Po[k + 2] = -v.y; v.fromBufferAttribute(hg.attributes.normal, i); No[k] = v.x; No[k + 1] = v.z; No[k + 2] = -v.y; Dn[k] = v.x * .6; Dn[k + 1] = v.z * .6; Dn[k + 2] = -v.y * .6; Uv.push(3, 0); } for (let i = 0; i < hg.index.count; i++) I.push(o + hg.index.getX(i));
    const po = o + hn; for (let i = 0; i < pn; i++) { v.fromBufferAttribute(pg.attributes.normal, i); const k = (po + i) * 3; No[k] = v.x; No[k + 1] = v.y; No[k + 2] = v.z; Dn[k] = v.x * .5; Dn[k + 1] = v.y * .5; Dn[k + 2] = v.z * .5; Uv.push(5, 0); } for (let i = 0; i < pg.index.count; i++) I.push(po + pg.index.getX(i));
    const kg = new THREE.BufferGeometry(), at = (a, n) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; }; kg.setAttribute('position', at(Po, 3)); kg.setAttribute('normal', at(No, 3)); kg.setAttribute('dn', at(Dn, 3)); kg.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); const ix = new THREE.BufferAttribute(new Uint16Array(I), 1); ix.setUsage(THREE.DynamicDrawUsage); kg.setIndex(ix);
    kulah = new THREE.Mesh(kg, MV.boya({ yum: .08, isl: .25, ortam: false, desen: `if(vU.x>1.5){ c=R(255.,246.,232.); } else { float s=abs(fract(vU.y*4.2+.1)-.5); c=mix(R(255.,112.,160.),R(255.,176.,204.),ks(.25,s)); }` })); kulah.renderOrder = -98.5; kulah.frustumCulled = false; MV.konturEkle(kulah, 10, { renk: '#4a2b78' }).frustumCulled = false; kulah.position.set(.05, .70, -.04); kulah.rotation.set(-.10, 0, -.16);
    kulah.egri = function (sal, one) { // sal: yana savrulma, one: ileri-geri
      let x = 0, y = 0, z = 0; const l = 1.42 / N; for (let i = 0; i <= N; i++) { const t = i / N, a = -(.02 + 2.75 * Math.pow(t, 1.75)) + sal * t * t, r = .685 * Math.pow(1 - t, .85) + .075; const c = Math.cos(a), s = Math.sin(a), yk = .55 * (1 - t);
        for (let j = 0; j <= M; j++) { const q = j / M * 2 * PI, cx = Math.cos(q), cz = Math.sin(q), k = (i * (M + 1) + j) * 3; Po[k] = x + cx * r * c; Po[k + 1] = y + cx * r * s; Po[k + 2] = z + cz * r; let nx = cx * c - yk * s, ny = cx * s + yk * c, nz = cz; const b = Math.hypot(nx, ny, nz); nx /= b; ny /= b; nz /= b; No[k] = nx; No[k + 1] = ny; No[k + 2] = nz; Dn[k] = nx * .6; Dn[k + 1] = ny * .6; Dn[k + 2] = nz * .6; }
        x -= s * l; y += c * l; z += one * t * l; }
      const G = pg.attributes.position; for (let i = 0; i < pn; i++) { const k = (po + i) * 3; Po[k] = G.getX(i) + x; Po[k + 1] = G.getY(i) + y; Po[k + 2] = G.getZ(i) + z; } kg.attributes.position.needsUpdate = kg.attributes.normal.needsUpdate = kg.attributes.dn.needsUpdate = true; };
    kulah.egri(0, 0); ayG.add(bas, kulah); grup.add(ayG);
  }

  /* ---------- ayın hâli ve kayan yıldız ---------- */
  const K = { men: 1, ax: 2, ay: 0, mx: 4, my: 0, mr: 1.3, hx: 4, hy: 0, hr: 1.3, mod: '', olc: 0, olcT: 0, ilk: 1, ar: 1.3, kirp: 3, goz: 8, kt: 9, gt: 9, sevH: 0, yil: 7, yt: 99, sure: 4.2, x0: 0, y0: 0, dx: 0, dy: 0, par: 0, px: 0, py: 0, isil: 0, esne: 13, et: 99, ry: 0, ryv: 0, rx: 0, rxv: 0, rz: 0, rzv: 0, q: 0, qv: 0, sal: 0, salv: 0, one: 0, onev: 0, ex: 0, sev: 0, ag: 0 };
  let alan = null, simdi = false;
  function yildizKaydir() { if (!alan || K.yt < K.sure) return; const y = rnd() < .5 ? 1 : -1, uf = U.uUfuk.value, h = alan.y1 - uf; K.yt = 0; K.x0 = -y * alan.w * (.40 + .08 * rnd()); K.y0 = uf + h * (.76 + .08 * rnd()); K.dx = y * Math.min(alan.w * .52, 8.6); K.dy = -h * (.10 + .08 * rnd()); }
  /* menüde ve son ekranda ayın yeri: düğmelerin, harflerin, puanın gerçek kutuları ölçülür (transform'dan etkilenmeyen offset ölçüsü), yüzün ve başlığın açıkta kaldığı en iyi boşluk seçilir; sığmazsa ay biraz küçülür */
  function yerBul(ad) {
    const e = document.querySelector('#arayuz .ek.' + ad); if (!e || !alan) return; const L = [], uf = U.uUfuk.value;
    e.querySelectorAll('.dg,.hf,.rekor,.sonpuan,.sonyildiz').forEach(q => { let w = q.offsetWidth, h = q.offsetHeight, x = 0, y = 0; if (!w || !h || getComputedStyle(q).display === 'none') return; for (let o = q; o; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; }
      const p = q.classList.contains('yeni') ? .24 : q.classList.contains('dg') ? .05 : 0, a = MV.dunya(x - w * p, y - h * p), b = MV.dunya(x + w * (1 + p), y + h * (1 + p)); L.push([a.x, b.y, b.x, a.y]); }); if (!L.length) return;
    const ort = (x0, y0, x1, y1) => { let t = 0; for (const k of L) { const w = Math.min(x1, k[2]) - Math.max(x0, k[0]), h = Math.min(y1, k[3]) - Math.max(y0, k[1]); if (w > 0 && h > 0) t += w * h; } return t / ((x1 - x0) * (y1 - y0)); };
    let iyi = 1e9; for (const s of [1, .88, .77, .67, .58]) { const r = K.ar * s, sag = alan.w * .5 - r * 1.32, alt = uf + 1.62 * U.uOy.value + r * .62, ust = (MV.guvenli ? MV.guvenli.ust : alan.y1) - r * 1.95;
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 24; j++) { const x = sag - (2 * sag) * i / 14, y = alt + (ust - alt) * j / 24; if (ust < alt) continue;
        const c = ort(x - r * .98, y - r * .98, x + r * .98, y + r * .75) * 60 + ort(x - r * .8, y + r * .75, x + r * 1.25, y + r * 1.85) * 9 + (1 - s) * 3 + (sag - x) * .16 + Math.abs(y - K.ay) * .10; if (c < iyi) { iyi = c; K.hx = x; K.hy = y; K.hr = r; } } }
  }
  const kapan = (t, s) => t > s ? 0 : Math.min(MV.yum(0, s * .28, t), 1 - MV.yum(s * .60, s, t)); // 0 açık, 1 kapalı
  const TANIM = {
    palet: {
      oyun: { gokUst: '6258dc', gokOrta: '8c80f2', gokUfuk: 'f2bdf4', gunes: 'ffe6c4', dag1: '9086ec', dag1s: 'c0aaf6', dag2: '7390ea', dag2s: 'a6b8f8', tepe: '62a8de', tepes: '96cdf0', cayir: '8fe0c8', cayirs: '55b4b6',
        agac: '6a93dc', agacs: '5078c8', bulut: 'efe4ff', buluto: 'd3c2fb', bulutg: 'b09cf0', cim: 'bccdf4', yuz: '6a55b0', kusIz: 'e6dcff', cicek: 'fff6cf', ciceks: 'ffe09a', gun: [.28, .30, .22, .03, 0] },
      menu: { gokUfuk: 'ffc6e6' }, dev: { gokUst: '6f5ade', gokOrta: 'a487f4', gokUfuk: 'ffcbd8', cayir: 'a2e8c0' },
      kutlama: { gokUst: '7a5ee2', gokOrta: 'c08cf2', gokUfuk: 'ffc8c0', dag1: 'a988ea', dag1s: 'e0b0ee', dag2: '8c90ec', dag2s: 'c4b4f6', cayir: 'aeeabc', cayirs: '66bcae' },
      yuz: 'uykulu', yuzHep: true, kus: 1.08, kusHale: .5, hale: .55, ortam: 'ffffff', golge: ['1d1a52', .42], perde: ['ffe9a0', 'c9a6ff', '8c80f2', '6258dc']
    },
    async kur(ctx, grup) {
      const ort = MV.arkaplan.u; U = Object.assign({}, kendi); for (const a of ['uAlan', 'uT', 'uKay', 'uKus', 'uKusB', 'uK', 'uKusG', 'uSevinc', 'uUfuk', 'uOy', 'uDalga', 'uParmak']) U[a] = ort[a];
      grup.add(gok(), isiklar()); await MV.yer.nefes(); ayKur(grup); await MV.yer.nefes(); await bitkiKur(grup);
      MV.on('kap', e => { if (simdi) { K.isil = Math.min(1, K.isil + .5); durt(e.x, .35); } }); MV.on('zipla', e => { if (simdi) durt(e.x, e.guc || .6); });
      MV.on('kes', e => { if (simdi) { K.par = Math.max(K.par, .9); K.px = e.x; K.py = e.y; } }); MV.on('seri', e => { if (!simdi) return; K.sevH = 2.2; K.isil = 1; K.qv += 2.2; durt(e.x, .5); if (e.n >= 4) yildizKaydir(); });
      MV.on('devBitti', () => { K.sevH = 3; K.isil = 1; K.qv += 3; if (simdi) durt(0, 1); }); MV.on('parmak', e => { if (!simdi || e.faz === 'birak') return; K.par = 1.2; K.px = e.x; K.py = e.y; dokun(e); if (e.faz === 'bas' && Math.hypot(e.x - kendi.uAy.value.x, e.y - kendi.uAy.value.y) < K.ar) { K.sevH = 1.6; K.qv += 2.6; K.salv += 5; } });
      MV.on('yer', e => { simdi = e.yer === 'gece'; });
      if (alan) this.boyut(alan);
    },
    guncelle(dt, t) {
      const g = Math.min(MV.ctx.dtGercek, 1 / 30), a = kendi.uAy.value, y = kendi.uYol.value, G = uAyB.uG.value, F = uAyB.uY.value, T = U.uT.value, m = MV.durum.mod, sv = U.uSevinc.value > .75 ? 1 : 0; simdi = true; MV.yer.R('cim').set(.88, 1, 1.42); // ön çim gecenin mavi-yeşiline dönsün
      const me = m === 'menu' || m === 'son' ? 1 : m === 'durdu' ? K.men : 0; if (dt === 0 && !K.basladi) { K.men = me; } K.basladi = 1; K.men = MV.yak(K.men, me, 1.1, g);
      if (m !== K.mod) { K.mod = m; K.olc = 0; K.olcT = 0; } if (me && K.olc < 3 && m !== 'durdu' && (K.olcT += g) > [0, .4, 1.6][K.olc]) { K.olc++; yerBul(m); if (K.men < .05 || K.ilk) { K.mx = K.hx; K.my = K.hy; K.mr = K.hr; K.ilk = 0; } } // ekran açılınca ve yerleşince ölç
      K.mx = MV.yak(K.mx, K.hx, 1.6, g); K.my = MV.yak(K.my, K.hy, 1.6, g); K.mr = MV.yak(K.mr, K.hr, 1.6, g);
      // göz: çoğu zaman kocaman açık; ara sıra kısa kırpma, seyrek tek göz kırpma ve uykulu bir esneme
      if ((K.kirp -= dt) < 0) { K.kirp = 3 + 3 * rnd(); if (K.gt > 1.5) K.kt = 0; } if ((K.goz -= dt) < 0) { K.goz = 12 + 7 * rnd(); if (K.kt > 1 && K.et > 4) K.gt = 0; } if ((K.esne -= dt) < 0) { K.esne = 26 + 10 * rnd(); if (K.sevH < 0 && !sv) K.et = 0; } K.kt += dt; K.gt += dt; K.et += dt;
      const b = kapan(K.kt, .30), w = kapan(K.gt, .95), es = kapan(K.et, 2.6); const ek = MV.yum(0, .30, es); G.x = 1 - Math.max(b, ek); G.y = 1 - Math.max(b, w, ek); K.sevH -= dt; const sh = K.sevH > 0 || sv ? 1 : 0; K.sev = MV.yak(K.sev, sh, 9, g); K.ag = MV.yak(K.ag, sh, 11, g); F.set(K.sev, Math.max(K.sev, w), K.ag, es * (1 - K.sev));
      // kayan yıldız
      if ((K.yil -= dt) < 0) { yildizKaydir(); K.yil = 17 + 8 * rnd(); } K.yt += dt; const k = K.yt / K.sure;
      if (k < 1) { const s = .06 * alan.h; y.x = K.x0 + K.dx * k; y.y = K.y0 + K.dy * k + s * 4 * k * (1 - k) * .5; y.z = Math.atan2(K.dy + s * 2 * (1 - 2 * k), K.dx); y.w = Math.min(MV.yum(0, .14, k), 1 - MV.yum(.72, 1, k)); } else y.w = 0;
      // bakış: kayan yıldız, yoksa parmak ya da kesilen meyve, yoksa aşağıdaki yavrular
      let hx = -2.2 + 1.2 * Math.sin(T * .23), hy = -.8; K.par -= g; if (y.w > .2) { hx = y.x - a.x; hy = y.y - a.y; } else if (K.par > 0) { hx = K.px - a.x; hy = K.py - a.y; } const l = Math.max(2.2, Math.hypot(hx, hy)); hx /= l; hy /= l; G.z = MV.yak(G.z, hx, 5, g); G.w = MV.yak(G.w, hy, 5, g);
      yay(K, 'ry', 'ryv', hx * .34, 42, 8.5, g); yay(K, 'rx', 'rxv', -hy * .20 - es * .26, 42, 8.5, g); yay(K, 'rz', 'rzv', .06 * Math.sin(T * .6) - hx * .06 + sv * .16 * Math.sin(T * 6.2), 36, 6, g); yay(K, 'q', 'qv', sv * .045 * Math.sin(T * 12.4) + es * .05, 170, 10, g);
      const bx = K.ax + (K.mx - K.ax) * K.men, by = K.ay + (K.my - K.ay) * K.men + .07 * Math.sin(T * .8) + sv * .10 * Math.abs(Math.sin(T * 6.2)), f = 1 + 14 / MV.ctx.kamera.position.z, r = K.ar + (K.mr - K.ar) * K.men, sq = MV.kis(1 + K.q, .8, 1.25);
      const ivme = K.ryv * .9 - K.rzv * 1.3 - (bx - K.ex) / Math.max(g, .004) * .25; K.ex = bx; yay(K, 'sal', 'salv', MV.kis(ivme, -.9, .9) + .07 * Math.sin(T * 1.1) - K.qv * .10, 30, 3.4, g); yay(K, 'one', 'onev', MV.kis(K.rxv * .5, -.4, .4) + .12, 30, 4, g);
      a.set(bx, by, r, 0); if (ayG) { ayG.position.set((bx + U.uKay.value.x * .10) * f, (by + U.uKay.value.y * .10) * f, -14); ayG.scale.set(r * f / Math.sqrt(sq), r * f * sq, r * f / Math.sqrt(sq)); ayG.rotation.set(K.rx, K.ry - .10, K.rz); kulah.egri(MV.kis(K.sal, -1.1, 1.1), K.one); }
      K.isil = MV.yak(K.isil, 0, 1.3, g); uI.value = MV.yak(uI.value, Math.max(K.isil, .16 + .12 * Math.sin(T * .9)), 6, g); bitkiYurut(g, T, sv);
    },
    boyut(a) { // ay sağ kenarda, meyvelerin uğramadığı yerde: yüzü hep görünür; menüde/sonda boş yere geçer (yerBul)
      alan = a; if (!U) return; const uf = U.uUfuk.value, r = K.ar = Math.min(1.30, a.w * .098), y = uf + 1.18 * U.uOy.value + r * .78; kendi.uDar.value = Math.min(1, a.w / 14);
      K.ax = K.hx = K.mx = a.w * .5 - r * 1.32; K.ay = K.hy = K.my = y + Math.min(1.15, a.h * .09); K.hr = K.mr = r; K.ex = K.ax; K.olc = K.olcT = 0; K.ilk = 1;
    }
  };
  MV.yer.ekle('gece', TANIM);
})();
