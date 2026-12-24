/* Sihirli iz: parmağın ardındaki gökkuşağı şeridi, yıldız baş, minik yıldızlar + nasıl kesilir ipucu (hayalet el). Sahibi: iz ajanı.
   Nasıl çalışır: parmak noktaları yumuşak eğriye çevrilir, eğri kısa parçalara bölünür; her parça tek bir "fırça darbesi" (yuvarlak uçlu, mesafe alanıyla
   çizilen kapsül) olarak örneklenir. Şerit örgüsü olmadığı için keskin dönüşte bükülme/dişlenme olmaz. Parmak başına tek çizim çağrısı, kare başına çöp yok.
   MV.iz.ipucu(x0,y0,x1,y1,sn,meyve) (ya da 5. değer {sn,meyve,tekrar}) · MV.iz.ipucuBitir() · MV.iz.temizle() */
(function () {
  'use strict';
  const PARMAK = 7, DUGUM = 96, ORNEK = 110, YILDIZ = 18, ADIM = 12, KAPASITE = ORNEK * 2 + YILDIZ + 8;
  const OMUR = .25, BOY = 6.2, MUR = .05, YOL = .11;            // sn; en uzun iz (birim); mürekkep kalınlığı; düğüm aralığı
  const kis = MV.kis, yum = MV.yum, yak = MV.yak;
  const ortak = { uPx: { value: 12 / 1024 }, uT: { value: 0 } };
  const VS = `
  attribute vec4 i0,i1,i2; uniform float uPx; varying vec2 vQ; varying vec4 vA,vB; varying float vL; varying vec2 vPd;
  void main(){
    float tip=i2.x; vec2 q=position.xy, w; vA=i1; vB=i2; vL=0.; vPd=i2.yz;
    if(tip<1.5){ vec2 d=i0.zw-i0.xy; float L=length(d); d=L>1e-5?d/L:vec2(1.,0.); float r=max(i1.x,i1.y)+uPx*2.;
      vQ=vec2(mix(-r,L+r,q.x*.5+.5),q.y*r); vL=L; vec2 n=vec2(-d.y,d.x); w=i0.xy+d*vQ.x+n*vQ.y; vPd=vec2(dot(i2.yz,d),dot(i2.yz,n)); }
    else { float r=i1.x*1.25+i1.y+uPx*2.; vQ=q*r; float c=cos(i0.z),s=sin(i0.z); w=i0.xy+vec2(c*vQ.x-s*vQ.y,s*vQ.x+c*vQ.y); }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(w,0.,1.);
  }`;
  const FS = `
  uniform float uPx,uT; varying vec2 vQ; varying vec4 vA,vB; varying float vL; varying vec2 vPd;
  const vec3 INK=vec3(.169,.082,.251);
  vec3 kus(float i){ return i<.5?vec3(1.,.30,.43):i<1.5?vec3(1.,.60,.16):i<2.5?vec3(1.,.89,.24):i<3.5?vec3(.38,.87,.33):i<4.5?vec3(.20,.74,1.):vec3(.67,.44,1.); }
  float yildiz(vec2 p,float r,float n,float m){ float an=3.141593/n,en=3.141593/m; vec2 a=vec2(cos(an),sin(an)),e=vec2(cos(en),sin(en));
    float b=mod(atan(p.x,p.y),2.*an)-an; p=length(p)*vec2(cos(b),abs(sin(b))); p-=r*a; p+=e*clamp(-dot(p,e),0.,r*a.y/e.y); return length(p)*sign(p.x); }
  void main(){
    float tip=vB.x; vec3 c; float a;
    if(tip<1.5){
      float t=vL>1e-5?clamp(vQ.x/vL,0.,1.):0.; float r=mix(vA.x,vA.y,t), D=length(vec2(vQ.x-t*vL,vQ.y));
      a=clamp((r-D)/uPx+.5,0.,1.)*min(1.,r/uPx);
      if(tip<.5) c=INK;
      else {
        if(vQ.x<0.&&dot(vQ,vPd)<=0.) discard;                       // dönüşün dışındaki kama bu parçanın, gerisi öncekinin
        if(vQ.x>vL+uPx*.5&&tip<1.25) discard;
        float v=mix(vA.z,vA.w,t), s=vB.w+vQ.x, u=(vQ.y<0.?-1.:1.)*D/max(r,1e-4), f=uPx/max(r,1e-4);
        float oz=.62*(1.-smoothstep(.0,.50,v));                      // beyaz öz: baştan geriye mızrak gibi incelir
        float al=mix(.60,1.12,smoothstep(.02,.40,v));                // altın kenar dışa doğru açılıp yerini gökkuşağına bırakır
        float dal=.07*sin(s*2.6-uT*5.)*smoothstep(.15,.5,v);         // renkler hafifçe dalgalanır
        float x=clamp((-(u/min(al,1.)+dal)*.5+.5)*6.,0.,5.999), i=floor(x), k=x-i, fw=min(f*3.,.5);
        vec3 g=kus(i); g=mix(g,kus(min(i+1.,5.)),smoothstep(1.-fw,1.+fw,k)); g=mix(g,kus(max(i-1.,0.)),smoothstep(1.-fw,1.+fw,1.-k));
        c=mix(g,mix(vec3(1.,.70,.10),vec3(1.,.86,.30),smoothstep(-.2,.3,u)),smoothstep(al-f,al+f,abs(u)));
        c=mix(c,vec3(1.),smoothstep(oz+f,oz-f,abs(u))*step(.001,oz));
        c=mix(c,vec3(1.),smoothstep(.13+f,.13-f,abs(u-.55))*smoothstep(.34,.5,v)*smoothstep(.95,.7,v)*.6);
      }
    } else if(tip<2.5){                                              // yıldız: içe kavisli, konturlu
      float n=vPd.x, m=vPd.y, R=vA.x, d=yildiz(vQ,R,n,m)-R*.045;
      a=clamp((vA.y-d)/uPx+.5,0.,1.); float ic=clamp(-d/uPx+.5,0.,1.);
      vec3 ana=vA.z<-.5?vec3(1.,.95,.62):kus(vA.z); 
      c=mix(ana,vec3(1.),smoothstep(-R*.10,-R*.10-uPx*2.,d)*vA.w);
      c=mix(INK,c,ic);
    } else {                                                          // yumuşak hale
      float d=length(vQ)/vA.x; a=pow(max(0.,1.-d),2.)*vA.w; c=vec3(1.,.93,.55);
    }
    if(a<.003) discard; gl_FragColor=vec4(c*a,a);
  }`;

  let sahne, malz; const P = [];
  /* hesap dizileri (paylaşılan) */
  const SX = new Float32Array(ORNEK + 2), SY = new Float32Array(ORNEK + 2), SR = new Float32Array(ORNEK + 2), SS = new Float32Array(ORNEK + 2);

  function Parmak() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.d = new Float32Array(KAPASITE * ADIM); this.ib = new THREE.InstancedInterleavedBuffer(this.d, ADIM, 1); this.ib.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 3; i++) g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)); g.instanceCount = 0;
    this.g = g; this.ag = new THREE.Mesh(g, malz); this.ag.frustumCulled = false; this.ag.renderOrder = 60; sahne.add(this.ag);
    this.nx = new Float32Array(DUGUM); this.ny = new Float32Array(DUGUM); this.nt = new Float32Array(DUGUM); this.ns = new Float32Array(DUGUM); this.nw = new Float32Array(DUGUM);
    this.y = new Float32Array(YILDIZ * 9);                          // minik yıldızlar: x,y,vx,vy,yaş,ömür,boy,açı,renk
    this.id = null; this.canli = false; this.basili = false; this.sifir();
  }
  Parmak.prototype = {
    sifir() { this.n = 0; this.hiz = 0; this.yol = 0; this.kareYol = 0; this.basi = 0; this.biris = 0; this.parla = 0; this.zengin = 0; this.hedefZ = 0; this.don = 0; this.yy = 0; this.ys = 0; this.olcek = 1; for (let i = 0; i < YILDIZ; i++) this.y[i * 9 + 5] = 0; },
    bas(x, y, t) { this.sifir(); this.canli = this.basili = true; this.ux = x; this.uy = y; this.dugum(x, y, t); this.don = -.25; },
    dugum(x, y, t) { const i = this.n % DUGUM; this.nx[i] = x; this.ny[i] = y; this.nt[i] = t; this.ns[i] = this.yol; this.nw[i] = this.hiz; this.n++; },
    cek(x, y, t) {
      const i = (this.n - 1) % DUGUM; this.kareYol += Math.hypot(x - this.ux, y - this.uy); this.ux = x; this.uy = y;
      const d = Math.hypot(x - this.nx[i], y - this.ny[i]); if (d > YOL) { this.yol += d; this.dugum(x, y, t); }
    },
    birak() { this.basili = false; this.biris = 0; },
    minik(x, y, vx, vy, boy, omur, renk) { const o = (this.ys++ % YILDIZ) * 9, y_ = this.y; y_[o] = x; y_[o + 1] = y; y_[o + 2] = vx; y_[o + 3] = vy; y_[o + 4] = 0; y_[o + 5] = omur; y_[o + 6] = boy; y_[o + 7] = MV.rnd() * 6.28; y_[o + 8] = renk; },
    yaz(n, a, b, c, d, e, f, g, h, i, j, k, l) { const D = this.d; n *= ADIM; D[n] = a; D[n + 1] = b; D[n + 2] = c; D[n + 3] = d; D[n + 4] = e; D[n + 5] = f; D[n + 6] = g; D[n + 7] = h; D[n + 8] = i; D[n + 9] = j; D[n + 10] = k; D[n + 11] = l; },
    guncelle(dt, t) {
      if (!this.canli) return; this.basi += dt; if (!this.basili) this.biris += dt;
      this.hiz = yak(this.hiz, dt > 0 ? this.kareYol / dt : 0, 16, dt); this.parla = Math.max(0, this.parla - dt / .28); this.zengin = yak(this.zengin, this.hedefZ, 10, dt);
      const son = this.basili ? 1 : 1 - yum(0, .24, this.biris), pr = this.parla * this.parla * (3 - 2 * this.parla), kal = (1 + .28 * pr + .12 * this.zengin) * this.olcek;
      /* 1) minik yıldızlar: yol boyunca seyrek */
      this.yy += this.kareYol; const ara = 1.7 - .7 * this.zengin;
      if (this.basili && this.yy > ara && this.n > 2) { this.yy = this.yy % ara; const j = (this.n - 2) % DUGUM, dx = this.ux - this.nx[j], dy = this.uy - this.ny[j], l = Math.hypot(dx, dy) || 1, q = (this.ys & 1 ? 1 : -1) * (.6 + .8 * MV.rnd());
        this.minik(this.nx[j] - dy / l * q * .36, this.ny[j] + dx / l * q * .36, dx / l * .9 - dy / l * q * 1.1, dy / l * .9 + dx / l * q * 1.1, (.11 + .07 * MV.rnd()) * this.olcek, .5 + .25 * MV.rnd(), this.zengin > .35 && MV.rnd() < .6 ? Math.floor(MV.rnd() * 6) : -1); }
      this.kareYol = 0;
      /* 2) eğri örnekleri: 0 = parmak ucu, geriye doğru */
      let m = 0, uzun = 0; const N = Math.min(this.n, DUGUM - 1), om = (OMUR + .05 * this.zengin) * (this.basili ? 1 : 1 - .55 * yum(0, .16, this.biris)), az = this.n - N;
      SX[0] = this.ux; SY[0] = this.uy; SR[0] = this.hiz; SS[0] = 0; m = 1;
      let x1 = this.ux, y1 = this.uy, t1 = this.basili ? t : t - this.biris, w1 = this.hiz, i = this.n - 1;          // x1: yeni uç, x0: eski uç
      if (i >= az && Math.hypot(x1 - this.nx[i % DUGUM], y1 - this.ny[i % DUGUM]) < 1e-3) { t1 = this.nt[i % DUGUM]; i--; }
      let hx = x1, hy = y1, ilk = true, bitti = false;                                                               // hx: x1'den sonraki düğüm (yeni yönde)
      for (; i >= az && !bitti && m < ORNEK; i--) {
        const k = i % DUGUM, x0 = this.nx[k], y0 = this.ny[k], t0 = this.nt[k], w0 = this.nw[k], d = Math.hypot(x1 - x0, y1 - y0); if (d < 1e-4) continue;
        const v = i > az, kk = v ? (i - 1) % DUGUM : k, ex = this.nx[kk], ey = this.ny[kk], de = Math.hypot(x0 - ex, y0 - ey), dh = Math.hypot(hx - x1, hy - y1);
        const m1x = ilk ? 0 : (hx - x0) / (dh + d) * d, m1y = ilk ? 0 : (hy - y0) / (dh + d) * d; let m0x = (x1 - ex) / (de + d) * d, m0y = (y1 - ey) / (de + d) * d;
        const s1x = ilk ? 1.5 * (x1 - x0) - .5 * m0x : m1x, s1y = ilk ? 1.5 * (y1 - y0) - .5 * m0y : m1y;
        const nn = Math.min(40, Math.ceil(d / .11));
        for (let q = 1; q <= nn && m < ORNEK; q++) {
          const a = 1 - q / nn, a2 = a * a, a3 = a2 * a, h0 = 2 * a3 - 3 * a2 + 1, h1 = a3 - 2 * a2 + a, h2 = 3 * a2 - 2 * a3, h3 = a3 - a2;
          let x = h0 * x0 + h1 * m0x + h2 * x1 + h3 * s1x, y = h0 * y0 + h1 * m0y + h2 * y1 + h3 * s1y; const ta = t0 + (t1 - t0) * a, px = SX[m - 1], py = SY[m - 1]; let l = Math.hypot(x - px, y - py);
          const tb = t0 + (t1 - t0) * (a + 1 / nn), yb = t - tb, ya = t - ta; let kes = 1;
          if (ya > om) kes = kis((om - yb) / Math.max(1e-5, ya - yb), 0, 1); if (uzun + l * kes > BOY) kes = Math.max(0, (BOY - uzun) / l);
          if (kes < 1) { x = px + (x - px) * kes; y = py + (y - py) * kes; l *= kes; bitti = true; }
          if (l > 1e-4) { uzun += l; SX[m] = x; SY[m] = y; SS[m] = uzun; SR[m] = w0 + (w1 - w0) * a; m++; } if (bitti) break;
        }
        hx = x1; hy = y1; x1 = x0; y1 = y0; t1 = t0; w1 = w0; ilk = false;
      }
      /* titreyen küçük parmak: uçlar sabit, arası yumuşar (≈.2 birimden küçük pürüz kaybolur) */
      for (let k = 0; k < 8; k++) { let ox = SX[0], oy = SY[0]; for (let j = 1; j < m - 1; j++) { const x = SX[j], y = SY[j]; SX[j] = x * .5 + (ox + SX[j + 1]) * .25; SY[j] = y * .5 + (oy + SY[j + 1]) * .25; ox = x; oy = y; } }
      uzun = 0; for (let j = 1; j < m; j++) { uzun += Math.hypot(SX[j] - SX[j - 1], SY[j] - SY[j - 1]); SS[j] = uzun; }
      /* 3) kalınlık: hızla artar, geriye doğru incelir */
      for (let j = 1; j < m; j++) SR[j] = SR[j - 1] + (SR[j] - SR[j - 1]) * (1 - Math.exp((SS[j - 1] - SS[j]) / .7)); for (let j = m - 2; j >= 0; j--) SR[j] = SR[j + 1] + (SR[j] - SR[j + 1]) * (1 - Math.exp((SS[j] - SS[j + 1]) / .7));   // boğum olmasın
      const kisa = yum(.05, 1.3, uzun); let c = 0, rm = 0;
      for (let j = 0; j < m; j++) { const v = uzun > 0 ? SS[j] / uzun : 0, h = kis(SR[j] / 34, 0, 1); SR[j] = (.12 + .13 * Math.sqrt(h)) * kal * son * (.35 + .65 * kisa) * Math.pow(1 - v * v, .85) * (.45 + .55 * yum(0, .5, SS[j])); if (SR[j] > rm) rm = SR[j]; }
      /* 4) hale */
      const bh = this.basili ? yum(-.03, .045, this.basi) * (1 + .35 * Math.max(0, 1 - this.basi / .22) * yum(.03, .1, this.basi)) : 1 + .35 * yum(0, .07, this.biris) - 1.35 * yum(.06, .26, this.biris);
      const bas = (.37 + .06 * kis(this.hiz / 30, 0, 1) + .13 * pr + .06 * this.zengin) * Math.max(0, bh) * this.olcek;
      if (bas > .01) this.yaz(c++, this.ux, this.uy, 0, 0, bas * (3.1 + 1.3 * pr), 0, 0, (.55 + .3 * pr) * Math.min(1, bh), 3, 0, 0, 0);
      /* 5) şerit: eski→yeni; mürekkep hep renkten bir fırça boyu önde gider, böylece kendi üstünden geçen iz de konturlu görünür */
      const S = son > .12 ? m - 1 : 0, pay = (rm + MUR) * 1.7; let o = S - 1;
      for (let f = S - 1; f >= 0 && c < KAPASITE - YILDIZ - 6; f--) {
        while (o >= 0 && SS[f] - SS[o + 1] < pay) { const ra = SR[o + 1], rb = SR[o], ka = MUR * Math.min(1, .25 + ra * 9), kb = MUR * Math.min(1, .25 + rb * 9); this.yaz(c++, SX[o + 1], SY[o + 1], SX[o], SY[o], ra + ka * son, rb + kb * son, 0, 0, 0, 0, 0, 0); o--; }
        let px = 0, py = 0; if (f < S - 1) { px = SX[f + 1] - SX[f + 2]; py = SY[f + 1] - SY[f + 2]; const l = Math.hypot(px, py) || 1; px /= l; py /= l; }
        this.yaz(c++, SX[f + 1], SY[f + 1], SX[f], SY[f], SR[f + 1], SR[f], SS[f + 1] / uzun, SS[f] / uzun, f ? 1 : 1.4, px, py, this.yol - SS[f + 1]);
      }
      /* 6) minik yıldızlar ve baş */
      let varY = false; const Y = this.y;
      for (let j = 0; j < YILDIZ; j++) { const q = j * 9; if (Y[q + 5] <= 0) continue; Y[q + 4] += dt; const a = Y[q + 4] / Y[q + 5]; if (a >= 1) { Y[q + 5] = 0; continue; } varY = true;
        const s = Math.exp(-3 * dt); Y[q + 2] *= s; Y[q + 3] = Y[q + 3] * s - 1.6 * dt; Y[q] += Y[q + 2] * dt; Y[q + 1] += Y[q + 3] * dt; Y[q + 7] += 2.2 * dt * (j & 1 ? 1 : -1);
        const b = Y[q + 6] * yum(0, .18, a) * (1 - yum(.55, 1, a)); if (b > .035) this.yaz(c++, Y[q], Y[q + 1], Y[q + 7], 0, b, MUR * .62 * Math.min(1, b * 14), Y[q + 8], .55, 2, 4, 3.05, 0); }
      for (let j = 0; j < 3; j++) { const b = .15 * yum(j * .25, j * .25 + .25, this.zengin) * Math.min(1, bh) * (1 + .3 * pr), a = t * 5 + j * 2.094; if (b > .03) this.yaz(c++, this.ux + Math.cos(a) * .66, this.uy + Math.sin(a) * .66, -a, 0, b, MUR * .7, (j * 2 + 1) % 6, .45, 2, 4, 2.9, 0); }
      this.don += dt * (.9 + 3.2 * kis(this.hiz / 25, 0, 1));
      if (bas > .01) this.yaz(c++, this.ux, this.uy, this.don, 0, bas, MUR * .95 * Math.min(1, bas * 5), -1, 1, 2, 4, 2.8, 0);
      this.g.instanceCount = c; this.ag.visible = c > 0; this.ib.needsUpdate = true;
      if (!this.basili && !varY && this.biris > .3) { this.canli = false; this.id = null; this.ag.visible = false; this.g.instanceCount = 0; }
    }
  };

  const simdi = () => MV.zaman.gercek;
  function bul(id) { for (let i = 0; i < PARMAK - 1; i++) if (P[i].basili && P[i].id === id) return P[i]; return null; }
  function bos() { let e = P[0], b = -1; for (let i = 0; i < PARMAK - 1; i++) { const p = P[i]; if (!p.canli) return p; const s = p.basili ? 0 : 1 + p.biris; if (s > b) { b = s; e = p; } } return e; }

  /* ---------- ipucu: hayalet el ---------- */
  const elV = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const elF = `varying vec2 vQ; uniform float uPx,uA,uB;
  float kap(vec2 p,vec2 a,vec2 b,float r){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r; }
  float kut(vec2 p,vec2 m,vec2 h,float r){ p=abs(p-m)-h+r; return length(max(p,0.))+min(max(p.x,p.y),0.)-r; }
  float sm(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  float o(float d){ return clamp(.5-d/(uPx/uB),0.,1.); }
  void main(){ vec2 p=vQ; vec3 INK=vec3(.169,.082,.251);
    float isa=kap(p,vec2(0.,-.13),vec2(0.,-.95),.15), orta=kap(p,vec2(.29,-.66),vec2(.29,-1.),.145), yuz=kap(p,vec2(.56,-.72),vec2(.56,-1.),.135), ser=kap(p,vec2(.80,-.82),vec2(.80,-1.05),.115);
    float avuc=kut(p,vec2(.385,-1.17),vec2(.53,.34),.26), bas=kap(p,vec2(-.37,-.86),vec2(-.02,-1.24),.125);
    float el=min(min(min(isa,orta),min(yuz,ser)),sm(avuc,bas,.16)); float man=kut(p,vec2(.385,-1.60),vec2(.40,.13),.10);
    vec3 c=mix(vec3(1.),vec3(.78,.84,1.),o(p.y+1.42-p.x*.42));
    float cz=min(min(kap(p,vec2(.147,-.70),vec2(.147,-1.02),.018),kap(p,vec2(.428,-.78),vec2(.428,-1.03),.018)),kap(p,vec2(.685,-.86),vec2(.685,-1.07),.018)); c=mix(c,INK,o(cz));
    float d=min(el,man), a=o(d-.055); vec3 r=INK; r=mix(r,vec3(1.,.45,.62),o(man)); r=mix(r,INK,o(el-.05)); r=mix(r,c,o(el));
    a*=uA; if(a<.003) discard; gl_FragColor=vec4(r*a,a); }`;
  const BEKLE = .34, GIT = .62, KAL = .34;
  const ip = { acik: false, t: 0, x0: 0, y0: 0, x1: 0, y1: 0, m: null, kalan: 0, git: GIT, mx: 0, my: 0 }; let el, elU; const tk = { p: null, t: 0, c: 0 };   // tk: oyunun kendi kestiği ipucu parmağına (id:'ipucu') takılı el
  function ipucu(x0, y0, x1, y1, sn, meyve) { const o = sn && typeof sn === 'object' ? sn : { sn, meyve }; ip.git = kis((o.sn || GIT + BEKLE) - BEKLE, .4, 1.6); ip.x0 = x0; ip.y0 = y0; ip.x1 = x1; ip.y1 = y1; ip.t = 0; ip.acik = true; ip.kap = false; ip.x = x0; ip.y = y0; ip.e = 0; ip.m = o && o.meyve || null; ip.kalan = o && o.tekrar || 0; if (ip.m) { ip.mx = ip.m.x; ip.my = ip.m.y; } const h = P[PARMAK - 1]; if (h.basili) h.birak(); return BEKLE + ip.git + KAL; }
  function ipucuBitir() { ip.kalan = 0; if (ip.acik && !ip.kap && ip.t < BEKLE + ip.git) { ip.kap = true; ip.t = BEKLE + ip.git; } }   // olduğu yerde söner
  function elKoy(x, y, gir, cik, egim, bas) { const b = 1.18 * (.8 + .2 * gir) * (1 - .06 * bas); el.visible = gir * (1 - cik) > .004; el.position.set(x + .05, y - .13, 0); el.rotation.z = .24 + egim; el.scale.setScalar(b); elU.uB.value = b; elU.uA.value = gir * (1 - cik) * .96; }
  function ipucuGuncelle(dt) {
    if (tk.p) { const p = tk.p; tk.t += dt; if (!p.basili) tk.c += dt; if (tk.c > .3) { tk.p = null; el.visible = false; } else elKoy(p.ux, p.uy, yum(0, .12, tk.t), yum(0, .3, tk.c), 0, 1 - yum(0, .15, tk.c)); return; }
    if (!ip.acik) return; if (ip.m && (ip.m.y < MV.alan.y0 - ip.m.r || !ip.m.dev && ip.m.vy < 0 && ip.m.y < MV.alan.y0 + 6.2)) ipucuBitir(); // meyve dinozorların başına inerken el söner
    ip.t += dt; const h = P[PARMAK - 1], g = kis((ip.t - BEKLE) / ip.git, 0, 1), e = g * g * (3 - 2 * g), dx = ip.x1 - ip.x0, dy = ip.y1 - ip.y0, k = Math.sin(e * Math.PI) * .09, bit = ip.t - BEKLE - ip.git;
    if (!ip.kap) { let kx = 0, ky = 0; if (ip.m) { kx = ip.m.x - ip.mx; ky = ip.m.y - ip.my; } ip.x = ip.x0 + dx * e - dy * k + kx; ip.y = ip.y0 + dy * e + dx * k + ky; ip.e = e; }
    if (g > 0 && !h.basili && bit < 0) { h.bas(ip.x, ip.y, simdi()); h.olcek = .92; } if (h.basili) { h.cek(ip.x, ip.y, simdi()); if (bit >= 0) h.birak(); }
    elKoy(ip.x, ip.y, yum(0, .22, ip.kap ? 1 : ip.t), yum(.05, KAL, bit), .16 * (ip.e - .5) * Math.sign(dx || 1), yum(.2, BEKLE, ip.t) - yum(0, .2, bit));
    if (bit > KAL) { if (ip.kalan > 0) { ip.kalan--; ip.t = 0; } else { ip.acik = false; ip.m = null; el.visible = false; } }
  }

  MV.on('parmak', e => {
    if (!malz) return; const t = simdi();
    if (e.faz === 'bas') { ipucuBitir(); let p = bul(e.id) || bos(); p.id = e.id; p.bas(e.x, e.y, t); if (e.id === 'ipucu') { ip.acik = false; tk.p = p; tk.t = tk.c = 0; } else if (tk.p === p) { tk.p = null; el.visible = false; } return; }
    const p = bul(e.id); if (!p) return; p.cek(e.x, e.y, t); if (e.faz === 'birak') { p.birak(); const n = 3 + Math.round(2 * p.zengin); for (let i = 0; i < n; i++) { const a = (i + .3) / n * 6.283 + p.don; p.minik(p.ux, p.uy, Math.cos(a) * 2.6, Math.sin(a) * 2.6 + .5, .13, .5, p.zengin > .35 ? (i * 2) % 6 : -1); } }
  });
  MV.on('mod', () => ipucuBitir());
  MV.on('kes', e => {
    if (ip.m && e.meyve === ip.m) ipucuBitir();
    let p = null, b = 1e9; for (let i = 0; i < PARMAK - 1; i++) if (P[i] && P[i].basili) { const d = Math.hypot(P[i].ux - e.x, P[i].uy - e.y); if (d < b) { b = d; p = P[i]; } }
    if (!p) return; p.parla = 1; p.hedefZ = Math.max(p.hedefZ, kis(((e.sira || 1) - 1) / 4, 0, 1), e.ozel ? .8 : 0);
  });
  MV.iz = { ipucu, ipucuBitir, temizle() { for (const p of P) { p.canli = p.basili = false; p.id = null; p.ag.visible = false; } ip.acik = false; tk.p = null; if (el) el.visible = false; }, parmaklar: P };

  MV.ekle({
    ad: 'iz', sira: 90,
    kur(ctx) {
      sahne = ctx.sahne; const ay = { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: THREE.NormalBlending };
      malz = new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: FS, uniforms: ortak }, ay)); for (let i = 0; i < PARMAK; i++) P.push(new Parmak());
      elU = { uPx: ortak.uPx, uA: { value: 0 }, uB: { value: 1 } }; const g = new THREE.PlaneGeometry(1.9, 2.1); g.translate(.25, -.9, 0);
      el = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ vertexShader: elV, fragmentShader: elF, uniforms: elU }, ay))); el.renderOrder = 61; el.frustumCulled = false; sahne.add(el);
    },
    boyut(a) { ortak.uPx.value = a.h / (innerHeight * MV.ctx.cizici.getPixelRatio()); },
    guncelle() { const dt = MV.ctx.dtGercek, t = simdi(); ortak.uT.value = t % 1000; if (!ip.acik && !tk.p && el.visible) el.visible = false; ipucuGuncelle(dt); for (let i = 0; i < PARMAK; i++) if (P[i].canli) P[i].guncelle(dt, t); else if (P[i].ag.visible) P[i].ag.visible = false; }
  });
})();
