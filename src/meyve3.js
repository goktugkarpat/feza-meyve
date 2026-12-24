/* Meyveler 3: hindistancevizi, mango, nar + bütün meyvelerin 2B simgeleri (tanim[tur].simge). Sahibi: meyve3 ajanı.
   simge: 0 0 100 100 tuvalinde tek başına SVG metni; içinde kimlik (id) yok, sayfaya defalarca konabilir. Resim olarak: 'data:image/svg+xml,' + encodeURIComponent(simge). */
(function () {
  'use strict';
  const M = MV.meyve = MV.meyve || {}, T = M.tanim = M.tanim || {}, PI = Math.PI;

  /* ================= SİMGELER ================= */
  const SIMGE = (function () {
    const n = x => +x.toFixed(1), KAL = 5, svg = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><g stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`;
    const yol = (d, f, ek = '') => `<path d="${d}" fill="${f}" ${ek}/>`, ciz = (d, r, k) => yol(d, 'none', `stroke="${r}" stroke-width="${k}"`), mur = (d, k = KAL) => ciz(d, '#2b1540', k);
    const dai = (x, y, r, f, ek = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${ek}/>`, elp = (x, y, a, b, f, d = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}"${d ? ` transform="rotate(${n(d)} ${n(x)} ${n(y)})"` : ''}/>`;
    const cem = (x, y, r) => `M${n(x - r)} ${y}A${r} ${r} 0 1 1 ${n(x + r)} ${y}A${r} ${r} 0 1 1 ${n(x - r)} ${y}Z`;
    const hilal = (x, y, r, f, b = 2.2) => { const a0 = -.35, a1 = 2.35, q = a => n(x + r * Math.cos(a)) + ' ' + n(y + r * Math.sin(a)); return yol(`M${q(a0)}A${r} ${r} 0 0 1 ${q(a1)}A${n(r * b)} ${n(r * b)} 0 0 0 ${q(a0)}Z`, f); };   // sağ alttaki gölge
    const isik = (x, y, k = 1, d = -35) => elp(x, y, 8.5 * k, 5.8 * k, '#fff', d) + dai(x - 6.5 * k, y + 10 * k, 2.5 * k, '#fff');
    const yaprak = (x, y, L, w, d) => { const s = `M0 0C${n(L * .25)} ${n(-w)} ${n(L * .7)} ${n(-w)} ${L} 0C${n(L * .7)} ${n(w * .8)} ${n(L * .25)} ${n(w * .8)} 0 0Z`; return `<g transform="translate(${x} ${y}) rotate(${d})">${yol(s, '#5cc845', 'stroke="#2b1540" stroke-width="4.5"')}${ciz(`M${n(L * .2)} 0L${n(L * .72)} 0`, '#23853f', 2.4)}</g>`; };
    const sap = (d, r = '#a8703c') => ciz(d, '#2b1540', 10) + ciz(d, r, 4.4);
    const S = {};
    { // karpuz: çizgili yeşil top
      const c = cem(50, 55, 38); let s = yol(c, '#93e04c'); for (const [d, w] of [[-33, 3.6], [-18, 5.2], [0, 5.6], [18, 5.2], [33, 3.6]]) { const A = [], B = []; for (let i = 0; i <= 10; i++) { const f = i / 10 * PI, y = 55 - 37.5 * Math.cos(f), k = w * Math.pow(Math.sin(f), .6), z = (i % 2 ? 2.2 : -1.2) * Math.sin(f), x = 50 + d * Math.sin(f); A.push(n(x - k - z) + ' ' + n(y)); B.unshift(n(x + k + z) + ' ' + n(y)); } s += yol('M' + A.concat(B).join('L') + 'Z', '#13894c'); }
      S.karpuz = svg(sap('M50 18Q51 11 59 8', '#8fc64c') + s + hilal(50, 55, 38, 'rgba(10,60,70,.28)') + isik(33, 38, 1.1) + mur(c));
    }
    { const c = cem(50, 57, 36); let b = ''; for (const [x, y] of [[58, 42], [70, 50], [46, 60], [60, 62], [32, 66], [48, 76], [66, 77]]) b += dai(x, y, 1.9, '#e8740c'); // portakal
      S.portakal = svg(yol(c, '#ffa026') + hilal(50, 57, 36, '#f07a12') + b + isik(33, 43, 1.1) + mur(c) + yaprak(51, 21, 33, 13, -22) + ciz('M44 23Q50 26 56 23', '#2b1540', 9) + ciz('M44 23Q50 26 56 23', '#5cc845', 3.6)); }
    { const c = 'M50 94C36 91 11 64 13 42C15 25 34 21 50 25C66 21 85 25 87 42C89 64 64 91 50 94Z'; let b = ''; for (const [x, y] of [[26, 50], [42, 52], [58, 52], [74, 50], [34, 65], [50, 66], [66, 65], [43, 79], [58, 79]]) b += elp(x, y, 2.4, 3.7, '#ffe066'); // çilek
      S.cilek = svg(yol(c, '#ff3f5e') + yol('M87 42C89 64 64 91 50 94C45 93 38 89 32 83C56 80 76 62 80 29C85 32 87 37 87 42Z', '#dd1a4c') + b + isik(25, 39, .8) + mur(c) + yol('M50 22C42 14 26 13 17 22C24 24 27 27 28 34C35 30 39 30 43 40C46 34 48 32 50 32C52 32 54 34 57 40C61 30 65 30 72 34C73 27 76 24 83 22C74 13 58 14 50 22Z', '#5cc845', 'stroke="#2b1540" stroke-width="4.5"') + sap('M50 21L53 8', '#7ed04e')); }
    { const c = 'M20 13L32 9C33 34 50 53 82 55C94 56 96 70 87 76C52 95 15 66 20 13Z'; // muz
      S.muz = svg(yol(c, '#ffdc35') + yol('M22 34C28 62 56 78 92 70C91 72 89 75 87 76C58 91 24 73 22 34Z', '#f0ae1c') + ciz('M29 30C35 54 56 67 80 67', '#d9951a', 2.6) + ciz('M38 41C44 49 52 54 62 57', '#fff', 5) + yol('M20 13L32 9L32.500 17L20 21Z', '#80522c') + yol('M82 55C94 56 96 70 87 76C82 72 80 62 82 55Z', '#80522c') + mur(c)); }
    { const c = 'M50 36C68 36 77 48 77 65C77 83 67 94 50 94C33 94 23 83 23 65C23 48 32 36 50 36Z'; // ananas
      let y = ''; for (const [x, r, L, w] of [[41, -158, 27, 8], [59, -22, 27, 8], [44, -128, 32, 9], [56, -52, 32, 9], [50, -90, 34, 9]]) y += `<g transform="translate(${x} 38) rotate(${r})">${yol(`M0 ${-w * .7}C${n(L * .5)} ${-w} ${n(L * .8)} ${n(-w * .5)} ${L} 0C${n(L * .8)} ${n(w * .5)} ${n(L * .5)} ${w} 0 ${n(w * .7)}Z`, '#4fbf4b', 'stroke="#2b1540" stroke-width="4.5"')}</g>`;
      S.ananas = svg(y + yol(c, '#ffcb30') + yol('M77 65C77 83 67 94 50 94C44 94 39 92.500 35 90C56 88 69 72 69 43C75 48 77 56 77 65Z', '#f29d1c') + ciz('M26 54L58 92M34 41L74 82M50 37L76 63M74 54L42 92M66 41L26 82M50 37L24 63', '#b96a18', 2.8) + dai(36, 52, 3.6, '#fff') + mur(c)); }
    { const c = 'M50 34C38 22 12 24 12 53C12 76 29 95 41 93C47 92 53 92 59 93C71 95 88 76 88 53C88 24 62 22 50 34Z'; // elma
      S.elma = svg(yol(c, '#f7343f') + yol('M88 53C88 76 71 95 59 93C53 92 47 92 41 93C36 93.500 30 90 25 84C56 88 78 68 80 32C85 37 88 44 88 53Z', '#c9123c') + isik(29, 45, 1.15) + ciz('M40 33Q50 41 60 33', '#8c0f34', 3) + mur(c) + sap('M50 35Q49 20 54 11') + yaprak(54, 23, 30, 12, -20)); }
    { let k = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + .15; k += elp(57 + 17 * Math.cos(a), 57 + 17 * Math.sin(a), 3.7, 2.3, '#2b1c30', a * 180 / PI); } // kivi: arkada kahverengi tüylü, önde yeşil kesik
      const a = cem(40, 42, 32), b = cem(57, 57, 35); S.kivi = svg(yol(a, '#b87a40') + ciz('M20 38l3-5M28 26l4-4M40 19l5-2M17 52l2-5M30 38l3-5M42 29l4-4', '#7c4a25', 2.6) + mur(a) + yol(b, '#a8693a') + dai(57, 57, 30, '#d8f27c') + dai(57, 57, 27, '#7ecb2f') + dai(57, 57, 14, '#a9e256') + dai(57, 57, 8.5, '#fffbdc') + k + mur(b)); }
    { let t = ''; const u = (x, y, r = 12.5) => dai(x, y, r, '#a552ee', 'stroke="#2b1540" stroke-width="4.5"') + yol(`M${n(x + r * .72)} ${n(y - r * .35)}A${n(r * .8)} ${n(r * .8)} 0 0 1 ${n(x - r * .3)} ${n(y + r * .74)}A${r} ${r} 0 0 0 ${n(x + r * .72)} ${n(y - r * .35)}Z`, '#7a2cc4') + dai(x - 4, y - 4, 3.4, '#fff'); // üzüm
      for (const [x, y] of [[50, 84], [38, 66], [62, 66], [25, 48], [75, 48], [50, 49], [37, 36], [63, 36], [50, 66]]) t += u(x, y); S.uzum = svg(sap('M50 30Q49 18 55 9') + t + yaprak(50, 24, 34, 15, -14) + yaprak(50, 24, 28, 13, 196)); }
    { const c = 'M50 17C63 17 66 27 68 38C71 50 86 55 86 71C86 87 70 95 50 95C30 95 14 87 14 71C14 55 29 50 32 38C34 27 37 17 50 17Z'; // armut
      S.armut = svg(yol(c, '#c6e23e') + yol('M68 38C71 50 86 55 86 71C86 87 70 95 50 95C41 95 33 93 27 90C52 88 66 74 60 21C65 25 67 32 68 38Z', '#93bf27') + dai(70, 68, 1.8, '#6f9a1c') + dai(60, 80, 1.8, '#6f9a1c') + dai(44, 82, 1.8, '#6f9a1c') + dai(52, 62, 1.8, '#6f9a1c') + elp(41, 33, 3.6, 7.5, '#fff', 10) + elp(29, 62, 5, 7.5, '#fff', 32) + mur(c) + sap('M50 19Q49 11 45 6') + yaprak(51, 15, 30, 12, -4)); }
    { const c = 'M50 27C64 19 88 27 88 54C88 78 70 95 50 95C30 95 12 78 12 54C12 27 36 19 50 27Z'; // şeftali
      S.seftali = svg(yol(c, '#ffb866') + yol('M50 27C64 19 88 27 88 54C88 78 70 95 50 95C66 74 66 47 50 27Z', '#ff7f86') + yol('M88 54C88 78 70 95 50 95C42 95 35 92 29 88C62 90 80 66 80 33C85 38 88 45 88 54Z', 'rgba(224,40,90,.42)') + ciz('M50 28C62 44 64 68 55 84', '#c42a5c', 3.6) + isik(31, 45, 1.1) + mur(c) + yaprak(50, 25, 36, 14, -20) + yaprak(50, 25, 32, 13, 202) + sap('M50 25L50 15')); }
    { const st = k => { let s = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, r = (i % 2 ? 24 : 44) * k; s += (i ? 'L' : 'M') + n(50 + r * Math.sin(a)) + ' ' + n(54 - r * Math.cos(a)); } return s + 'Z'; }; // gökkuşağı meyvesi
      let s = ciz(st(.95), '#2b1540', 16) + yol(st(.95), '#ff4f64', 'stroke="#ff4f64" stroke-width="6.500"'); [[.86, '#ff9a2e'], [.70, '#ffdf3c'], [.54, '#66d65c'], [.39, '#42b4ff'], [.24, '#9a72ff']].forEach(([k, r]) => { s += yol(st(k), r, `stroke="${r}" stroke-width="5"`); });
      S.yildiz = svg(s + dai(50, 54, 5, '#fff') + elp(43, 28, 2.6, 5, '#fff', 18)); }
    { const a = cem(38, 40, 31), b = cem(61, 62, 32); // hindistancevizi: arkada lifli bütün, önde bembeyaz yarım
      S.hindistan = svg(yol(a, '#a5673a') + ciz('M14 47Q15 38 19 32M22 58Q19 50 20 42M25 27Q31 19 39 17M50 14Q56 17 60 22M27 43Q28 36 33 31', '#6f3f22', 3) + dai(38, 24, 3.2, '#4a2618') + dai(49, 27, 3.2, '#4a2618') + dai(41, 34, 3.2, '#4a2618') + mur(a) + yol(b, '#8a5230') + dai(61, 62, 26.5, '#fff') + dai(61, 62, 15.5, '#c4e4f4') + yol('M46 58A15.500 15.500 0 0 1 76 58A19 19 0 0 0 46 58Z', '#8fbfe0') + elp(66, 69, 4.5, 2.6, '#fff', -20) + mur(b)); }
    { const c = 'M46 22C66 14 90 32 90 56C90 80 68 94 46 92C24 90 9 76 11 58C13 40 30 40 36 30C39 25 42 23 46 22Z'; // mango
      S.mango = svg(yol(c, '#ffc234') + yol('M46 22C66 14 90 32 90 56C90 72 80 84 67 89C72 66 62 44 36 30C39 25 42 23 46 22Z', '#ff8f3a') + yol('M46 22C66 14 90 32 90 56C90 62 89 67 86 72C84 48 66 30 42 24Z', '#f5475a') + yol('M46 92C24 90 9 76 11 58C15 74 36 88 67 89C60 92 53 92.600 46 92Z', '#ee9320') + isik(48, 36, 1.05, 12) + mur(c) + yaprak(48, 21, 36, 13, -8) + sap('M47 23Q46 14 41 9')); }
    { const c = 'M37 30C42 32 58 32 63 30C75 32 83 38 86 48C89 56 89 66 86 74C80 88 66 95 50 95C34 95 20 88 14 74C11 66 11 56 14 48C17 38 25 32 37 30Z', y = 'M35 47C46 39 64 41 75 51C80 67 69 84 55 86C39 82 28 64 35 47Z'; let k = ''; // nar: tacı ve açık yerinden parlayan taneler
      for (const [x, q] of [[44, 53], [58, 52], [69, 58], [41, 66], [55, 65], [66, 72], [53, 78]]) k += dai(x, q, 6.8, '#ff2f6d', 'stroke="#c30a4e" stroke-width="1.600"') + dai(x - 2, q - 2.2, 1.8, '#fff');
      S.nar = svg(yol('M35 33L25 7L40 15L50 3L60 15L75 7L65 33Z', '#ffb765', 'stroke="#2b1540" stroke-width="5"') + yol(c, '#f7418f') + yol('M86 48C89 56 89 66 86 74C80 88 66 95 50 95C38 95 27 91 20 83C50 90 78 72 80 38C83 41 85 44 86 48Z', '#c41d73') + yol(y, '#fff0c4', 'stroke="#a5143f" stroke-width="3"') + k + isik(23, 47, .8, -50) + mur(c)); }
    return S;
  })();
  M.simgeler = SIMGE; for (const k in SIMGE) if (T[k]) T[k].simge = SIMGE[k];
  if (!M.ekle || !M.GL) return;                      // çatı (meyve.js) yoksa sessizce geç
  const { ekle, boya, dizi, diziDeger, diziGLSL, profil, kure, birlestir, yaprak, don, sapYap, lokma, GL: { KESIT, KABUK } } = M;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), F = x => { const s = (+x).toFixed(5); return s.indexOf('.') < 0 ? s + '.' : s; };
  /* kesit yüzünde ekranın sol üstü (ışığın geldiği yön) q düzleminde: çukurun gölgesi ve tanelerin parıltısı iki yarıda da doğru yerde */
  const ISIK = `vec2 L2=dFdy(q)*.78-dFdx(q)*.62; L2/=length(L2)+1e-6;`;
  const uvKay = (g, u) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + u); return g; };
  const YAPRAKLI = (T.elma && T.elma.ekler[0].mat) || M.YAPRAK;                                                  // elmanın sap + yaprak boyası (uv.x > 1.9: sap)
  const iriYap = (t, govde) => { govde.computeBoundingSphere(); t.iri = Object.assign({}, t, { cizgi: null, govde }); };

  /* ================= HİNDİSTANCEVİZİ ================= */
  (function () {
    const R = 1.24, a = dizi(f => R * (1 - .055 * Math.pow(Math.cos(f), 2) + .035 * Math.exp(-(PI - f) * (PI - f) * 7) + .03 * Math.exp(-f * f * 9)), 14), gl = diziGLSL(a), RO = f => diziDeger(a, f);
    const LIF = (NN, MM, bx, by, i) => `{ float v=fi/3.14159*${F(NN)}+hs(vec2(floor(an/6.28318*${F(MM)}),${F(i)})), sat=floor(v), u=an/6.28318*${F(MM)}, id=mod(floor(u),${F(MM)}); vec2 z=vec2((fract(u)-.5-(hs(vec2(id,sat))-.5)*.5)*6.28318/${F(MM)}*ss,(fract(v)-.5)*3.14159/${F(NN)}); z.x+=z.y*(hs(vec2(id,sat+3.))-.5)*1.15; float d=length(z/vec2(${F(bx)}*(.35+.65*ss),${F(by)})); lf=(1.-sb(1.,d))*step(.25,hs(vec2(id+5.,sat))); }`;
    const kabuk = boya({ isl: .34, desen: `vec3 w=normalize(p); float ss=length(w.xz), fi=acos(clamp(w.y,-1.,1.)), an=atan(w.z,w.x), lf; vec2 cv=w.xz/max(ss,.06);
      float t1=gr(cv*9.+w.y*.7), t2=gr(cv*23.-w.y*1.3); vec3 b3=w*7.; float t3=gr(b3.xy+b3.z*.7)*.5+gr(b3.zy*1.9-b3.x)*.5; c=mix(R(140.,82.,48.),R(180.,116.,68.),smoothstep(-.7,.8,w.y)); c=mix(c,R(206.,146.,90.),smoothstep(.50,.72,t3)*.60); c=mix(c,R(112.,62.,40.),smoothstep(.46,.28,t3)*.55); c=mix(c,R(214.,152.,94.),smoothstep(.62,.9,t2)*.35*smoothstep(.1,.5,ss));
      ${LIF(9, 26, .013, .125, 1)} c=mix(c,R(84.,44.,32.),lf*.85); ${LIF(11, 30, .011, .10, 9)} c=mix(c,R(240.,190.,126.),lf*.9); ${LIF(8, 22, .011, .13, 21)} c=mix(c,R(222.,164.,104.),lf*.85);
      c=mix(c,R(112.,64.,38.),(1.-smoothstep(.05,.34,ss))*.6);
      vec3 E=vec3(0.,.342,.9397), X=vec3(1.,0.,0.), Y=vec3(0.,.9397,-.342); vec2 g=vec2(dot(w,X),dot(w,Y))/max(dot(w,E),.05); if(dot(w,E)>.2){ float yz=length(g-vec2(0.,.02)); c=mix(c,R(206.,148.,92.),(1.-smoothstep(.24,.42,yz))*.80);
        for(int i=0;i<3;i++){ vec2 m=i==0?vec2(-.185,.125):i==1?vec2(.185,.125):vec2(0.,-.165); vec2 b=i==2?vec2(.115,.105):vec2(.088,.100); float d=length((g-m)/b); c=mix(c,R(116.,66.,38.),1.-sb(1.42,d)); c=mix(c,R(58.,28.,30.),1.-sb(1.,d)); c=mix(c,R(150.,100.,80.),1.-sb(.30,length((g-m)/b-vec2(-.32,.36)))); } }` });
    const ic = boya({ isl: 0, islak: .55, r: R, on: gl, desen: KESIT + KABUK + ISIK + `float R0=${F(R)}, k=dk/R0, w=px/R0; float dal=gr(yon*5.+7.)*.6+gr(yon*13.)*.4;
      c=mix(R(255.,255.,252.),R(246.,244.,240.),smoothstep(.20,.08,k)); c=mix(c,R(230.,234.,244.),smoothstep(.60,.86,gr(yon*24.+r2*1.6))*.45);                      // bembeyaz et
      float RC=${F(R * .60)}*(.985+.03*dal), rk=sqrt(max(RC*RC-min(h*h,.42*RC*RC),.01)); vec2 g=q/rk; float gg=length(g), wk=px/rk;                                    // ortadaki boşluk: kürenin kesiti
      c=mix(c,R(206.,220.,238.),(1.-smoothstep(1.,1.16,gg))*.75*smoothstep(-.9,.7,dot(g,-L2)));
      vec3 cu=mix(R(214.,232.,246.),R(244.,250.,255.),smoothstep(-.7,.9,dot(g,-L2))); cu=mix(cu,R(132.,170.,212.),kw(.93,length(g+L2*.17),wk)*step(0.,dot(g,L2)+.35)); cu=mix(cu,R(178.,208.,234.),kw(.80,length(g+L2*.22),.04)*.55);   // çukurun gölgeli duvarı
      vec2 su=g+L2*.13; float sr=length(su); cu=mix(cu,R(116.,196.,232.),1.-kw(.665,sr,wk)); cu=mix(cu,mix(R(150.,222.,246.),R(196.,240.,252.),smoothstep(-.5,.5,dot(su,-L2))),1.-kw(.625,sr,wk));                                     // içindeki su
      float ha=abs(sr-.44); cu=mix(cu,vec3(1.),(1.-kw(.030,ha,wk))*step(.62,dot(su,-L2)/max(sr,.01))*.95); cu=mix(cu,vec3(1.),1.-kw(1.,length(vec2(dot(su-L2*.30,vec2(-L2.y,L2.x))/.17,dot(su-L2*.30,L2)/.085)),wk/.1));
      c=mix(c,cu,1.-kw(1.,gg,wk)); c=mix(c,R(120.,150.,196.),(1.-kw(.016,abs(gg-1.),wk))*.75);
      float dis=.052+.016*dal; c=mix(c,R(108.,58.,36.),1.-kw(.090,k,w)); c=mix(c,mix(R(190.,124.,70.),R(222.,166.,104.),step(.5,gr(yon*34.+k*20.))),1.-kw(dis,k,w)); c=mix(c,R(128.,74.,42.),1.-kw(.020,k,w)); islak*=kw(.09,k,w);` });
    const Rd = .66, ri = .40, s = new THREE.Shape(); s.absarc(0, 0, Rd, PI * 1.04, PI * 1.96, false); s.absarc(0, 0, ri, PI * 1.93, PI * 1.07, true); s.closePath(); const dg = lokma(s, .20, .05, 22); dg.translate(0, .42, 0);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y-.42); float r=length(q)/${F(Rd + .05)}, w=px/${F(Rd + .05)}; vec2 yn=normalize(q+1e-5); c=mix(R(226.,238.,250.),vec3(1.,1.,.985),smoothstep(.54,.66,r)); c=mix(c,R(236.,238.,246.),smoothstep(.6,.85,gr(yn*18.))*.5); c=mix(c,R(108.,58.,36.),kw(.865,r,w)); c=mix(c,mix(R(186.,118.,66.),R(222.,166.,104.),step(.5,gr(yn*24.))),kw(.895,r,w)); duz=step(.7,abs(vNo.z));` });
    const t = ekle('hindistan', { renk: '#d4f1fc', renk2: '#ffffff', r: R, yuvarlak: true, govde: kure(RO, 48, 26), kabuk, kalin: 8, ekler: [], ic, dilim: { geo: dg, mat: dm } });
    iriYap(t, kure(RO, 56, 27));
  })();

  /* ================= MANGO ================= */
  (function () {
    /* dönel gövde + eğme: z'de basık, dibi yana kıvrık. kıvrımın tersi gölgelendiricide mg(p) */
    const B = 1.16, Z = .80, a = dizi(profil([[0, .97], [.30, .96], [.66, .78], [.90, .34], [.94, -.10], [.84, -.52], [.58, -.90], [.26, -1.08], [0, -1.12]].map(p => [p[0] * B * .98, p[1] * B])), 14);
    const RO = f => diziDeger(a, f), bk = y => B * (.19 * (y / B) * (y / B) - .12 * (y / B) - .07);
    const gl = diziGLSL(a).replace('float fF(vec3 p){', `vec3 mg(vec3 p){ float u=p.y/${F(B)}; p.x-=${F(B)}*(.19*u*u-.12*u-.07); p.z/=${F(Z)}; return p; }\nfloat fF(vec3 p){ p=mg(p);`);
    const ag = (n, m) => { const g = kure(RO, n, m), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + bk(p.getY(i)), p.getY(i), p.getZ(i) * Z); g.computeVertexNormals(); return MV.yumusakN(g); };
    const kabuk = boya({ isl: 1, on: gl, desen: `vec3 m=mg(p), w=normalize(m); float y=p.y/${F(B)}, ss=length(w.xz); float nn=gr(w.xy*2.6+3.)*.6+gr(w.zy*5.+w.x*2.)*.4-.5;
      c=mix(R(255.,170.,26.),R(255.,206.,54.),smoothstep(-.9,.5,y-w.x*.35)); float al=dot(w,normalize(vec3(.72,.62,.12)))+nn*.5; c=mix(c,R(255.,132.,44.),smoothstep(-.30,.22,al)*.9); c=mix(c,R(250.,62.,66.),smoothstep(.08,.62,al)); c=mix(c,R(226.,30.,78.),smoothstep(.62,1.05,al)*.7);
      float ye=smoothstep(.45,1.,dot(w,normalize(vec3(-.75,.60,.1)))+nn*.35); c=mix(c,R(186.,212.,62.),ye*.75);
      { float NN=13., la=asin(clamp(w.y,-1.,1.)), sat=floor((la/3.14159+.5)*NN), lt=((sat+.5)/NN-.5)*3.14159, MM=max(floor(cos(lt)*NN*2.),3.), u=atan(w.z,w.x)/6.28318*MM+hs(vec2(sat,1.)); vec2 id=vec2(mod(floor(u),MM),sat), e=vec2((fract(u)-.5)*6.28318/MM*cos(lt),la-lt)+(vec2(hs(id),hs(id+7.))-.5)*.11; c=mix(c,R(255.,226.,130.),(1.-sb(.017*(.6+.8*hs(id+5.)),length(e)))*step(.35,hs(id+3.))*.75); }
      c=mix(c,R(150.,104.,44.),(1.-smoothstep(.05,.17,ss))*step(0.,w.y));` });
    /* yassı çekirdek: gerçek 3B elipsoit; düzlem çok kaçarsa hafifçe içeri alınır ki her kesimde görünsün */
    const ic = boya({ isl: 0, islak: .85, r: B, on: gl, desen: KESIT + KABUK + ISIK + `float B=${F(B)}, k=dk/B, w=px/B, t=r2/(r2+dk);
      c=mix(R(255.,176.,40.),R(255.,142.,18.),smoothstep(.25,.95,t));
      vec3 A=vec3(.47,.74,.235)*B, m=p-vec3(-.02*B,-.03*B,0.); float sp=length(N*A), h2=dot(m,N); m-=N*(h2-clamp(h2,-.52*sp,.52*sp)); float oz=length(m/A), gz=length(vec3(dot(m/(A*A),e2),dot(m/(A*A),e1),0.))/max(oz,.05), dz=(oz-1.)/max(gz,.35)/B;      // dz: çekirdek kenarına uzaklık
      float lf=gr(vec2(q.x*17.,q.y*3.2)/B+5.), l2=gr(vec2(q.x*31.,q.y*5.)/B); c=mix(c,R(255.,204.,88.),smoothstep(.52,.86,lf)*.55*kw(.05,k,.03)); c=mix(c,R(248.,134.,14.),smoothstep(.40,.14,l2)*.40);
      c=mix(c,R(255.,226.,120.),(1.-smoothstep(.0,.15+.10*lf,dz))*.85); c=mix(c,R(222.,142.,40.),1.-kw(.026,dz,w)); vec3 ck=mix(R(255.,246.,218.),R(248.,226.,172.),smoothstep(-.12,.0,dz)); ck=mix(ck,R(226.,196.,134.),smoothstep(.52,.80,gr(vec2(q.x*15.+sin(q.y*3./B)*1.2,q.y*2.4)/B+11.))*.75); ck=mix(ck,vec3(1.),(1.-kw(.018,abs(dz+.055),w))*step(.35,dot(normalize(q+1e-5),L2))*.9);
      c=mix(c,ck,1.-kw(.0,dz,w)); c=mix(c,R(255.,212.,84.),1.-kw(.066,k,w)); float al=dot(normalize(p),normalize(vec3(.72,.62,.12))); c=mix(c,mix(R(255.,176.,36.),R(240.,60.,64.),smoothstep(-.2,.4,al)),1.-kw(.040,k,w)); islak*=kw(.07,k,w)*kw(.0,dz,w);` });
    const ek = birlestir([uvKay(sapYap(t => V(bk(B) + .02 - .12 * t * t, B * (.88 + .34 * t), .03 * t), t => .070 * (1 + .55 * t * t), 7, 9), 2), don(yaprak(.98, .235, .95, { n: 12, kes: 8, kalin: .05, oluk: .35 }), .62, 1.15, 0, bk(B) + .03, .96 * B, 0)]);
    const s = new THREE.Shape(); s.absellipse(0, 0, .42, .58, 0, 2 * PI, false); const dg = lokma(s, .20, .055, 26); { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + .16 * p.getY(i) * p.getY(i) - .03); dg.computeVertexNormals(); MV.yumusakN(dg); }
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x+.03-.16*p.y*p.y,p.y)/vec2(.475,.635); float r=length(q), w=px/.5; vec2 z=vec2(q.x*.78+q.y,q.x*.78-q.y)*1.62; vec2 f=abs(fract(z)-.5), hc=fract(z)-.5; float kn=.5-max(f.x,f.y);
      c=mix(R(255.,206.,70.),R(255.,164.,26.),smoothstep(-.35,.45,-hc.x*.6+hc.y*-.0+.1)); c=mix(c,R(255.,236.,150.),(1.-kw(.13,length(hc-vec2(.14,.0)),w*2.))*.9); c=mix(c,R(226.,108.,10.),1.-kw(.065,kn,w*1.6)); c=mix(c,R(255.,214.,90.),kw(.85,r,w)); c=mix(c,mix(R(255.,170.,40.),R(242.,58.,66.),smoothstep(-.35,.30,q.x+q.y*.5)),kw(.915,r,w)); duz=step(.7,abs(vNo.z));` });
    const t = ekle('mango', { renk: '#ffb023', renk2: '#ffe07a', r: 1.16, yuvarlak: false, eksen: V(0, 0, 1), govde: ag(46, 27), kabuk, kalin: 8, ekler: [{ geo: ek, mat: YAPRAKLI, kalin: 5 }], ic, dilim: { geo: dg, mat: dm } });
    iriYap(t, ag(56, 27));
  })();

  /* ================= NAR ================= */
  (function () {
    const R = 1.20, a = dizi(f => R * (.985 - .06 * Math.pow(Math.cos(f), 2) + .021 * Math.cos(6 * f) * Math.pow(Math.sin(f), .5) + .06 * Math.exp(-f * f * 11) - .03 * Math.exp(-(PI - f) * (PI - f) * 20)), 14), gl = diziGLSL(a), RO = f => diziDeger(a, f), YUZ = (f, t) => RO(f) * (1 + .016 * Math.cos(6 * t) * Math.pow(Math.sin(f), 2));
    const kabuk = boya({ isl: .95, desen: `vec3 w=normalize(p); float ss=length(w.xz); vec2 cv=w.xz/max(ss,.06); float nn=gr(cv*5.+w.y*1.6)*.55+gr(cv*13.-w.y*2.)*.45;
      c=mix(R(206.,22.,112.),R(255.,78.,150.),smoothstep(-.8,.7,w.y+(nn-.5)*.6)); c=mix(c,R(255.,142.,170.),smoothstep(.58,.86,nn)*.55*smoothstep(-.8,.2,w.y)); c=mix(c,R(255.,196.,128.),(1.-smoothstep(.22,.62,ss+(nn-.5)*.35))*step(0.,w.y)*.85); c=mix(c,R(150.,14.,90.),(1.-smoothstep(.04,.24,ss))*step(w.y,0.)*.75);
      float kos=abs(fract(atan(w.z,w.x)/6.28318*6.)-.5); c=mix(c,R(176.,12.,100.),smoothstep(.13,.0,.5-kos)*.30*smoothstep(.3,.8,ss));
      { float NN=14., la=asin(clamp(w.y,-1.,1.)), sat=floor((la/3.14159+.5)*NN), lt=((sat+.5)/NN-.5)*3.14159, MM=max(floor(cos(lt)*NN*2.),3.), u=atan(w.z,w.x)/6.28318*MM+hs(vec2(sat,1.)); vec2 id=vec2(mod(floor(u),MM),sat), e=vec2((fract(u)-.5)*6.28318/MM*cos(lt),la-lt)+(vec2(hs(id),hs(id+7.))-.5)*.10; c=mix(c,R(255.,206.,190.),(1.-sb(.015*(.6+.8*hs(id+5.)),length(e)))*step(.45,hs(id+3.))*.7); }` });
    /* odacıklar: 6 dilim + yatay zar (gerçek 3B). od(P): odacık sınırına uzaklık (R birimi, >0 içerde). Taneler kesit düzleminde sıkışık petek; odacığa sığmayan tane hiç çizilmez → yarım tane yok */
    const OD = `float od(vec3 P,vec3 N,float my,float faz){ float l=length(P*vec3(1.,1.085,1.)), rr=length(P.xz), a=(atan(P.z,P.x)-faz)/6.28318*6.+.5, ac=(fract(a)-.5)*1.047198; float sinir=(floor(a)+(ac>0.?1.:0.))*1.047198-.523599+faz; vec3 nb=vec3(-sin(sinir),0.,cos(sinir));
        float zr=rr*sin(.523599-abs(ac))/max(sqrt(max(1.-dot(N,nb)*dot(N,nb),0.)),.40)-.026; float gb=rr-.10-.06*smoothstep(.5,.95,abs(P.y)); float yt=abs(P.y+.10+.05*cos(3.*(a*1.047198)))/max(my,.05)-.028+(1.-smoothstep(.30,.60,my))*9.; return min(min(zr,.845-l),min(gb,yt)); }`;
    const TANE = (g, w) => `{ float b=length(${g}), y1=dot(${g},L2); vec3 tc=mix(R(255.,52.,116.),R(255.,26.,88.),hs(sid)); tc=mix(tc,R(255.,132.,166.),smoothstep(.15,-.85,y1)*.85); tc=mix(tc,R(214.,8.,82.),smoothstep(.45,1.,b)*smoothstep(-.3,.6,y1)*.8); tc=mix(tc,R(255.,190.,204.),(1.-kw(.26,length(${g}+L2*.40),.10))*.75); tc=mix(tc,vec3(1.),1.-kw(1.,length(vec2(dot(${g}-L2*.44,vec2(-L2.y,L2.x))/.30,dot(${g}-L2*.44,L2)/.19)),${w}*5.)); et=tc; }`;
    const ic = boya({ isl: 0, islak: .55, r: R, on: gl + OD, desen: KESIT + KABUK + ISIK + `float R0=${F(R)}, k=dk/R0, w=px/R0; vec3 P=p/R0; vec2 Q=q/R0; bool enine=en>.64; float faz=atan(N.z,N.x)+1.5708, o, S=.205, f1=9., f2=9.; vec2 g1=vec2(0.), sid=vec2(0.);
      float s0=sqrt(max(1.-h*h/(R0*R0),.3)), an=atan(q.x,q.y), od0=floor(an/1.047198+.5), ta0=od0*1.047198, aa=an-ta0, rn=r2/R0/s0; if(enine) Q/=s0;
      if(enine) o=min(min(rn*sin(max(.523599-abs(aa),0.))-.024,.850-rn),rn-.105); else o=od(P,N,my,faz);
      c=mix(R(255.,246.,214.),R(255.,232.,176.),smoothstep(.35,.95,r2/R0)); c=mix(c,R(255.,220.,186.),kw(.0,o,.02)); c=mix(c,R(246.,178.,150.),kw(.0,o,.010)*smoothstep(.07,.0,o)*.7);
      if(enine){ S=.205; vec2 ux=vec2(cos(ta0),-sin(ta0)), uy=vec2(sin(ta0),cos(ta0)); float oi=mod(od0,6.); for(int i=0;i<6;i++){ vec2 m; float ra=.112; if(i==0){ m=vec2(0.,.262); ra=.094; } else if(i<3) m=vec2(i==1?-.118:.118,.468); else if(i==3) m=vec2(0.,.705); else { m=vec2(i==4?-.236:.236,.655); ra=.104; }
          vec2 id=vec2(float(i),oi); m+=(vec2(hs(id+3.),hs(id+17.))-.5)*.022; ra*=.96+.12*hs(id+31.); vec2 g=Q-(ux*m.x+uy*m.y); float d=length(g)/ra*.535; if(d<f1){ f2=f1; f1=d; g1=g/ra*.52; sid=id; } else f2=min(f2,d); } }
      else { vec2 e=vec2(Q.x/S,Q.y/(S*.8660)); float jj=floor(e.y+.5);
      for(int j=-1;j<=1;j++){ float sy=jj+float(j), ka=mod(sy,2.)*.5, ii=floor(e.x-ka+.5); for(int i=-1;i<=1;i++){ vec2 id=vec2(ii+float(i),sy); vec2 m=vec2((id.x+ka)*S,sy*S*.8660)+(vec2(hs(id+3.),hs(id+17.))-.5)*S*.30; vec3 C=(e2*m.x+e1*m.y)+N*h/R0; float oc=od(C,N,my,faz); if(oc<S*.24) continue; vec2 g=Q-m; float d=length(g)/S/clamp((oc+.045)/(S*.50),.60,1.06); if(d<f1){ f2=f1; f1=d; g1=g/S; sid=id; } else f2=min(f2,d); } } }
      float ta=min(.535-f1,(f2-f1)*.55-.030), wt=w/S; vec3 et; ${TANE('g1/.52', 'wt')} c=mix(c,R(178.,10.,74.),kw(-.045,ta,wt)); c=mix(c,et,kw(.018,ta,wt));
      c=mix(c,R(255.,236.,190.),1.-kw(.105,k,w)); c=mix(c,R(255.,196.,150.),1.-kw(.052,k,.010)); c=mix(c,R(224.,30.,112.),1.-kw(.040,k,w)); islak*=kw(.04,k,w);` });
    const TAC = boya({ isl: .3, desen: `if(vU.x>1.9){ c=mix(R(255.,170.,120.),R(236.,60.,120.),vU.y); float r=length(p.xz)/${F(R)}; float ic=step(.999,vU.y); if(ic>.5){ isl=0.; float ci=length(p.xz)/${F(R * .265)}; vec2 yy=normalize(p.xz+1e-5); c=mix(R(122.,24.,62.),R(200.,54.,80.),smoothstep(.45,1.,ci)); c=mix(c,R(255.,206.,96.),smoothstep(.62,.80,gr(yy*7.+ci*2.))*(1.-smoothstep(.55,.75,ci))); } } else { c=mix(R(232.,44.,118.),R(255.,206.,104.),smoothstep(.15,.95,vU.y)); float od=abs(fract(vU.x*2.)-.5); c=mix(c,R(190.,24.,96.),(1.-ks(.05,od))*step(vU.y,.85)*.55); }` });
    const tac = (n, m) => { const L = [uvKay(MV.supur(5, 18, t => V(0, R * (.925 + .12 * t), 0), t => R * (.30 - .035 * t - .02 * Math.sin(t * PI)), t => R * (.30 - .035 * t - .02 * Math.sin(t * PI)), () => ({ x: V(1, 0, 0), y: V(0, 0, -1) })), 2)];
      for (let i = 0; i < 6; i++) { const y = (i + .5) / 6 * 2 * PI; L.push(don(yaprak(.56 * R * (i % 2 ? .92 : 1), .190 * R, .60, { n, kes: m, kalin: .055, oluk: .30, bic: t => (1 - .18 * t) * Math.pow(1 - Math.pow(t, 1.9), .85) }), .36, y, 0, Math.sin(y) * .255 * R, .965 * R, Math.cos(y) * .255 * R)); } return birlestir(L); };
    const Rd = .66, s = new THREE.Shape(); s.absarc(0, 0, Rd, PI * 1.02, PI * 1.98, false); s.quadraticCurveTo(0, .16, -Rd * .98, -.04); const dg = lokma(s, .20, .05, 24); dg.translate(0, .30, 0);
    const dm = boya({ isl: 0, desen: `float px=length(fwidth(p))*.55; vec2 q=vec2(p.x,p.y-.30), L2=vec2(-.62,.78); float r=length(q)/${F(Rd + .05)}, w=px/${F(Rd + .05)}; c=mix(R(255.,246.,214.),R(255.,228.,180.),r); duz=step(.7,abs(vNo.z)); float f1=9., f2=9.; vec2 g1=vec2(0.), sid=vec2(0.);
      if(duz>.5) for(int i=0;i<7;i++){ float fi=float(i); float a=i<5?(fi-2.)*.560:(fi-5.5)*.80, R1=i<5?.478:.232; vec2 m=vec2(sin(a),-cos(a))*R1; float d=length(q-m)/.132; if(d<f1){ f2=f1; f1=d; g1=(q-m)/.132; sid=vec2(fi,3.); } else f2=min(f2,d); }
      float ta=min(1.-f1,(f2-f1)*.55-.03), wt=px/.132; vec3 et; ${TANE('g1', 'wt')} c=mix(c,R(178.,10.,74.),kw(-.10,ta,wt)); c=mix(c,et,kw(.03,ta,wt)); c=mix(c,R(224.,30.,112.),kw(.925,r,w));` });
    const t = ekle('nar', { renk: '#ff4fa0', renk2: '#ffb8dc', r: R, yuvarlak: true, govde: kure(YUZ, 48, 26), kabuk, kalin: 8, ekler: [{ geo: tac(6, 6), mat: TAC, kalin: 5, merkez: V(0, R, 0) }], ic, dilim: { geo: dg, mat: dm } });
    iriYap(t, kure(YUZ, 60, 25)); { const g = tac(10, 10); g.computeBoundingSphere(); t.iri.ekler = [{ geo: g, mat: TAC, kalin: 6, merkez: V(0, R, 0) }]; }
  })();

  for (const k in SIMGE) if (T[k]) { T[k].simge = SIMGE[k]; if (T[k].iri) T[k].iri.simge = SIMGE[k]; }
})();
