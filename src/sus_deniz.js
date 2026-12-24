/* Denizin iki yavrusu: YUNUS ve BALİNA (gerçek 3B, kemikli; model/sus_yunus.js, sus_balina.js). Kumsal yeri kullanır. Sahibi: susdeniz ajanı.
   MV.susDeniz.kur(ctx) → Promise<{grup, yunus, balina}>   grup'u sahneye ekle (bir kez kurulur; modeller o an iner)
   MV.susDeniz.yer({su, sol, sag, bos})   su: su yüzünün ekran dibinden yüksekliği · sol/sag: oynayabilecekleri x aralığı (z=0 birimi) · bos: ±1 boş yan
   MV.susDeniz.sakinYer = {su, x|null} | null   menü ve son ekran: düğmeler ufku kapatır; yalnız yunus, kıyıya yakın (su) ve x'te başını çıkarır; sıçrama ve fıskiye yok.
     Yumurta sahnesinde de yalnız yunus ve aynı x (su değişmez). x null: boşluk yok, çıkmaz. Yavrunun başı sonradan yaklaşırsa yunus dalar
   MV.susDeniz.guncelle(dt)               gösterileri kendisi seçer; seri, kutlama, dev, kesiş olaylarını kendi dinler
   MV.susDeniz.oynat('atla'|'takla'|'burgu'|'bak'|'fiskiye'|'birlikte', x)   · .mesgul · .dur()
   Bütün ölçüler EKRAN BİRİMİ (z=0 düzlemi); gerçek derinlik Z0'da. Su yüzü gölgelendiricide keser: suyun altı turkuazlaşıp kaybolur, kenarında köpük çizgisi. En çok 5 çizim çağrısı. */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, kis = MV.kis, kar = MV.kar, yum = MV.yum, v4 = (a, b, c, d) => new THREE.Vector4(a || 0, b || 0, c || 0, d || 0);
  const Z0 = -15, EGIM = .20, NS = 6, SIRA = -97.36;
  const say = (a, b) => a + (b - a) * rs(), rs = MV.rasgele(MV.sessiz ? 11 : (Date.now() & 0xffff));
  const U = { uDz: { value: v4(22.4, Z0, 1.67, EGIM) }, uSuY: { value: -3 }, uZt: { value: 0 }, uS: { value: Array.from({ length: NS }, () => v4(0, 0, 9, 0)) }, uH: { value: [v4(), v4()] }, uG: { value: [v4(), v4()] }, uF: { value: v4() }, uF2: { value: v4() }, uZk: { value: new THREE.Vector2() } };
  const yer = { su: -3, sol: -4.6, sag: 4.6, olcek: 1 }, grup = new THREE.Group(); let kurulum = null, hazir = false, Yu = null, Ba = null, G = null, bekle = 3, sira = 0, sN = 0, kesX = 0, kesY = 0, kesT = 9;

  /* tam çözümlü yay (dino.js ile aynı): f Hz, z<1 taşar */
  function yay(s, h, f, z, dt) { if (dt <= 0) return s.x; const w = 2 * PI * f, k = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = cos(k * dt), q = sin(k * dt) / k, x = s.x - h, v = s.v; s.x = h + e * (x * c + (v + z * w * x) * q); s.v = e * (v * c - (z * w * v + w * w * x) * q); return s.x; }

  /* ---------- su yüzü: gölgelendirici parçası (h: bu noktanın su üstündeki yüksekliği, ekran birimi) ---------- */
  const SUH = g => `float D=max(-${g}.z,.01)/uDz.x; float h=${g}.y/D-(uSuY-uDz.w*(${g}.z+uDz.x-uDz.y)/uDz.z)+.022*sin(${g}.x*3.6+uZt*2.6)+.012*sin(${g}.x*8.1-uZt*3.7);`;
  const sayd = m => { m.blending = THREE.CustomBlending; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return m; }; // tuvalin alfası 1 kalsın, yoksa sayfa zemini sızar
  const suU = () => ({ uDz: U.uDz, uSuY: U.uSuY, uZt: U.uZt });
  function deriBoya(map) {
    const m = MV.boya({ map, isl: 0, yum: .13, u: suU(), desen: SUH('vG') + `if(h<-.62) discard; if(vU.x<.262&&vU.y>.738) duz=.72;
      float al=smoothstep(.03,-.05,h); c=mix(c,R(44.,176.,212.),al*(.62+.36*smoothstep(0.,-.45,h))); duz=max(duz,al*.6); diffuseColor.a=1.-smoothstep(-.02,-.60,h);
      float kn=smoothstep(.050,.036,h)*smoothstep(-.035,-.020,h); c=mix(c,vec3(1.),kn); duz=max(duz,kn);` });
    return sayd(m);
  }
  function deriCizgi(m, kalin) {
    const k = MV.konturEkle(m, kalin, { geri: .16 }), a = k.material, e = a.onBeforeCompile; sayd(a);
    a.onBeforeCompile = s => { e(s); Object.assign(s.uniforms, suU()); s.vertexShader = s.vertexShader.replace('void main(){', 'varying vec3 vS; void main(){').replace('vec2 kd=', 'vS=mvPosition.xyz; vec2 kd=');
      s.fragmentShader = 'uniform vec4 uDz; uniform float uSuY,uZt; varying vec3 vS;\n' + s.fragmentShader.replace('gl_FragColor=vec4(diffuse,opacity);', SUH('vS') + 'if(h<-.40) discard; float al=smoothstep(.02,-.05,h); gl_FragColor=vec4(mix(diffuse,vec3(.02,.20,.36),al),1.-al*.55-.45*smoothstep(-.05,-.40,h));'); };
    a.customProgramCacheKey = () => 'kontur2su'; k.frustumCulled = false; return k;
  }

  /* ---------- yavru ---------- */
  const KEM = ['govde', 'gogus', 'kafa', 'cene', 'dil1', 'goz_L', 'goz_R', 'kuyruk1', 'kuyruk2', 'kuyruk3', 'kuyruk4', 'kol_L', 'kol_R', 'sirt'];
  function modelIste(ad) { if (MV.model[ad]) return Promise.resolve(); return new Promise(t => { const e = document.createElement('script'); e.async = true; e.src = (/\/deneme\//.test(location.pathname) ? '../' : '') + 'model/sus_' + ad + '.js'; e.onload = e.onerror = () => t(); document.body.appendChild(e); }); }
  async function yavru(ad, boy) {
    await modelIste(ad); const gl = await MV.modelYukle(ad); if (!gl) return null; const D = { ad, boy, g: new THREE.Group(), ic: new THREE.Group(), K: {}, s: {}, P: {}, kirpT: 1.5, kirp: 0, faz: rs() * 6 }, kok = gl.scene, ag = [];
    kok.traverse(o => { if (o.isSkinnedMesh) ag.push(o); else if (KEM.indexOf(o.name) >= 0) D.K[o.name] = o; }); const a = ag[0]; a.material = deriBoya(a.material.map); a.frustumCulled = false; a.renderOrder = SIRA; await MV.nefes(0);
    const k = deriCizgi(a, ad === 'yunus' ? 5.6 : 6.2); k.renderOrder = SIRA; D.ag = a; D.sek = a.morphTargetDictionary; D.mor = a.morphTargetInfluences; const m = D.K.govde; m.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld); kok.position.set(-p.x, -p.y, -p.z);
    D.ic.add(kok); D.g.add(D.ic); D.g.rotation.order = 'YXZ'; D.g.visible = false; grup.add(D.g); sifir(D); return D;
  }
  /* poz: hedefler P'ye yazılır; yaylı kanallar ağırlık ve taşma verir */
  const YAYLI = { yaw: [1.6, .75], kafaX: [2.2, .55], kafaY: [1.8, .6], kol: [2.6, .38], kolF: [2.4, .45], gulus: [3, .8], yanak: [3.2, .5], saskin: [3.4, .6], cene: [4.2, .55], esne: [2.6, .32], gx: [4.5, .8], gy: [4.5, .8], sal: [1.7, .45] };
  function sifir(D) { for (const k in YAYLI) { D.s[k] = { x: 0, v: 0 }; D.P[k] = 0; } D.s.y = { x: -3, v: 0 }; Object.assign(D.P, { x: 0, y: -3, pitch: 0, roll: 0, k: [0, 0, 0, 0], on: 0, wink: 0 }); }
  function pozla(D, dt) { // P → kemikler
    const P = D.P, s = D.s, K = D.K; for (const k in YAYLI) yay(s[k], P[k], YAYLI[k][0], YAYLI[k][1], dt); D.faz += dt;
    D.kirpT -= dt; if (D.kirpT < 0) { D.kirpT = say(1.6, 3.4); D.kirpS = .20; } D.kirpS = Math.max(0, (D.kirpS || 0) - dt); const kr = Math.max(D.kirpS > 0 ? sin(PI * kis(D.kirpS / .20, 0, 1)) : 0, P.kirp || 0);
    const cz = U.uDz.value.x, d = U.uDz.value.z, ol = D.boy * yer.olcek * d, e = s.esne.x; D.g.position.set(P.x * d, (yer.su + P.y) * d, Z0 + (P.z || 0)); D.g.scale.set(ol * (1 - e * .5), ol * (1 - e * .5), ol * (1 + e));
    D.g.rotation.set(-P.pitch, s.yaw.x, 0); D.ic.rotation.z = P.roll + s.sal.x;
    K.govde.rotation.set(0, 0, 0); K.gogus.rotation.set(P.on * .4 + s.kafaX.x * .35, s.kafaY.x * .3, 0); K.kafa.rotation.set(P.on * .6 + s.kafaX.x * .65, s.kafaY.x * .7, 0);
    for (let i = 0; i < 4; i++) K['kuyruk' + (i + 1)].rotation.set(P.k[i], (P.ky || 0) * (i + 1) * .3, 0);
    K.kol_L.rotation.set(0, s.kolF.x, s.kol.x); K.kol_R.rotation.set(0, -s.kolF.x, -(P.kolR === undefined ? s.kol.x : P.kolR)); if (K.sirt && D.ad === 'yunus') K.sirt.rotation.set(-s.esne.x * .8, 0, s.sal.x * .5);
    K.cene.rotation.x = Math.max(0, s.cene.x); K.dil1.rotation.x = -.12 * kis(s.cene.x * 2, 0, 1);
    const gy = kis(s.gy.x, -.34, .34), gx = kis(s.gx.x, -.30, .30); K.goz_L.rotation.set(-gx, gy, 0); K.goz_R.rotation.set(-gx, gy, 0);
    const m = D.mor, S = D.sek; m[S.kirp] = kis(kr, 0, 1); m[S.gulus] = kis(s.gulus.x, 0, 1.15); m[S.yanak] = kis(s.yanak.x, 0, 1.2); m[S.saskin] = kis(s.saskin.x, 0, 1.1) * (1 - kr);
  }
  /* göz + baş: en son kesilen ya da en yakın meyveye, yoksa kameraya bakar */
  function bak(D, guc) {
    let x = 0, y = 1.5, var_ = false; const L = MV.kesme && MV.kesme.canli; if (kesT < .9) { x = kesX; y = kesY; var_ = true; } else if (L) { let u = 1e9; for (let i = 0; i < L.length; i++) { const m = L[i], q = Math.hypot(m.x - D.P.x, m.y - yer.su - 2); if (q < u) { u = q; x = m.x; y = m.y; var_ = true; } } }
    const dx = x - D.P.x, dy = y - (yer.su + D.P.y + .6), a = var_ ? Math.atan2(dx, 7) : 0, b = var_ ? Math.atan2(dy, 9) : .05, f = a - D.s.yaw.x; D.P.gy = kis(f, -.34, .34); D.P.gx = kis(b, -.2, .3); D.P.kafaY = kis(f * .55, -.5, .5) * guc; D.P.bak = b;
  }

  /* ---------- su: köpük, damla, halka, su altı gölgesi, kalp fıskiye (hepsi tek ağ; mürekkep → su → parlak katmanları üst üste birleşir) ---------- */
  function suAgi() {
    const K = [], T = [], A = [], B = [], I = []; let n = 0; const r = MV.rasgele(4), kat = [[], [], [], []];
    const ekle = (t, slot, a, b, kl) => kl.forEach(q => kat[q].push([t, slot, q, a, b]));
    for (let i = 0; i < 2; i++) ekle(0, i, [0, 0, 0, 0], [0, 0, 0, 0], [0]);                                                            // su altı gölgesi
    for (let s = 0; s < NS; s++) {
      for (let i = 0; i < 2; i++) ekle(1, s, [i, 0, 0, 0], [0, 0, 0, 0], [1, 3]);                                                      // yayılan halka
      [[-.66, .03, .15], [-.36, .05, .20], [0, .05, .22], [.36, .05, .20], [.66, .03, .15], [-.42, .25, .19], [-.14, .34, .22], [.18, .32, .21], [.44, .24, .18], [.02, .55, .17]].forEach((q, i) => ekle(2, s, [q[0] + .06 * (r() - .5), q[1] + .04 * r(), q[2] * (.95 + .2 * r()), i < 5 ? .12 : -.40], [r(), 0, 0, 0], [1, 2, 3]));   // köpük kümesi
      for (let i = 0; i < 13; i++) { const q = (i + .5) / 13 * 2 - 1; ekle(3, s, [q * (1.0 + .5 * r()), 2.5 + 1.5 * (1 - q * q) + .9 * r(), .055 + .060 * r(), (r() - .5)], [r() * .10, 0, 0, 0], [1, 2, 3]); }      // damlalar
    }
    for (let s = 0; s < 2; s++) for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; ekle(4, s, [cos(a), sin(a), .070 + .050 * r(), r() * 6], [0, 0, 0, 0], [1, 2, 3]); }    // gövdenin çevresindeki köpük
    for (const y of [-1, 1]) for (let i = 0; i < 57; i++) ekle(5, 0, [y, i / 56, i % 7 === (y < 0 ? 0 : 3) ? 1 : 0, r()], [0, 0, 0, 0], [1, 2, 3]);                                                                       // kalp
    for (let i = 0; i < 9; i++) ekle(6, 0, [i / 9, r() * 2 - 1, .05 + .035 * r(), 0], [0, 0, 0, 0], [1, 2, 3]);                                                                  // fıskiyeden saçılan
    kat.forEach(L => L.forEach(o => { for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { K.push(c[0], c[1], 0); T.push(o[0], o[1], o[2]); A.push(...o[3]); B.push(...o[4]); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }));
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(K, 3)); g.setAttribute('aT', F(T, 3)); g.setAttribute('aA', F(A, 4)); g.setAttribute('aB', F(B, 4)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uOrtam: MV.ortam }, U), depthWrite: false, depthTest: true, toneMapped: false, vertexShader: `
      attribute vec3 aT; attribute vec4 aA,aB; varying vec2 vQ; varying vec4 vR; varying vec3 vK; uniform vec4 uDz,uS[${NS}],uH[2],uG[2],uF,uF2; uniform vec2 uZk; uniform float uSuY,uZt;
      vec2 kalp(float s){ float t=3.14159*(1.-s), x=sin(t); return vec2(x*x*x,(13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t)+17.)/16.); }
      void main(){ int n=int(aT.y+.5); float t=0., r=0., kl=aT.z, hal=0., inc=1.; vec2 C=vec2(0.), eks=vec2(1.,0.), en=vec2(1.); float z=0., zo=0.; vec3 kap=vec3(0.);
        if(aT.x<.5){ zo=n==0?uZk.x:uZk.y; vec4 g=uG[n]; C=vec2(g.x,uSuY-g.y); r=g.z; en=vec2(1.,.24); hal=2.; inc=g.w; }
        else if(aT.x<1.5){ vec4 s=uS[n]; zo=s.y; t=s.z-aA.x*.22; float k=clamp(t/1.25,0.,1.); r=s.w*(.35+1.15*(1.-(1.-k)*(1.-k)))*step(0.,t)*step(k,.999); C=vec2(s.x,uSuY); en=vec2(1.,.26); hal=1.; inc=1.-k; z=-.3; }
        else if(aT.x<2.5){ vec4 s=uS[n]; zo=s.y; t=s.z-aB.x*.05; float k=smoothstep(0.,.13,t)*(1.-smoothstep(.32,.85,t)); float y=aA.y*(.8+.55*smoothstep(0.,.22,t))-1.5*max(t-.18,0.)*max(t-.18,0.)*2.; r=s.w*aA.z*k; C=vec2(s.x+aA.x*s.w*(.7+.55*smoothstep(0.,.5,t)),uSuY+s.w*max(y,-.05)*k); z=aA.w*2.; }
        else if(aT.x<3.5){ vec4 s=uS[n]; zo=s.y; t=s.z-aB.x; float g=7.2, q=sqrt(s.w), y=aA.y*t-g*t*t*.5; vec2 v=vec2(aA.x,aA.y-g*t); eks=normalize(v+vec2(1e-3)); float hz=clamp(length(v)*.09,0.,.42); en=vec2(1.+hz,1.-hz*.45); r=q*aA.z*smoothstep(0.,.08,t)*step(-.12,y)*(1.-smoothstep(.95,1.25,t)); C=vec2(s.x,uSuY)+vec2(aA.x*(.18+t),y)*s.w; z=aA.w*3.; }
        else if(aT.x<4.5){ zo=n==0?uZk.x:uZk.y; vec4 h=uH[n]; r=aA.z*h.w*(1.+.22*sin(uZt*2.3+aA.w)); C=vec2(h.x+aA.x*h.y*(1.+.03*sin(uZt*1.7+aA.w)),uSuY-aA.y*h.z*uDz.w); z=aA.y*h.z*uDz.z; en=vec2(1.15,.72); r*=h.w>.02?1.:0.; }
        else if(aT.x<5.5){ float s=aA.y; z=uZk.y; float k=uF.z, f=uF2.x; float q=min(s,k*1.02); vec2 p=kalp(q); float ag=smoothstep(0.,.12,s); r=uF.w*(.115+.030*sin(s*15.-uZt*11.)+.05*smoothstep(.10,.0,k*1.02-s)*step(k,.98))*(.62+.38*ag)*smoothstep(0.,.06,k); 
          float b=smoothstep(0.,.16,f); r*=mix(1.,aA.z>.5?1.2:0.,b)*(1.-smoothstep(.75,1.,f)); C=uF.xy+vec2(aA.x*p.x*(1.+.02*sin(uZt*5.)),p.y*(1.+.02*sin(uZt*6.1)))*uF.w; C+=vec2(aA.x*p.x*f*.5,-2.6*f*f*(1.+.5*aA.w))*uF.w; if(C.y<uSuY-.05) r=0.; z+=.4; }
        else { t=fract(uZt*1.05+aA.x); float k=uF.z*(1.-smoothstep(0.,.3,uF2.x)); r=aA.z*uF.w*sin(3.14159*t)*step(.3,k)*1.15; C=uF.xy+vec2(aA.y*t*.55,1.9*t-2.1*t*t)*uF.w; z=uZk.y+.5; }
        float ic=.0; vec2 kay=vec2(0.); 
        if(aT.x>1.5){ if(kl<1.5) r+=r>.004?.030*uF2.y:0.; else if(kl>2.5){ kay=vec2(-.20,.26)*r; r*=.56; } }
        if(r<.004){ gl_Position=vec4(0.,0.,2.,1.); return; }
        vec2 q=position.xy*(1.+.03/max(r,.03)); vQ=q; vec2 w=q*en*r; if(aT.x>2.5&&aT.x<3.5) w=eks*w.x+vec2(-eks.y,eks.x)*w.y; C+=kay+w;
        vec3 mur=vec3(.150,.235,.545), su=vec3(.600,.900,.965), bey=vec3(1.); if(aT.x<4.6&&aT.x>3.5||aT.x<2.5) su=vec3(.780,.955,.985);
        vR=hal>1.5?vec4(.02,.36,.56,.34*inc):vec4(kl<1.5?mur:kl<2.5?su:bey,1.); if(hal==1.) vR=kl<1.5?vec4(.10,.42,.66,.55*inc):vec4(1.,1.,1.,min(1.,inc*1.6)); vK=vec3(hal,r,hal==1.?(kl<1.5?.16:.10)*(.35+.65*inc)/max(r,.2)*.55+(kl<1.5?.02:0.):0.);
        C.y-=uDz.w*zo/uDz.z; float zz=uDz.y+z+zo, D=(uDz.x-zz)/uDz.x; gl_Position=projectionMatrix*viewMatrix*vec4(C*D,zz,1.); }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vR; varying vec3 vK; uniform vec3 uOrtam; void main(){ float d=length(vQ), w=fwidth(d)*.75+1e-4, a;
        if(vK.x>1.5) a=1.-smoothstep(.45,1.,d); else if(vK.x>.5) a=1.-smoothstep(vK.z-w,vK.z+w,abs(d-(1.-vK.z))); else a=1.-smoothstep(1.-w,1.+w,d);
        a*=vR.a; if(a<.004) discard; gl_FragColor=vec4(vR.rgb*uOrtam,a); }` });
    const o = new THREE.Mesh(g, sayd(m)); o.frustumCulled = false; o.renderOrder = SIRA + .03; return o;
  }
  function sicra(x, g, z) { U.uS.value[sN = (sN + 1) % NS].set(x, z || 0, 0, g * yer.olcek); }

  /* ---------- YUNUS: atlayış ---------- gövde, burnun geçtiği yayı kuyruğa kadar izler (gecikmeli bükülme) */
  const UZ = [.10, .25, .38, .50];                                    // kuyruk kemiklerinin gövde ortasına uzaklığı (boy payı)
  function atlayis(o) { const T = { atla: 1.42, burgu: 1.52, takla: 1.62 }[o.tur] * (1 + .12 * (o.ek || 0)), h = { atla: 1.28, burgu: 1.45, takla: 1.62 }[o.tur] * yer.olcek + (o.ek || 0) * yer.olcek, dip = 1.05 * yer.olcek, en = o.en; return { T, h, dip, en, y: u => -dip + (h + dip) * 4 * u * (1 - u), aci: t => { const u = kis(t / T, -.12, 1.12); return Math.atan((h + dip) * 4 * (1 - 2 * u) / T * .60 / (en / T)); } }; }
  function yunusAtla(L, x0, yon, ilk) { return { kim: Yu, L, x0, yon, i: 0, t: -(ilk === undefined ? .75 : ilk), su: 0, adim: atlaAdim }; }
  function atlaAdim(g, dt) {
    const D = Yu, P = D.P, o = g.L[g.i], A = o.A || (o.A = atlayis(o)), gl = U.uG.value[0]; g.t += dt; const t = g.t, u = t / A.T, y0 = g.yon, bosluk = .55;
    if (t < 0) { // hazırlık: su altında hızlanan gölge, yüzeyde kıpırtı
      const k = kis(-t / .75, 0, 1); gl.set(g.x0 - y0 * (1.5 * k * k + .15), .10 + .22 * k, .85 * D.boy * .5 * (1 - .35 * k), yum(.95, .3, k)); D.g.visible = false; if (!g.kip && t > -.30) { g.kip = 1; sicra(g.x0 - y0 * .1, .34); } return false;
    }
    if (u >= 1) { gl.w = Math.max(0, gl.w); if (g.su === 1) { g.su = 2; } const k = (t - A.T) / bosluk; D.g.visible = false; const s = g.L[g.i + 1]; g.kip = 0; gl.set(g.x0 + y0 * (A.en + .5 * kis(k, 0, 1)), .32 - .2 * k, .85 * D.boy * .5 * .8, s ? .9 : .9 * (1 - kis(k, 0, 1))); if (k < 1) return false; if (!s) { gl.w = 0; return true; } g.x0 += y0 * (A.en + .5); g.i++; g.t = -.02; g.su = 0; return false; }
    if (!g.L[g.i].b) { g.L[g.i].b = 1; sifir(D); D.s.yaw.x = P.yaw = y0 * 1.15; D.s.esne.x = .16; D.s.gulus.x = .8; D.g.visible = true; D.kirpT = 9; D.kirpS = 0; gl.w = 0; }
    const a = A.aci(t), v = Math.max(3.4, Math.hypot(A.en / A.T, (A.h + A.dip) * 4 * (1 - 2 * u) / A.T)), L = D.boy * yer.olcek, y = A.y(u), tepe = sin(PI * kis(u, 0, 1));
    P.x = g.x0 + y0 * A.en * u; P.y = y; P.z = 0; const sa = Math.abs(sin(D.s.yaw.x)); P.pitch = Math.atan(Math.tan(a) * sa);
    let on = a, cir = sin(t * 17) * .20 * (1 - yum(.10, .42, u)) + sin(t * 11) * .10 * yum(.55, .8, u); // çıkarken kuyruk çırpar
    for (let i = 0; i < 4; i++) { const q = A.aci(t - UZ[i] * L / v * 1.25); P.k[i] = kis(-(q - on) * .85, -.55, .55) + cir * (i + 1) * .30; on = q; } P.on = kis((a - A.aci(t + .30 * L / v)) * .8, -.5, .6);
    P.yaw = y0 * (1.15 - .42 * yum(.18, .5, u) * (1 - yum(.62, .9, u))); P.esne = .13 * (1 - 2 * yum(.05, .45, u)) * (u < .5 ? 1 : 0) + (u > .5 ? .10 * yum(.6, .95, u) - .05 : 0);
    const uc = yum(.20, .40, u) * (1 - yum(.66, .84, u)); P.kol = -.15 + .95 * uc + .22 * sin(t * 21) * uc; P.kolF = .35 * (1 - uc); P.gulus = .7 + .4 * tepe; P.cene = .42 * yum(.24, .42, u) * (1 - yum(.66, .82, u)); P.kafaX = -.10 * uc; P.gy = -y0 * .30; P.gx = .05; P.kirp = yum(.82, .90, u) + (o.tur !== 'atla' ? yum(.36, .44, u) * (1 - yum(.56, .64, u)) : 0); P.sal = 0;
    P.roll = -y0 * .22 * tepe; if (o.tur === 'burgu') { const q = yum(.20, .80, u); P.roll = y0 * 2 * PI * q; } if (o.tur === 'takla') { const q = yum(.20, .82, u), c = sin(PI * q); P.pitch -= 2 * PI * q; for (let i = 0; i < 4; i++) P.k[i] -= .24 * c; P.on += .5 * c; }
    if (g.su === 0 && y > -.45 * L) { g.su = 1; sicra(P.x + y0 * .30, .72); } if (g.su === 1 && u > .5 && y < .30 * L) { g.su = 2; sicra(P.x + y0 * .30, .92); g.dal = t; } if (g.su === 2 && t > g.dal + .20) { g.su = 3; sicra(P.x + y0 * .10, .62); }
    return false;
  }

  /* ---------- YUNUS: başını çıkarıp bakar, güler, yüzgeç çırpar ---------- */
  function yunusBak(x, sure, sas) { return { kim: Yu, t: 0, x, sure: sure || 5, sas, adim: bakAdim }; }
  function bakAdim(g, dt) {
    const D = Yu, P = D.P, t = (g.t += dt), gl = U.uG.value[0], H = U.uH.value[0], son = g.sure; if (!g.b) { g.b = 1; sifir(D); D.s.yaw.x = P.yaw = 0; D.s.y.x = -2.1; D.kirpT = 1.1; D.s.esne.x = .1; } if (t < .45) { gl.set(g.x, .16, .75 * (.4 + t), yum(0, .3, t)); D.g.visible = false; if (t > .18 && !g.k) { g.k = 1; sicra(g.x, .36); } return false; }
    gl.w = Math.max(0, gl.w - dt * 5); D.g.visible = true; const cik = t < son, haz = yum(son - .30, son, t); if (!g.s) { g.s = 1; sicra(g.x, .74); g.alcak = sakinMi() && modu() !== 'yumurta'; D.s.y.v = g.alcak ? 1.6 : 3.2; } bak(D, .8);
    P.x = g.x; P.z = 0; const yh = cik ? .34 + .12 * haz + .05 * sin(t * 2.4) : -2.5; yay(D.s.y, yh * yer.olcek, cik ? 1.25 : .9, cik ? (g.alcak && t < 1.2 ? .8 : .42) : .8, dt); /* alcak: menü/son'da çıkarken düğmeye değmesin */ P.y = D.s.y.x;
    const gul = Math.max(yum(1.0, 1.15, t) * (1 - yum(2.1, 2.35, t)), g.sev > 0 ? 1 : 0), dal = yum(son, son + .35, t); g.sev = (g.sev || 0) - dt; const nd = sin(t * 13) * gul;
    P.pitch = 1.06 + .06 * sin(t * 1.9) - .5 * dal; P.on = 1.02 - .75 * dal; P.kafaX = -P.bak * .5 + .10 * nd - .16 * haz; for (let i = 0; i < 4; i++) P.k[i] = .16 + .10 * sin(t * 4.2 - i * .8); P.yaw = (g.x > 0 ? -1 : 1) * (.62 + .10 * sin(t * 1.1)) * (1 - .5 * dal); P.sal = .09 * sin(t * 1.9 + 1) + .05 * nd;
    P.gulus = .85 + .25 * gul; P.cene = (.40 + .16 * nd) * gul + .30 * yum(3.15, 3.35, t) * (1 - yum(son - .6, son - .35, t)) + (g.sas && t < 1.6 ? .25 : 0); P.saskin = g.sas && t < 1.6 ? 1 : 0; const el = yum(1.0, 1.2, t) * (1 - yum(2.3, 2.6, t)), sal = yum(3.1, 3.3, t) * (1 - yum(son - .5, son - .2, t)); // önce çırpar, sonra tek yüzgeçle el sallar
    P.kol = .15 + .10 * sin(t * 2.4) + Math.max(el, g.sev > 0 ? 1 : 0) * (.45 + .55 * sin(t * 15)) + sal * (.95 + .40 * sin(t * 9.5)); P.kolR = D.kr = MV.yak(D.kr || 0, .15 + Math.max(el, g.sev > 0 ? 1 : 0) * (.45 + .55 * sin(t * 15)), 22, dt); P.kirp = gul * .0 + yum(son - .1, son + .1, t);
    const hw = yum(-1.6, -.4, P.y); H.set(g.x, .50 * yer.olcek, .42 * yer.olcek, hw); if (!cik && !g.d && t > son + .30) { g.d = 1; sicra(g.x, .62); } if (t > son + .85) { P.kolR = undefined; H.w = 0; D.g.visible = false; return true; } return false;
  }

  /* ---------- BALİNA: ağır ağır çıkar, yanaklarını şişirir, kalp fışkırtır, kuyruğunu gösterip dalar ---------- */
  const PUF = 2.75, BZ = -2.4;
  function balinaCik(x, uzat) { return { kim: Ba, t: 0, x, yon: x > 0 ? -1 : 1, uz: uzat || 0, adim: balinaAdim }; }
  function balinaAdim(g, dt) {
    const D = Ba, P = D.P, t = (g.t += dt), gl = U.uG.value[1], H = U.uH.value[1], F = U.uF.value, F2 = U.uF2.value, ol = yer.olcek, DAL = 6.1 + g.uz, PF = PUF + g.uz * .18, yo = g.yon; if (!g.b) { g.b = 1; sifir(D); D.s.yaw.x = P.yaw = yo * .80; D.s.y.x = -2.35; D.kirpT = 1.7; F.z = 0; F2.x = 0; }
    gl.set(g.x, .12, .5 + .85 * yum(0, .8, t), yum(0, .5, t) * (1 - yum(.9, 1.6, t))); if (t < .25) return false; D.g.visible = true; if (!g.s && t > .55) { g.s = 1; sicra(g.x, .86, BZ); } if (!g.s2 && t > .95) { g.s2 = 1; sicra(g.x + yo * .75, .5, BZ); }
    const t2 = t - DAL, ne = yum(PF - .75, PF - .15, t) * (1 - yum(PF - .02, PF + .06, t)), pu = t > PF ? Math.exp(-(t - PF) * 3.2) : 0, dal = yum(0, 1.1, t2), kur = yum(.35, 1.2, t2); // nefes, püf, dalış
    P.x = g.x; P.z = BZ; bak(D, .5); const yh = t2 < 0 ? .50 - .13 * ne + .055 * sin(t * 1.7) + .12 * yum(-.35, 0, t2) : kar(.28, -.72, yum(0, .9, t2)) - 2.1 * yum(1.9, 2.8, t2); if (t > PF && !g.p) { g.p = 1; D.s.y.v -= 1.5; D.s.esne.v -= .9; D.s.kafaX.v += 2.4; D.s.yanak.v -= 6; g.sev = 0; }
    yay(D.s.y, yh * ol, t2 < 0 ? .62 : 1.0, t2 < 0 ? .50 : .85, dt); P.y = D.s.y.x; g.sev = (g.sev || 0) - dt; const hz = kis(D.s.y.v, -2, 2), sev = g.sev > 0 ? 1 : 0;
    P.pitch = .05 + .10 * hz + .035 * sin(t * 1.25 + 1) - .95 * dal; P.yaw = yo * (.62 + .06 * sin(t * .8) + .55 * dal); P.sal = .045 * sin(t * 1.4) + .10 * sin(t * 9) * sev; P.esne = -.05 * ne + .03 * dal;
    for (let i = 0; i < 4; i++) P.k[i] = -.08 - .07 * hz + .05 * sin(t * 2.1 - i * .7) + kur * (.05 + .035 * i) + (i > 1 ? .34 * sin((t2 - .9) * 8.2 - (i - 2) * .9) * yum(.85, 1.1, t2) * (1 - yum(2.1, 2.5, t2)) : 0); P.on = .20 * dal;
    const kal = yum(PF, PF + .4, t) * (1 - yum(DAL - .6, DAL - .2, t)); P.kafaX = -P.bak * .4 - .14 * kal + .10 * ne; P.yanak = 1.1 * ne; P.saskin = .5 * ne; P.gulus = .75 + .4 * kal; P.cene = .30 * yum(PF + .25, PF + .5, t) * (1 - yum(PF + 1.7, PF + 2.0, t)) + .06 * kal + .25 * sev; P.gx = kal ? kar(P.gx, .28, kal) : P.gx;
    P.kol = .10 * sin(t * 2.1) + kal * (.30 + .30 * sin(t * 7.5)) + .5 * sev; P.kirp = yum(PF - .10, PF, t) * (1 - yum(PF + .22, PF + .34, t));
    // fıskiye: su deliğinden, başla birlikte
    const k = yum(PF, PF + .62, t), f = kis((t - PF - 1.95) / 1.25, 0, 1), d = U.uDz.value.z; if (k > 0 && f < 1) { D.K.sirt.getWorldPosition(tmp); const q = (U.uDz.value.x - tmp.z) / U.uDz.value.x; F.set(tmp.x / q, tmp.y / q - .02 - Math.max(0, f * 0), k, .80 * ol * (g.uz ? 1.12 : 1)); F2.x = f; } else F.z = 0;
    H.set(g.x + yo * .05, (1.02 - .55 * dal) * ol, 1.02 * ol * (1 - .5 * dal), yum(-1.3, -.2, P.y) * (1 - yum(1.9, 2.4, t2)) * 1.15); if (t2 > 2.30 && !g.d) { g.d = 1; sicra(g.x + yo * .38, .72, BZ); } if (t2 > .35 && !g.d2) { g.d2 = 1; sicra(g.x + yo * .6, .6, BZ); }
    if (t2 > 2.9) { H.w = 0; F.z = 0; D.g.visible = false; return true; } return false;
  }
  const tmp = new THREE.Vector3();

  /* ---------- gösteri seçimi ---------- */
  let hizli = 1;                                                       // yumurta gelirken süren gösteri çabuk bitsin
  const isler = [];                                                    // aynı anda yürüyen işler (kim başına bir)
  const bosMu = D => D && !isler.some(g => g.kim === D);
  const yanX = () => { const b = api.bos || (rs() < .5 ? -1 : 1), s = b < 0 ? -yer.sol : yer.sag; return b * kis(s * .60, 1.5, 3.1); };
  function atlat(L, yon, x) { const n = L.length, ol = yer.olcek; L = L.map(t => ({ tur: t, en: (t === 'atla' ? 2.35 : 2.2) * ol })); const top = L.reduce((a, o) => a + o.en, 0) + .5 * (n - 1); let x0 = (x === undefined ? (n > 1 ? 0 : yanX()) : x) - yon * top / 2; isler.push(yunusAtla(L, x0, yon)); }
  const modu = () => MV.durum.mod === 'durdu' ? sonMod : MV.durum.mod, sakinMi = () => { const m = modu(); return !!api.sakinYer && (m === 'menu' || m === 'son' || m === 'yumurta'); };
  const basUzak = x => { let u = 99; if (MV.dino && MV.dino.liste && MV.dino.bas) for (const D of MV.dino.liste) { const b = MV.dino.bas(D); if (b) u = Math.min(u, Math.abs(b.x - x)); } return u; };
  function suKoy() { const n = sakinMi() && modu() !== 'yumurta' ? api.sakinYer.su : yer.suD === undefined ? 3 : yer.suD; yer.su = MV.alan.y0 + n; U.uSuY.value = yer.su; }   // yalnız deniz boşken değişir
  function toparla() { // menü/son açıldı: süren gösteri kısa kesilir ama yarıda kaybolmaz
    api.sonra = null; const kis1 = q => { if (q.L && q.adim === atlaAdim) q.L.length = q.i + 1; else if (q.adim === balinaAdim) q.t = Math.max(q.t, 6.1 + q.uz - .15); else if (q.adim === bakAdim) q.sure = Math.min(q.sure, Math.max(q.t + .3, 1)); };
    for (let i = isler.length - 1; i >= 0; i--) { const g = isler[i]; if (g.adim === birlikteAdim) { if (!g.ic || (g.ic.adim === atlaAdim && g.ic.i === 0 && g.ic.t < 0)) { isler.splice(i, 1); U.uG.value[0].w = 0; Yu.g.visible = false; continue; } g.a = 3; kis1(g.ic); } else if (g.adim === atlaAdim && g.i === 0 && g.t < 0) { isler.splice(i, 1); U.uG.value[0].w = 0; } else if (g.adim === balinaAdim && g.t < .5) { isler.splice(i, 1); Ba.g.visible = false; U.uG.value[1].w = 0; } else kis1(g); }
    bekle = Math.max(bekle, 1.5);
  }
  function oynat(ad, x) {
    if (!hazir) return false; if (!isler.length) suKoy(); if (sakinMi()) { if (isler.length) return false; if (modT < 1.3 || api.sakinYer.x === null || basUzak(api.sakinYer.x) < 1.12) { bekle = 1; return false; } isler.push(yunusBak(api.sakinYer.x, 5, ad === 'sasir')); return true; } const y = rs() < .5 ? -1 : 1;
    if (ad === 'birlikte') { if (!bosMu(Yu) || !bosMu(Ba)) { api.sonra = ad; return false; } const m = x === undefined ? yanX() : x; isler.push(balinaCik(m, 1.9)); const L = [{ tur: 'atla', en: 3.9 * yer.olcek, ek: .95 }], M = [{ tur: 'takla', en: 3.9 * yer.olcek, ek: .80 }]; isler.push({ kim: Yu, t: 0, m, y: m > 0 ? -1 : 1, L, M, a: 0, adim: birlikteAdim }); return true; }
    if (ad === 'fiskiye') { if (!bosMu(Ba)) return false; isler.push(balinaCik(x === undefined ? yanX() : x)); return true; }
    if (!bosMu(Yu)) return false; if (ad === 'bak' || ad === 'sasir') isler.push(yunusBak(x === undefined ? yanX() : x, 5, ad === 'sasir')); else if (ad === 'ikili') atlat(['atla', 'burgu'], y, x); else atlat([ad], y, x); return true;
  }
  function birlikteAdim(g, dt) { // yunus balinanın üstünden iki kez atlar, sonra yanında güler
    g.t += dt; if (!g.ic && g.a === 0 && g.t > 1.15) { g.a = 1; g.ic = yunusAtla(g.L, g.m - g.y * 1.95 * yer.olcek, g.y); } else if (!g.ic && g.a === 1 && g.t > 5.1) { g.a = 2; g.ic = yunusAtla(g.M, g.m + g.y * 1.95 * yer.olcek, -g.y, .5); } else if (!g.ic && g.a === 2) { g.a = 3; g.ic = yunusBak(-Math.sign(g.m) * 2.4 * yer.olcek, 5); }
    if (g.ic && g.ic.adim(g.ic, dt)) { g.ic = null; if (g.a === 3) return true; } return false;
  }
  const KUR = ['atla', 'fiskiye', 'bak', 'takla', 'fiskiye', 'ikili', 'bak', 'burgu'];
  function sevindir(n) { // seri: görünen yavru coşar, görünmüyorsa yunus zıplar
    let g = null; isler.forEach(q => { const i = q.ic || q; if (i.adim === bakAdim || i.adim === balinaAdim) { i.sev = 1.3; g = i; if (i.kim) i.kim.s.y.v += i.kim === Ba ? .9 : 1.7; } }); if (!g && !isler.length) { oynat(n > 3 ? 'takla' : 'burgu'); bekle = 6; }
  }
  function kutlat() { // kutlama kısa: beklemeden başlasın; görünen varsa o coşar, öteki yanına katılır
    if (!isler.length) { const L = MV.dino && MV.dino.liste, D = L && L[0], x = yanX(); return void oynat('birlikte', D && x < 0 ? Math.min(-1.5, D.x0 / (D.d || 1) + 1.4) : x); } // solda: yumurta gelince ortadaki yavrunun geçeceği yerin dışında const g = isler[0]; if (g.kim === Ba) { sevindir(9); if (bosMu(Yu)) oynat('takla', 0); } else { if (g.adim === bakAdim) g.sure = Math.min(g.sure, g.t + .15); api.sonra = 'birlikte'; }
  }
  let dinliyor = false, sonMod = '', modT = 0; const burada = () => hazir && !!grup.parent && (!MV.yer || !MV.yer.simdi || MV.yer.simdi === 'kumsal');
  function dinle() {
    if (dinliyor) return; dinliyor = true; MV.on('kes', e => { kesX = e.x; kesY = e.y; kesT = 0; }); MV.on('seri', e => { if (burada()) sevindir(e.n); }); MV.on('yer', () => { dur(); bekle = 2.5; sonMod = ''; });
  }
  function dur() { isler.length = 0; api.sonra = null; if (Yu) Yu.g.visible = false; if (Ba) Ba.g.visible = false; U.uH.value.forEach(h => { h.w = 0; }); U.uG.value.forEach(h => { h.w = 0; }); U.uF.value.z = 0; U.uS.value.forEach(s => { s.z = 9; }); }

  const api = MV.susDeniz = {
    bos: 0, sonra: null, sakinYer: null, grup, oynat, dur, sicra, U, get mesgul() { return isler.length > 0; }, get yunus() { return Yu; }, get balina() { return Ba; },
    kur(ctx) {
      return kurulum || (kurulum = (async () => { api.yer({}); Yu = await yavru('yunus', 2.35); await MV.nefes(0); Ba = await yavru('balina', 2.55); await MV.nefes(0); api.su = suAgi(); grup.add(api.su); U.uF2.value.y = 1; U.uZk.value.y = BZ; dinle(); hazir = !!(Yu && Ba); return { grup, yunus: Yu, balina: Ba }; })());
    },
    yer(o) { const a = MV.alan; if (o.sol !== undefined) yer.sol = o.sol; if (o.sag !== undefined) yer.sag = o.sag; if (o.bos !== undefined) api.bos = o.bos; if (o.su !== undefined) yer.suD = o.su; yer.olcek = o.olcek || kis(a.w / 15, .68, 1.05); const cz = a.h / 2 / Math.tan(PI / 12); U.uDz.value.set(cz, Z0, (cz - Z0) / cz, EGIM); suKoy(); },
    guncelle(dt) {
      if (!hazir) return; const mod = modu(); modT += dt; if (mod !== sonMod) { sonMod = mod; modT = 0; hizli = 1; if (mod === 'yumurta') hizli = 1.8; if (sakinMi()) toparla(); else if (mod === 'kutlama') kutlat(); else if (mod === 'dev') api.sonra = 'sasir'; } kesT += dt; U.uZt.value += dt; const S = U.uS.value; let ak = false; for (let i = 0; i < NS; i++) { S[i].z += dt; if (S[i].z < 1.6) ak = true; }
      const g0 = isler[0], uz = g0 && g0.adim === bakAdim && sakinMi() ? basUzak(g0.x) : 99, yak = g0 && g0.uz && dt > 0 ? kis((g0.uz - uz) / dt, 0, 2.5) : 0; if (g0) g0.uz = uz; if (uz < 90 && g0.t < g0.sure && uz - yak * .4 < .98) g0.sure = Math.min(g0.sure, Math.max(g0.t + .1, .9)); // baş yaklaştı: dal
      for (let i = isler.length - 1; i >= 0; i--) if (isler[i].adim(isler[i], dt * hizli)) { isler.splice(i, 1); bekle = say(3.5, 6.5); if (!isler.length) hizli = 1; }
      if (!isler.length) { if (api.sonra) { const s = api.sonra; api.sonra = null; oynat(s); } else if (!api.elle && (bekle -= dt) < 0) { bekle = 5; oynat(mod === 'yumurta' ? 'bak' : KUR[sira++ % KUR.length]); } }
      [Yu, Ba].forEach(D => { if (D.g.visible) pozla(D, dt); }); api.su.visible = ak || isler.length > 0;
    }
  };
})();
