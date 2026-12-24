/* Arka plan ve yerler. Ortak çerçeve: gökyüzü + gökkuşağı (ilerleme), bulutlar + yıldızlar, tepeler, zemin, ön çim + çiçekler = 5 çizim çağrısı; yer kendi süsüne en çok ~7 ekler. Sahibi: yer ajanı.
   Dinler: mod, gokkusagi, kap, kes, seri, devBitti, parmak, yerSec, zipla {x, guc} (isteğe bağlı). Yayar: yer {yer}. Dışa: MV.yer, MV.arkaplan.salla(x, guc), MV.arkaplan.u.

   === YENİ YER NASIL EKLENİR (src/yer_<ad>.js; klasik betik, dosya yüklenirken yalnız MV.yer.ekle çağır, bütün kurulum kur'da) ===
   MV.yer.ekle('kumsal', {
     palet: {
       oyun: { gokUst:'7acdf8', … , gun:[x, y, güç, genişlik, daire] },   // renk yuvaları aşağıda (YUVA); yazılmayan kır'dan gelir
       menu: {…}, dev: {…}, kutlama: {…},                                 // yalnız FARKLAR; yazılmayan bu yerin `oyun`undan gelir. Aralarında yumuşak geçilir
       kat: { uzak:true, orta:true, tepe:true, agac:true, cicek:true },   // ortak tepe katmanları, ağaçlar, yerdeki minik çiçekler: istemediğini false yap (kısa yol: tepe:false hepsini, zemin:false ortak zemini kapatır)
       cim: true, bulut: true,                                            // ön çim/çiçek, ortak bulutlar
       yuz: 'gulen'|'uykulu', yuzHep: false,                              // bulut yüzü (yuzHep: oyunda da görünsün)
       kus: 1, kusHale: 0,                                                // gökkuşağı örtmesi (1'i geçebilir) ve çevresindeki ışıma (gece ~.5)
       hale: .45, ortam: 'ffffff', golge: ['0f4233', .42],                // meyve arkası aydınlık · meyve+dinozora ortam ışığı çarpanı · dinozor yer gölgesi rengi, gücü
       perde: ['renk','renk','renk','renk']                               // bu yere gelirken geçen dalganın renkleri (önden arkaya)
     },
     async kur(ctx, grup) { … },   // grup'a ekle. Ağır parçalar arasında `await MV.yer.nefes()` (ekran donmasın). Malzemeleri burada yarat. Bir kez çalışır
     guncelle(dt, t) { … },        // yalnız yer görünürken. Gerçek süre MV.ctx.dtGercek
     boyut(alan) { … }             // kurulunca, her seçilişte ve ekran değişince
   });
   Renk yuvaları (sRGB, 6 hane): gokUst gokOrta gokUfuk gunes(ışıma) | dag1 dag1s(pus) = uzak | dag2 dag2s = orta | tepe tepes = yakın tepe | cayir cayirs = ZEMİN üst/alt | agac agacs | bulut buluto bulutg (açık/orta/gölge)
     | cim (ön çime çarpan) | yuz (bulut yüzü çizgisi) kusIz (dolmamış gökkuşağı izi) | cicek ciceks (yerdeki minik çiçekler) | cizgi (ağaç ve tepe çizgisi; yazılmazsa agacs'tan koyulaşır). gun: x -1..1, y 0 ufuk..1 tepe; daire 1 = güneş/ay yuvarlağı görünür.
   Çizim sırası (renderOrder): gök -100, bulut -99, tepeler -98, [-97: tepe ile zemin arası: deniz, buz…], zemin -96, [-95..-30: zeminin üstü], hale -20, meyve/dinozor 0, ön çim 5, [6: en ön, alçak].
   Yardımcılar: MV.yer.gerec(vertex, fragment, ek) → ortak uniformları (uR[], uAlan, uT, uUfuk, uOy, uKay, uSevinc, uDalga[4], uParmak…) hazır malzeme; GLSL'de `dit()` bant kırıcı. Renk DOĞRUDAN sRGB yazılır.
     MV.yer.ag(geo, mat, sira), MV.yer.geo({ad:[dizi, boy]}, dizin), MV.yer.u, MV.yer.R(ad) (yuvanın o anki rengi, Vector3, canlı), MV.yer.zeminY(x) (zemin sırtının dünya y'si, z=0 düzleminde), MV.yer.salla(x, güç).
     Ortak yerleşim (köşe gölgelendiricisinde): vec2 p=vec2(x, uAlan.z+y*uOy)+uKay*kat; → uAlan=(w,h,y0,y1), y ekranın dibinden ölçülür; kat: uzak .2, zemin .7, ön 1. Derinlik: gl_Position=vec4(q.xy,q.w*.9997,q.w).
   ARKADAKİ HER ŞEY transparent:false kalsın (saydamlık için blending: THREE.CustomBlending yeter), yoksa meyvelerin ÜSTÜNE çizilir. Ufuk uUfuk, zemin sırtı ~y0+1.9*uOy; dinozorların durduğu yer her yerde aynı. */
