/* Dinozorun canı meyve çeker: başının yanında çizgi roman baloncuğu açılır, içinde meyvenin kendisi (3B, küçük). Sahibi: istek ajanı.
   Havadaki istenen meyve altın çizgiyle seçilir; baloncuğun iç çerçevesi de aynı altın renktedir ki çocuk ikisini eşleştirsin. Dilim o yavrunun ağzına girince
   baloncuktaki meyve kalbe dönüşür, kalpler ve altın yıldızlar çıkar. Ceza yok: ~25 sn olmazsa baloncuk sessizce kapanır.
   Dışarıya: MV.istek.simdi {dino, tur, yolda} | null · MV.istek.hedef(tur) → D (MV.dino.liste'den) | null · MV.istek.engel {x, y, r, dino, yan} baloncuğun yeri (z=0) | null · MV.istek.iste(ad, tur) · MV.istek.birak()
   Olaylar: istek, istekHavada {dino,tur,meyve}, istekOldu {dino,tur,x,y}, istekBitti {dino,tur}. Bayrak: &istek=cilek (hemen) · &istekdino=uc (deneme) */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, kis = MV.kis, yum = MV.yum, SURE = 25, ILK = 12, ARA = [8, 14];
  const Z_BAL = -11.2, Z_MEY = -10, ALTIN = '#ffc21f';                  // baloncuk yavruların ve bütün meyvelerin arkasında: hiçbir yüzü, hiçbir meyveyi örtmez
  const I = MV.istek = { simdi: null, engel: null }, ENG = { x: 0, y: 0, r: 0, dino: '', yan: 1 };
  const B = { hal: 'yok', t: 0, yas: 0, D: null, tur: '', s: { x: 0, v: 0 }, ic: { x: 0, v: 0 }, vur: { x: 0, v: 0 }, kalp: { x: 0, v: 0 }, cx: 0, cy: 0, ux: 0, uy: 0, S: .8, yan: 1, bekle: ILK, sira: -1, sonTur: '', havada: false, durt: 0, sayi: 0, yolT: 0 };
  let ag, malz, isikM, dilimI, tutucu, grup = {}, simdiki = null; const YUVA = [];
  /* tam çözümlü yay (dino.js ile aynı): her dt'de kararlı */
  function yay(s, h, f, z, dt) { if (dt <= 0) return s.x; const w = 2 * PI * f, k = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(k * dt), q = sin(k * dt) / k, x = s.x - h, v = s.v; s.x = h + e * (x * c + (v + z * w * x) * q); s.v = e * (v * c - (z * w * v + w * w * x) * q); return s.x; }

  /* ---------- çizim: baloncuk tek dörtgen, biçimi gölgelendiricide (her ekranda keskin) ---------- */
  const TEPE = `uniform vec4 uYer; uniform float uZ; varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(uYer.xy+vQ*uYer.z,0.,1.); vec4 k=projectionMatrix*viewMatrix*vec4(0.,0.,uZ,1.); gl_Position.z=k.z/k.w*gl_Position.w; }`;
  const BOYA = `uniform vec4 uYer; uniform vec2 uUc; uniform float uPx,uKalp,uYan,uHav; varying vec2 vQ;
  const vec3 MU=vec3(43.,21.,64.)/255., AL=vec3(255.,194.,31.)/255.;
  float k(float d){ return clamp(.5-d/uPx,0.,1.); }
  float el(vec2 p,vec2 r){ float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
  float kalp(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 e=p-vec2(0.,1.),f=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(e,e),dot(f,f)))*sign(p.x-p.y); }
  float gov(vec2 p){ vec2 r=vec2(1.,.90); return el(p,r); }
  void main(){
    float S=uYer.z, d0=gov(vQ);
    vec2 a=normalize(uUc)*.42, b=uUc-a; float t=clamp(dot(vQ-a,b)/dot(b,b),0.,1.); vec2 n=vec2(-b.y,b.x)/length(b), q=vQ-a-b*t-n*uYan*.20*sin(t*3.14159); // hafif kıvrık kuyruk
    float dk=(length(q)-mix(.40,.012,pow(t,.8)))*.92, h=max(.10-abs(d0-dk),0.)/.10, d=min(d0,dk)-h*h*.025;
    vec3 c=mix(vec3(1.),vec3(.865,.925,1.),k((.86-length((vQ-vec2(-.10,.12))/vec2(1.,.92)))*S));                      // sağ altta ince soğuk gölge hilali
    float cer=abs(d0+.085)-mix(.030,.050,uHav); c=mix(c,AL,k(cer*S)*k((d0+.02)*S));                       // altın iç çerçeve: havadaki meyvenin çizgisiyle aynı renk
    c=mix(c,vec3(1.),k(el((vQ-vec2(-.50,.47))*mat2(.76,-.65,.65,.76),vec2(.13,.05))*S));
    if(uKalp>.01){ float s=uKalp*1.12; vec2 p=vQ/s+vec2(0.,.53); float e=kalp(p)*s, g=kalp((vQ+vec2(-.05,.07))/s+vec2(0.,.53))*s;
      c=mix(c,MU,k((e-.075)*S)); c=mix(c,mix(vec3(.93,.25,.45),vec3(1.,.45,.62),k(g*S)),k(e*S)); c=mix(c,vec3(1.),k(el((vQ-vec2(-.24,.22)*uKalp)*mat2(.8,-.6,.6,.8),vec2(.13,.075)*uKalp)*S)*step(.3,uKalp)); }
    float w=.062, D=d*S, A=k(D-w); if(A<.004) discard; gl_FragColor=vec4(mix(MU,c,k(D)),A);
  }`;
  function kur(ctx) {
    malz = new THREE.ShaderMaterial({ vertexShader: TEPE, fragmentShader: BOYA, transparent: true, depthWrite: false, uniforms: { uYer: { value: new THREE.Vector4(0, 0, 1, 0) }, uUc: { value: new THREE.Vector2(-1, -1) }, uPx: { value: .01 }, uKalp: { value: 0 }, uYan: { value: 1 }, uHav: { value: 0 }, uZ: { value: Z_BAL } } });
    ag = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), malz); ag.frustumCulled = false; ag.renderOrder = -15; ag.visible = false; ag.name = 'istek'; ctx.sahne.add(ag);
    tutucu = new THREE.Group(); tutucu.visible = false; ctx.sahne.add(tutucu);
    /* havadaki istenen meyve: arkasında yumuşak altın ışık + meyvenin biçimini izleyen altın çizgi */
    isikM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uA; varying vec2 vU; void main(){ float d=length(vU), a=max(0.,1.-d); gl_FragColor=vec4(1.,.80,.24,a*a*(3.-2.*a)*uA);
        #include <colorspace_fragment>
        }` });
    const pg = new THREE.PlaneGeometry(2, 2), bosGeo = new THREE.SphereGeometry(.2, 6, 4); MV.yumusakN(bosGeo);
    for (let i = 0; i < 2; i++) { const im = isikM.clone(), y = { m: null, g: 0, h: new THREE.Mesh(bosGeo, cizgi()), i: new THREE.Mesh(pg, im), im }; y.h.matrixAutoUpdate = false; y.h.frustumCulled = y.i.frustumCulled = false; y.i.renderOrder = -12; y.h.visible = y.i.visible = false; ctx.sahne.add(y.h, y.i); YUVA.push(y); }
    dilimI = new THREE.Mesh(pg, isikM); dilimI.frustumCulled = dilimI.visible = false; dilimI.renderOrder = -12; ctx.sahne.add(dilimI);
  }
  function cizgi() { const m = MV.kontur(17, { renk: new THREE.Color(ALTIN), geri: 1.15 }), f = m.onBeforeCompile; m.userData.k = { value: .17 }; m.onBeforeCompile = s => { f(s); s.uniforms.uK = m.userData.k; }; return m; }

  /* baloncuktaki küçük meyve: gerçek meyvenin aynısı, kutuya sığacak boyda (tür başına bir kez kurulur) */
  function kucuk(tur) {
    if (grup[tur]) return grup[tur]; const m = MV.meyve.uret(tur, 1); if (!m) return null; const dis = new THREE.Group(), duz = new THREE.Group(), t = m.tanim;
    if (t.durus) m.grup.rotation.copy(t.durus); else m.grup.rotation.set(.18, -.25, tur === 'muz' ? .35 : .08);
    m.grup.updateMatrixWorld(true); const k = new THREE.Box3().setFromObject(m.grup, true), b = k.getSize(new THREE.Vector3()), o = k.getCenter(new THREE.Vector3()); m.grup.position.sub(o);
    duz.add(m.grup); dis.add(duz); dis.visible = false; dis.userData = { olc: Math.min(1.36 / b.x, 1.26 / b.y), duz }; tutucu.add(dis); return grup[tur] = dis;
  }

  /* ---------- kim, ne ister ---------- */
  function turler() {
    const T = MV.meyve.tanim, O = MV.oyun; let L = O && O.turler ? O.turler() : null;
    if (!L || !L.length) { const s = O && O.S; L = s && s.sira ? s.sira.slice(0, s.acik) : Object.keys(T); const y = MV.kayit && MV.YERLER[MV.kayit.v.yer]; if (y) L = L.concat(y.ozel); }
    return L.filter((t, i) => T[t] && t !== 'yildiz' && L.indexOf(t) === i);
  }
  I.iste = function (ad, tur) {
    const L = MV.dino && MV.dino.liste; if (!L || !L.length || !MV.meyve) return false; if (I.simdi) I.birak();
    let i = L.findIndex(D => D.ad === ad); if (i < 0) i = B.sira = (B.sira < 0 ? MV.rnd() * L.length | 0 : B.sira + 1) % L.length; const D = L[i];
    if (!tur || !MV.meyve.tanim[tur]) { const T = turler(), U = T.filter(t => t !== B.sonTur && t !== D.sonIstek); const S = U.length ? U : T; if (!S.length) return false; tur = S[MV.rnd() * S.length | 0]; }
    if (simdiki) simdiki.visible = false; simdiki = kucuk(tur); if (!simdiki) return false;
    B.D = D; B.tur = B.sonTur = D.sonIstek = tur; B.hal = 'bekle'; B.oldu = false; B.t = 0; B.yas = 0; B.durt = 5; B.havada = false; B.sayi++; B.s.x = 0; B.s.v = 0; B.ic.x = 0; B.ic.v = 0; B.kalp.x = B.kalp.v = 0; B.vur.x = B.vur.v = 0; B.yan = D.x0 > 1 ? -1 : 1; yerBul(1);
    I.simdi = { dino: D.ad, tur, yolda: false }; MV.olay('istek', { dino: D.ad, tur }); return true;
  };
  function kapat(sn) { I.simdi = null; B.hal = 'kapan'; B.t = 0; B.bekle = sn === undefined ? MV.oyun.sakin ? ARA[0] : ARA[0] + (ARA[1] - ARA[0]) * MV.rnd() : sn; // sakin(): sırayı oyun belirler, güçlü meyveyle çakışmaz
  }
  I.birak = function () { if (!I.simdi) return; const v = { dino: I.simdi.dino, tur: I.simdi.tur }; kapat(); MV.olay('istekBitti', v); };
  I.hedef = function (tur) { return I.simdi && I.simdi.yolda && !I.simdi.verildi && tur === I.simdi.tur ? B.D : null; }; // yalnız istekten SONRA kesilen sayılır

  /* ---------- baloncuğun yeri: başın yan üstünde, ekranın ortasına doğru; kuyruk başa ---------- */
  function yerBul(hiz) {
    const D = B.D, a = MV.alan, p = Math.min(1, a.w / 13.2) * MV.BOY.dino / .7; let bx, by, br;
    if (MV.dino.bas) { const b = MV.dino.bas(D); bx = b.x; by = b.y; br = b.r; } else if (D.yr !== undefined) { bx = D.yx; by = D.yy; br = D.yr; } else { bx = D.x0 / D.d; by = a.y0 + 2.6 * p; br = .7 * p; }
    B.S = .88 * Math.max(p, .72) * (a.w > 20 ? 1.08 : 1); B.S = Math.max(B.S, Math.min(B.S * 1.22, 42 * a.h / MV.boy)); const S = B.S, y = B.yan;  // telefonda biraz iri: resim seçilsin
   
    let cx = bx + y * (br * .95 + S * .92), cy = by + br * .55 + S * .72; cx = kis(cx, a.x0 + S + .15, a.x1 - S - .15);
    B.ux = MV.kar(B.ux, bx + y * br * .62, hiz >= 1 ? 1 : 1 - Math.exp(-14 * hiz)); B.uy = MV.kar(B.uy, by + br * .42, hiz >= 1 ? 1 : 1 - Math.exp(-14 * hiz));
    const k = hiz >= 1 ? 1 : 1 - Math.exp(-3.2 * hiz); B.cx = MV.kar(B.cx, cx, k); B.cy = MV.kar(B.cy, cy, k);                   // baloncuk başın her kıpırtısıyla titremez, ağır ağır izler
  }

  /* ---------- her kare ---------- */
  function akis(dt) {
    const mod = MV.durum.mod; B.t += dt; B.yas += dt;
    if (mod !== 'oyun') { if (mod !== 'durdu') { if (I.simdi && !I.simdi.verildi) I.birak(); } }
    else if (!I.simdi && B.hal === 'yok') { if ((B.bekle -= dt) <= 0 && MV.durum.gokkusagi < .93 && (Q || !MV.oyun.sakin || MV.oyun.sakin())) { if (!I.iste(ilkDino, ilkTur)) B.bekle = 2; ilkDino = null; } }
    if (I.simdi && B.hal === 'bekle') {
      let h = false; const K = MV.kesme.canli; for (let i = 0; i < K.length; i++) if (K[i].tur === B.tur && !K[i].dev && K[i].y > MV.alan.y0 + 1.6) { h = true; if (!B.havada) { B.vur.v += 5; MV.olay('istekHavada', { dino: B.D.ad, tur: B.tur, meyve: K[i] }); } break; }
      B.havada = h; if (!h && (B.durt -= dt) < 0) { B.durt = 6; B.vur.v += 3.2; if (MV.dino.tepki && B.D.hal === 'bos') MV.dino.tepki(B.D.ad, 'yalan'); }   // arada kendini hatırlatır
      if (I.simdi.yolda) { if (B.yolT > 0 && (B.yolT -= dt) <= 0) { I.simdi.yolda = I.simdi.verildi = false; } }                                       // dilim yolda kaybolduysa istek sürer
      else if (B.yas > SURE && !h) I.birak();
    }
    if (B.hal === 'oldu' && B.t > 1.15) { B.hal = 'kapan'; B.t = 0; }
    if (B.hal === 'kapan' && B.t > .34) { B.hal = 'yok'; B.t = 0; B.D = null; if (simdiki) { simdiki.visible = false; simdiki = null; } }
  }
  function ciz(dt) {
    const acik = B.hal !== 'yok'; I.engel = null; ag.visible = acik; tutucu.visible = acik; if (!acik) return;
    if (dt > 0) yerBul(dt);
    if (B.hal === 'kapan') { const u = kis(B.t / .32, 0, 1); B.s.x = Math.max(0, 1 + .10 * sin(Math.min(1, u * 2.2) * PI) - yum(.28, 1, u) * 1.02); } else yay(B.s, 1, 2.5, .48, dt);   // kapanırken önce azıcık şişer
    yay(B.vur, 0, 2.1, .28, dt); yay(B.ic, B.oldu ? 0 : B.t > .16 || B.hal === 'kapan' ? 1 : 0, 2.6, B.oldu ? .9 : .60, dt); yay(B.kalp, B.oldu && (B.t > .08 || B.hal === 'kapan') ? 1 : 0, 2.9, .4, dt);
    if (B.D && B.hal !== 'kapan') { ENG.x = B.cx; ENG.y = B.cy; ENG.r = B.S * 1.05; ENG.dino = B.D.ad; ENG.yan = B.yan; I.engel = ENG; }       // dino.js: uçan dilimler baloncuğun önünden geçmesin
    const u = malz.uniforms, s = Math.max(0, B.s.x) * (1 + .10 * kis(B.vur.x, -.5, .8)), S = B.S * s, x = B.ux + (B.cx - B.ux) * s, y = B.uy + (B.cy - B.uy) * s + .025 * sin(B.yas * 2.2); // kuyruğun ucundan büyür
    if (S < .02) { ag.visible = tutucu.visible = false; return; }
    u.uYer.value.set(x, y, S, 0); u.uUc.value.set((B.ux - x) / S, (B.uy - y) / S); u.uYan.value = B.yan; u.uKalp.value = Math.max(0, B.kalp.x) * .78; u.uHav.value = MV.yak(u.uHav.value, B.havada || B.hal === 'oldu' ? 1 : 0, 8, dt);
    u.uPx.value = MV.alan.h / (MV.boy * MV.ctx.cizici.getPixelRatio());
    if (simdiki) { const cz = MV.ctx.kamera.position.z, f = (cz - Z_MEY) / cz, k = Math.max(.001, B.ic.x) * S * simdiki.userData.olc * f, d = simdiki.userData.duz; simdiki.visible = B.ic.x > .03; simdiki.position.set(x * f, y * f, Z_MEY); simdiki.scale.set(k, k, k * .5); d.rotation.set(0, .30 * sin(B.yas * 1.3), .07 * sin(B.yas * 1.9) + .30 * kis(B.vur.x, -1, 1)); }
  }
  function sec(dt) { // havadaki istenen meyve(ler)
    const K = MV.kesme && MV.kesme.canli, cz = MV.ctx.kamera.position.z, ac = I.simdi && !I.simdi.yolda;
    for (const y of YUVA) if (y.m && (!ac || y.m.tur !== I.simdi.tur || K.indexOf(y.m) < 0)) { if (K.indexOf(y.m) < 0) { y.m = null; y.g = 0; } else y.sol = true; }
    if (ac) for (let i = 0; i < K.length; i++) { const m = K[i]; if (m.tur !== I.simdi.tur || m.dev || YUVA[0].m === m || YUVA[1].m === m) continue; const y = !YUVA[0].m ? YUVA[0] : !YUVA[1].m ? YUVA[1] : null; if (y) { y.m = m; y.g = 0; y.sol = false; const c = (m.tanim || MV.meyve.tanim[m.tur]).cizgi; if (c && c.geo) y.h.geometry = c.geo; } }
    for (const y of YUVA) {
      const m = y.m; if (!m || !m.grup) { y.h.visible = y.i.visible = false; y.m = null; continue; } if (y.sol && ac && m.tur === I.simdi.tur) y.sol = false;
      y.g = kis(y.g + (y.sol ? -3 : 3.5) * dt, 0, 1); if (y.sol && y.g <= 0) { y.m = null; y.h.visible = y.i.visible = false; continue; }
      const n = .5 + .5 * sin(MV.zaman.t * 3.4), g = yum(0, 1, y.g); m.grup.updateMatrixWorld(true); y.h.matrix.copy(m.grup.matrixWorld); y.h.matrixWorldNeedsUpdate = true; y.h.visible = y.i.visible = m.grup.visible !== false;
      y.h.material.userData.k.value = .08 + (.085 + .025 * n) * g; const z = m.grup.position.z - 3, f = (cz - z) / cz; y.i.position.set(m.x * f, m.y * f, z); y.i.scale.setScalar(m.r * (1.95 + .08 * n) * f); y.im.uniforms.uA.value = (.62 + .10 * n) * g;
    }
  }

  function iz(dt) { // istenen dilim yavruya giderken arkasında altın ışık ve minik pırıltılar: göz onu izlesin
    let d = null; const G = I.simdi && I.simdi.verildi && B.D && B.D.gelen; if (G) for (let i = 0; i < G.length; i++) if (G[i].tur === I.simdi.tur) { d = G[i]; break; }
    dilimI.visible = !!d; if (!d) { B.izT = 0; return; } const cz = MV.ctx.kamera.position.z, w = cz / (cz - d.k.z), x = d.k.x * w, y = d.k.y * w, z = -5.4, f = (cz - z) / cz;
    dilimI.position.set(x * f, y * f, z); dilimI.scale.setScalar(1.05 * f); dilimI.material.uniforms.uA.value = .85;
    if ((B.izT -= dt) <= 0 && MV.efekt) { B.izT = .07; MV.efekt.yildiz(x, y, 1, IZ); }
  }
  const IZ = { hiz: .5, boy: .10, omur: .55, g: .8, piril: .55, yayil: 0 };

  /* ---------- olaylar ---------- */
  MV.on('kes', v => { if (I.simdi && !I.simdi.yolda && v.tur === I.simdi.tur && !v.dev) { I.simdi.yolda = true; B.yolT = 3.2; B.vur.v += 6; } });
  MV.on('dilim', v => { if (I.simdi && I.simdi.yolda && v.dino === I.simdi.dino && v.tur === I.simdi.tur) { I.simdi.verildi = true; I.simdi.yolda = true; B.yolT = 3; } });
  MV.on('kap', v => {
    if (!I.simdi || !I.simdi.verildi || v.dino !== I.simdi.dino || v.tur !== I.simdi.tur) return; const D = B.D, o = { dino: v.dino, tur: v.tur, x: v.x, y: v.y };
    kapat(); B.oldu = true; B.hal = 'oldu'; B.t = 0; B.vur.v += 7; kutla(v, D); MV.olay('istekOldu', o);
  });
  function kutla(v, D) { // küçük ama özel: minik yıldızlar, art arda üç kalp
    const E = MV.efekt; if (!E) return; const y = v.y + .5; E.yildiz(v.x, y, 7, { r0: 1, aci: PI / 2 + B.yan * .95, yay: 2.5, hiz: 5.4, boy: .17, omur: .85, g: 1.5, piril: .35 });
    for (let i = 0; i < 3; i++) { const k = E.kalp(v.x - B.yan * (i % 2 ? .95 : .4), v.y + .7, null, 1.05); if (k) k.gec = .12 + i * .27; }
  }
  let ilkTur = null, ilkDino = null; const Q = MV.q.get('istek');
  function sifirla() { I.simdi = null; B.hal = 'yok'; B.D = null; if (simdiki) { simdiki.visible = false; simdiki = null; } ilkTur = Q; ilkDino = MV.q.get('istekdino'); B.bekle = Q ? .6 : ILK; }
  MV.on('basla', sifirla); MV.on('tekrar', sifirla); MV.on('menu', sifirla); MV.on('sofra', sifirla);
  MV.on('mod', v => { if (v.mod === 'oyun' && v.once !== 'durdu') sifirla(); });
  MV.on('istek', () => { if (!Q) ilkTur = null; });

  MV.ekle({ ad: 'istek', sira: 88, kur, guncelle(dt) { akis(dt); ciz(dt); sec(dt); iz(dt); }, boyut() { if (B.D && B.hal !== 'yok') yerBul(1); } }); // dino'dan (60) sonra: baş yeri bu karenin
  I._B = B;
})();
