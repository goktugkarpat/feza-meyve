/* Meyveler 4: ahududu, ejder (ejder meyvesi), incir. Sahibi: meyve4 ajanı. Karlı tepe ve ışıklı gece yerlerinde gelir: koyu gökte de seçilsin diye kenarlarında sıcak ışık var.
   Çatı ve GLSL yardımcıları meyve.js'ten (kure, dizi, sarma, KESIT, KABUK). Gövdeler birkaç kapalı parçadan oluşan tek ağdır; kesme.js hepsini birlikte keser:
   ahududunun taneleri ve İÇİNDEKİ GERÇEK BOŞLUK, ejderin pulları kesilen yerde bölünür. */
(function () {
  'use strict';
  const M = MV.meyve; if (!M || !M.ekle) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, F = x => { const s = (+x).toFixed(4); return s.indexOf('.') < 0 ? s + '.' : s; };
  const { boya, dizi, diziDeger, diziGLSL, profil, kure, birlestir, yaprak, sarma, don, sapYap, lokma, ekle, YAPRAK } = M, { KESIT, KABUK } = M.GL;
  const uvKoy = (g, x) => { const n = g.attributes.position.count, u = g.attributes.uv; g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => i % 2 ? (u ? u.getY(i >> 1) : 0) : (u ? u.getX(i >> 1) : 0) + x), 2)); return g; };
  const adla = (gl, ek) => gl.replace(/\bro\(/g, 'ro' + ek + '(').replace(/\bfF\(/g, 'fF' + ek + '(');
  /* sıcak kenar ışığı: gölgeden önce rengi 1'in üstüne iter, gölgeli yanda da parlak kalır */
  const KENAR = (renk, k, e = .55) => `{ float kn=1.-max(dot(normalize(vN),normalize(-vG)),0.); c=mix(c,${renk}*1.35,smoothstep(${F(e)},1.,kn)*${F(k)}); }`;

  /* ---------- 2B simgeler (baloncuk ve seçim): 0 0 100 100, mürekkep çizgili, kimliksiz ---------- */
  const MUR = '#2b1540', svg = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><g stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`, yol = (d, f, k = 5, r = MUR) => `<path d="${d}" fill="${f}"${k ? ` stroke="${r}" stroke-width="${k}"` : ''}/>`, dai = (x, y, r, f, k = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${k ? ` stroke="${MUR}" stroke-width="${k}"` : ''}/>`;
  const damla = (x, y, a, r, f) => `<path d="M0 ${-r * 1.5}Q${r * 1.1} 0 ${r * .8} ${r * .5}A${r} ${r} 0 0 1 ${-r * .8} ${r * .5}Q${-r * 1.1} 0 0 ${-r * 1.5}Z" transform="translate(${x} ${y}) rotate(${a})" fill="${f}"/>`;
  const SIMGE = {
    ahududu: (() => { const T = [[50, 82, 11], [36, 70, 11.5], [64, 70, 11.5], [27, 54, 12], [73, 54, 12], [31, 38, 11.5], [69, 38, 11.5], [50, 34, 12], [50, 66, 12.5], [39, 52, 12.5], [61, 52, 12.5]]; // arkadan öne
      return svg(T.map(t => dai(t[0], t[1], t[2], MUR, 6)).join('') + T.map(t => dai(t[0], t[1], t[2], '#ff3f8a', 2.6) + dai(t[0] - 1.5, t[1] - 1.8, t[2] * .68, '#ff78ae') + dai(t[0] - 3.6, t[1] - 4, 2.6, '#fff')).join('') + yol('M50 30C40 34 30 32 24 24C33 21 38 21 43 22C40 17 40 12 42 8C47 11 49 14 50 18C53 13 57 10 62 9C62 14 60 19 57 22C63 20 70 21 76 25C69 32 60 34 50 30Z', '#5cc84a', 4.5)); })(),
    ejder: svg(yol('M50 22C46 15 40 9 32 6C31 14 33 21 38 27C32 25 26 25 20 27C24 34 28 38 32 40C22 46 13 48 6 47C9 56 15 62 22 65C20 71 16 76 11 79C20 84 29 84 35 83C40 92 45 95 50 95C55 95 60 92 65 83C71 84 80 84 89 79C84 76 80 71 78 65C85 62 91 56 94 47C87 48 78 46 68 40C72 38 76 34 80 27C74 25 68 25 62 27C67 21 69 14 68 6C60 9 54 15 50 22Z', '#6fd14c', 5.5) + yol('M50 26C70 28 82 44 80 62C78 77 65 86 50 86C35 86 22 77 20 62C18 44 30 28 50 26Z', '#ff2f9a', 3.5) + yol('M50 35C64 36 73 48 72 61C71 72 60 79 50 79C40 79 29 72 28 61C27 48 36 36 50 35Z', '#fff', 0)
      + [[50, 45, 10], [39, 52, 40], [61, 52, -30], [50, 60, 80], [37, 65, -20], [63, 65, 50], [44, 72, 15], [57, 72, -40]].map(t => damla(t[0], t[1], t[2], 3.3, MUR)).join('')),
    incir: svg(yol('M49 20C48 13 51 8 57 5L62 10C58 13 57 16 57 21Z', '#7ac943', 4.5) + yol('M44 18C42 32 33 38 22 50C10 63 14 94 50 94C86 94 90 63 78 50C67 38 60 32 58 18C54 14 48 14 44 18Z', '#8b3cc9', 5.5) + yol('M46 20C45 34 37 41 26 53C22 58 20 64 21 70C26 54 40 42 50 21Z', '#b873ea', 0) + yol('M51 37C49 46 42 51 36 57C27 67 32 85 51 85C70 85 75 67 66 57C60 51 54 46 51 37Z', '#fff3cc', 0) + yol('M51 49C48 55 43 58 40 63C35 71 40 79 51 79C62 79 67 71 62 63C59 58 54 55 51 49Z', '#ff5a72', 0)
      + dai(51, 68, 5, '#ffb978') + [[51, 57, 0], [43, 66, -60], [59, 66, 60], [46, 74, -140], [56, 74, 140]].map(t => damla(t[0], t[1], t[2], 2.4, '#ffe58a')).join(''))
  };

  /* ================= AHUDUDU ================= */
  (function () {
    const cekA = dizi(profil([[0, .80], [.42, .80], [.74, .62], [.87, .28], [.75, -.22], [.49, -.70], [.22, -1.0], [0, -1.06]]), 14), oyA = dizi(profil([[0, .64], [.27, .61], [.43, .40], [.44, .08], [.33, -.28], [.16, -.50], [0, -.56]]), 12);
    const RC = f => diziDeger(cekA, f), RO = f => diziDeger(oyA, f), nok = f => [RC(f) * Math.sin(f), RC(f) * Math.cos(f)];
    /* tane sıraları: dipten yukarı eşit aralıkla */
    const S = [], ARA = .475; { let bir = nok(PI), yol = 0, hedef = 0; for (let i = 0; i <= 900 && S.length < 6; i++) { const f = PI - i / 900 * (PI - .3), n = nok(f); yol += Math.hypot(n[0] - bir[0], n[1] - bir[1]); bir = n; if (yol >= hedef) { const j = S.length, m = j ? Math.max(5, Math.round(2 * PI * n[0] / .535)) : 1; S.push({ rx: j ? n[0] : 0, y: n[1], m, b: j * 1.13, r: [.29, .315, .33, .335, .325, .30][j], f }); hedef += ARA; } } }
    const say = S.length, merkez = (j, i) => { const s = S[j], a = s.b + (i + .10 * Math.sin(i * 2.4 + j * 1.7)) / s.m * 2 * PI; return V(s.rx * Math.cos(a), s.y + (j ? .035 * Math.sin(i * 3.7 + j * 2.1) : 0), s.rx * Math.sin(a)); };
    const dizG = (ad, k) => `const float ${ad}[${say}]=float[${say}](${S.map(s => F(s[k])).join()});`;
    const TANE = dizG('sX', 'rx') + dizG('sY', 'y') + dizG('sM', 'm') + dizG('sB', 'b') + dizG('sR', 'r') + `
      vec4 C1; float d1,d2,no;                                                                    // en yakın tane: merkez+yarıçap, uzaklık, ikinci uzaklık, numara
      void enY(vec3 p){ d1=9.; d2=9.; float a=atan(p.z,p.x); for(int j=0;j<${say};j++){ float M=sM[j], fj=float(j), u0=floor((a-sB[j])/6.28318*M); for(int k=0;k<2;k++){ if(j==0&&k==1) break; float id=mod(u0+float(k)+M,M), s=sB[j]+(id+.10*sin(id*2.4+fj*1.7))/M*6.28318;
        vec3 C=vec3(sX[j]*cos(s),sY[j]+(j==0?0.:.035*sin(id*3.7+fj*2.1)),sX[j]*sin(s)); float d=length(p-C)-sR[j]; if(d<d1){ d2=d1; d1=d; C1=vec4(C,sR[j]); no=id+fj*17.; } else d2=min(d2,d); } } }`;
    /* tane: yarım küre + kapalı taban */
    const tane = (c, r, y, kes, hal) => { const z = y.clone().normalize(), x = V().crossVectors(Math.abs(z.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), z).normalize(), w = V().crossVectors(z, x), P = [], I = []; const k = (a, b, q) => { const v = c.clone().addScaledVector(z, Math.cos(a) * r * q).addScaledVector(x, Math.sin(a) * Math.cos(b) * r * q).addScaledVector(w, Math.sin(a) * Math.sin(b) * r * q); P.push(v.x, v.y, v.z); };
      k(0, 0, 1); hal.forEach(a => { for (let j = 0; j < kes; j++) k(a, j / kes * 2 * PI, 1.03); }); for (let j = 0; j < kes; j++) { const e = (j + 1) % kes; I.push(0, 1 + j, 1 + e); for (let h = 0; h + 1 < hal.length; h++) { const a = 1 + h * kes; I.push(a + j, a + kes + j, a + e, a + e, a + kes + j, a + kes + e); } } const t = 1 + (hal.length - 1) * kes, u = P.length / 3; k(PI, 0, .75); for (let j = 0; j < kes; j++) I.push(u, t + (j + 1) % kes, t + j); return M.ag(P, I); }; // taban öze gömülü sivri: kesitte öz ile tane arasında aralık kalmaz
    function govdeYap(kes, hal, a, b) {
      const L = [uvKoy(kure(f => RC(f) + .12, a[0], a[1]), 1)], ic = kure(RO, b[0], b[1]), ix = Array.from(ic.index.array); for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } ic.setIndex(ix); ic.computeVertexNormals(); L.push(uvKoy(ic, 5)); // oyuk: yüzü içe bakar
      S.forEach((s, j) => { for (let i = 0; i < s.m; i++) { const c = merkez(j, i), e = 1e-2, p = nok(s.f - e), q = nok(Math.min(s.f + e, PI)), nx = -(q[1] - p[1]), ny = q[0] - p[0], a = Math.atan2(c.z, c.x); L.push(uvKoy(tane(c, s.r, j ? V(nx * Math.cos(a), ny, nx * Math.sin(a)) : V(0, -1, 0), kes, hal), 1)); } });
      const g = birlestir(L); g.deleteAttribute('dn'); MV.yumusakN(g); const dn = g.attributes.dn, n0 = L[0].attributes.position.count + L[1].attributes.position.count; for (let i = 0; i < n0; i++) { const v = V().fromBufferAttribute(dn, i).setLength(2e-3); dn.setXYZ(i, v.x, v.y, v.z); } return g; // öz ve oyuk mürekkep çizgisi almasın (çizgilerini boya çizer)
    }
    const ON = `uniform mat3 normalMatrix;\nvec3 gN; vec3 asilN(){ return vN; }\n#define vN gN\n` + TANE + adla(diziGLSL(oyA), 'o');   // gN: tane tane hesaplanan gölge dikmesi
    const kabuk = boya({ isl: 1, on: ON, desen: `gN=asilN(); float px2=px; enY(p); float y=p.y;
      if(vU.x>4.){ c=mix(R(255.,150.,178.),R(255.,206.,214.),smoothstep(-.5,.5,y)); float an=atan(p.z,p.x); c=mix(c,R(255.,226.,226.),smoothstep(.55,.9,.5+.5*cos(an*16.+3.*sin(y*7.)))*.7); isl=0.; }  // içindeki boşluk
      else { vec3 nd=normalize(p-C1.xyz), nb=normalize(vec3(p.x,p.y*.8,p.z)); gN=normalMatrix*normalize(mix(nd,nb,.24)); float tn=hs(vec2(no,3.));
        c=mix(R(255.,40.,122.),R(255.,100.,160.),smoothstep(-1.1,.9,y)*.7+.4*(tn-.5)); float yk=dot(nd,nb); c=mix(c,R(232.,16.,96.),smoothstep(.80,.35,yk)*.75); c=mix(c,R(255.,150.,176.),smoothstep(.86,1.,yk)*.35);
        float ara=d2-d1; c=mix(c,R(168.,6.,84.),(1.-smoothstep(.0,.085,ara))*.6); float mk=max(1.-ks(.022,ara),ks(.05,d1)); c=mix(c,R(96.,10.,74.),mk); isl*=1.-mk;
        ` + KENAR('R(255.,170.,150.)', .55) + ` }` });
    const ic = boya({ isl: 0, islak: .6, r: 1.15, on: TANE + adla(diziGLSL(cekA), 'c') + adla(diziGLSL(oyA), 'o'), desen: KESIT + `enY(p); float fc=fFc(p), fo=fFo(p), an=atan(q.y,q.x);
      float et=clamp((fo-1.)/max(fo-fc,.05)*1.,0.,1.);                                                        // 0 boşluğun kıyısı → 1 tanelerin dibi
      c=mix(R(255.,214.,218.),R(255.,164.,186.),smoothstep(.0,.75,et)); float lif=gr(yon*15.+r2*.8); c=mix(c,R(255.,238.,234.),smoothstep(.52,.80,lif)*.75);
      float hi=dot(C1.xyz,N)-h; vec3 sc=C1.xyz-N*hi; float kr=sqrt(max(C1.w*C1.w-hi*hi,1e-4)); vec2 z=q-vec2(dot(sc,e2),dot(sc,e1)); float t=length(z)/kr, w=px/kr;          // bu tanenin kesitteki dairesi
      float ici=1.-kw(1.,t,w); vec3 su=mix(R(255.,112.,152.),R(255.,58.,116.),smoothstep(.25,.95,t)); c=mix(c,su,ici); c=mix(c,R(255.,196.,206.),(1.-kw(.05,abs(t-.97),w+.03))*.9);
      float ara=d2-d1; c=mix(c,R(255.,214.,222.),(1.-kw(.020,ara,px))*step(d1,0.)*step(d2,0.));
      vec2 dy=normalize(vec2(dot(sc,e2),dot(sc,e1))+1e-4); z=vec2(dot(z,vec2(dy.y,-dy.x)),dot(z,dy)); vec2 b=vec2(.052,.082); float bu=step(.62,kr/C1.w), d=dam(z,b), ww=px/b.x; c=mix(c,R(228.,44.,96.),(1.-kw(1.5,d,ww))*bu*.8); c=mix(c,R(255.,226.,150.),(1.-kw(1.,d,ww))*bu); c=mix(c,vec3(1.),(1.-kw(.34,length((z-b*vec2(-.22,-.2))/b),ww))*bu);
      c=mix(c,R(250.,30.,98.),kw(-.030,min(d1,length(p)*(1.-1./fc)-.12),px));   // kabuk kıyısı: taneler ile özün birleşik dışı
      { float g=length(vec2(fFo(p+e2*.012)-fo,fFo(p+e1*.012)-fo))/.012; float ok=(fo-1.)/max(g,.3); c=mix(c,R(255.,246.,240.),1.-kw(.075,ok,.02)); c=mix(c,R(226.,60.,112.),1.-kw(.028,ok,px)); }
      islak*=ici;` });
    const L = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .12 * Math.sin(i * 4); L.push(don(yaprak(.92 + .09 * Math.sin(i * 3), .19, 1.75, { n: 9, kes: 6, kalin: .05, oluk: .3 }), .62, a, 0, Math.sin(a) * .08, .98, Math.cos(a) * .08)); }
    L.push(sapYap(t => V(.16 * t * t, .92 + .50 * t, .04 * t), t => .068 * (1 + .45 * t * t) + .05 * Math.pow(1 - t, 4), 7, 8));
    /* dinozorun lokması: ortası boş, kenarı yumru yumru kesit */
    const n = 9, ro = a => .56 * (1 - .06 * Math.cos(a)) * (.86 + .16 * Math.pow(Math.abs(Math.cos(a * n / 2)), .7)), s = new THREE.Shape(); for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI, x = ro(a) * Math.sin(a), y = ro(a) * Math.cos(a) * 1.08; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath();
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y/1.08)/.56; float r=length(q), an=atan(q.x,q.y), w=px/.56, u=an/6.28318*9.; float ac=(fract(u+.5)-.5)*6.28318/9.; vec2 z=vec2(sin(ac)*r,cos(ac)*r-.74); c=mix(R(255.,214.,218.),R(255.,170.,190.),r); float t=length(z/vec2(.27,.30));
      c=mix(c,mix(R(255.,112.,152.),R(255.,58.,116.),t),1.-kw(1.,t,w*3.)); c=mix(c,R(255.,226.,150.),1.-kw(1.,length(z/vec2(.075,.12)),w*12.)); c=mix(c,R(226.,60.,112.),1.-kw(.36,r,w)); c=mix(c,R(255.,188.,204.),1.-kw(.30,r,w)); duz=step(.7,abs(vNo.z)); if(duz<.5) c=R(255.,60.,118.);` });
    ekle('ahududu', { renk: '#ff5c96', renk2: '#ffb0cc', r: 1.17, yuvarlak: false, eksen: V(0, 0, 1), govde: govdeYap(9, [.46, .94, 1.5], [12, 6], [18, 7]), kabuk, kalin: 8, ekler: [{ geo: birlestir(L), mat: YAPRAK, kalin: 5, merkez: V(0, .9, 0) }], ic, dilim: { geo: lokma(s, .20, .05), mat: dm } });
  })();

  /* ================= EJDER MEYVESİ ================= */
  (function () {
    const R = 1.10, a = dizi(profil([[0, 1.02], [.42, .96], [.78, .66], [.95, .12], [.90, -.42], [.62, -.84], [.28, -1.0], [0, -1.02]].map(p => [p[0] * R, p[1] * R])), 14), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    const L = [], bic = t => (1 - .28 * t) * Math.pow(1 - Math.pow(t, 2.4), .85);
    /* pulun altını gövdeye kadar doldur: kesilince ucu gövdeden kopuk, havada asılı kalmasın (yalnız son sivri ucu serbest) */
    const dolgu = g => { const p = g.attributes.position, v = V(), w = V(); for (let i = 0; i <= 5; i++) { const a = i * 5 + 1, b = i * 5 + 3, k = v.fromBufferAttribute(p, a).length() < w.fromBufferAttribute(p, b).length() ? a : b; v.fromBufferAttribute(p, k); const l = v.length(), f = Math.acos(v.y / l); v.setLength(MV.kar(Math.min(l, RO(f) - .04), l, MV.yum(.78, 1, i / 5))); p.setXYZ(k, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
    [[5, 2.66, .72, .25, .3], [6, 2.10, .72, .27, 0], [6, 1.50, .68, .27, .5], [5, .96, .56, .23, .1]].forEach(([m, f0, uz, w, kay], k) => { for (let i = 0; i < m; i++) { const j = Math.sin(i * 2.7 + k * 1.9); L.push(uvKoy(dolgu(sarma(RO, (i + kay + .07 * j) / m * 2 * PI, f0 + .06 * Math.sin(i * 4.1 + k), -uz * (1 + .10 * j), w * R, t => -.05 + .12 * t + (.13 + .03 * j) * Math.pow(t, 2.2), { n: 5, kes: 4, kalin: .075, bic })), 2)); } });
    for (let i = 0; i < 6; i++) { const y = i / 6 * 2 * PI + .3, u = i % 2; L.push(uvKoy(don(yaprak((.80 - .12 * u) * R, .20 * R, .62, { n: 6, kes: 4, kalin: .07, bic }), .34 + .16 * u, y, 0, Math.sin(y) * .20 * R, .86 * R, Math.cos(y) * .20 * R), 2)); }
    const govde = birlestir([kure(RO, 36, 16), ...L]);
    const kabuk = boya({ isl: .9, on: gl, desen: `float y=p.y/${F(R)}, an=atan(p.z,p.x);
      if(vU.x>1.5){ float t=vU.y, or=abs(fract((vU.x-2.)*2.)-.5)*2.; c=mix(R(255.,38.,146.),R(255.,92.,150.),smoothstep(.0,.38,t)); c=mix(c,R(255.,214.,86.),smoothstep(.34,.58,t)); c=mix(c,R(150.,226.,62.),smoothstep(.52,.74,t)); c=mix(c,R(66.,196.,84.),smoothstep(.78,1.,t)); isl=.25; }
      else { c=mix(R(214.,20.,160.),R(255.,46.,150.),smoothstep(-1.,.55,y)); c=mix(c,R(255.,120.,178.),smoothstep(.60,.85,gr(vec2(an*5.,y*2.4))*.6+gr(vec2(an*11.+4.,y*5.))*.4)*.45); }
      ` + KENAR('R(255.,190.,150.)', .5) });
    const ic = boya({ isl: 0, islak: .35, r: R, on: gl, desen: KESIT + KABUK + `float R0=${F(R)}, k=dk/R0, w=px/R0;
      c=mix(R(255.,255.,252.),R(248.,244.,255.),smoothstep(.2,.9,r2/R0)); c=mix(c,R(226.,222.,244.),smoothstep(.45,.85,gr(yon*9.+r2*1.5))*smoothstep(.1,.4,r2/R0)*.35);
      { float hc=.168*R0; vec2 g=dn2(q,.5)/hc; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), j=vec2(hs(id+3.),hs(id+17.)); vec2 mr=(id+.5+(j-.5)*.42); mr.x-=.5*mod(id.y,2.); mr=dn2(mr*hc,-.5); vec3 cp=N*h+e2*mr.x+e1*mr.y;
        float var=step(fF(cp),.87)*step(.13,hs(id+5.)); vec2 z=dn2(q-mr,j.x*6.28318), b=vec2(.036,.054)*R0*(.82+.36*j.y); float ww=px/b.x, d=dam(z,b); c=mix(c,R(222.,214.,240.),(1.-kw(1.38,d,ww))*var*.7); c=mix(c,R(44.,28.,58.),(1.-kw(1.,d,ww))*var); c=mix(c,vec3(1.),(1.-kw(.26,length((z-b*vec2(-.25,-.2))/b),ww))*var*.9*(1.-smoothstep(.12,.32,ww))); }
      c=mix(c,R(255.,206.,232.),1.-smoothstep(.055,.135,k)); c=mix(c,R(255.,120.,190.),1.-kw(.072,k,w)); c=mix(c,R(246.,28.,144.),1.-kw(.045,k,w)); if(f>1.){ c=mix(c,R(255.,214.,86.),smoothstep(1.10,1.20,f)); c=mix(c,R(150.,226.,62.),smoothstep(1.18,1.32,f)); }   // kesilen pul da pul renginde
      islak*=kw(.08,k,w);` });
    /* lokma: yarım ay, altında yeşil uçlu pullar */
    const s = new THREE.Shape(), K = .62; s.moveTo(-K, 0); const pul = [.20, .5, .80]; for (let i = 0; i <= 60; i++) { const t = i / 60, a = PI + t * PI; let e = 0; for (const q of pul) e = Math.max(e, 1 - Math.abs(t - q + .02) / .085); const r = K * (1 + .22 * Math.pow(Math.max(e, 0), 1.2)); s.lineTo(Math.cos(a) * r, Math.sin(a) * r); } s.lineTo(-K, 0);
    const dg = lokma(s, .20, .045); dg.translate(0, .30, 0);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y-.30)/.665; float r=length(q), w=px/.665; c=R(255.,254.,252.); { vec2 g=q/.235+vec2(.5,.1), id=floor(g), j=vec2(hs(id+2.),hs(id+17.)); vec2 mr=(id+.5+(j-.5)*.4-vec2(.5,.1))*.235; float var=step(length(mr),.76)*step(mr.y,-.05); vec2 z=dn2(q-mr,j.x*6.28), b=vec2(.036,.056); c=mix(c,R(44.,28.,58.),(1.-kw(1.,dam(z,b),w/b.x))*var); }
      c=mix(c,R(255.,150.,204.),kw(.86,r,w)); c=mix(c,R(246.,28.,144.),kw(.90,r,w)); c=mix(c,R(255.,214.,86.),kw(1.03,r,.03)); c=mix(c,R(110.,212.,72.),kw(1.09,r,.03)); duz=step(.7,abs(vNo.z));` });
    ekle('ejder', { renk: '#ff4fb0', renk2: '#ffc2e6', r: 1.22, yuvarlak: false, eksen: V(0, 0, 1), govde, kabuk, kalin: 7, ekler: [], ic, dilim: { geo: dg, mat: dm } });
  })();

  /* ================= İNCİR ================= */
  (function () {
    const R = 1.08, a = dizi(profil([[0, 1.22], [.15, 1.18], [.24, .96], [.40, .66], [.72, .32], [.96, -.08], [1.0, -.42], [.80, -.80], [.42, -1.0], [0, -1.03]].map(p => [p[0] * R, p[1] * R])), 18), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    const kabuk = boya({ isl: 1, desen: `float y=p.y/${F(R)}, an=atan(p.z,p.x), rs=length(p.xz), w=max(length(p),.1);
      c=mix(R(140.,60.,198.),R(180.,88.,218.),smoothstep(-1.,.35,y)); c=mix(c,R(226.,112.,196.),smoothstep(.10,.62,y+(gr(vec2(an*4.,1.))-.5)*.25)*.75); c=mix(c,R(196.,220.,92.),smoothstep(.58,1.04,y+(gr(vec2(an*5.,3.))-.5)*.18));
      { float N=22., u=an/6.28318*N+.16*sin(y*3.+an*2.), id=mod(floor(u),N), j=hs(vec2(id,2.)); float ge=(.030+.022*j)*smoothstep(-1.02,-.55,y)*smoothstep(.95,.25,y)*step(-1.+.35*j,y); float uz=abs(fract(u)-.5)*6.28318/N*rs; c=mix(c,R(222.,150.,240.),(1.-kw(ge,uz,px+.004))*step(.004,ge)*.8); }   // ince boyuna çizgiler
      c=mix(c,R(238.,196.,250.),step(.72,hs(floor(vec2(an*14.,y*16.))+3.))*(1.-smoothstep(.10,.20,length(fract(vec2(an*14.,y*16.))-.5)))*step(abs(y+.2),.7)*.5);
      float dp=rs/${F(R)}*step(y,0.)+step(0.,y); float ag=.10+.022*cos(an*5.); c=mix(c,R(255.,176.,190.),1.-kw(ag+.045,dp,px)); c=mix(c,R(206.,50.,104.),1.-kw(ag,dp,px)); c=mix(c,R(120.,24.,84.),1.-kw(ag*.42,dp,px));
      ` + KENAR('R(255.,176.,150.)', .62) });
    const ic = boya({ isl: 0, islak: .8, r: R, on: gl, desen: KESIT + KABUK + `float R0=${F(R)}, k=dk/R0, w=px/R0; float an=atan(q.y,q.x), s=r2+dk, t=r2/s; float dl=.150+.022*sin(an*9.+1.)+.030*(gr(yon*5.)-.5);
      c=mix(R(255.,250.,224.),R(255.,240.,196.),smoothstep(.15,.05,k));
      vec3 et=mix(R(255.,186.,116.),R(255.,92.,108.),smoothstep(.10,.62,t)); et=mix(et,R(244.,56.,96.),smoothstep(.60,.86,t)); float lif=gr(yon*13.+r2*1.4)*.55+gr(yon*27.-r2*2.)*.45; et=mix(et,R(255.,206.,150.),smoothstep(.52,.80,lif)*.75*smoothstep(.10,.3,t)); et=mix(et,R(214.,30.,84.),smoothstep(.46,.20,lif)*.45);
      et=mix(et,R(255.,224.,160.),(1.-smoothstep(.05,.26,t))*.9);
      c=mix(c,R(255.,170.,150.),1.-smoothstep(.0,.05,abs(k-dl))); c=mix(c,et,kw(dl,k,w));
      { float hc=.170*R0; vec2 g=q/hc, id=floor(g), j=vec2(hs(id+4.),hs(id+23.)); vec2 mr=(id+.5+(j-.5)*.50)*hc; vec3 cp=N*h+e2*mr.x+e1*mr.y; float var=step(fF(cp),.70)*step(.14,hs(id+9.)); vec2 dy=normalize(mr+1e-4), z=q-mr; z=vec2(dot(z,vec2(dy.y,-dy.x)),-dot(z,dy)); vec2 b=vec2(.030,.046)*R0*(.85+.3*j.y); float ww=px/b.x, d=dam(z,b);
        c=mix(c,R(206.,36.,78.),(1.-kw(1.5,d,ww))*var*.75); c=mix(c,R(255.,226.,128.),(1.-kw(1.,d,ww))*var); c=mix(c,vec3(1.),(1.-kw(.34,length((z-b*vec2(-.22,-.2))/b),ww))*var); }
      c=mix(c,R(214.,232.,140.),(1.-kw(.056,k,w))*.9); c=mix(c,R(132.,52.,184.),1.-kw(.036,k,w));
      islak*=kw(.16,k,w);` });
    const sap = sapYap(t => V(.20 * t * t, R * (1.12 + .30 * t), .04 * t), t => .10 * (1 - .15 * t + .35 * t * t), 7, 9);
    const yap = don(yaprak(.80, .25, 1.0, { n: 10, kes: 6, kalin: .05, oluk: .35 }), .75, 1.15, 0, .03, 1.24 * R, .02);
    const s = new THREE.Shape(), pr = []; for (let i = 0; i <= 26; i++) { const f = i / 26 * PI, r = RO(f) * .56; pr.push([r * Math.sin(f), r * Math.cos(f)]); } s.moveTo(pr[0][0], pr[0][1]); for (let i = 1; i <= 26; i++) s.lineTo(pr[i][0], pr[i][1]); for (let i = 25; i > 0; i--) s.lineTo(-pr[i][0], pr[i][1]);
    const dm = boya({ isl: 0, on: gl, desen: `float px=length(fwidth(p))*.55; vec3 P=vec3(p.xy/.60,0.); float f=fF(P), w=px*1.5, an=atan(P.y,P.x); vec3 et=mix(R(255.,196.,126.),R(250.,70.,100.),smoothstep(.10,.60,f)); et=mix(et,R(255.,206.,150.),smoothstep(.5,.8,gr(normalize(P.xy+1e-4)*9.))*.6); c=mix(R(255.,248.,216.),et,1.-kw(.70+.03*sin(an*9.),f,w));
      { float hc=.27; vec2 g=P.xy/hc+.3, id=floor(g), j=vec2(hs(id+4.),hs(id+23.)), mr=(id+.2+(j-.5)*.4)*hc; float var=step(fF(vec3(mr,0.)),.62); vec2 b=vec2(.058,.085); c=mix(c,R(255.,230.,140.),(1.-kw(1.,dam(P.xy-mr,b),w/b.x))*var); } c=mix(c,R(140.,56.,190.),kw(.92,f,w)); duz=step(.7,abs(vNo.z));` });
    ekle('incir', { renk: '#ff7f8e', renk2: '#ffd39a', r: 1.16, yuvarlak: false, eksen: V(0, 0, 1), govde: kure(RO, 46, 26), kabuk, kalin: 8, ekler: [{ geo: birlestir([sap, yap]), mat: YAPRAK, kalin: 5, merkez: V(0, 1.2 * R, 0) }], ic, dilim: { geo: lokma(s, .20, .05), mat: dm } });
  })();
  for (const k in SIMGE) { if (M.tanim[k]) M.tanim[k].simge = SIMGE[k]; if (M.simgeler) M.simgeler[k] = SIMGE[k]; }
})();