(function () {
  'use strict';
  const PI = Math.PI, H = s => { const n = parseInt(s, 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  /* ---------- hava: her satır bir renk yuvası (sRGB, elle seçildi) ---------- */
  const YUVA = ['gokUst', 'gokOrta', 'gokUfuk', 'gunes', 'dag1', 'dag1s', 'dag2', 'dag2s', 'tepe', 'tepes', 'cayir', 'cayirs', 'agac', 'agacs', 'bulut', 'buluto', 'bulutg', 'cim', 'yuz', 'kusIz', 'cicek', 'ciceks', 'cizgi'], NR = YUVA.length;
  const HAVA = { // gun: [x (-1..1), y (0 ufuk..1 tepe), ışıma gücü, ışıma genişliği, daire]
    sabah: { r: '86cdf5 b4e2fa fdf0dc fff3cf c3cdf2 dde4f6 a9dbe0 d0eedf b0e6b4 cdf0c0 b9ec90 8fd876 9ad9a4 7cc79a ffffff eef3ff cfdcf6 ffffff', g: [-.62, .30, .75, .030, 0] },
    gunduz: { r: '7acdf8 a9dffa e4f5fc fff7d8 b9d0f0 d3e4f5 a6dadb c5ebdd a9e2b0 c4edb8 b4e986 8bd572 9adba8 80cb9c ffffff ecf6ff c8def6 ffffff', g: [-1.0, 1.0, .75, .030, 0] },
    altin: { r: '8cc6f8 f3e0f0 ffdf9c ffd58a c9c8ea e8dfe6 b4dbc6 e0ecc4 bfe39c dcedaa d0ea78 a3d666 a6d48c 86bf82 fffdf2 fff1d2 ecd3cf fff4d6', g: [-.55, .95, .95, .020, 0] },
    batim: { r: '93aef4 e3bbec ffc6a0 ffc98a cbb0e8 f1c4dc bfb4e0 f3cbd2 b5cfae ecd5b0 c6df86 9acb74 a2c49c 84ad92 fff6ee ffdfe2 e8b7dc ffeedd', g: [.30, .17, .62, .030, 1] }
  };
  const DORT = ['menu', 'oyun', 'dev', 'kutlama'], KAT = ['uzak', 'orta', 'tepe', 'agac', 'cayir', 'cicek'], KIRHAVA = { menu: 'sabah', oyun: 'gunduz', dev: 'altin', kutlama: 'batim' }, KIR = {};
  for (const m of DORT) { const h = HAVA[KIRHAVA[m]], o = { gun: h.g, yuz: '736bad', kusIz: 'ffffff' }; h.r.split(' ').forEach((r, i) => { o[YUVA[i]] = r; }); KIR[m] = o; }
  const coz = o => { const e = Object.assign({}, o); e.cicek = e.cicek || e.bulut; e.ciceks = e.ciceks || e.buluto; if (!e.cizgi) { const a = H(e.agacs), m = H('2b1540'); e.cizgi = a.map((x, i) => Math.round((x * .46 + m[i] * .54) * 255).toString(16).padStart(2, '0')).join(''); } return { r: YUVA.map(a => H(e[a])), g: e.gun }; };
  function havalar(p) { const t = Object.assign({}, KIR.oyun, p.oyun), s = {}; for (const m of DORT) s[m] = coz(p.kir ? KIR[m] : Object.assign({}, t, p[m])); s.son = s.kutlama; return s; }
  /* ---------- yer defteri ---------- */
  const YER = {}, ILK = { // yer dosyası gelene (ya da bozuk çıkana) kadar başlangıç renkleri
    kir: { kir: 1, perde: ['ffe27a', 'b4ea62', '7cd35e', '4bb054'] },
    kumsal: { oyun: { gokUst: '4fc3f7', gokOrta: '9be4fb', gokUfuk: 'e6fbf4', dag1: '9fdcea', dag1s: 'c9f0ee', cayir: 'ffe9b0', cayirs: 'f7cf86', cim: 'ffffff' }, kutlama: { gokUst: '8fa5f5', gokOrta: 'ffb8d0', gokUfuk: 'ffd39a', cayir: 'ffdca8', cayirs: 'f3b487', gun: [.3, .17, .62, .03, 1] }, kat: { orta: false, tepe: false, agac: false, cicek: false }, cim: false, golge: ['7a4a2a', .34], perde: ['fff3b0', 'ffd36b', '6fe0e6', '35b8e0'] },
    kar: { oyun: { gokUst: '86c5f7', gokOrta: 'bfe3fc', gokUfuk: 'f3f6ff', dag1: 'b9cdf0', dag1s: 'dfe9fb', dag2: 'c3dcf5', dag2s: 'e6f2fd', tepe: 'd9ebfa', tepes: 'f2f9ff', cayir: 'ffffff', cayirs: 'cfe4f8', agac: '7fc0b4', agacs: '5fa39f' }, kutlama: { gokUst: '7f9df2', gokOrta: 'd9b8f2', gokUfuk: 'ffd0dc', cayir: 'fff4fb', cayirs: 'dcd0f5' }, kat: { cicek: false }, cim: false, golge: ['4a62a8', .30], perde: ['ffffff', 'd6ecff', 'a9d3fb', '7fb2f2'] },
    gece: { oyun: { gokUst: '2b2a72', gokOrta: '4a45a0', gokUfuk: '8d78cf', gunes: 'cfd6ff', dag1: '5a55ab', dag1s: '7a6fc4', dag2: '46549c', dag2s: '5f6fb8', tepe: '3a5f93', tepes: '4f7fa8', cayir: '3f8f8c', cayirs: '2c6b78', agac: '2f5688', agacs: '27477a', bulut: 'b9b4ee', buluto: '9a94dc', bulutg: '7f78c8', cim: '7f9fd6', yuz: '4a3f8f', kusIz: 'c9c4ff', gun: [.62, .72, .55, .05, 1] }, kutlama: { gokUst: '3a2f86', gokOrta: '7a55b8', gokUfuk: 'd88fc8' }, yuz: 'uykulu', yuzHep: true, kus: 1.05, kusHale: .5, hale: .30, ortam: 'e6e8ff', golge: ['140f3a', .45], perde: ['fff0a8', '9d8cf0', '5b50b8', '2f2a78'] }
  };
  const R = []; for (let i = 0; i < NR; i++) R.push(new THREE.Vector3());
  const v4 = (a, b, c, d) => new THREE.Vector4(a || 0, b || 0, c || 0, d || 0);
  const u = { // bütün parçalar aynı değerleri paylaşır
    uR: { value: R }, uAlan: { value: v4(16, 12, -6, 6) }, uT: { value: 0 }, uKay: { value: new THREE.Vector2() }, uGun: { value: v4() }, uGun2: { value: new THREE.Vector2() },
    uKus: { value: v4() }, uKusB: { value: 1 }, uK: { value: 0 }, uKusG: { value: 1 }, uParlak: { value: v4(-9, 0, 0, 0) }, uBas: { value: 0 }, uSevinc: { value: 0 }, uGul: { value: 0 }, uKat: { value: [1, 1, 1, 1, 1, 1] }, uBulV: { value: 1 }, uYuz: { value: 1 }, uKusH: { value: 0 }, uUfuk: { value: -2.8 }, uOy: { value: 1 },
    uDalga: { value: [v4(0, 99), v4(0, 99), v4(0, 99), v4(0, 99)] }, uParmak: { value: v4(0, -99, 0, 0) }, uYari: { value: 10 }, uTx: { value: null }
  };
  const BASL = 'precision highp float; uniform vec4 uAlan; uniform float uT,uUfuk,uOy,uSevinc; uniform vec2 uKay; uniform vec3 uR[' + NR + '];\n';
  const TITRE = 'vec3 dit(){ return vec3((fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.); }\n'; // sabit desen: renk bandı olmasın
  const kopya = o => { const r = {}; for (const k of o) r[k] = u[k]; return r; }, HEP = Object.keys(u);
  const gerec = (v, f, ek) => new THREE.ShaderMaterial(Object.assign({ uniforms: kopya(HEP), vertexShader: BASL + v, fragmentShader: BASL + TITRE + f, depthTest: false, depthWrite: false, toneMapped: false }, ek));
  const ag = (g, m, sira) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = sira; o.matrixAutoUpdate = false; return o; };
  const geo = (d, I) => { const g = new THREE.BufferGeometry(); for (const a in d) g.setAttribute(a, new THREE.Float32BufferAttribute(d[a][0], d[a][1])); if (I) g.setIndex(I); return g; };

  /* ---------- gökyüzü ve gökkuşağı ---------- */
  function gokyuzu() {
    return ag(geo({ position: [[-1, -1, 0, 3, -1, 0, -1, 3, 0], 3] }), gerec('varying vec2 vP; void main(){ vP=position.xy*uAlan.xy*.5; gl_Position=vec4(position.xy,.9999,1.); }', `
      varying vec2 vP; uniform vec4 uGun,uKus,uParlak; uniform vec2 uGun2; uniform float uKusB,uK,uKusG,uBas,uKusH;
      const vec3 RK[7]=vec3[7](vec3(1.,.50,.55),vec3(1.,.71,.45),vec3(1.,.91,.52),vec3(.56,.88,.56),vec3(.42,.82,1.),vec3(.54,.64,1.),vec3(.80,.62,.98));
      vec4 bant(float i,float s){ // renk, örtme
        if(i<0.||i>6.) return vec4(1.,1.,1.,0.);
        float p=uK*7.-i, dolu=smoothstep(0.,.022,p*1.03-s)*step(.0001,p);
        float et=step(.0001,p)*step(p,.9999), d=(s-p)*uKus.z*3.14/(uKus.w*1.6), bas=et*exp(-d*d)*uBas;      // dolan ucun ışığı
        float g=(s-uParlak.x)/.10, par=exp(-g*g)*uParlak.y*dolu;                                              // yeni renk ışıltısı
        vec3 r=mix(uR[19],RK[int(i)],dolu); r=mix(r,vec3(1.,1.,.94),clamp(par*.75+bas*.8,0.,1.));
        return vec4(r,mix(.15+.05*mod(i,2.),.90,dolu)*uKusG+bas*.6+par*.25);
      }
      vec3 ekran(vec3 a,vec3 b){ return 1.-(1.-a)*(1.-b); }
      void main(){
        float h=(vP.y-uUfuk)/(uAlan.w-uUfuk);
        vec3 c=mix(uR[2],uR[1],smoothstep(-.02,.52,h)); c=mix(c,uR[0],smoothstep(.30,1.12,h));
        vec2 gd=vP-uGun.xy; float g2=dot(gd,gd);
        if(uSevinc>.002){ float a=atan(vP.x,vP.y-uKus.y+1.); float is=.5+.5*sin(a*14.+uT*.25); is=smoothstep(.25,.75,is)*smoothstep(2.,9.,length(vP-uKus.xy)); c=ekran(c,vec3(1.,.95,.82)*is*.34*uSevinc); }
        c=ekran(c,uR[3]*uGun.z*(.62*exp(-g2*uGun.w)+.38*exp(-g2*uGun.w*6.)));
        c=mix(c,vec3(1.,.985,.90),uGun2.x*(smoothstep(1.20,1.15,sqrt(g2))*.95));
        vec2 q=(vP-uKus.xy-uKay*.12); q.x/=uKusB; float b=(uKus.z-length(q))/uKus.w;
        if(b>-1.&&b<8.){
          float s=clamp((1.-atan(max(q.y,0.),q.x)/3.14159265-.03)/.94,0.,1.), w=fwidth(b)*.8+.10, i=floor(b), f=b-i;
          vec4 k=mix(bant(i-1.,s),bant(i,s),smoothstep(-w,w,f)); k=mix(k,bant(i+1.,s),smoothstep(-w,w,f-1.));
          k.a*=mix(.30,1.,smoothstep(.0,.34,h))*smoothstep(-.25,.25,b)*smoothstep(7.25,6.75,b);
          c=mix(c,k.rgb,clamp(k.a*(1.+.08*uSevinc),0.,.95));
        }
        if(uKusH>.001){ float e=b<0.?-b:max(b-7.,0.), s=(1.-atan(max(q.y,0.),q.x)/3.14159265-.03)/.94, z=e*(b<0.?.75:.55); c=ekran(c,mix(vec3(1.,.72,.86),vec3(.62,.72,1.),step(0.,b))*exp(-z*z*.35)*step(.0001,e)*uKusH*(1.-smoothstep(uK-.03,uK+.03,s))*smoothstep(.0,.3,h)*step(-.01,q.y+.01)*.6); }
        gl_FragColor=vec4(c+dit(),1.);
      }`), -100);
  }

  /* ---------- bulut dokusu: açılışta bir kez çizilir (R: kenara uzaklık, G: ışık) ---------- */
  function bulutDokusu(cizici) {
    const h = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; varying vec2 vU;
      vec2 A; float D,G;
      void top(float x,float y,float r){ vec2 p=A-vec2(x,y); float d=length(p)-r; float sh=clamp(dot(p/r,normalize(vec2(-.45,.9)))*.5+.52,0.,1.);
        float o=smoothstep(.02,-.10,d); sh=mix(sh,clamp(.62+(A.y+.1)*.62-A.x*.10,0.,1.),.52); G=mix(G,sh,o); D=min(D,d); }
      void main(){ vec2 k=floor(vU*vec2(2.,4.)), f=fract(vU*vec2(2.,4.)); float n=k.x+2.*k.y; A=(f-.5)*vec2(4.,2.); D=9.; G=0.;
        if(n<.5){ top(-.55,.18,.46); top(.18,.30,.58); top(.80,.06,.42); top(-1.05,-.16,.38); top(1.22,-.20,.33); top(-.62,-.22,.42); top(.10,-.18,.50); top(.72,-.24,.40); }
        else if(n<1.5){ top(.35,.22,.52); top(-.30,.10,.42); top(.98,-.08,.36); top(-.85,-.16,.34); top(-1.16,-.30,.25); top(1.28,-.28,.27); top(-.28,-.26,.36); top(.42,-.22,.42); }
        else if(n<2.5){ top(-.20,.12,.40); top(.36,-.02,.34); top(-.62,-.12,.32); top(.72,-.22,.29); top(-.15,-.22,.32); }
        else if(n<3.5){ top(-.85,.02,.38); top(-.25,.26,.48); top(.45,.36,.50); top(1.02,.06,.40); top(-1.24,-.24,.31); top(1.36,-.23,.32); top(-.80,-.26,.36); top(-.10,-.16,.48); top(.62,-.18,.46); top(1.10,-.30,.28); }
        else if(n<4.5){ top(-.42,-.02,.30); top(.05,.08,.34); top(.48,-.08,.26); top(0.,-.22,.28); }
        else { vec2 p=abs(A)*1.08; float q=pow(p.x,.62)+pow(p.y,.62); D=(q-.94)*.5; G=1.; gl_FragColor=vec4(clamp(.5-D*2.,0.,1.),G,0.,1.); return; }
        float tb=A.y+.44+.03*sin(A.x*4.); { float a=D,b=-tb,k=.20,q=max(k-abs(a-b),0.)/k; D=max(a,b)+q*q*k*.25; } G*=smoothstep(-.10,.40,tb)*.72+.28;                      // düzce taban, altı gölgeli
        gl_FragColor=vec4(clamp(.5-D*2.,0.,1.),G,0.,1.); }` });
    const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o);
    const e = cizici.getRenderTarget(); cizici.setRenderTarget(h); cizici.render(s, new THREE.Camera()); cizici.setRenderTarget(e); g.dispose(); m.dispose(); return h.texture;
  }
  function bulutlar() {
    const P = [], A = [], B = [], I = [], rnd = MV.rasgele(5);
    const ekle = (hucre, x, y, ol, hiz, ort, ters) => { const n = P.length / 3, faz = rnd() * 6.28; for (let j = 0; j < 4; j++) { P.push(j % 2 ? 1 : -1, j > 1 ? 1 : -1, hucre); A.push(x, y, ol, hiz); B.push(ort, ters, faz); } I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); };
    // hücre, x (-1..1), y (0 ufuk..1 tepe), boy, hız, örtme, yön
    ekle(4, -.72, .20, .55, .030, .55, 1); ekle(2, .10, .16, .60, .026, .50, -1); ekle(1, .78, .24, .80, .034, .62, 1); ekle(2, -.30, .42, .75, .045, .62, 1);
    ekle(0, .74, .50, .98, .060, .96, 1); ekle(3, -.80, .54, 1.02, .066, .96, -1); ekle(1, .46, .90, .90, .085, .97, -1); ekle(3, -.56, .90, 1.05, .088, .97, 1);
    for (let i = 0; i < 18; i++) ekle(5, -1 + 2 * (i + .5) / 18 + (rnd() - .5) * .08, .25 + .72 * ((i * .618) % 1), .30 + .20 * rnd(), 0, 0, 1); // sevinç yıldızları
    return ag(geo({ position: [P, 3], aA: [A, 4], aB: [B, 3] }, I), gerec(`attribute vec4 aA; attribute vec3 aB; varying vec2 vU; varying vec3 vO; varying vec3 vY; uniform float uGul,uBulV;
      void main(){ float yl=step(4.5,position.z), S=uAlan.x*.5+2.6; vec2 m; float ol=aA.z*mix(1.,min(1.,uAlan.x/13.),.7);
        m.x=mix(mod(aA.x*S+aA.w*uT+S,2.*S)-S, aA.x*uAlan.x*.5, yl); m.y=uUfuk+aA.y*(uAlan.w-uUfuk);
        m+=uKay*mix(.15,.45,aA.y); m.y+=sin(uT*.35+aB.z)*.05+uSevinc*(1.-yl)*.13*sin(uT*3.2+aB.z);
        float goz=max(0.,sin(uT*1.7+aB.z*3.)); ol*=mix(uBulV,uSevinc*goz*1.3,yl);
        vec2 k=position.xy*ol*vec2(2.,1.); k.y*=1.+uSevinc*(1.-yl)*.05*sin(uT*3.2+aB.z+1.); k*=mix(vec2(1.),vec2(1.,1.),yl);
        vU=vec2(position.x*aB.y,position.y)*.496+.5; vU=(vU+vec2(mod(position.z,2.),floor(position.z*.5)))/vec2(2.,4.); vO=vec3(mix(aB.x,.9,yl),yl,aB.z); float hc=position.z; vY=vec3(position.xy*vec2(2.,1.)-(hc<.5?vec2(.14,.10):hc<1.5?vec2(.28,.02):vec2(.18,.12)),(hc<1.5||hc==3.)?uGul:0.);
        vec4 q=projectionMatrix*viewMatrix*vec4(m+k,0.,1.); gl_Position=vec4(q.xy,q.w*.9998,q.w); }`,
      `uniform sampler2D uTx; uniform float uYuz; varying vec2 vU; varying vec3 vO,vY;
      float cz(float d,float k){ float w=fwidth(d)+.004; return smoothstep(k+w,k-w,d); }
      void main(){ vec4 t=texture2D(uTx,vU); float w=max(fwidth(t.r),.02)*1.3, a=smoothstep(.5-w,.5+w,t.r)*vO.x; if(a<.003) discard;
        vec3 c=mix(uR[16],uR[15],smoothstep(.20,.34,t.g)); c=mix(c,uR[14],smoothstep(.44,.58,t.g)); c=mix(c,mix(uR[16],uR[18],.34),(1.-smoothstep(.555-w*.5,.555+w*.5,t.r))*(1.-vO.y)*.85); c=mix(c,vec3(1.,1.,.93),vO.y);
        if(vY.z>.01){ vec2 y=vec2(abs(vY.x),vY.y); vec2 h=y-vec2(.30,.0), e=h*vec2(1.,uYuz); float kp=max(step(.955,fract(uT*.21+vO.z)),max(step(.5,uSevinc),step(uYuz,0.)));
          float g=mix(cz(length(h*vec2(1.22,1.)),.112),cz(e.y>0.?abs(length(e)-.095):length(vec2(abs(e.x)-.095,e.y)),.024),kp), pr=(1.-kp)*max(cz(length(vec2(vY.x-sign(vY.x)*.30+.030,h.y-.040)),.036),cz(length(vec2(vY.x-sign(vY.x)*.30-.030,h.y+.045)),.017));   // ışıltılı göz; göz kırpınca, sevinince ^ ^
          vec2 m=y-vec2(0.,-.09); g=max(g,cz(m.y<0.?abs(length(m)-.085):length(vec2(m.x-.085,m.y)),.020)); vec2 b=(y-vec2(.47,-.10))/vec2(.11,.07);
          c=mix(c,vec3(1.,.66,.74),.55*vY.z*exp(-dot(b,b)*1.2)); c=mix(c,uR[18],g*vY.z*.92); c=mix(c,vec3(1.),pr*vY.z); } gl_FragColor=vec4(c+dit(),a); }`, { blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), -99); // transparent:false kalmalı: meyvelerden ÖNCE çizilsin
  }

  const uzak = x => 4.28 + .42 * Math.sin(x * .62 + .6) + .24 * Math.sin(x * 1.37 + 2.1) + .10 * Math.sin(x * 2.9) + .05 * Math.abs(x) * .6;
  const cayir = x => 1.92 + .16 * Math.sin(x * .33 + 2.2) + .05 * Math.sin(x * .8);
  /* ---------- vadi: tepeler ve zemin (iki ağ; arasına yerin denizi, buzu girebilir), renkler yuvadan; y ekranın dibinden ölçülür ---------- */
  let vadiA = null, vadiB = null; // ortak tepe/zemin: yer kullanmıyorsa hiç çizilmesin (açılış ısınmasında görünür kalır ki sonradan derleme olmasın)
  function vadiGor() { if (!vadiA || !MV.hazir) return; const K = u.uKat.value; vadiA.visible = !!(K[0] || K[1] || K[2] || K[3]); vadiB.visible = !!(K[4] || K[5]); }
  MV.on('hazir', () => setTimeout(vadiGor, 0));
  function vadi(on) { // on: 0 tepeler, 1 zemin
    const P = [], C = [], K = [], I = [], X = 19, rnd = MV.rasgele(11); let kat = 0;
    const nok = (x, y, a, b, t, kay, isik) => { P.push(x, y, 0); C.push(a, b, t); K.push(kay, isik || 0, kat); return P.length / 3 - 1; };
    const ser = (f, a, b, kay, g, alt) => { // sırt eğrisi: aydınlık kenar → gövde → pus
      const N = MV.pc ? 300 : 200, ince = kat === 2 || kat === 4 ? .036 : .024, tc = kat === 2 || kat === 4 ? .42 : .74; let o2 = null; for (let i = 0; i <= N; i++) { const x = -X + 2 * X * i / N, y = f(x), s = [nok(x, y + ince, 22, a, tc, kay), nok(x, y - .01, 22, a, tc, kay)]; if (o2) I.push(o2[0], o2[1], s[0], s[0], o2[1], s[1]); o2 = s; } const sat = MV.pc ? [0, .10, .34, .9, 1.9, 4.6] : [0, .16, .9, 4.6], KT = MV.pc ? [0, .02, .16, .5, .85, 1] : [0, .05, .5, 1], KG = MV.pc ? [1, .75, .45, .12, 0, 0] : [1, .68, .12, 0]; let onc = null;
      for (let i = 0; i <= N; i++) { const x = -X + 2 * X * i / N, y = f(x), eg = (f(x + .05) - f(x - .05)) / .1, s = [];
        const is = MV.kis(.5 + eg * 1.1, 0, 1); // güneş soldan: sola bakan yamaç aydınlık
        sat.forEach((d, j) => s.push(nok(x, Math.max(y - d, -1), a, b, KT[j] * alt, kay, j ? g * KG[j] * is : g * (.5 + is))));
        if (onc) for (let j = 0; j < s.length - 1; j++) I.push(onc[j], onc[j + 1], s[j], s[j], onc[j + 1], s[j + 1]); onc = s; } };
    const daire = (x, y, r, a, b, t, t2, kay, isik, bas) => { const m = nok(x, y, a, b, (t + t2) / 2, kay, isik * .5), N = MV.pc ? (r > .1 ? 36 : 12) : r > .2 ? 24 : r > .1 ? 16 : 9; for (let i = 0; i < N; i++) { const q = i / N * 2 * PI, k = Math.cos(q - 2.2) * .5 + .5; nok(x + Math.cos(q) * r, y + Math.sin(q) * r * (bas || 1), a, b, MV.kar(t2, t, k), kay, isik * k); I.push(m, m + 1 + i, m + 1 + (i + 1) % N); } };
    const orta = x => 3.36 + .30 * Math.sin(x * .47 + 2.6) + .16 * Math.sin(x * 1.05 + .4) + .035 * Math.abs(x);
    const tepe = x => 2.62 + .24 * Math.sin(x * .42 + .9) + .10 * Math.sin(x * .97 + 2.) + .03 * Math.abs(x);
    if (!on) {
    ser(uzak, 4, 5, .20, .10, 1); kat = 1; ser(orta, 6, 7, .32, .10, 1); kat = 3;
    /* çalı ve ağaç: önce hepsinin çizgisi, sonra üç basamak boya (gölge, gövde, ışık), dipte gölge */
    const yigin = (x, y, L, ol, kay, cic) => { const c = .034; for (const [a, b, r] of L) daire(x + a * ol, y + b * ol, r * ol + c, 22, 22, 0, 0, kay, 0); for (const [a, b, r] of L) { const q = r * ol, X = x + a * ol, Y = y + b * ol; daire(X, Y, q, 13, 22, .15, .15, kay, 0); daire(X - q * .10, Y + q * .13, q * .84, 12, 13, .0, .40, kay, 0); }
      for (const [a, b, r] of L) for (let i = 0; i < 4; i++) { const w = 1.15 + i * .55, z = r * (i % 2 ? .52 : .66) * ol, X = x + a * ol + Math.cos(w) * z, Y = y + b * ol + Math.sin(w) * z, e = (i % 2 ? .034 : .044) * ol; daire(X, Y, e, 12, 3, .22, .22, kay, 0, .62); } // yaprak pulları
     
      if (cic) for (let i = 0; i < 5; i++) { const [a, b, r] = L[i % L.length], w = rnd() * 6.28, z = r * (.25 + .35 * rnd()); daire(x + (a + Math.cos(w) * z) * ol, y + (b + Math.sin(w) * z) * ol, .036 * ol + .012, 14, 3, .2, .2, kay, 0); } };
    const cali = (x, f, ol, kay, cic) => yigin(x, f(x) + .02 * ol, [[-.34, .13, .23], [.33, .12, .21], [0, .30, .32]], ol, kay, cic);
    const agac = (x, f, ol, kay) => { const y = f(x) - .06, g = .055 * ol, h = .62 * ol; for (const [e, a, b, t] of [[.030, 22, 22, 0], [0, 3, 22, .52]]) { const n = nok(x - g * 1.5 - e, y, a, b, t, kay); nok(x + g * 1.5 + e, y, a, b, t, kay); nok(x - g * .8 - e, y + h, a, b, t, kay); nok(x + g * .8 + e, y + h, a, b, t, kay); I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } yigin(x, y + h, [[-.30, .10, .27], [.30, .08, .26], [.02, .02, .25], [-.13, .40, .28], [.17, .37, .27]], ol, kay); };
    [[-14.2, 0], [-13.4, 2], [-10.6, 1], [-7.7, 1], [-6.75, 2], [-6.05, 0], [-2.6, 3], [2.0, 0], [2.65, 3], [6.1, 2], [7.0, 1], [7.75, 0], [10.4, 1], [12.8, 0], [13.5, 2]].forEach(([x, tur]) => tur === 1 ? agac(x, tepe, .92 + .26 * rnd(), .48) : cali(x, tepe, .80 + .45 * rnd(), .48, tur === 3 || tur === 2));
    kat = 2; ser(tepe, 8, 9, .48, .10, 1);
    } else {
    for (let i = 0; i < 30; i++) rnd(); kat = 4; ser(cayir, 10, 11, .70, .12, 1); kat = 5;
    for (let i = 0; i < 34; i++) { const x = -15 + 30 * (i + rnd()) / 34, d = .16 + 1.3 * rnd(), y = cayir(x) - d, r = .022 + .02 * d; for (let j = 0; j < 5; j++) daire(x + Math.cos(j * PI / 2.5 + .3) * r * 1.15, y + Math.sin(j * PI / 2.5 + .3) * r * .95, r * .78, 20, 21, 0, .4, .70, 0); daire(x, y, r * .55, 3, 3, 0, 0, .70, 0); }
    for (let i = 0; i < 16; i++) { const x = -14 + 28 * (i + .2 + .6 * rnd()) / 16, d = .30 + 1.05 * rnd(), y = cayir(x) - d, h = .10 + .07 * d; for (let j = -1; j < 2; j++) { const a = j * .42, w = .020, tx = x + j * .05 + Math.sin(a) * h, ty = y + Math.cos(a) * h * (j ? .8 : 1.1), n = nok(x + j * .05 - w, y, 22, 11, .62, .70); nok(x + j * .05 + w, y, 22, 11, .62, .70); nok(tx, ty, 22, 11, .62, .70); I.push(n, n + 1, n + 2); } } // ot kümeleri
    }
    return ag(geo({ position: [P, 3], aC: [C, 3], aK: [K, 3] }, I), gerec(`attribute vec3 aC; attribute vec3 aK; uniform float uKat[6]; varying vec3 vC;
      void main(){ vC=mix(uR[int(aC.x+.5)],uR[int(aC.y+.5)],aC.z); vC=mix(vC,uR[3],aK.y*2.2); vec2 p=vec2(position.x,uAlan.z+position.y*uOy)+uKay*aK.x; p.y-=(1.-uKat[int(aK.z+.5)])*60.; vec4 q=projectionMatrix*viewMatrix*vec4(p,0.,1.); gl_Position=vec4(q.xy,q.w*.9997,q.w); }`,
      'varying vec3 vC; void main(){ gl_FragColor=vec4(vC+dit(),1.); }', { side: THREE.DoubleSide }), on ? -96 : -98);
  }

  /* ---------- ön çim ve çiçekler: tek ağ; her yaprak önce mürekkep, sonra boya ---------- */
  function cim() {
    const D = { position: [[], 3], aY: [[], 4], aB: [[], 3], aO: [[], 4], aR1: [[], 3], aR2: [[], 3] }, I = [], rnd = MV.rasgele(23); let sira = 0;
    const MU = H('2b1540'), kon = .036;
    /* t: boyda yer, s: kenar, dis: mürekkep payı | kök x, z, boy, yarım en, eğim, faz, tür(0 yaprak 1 sap) | baş ötelemesi */
    const nok = (t, s, dis, y, ox, oy, r1, r2, go) => { D.position[0].push(t, s, dis); D.aY[0].push(y.x, y.z, y.L, y.w); D.aB[0].push(y.e, y.f, y.sap ? 1 : 0); D.aO[0].push(ox, oy, go, 0); D.aR1[0].push(...r1); D.aR2[0].push(...r2); return D.position[0].length / 3 - 1; };
    const serit = (y, r1, r2) => { const N = MV.pc ? 9 : 6; for (let k = 0; k < 2; k++) { y.z = sira++ * .0016; let a = null; for (let i = 0; i <= N; i++) { const t = i / N, c = [-1, 0, 1].map(s => nok(t, s, k ? 0 : kon, y, 0, 0, k ? r1 : MU, k ? r2 : MU, k)); if (a) for (let j = 0; j < 2; j++) I.push(a[j], a[j + 1], c[j], c[j], a[j + 1], c[j + 1]); a = c; } } };
    const sekil = (y, f, N, r1, r2, mx, my) => { for (let k = 0; k < 2; k++) { y.z = sira++ * .0016; const m = nok(1, 0, 0, y, mx, my, k ? r1 : MU, k ? r2 : MU, 0); for (let i = 0; i < N; i++) { const q = i / N * 2 * PI, p = f(q), l = Math.hypot(p[0] - mx, p[1] - my) || 1, e = k ? 0 : kon; nok(1, 0, 0, y, p[0] + (p[0] - mx) / l * e, p[1] + (p[1] - my) / l * e, k ? (p[1] < my ? r2 : r1) : MU, k ? r2 : MU, 0); I.push(m, m + 1 + i, m + 1 + (i + 1) % N); } } };
    const YA = [['4bb054', '9fe45c'], ['3fa356', '8bdc5a'], ['5cbc50', 'b4ea62'], ['37995a', '7cd35e']].map(a => a.map(H));
    const X = 15, liste = [];
    for (let i = 0; i < 104; i++) { const x = -X + 2 * X * (i + .5 + (rnd() - .5) * .8) / 104; liste.push({ x, L: .36 + .42 * rnd(), w: .085 + .04 * rnd(), e: (rnd() - .5) * .9, f: rnd() * 6.28, o: rnd() }); }
    const cicek = [[-13, 0], [-10.3, 1], [-7.05, 0], [-6.1, 1], [-2.75, 2], [2.55, 0], [6.35, 2], [7.0, 0], [10.2, 1], [12.6, 0]].map(([x, tur]) => ({ x, tur, cic: 1, L: .84 + .20 * rnd(), w: .044, e: (rnd() - .5) * .3, f: rnd() * 6.28, sap: 1, o: .35 + .3 * rnd() }));
    const enX = MV.pc ? 99 : Math.max(innerWidth, innerHeight) / Math.min(innerWidth, innerHeight) * 6 * 1.05 + .9; // iPad: ekranın dışında kalan yapraklar kurulmaz (dönünce daha dar)
    liste.concat(cicek).sort((a, b) => a.o - b.o).forEach(y => {
      const r = YA[Math.floor(rnd() * 4)]; if (Math.abs(y.x) > enX) { sira += 2; return; } if (!y.cic) return serit(y, r[0], r[1]);
      serit(y, H('3fa356'), H('5cbc50'));
      if (y.tur === 0) { for (let j = 0; j < 7; j++) { const a = j / 7 * 2 * PI + .3, cx = Math.cos(a) * .125, cy = Math.sin(a) * .125, ca = Math.cos(a), sa = Math.sin(a); sekil(y, q => { const px = Math.cos(q) * .085, py = Math.sin(q) * .056; return [cx + px * ca - py * sa, cy + px * sa + py * ca]; }, 14, H('ffffff'), H('dfe6ff'), cx, cy); } sekil(y, q => [Math.cos(q) * .075, Math.sin(q) * .07], 16, H('ffd84a'), H('ffb93a'), 0, 0); }
      else if (y.tur === 1) sekil(y, q => { const c = Math.cos(q), s = Math.sin(q); return [c * .135 * (1 - .12 * s), s * .15 + (s > 0 ? .05 * Math.abs(Math.sin(c * PI * 1.5)) : 0) + .08]; }, 30, H('ffb3d4'), H('f58ac0'), 0, .08);
      else for (let j = 0; j < 5; j++) { const a = j / 5 * 2 * PI + PI / 2, cx = Math.cos(a) * .10, cy = Math.sin(a) * .10; sekil(y, q => [cx + Math.cos(q) * .085, cy + Math.sin(q) * .085], 14, H('b9c6ff'), H('97a4f5'), cx, cy); if (j === 4) sekil(y, q => [Math.cos(q) * .055, Math.sin(q) * .055], 14, H('fff3b0'), H('ffe27a'), 0, 0); }
    });
    return ag(geo(D, I), gerec(`attribute vec4 aY,aO; attribute vec3 aB,aR1,aR2; uniform vec4 uDalga[4],uParmak; uniform float uYari; varying vec3 vA,vB; varying vec2 vS;
      void main(){ float t=position.x,s=position.y,dis=position.z,x=aY.x, k=min(abs(x)/uYari,1.15); k=k*k*k;
        float L=aY.z*.82*(1.+1.05*k*(1.-.55*aB.z))*uOy, eg=aB.x;
        eg+=.16*sin(uT*1.15-x*.42)+.07*sin(uT*2.3-x*1.1+aB.y)+uSevinc*.16*sin(uT*4.6+aB.y*.4+x*.5);
        float zip=0.; for(int i=0;i<4;i++){ vec4 d=uDalga[i]; float dx=x-d.x, a=d.y-abs(dx)*.09; if(a>0.&&a<3.){ float g=d.z*exp(-a*2.6)*exp(-abs(dx)*.28); eg+=g*sin(a*10.)*(dx<0.?-1.:1.); zip+=g*cos(a*10.)*.12; } }
        float px=(x-uParmak.x)/1.3; eg+=uParmak.z*exp(-px*px)*uParmak.w; eg=clamp(eg,-1.35,1.35); L*=1.-zip;
        float ba=eg*t*.95; vec2 c=vec2(sin(ba),cos(ba)), m; float e2=eg*.95; // sabit eğrilikli yay
        m=abs(e2)<.01?vec2(0.,L*t):L/e2*vec2(1.-cos(ba),sin(ba));
        float en=aB.z>.5?1.:pow(sin(3.14159*pow(.10+t*.90,.62)),.85); vec2 nrm=vec2(c.y,-c.x);
        m+=nrm*s*(aY.w*.88*en*(1.+.5*k*(1.-aB.z))+dis*(.22+.78*smoothstep(1.,.86,t)))+c*dis*2.0*step(.999,t)*(1.-aB.z);
        m+=(nrm*aO.x+c*aO.y)*.88;
        vec3 w=vec3(x+m.x+uKay.x*1.0,uAlan.z*(1.-2./cameraPosition.z)-.16+m.y,2.+aY.y);
        vA=mix(aR1,aR2,smoothstep(.0,.95,t)*step(aO.x*aO.x+aO.y*aO.y,1e-6)); vB=vA; vS=vec2(s*aO.z*(1.-aB.z),t); vA*=uR[17]; 
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `varying vec3 vA,vB; varying vec2 vS; void main(){ float w=fwidth(vS.x)+1e-4; vec3 c=vA*mix(vec3(1.),vec3(.74,.84,.82),smoothstep(-w,w,vS.x-.04)); gl_FragColor=vec4(c,1.); }`, { depthTest: true, depthWrite: true, side: THREE.DoubleSide }), 5);
  }

  /* ---------- kırın sürprizi: tepelerin ardından yükselen gülen sıcak hava balonu ve kuyruğu rüzgârda savrulan uçurtma (gerçek 3B, oyunun boyası; aynı anda biri, görünmezken çizilmez) ----------
     Balon: yaylı ezilme, sepet sarkacı, ocak püfü, göz kırpma, kesişe bakma, seride hazırlanıp zıplayıp dönme, kutlamada dans. Uçurtma: kuyruk ve ip düğüm düğüm fizikli. */
  const KZ = -14, KI = '#554787'; let Kr = null, kirT = -12, kirN = 0, kirX = 0;
  const yayli = (x, hiz) => ({ x: x || 0, v: hiz || 0 }), yayYur = (s, h, k, c, dt) => { s.v += ((h - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; };
  const YUZ = `float cz(float d,float k){ float w=length(vec2(dFdx(d),dFdy(d)))*.8+1e-5; return smoothstep(k+w,k-w,d); }
    void agiz(vec2 q,float ac,inout vec3 c){ float w=.17+.05*ac, x=q.x/w, u=max(1.-x*x,0.), y0=-.075*u, y1=y0-.27*ac*sqrt(u); vec3 mu=R(70.,34.,92.);   // gülüş: kapalıyken çizgi, sevinince açık ağız ve dil
      float ic=step(abs(x),1.)*cz(q.y-y0,0.)*cz(y1-q.y,0.); vec3 a=mix(R(150.,38.,82.),R(255.,128.,140.),cz(length((q-vec2(0.,-.30*ac))*vec2(1.,1.25))-.115,0.)); c=mix(c,a,ic*step(.03,ac));
      float cz1=min(length(vec2(max(abs(q.x)-w,0.),(q.y-y0)/sqrt(1.+min(x*x,1.)*.75))),ac>.03?length(vec2(max(abs(q.x)-w,0.),(q.y-y1)/sqrt(1.+min(x*x/max(u,.06),9.)*ac*ac*2.4))):9.); c=mix(c,mu,cz(cz1,.022)); }
    void goz(vec2 q,vec2 bak,float kapak,float sev,vec3 deri,inout vec3 c){ vec2 b=q-bak*.20; vec3 mu=R(56.,26.,82.); float r=length(q);                 // iri ışıltılı göz, kapak, sevinçte ^
      c=vec3(1.); vec3 ir=mix(R(96.,52.,150.),R(214.,120.,210.),smoothstep(.30,-.75,b.y)); c=mix(c,ir,cz(length(b*vec2(1.,.92))-.80,0.)); c=mix(c,mu,cz(length(b*vec2(1.,.92))-.52,0.)); c=mix(c,mu,cz(abs(length(b*vec2(1.,.92))-.80)-.05,0.));
      c=mix(c,vec3(1.),max(cz(length(b-vec2(-.26,.32))-.27,0.),cz(length(b-vec2(.30,-.30))-.13,0.)));
      float k=max(kapak,sev), ky=1.12-2.05*k+.16*(1.-q.x*q.x)*(1.-k); c=mix(c,mu,cz(.93-r,0.)*(1.-smoothstep(.80,.92,k))); c=mix(c,deri,smoothstep(-.02,.02,q.y-ky)); c=mix(c,mu,cz(abs(q.y-ky)-.075,0.)*(1.-smoothstep(.80,.92,k)));
      if(k>.86){ float e=mix(-1.,1.,sev), x=q.x/.74, yy=e*(.34-.62*x*x)*.8-.05; float d=length(vec2(max(abs(q.x)-.74,0.),(q.y-yy)/sqrt(1.+x*x*1.9))); c=mix(deri,mu,cz(d,.105)); } }`;
  function boyaliGeo(L) { // [{geo, renk}] → köşe renkli tek ağ
    const P = [], N = [], C = [], I = []; for (const { geo: g, renk } of L) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(renk); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } const x = g.index; for (let i = 0; i < (x ? x.count : p.count); i++) I.push(b + (x ? x.getX(i) : i)); }
    return geo({ position: [P, 3], normal: [N, 3], color: [C, 3] }, I);
  }
  const dizgi = (g, m, sira) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = sira; return o; };
  async function kirKur(ctx, grup) {
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), S = -98.6, SC = -98.7, U = { uTon: { value: new THREE.Color(1, 1, 1) }, uSis: { value: v4(0, 0, 0, 0) } }, SIS = 'c=mix(c*uTon,uSis.rgb,uSis.a);', k0 = 9, cizgi = MV.kontur(k0, { renk: KI, geri: .10 });
    const uB = { uTon: U.uTon, uSis: U.uSis, uAg: { value: 0 } }, uG = { uTon: U.uTon, uSis: U.uSis, uBak: { value: new THREE.Vector2() }, uKa: { value: 0 }, uSe: { value: 0 } }, DERI = 'R(255.,241.,208.)';
    /* balon zarfı: on dilimli şişkin gövde */
    const P = [], I = [], NA = MV.pc ? 80 : 60, NB = 24; for (let j = 0; j <= NB; j++) { const q = j / NB, y = q < .5 ? -1.22 * Math.pow(1 - q * 2, .85) : .98 * Math.sin((q - .5) * PI), r = y > 0 ? Math.sqrt(Math.max(1 - y * y / .9604, 0)) : 1 - .71 * Math.pow(-y / 1.22, 1.75); for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, l = 1 - .055 * (1 - Math.pow(Math.abs(Math.cos(a * 5)), .55)) * MV.yum(1, .75, y) * MV.yum(-1.25, -.9, y); P.push(Math.sin(a) * r * l, y, Math.cos(a) * r * l); } }
    for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const zg = geo({ position: [P, 3], uv: [new Array(P.length / 3 * 2).fill(0), 2] }, I); zg.computeVertexNormals(); { const n = zg.attributes.normal; for (let j = 0; j <= NB; j++) { const a = j * (NA + 1), b = a + NA, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); if (j === NB) for (let i = a; i <= b; i++) n.setXYZ(i, 0, 1, 0); } }
    MV.yumusakN(zg);
    const zarfM = MV.boya({ isl: .55, yum: .07, u: uB, bas: YUZ, desen: `float n=atan(p.x,p.z)/.6283185, id=floor(n+.5), f=n-id, k=mod(id+10.,5.); vec3 a=k<.5?R(255.,120.,132.):k<1.5?R(255.,176.,96.):k<2.5?R(255.,222.,104.):k<3.5?R(126.,214.,200.):R(190.,156.,248.);
        float si=1.-4.*f*f, u=.40+.15*si, l=-.50-.13*si; vec3 kr=${DERI}; c=mix(kr,a,ks(0.,max(p.y-u,l-p.y))); float yk=min(abs(p.y-u),abs(p.y-l)); c=mix(c,vec3(1.),(1.-ks(.035,yk)));
        c=mix(c,c*vec3(.80,.72,.86),(1.-ks(.030,.5-abs(f)))*.55*step(p.y,.93)); c=mix(c,R(255.,150.,120.),ks(.90,p.y));
        if(p.z>0.){ vec2 y=vec2(abs(p.x)-.60,p.y+.13)/vec2(.150,.100); c=mix(c,R(255.,150.,164.),cz(length(y)-1.,0.)*.75); agiz(p.xy-vec2(0.,-.115),uAg,c); } ${SIS}` });
    /* gözler: yüzeye oturan iki kabarık göz */
    const gP = [], gN = [], gU = [], gI = []; for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, b = gP.length / 3, y = s * .345, c = Math.cos(y), si = Math.sin(y); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), x = X * .168, z = Z * .085; gP.push(x * c + z * si + s * .325, Y * .205 + .10, -x * si + z * c + .915); gN.push(X * c + Z * si, Y, -X * si + Z * c); gU.push(X, Y); } for (let i = 0; i < g.index.count; i++) gI.push(b + g.index.getX(i)); }
    const gg = geo({ position: [gP, 3], normal: [gN, 3], uv: [gU, 2] }, gI), gozM = MV.boya({ isl: 0, yum: .3, u: uG, bas: YUZ, desen: `duz=.72; goz(vU,uBak,uKa,uSe,${DERI},c); ${SIS}` });
    await nefes();
    /* sepet: örgülü hasır, dolgun kenar, ipler, kum torbaları, ağızlık */
    const boru = (a, b, r) => MV.supur(6, 7, t => V3().lerpVectors(a, b, t), () => r, () => r, () => ({ x: V3(1, 0, 0), y: V3(0, 0, 1) })), hal = (y, R, r, d) => { const g = new THREE.TorusGeometry(R, r, 7, 26); g.rotateX(PI / 2); g.scale(1, 1, d || 1); g.translate(0, y, 0); return g; }, top = (x, y, z, r, sy) => { const g = new THREE.SphereGeometry(r, 12, 9); g.scale(1, sy || 1, 1); g.translate(x, y, z); return g; };
    const govde = new THREE.LatheGeometry([[0, -.98], [.17, -.98], [.215, -.95], [.235, -.88], [.265, -.62], [.275, -.56], [0, -.56]].map(a => new THREE.Vector2(a[0], a[1])), 28), sp = [{ geo: govde, renk: '#e9b26c', kalin: k0 }, { geo: hal(-.56, .272, .042), renk: '#ffdba0', kalin: k0 }, { geo: hal(-.965, .195, .032), renk: '#c98750', kalin: 8 }, { geo: hal(-.015, .30, .045), renk: '#ff8f8a', kalin: k0 }];
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) sp.push({ geo: boru(V3(x * .205, -.02, z * .20), V3(x * .195, -.56, z * .185), .017), renk: '#d9a56a', kalin: 3 });
    for (const s of [-1, 1]) { sp.push({ geo: top(s * .30, -.79, .08, .085, 1.25), renk: s < 0 ? '#8fd8c8' : '#c3a4f5', kalin: 8 }, { geo: top(s * .295, -.675, .08, .035, .8), renk: '#fff1cf', kalin: 5 }); }
    const sepG = boyaliGeo(sp), sepM = MV.boya({ isl: .25, yum: .05, u: { uTon: U.uTon, uSis: U.uSis }, desen: 'if(p.y<-.60&&p.y>-.94&&length(p.xz)<.268&&abs(p.x)<.262){ float a=atan(p.x,p.z)*3.5, s=floor((p.y+.94)/.068), h=fract((p.y+.94)/.068), w=sin(a*3.14159+s*3.14159); c*=mix(.80,1.10,smoothstep(-.35,.35,w)); c*=mix(.80,1.,smoothstep(.0,.22,h)*smoothstep(1.,.80,h)); } ' + SIS }); sepM.vertexColors = true;
    const alM = MV.boya({ isl: 0, u: { uTon: U.uTon, uSis: U.uSis }, desen: 'duz=1.; c=mix(R(255.,150.,60.),R(255.,232.,120.),smoothstep(.34,.10,length(p.xy*vec2(1.6,1.)+vec2(0.,.16)))); c=mix(c,vec3(1.,1.,.92),smoothstep(.17,.09,length(p.xy*vec2(2.,1.)+vec2(0.,.20))));' }), alG = new THREE.LatheGeometry([[0, -.30], [.075, -.27], [.115, -.18], [.10, -.05], [.05, .12], [0, .30]].map(a => new THREE.Vector2(a[0], a[1])), 14);
    const kok = new THREE.Group(), zarf = new THREE.Group(), sep = new THREE.Group(), don = new THREE.Group(), alev = dizgi(alG, alM, S);
    zarf.add(dizgi(zg, cizgi, SC), dizgi(zg, zarfM, S)); zarf.add(dizgi(gg, gozM, S));
    const sepC = MV.konturBirles(sp, k0); sep.add(dizgi(sepC, cizgi, SC), dizgi(sepG, sepM, S)); alev.position.y = -.12; sep.position.y = -1.22; sep.add(alev); don.add(zarf); kok.add(don, sep); kok.visible = false; grup.add(kok); await nefes();

    /* uçurtma: dört yastıklı kumaş, boyalı yüz, çıtalar */
    const UX = .80, UY = .98, UA = 1.22, hp = [], hI = [], hN = 32, hR = 6, yuz = (r, i) => { const a = i / hN * 2 * PI, c = Math.cos(a), s = Math.sin(a), b = 1 / (Math.abs(c) / UX + Math.abs(s) / (s > 0 ? UY : UA)); return [c * b * r, s * b * r]; };
    for (const on of [1, -1]) { const b = hp.length / 3; for (let j = 0; j <= hR; j++) for (let i = 0; i < hN; i++) { const r = j / hR, q = yuz(r, i), x = q[0], y = q[1], ya = Math.sqrt(Math.abs(x / UX * y / (y > 0 ? UY : UA))) * (1 - r * r * .9); hp.push(x, y, -.20 * x * x + (on > 0 ? .02 + .30 * ya * (1 - r * .25) : -.03)); }
      for (let j = 0; j < hR; j++) for (let i = 0; i < hN; i++) { const a = b + j * hN + i, c = b + j * hN + (i + 1) % hN, d = a + hN, e = c + hN; on > 0 ? hI.push(a, d, c, c, d, e) : hI.push(a, c, d, c, e, d); } if (on < 0) for (let i = 0; i < hN; i++) { const a = hR * hN + i, c = hR * hN + (i + 1) % hN, d = b + a, e = b + c; hI.push(a, d, c, c, d, e); } }
    const hg = geo({ position: [hp, 3], uv: [new Array(hp.length / 3 * 2).fill(0), 2] }, hI); hg.computeVertexNormals(); MV.yumusakN(hg);
    const uH = { uTon: U.uTon, uSis: U.uSis, uAg: { value: 0 }, uKa: uG.uKa, uSe: uG.uSe, uBak: uG.uBak }, hM = MV.boya({ isl: .12, yum: .08, u: uH, bas: YUZ, desen: `float sg=p.y>0.?${UY}:${UA}, k=abs(p.x)/${UX.toFixed(2)}+abs(p.y)/sg; c=p.x<0.?(p.y>0.?R(255.,118.,136.):R(255.,214.,92.)):(p.y>0.?R(255.,178.,92.):R(120.,206.,240.));
        c=mix(c,R(255.,250.,236.),ks(.865,k)); float ct=min(abs(p.x),abs(p.y)); c=mix(c,R(255.,250.,236.),(1.-ks(.022,ct))*step(k,.9));
        vec2 f=p.xy-vec2(0.,.02); float yz=length(f*vec2(1.,1.12)); vec3 kr=${DERI}; duz=.55; c=mix(c,kr,1.-ks(.43,yz)); c=mix(c,R(255.,255.,255.),(1.-ks(.022,abs(yz-.43)))); // yüz yuvarlağı
        if(yz<.42){ vec2 g=vec2(abs(f.x)-.165,f.y-.055)/vec2(.098,.120); if(length(g)<1.15){ vec3 z=c; vec2 gg=vec2(g.x*(f.x<0.?-1.:1.),g.y); goz(gg,uBak,uKa,uSe,kr,z); c=mix(c,z,cz(length(g)-1.,0.)); c=mix(c,R(70.,34.,92.),cz(abs(length(g)-1.)-.09,0.)*(1.-step(.86,max(uKa,uSe)))); }
          vec2 y=vec2(abs(f.x)-.285,f.y+.09)/vec2(.062,.042); c=mix(c,R(255.,150.,164.),cz(length(y)-1.,0.)*.8); agiz((f-vec2(0.,-.115))*1.75,uAg,c); } ${SIS}` });
    const uc = new THREE.Group(), kum = new THREE.Group(); kum.add(dizgi(hg, MV.kontur(8, { renk: KI }), SC), dizgi(hg, hM, S)); uc.add(kum); uc.visible = false; grup.add(uc);
    /* fiyonk ×6 ve ip/kuyruk şeridi */
    const fL = []; for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) + 1) / 2, w = .25 + .75 * t; p.setXYZ(i, s * (.03 + .20 * t), p.getY(i) * .125 * w, p.getZ(i) * .07 * w); } if (s < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i]; x[i] = x[i + 1]; x[i + 1] = a; } } g.computeVertexNormals(); fL.push({ geo: g, renk: '#ffffff', kalin: 7 }); } fL.push({ geo: top(0, 0, .03, .055), renk: '#fff3c4', kalin: 6 });
    const NF = 6, fM = MV.boya({ isl: .3, yum: .08, u: { uTon: U.uTon, uSis: U.uSis }, desen: SIS }); fM.vertexColors = true; const fy = new THREE.InstancedMesh(boyaliGeo(fL), fM, NF), fc = new THREE.InstancedMesh(MV.konturBirles(fL, 7), MV.kontur(7, { renk: KI }), NF); fc.instanceMatrix = fy.instanceMatrix; for (const o of [fc, fy]) { o.frustumCulled = false; uc.add(o); } fc.renderOrder = SC; fy.renderOrder = S; ['#ffd84f', '#8fdc9a', '#ff9db4', '#8ccdf5', '#ffb35c', '#c6a5fa'].forEach((r, i) => fy.setColorAt(i, new THREE.Color(r)));
    const NK = 20, NI = 18, iP = new Float32Array((NK + NI) * 6), iI = []; for (let i = 0; i < NK + NI - 1; i++) if (i !== NK - 1) { const a = i * 2; iI.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const iG = new THREE.BufferGeometry(); iG.setAttribute('position', new THREE.BufferAttribute(iP, 3).setUsage(THREE.DynamicDrawUsage)); iG.setIndex(iI); const ip = dizgi(iG, new THREE.MeshBasicMaterial({ color: KI, side: THREE.DoubleSide }), SC - .05); uc.add(ip);
    const cz = new Set(); grup.traverse(o => { const m = o.material; if (m && m.userData && !m.userData.u && m.color) cz.add(m); }); Kr = { cz: [...cz], ki: new THREE.Color(KI), sis: new THREE.Color(), oy: 0, cek: 0, cekT: 0, kok, zarf, sep, don, alev, uc, kum, fy, ip, iP, NK, NI, NF, U, uB, uG, uH, x: 0, y: -9, vx: 0, vy: 0, sq: yayli(1), yaw: yayli(), pit: yayli(), rol: yayli(), sal: yayli(), hop: 0, don0: 0, sev: 0, bakT: 0, bx: 0, by: 0, bosT: 2, kirpT: 2, kirp: 0, ag: 0, puf: 3, al: 0, dans: 0, K: Array.from({ length: NK }, () => ({ x: 0, y: 0, ox: 0, oy: 0 })), ux: 0, uy: -9, uvx: 0, uvy: 0, ilk: true, m4: new THREE.Matrix4(), qu: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), s: new THREE.Vector3() };
    MV.on('kes', e => { if (Yr.simdi === 'kir') { Kr.bakT = 1.3; Kr.bx = e.x; Kr.by = e.y; if (Kr.kirp <= 0 && Kr.kirpT < .4) Kr.kirpT = .6; } }); MV.on('seri', e => { if (Yr.simdi === 'kir' && !Kr.hop) { Kr.hop = .001; Kr.sev = 1.9; Kr.bx = e.x; Kr.by = e.y; } }); MV.on('devBitti', () => { Kr.sev = 3; if (!Kr.hop) Kr.hop = .001; });
  }
  function kirYurut(dt) {
    const k = Kr; if (!alan || !k) return; const mod = MV.durum.mod, solen = mod === 'kutlama' || mod === 'yumurta', bal = kirN % 2 === 0 || solen, sn = bal ? 40 : 26; dt = Math.min(dt, .05);
    if (solen && kirN % 2) { kirN++; kirT = 0; k.y = -9; } if (solen && kirT < 0) kirT = 0; kirT += dt * (solen && kirT / sn < .22 ? 3 : 1); if (solen && kirT / sn > .5) kirT = sn * .5;
    if (kirT >= sn) { kirN++; kirT = -11; k.ilk = true; } const gor = kirT >= 0; k.kok.visible = gor && bal; k.uc.visible = gor && !bal; if (!gor) { k.ilk = true; return; } if (dt <= 0 && !k.ilk) return;
    const q = kirT / sn, t = u.uT.value, uf = u.uUfuk.value, W = alan.w * .5, yon = kirN % 4 < 2 ? 1 : -1, f = (MV.ctx.kamera.position.z - KZ) / MV.ctx.kamera.position.z, g = R[1]; k.U.uTon.value.setRGB(.90 + .10 * g.x, .90 + .10 * g.y, .93 + .07 * g.z);
    k.bakT -= dt; k.sev -= dt; k.dans = MV.yak(k.dans, solen ? 1 : 0, 3, dt); const sevin = k.sev > 0 || k.dans > .5;
    /* oyunda çocuk onu meyve sanmasın: ufka iner, küçülür, solar; balonlu meyve havadayken tepenin ardına, kenara çekilir. Menüde ve sonda düğmelerin dışında, kenarda durur */
    const oyn = mod === 'oyun' || mod === 'dev' || (mod === 'durdu' && k.oy > .5), dug = mod === 'menu' || mod === 'son'; k.oy = k.ilk ? +oyn : MV.yak(k.oy, oyn ? 1 : 0, 1.6, dt); k.cekT -= dt; const CL = MV.kesme && MV.kesme.canli; if (CL) for (let i = 0; i < CL.length; i++) if (CL[i].guc === 'balon') k.cekT = 2.6; k.cek = MV.yak(k.cek, k.cekT > 0 ? 1 : 0, k.cekT > 0 ? 5 : 1.2, dt);
    k.sis.setRGB(R[1].x, R[1].y, R[1].z, THREE.SRGBColorSpace); const sa = .34 * k.oy; k.U.uSis.value.set(k.sis.r, k.sis.g, k.sis.b, sa); for (let i = 0; i < k.cz.length; i++) k.cz[i].color.copy(k.ki).lerp(k.sis, sa * 1.1);
    if ((k.kirpT -= dt) < 0) { k.kirp += dt / .17; if (k.kirp >= 1) { k.kirp = 0; k.kirpT = MV.kar(1.4, 4.2, (Math.sin(t * 7.3) + 1) / 2); } } const kp = k.kirp > 0 ? Math.sin(k.kirp * PI) : 0;
    const X = bal ? k.x : k.ux, Y = bal ? k.y : k.uy; if (k.bakT <= 0 && (k.bosT -= dt) < 0) { k.bosT = 2.6; const i = Math.floor(t / 2.6) % 3; k.bx = i ? X + (i > 1 ? 2.5 : 0) * -yon : 0; k.by = i ? Y + (i > 1 ? 1 : 0) : alan.y0 + 2; } // boşken: Feza'ya, gökyüzüne, dinozorlara
    const hx = MV.kis((k.bx - X) * .30, -1, 1), hy = MV.kis((k.by - Y) * .34, -1, 1), b = k.uG.uBak.value; b.x = MV.yak(b.x, hx, 11, dt); b.y = MV.yak(b.y, hy, 11, dt); k.uG.uKa.value = kp; k.uG.uSe.value = MV.yak(k.uG.uSe.value, sevin && (k.sev > .25 || Math.sin(t * 1.3) > -.2) ? 1 : 0, 16, dt); k.ag = MV.yak(k.ag, sevin ? 1 : k.bakT > .9 ? .35 : 0, 9, dt); k.uB.uAg.value = k.uH.uAg.value = k.ag;
    if (bal) {
      const r = Math.min(.80, alan.w * .062) * (1 - .30 * k.oy), kenar = W - r * 1.25, hed = -yon * MV.kar(dug ? kenar : oyn ? Math.min(kenar, W * MV.kar(.86, .60, q)) : W * MV.kar(.74, .34, MV.yum(0, 1, q)), kenar, k.cek) + (dug ? .06 : .16) * Math.sin(t * .33), yuk = MV.yum(0, .20, q) * (1 - MV.yum(.84, 1, q)), hy2 = uf - 1.5 * r / .8 + (4.35 * r / .8 + .35 * (u.uOy.value - 1)) * yuk + .10 * Math.sin(t * .8) + k.dans * .16 * Math.abs(Math.sin(t * 3.1)), alc = alan.y0 + uzak(k.ilk ? hed : k.x) * u.uOy.value + r * (1.02 - 2.5 * (1 - yuk)) + .05 * Math.sin(t * .8), hyA = MV.kar(hy2, alc, k.oy) - 3.2 * r * k.cek;
      if (k.ilk) { k.x = hed; k.y = hyA; k.vx = k.vy = 0; k.ilk = false; k.sal.x = k.sal.v = 0; k.hop = 0; k.don0 = 0; }
      if ((k.puf -= dt) < 0) { k.puf = q < .2 ? 1.5 : 4.4; k.al = 1; k.vy += .42; k.sq.v += .75; } k.al = MV.yak(k.al, 0, 2.2, dt);                                              // ocak püfler, zarf dolar
      if (k.hop > 0) { const o = k.hop; k.hop += dt; if (k.hop < .20) k.sq.v -= 9 * dt; else if (o < .20) { k.vy += 2.5 - 1.5 * k.oy; k.sq.v += 3.4; } k.don0 = 2 * PI * (1 - Math.pow(1 - MV.kis((k.hop - .20) / 1.0, 0, 1), 3)); if (k.hop > 1.7) { k.hop = 0; k.don0 = 0; } } // hazırlık → zıpla, dön → yerleş
      const ax = (hed - k.x) * 2.2 - k.vx * 1.9, ay = (hyA - k.y) * 5 - k.vy * 2.6; k.vx += ax * dt; k.vy += ay * dt; k.x += k.vx * dt; k.y += k.vy * dt;
      const sq = yayYur(k.sq, 1 + MV.kis(k.vy * .05, -.07, .10), 120, 9, dt), ds = k.dans * .20 * Math.sin(t * 3.1); yayYur(k.yaw, hx * .55 + k.dans * .3 * Math.sin(t * 1.55), 26, 7, dt); yayYur(k.pit, -hy * .24, 26, 7, dt); yayYur(k.rol, ds - k.vx * .10 + .035 * Math.sin(t * .9), 40, 6, dt); yayYur(k.sal, 0, 17, 1.5, dt); k.sal.v += (-ax * .55 - k.rol.v * .5) * dt;
      k.kok.position.set(k.x * f, k.y * f, KZ); k.kok.scale.setScalar(r * f); k.don.rotation.set(k.pit.x, k.yaw.x + k.don0, k.rol.x, 'ZXY'); k.zarf.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); const al = k.rol.x; k.sep.position.set(1.18 * sq * Math.sin(al), -1.18 * sq * Math.cos(al), 0); k.sep.rotation.set(0, k.yaw.x * .35 + k.don0, al * .3 + k.sal.x, 'ZXY'); const a = k.al; k.alev.visible = a > .04; k.alev.scale.set(.9 * a * (1 + .12 * Math.sin(t * 31)), 1.1 * a * (1 + .16 * Math.sin(t * 23)), .9 * a); k.alev.position.y = -.20 + .14 * a;
    } else {
      const r = Math.min(.80, alan.w * .058) * (1 - .26 * k.oy), yuk = MV.yum(0, .16, q) * (1 - MV.yum(.86, 1, q)), es = .5 + .5 * Math.sin(t * .47) * Math.sin(t * .31 + 1), hed = yon * Math.min(W - r * 1.1, dug ? W - r * 1.15 : W * .78 + .35 * Math.sin(t * .62)), hy2 = uf - 1.3 + (4.45 - 1.35 * k.oy) * yuk + .30 * Math.sin(t * .83 + 1) * yuk;
      if (k.hop > 0) { const o = k.hop; k.hop += dt; if (o < .15 && k.hop >= .15) { k.uvy += 2.6; k.uvx -= yon * 1.2; } k.don0 = 2 * PI * MV.yum(.15, 1.0, k.hop); if (k.hop > 1.5) { k.hop = 0; k.don0 = 0; } }               // seride takla
      if (k.ilk) { k.ux = hed; k.uy = hy2; k.uvx = k.uvy = 0; k.hop = 0; k.don0 = 0; }
      const ax = (hed - k.ux) * 4 - k.uvx * 2 + Math.sin(t * 2.1) * es * 1.6, ay = (hy2 - k.uy) * 6 - k.uvy * 2.4 + Math.sin(t * 2.9 + 1) * es * 1.2; k.uvx += ax * dt; k.uvy += ay * dt; k.ux += k.uvx * dt; k.uy += k.uvy * dt;
      yayYur(k.rol, -yon * .20 - k.uvx * .22 + .10 * es * Math.sin(t * 2.4), 34, 5, dt); yayYur(k.yaw, hx * .30 - yon * .15 + .12 * Math.sin(t * 1.9), 26, 5, dt); yayYur(k.pit, -.20 - k.uvy * .10 + .08 * Math.sin(t * 2.6), 26, 5, dt);
      k.uc.position.set(0, 0, KZ); k.uc.scale.setScalar(f); k.kum.position.set(k.ux, k.uy, 0); k.kum.scale.setScalar(r); k.kum.rotation.set(k.pit.x, k.yaw.x, k.rol.x + k.don0, 'ZXY');
      const T = k.K, L = 1.95 * r * 1.35 / (k.NK - 1) * 1.45, ro = k.rol.x + k.don0, bx = k.ux + Math.sin(ro) * 1.20 * r, by = k.uy - Math.cos(ro) * 1.20 * r, ruz = -yon * (3.0 + 2.6 * es);                                                                     // kuyruk: verlet
      if (k.ilk) { T.forEach((n, i) => { n.x = n.ox = bx - yon * i * L * .3; n.y = n.oy = by - i * L * .95; }); k.ilk = false; }
      const s = Math.exp(-2.1 * dt); for (let i = 1; i < T.length; i++) { const n = T[i], w = i / T.length, vx = (n.x - n.ox) * s, vy = (n.y - n.oy) * s; n.ox = n.x; n.oy = n.y; const c = T[Math.min(i + 1, T.length - 1)], a = T[i - 1], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1, tur = Math.sin(t * 5.6 - i * .66) * (13 + 9 * es) * (.35 + w); n.x += vx + (ruz * .8 - dy / l * tur) * dt * dt; n.y += vy + (-.4 + dx / l * tur) * dt * dt; }
      for (let j = 0; j < 7; j++) { T[0].x = bx; T[0].y = by; for (let i = 2; i < T.length; i++) { const a = T[i - 2], c = T[i], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1e-4; if (l < L * 1.78) { const h = (l - L * 1.78) / l * .35; if (i > 2) { a.x += dx * h; a.y += dy * h; } c.x -= dx * h; c.y -= dy * h; } } // katlanmasın
        for (let i = 1; i < T.length; i++) { const a = T[i - 1], c = T[i]; let dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1e-4, h = (l - L) / l; if (i > 1) { h *= .5; a.x += dx * h; a.y += dy * h; } c.x -= dx * h; c.y -= dy * h; } }
      const P = k.iP, sr = (i, x, y, nx, ny, w, z) => { P[i * 6] = x + nx * w; P[i * 6 + 1] = y + ny * w; P[i * 6 + 3] = x - nx * w; P[i * 6 + 4] = y - ny * w; P[i * 6 + 2] = P[i * 6 + 5] = z; };
      for (let i = 0; i < T.length; i++) { const a = T[Math.max(0, i - 1)], c = T[Math.min(T.length - 1, i + 1)], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1; sr(i, T[i].x, T[i].y, -dy / l, dx / l, .020 * (1 - .4 * i / T.length), 0); }
      const x1 = yon * W * .30, y1 = uf - 1.2; for (let i = 0; i < k.NI; i++) { const w = i / (k.NI - 1), sar = 4 * w * (1 - w) * (.35 + .10 * Math.sin(t * 1.7)), x = MV.kar(k.ux, x1, w) + .03 * Math.sin(t * 3 - i * .7) * w * (1 - w) * 4, y = MV.kar(k.uy, y1, w) - sar, dx = x1 - k.ux, dy = y1 - k.uy - (1 - 2 * w) * 1.4, l = Math.hypot(dx, dy) || 1; sr(k.NK + i, x, y, -dy / l, dx / l, .009, -.12); } k.ip.geometry.attributes.position.needsUpdate = true;
      for (let i = 0; i < k.NF; i++) { const j = 3 + Math.round(i * (k.NK - 4) / (k.NF - 1)), a = T[j - 1], c = T[Math.min(j + 1, T.length - 1)], an = Math.atan2(c.y - a.y, c.x - a.x) + PI / 2, sc = r * 1.05 * (1 - .06 * i); k.e.set(.35 * Math.sin(t * 4 - i), .55 * Math.sin(t * 3.3 - i * 1.1), an); k.m4.compose(k.v.set(T[j].x, T[j].y, .05), k.qu.setFromEuler(k.e), k.s.setScalar(sc)); k.fy.setMatrixAt(i, k.m4); } k.fy.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---------- durum ---------- */
  let hava = null, hedef = null, H4 = null, gun = [0, 0, 0, 0, 0], gecis = 0, hedefK = 1, oyunK = 0, menude = true, sonDalga = 0, px = 0, py = 0, parHiz = 0, parX = 0, basG = .35, sevH = 0, alan = null, basladi = false;
  const Z = [new THREE.Vector3()], esk = [];
  function havaAyar(ad, hemen) { const h = H4 && H4[ad]; if (!h || h === hava) return; hava = hedef = h; gecis = hemen ? 9 : 1; if (hemen) havaYurut(99); }
  function havaYurut(dt) { if (gecis <= 0) return; const k = 1 - Math.exp(-dt * 1.3); let f = 0; for (let i = 0; i < NR; i++) { const a = R[i], b = hedef.r[i]; a.x += (b[0] - a.x) * k; a.y += (b[1] - a.y) * k; a.z += (b[2] - a.z) * k; f += Math.abs(a.x - b[0]) + Math.abs(a.y - b[1]) + Math.abs(a.z - b[2]); }
    for (let i = 0; i < 5; i++) { gun[i] += (hedef.g[i] - gun[i]) * k; f += Math.abs(hedef.g[i] - gun[i]); } gunYaz(); if (f < .004) gecis = 0; }
  function gunYaz() { if (!alan) return; const uf = u.uUfuk.value; u.uGun.value.set(gun[0] * alan.w * .5, uf + gun[1] * (alan.y1 - uf), gun[2], gun[3]); u.uGun2.value.x = gun[4]; }
  function salla(x, guc) { const d = u.uDalga.value[sonDalga = (sonDalga + 1) % 4]; d.set(x, 0, guc === undefined ? .5 : guc, 0); }

  MV.arkaplan = { salla, hava: havaAyar, u };

  /* ---------- yerler ---------- */
  const Yr = { simdi: null }; let ctx0 = null, cimAg = null, haleGuc = .45, gec = null, sirada = null, kusHedef = 1;
  const nefes = () => MV.nefes ? MV.nefes() : new Promise(t => { if (MV.elle || document.hidden) setTimeout(t, 0); else requestAnimationFrame(() => t()); });
  const yerAl = ad => YER[ad] || (YER[ad] = { palet: ILK[ad] || ILK.kir });
  async function yerKur(ad) { // bir kez; hata olursa ortak çerçeve yine çalışır
    const y = yerAl(ad); if (y.soz) return y.soz; y.hava = havalar(y.palet); y.grup = new THREE.Group(); y.grup.name = 'yer_' + ad; y.grup.visible = false;
    return y.soz = (async () => { try { if (y.kur) await y.kur(ctx0, y.grup); } catch (e) { MV.hata(e, 'yer ' + ad); } if (MV.hazir && MV.isitParca) try { await MV.isitParca(y.grup); y.isindi = true; } catch (e) { MV.hata(e, 'yer ısıtma'); } y.grup.visible = false; ctx0.sahne.add(y.grup); y.kuruldu = true; })();
  }
  const cagir = (y, f, a, b) => { if (y && y.kuruldu && y[f]) try { y[f](a, b); } catch (e) { MV.hata(e, 'yer ' + f); } };
  const MODH = m => m === 'son' ? 'kutlama' : DORT.indexOf(m) >= 0 ? m : m === 'yumurta' ? 'kutlama' : 'oyun';
  function yerGiy(ad) { // anında değiştir (perdenin altında ya da açılışta)
    const y = yerAl(ad), p = y.palet, k = p.kat || {}; for (const a in YER) if (YER[a].grup) YER[a].grup.visible = a === ad; Yr.simdi = ad; H4 = y.hava; hava = null; havaAyar(MODH(MV.durum.mod), true);
    KAT.forEach((a, i) => { u.uKat.value[i] = k[a] === false || (p.tepe === false && i < 4) || (p.zemin === false && i > 3) ? 0 : 1; }); vadiGor(); if (cimAg) cimAg.visible = p.cim !== false; u.uBulV.value = p.bulut === false ? 0 : 1; u.uYuz.value = p.yuz === 'uykulu' ? -1 : 1; u.uKusH.value = p.kusHale || 0; kusHedef = p.kus || 1;
    haleGuc = p.hale === undefined ? .45 : p.hale; if (MV.hale) MV.hale.guc = haleGuc; const g = p.golge || ['0f4233', .42], c = H(g[0]); Yr.golge.value.set(c[0], c[1], c[2], g[1]); if (MV.ortam) MV.ortam.value.set('#' + (p.ortam || 'ffffff'));
    if (alan) cagir(y, 'boyut', alan); cagir(y, 'guncelle', 0, MV.zaman.t);
  }
  /* perde: yaprak yaprak dalga (tek çizim, yalnız geçişte). uP.x giren kenar, uP.y çıkan kenar */
  const uPer = { uP: { value: new THREE.Vector4(-1, -1, 0, 0) }, uPR: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(1, 1, 1)) } }; let perde = null;
  function perdeKur() {
    perde = ag(geo({ position: [[-1, -1, 0, 3, -1, 0, -1, 3, 0], 3] }), new THREE.ShaderMaterial({ uniforms: Object.assign({ uAlan: u.uAlan }, uPer), transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'uniform vec4 uAlan; varying vec2 vP; void main(){ vP=position.xy*uAlan.xy*.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; varying vec2 vP; uniform vec4 uAlan,uP; uniform vec3 uPR[4];
      float yuv(float d,float y){ return min(d,length(vec2(max(d,0.),mod(y,2.3)-1.15))-1.18); }                          // yuvarlak dilimli kenar (d: düz kenara uzaklık)
      float motif(vec2 p){ vec2 h=floor(p/1.9), q=(fract(p/1.9)-.5)*1.9; float r=fract(sin(dot(h,vec2(12.7,78.2)))*437.5), a=r*6.28+uP.z*(r-.5)*1.6, l; q+=vec2(r-.5,fract(r*7.)-.5)*.7; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; l=length(q); float b=.30+.12*fract(r*13.);
        if(uP.w<.5) return max(length(vec2(abs(q.x)+b*.75,q.y))-b*1.25,.022-abs(q.x+.0*q.y));                              // yaprak
        if(uP.w<1.5) return abs(l-b*.75)-.045;                                                                             // kabarcık
        float t=atan(q.y,q.x);
        if(uP.w<2.5){ t=abs(mod(t,1.0472)-.5236); vec2 k=l*vec2(cos(t),sin(t)); return min(max(k.y-.035,k.x-b),length(k-vec2(b*.72,.09))-.05); } // kar tanesi
        t=abs(mod(t,1.2566)-.6283)/.6283; return l-b*mix(.52,1.,pow(1.-t,1.0)*1.); }                                       // yıldız
      void main(){ float L=uAlan.x*.5+uAlan.y*.18, s=vP.x+vP.y*.36, y=vP.y-vP.x*.36+20., w=length(vec2(dFdx(s),dFdy(s)))*1.2; vec4 r=vec4(0.); float m=motif(vec2(s-uP.z*.5,y));
        for(int k=0;k<4;k++){ float i=float(k), e=mix(-L-1.3,L+4.4,uP.x)-i*1.4, c=mix(-L,L+5.6,uP.y)-(3.-i)*1.4; if(uP.y<=0.) c=-99.;
          float d=max(yuv(s-e,y+i*1.15),yuv(c-s,y+.6+i*1.15)), ic=smoothstep(w,-w,d); if(ic<.002) continue;
          vec3 b=uPR[k]; b=mix(b,min(b*1.06+.09,1.),smoothstep(w,-w,m)*.62); b=mix(b,min(b*1.10+.05,1.),smoothstep(-.9,.0,d)*.6);
          b=mix(vec3(.17,.082,.25),b,smoothstep(w,-w,d+.085)); r=mix(r,vec4(b,1.),ic); }
        gl_FragColor=r; }` }), 9000); perde.visible = false; ctx0.sahne.add(perde);
  }
  function perdeRenk(p) { const L = p.perde || ILK.kir.perde; for (let i = 0; i < 4; i++) { const c = H(L[i % L.length]); uPer.uPR.value[i].set(c[0], c[1], c[2]); } }
  /* geçiş: gir (.6 sn) → altında kur + ısıt + değiştir → çık (.65 sn) */
  function yerSec(ad) {
    if (!(ad in MV.YERLER) && !YER[ad]) return Promise.resolve(); if (gec) { if (gec.ad === ad) { sirada = null; return gec.soz; } sirada = ad; return gec.soz.then(() => gec ? gec.soz : undefined); } if (!perde || !Yr.simdi) { if (MV.kayit) MV.kayit.v.yer = ad; return Promise.resolve(); } // açılış sürüyor: kurulum bunu okur
    if (ad === Yr.simdi) return Promise.resolve();
    const g = gec = { ad, faz: 0, t: 0, hazir: false, L: null }; g.soz = new Promise(t => { g.bitti = t; }); perdeRenk(yerAl(ad).palet); perde.visible = true; uPer.uP.value.set(0, 0, 0, Math.max(0, ['kir', 'kumsal', 'kar', 'gece'].indexOf(ad)));
    if (MV.kayit && MV.kayit.v.yer !== ad) { MV.kayit.v.yer = ad; MV.kayit.yaz(); } return g.soz;
  }
  const geri = [];
  function yerYurut(dt) {
    const g = gec; if (!g) return; const P = uPer.uP.value; P.z += dt;
    if (g.faz === 0) { g.t += dt / .6; P.x = Math.min(1, g.t); if (g.t >= 1) { g.faz = 1; const y = yerAl(g.ad), yeni = !y.kuruldu; yerKur(g.ad).then(() => { if (yeni && !y.isindi) { g.L = []; y.grup.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) g.L.push(o); }); } g.hazir = true; }); } return; }
    if (g.faz === 1) { if (!g.hazir) return; while (geri.length) { const o = geri.pop(); o[0].visible = o[1]; o[0].frustumCulled = o[2]; if (o[0].isInstancedMesh) o[0].count = o[3]; }
      if (Yr.simdi !== g.ad) { yerGiy(g.ad); if (g.L && g.L.length) g.L.forEach(o => { o.userData.gor = o.visible; o.visible = false; }); }
      if (g.L && g.L.length) { for (let i = 0; i < 2 && g.L.length; i++) { const o = g.L.pop(); geri.push([o, o.userData.gor, o.frustumCulled, o.count]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; } return; } // ilk kez: karede iki parça derlenir, perdenin altında
      g.faz = 2; g.t = 0; MV.olay('yer', { yer: g.ad }); return; }
    g.t += dt / .65; P.y = Math.max(.0001, Math.min(1, g.t)); if (g.t >= 1) { perde.visible = false; gec = null; if (sirada) { const a = sirada; sirada = null; yerSec(a); } g.bitti(); }
  }
  MV.yer = Object.assign(Yr, { liste: YER, sec: yerSec, nefes, gerec, ag, geo, u, salla, golge: { value: v4(.06, .26, .20, .42) }, R: ad => R[YUVA.indexOf(ad)], zeminY: x => alan ? alan.y0 + cayir(x) * u.uOy.value : 0,
    ekle(ad, t) { const y = YER[ad] = Object.assign({}, t); y.palet = y.palet || ILK[ad] || {}; } });
  MV.yer.ekle('kir', { palet: ILK.kir, kur: kirKur, guncelle: kirYurut });
  Object.defineProperty(MV.yer, 'geciste', { get: () => !!gec });
  MV.ekle({
    ad: 'arkaplan', sira: 10,
    async kur(ctx) { // parça parça: açılış resmi akıcı kalsın
      ctx0 = ctx; u.uTx.value = bulutDokusu(ctx.cizici); ctx.sahne.add(gokyuzu()); await nefes(); ctx.sahne.add(bulutlar(), vadiA = vadi(0), vadiB = vadi(1)); await nefes(); ctx.sahne.add(cimAg = cim()); perdeKur(); await nefes();
      const ilk = MV.kayit && MV.kayit.v.yer || 'kir'; await yerKur(ilk); yerGiy(ilk); MV.on('hazir', () => MV.olay('yer', { yer: Yr.simdi, ilk: true })); MV.on('yerSec', e => { yerSec(e.yer); }); u.uK.value = 1; u.uKusG.value = .8;
      MV.on('mod', e => { if (e.mod === 'durdu' || e.once === 'durdu') return; menude = e.mod === 'menu'; havaAyar(MODH(e.mod)); if (e.mod === 'oyun') hedefK = oyunK = MV.durum.gokkusagi || 0; else if (e.mod !== 'menu') hedefK = Math.max(oyunK, 1); sevH = e.mod === 'dev' ? .55 : e.mod === 'kutlama' ? 1 : e.mod === 'son' ? .6 : 0; });
      MV.on('gokkusagi', e => { oyunK = e.k; if (!menude) hedefK = e.k; if (e.renk >= 0) u.uParlak.value.set(-.25, 1, 0, 0); basG = 1.25; if (e.k >= .999 && sevH < 1) sevH = 1; });
      MV.on('kap', e => { salla(e.x, .32); }); MV.on('zipla', e => { salla(e.x, e.guc === undefined ? .6 : e.guc); });
      MV.on('kes', () => { basG = Math.max(basG, .9); }); MV.on('seri', e => { salla(e.x, .4); }); MV.on('devBitti', e => { salla(e.x, 1); u.uParlak.value.set(-.25, 1, 0, 0); });
      MV.on('parmak', e => { if (e.faz === 'birak') return; px = e.x; py = e.y; if (e.faz === 'cek' && alan && e.y < alan.y0 + 1.9) { parX = e.x; parHiz = MV.kis(parHiz + (e.x - e.px) * .9, -1.1, 1.1); } });
    },
    guncelle(dt, t) {
      const g = MV.ctx.dtGercek; u.uT.value += dt; havaYurut(g); if (gec) yerYurut(g); cagir(YER[Yr.simdi], 'guncelle', dt, t);
      u.uKay.value.x = MV.yak(u.uKay.value.x, -px * .045 + Math.sin(u.uT.value * .11) * .10, 1.6, g); u.uKay.value.y = MV.yak(u.uKay.value.y, -py * .012, 1.6, g);
      if (menude) hedefK = 1; u.uK.value = hedefK < u.uK.value ? Math.max(hedefK, MV.yak(u.uK.value, hedefK, 1.8, g) - .16 * g) : MV.yak(u.uK.value, hedefK, 4, g); if (Math.abs(u.uK.value - hedefK) < .0008) u.uK.value = hedefK;
      u.uKusG.value = MV.yak(u.uKusG.value, (menude ? .92 : 1) * kusHedef, 1.5, g); basG = MV.yak(basG, .42, 1.6, g); u.uBas.value = basG * (.85 + .15 * Math.sin(u.uT.value * 3));
      const p = u.uParlak.value; if (p.y > 0) { p.x += g * .95; if (p.x > 1.35) p.y = 0; } else if (sevH > .5 && u.uSevinc.value > .5) { p.z += g; if (p.z > 1.1) { p.z = 0; p.x = -.25; p.y = .7; } }
      u.uSevinc.value = MV.yak(u.uSevinc.value, sevH, 1.8, g); if (u.uSevinc.value < .002) u.uSevinc.value = 0;
      u.uGul.value = MV.yak(u.uGul.value, menude || sevH > .5 || (YER[Yr.simdi] && YER[Yr.simdi].palet.yuzHep) ? 1 : 0, 2, g);
      for (let i = 0; i < 4; i++) u.uDalga.value[i].y += dt;
      parHiz = MV.yak(parHiz, 0, 3.5, g); const q = u.uParmak.value; q.x = parX; q.z = MV.yak(q.z, parHiz, 12, g); q.w = 1;
    },
    boyut(a) {
      alan = a; u.uAlan.value.set(a.w, a.h, a.y0, a.y1); const oy = 1 + (a.h / 12 - 1) * .45; u.uOy.value = oy; const uf = a.y0 + 3.2 * oy; u.uUfuk.value = uf; u.uYari.value = a.w * .5 * (1 - 2 / (a.h / 2 / Math.tan(PI / 12)));
      let Rx = Math.min(a.w * .462, a.h * .79), Ry = Rx, us = Math.min(MV.guvenli ? MV.guvenli.ust : a.y1 - .4, a.y1 - .4) - .24, cy = us - Ry; /* tepe, iPad'in kararan üst şeridinin altında */ if (cy > uf + .95) { cy = uf + .7; Ry = Math.min(us - .9 - cy, Rx * 1.5); } // dikeyde uzunca yay
      u.uKus.value.set(0, cy, Ry, Math.sqrt(Ry * Rx) * .0355); u.uKusB.value = Rx / Ry; gunYaz(); cagir(YER[Yr.simdi], 'boyut', a);
    }
  });
})();
