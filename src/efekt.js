/* Efektler (su ve parmak izi hariç): ışık patlaması, yıldız, halka, konfeti, seri rakamı, gökkuşağı dalgası, dev meyve ve kutlama şöleni. Sahibi: efekt ajanı.
   Bütün parçacıklar tek ağda (örneklenmiş dörtgen) çizilir; biçimler gölgelendiricide mürekkep konturuyla hesaplanır, her çözünürlükte keskindir.
   Arayüz MV.efekt: patla(x,y,r,secenek) yildiz(x,y,n,secenek) halka(x,y,r,renk) dalga(x,y,r) kalp(x,y) konfeti(x,y,n,guc) konfetiYagmur(sn)
   havai(x,y,renk) rakam(n,x,y) sayaca(x,y,n) senlik(sn) temizle() · hedef: sayacın yeri {x,y} (arayüz isterse yazar) */
(function () {
  'use strict';
  const PI = Math.PI, IKI = PI * 2, EN_COK = 460, ALAN = 16;
  const hex = h => { const n = parseInt(String(h || '#ffffff').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const RENK = ['#ff5468', '#ff9a3c', '#ffd83a', '#6fdc58', '#45c4ff', '#6a82ff', '#c070ff'].map(hex);   // gökkuşağı, dıştan içe
  const BEYAZ = hex('#ffffff'), KREM = hex('#fff6c2'), SARI = hex('#ffdf4a'), PEMBE = hex('#ff7fa8');
  // biçimler
  const YILDIZ = 0, PIRIL = 1, KALP = 2, KAGIT = 3, HALKA = 4, PATLAMA = 5, DALGA = 6, ISIN = 7, KELEBEK = 8, CIZGI = 9, NOKTA = 10;
  // derinlik: ARKA bütün meyvelerin ve yavruların arkasıdır; önde yalnız seri rakamı durur
  const ARKA = -6;
  // davranışlar
  const SERBEST = 0, BUYUR = 1, UCUS = 2, SUZUL = 3, KANAT = 4, YUKSEL = 5, ROKET = 6, SABIT = 7;

  /* ---------- çizim ---------- */
  const TEPE = `
  attribute vec2 kose; attribute vec4 iA,iB,iC,iD;
  uniform float uPx; varying vec2 vQ; flat varying vec4 fB,fC,fD; flat varying vec2 fI;
  void main(){
    float w=iD.w, pay=iB.z<.5?w*1.6:iB.z<1.5?w*4.2:w*1.5; vec2 y=iB.xy+pay+uPx*2.;
    vQ=kose*y; float s=sin(iA.z), c=cos(iA.z); vec2 d=vec2(c*vQ.x-s*vQ.y, s*vQ.x+c*vQ.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(iA.xy+d,0.,1.);
    vec4 k=projectionMatrix*viewMatrix*vec4(0.,0.,iA.w,1.); gl_Position.z=k.z/k.w*gl_Position.w;   // yeri z=0'da, derinliği katmanda
    fB=iB; fC=iC; fD=iD; fI=vec2(c*-.55+s*.83, -s*-.55+c*.83);                                     // ışık yönü (yerel)
  }`;
  const BOYA = `
  precision highp float; uniform float uPx; varying vec2 vQ; flat varying vec4 fB,fC,fD; flat varying vec2 fI;
  const vec3 MU=vec3(43.,21.,64.)/255.;
  float k(float d){ return clamp(.5-d/uPx,0.,1.); }
  float yildiz(vec2 p,float r,float rf){ const vec2 a=vec2(.809017,-.587785),b=vec2(-.809017,-.587785); p.x=abs(p.x); p-=2.*max(dot(a,p),0.)*a; p-=2.*max(dot(b,p),0.)*b; p.x=abs(p.x); p.y-=r;
    vec2 ba=rf*vec2(-a.y,a.x)-vec2(0.,1.); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }
  float kalp(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 e=p-vec2(0.,1.),f=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(e,e),dot(f,f)))*sign(p.x-p.y); }
  float elips(vec2 p,vec2 r){ float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
  float hs(float n){ return fract(sin(n*91.7)*437.58); }
  vec3 gok(float i){ return i<.5?vec3(1.,.33,.41):i<1.5?vec3(1.,.60,.24):i<2.5?vec3(1.,.85,.23):i<3.5?vec3(.44,.86,.35):i<4.5?vec3(.27,.77,1.):i<5.5?vec3(.42,.51,1.):vec3(.75,.44,1.); }
  void main(){
    vec2 q=vQ, h=fB.xy; float tip=fB.z, prm=fB.w, w=fD.w, d=1., al=fC.a, del=1.; vec3 c=fC.rgb;
    if(tip<.5){ // tombul yıldız
      float r=h.x*.86,t=h.x*.14; d=yildiz(q,r,.56)-t; float g=yildiz(q+fI*h.x*.17,r,.56)-t; c=mix(fD.rgb,c,k(g));
      c=mix(c,vec3(1.),k(elips(q-fI*h.x*.36,vec2(h.x*.13)))*.95);
    } else if(tip<1.5){ // dört uçlu pırıltı, sivri kontur
      vec2 p=abs(q); if(p.x>p.y) p=p.yx; float r=h.x; vec2 a=vec2(0.,r), b=vec2(.235*r), e=normalize(b-a); d=dot(p-a,vec2(-e.y,e.x));
      c=mix(fD.rgb,c,step(0.,dot(q,vec2(fI.x,fI.y))));
    } else if(tip<2.5){ // kalp
      float s=h.x*1.62; d=kalp(q/s+vec2(0.,.56))*s; float g=kalp((q+fI*h.x*.2)/s+vec2(0.,.56))*s; c=mix(fD.rgb,c,k(g)); c=mix(c,vec3(1.),k(elips(q-vec2(-.42,.36)*h.x,vec2(.17,.13)*h.x)));
    } else if(tip<3.5){ // konfeti: dikdörtgen, oran 1 ise pul, 2'den uzunsa kıvrık şerit
      if(prm>2.) { float y=clamp(q.y/h.y,-1.,1.), e=q.x-sin(y*4.2+prm)*h.x*.62; d=max(abs(e)*.62-h.x*.26,abs(q.y)-h.y); c=mix(fD.rgb,c,step(0.,cos(y*4.2+prm))); }
      else if(prm>1.5) d=elips(q,h); else { vec2 e=abs(q)-h; d=length(max(e,0.))+min(max(e.x,e.y),0.); }
    } else if(tip<4.5){ // halka: prm kalınlık
      float l=length(q),R=h.x-prm; d=abs(l-R)-prm; c=mix(c,fD.rgb,k(R+prm*.25-l));
    } else if(tip<5.5){ // çizgi roman patlaması: prm ortadan açılan delik (0..1)
      float N=11., a=atan(q.y/h.y,q.x/h.x)/6.28318*N, i=floor(a), f=abs(fract(a)-.5)*2.; i=mod(i+N,N); float boy=.82+.18*hs(i+3.); 
      float R=mix(boy,.64,smoothstep(.02,.98,f)); float l=length(q/h), o=min(h.x,h.y); d=(l-R)*o*.9; del=k((prm*1.04-l*mix(1.,1.14,f))*o);
      float s=l-R*.74; c=mix(c,fD.rgb,k(s*o)); c=mix(c,vec3(1.),k((l-R*.50)*o));
    } else if(tip<6.5){ // gökkuşağı dalgası: prm bant genişliği
      float l=length(q), b=(h.x-l)/max(prm,1e-4); d=max(l-h.x,h.x-prm*7.-l); float i=clamp(floor(b),0.,6.); c=mix(gok(i),gok(min(i+1.,6.)),clamp((fract(b)-1.)*prm/uPx+.5,0.,1.)); c=mix(c,vec3(1.),.12);
    } else if(tip<7.5){ // arkadaki yumuşak güneş ışınları
      float l=length(q)/h.x, a=fract(atan(q.y,q.x)/6.28318*14.); float e=abs(a-.5)-.25; float A=clamp(.5-e*6.28318*l*h.x/14./uPx,0.,1.); A*=smoothstep(1.,.25,l)*al; gl_FragColor=vec4(c*A,A); return;
    } else if(tip<8.5){ // kelebek yıldız: prm kanat açıklığı
      vec2 p=vec2(abs(q.x)/max(prm,.12),q.y); float s=h.x; vec2 u=p-vec2(.50,.26)*s, v=p-vec2(.40,-.36)*s; u=vec2(u.x*.82+u.y*.57,-u.x*.57+u.y*.82);
      float ka=min(elips(u,vec2(.46,.33)*s),elips(v,vec2(.30,.26)*s)); float kb=min(elips(u-vec2(.04,0.)*s,vec2(.24,.15)*s),elips(v,vec2(.14,.12)*s)); ka*=mix(prm,1.,.35);
      float yd=yildiz(q,s*.36,.56)-s*.07; d=min(ka,yd); c=mix(c,mix(c,vec3(1.),.62),k(kb)); vec3 y=mix(vec3(1.,.72,.20),vec3(1.,.90,.36),k(yildiz(q+fI*s*.07,s*.36,.56)-s*.07)); c=mix(c,MU,k(yd-w*.8)); c=mix(c,y,k(yd));
    } else if(tip<9.5){ // vurgu çizgisi: iki ucu sivri
      float u=clamp(q.y/h.y*.5+.5,0.,1.); float R=h.x*sqrt(max(4.*u*(1.-u),0.))*mix(.55,1.,u); d=max(abs(q.x)-R,abs(q.y)-h.y); d*=.9;
    } else d=length(q)-h.x;
    float ic=k(d), dis=w>0.?k(d-w):ic; float A=dis*al*del; if(A<.004) discard; gl_FragColor=vec4(mix(MU,c,ic)*A,A);
  }`;
  let ag, tampon, veri, malz; const araligi = { start: 0, count: 0 };
  function agKur() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('kose', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    veri = new Float32Array(EN_COK * ALAN); tampon = new THREE.InstancedInterleavedBuffer(veri, ALAN, 1); tampon.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(tampon, 4, i * 4))); g.instanceCount = 0;
    malz = new THREE.ShaderMaterial({ vertexShader: TEPE.replace(/flat varying/g, 'flat out').replace(/varying/g, 'out').replace(/attribute/g, 'in'), fragmentShader: BOYA.replace(/flat varying/g, 'flat in').replace(/varying/g, 'in').replace(/gl_FragColor/g, 'renkCikis').replace('precision highp float;', 'precision highp float; out vec4 renkCikis;'),
      glslVersion: THREE.GLSL3, uniforms: { uPx: { value: .01 } }, transparent: true, premultipliedAlpha: true, depthWrite: false });
    ag = new THREE.Mesh(g, malz); ag.frustumCulled = false; ag.renderOrder = -10; // arka plandan sonra, (yarı saydam yükselenler dahil) bütün meyvelerden önce
    ag.name = 'efekt'; return ag;
  }

  /* ---------- parçacık havuzu (sabit nesneler, çöp yok; çizim sırası değişmez) ---------- */
  const bos = [], canli = [];
  function Zerre() { this.sifirla(); }
  Zerre.prototype.sifirla = function () {
    this.tip = 0; this.kip = 0; this.t = 0; this.gec = 0; this.omur = 1; this.x = this.y = this.vx = this.vy = 0; this.g = 0; this.surt = 0; this.don = 0; this.vdon = 0; this.boy = .2; this.oran = 1;
    this.z = ARKA; this.kon = .04; this.p = 0; this.a = 1; this.faz = 0; this.x0 = this.y0 = this.x1 = this.y1 = this.x2 = this.y2 = 0; this.r0 = 0; this.gir = .12; this.cik = .3; this.hizli = 0; this.olay = 0; this.izT = 0; this.c = BEYAZ; this.d = KREM; return this;
  };
  for (let i = 0; i < EN_COK; i++) bos.push(new Zerre());
  const yedek = new Zerre();
  function zerre(tip, kip, x, y, omur) { const z = bos.length ? bos.pop().sifirla() : yedek.sifirla(); if (z !== yedek) canli.push(z); z.tip = tip; z.kip = kip; z.x = z.x0 = x; z.y = z.y0 = y; z.omur = omur; return z; }
  const R = () => MV.rnd(), ara = (a, b) => a + (b - a) * MV.rnd();
  const gerib = u => { const k = u - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; }, cik3 = u => 1 - (1 - u) * (1 - u) * (1 - u), cik5 = u => 1 - Math.pow(1 - u, 5);
  // koyu eş renkler: her ana renk dizisi için bir kez hesaplanır
  const koyuB = new Map(), koyu = c => { let k = koyuB.get(c); if (!k) { k = [c[0] * .93, c[1] * .72, c[2] * .74 + .06]; koyuB.set(c, k); } return k; };
  const hexB = new Map(), renk = h => { if (Array.isArray(h)) return h; let k = hexB.get(h); if (!k) { k = hex(h); hexB.set(h, k); } return k; };
  koyuB.set(BEYAZ, hex('#ffeaa0')); koyuB.set(KREM, hex('#ffd76a')); koyuB.set(SARI, hex('#ffb02e'));

  function guncelleZerre(dt) {
    let j = 0, o = 0; const v = veri, A = MV.alan;
    for (let i = 0; i < canli.length; i++) {
      const z = canli[i]; if (z.gec > 0) { z.gec -= dt; canli[j++] = z; continue; }
      z.t += dt; if (z.t >= z.omur) { if (z.olay) bitti(z); bos.push(z); continue; }
      const u = z.t / z.omur; let hx = z.boy, hy = z.boy, p = z.p, a = z.a, kon = z.kon, s = 1, ters = false;
      if (z.t < z.gir) s = Math.max(0, gerib(z.t / z.gir)); const kal = (1 - u) / z.cik; if (kal < 1) s *= kal * (2 - kal);
      switch (z.kip) {
        case SERBEST: { const e = Math.exp(-z.surt * dt), ex = z.vx, ey = z.vy; z.vx *= e; z.vy = z.vy * e - z.g * dt; z.x += (ex + z.vx) * .5 * dt; z.y += (ey + z.vy) * .5 * dt; z.don += z.vdon * dt; z.vdon *= Math.exp(-z.surt * .35 * dt); break; }
        case BUYUR: // halka, patlama, dalga: ortadan açılıp incelerek biter
          s = 1; if (z.tip === PATLAMA) { const b = cik5(Math.min(1, u * 1.5)); hx = z.boy * (.35 + .65 * b); hy = hx * z.oran; p = u < .22 ? -.1 : MV.yum(.10, 1, u) * 1.02; kon *= Math.min(1, (1 - u) * 1.8); a *= Math.min(1, (1 - u) * 4); }
          else { const b = cik3(u); hx = hy = MV.kar(z.r0, z.boy, b); p = z.p * (z.tip === DALGA ? (1 - u * u * u) * Math.min(1, u * 6) : (1 - u * u * .7)); if (z.tip === HALKA) a *= Math.min(1, (1 - u) * 6); kon *= Math.min(1, (1 - u) * 3.5); if (z.tip === DALGA) hx = hy = Math.max(hx, p * 7); }
          break;
        case UCUS: { const e = u * u * (3 - 2 * u) * .55 + u * u * u * .45, f = 1 - e; z.x = f * f * z.x0 + 2 * f * e * z.x1 + e * e * z.x2; z.y = f * f * z.y0 + 2 * f * e * z.y1 + e * e * z.y2; z.don += z.vdon * dt; break; }
        case SUZUL: { // kâğıt: önce fırlar, sonra salınarak iner
          const e = Math.exp(-z.surt * dt); z.vx *= e; z.vy = -z.g + (z.vy + z.g) * e; const sal = Math.sin(z.t * 2.6 + z.faz); z.x += (z.vx + sal * .9) * dt; z.y += z.vy * dt; z.don += z.vdon * (.6 + .4 * sal) * dt;
          const cv = z.hizli ? Math.cos(z.t * z.hizli + z.faz * 3) : 1; hx = z.boy * Math.max(.16, Math.abs(cv)); hy = z.boy * z.oran; ters = cv < 0; p = z.p === 2 ? 3 + z.t * 3 % IKI : z.p === 1 ? 1.8 : 0; if (z.y < A.y0 - .5) z.t = z.omur; break; }
        case KANAT: { const w = z.t * 1.5 + z.faz; z.x += (z.vx + Math.cos(w) * 1.1) * dt; z.y += (z.vy + Math.sin(w * 1.7) * .8) * dt; z.vx *= Math.exp(-1.1 * dt); z.vy = MV.yak(z.vy, .55, 1.3, dt); z.don = Math.sin(w * 1.3) * .32; p = .72 + .28 * Math.sin(z.t * 11 + z.faz * 5); break; }
        case YUKSEL: z.y += z.vy * dt; z.vy *= Math.exp(-1.6 * dt); z.x = z.x0 + Math.sin(z.t * 4.2 + z.faz) * .16 + z.vx * z.t; z.don = Math.sin(z.t * 4.2 + z.faz + .8) * .22; break;
        case ROKET: { const e = cik3(u); z.x = MV.kar(z.x0, z.x2, u); z.y = MV.kar(z.y0, z.y2, e); z.don += z.vdon * dt; z.izT -= dt; if (z.izT < 0) { z.izT = .05; const q = zerre(NOKTA, SERBEST, z.x + ara(-.05, .05), z.y - .2, .42); q.boy = .075; q.c = KREM; q.kon = .025; q.z = z.z - .1; q.g = 1; q.cik = .9; q.gir = .03; } s = Math.max(.55, 1 - u * .3) * Math.min(1, z.t / .1); break; }
        default: s = 1;
      }
      if (z.kip !== BUYUR) { hx *= s; hy *= s; kon *= Math.min(1, s * 1.4); }
      if (hx > .004 && z !== yedek) {
        const c = z.c, d = z.d; v[o] = z.x; v[o + 1] = z.y; v[o + 2] = z.don; v[o + 3] = z.z; v[o + 4] = hx; v[o + 5] = hy; v[o + 6] = z.tip; v[o + 7] = p;
        const f = ters ? d : c; v[o + 8] = f[0]; v[o + 9] = f[1]; v[o + 10] = f[2]; v[o + 11] = a; v[o + 12] = d[0]; v[o + 13] = d[1]; v[o + 14] = d[2]; v[o + 15] = kon; o += ALAN;
      }
      canli[j++] = z;
    }
    canli.length = j; ag.geometry.instanceCount = o / ALAN; if (o) { araligi.start = 0; araligi.count = o; tampon.updateRanges.length = 0; tampon.updateRanges.push(araligi); tampon.needsUpdate = true; }
    ag.visible = o > 0;
  }
  function bitti(z) { if (z.olay === 1) { MV.olay('puanVardi', null); const q = zerre(PIRIL, SERBEST, z.x2, z.y2, .32); q.boy = .34; q.c = BEYAZ; q.d = koyu(BEYAZ); q.vdon = 3; q.gir = .08; q.cik = .6; } else if (z.olay === 2) ac(z.x2, z.y2, z.c, z.boy > .2 ? 1 : .8); }

  /* ---------- yapı taşları ---------- */
  const E = MV.efekt = { hedef: null, RENK };
  E.patla = function (x, y, r, s) { // s: {aci, c, d, boy, omur, z}
    s = s || BOS; const z = zerre(PATLAMA, BUYUR, x, y, s.omur || .30); z.boy = r; z.oran = s.oran || .74; z.don = s.aci || 0; z.c = s.c || KREM; z.d = s.d || SARI; z.kon = Math.min(.075, r * .05); z.z = s.z === undefined ? -7 : s.z; return z;
  };
  E.halka = function (x, y, r, c, s) { s = s || BOS; const z = zerre(HALKA, BUYUR, x, y, s.omur || .45); z.boy = r; z.r0 = s.r0 === undefined ? r * .35 : s.r0; z.p = s.kalin || .13; z.c = c || BEYAZ; z.d = s.d || koyu(z.c); z.kon = .05; z.z = s.z === undefined ? -7.4 : s.z; z.gec = s.gec || 0; return z; };
  let dalgaT = -9, dalgaR = 0; // aynı anda tek gökkuşağı dalgası (ekran karışmasın)
  E.dalga = function (x, y, r, s) { s = s || BOS; const simdi = MV.zaman.gercek; if (simdi >= dalgaT && simdi - dalgaT < .9) { if (r <= dalgaR) return null; for (let i = 0; i < canli.length; i++) if (canli[i].tip === DALGA) canli[i].omur = Math.min(canli[i].omur, canli[i].t + .12); } dalgaT = simdi; dalgaR = r; const z = zerre(DALGA, BUYUR, x, y, s.omur || .95); z.boy = r; z.r0 = .3; z.p = s.bant || r * .027; z.kon = .065; z.z = s.z === undefined ? -7.8 : s.z; z.gec = s.gec || 0; return z; };
  E.yildiz = function (x, y, n, s) { // çevreye saçılan yıldızlar  s: {r0, hiz, boy, omur, renk:[..], piril:0..1, g, z, aci, yay}
    s = s || BOS; const A = s.aci === undefined ? R() * IKI : s.aci, yay = s.yay || IKI, P = s.renk || ALTIN;
    for (let i = 0; i < n; i++) {
      const a = A + (yay === IKI ? i / n * IKI : (n > 1 ? i / (n - 1) - .5 : 0) * yay) + ara(-.16, .16), h = (s.hiz || 6) * ara(.75, 1.15), pr = R() < (s.piril === undefined ? .4 : s.piril), z = zerre(pr ? PIRIL : YILDIZ, SERBEST, x + Math.cos(a) * (s.r0 || 0), y + Math.sin(a) * (s.r0 || 0), (s.omur || .7) * ara(.85, 1.15));
      z.vx = Math.cos(a) * h; z.vy = Math.sin(a) * h; z.surt = s.surt || 3.4; z.g = s.g === undefined ? 3 : s.g; z.boy = (s.boy || .2) * ara(.8, 1.2) * (pr ? 1.3 : 1); z.don = R() * IKI; z.vdon = ara(3, 7) * (R() < .5 ? -1 : 1); z.c = pr ? (R() < .6 ? BEYAZ : KREM) : P[i % P.length]; z.d = koyu(z.c);
      z.kon = Math.min(.05, z.boy * .19); z.z = s.z === undefined ? ARKA : s.z; z.gec = (s.gec || 0) + (s.yayil ? R() * s.yayil : 0); z.cik = s.cik || .5;
    }
  };
  E.kalp = function (x, y, c, s) { const z = zerre(KALP, YUKSEL, x, y, 1.15); z.boy = .25 * (s || 1); z.vy = 1.9; z.vx = ara(-.25, .25); z.faz = R() * IKI; z.c = c || PEMBE; z.d = koyu(z.c); z.kon = .048; z.gir = .18; z.cik = .28; return z; };
  const arkaB = new Map(), arka = c => { let k = arkaB.get(c); if (!k) { k = [c[0] * .55 + .45, c[1] * .55 + .45, c[2] * .55 + .45]; arkaB.set(c, k); } return k; };
  function kagit(x, y, vx, vy, i) { // k: 0 kâğıt, 1 pul, 2 kıvrık şerit, 3 yıldız
    const k = [0, 1, 0, 2, 0, 3, 0, 1][i & 7], z = zerre(k === 3 ? YILDIZ : KAGIT, SUZUL, x, y, ara(3.8, 5.4)); z.vx = vx; z.vy = vy; z.surt = 1.5; z.g = ara(1.6, 2.6); z.boy = k === 3 ? .18 : k === 2 ? .14 : k ? .115 : ara(.12, .15); z.oran = k === 2 ? 2.3 : k ? 1 : ara(1.25, 1.6); z.don = R() * IKI; z.vdon = ara(-2.4, 2.4);
    z.hizli = k > 1 ? 0 : ara(3.2, 5.6); z.p = k; z.faz = R() * IKI; z.c = RENK[i % 7]; z.d = k === 3 ? koyu(z.c) : arka(z.c); z.kon = .032; z.z = ARKA; z.cik = .1; return z;
  }
  E.konfeti = function (x, y, n, guc, aci, yay) { aci = aci === undefined ? PI / 2 : aci; yay = yay || .7; guc = guc || 14; for (let i = 0; i < n; i++) { const a = aci + ara(-yay, yay) * .5, h = guc * (.25 + .9 * Math.sqrt(R())); kagit(x + ara(-.1, .1), y, Math.cos(a) * h, Math.sin(a) * h, i); } };
  let yagSure = 0, yagT = 0, yagI = 0; E.konfetiYagmur = function (sn) { yagSure = Math.max(yagSure, sn); };
  function ac(x, y, c, b) { // havai fişeğin açılışı: iki halka yıldız, yavaşça söner
    const n = 12, A = R() * IKI, c2 = RENK[(RENK.indexOf(c) + 2 + 7) % 7]; E.patla(x, y, .85 * b, { c: KREM, d: c, z: -6, omur: .34, oran: 1 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < n - k * 5; i++) { const m = n - k * 5, a = A + (i + k * .5) / m * IKI, h = (k ? 4.2 : 8.2) * b, z = zerre(k ? PIRIL : YILDIZ, SERBEST, x, y, k ? 1.0 : 1.35); z.vx = Math.cos(a) * h; z.vy = Math.sin(a) * h; z.surt = 3.1; z.g = .9; z.boy = (k ? .26 : .235) * b; z.don = a - PI / 2; z.vdon = 1.1; z.c = k ? KREM : (i % 2 ? c2 : c); z.d = koyu(z.c); z.kon = .045; z.z = -6; z.gir = .16; z.cik = .5; }
  }
  E.havai = function (x, y, c) { const z = zerre(PIRIL, ROKET, x + ara(-1.6, 1.6), MV.alan.y0 + 2.2, .85); z.x2 = x; z.y2 = y; z.boy = .3; z.c = c || RENK[R() * 7 | 0]; z.d = koyu(z.c); z.vdon = 5; z.z = -6; z.kon = .045; z.olay = 2; z.cik = .01; };
  E.sayaca = function (x, y, n) { // puan pırıltısı: küçük yıldızlar sayaca uçar
    const h = sayacYeri(); n = Math.min(n, 4);
    for (let i = 0; i < n; i++) { const z = zerre(YILDIZ, UCUS, x, y, .62 + i * .07 + Math.hypot(h.x - x, h.y - y) * .012); z.x2 = h.x; z.y2 = h.y; const dx = h.x - x, dy = h.y - y; z.x1 = x + dx * .18 + ara(-1, 1) - dy * .16 * (i % 2 ? 1 : -1); z.y1 = y + dy * .18 + ara(.2, 1.4) + dx * .10 * (i % 2 ? 1 : -1); z.boy = .185; z.c = SARI; z.d = koyu(SARI); z.vdon = 7; z.kon = .038; z.gec = .10 + i * .06; z.gir = .14; z.cik = .16; z.olay = i === n - 1 ? 1 : 0; }
  };
  const BOS = {}, ALTIN = [SARI, KREM, SARI], hedefB = { x: 0, y: 0 };
  function sayacYeri() { if (E.hedef) return E.hedef; const a = MV.alan; hedefB.x = a.x0 + 1.0; hedefB.y = MV.guvenli.ust - .55; return hedefB; }

  /* ---------- 3B şişirilmiş rakam ("3!") ---------- */
  const YOL = { // birim kutu: en ±.45, boy ±.7
    3: [[[-.36, .50], [-.12, .69], [.22, .62], [.33, .36], [.18, .10], [-.08, .04], [.22, -.03], [.38, -.30], [.24, -.60], [-.10, -.70], [-.40, -.50]]],
    4: [[[.16, .68], [-.08, .30], [-.40, -.14], [-.36, -.22], [0, -.22], [.46, -.22]], [[.17, .68], [.17, 0], [.17, -.70]]],
    5: [[[.34, .66], [0, .66], [-.27, .66], [-.31, .40], [-.33, .12], [-.06, .20], [.26, .10], [.38, -.22], [.24, -.58], [-.08, -.70], [-.38, -.54]]],
    6: [[[.26, .66], [-.08, .52], [-.32, .14], [-.38, -.26], [-.20, -.62], [.10, -.69], [.36, -.46], [.32, -.12], [.06, .04], [-.22, -.08], [-.34, -.30]]],
    7: [[[-.38, .64], [0, .64], [.32, .64], [.34, .54], [.12, .10], [-.12, -.70]]],
    8: [[[.02, .04], [-.26, .20], [-.28, .50], [0, .70], [.28, .50], [.26, .20], [.0, .04], [-.32, -.14], [-.36, -.48], [0, -.71], [.36, -.48], [.32, -.14], [.02, .04]]],
    9: [[[.34, .30], [.22, .08], [-.06, -.04], [-.32, .12], [-.36, .46], [-.10, .69], [.20, .62], [.38, .26], [.32, -.14], [.08, -.52], [-.26, -.66]]],
    '!': [[[.04, .68], [.02, .30], [0, -.18]], [[0, -.60], [0, -.64]]]
  };
  function sisir(ad, ek) { // yolu iki ucu yuvarlak, basık hortuma çevirir; ek: arkadaki çıkartma katmanı için kalınlaştırma
    const P = [], I = [], K = ek ? 4 : 16, U = ek ? 8 : 6; YOL[ad].forEach((yol, yi) => {
      const e = new THREE.CatmullRomCurve3(yol.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', .5), L = e.getLength(), r = ad === '!' ? (yi ? .20 : .19) + ek : .185 + ek, n = Math.max(6, Math.round(L * (ek ? 30 : 20))), S = [];
      for (let i = 0; i <= U; i++) S.push(-r * Math.cos(i / U * PI / 2)); for (let i = 1; i < n; i++) S.push(i / n * L); for (let i = U; i >= 0; i--) S.push(L + r * Math.cos(i / U * PI / 2));
      const b = P.length / 3; S.forEach(s => { const u = MV.kis(s / L, 0, 1), m = e.getPointAt(u), t = e.getTangentAt(u), dis = s < 0 ? -s : s > L ? s - L : 0, f = Math.sqrt(Math.max(0, 1 - dis * dis / r / r)), kal = ad === '!' && !yi ? 1.12 - .32 * u * (1 - ek * 2) : 1;
        const mx = m.x + t.x * (s < 0 ? s : s > L ? s - L : 0), my = m.y + t.y * (s < 0 ? s : s > L ? s - L : 0);
        for (let j = 0; j < K; j++) { const a = j / K * IKI, x = Math.cos(a) * r * f * kal, z = Math.sin(a) * r * f * kal * (ek ? .04 : .9); P.push(mx - t.y * x, my + t.x * x, z); } });
      for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < K; j++) { const a = b + i * K + j, c = b + i * K + (j + 1) % K; I.push(a, c, a + K, c, c + K, a + K); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  let rakamG, rakamlar = {}, unlem, rk = { t: 9, n: 0, x: 0, y: 0, b: 1 }, rakamMal;
  async function rakamKur(sahne) {
    rakamG = new THREE.Group(); rakamG.visible = false; sahne.add(rakamG);
    rakamMal = [`c=mix(R(255.,140.,30.),R(255.,226.,60.),smoothstep(-.7,.55,p.y));`, `c=mix(R(255.,72.,120.),R(255.,170.,90.),smoothstep(-.7,.6,p.y));`, `c=mix(R(120.,90.,255.),R(60.,214.,255.),smoothstep(-.75,-.1,p.y)); c=mix(c,R(120.,235.,110.),smoothstep(-.1,.2,p.y)); c=mix(c,R(255.,222.,60.),smoothstep(.2,.5,p.y)); c=mix(c,R(255.,110.,120.),smoothstep(.5,.8,p.y));`].map(d => MV.boya({ isl: .9, desen: d }));
    const cikartma = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), MU = new THREE.Color('#2b1540'), BE = new THREE.Color('#ffffff');
    const tabaka = async ad => { const P = [], C = [], I = []; for (const [ek, c, z] of [[.05, MU, -.10], [.125, BE, -.17], [.165, MU, -.24]]) { await MV.nefes(); const g = sisir(ad, ek), p = g.attributes.position, b = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i) + z); C.push(c.r, c.g, c.b); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }; // üç çıkartma katmanı tek çağrıda
    const yap = async ad => { const o = new THREE.Group(); [[sisir(ad, 0), rakamMal[0]], [await tabaka(ad), cikartma]].forEach(k => { const a = new THREE.Mesh(k[0], k[1]); a.renderOrder = 21; a.frustumCulled = false; o.add(a); }); rakamG.add(o); return o; };
    for (let n = 3; n <= 9; n++) { await MV.nefes(); rakamlar[n] = await yap(n); rakamlar[n].position.x = -.30; } await MV.nefes(); unlem = await yap('!'); unlem.position.set(.54, .02, -.03); unlem.rotation.z = -.16;
  }
  E.rakam = function (n, x, y) {
    n = MV.kis(n | 0, 3, 9); const a = MV.alan, m = rakamMal[Math.min(n - 3, 2)]; rk.t = 0; rk.n = n; rk.b = [.82, .98, 1.15][Math.min(n - 3, 2)]; rk.x = MV.kis(x, a.x0 + 1.8, a.x1 - 1.8); rk.y = Math.min(y + 1.7, MV.guvenli.ust - 1.05 * rk.b - .4);
    for (let i = 3; i <= 9; i++) rakamlar[i].visible = i === n; rakamlar[n].children[0].material = m; unlem.children[0].material = m;
  };
  function rakamGuncelle(dt) {
    if (rk.t > .95) { rakamG.visible = false; return; } rk.t += dt; const t = rk.t, Z = 4.5, kz = MV.ctx.kamera.position.z, f = (kz - Z) / kz; rakamG.visible = true;
    const yay = t < .42 ? 1 - Math.exp(-t * 11) * Math.cos(t * 17) : 1 - Math.exp(-t * 11) * Math.cos(t * 17), son = 1 - MV.yum(.75, .95, t), s = Math.max(.001, yay * son * rk.b * f);
    rakamG.position.set(rk.x * f, (rk.y + MV.yum(.25, .95, t) * .4) * f, Z); rakamG.scale.setScalar(s); rakamG.rotation.set(0, Math.sin(t * 6) * .34 * Math.exp(-t * 1.4), -.06 + Math.sin(t * 9) * .10 * Math.exp(-t * 2.4));
  }

  /* ---------- meyve yağmuru (kutlamada küçük dilimler) ---------- */
  const yag = []; let yagAcik = 0;
  function yagmurKur(sahne) {
    const T = MV.meyve && MV.meyve.tanim; if (!T) return; const ad = Object.keys(T).filter(k => T[k].dilim && T[k].dilim.geo); if (!ad.length) return;
    for (let i = 0; i < 9; i++) { const d = T[ad[i % ad.length]].dilim, o = MV.parca(d.geo, d.mat, 5); d.geo.computeBoundingSphere(); const s = .52 / (d.geo.boundingSphere.radius || 1); o.scale.setScalar(s); o.visible = false; sahne.add(o); yag.push({ o, s, son: 0, x: 0, y: -99, v: 0, a: 0, b: 0, va: 0, vb: 0, bek: 0, yer: i }); }
  }
  function yagmurGuncelle(dt) {
    const A = MV.alan; for (let i = 0; i < yag.length; i++) { const y = yag[i]; if (!y.o.visible) { if (yagAcik > 0) { y.bek -= dt; if (y.bek <= 0) { y.o.visible = true; y.son = 0; const f = 1 + 4 / MV.ctx.kamera.position.z; y.x = A.x1 * (i % 2 ? 1 : -1) * (i === 4 ? .2 : ara(.48, .95)) * f; y.y = (A.y1 + 1) * f; y.v = ara(3, 3.9); y.a = R() * IKI; y.b = R() * IKI; y.va = ara(-1.6, 1.6); y.vb = ara(-1.2, 1.2); } } continue; }
      if (y.son) { y.son -= dt * 4; if (y.son <= 0) { y.son = 0; y.o.visible = false; y.o.scale.setScalar(y.s); continue; } y.o.scale.setScalar(y.s * y.son); } y.y -= y.v * dt; y.a += y.va * dt; y.b += y.vb * dt; y.o.position.set(y.x + Math.sin(y.b) * .2, y.y, -4); y.o.rotation.set(Math.sin(y.b) * .5, y.b * .7, y.a); if (y.y < A.y0 * 1.15 - 1) { y.o.visible = false; y.bek = ara(.2, 1.4); } }
    if (yagAcik > 0) yagAcik -= dt;
  }

  /* ---------- şölen ---------- */
  let senT = -1, senS = 0, senI = 0, senTop = 0, isin = null, isinA = 0, isinHedef = 0;
  E.senlik = function (sn) { sn = sn || 8; senT = 0; senS = sn; senI = 0; senTop = 0; E.konfetiYagmur(sn - 1.5); yagAcik = sn - 1; for (let i = 0; i < yag.length; i++) yag[i].bek = .5 + i * .33; };
  function senlikGuncelle(dt) {
    const A = MV.alan; if (yagSure > 0) { yagSure -= dt; yagT -= dt; if (yagT <= 0) { yagT = .11; let kx = ara(A.x0, A.x1); if (Math.abs(kx) < 4 && yagI % 3) kx = (kx < 0 ? -1 : 1) * ara(Math.min(4, A.x1 * .6), A.x1); kagit(kx, A.y1 + .3, ara(-.6, .6), -1.5, yagI++); } }
    if (senT < 0) return; senT += dt; if (senT > senS) { senT = -1; return; }
    if (senTop < 2 && senT > [.05, 2.6][senTop]) { senTop++; E.konfeti(A.x0 + .3, A.y0 + 2.4, 18, 19, 1.36, .45); E.konfeti(A.x1 - .3, A.y0 + 2.4, 18, 19, PI - 1.36, .45); }
    if (senT > .5 + senI * .85 && senT < senS - 1.4) { const s = [-.27, .27, .02, -.36, .36, -.12, .16][senI % 7], h = [.30, .27, .34, .16, .18, .33, .24][senI % 7]; E.havai(s * A.w, Math.min(h * A.h, MV.guvenli.ust - 1.4), RENK[[0, 4, 2, 6, 3, 1, 5][senI % 7]]); senI++; }
  }
  function isinGuncelle(dt) { // dev meyvenin arkasında ağır dönen, çok soluk ışınlar
    isinA = MV.yak(isinA, isinHedef, 2.2, dt); if (isinA < .01 && !isinHedef) { if (isin) { isin.t = isin.omur; isin = null; } return; }
    if (!isin) { isin = zerre(ISIN, SABIT, 0, 0, 1e6); if (isin === yedek) { isin = null; return; } isin.z = -9; isin.c = hex0; isin.kon = 0; }
    const L = MV.kesme && MV.kesme.canli; if (L) for (let i = 0; i < L.length; i++) if (L[i].dev) { isin.x = MV.yak(isin.x, L[i].x, 6, dt); isin.y = MV.yak(isin.y, L[i].y, 6, dt); }
    isin.boy = 8.5; isin.a = isinA; isin.don += dt * .16;
  }
  const hex0 = hex('#fffbe0');

  /* ---------- olaylar ---------- */
  const patS = { aci: 0, oran: .7, c: KREM, d: SARI, omur: .3, z: -7 }, yilS = { r0: 0, hiz: 6, boy: .2, omur: .6, renk: [SARI, SARI, KREM], piril: .55, g: 3, z: ARKA, aci: 0 };
  let kesT = -9; const kalpT = {};
  MV.on('kes', v => {
    const r = v.r || 1, aci = Math.atan2(v.yy || 0, v.yx || 1); const simdi = MV.zaman.gercek, hizli = simdi >= kesT && simdi - kesT < .4; kesT = simdi; if (v.dev) return devVurus(v, r, aci, hizli); // art arda kesiş: yarı parçacık, kısa ömür
    patS.aci = aci; patS.oran = .72; patS.c = KREM; patS.d = SARI; patS.omur = .30; patS.z = -7; E.patla(v.x, v.y, r * (hizli ? 1.5 : 1.85), patS);
    yilS.r0 = r * .95; yilS.hiz = 6; yilS.boy = .2; yilS.omur = hizli ? .42 : .62; yilS.renk[2] = renk(v.renk2 || '#fff6c2'); yilS.piril = .55; yilS.g = 3; yilS.aci = aci + .5; E.yildiz(v.x, v.y, hizli ? 2 : 4, yilS);
    if (v.ozel) ozel(v.x, v.y, r, hizli);
  });
  function ozel(x, y, r, hizli) {
    const n = hizli ? 5 : 10;
    E.dalga(x, y, Math.max(8.5, MV.alan.w * .56)); E.halka(x, y, r * 2.2, BEYAZ);
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * IKI, z = zerre(YILDIZ, KANAT, x + Math.cos(a) * r, y + Math.sin(a) * r, hizli ? .5 : ara(2.4, 3.2)); z.vx = Math.cos(a) * ara(3.5, 6.5); z.vy = Math.sin(a) * ara(3, 5); z.faz = R() * IKI; z.boy = ara(.34, .44); z.c = RENK[i % 7]; z.d = koyu(z.c); z.kon = .045; z.gir = .25; z.cik = .16; z.gec = i % 2 * .08; }
  }
  function devVurus(v, r, aci, hizli) {
    patS.aci = aci; patS.oran = .8; patS.c = KREM; patS.d = SARI; patS.omur = .34; patS.z = -7; E.patla(v.x, v.y, Math.min(r * 1.45, 5), patS); const c = renk(v.renk2 || '#ffdf4a'); HVUR.r0 = r * .9; E.halka(v.x, v.y, r * 1.25, c, HVUR);
    yilS.r0 = r * .8; yilS.hiz = 9; yilS.boy = .25; yilS.omur = hizli ? .42 : .6; yilS.renk[2] = c; yilS.piril = .4; yilS.g = 4; yilS.aci = aci; E.yildiz(v.x, v.y, hizli ? 3 : 6, yilS);
  }
  const HVUR = { omur: .32, kalin: .075, r0: 1, z: -7.4 };
  MV.on('seri', v => {
    const n = v.n; E.rakam(n, v.x, v.y); const kx = rk.x, ky = rk.y; E.halka(kx, ky, 1.7 + (Math.min(n, 5) - 3) * .35, n === 4 ? RENK[4] : SARI, { omur: .5, kalin: .15, z: -7.2 });
    yilS.r0 = .9; yilS.hiz = 6.5 + n * .5; yilS.boy = .21; yilS.omur = .75; yilS.g = 3; yilS.piril = .3; yilS.aci = R() * 6; yilS.renk[2] = n > 3 ? RENK[0] : KREM; E.yildiz(kx, ky, Math.min(n + 2, 8), yilS);
    if (n >= 5) { E.dalga(kx, ky, 5, { gec: .05, omur: .75 }); yildizYagmuru(8); }
  });
  function yildizYagmuru(n) { const A = MV.alan; for (let i = 0; i < n; i++) { const z = zerre(YILDIZ, SERBEST, A.x0 + (i * 7 % n + ara(.2, .8)) / n * A.w, A.y1 + .4, 2.1); z.vy = -ara(3, 5); z.g = 1.2; z.boy = ara(.17, .28); z.vdon = ara(-3, 3); z.c = i % 3 ? SARI : RENK[i % 7]; z.d = koyu(z.c); z.kon = .045; z.z = ARKA; z.gec = i / n * .8; z.cik = .2; } }
  E.yildizYagmuru = yildizYagmuru;
  MV.on('puan', v => { if (v && v.artis > 0 && v.x !== undefined) E.sayaca(v.x, v.y, Math.max(1, Math.min(3, v.artis || 1))); });
  MV.on('gokkusagi', v => { // yeni açılan renk: gökkuşağının üstünde o renkten pırıltılar
    if (!v || !(v.renk >= 0)) return; const A = MV.alan, U = MV.arkaplan && MV.arkaplan.u && MV.arkaplan.u.uKus && MV.arkaplan.u.uKus.value, var_ = U && U.z > 0, en = var_ ? MV.arkaplan.u.uKusB.value : 1, gx = var_ ? U.x : 0, gy = var_ ? U.y : A.y0 + A.h * .18, gr = var_ ? U.z - (v.renk + .5) * U.w : A.h * .62 - v.renk * .26, c = RENK[v.renk], n = 13;
    for (let i = 0; i < n; i++) { const a = PI * (.9 - .8 * i / (n - 1)), z = zerre(i % 3 === 1 ? PIRIL : YILDIZ, SERBEST, gx + Math.cos(a) * gr * en, gy + Math.sin(a) * gr, .95); z.vx = Math.cos(a) * 1.5; z.vy = Math.sin(a) * 1.5 + .3; z.surt = 2; z.g = 1; z.boy = i % 3 === 1 ? .28 : .21; z.vdon = 3; z.don = R() * 6; z.c = i % 3 === 1 ? BEYAZ : c; z.d = koyu(z.c); z.kon = .042; z.z = -7; z.gec = i * .045; z.cik = .55; }
  });
  MV.on('kap', v => { // yavru başına aynı anda tek kalp; başın arkasından yükselir
    if (!v) return; const ad = v.dino || '?', simdi = MV.zaman.gercek, once = kalpT[ad]; if (once !== undefined && simdi >= once && simdi - once < 1.5) return; kalpT[ad] = simdi;
    const x = v.x, y = v.y + 1.25; E.kalp(x, y); for (let i = -1; i < 2; i += 2) { const z = zerre(YILDIZ, YUKSEL, x + i * .7, y - .1, .8); z.boy = .14; z.vy = 1.5; z.vx = i * .35; z.faz = i; z.c = SARI; z.d = koyu(SARI); z.kon = .036; z.gec = .07 + (i > 0 ? .06 : 0); z.gir = .15; }
  });
  MV.on('devGeldi', v => { const x = v && v.x || 0, y = v && v.y || 0; isinHedef = .42; if (isin) { isin.x = x; isin.y = y; } E.halka(x, y, 4.4, SARI, { omur: .6, kalin: .1, r0: 2.4, z: -7.4 }); yilS.r0 = 2.6; yilS.hiz = 8; yilS.boy = .28; yilS.omur = 1.2; yilS.g = 1; yilS.piril = .4; yilS.renk[2] = KREM; E.yildiz(x, y, 10, yilS); });
  MV.on('devBitti', v => {
    const x = v && v.x || 0, y = v && v.y || 0; isinHedef = 0; patS.aci = 0; patS.oran = 1; patS.c = KREM; patS.d = SARI; patS.omur = .5; patS.z = -7; E.patla(x, y, 5.4, patS); E.dalga(x, y, MV.alan.w * .62, { omur: 1.25, z: -7.8, gec: .13 });
    E.yildiz(x, y, 18, { r0: 1.2, hiz: 15, boy: .32, omur: 1.35, g: 4, surt: 2.8, piril: .3, renk: RENK }); E.konfeti(x, y, 18, 15, PI / 2, IKI);
  });
  MV.on('mod', v => { const m = v && v.mod; if (m === 'kutlama') E.senlik(7.2); if (m === 'son') { senT = -1; yagSure = 0; yagAcik = 0; for (let i = 0; i < yag.length; i++) yag[i].son = 1; for (let i = 0; i < canli.length; i++) { const z = canli[i]; if (z.kip === SUZUL || z.gec > 0) z.omur = Math.min(z.omur, z.t + .7 + R() * .6); if (z.kip === ROKET) z.olay = 0; } } if (m === 'dev') isinHedef = .42; else if (m !== 'durdu') isinHedef = 0; if (m === 'menu' || m === 'oyun' && v.once !== 'durdu' && v.once !== 'dev') E.temizle(); });
  E.temizle = function () { for (let i = 0; i < canli.length; i++) { canli[i].omur = Math.min(canli[i].omur, canli[i].t + .3); canli[i].olay = 0; if (canli[i].gec > 0) { canli[i].gec = 0; canli[i].omur = .01; } } senT = -1; yagSure = 0; yagAcik = 0; for (let i = 0; i < yag.length; i++) yag[i].son = 1; isin = null; isinA = 0; isinHedef = 0; };
  E.sayi = () => canli.length;

  let isit = 3;
  MV.ekle({
    ad: 'efekt', sira: 60,
    async kur(c) { c.sahne.add(agKur()); await MV.nefes(); await rakamKur(c.sahne); await MV.nefes(); yagmurKur(c.sahne); },
    boyut(a) { if (malz) malz.uniforms.uPx.value = a.h / (innerHeight * MV.ctx.cizici.getPixelRatio()); },
    guncelle(dt) {
      if (isit > 0) { isit--; const s = isit > 0; rakamG.visible = s; rakamG.position.set(0, 0, -40); rakamG.scale.setScalar(.001); if (!s) for (let i = 3; i <= 9; i++) rakamlar[i].visible = false; for (let i = 0; i < yag.length; i++) { yag[i].o.visible = s; yag[i].o.position.set(0, 0, -60); } } // ekran kartını ısıt
      const g = MV.ctx.dtGercek, d = MV.durum.mod === 'durdu' ? 0 : dt + (g - dt) * .55; if (isit <= 0) { rakamGuncelle(d); yagmurGuncelle(d); } senlikGuncelle(d); isinGuncelle(d); guncelleZerre(d);
    }
  });
})();
