/* Yer: KUMSAL. Turkuaz deniz + ağır köpüklü dalga, açık kum, kenarda palmiyeler, ufukta ada ve yelkenli, kumdan kale, önde kum tepecikleri.
   Sürpriz: ara sıra uzakta zıplayan gülen yunus / su fışkırtan minik balina. Toplam 5 çizim çağrısı. Sahibi: kumsal ajanı.
   Ölçüler ekranın dibinden (y0) ve uOy ile esner; ağlar ekran boyu değişince yeniden kurulur (kare içinde kurulum yok). */
(function () {
  'use strict';
  const PI = Math.PI, H = s => { const n = parseInt(s, 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const UFUK = 3.72, KIYI = 2.16, SU = 3.02; // ufuk çizgisi, kıyı, yunusun su yüzü (dipten)
  const MU = '2b1540';
  let AU = null, grup = null, alan = null, agUzak, agOrta, agOn, agEsya, agDeniz, sonW = 0, sonH = 0;
  const v4 = (a, b, c, d) => new THREE.Vector4(a || 0, b || 0, c || 0, d || 0), dizi = (n, f) => Array.from({ length: n }, f);
  const uo = { uTekne: { value: v4() } };

  /* ---------- eğri ve boyama yardımcıları ---------- */
  function egri(N, adim, acik) { // Hermite; n[2]=1: sivri köşe
    const r = [], m = N.length, son = acik ? m - 1 : m;
    for (let i = 0; i < son; i++) {
      const a = N[(i + m - 1) % m], b = N[i], c = N[(i + 1) % m], d = N[(i + 2) % m], sb = b[2] || (acik && i === 0), sc = c[2] || (acik && i === m - 2);
      const mb = sb ? [c[0] - b[0], c[1] - b[1]] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], mc = sc ? [c[0] - b[0], c[1] - b[1]] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
      for (let j = 0; j < adim; j++) { const t = j / adim, t2 = t * t, t3 = t2 * t, p = 2 * t3 - 3 * t2 + 1, q = t3 - 2 * t2 + t, s = -2 * t3 + 3 * t2, k = t3 - t2; r.push([p * b[0] + q * mb[0] + s * c[0] + k * mc[0], p * b[1] + q * mb[1] + s * c[1] + k * mc[1]]); }
    }
    if (acik) r.push(N[m - 1].slice(0, 2)); return r;
  }
  const elips = (x, y, a, b, n, don) => dizi(n || 20, (_, i) => { const q = i / (n || 20) * 2 * PI, X = Math.cos(q) * a, Y = Math.sin(q) * b, c = Math.cos(don || 0), s = Math.sin(don || 0); return [x + X * c - Y * s, y + X * s + Y * c]; });
  /* Ressam: önce mürekkep şeridi, sonra boya. e(x,y,i) → 4 sayı (köşenin hareket ağırlıkları) */
  function Ressam(zAdim) {
    const P = [], R = [], E = [], I = []; let z = 0; const o = { z: 0, e: () => [0, 0, 0, 0], d: p => p };
    const nok = (p, r, e) => { const q = o.d(p); P.push(q[0], q[1], zAdim ? z : o.z); R.push(r[0], r[1], r[2]); E.push(e[0], e[1], e[2], e[3]); return P.length / 3 - 1; };
    const dikme = K => { let A = 0; const n = K.length; for (let i = 0; i < n; i++) { const a = K[i], b = K[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const s = A > 0 ? 1 : -1;
      return K.map((p, i) => { const a = K[(i + n - 1) % n], b = K[(i + 1) % n]; let x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = b[0] - p[0], y2 = b[1] - p[1]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; let nx = y1 + y2, ny = -(x1 + x2); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const k = Math.min(1 / Math.max(.3, nx * y1 - ny * x1), 1.9); return [nx * k * s, ny * k * s]; }); };
    o.dolgu = (K, r1, r2, kon, mu, w) => { // r1 üst, r2 alt renk; w: köşe ağırlıkları (isteğe bağlı)
      const n = K.length, e = K.map((p, i) => o.e(p[0], p[1], w ? w[i] : 0)); let yu = -1e9, ya = 1e9; K.forEach(p => { yu = Math.max(yu, p[1]); ya = Math.min(ya, p[1]); }); r1 = typeof r1 === 'string' ? H(r1) : r1; r2 = r2 ? (typeof r2 === 'string' ? H(r2) : r2) : r1;
      if (kon) { z += zAdim; const D = dikme(K), m = H(mu || MU), a = K.map((p, i) => [nok(p, m, e[i]), nok([p[0] + D[i][0] * kon, p[1] + D[i][1] * kon], m, e[i])]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a[i][0], a[i][1], a[j][0], a[j][0], a[i][1], a[j][1]); } }
      z += zAdim; const t0 = K.map((p, i) => { const t = (p[1] - ya) / (yu - ya || 1); return nok(p, [0, 1, 2].map(j => r2[j] + (r1[j] - r2[j]) * t), e[i]); });
      THREE.ShapeUtils.triangulateShape(K.map(p => new THREE.Vector2(p[0], p[1])), []).forEach(f => I.push(t0[f[0]], t0[f[1]], t0[f[2]]));
    };
    o.cizgi = (K, kal, r, w, duz) => { z += zAdim; r = H(r); const n = K.length; let on = null; for (let i = 0; i < n; i++) { const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1), k = kal * (duz ? 1 : .25 + .75 * Math.sin(PI * t)) * .5, nx = -(b[1] - a[1]) / l * k, ny = (b[0] - a[0]) / l * k, e = o.e(K[i][0], K[i][1], w ? w[i] : 0); const c = [nok([K[i][0] + nx, K[i][1] + ny], r, e), nok([K[i][0] - nx, K[i][1] - ny], r, e)]; if (on) I.push(on[0], on[1], c[0], c[0], on[1], c[1]); on = c; } };
    o.serit = (A, B, c1, c2) => { z += zAdim; c1 = H(c1); c2 = H(c2); let on = null; for (let i = 0; i < A.length; i++) { const c = [nok(A[i], c1, o.e(A[i][0], A[i][1], 0)), nok(B[i], c2, o.e(B[i][0], B[i][1], 0))]; if (on) I.push(on[0], on[1], c[0], c[0], on[1], c[1]); on = c; } };
    o.geo = () => { const g = new THREE.BufferGeometry(); [['position', P, 3], ['aR', R, 3], ['aE', E, 4]].forEach(a => g.setAttribute(a[0], new THREE.Float32BufferAttribute(a[1], a[2]))); g.setIndex(I); return g; };
    return o;
  }

  /* ---------- gölgelendiriciler ---------- */
  const BASL = 'precision highp float; uniform vec4 uAlan; uniform float uT,uOy,uSevinc; uniform vec2 uKay; uniform vec3 uR[NR];\n';
  function gerec(v, f, ek, un) {
    const O = { }; ['uAlan', 'uT', 'uOy', 'uSevinc', 'uKay', 'uR', 'uDalga', 'uParmak', 'uGun'].forEach(k => { O[k] = AU[k]; }); Object.assign(O, un || {});
    const b = BASL.replace('NR', AU.uR.value.length); return new THREE.ShaderMaterial(Object.assign({ uniforms: O, vertexShader: b + v, fragmentShader: b + f, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }, ek));
  }
  const ag = (g, m, sira) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = sira; o.matrixAutoUpdate = false; grup.add(o); return o; };
  const YUZ = 'varying vec3 vR; void main(){ gl_FragColor=vec4(vR*mix(vec3(1.),uR[17],.85),1.); }';

  function deniz() {
    return ag(new THREE.PlaneGeometry(2, 2), gerec('varying vec2 vP; void main(){ float yu=uAlan.z+' + UFUK + '*uOy+uKay.y*.15; vP=vec2(position.x*(uAlan.x*.5+1.),mix(uAlan.z-1.,yu,uv.y)); vec4 q=projectionMatrix*viewMatrix*vec4(vP,0.,1.); gl_Position=vec4(q.xy,q.w*.9997,q.w); }', `
      varying vec2 vP; uniform vec4 uGun;
      const float HY=${UFUK}, KY=${KIYI};
      float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      vec3 dit(){ return vec3((fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.); }
      float badem(vec2 f,float l,float k,vec2 w){ float dx=abs(f.x-.5)/max(l,.001); if(dx>1.) return 0.; float h=k*(1.-dx*dx); return smoothstep(h+w.y,h-w.y,abs(f.y-.5))*smoothstep(0.,.25,h/max(w.y,1e-4)*.5); }
      void main(){
        float v=(vP.y-uAlan.z)/uOy, px=uAlan.y/1000./uOy; px=max(fwidth(v),1e-4); float x=vP.x-uKay.x*.35, xk=vP.x-uKay.x*.62, xu=vP.x-uKay.x*.15;
        float ky=KY+.09*sin(xk*.38+.8)+.045*sin(xk*.93+2.), d=clamp((HY-v)/(HY-KY),0.,1.2);
        /* üç dalga: ufka yakın doğar, ağır ağır gelir, kuma yayılır, geri çekilir */
        float E=ky+.05, kopuk=0., golge=0., sirt=0., ince=0., yas=0.;
        for(int i=0;i<3;i++){
          float fi=float(i), t=fract(uT/19.+fi/3.), s=clamp(t/.76,0.,1.), g=clamp((t-.76)/.24,0.,1.), es=s*s*(3.-2.*s); es=mix(es,s*s,.35); float gs=g*g*(3.-2.*g);
          float L=mix(mix(HY-.24,ky-.25,es),ky+.05,gs), am=(.008+.052*es)*(1.-gs); float kx=mix(2.4,1.,es);
          L+=am*(sin(xk*.85*kx+fi*2.1)+.55*sin(xk*1.9*kx+fi*4.+uT*.22)+.25*sin(xk*4.1*kx-uT*.3+fi));
          E=min(E,L);
          float a=smoothstep(0.,.12,t)*(1.-smoothstep(.25,.95,g)), q=v-L;
          float dl=abs(sin(xk*1.55*kx+fi*1.7+.3*sin(xk*.7)+uT*.05)), dl2=abs(sin(xk*2.7*kx+fi*3.1-uT*.04));
          float th=(.010+.135*es*es)*(.42+.40*dl+.18*dl2)*(1.+.5*gs);
          float m=smoothstep(-px,px,q)*smoothstep(th+px,th-px,q); kopuk=max(kopuk,m*a);
          float t2=th+.030+.06*es; float m2=smoothstep(px*1.2,0.,abs(q-t2)-(.004+.012*es*dl)); ince=max(ince,m2*a*.75);
          golge=max(golge,smoothstep(-.050-.02*es,-.004,q)*smoothstep(px,-px,q)*a*es);
          sirt=max(sirt,smoothstep(.34*es+.05,0.,q)*step(0.,q)*a*(1.-gs*.6)*es);
        }
        /* deniz */
        vec3 c=mix(vec3(.13,.66,.87),vec3(.22,.79,.90),smoothstep(0.,.30,d)); c=mix(c,vec3(.44,.90,.90),smoothstep(.22,.66,d)); c=mix(c,vec3(.72,.97,.92),smoothstep(.62,1.02,d));
        c=mix(c,uR[2],.42*exp(-d*13.)); c=mix(c,vec3(.80,.99,.95),sirt*.55);
        float q=log(HY+.09-min(v,HY))*5.2, wq=5.2/(HY+.09-min(v,HY-.001))*px, sr=floor(q), dc=exp((sr+.5)/5.2)-.09, cw=.55+1.35*dc, X=x/cw+hs(vec2(sr,3.))*9.+uT*.018*(hs(vec2(sr,8.))-.5), id=floor(X); float h1=hs(vec2(id,sr)+41.);
        float pr=badem(vec2(fract(X),fract(q)),(.16+.26*hs(vec2(id,sr)+7.))*(.55+.45*sin(uT*(.5+.5*h1)+h1*40.)),.15,vec2(0.,wq))*step(.40,h1);
        c=mix(c,h1>.72?mix(c,vec3(.10,.62,.82),.35):vec3(.93,1.,.98),pr*(h1>.72?1.:.62)*(1.-smoothstep(.80,1.,d)));
        float gx=(vP.x-uGun.x)/(1.1+2.*d); c+=vec3(.16,.13,.04)*exp(-gx*gx)*uGun.z*(1.-d*.6);
        /* kum */
        float ka=clamp((ky-v)/2.2,0.,1.); vec3 k=mix(vec3(1.,.95,.79),vec3(1.,.885,.645),ka);
        float isl=ky-.285+.03*sin(xk*1.3+1.)+.016*sin(xk*3.1), wt=smoothstep(isl-.035,isl+.02,v); k=mix(k,vec3(.90,.765,.56),wt*.62); k=mix(k,vec3(.80,.93,.90),wt*smoothstep(isl,ky,v)*.35);
        vec2 kn=vec2(xk,v)*vec2(3.1,5.2); kn.x+=.5*mod(floor(kn.y),2.); vec2 kc=floor(kn), kf=fract(kn)-.5-vec2(hs(kc+3.)-.5,hs(kc+9.)-.5)*.6; float hk=hs(kc+17.); kf/=vec2(3.1,5.2); float rr=.010+.016*hk;
        float bn=smoothstep(rr+px,rr-px,length(kf*vec2(.8,1.15)))*step(.52,hk)*(1.-wt); k=mix(k,hk>.86?vec3(1.,.97,.87):vec3(.88,.70,.45),bn*(hk>.86?.9:.42));
        float rq=v*3.1+.10*sin(xk*1.4)+.05*sin(xk*3.+1.), rs=floor(rq), rX=xk*.55+hs(vec2(rs,5.))*9., ri=floor(rX), rh=hs(vec2(ri,rs)+77.);
        k=mix(k,vec3(.90,.72,.46),badem(vec2(fract(rX),fract(rq)),.20+.24*rh,.055,vec2(0.,px*3.1))*step(.46,rh)*(1.-wt)*.60);
        float su=smoothstep(-px,px,v-E); k=mix(k,vec3(.79,.60,.42),golge*.55*(1.-su)); c=mix(c,vec3(.16,.62,.72),golge*.45);
        c=mix(k,c,su);
        c=mix(c,vec3(1.),ince*su*.8); c=mix(c,vec3(1.),kopuk);
        c*=mix(vec3(1.),uR[17],.85); gl_FragColor=vec4(c+dit(),1.);
      }`), -98);
  }

  /* ---------- ufukta: adalar ve yelkenli ---------- */
  const uzakG = () => gerec('attribute vec3 aR; attribute vec4 aE; varying vec3 vR; uniform vec4 uTekne; void main(){ vec2 p=position.xy; if(position.z>.5){ float a=uTekne.z, c=cos(a), s=sin(a); p=mat2(c,s,-s,c)*p*uTekne.w+uTekne.xy; } p+=uKay*vec2(.18,.15); p.y+=aE.x*.05*sin(uT*1.1+p.x); vR=aR; vec4 q=projectionMatrix*viewMatrix*vec4(p,0.,1.); gl_Position=vec4(q.xy,q.w*.9997,q.w); }', YUZ, null, { uTekne: uo.uTekne });
  function* uzakAg(a, oy, ol) {
    const r = Ressam(0), hy = a.y0 + UFUK * oy, I1 = '5fa7b8', k = .022;
    const ada = (x, s, r1, r2, yon) => { const D = L => L.map(p => [x + p[0] * s * yon, hy + p[1] * s, p[2]]);
      r.dolgu(egri(D([[-1.5, -.05, 1], [-1.18, .17], [-.72, .40], [-.22, .72], [.18, .78], [.55, .46], [.95, .25], [1.45, .10], [1.75, -.05, 1]]), 7), r1, r2, k, I1);
      r.dolgu(egri(D([[-1.5, -.05, 1], [-1.18, .17], [-.72, .40], [-.22, .72], [-.42, .42], [-.80, .16], [-1.05, -.05, 1]]), 6), 'c9f0d2', 'b4e6cc');
      r.dolgu(egri(D([[-1.72, -.07], [-1.3, .045], [0, .07], [1.5, .05], [1.98, -.06], [.2, -.11]]), 6), 'fff0c9', 'f7dca6', k * .7, I1);
      r.cizgi(egri(D([[-1.98, -.10], [-.8, -.155], [.6, -.15], [2.2, -.095]]), 6, 1), .04 * s, 'ffffff'); };
    ada(-a.w * .235, .80 * ol, 'a5e0c0', '86cfc2', 1); ada(a.w * .335, .52 * ol, 'b4e3d6', '9ad6d2', -1);
    // adadaki minik palmiye
    const px = -a.w * .235 + .62 * ol, py = hy + .26 * ol; r.cizgi([[px, py], [px + .05 * ol, py + .22 * ol], [px + .13 * ol, py + .42 * ol]], .065 * ol, 'a98a86', null, 1); r.e = (x, y, w) => [w, 0, 0, 0];
    for (const q of [2.75, .35, 2.1, 1.0, 3.5, -.35]) { const c = [px + .13 * ol, py + .42 * ol], L = .33 * ol, dx = Math.cos(q), dy = Math.sin(q); r.dolgu(egri([[c[0], c[1], 1], [c[0] + dx * L * .5, c[1] + dy * L * .45 + .07 * ol], [c[0] + dx * L, c[1] + dy * L * .7 - .08 * ol, 1], [c[0] + dx * L * .5, c[1] + dy * L * .4 - .005 * ol]], 5), '78cfa0', '5cbb98', 0, 0, null); }
    r.e = () => [0, 0, 0, 0];
    return r.geo();
  }

  /* ---------- 3B süsler: palmiyeler, kumdan kale, kova, yelkenli (tek ağ + mürekkebi) · önde kabuklar ve deniz yıldızları (tek ağ + mürekkebi) ----------
     Köşe renkleri + oyunun boyası. aO = (tür, ağırlık, sıra, ek): 1 palmiye gövdesi · 2 palmiye yaprağı · 3 yelkenli · 4 flama · 5 deniz yıldızı; hareketi yaylar (JS) ve KANCA yapar.
     uv.x: 1 kum, 2 yaprak (uv.y: ortadan kenara), 3 gövde, 10+x yıldızın yüzü (uv = 10+x, y) */
  const V = (x, y, z) => new THREE.Vector3(x, y, z), MK = [];
  const u3 = { uTk: uo.uTekne, uZ: { value: 0 }, uGv: { value: new THREE.Vector2() }, uTac: { value: v4() }, uYp: { value: dizi(18, () => new THREE.Vector3()) }, uYy: { value: dizi(2, () => v4()) }, uYh: { value: dizi(2, () => v4(0, 0, 0, 0)) } };
  const KANCA_B = 'attribute vec4 aO; uniform float uZ; uniform vec2 uGv; uniform vec4 uTac,uTk,uYy[2],uYh[2]; uniform vec3 uYp[18]; vec2 dn2(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }\n';
  const KANCA = `{ vec3 q=transformed; int n=int(aO.z+.5);
      if(aO.x>.5){
        if(aO.x<1.5) q.x+=(n==0?uGv.x:uGv.y)*aO.y*aO.y;
        else if(aO.x<2.5){ vec2 o=n<9?uTac.xy:uTac.zw; vec3 y=uYp[n]; q.xy=o+dn2(q.xy-o,y.x+y.y*aO.y*aO.y); q.z+=y.z*aO.y*aO.y; q.x+=n<9?uGv.x:uGv.y; }
        else if(aO.x<3.5){ float c=cos(uTk.w), s=sin(uTk.w); q.xz=vec2(c*q.x+s*q.z,-s*q.x+c*q.z); q.xy=dn2(q.xy,uTk.z)+uTk.xy; }
        else if(aO.x<4.5){ float w=aO.y, f=uZ*4.4-w*4.6; q.z+=w*.20*sin(f); q.y+=w*(.055*sin(f+1.1)-.05*w); q.x-=w*.05*(1.+sin(f)); }
        else { vec4 y=uYy[n], h=uYh[n]; vec2 b=(q.xy-y.xy); float r=length(b), a=atan(b.y,b.x); b=dn2(b,h.x+h.w*r*sin(a*3.+1.)); b*=vec2(1.-h.y*.5,1.+h.y); q.xy=b+y.xy+vec2(0.,h.z); }
      } transformed=q; }
      `;
  function kanca(m, ad) { const e = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = s => { e(s); Object.assign(s.uniforms, u3); s.vertexShader = s.vertexShader.replace(/void main\(\)\s*\{/, KANCA_B + 'void main(){').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + KANCA); }; m.customProgramCacheKey = () => k() + ad; return m; }
  function Yigin(on) { // on: öndeki parçalar (y ekranın dibinden)
     // parçaları tek geometride toplar; her parça kendi boyuna göre çizgi kalınlığı alır (dn)
    const L = [], o = {}; o.koy = (g, renk, ek) => { ek = ek || {}; if (ek.m) g.applyMatrix4(ek.m); if (!g.attributes.normal) g.computeVertexNormals(); MV.yumusakN(g); L.push([g, renk, ek]); return g; };
    o.geo = function* () { let n = 0, m = 0; L.forEach(a => { n += a[0].attributes.position.count; m += a[0].index.count; }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), D = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), O = new Float32Array(n * 4), I = new Uint32Array(m), c = new THREE.Color(); let b = 0, q = 0, sy = 0;
      for (const [g, renk, ek] of L) { const A = g.attributes, k = A.position.count; P.set(A.position.array, b * 3); N.set(A.normal.array, b * 3); D.set(A.dn.array, b * 3); if (ek.ince) for (let i = b * 3; i < (b + k) * 3; i++) D[i] *= ek.ince;
        for (let i = 0; i < k; i++) { if (A.color) C.set([A.color.getX(i), A.color.getY(i), A.color.getZ(i)], (b + i) * 3); else { const r = typeof renk === 'function' ? renk(A.position.getX(i), A.position.getY(i), A.position.getZ(i)) : renk; c.set(typeof r === 'string' ? '#' + r : r); C.set([c.r, c.g, c.b], (b + i) * 3); }
          const h = ek.o || [0, 0, 0, 0]; O.set([h[0], A.aA ? A.aA.getX(i) : h[1], h[2], h[3]], (b + i) * 4); const u = ek.uv || [0, 0]; U.set(ek.uvli ? [A.uv.getX(i), A.uv.getY(i)] : u, (b + i) * 2); }
        for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + b; b += k; g.dispose(); if (++sy % 8 === 0) yield; }
      /* kameradan hiç görünmeyecek yüzler atılır: boyada arkaya, mürekkepte (ters kabuk) öne bakanlar */
      const B = [[], []], cz = MV.alan.h / 2 / Math.tan(PI / 12), pay = [.22, .22, .34, .85, .6, .3]; for (let i = 0; i < m; i += 3) { if (i % 6000 === 5997) yield; const a = I[i] * 3, b = I[i + 1] * 3, e = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[a], vy = P[e + 1] - P[a + 1], vz = P[e + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue;
        const t = O[I[i] * 4], gx = t === 3 ? 0 : -P[a], gy = t === 3 ? 0 : on ? 0 : -P[a + 1], k = (nx * gx + ny * gy + nz * cz) / l / Math.hypot(gx, gy, cz); if (k > -pay[t]) B[0].push(I[i], I[i + 1], I[i + 2]); if (k < pay[t]) B[1].push(I[i], I[i + 1], I[i + 2]); }
      yield; const Z = [['position', P, 3], ['normal', N, 3], ['dn', D, 3], ['color', C, 3], ['uv', U, 2], ['aO', O, 4]].map(a => [a[0], new THREE.BufferAttribute(a[1], a[2])]); return B.map(J => { const g = new THREE.BufferGeometry(); Z.forEach(a => g.setAttribute(a[0], a[1])); g.setIndex(J); return g; }); }; return o;
  }
  const kari = (a, b) => { const A = new THREE.Color('#' + a), B = new THREE.Color('#' + b); return t => A.clone().lerp(B, MV.kis(t, 0, 1)); };
  const yer3 = (x, y, z, s, rx, ry, rz) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), Array.isArray(s) ? V(s[0], s[1], s[2]) : V(s, s, s));
  /* yastık: düz bir çerçeveyi şişkin, kapalı cisme çevirir (deniz yıldızı, yelken, flama, kürek…) */
  function yastik(K, h, S, arka) { const n = K.length, P = [], I = [], HL = S || (MV.pc ? [1, .86, .55] : [1, .75]); let cx = 0, cy = 0, A = 0; K.forEach((p, i) => { cx += p[0]; cy += p[1]; const q = K[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }); cx /= n; cy /= n; if (A < 0) K = K.slice().reverse(); const no = [];
    for (const yon of [1, -1]) { const hh = yon > 0 ? h : h * (arka === undefined ? .8 : arka), R = []; HL.forEach((s, j) => { if (j === 0 && yon < 0) { R.push(no[0]); return; } R.push(K.map(p => { P.push(cx + (p[0] - cx) * s, cy + (p[1] - cy) * s, yon * hh * Math.sqrt(1 - s * s)); return P.length / 3 - 1; })); }); if (yon > 0) no.push(R[0]); P.push(cx, cy, yon * hh); const m = P.length / 3 - 1;
      for (let j = 0; j < R.length; j++) for (let i = 0; i < n; i++) { const a = R[j][i], b = R[j][(i + 1) % n], T = j < R.length - 1 ? [a, b, R[j + 1][i], R[j + 1][i], b, R[j + 1][(i + 1) % n]] : [a, b, m]; for (let k = 0; k < T.length; k += 3) yon > 0 ? I.push(T[k], T[k + 1], T[k + 2]) : I.push(T[k], T[k + 2], T[k + 1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  const torna = (N, d) => { const g = new THREE.LatheGeometry(N.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), d); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
  const boru = (N, r, d, n) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(N.map(p => V(p[0], p[1], p[2] || 0))), n || 8, r, d || 6); g.deleteAttribute('uv'); return g; };
  const kure = (a, b) => { const g = new THREE.SphereGeometry(1, a || 14, b || 9); g.rotateX(PI / 2); g.deleteAttribute('uv'); return g; };

  function* palmiyeYap(Y, no, kx, ky, tx, ty, s, bel, TAC, zz) {
    const cok = MV.pc, N = cok ? 10 : 8, D = cok ? 14 : 7, B = t => V(kx + (tx - kx) * (t * .55 + t * t * .45) + Math.sin(PI * t) * bel, ky + (ty - ky) * t, zz), en = t => (.235 - .115 * t + .11 * Math.pow(1 - t, 6)) * s;
    const P = [], W = [], I = [], C = [], ca = kari('f9d8a4', 'dfa368'), cb = new THREE.Color('#b9794f'), sat = []; for (let i = 0; i < N; i++) for (const e of [[0, .86, 1], [.10, .97, 0], [.82, 1.13, 0], [.985, .98, 0]]) sat.push([(i + e[0]) / N, e[1], e[2]]);
    sat.forEach((q, j) => { const t = q[0], b = B(t), v = B(Math.min(1, t + .02)).sub(B(Math.max(0, t - .02))).normalize(), r = en(t) * q[1]; for (let i = 0; i <= D; i++) { const a = i / D * 2 * PI, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(b.x + x * v.y, b.y - x * v.x - .05 * s * Math.sin(a), b.z + z); W.push(t); const k = q[2] ? cb : ca(1 - t * .7 + .1 * (j % 4 === 2 ? -1 : 1)); C.push(k.r, k.g, k.b); if (j && i) { const c = j * (D + 1) + i, d = c - D - 1; I.push(d - 1, c - 1, d, d, c - 1, c); } } });
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); Y.koy(g, null, { o: [1, 0, no, 0], uv: [3, 0] });
    yield; for (let k = 0; k < TAC.length; k++) { const y = TAC[k], [a0, yon, bL, arka] = y, L = bL * 1.08 * s, G0 = .36 * s, n = 6, M = 24, S = []; let x = tx, yy = ty, q = a0; for (let i = 0; i <= M; i++) { S.push([x, yy, q]); q -= yon * (.40 + 1.25 * i / M) * 1.55 / M; x += Math.cos(q) * L / M; yy += Math.sin(q) * L / M; }
      const nk = t => { const i = Math.min(M - 1e-6, Math.max(0, t) * M), j = Math.floor(i), f = i - j, a = S[j], b = S[Math.min(M, j + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
      const R = [[0, 0, .05], [.05, .05, .10]]; for (let i = 0; i < n; i++) { const t0 = .08 + .78 * i / n, dt = .78 / n, G = Math.pow(Math.sin(PI * Math.min(.97, .24 + (t0 + dt) * .77)), .8); R.push([t0 + .02, t0 + .025, .50 * G]); if (cok) R.push([t0 + dt * .55, t0 + dt * .62, .90 * G]); R.push([t0 + dt * .9, t0 + dt * 1.30, G]); } R.push([.93, .945, .20], [1, 1, .012]);
      const P = [], U = [], W = [], C = [], I = [], c1 = kari(arka ? '3aa57c' : '55c579', arka ? '52bb80' : '9be87c'), zb = zz + (arka ? -.20 : .10) * s, ze = (arka ? -.25 : .55) * s; let sol = 0;
      const nokta = (t, w, kalk, uy) => { const p = nk(t), sq = Math.sin(p[2]), cq = Math.cos(p[2]), Wz = -yon * .62, Nx = sq * Wz, Ny = -cq * Wz, Nz = .78; P.push(p[0] - sq * .78 * w + Nx * kalk, p[1] + cq * .78 * w + Ny * kalk, zb + ze * t * t + Wz * w + Nz * kalk); U.push(2, uy); W.push(t); const c = c1(t * .8 + .1); C.push(c.r, c.g, c.b); return P.length / 3 - 1; };
      for (const yan of [1, -1]) { let on = null; for (const r of R) { const w = r[2] * G0, a = [nokta(r[0], 0, .075 * s * (1 - r[0]) + .006, 0), nokta(r[1], w * yan, -.34 * w, 1), nokta(r[0], 0, -.030 * s, 0)]; if (on) for (const [i, j] of [[0, 1], [1, 2]]) { const A = [on[i], a[i], on[j], on[j], a[i], a[j]]; for (let h = 0; h < 6; h += 3) yan > 0 ? I.push(A[h], A[h + 1], A[h + 2]) : I.push(A[h], A[h + 2], A[h + 1]); } on = a; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aA', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); Y.koy(g, null, { o: [2, 0, no * 9 + k, 0], uvli: 1 }); yield; }
    Y.koy(kure(12, 8), '7fd873', { m: yer3(tx, ty - .02 * s, zz + .10 * s, [.17 * s, .13 * s, .17 * s]), o: [2, 0, no * 9, 0] });
  }
  const KUM = [1, 0], KU = 'ffdf9f';
  function* ortaAg(a, oy, ol) {
    const Y = Yigin(), cok = MV.pc, d = cok ? 26 : 13;
    /* taç, gökkuşağının dışında kalan üst köşeye oturur. [açı, yan, boy, arkada mı]; arkadakiler önce */
    const TAC = [[1.95, -1, 1.45, 1], [1.10, 1, 1.45, 1], [3.35, -1, 1.30, 1], [-.22, 1, 1.30, 1], [2.85, -1, 1.58, 0], [.30, 1, 1.58, 0], [2.32, -1, 1.62, 0], [.80, 1, 1.62, 0], [1.50, 1, 1.30, 0]];
    const K = AU.uKus.value, Rx = K.z * AU.uKusB.value, yay = x => K.y + K.z * Math.sqrt(Math.max(0, 1 - x * x / (Rx * Rx))), ust = (MV.guvenli ? MV.guvenli.ust : a.y1) - 2.35 * ol, W = a.w / 2;
    const ty1 = Math.min(ust, Math.max(a.y0 + 7.8, yay(W - 1.55 * ol) + .55 * ol)), ty2 = Math.min(ust - .4, Math.max(a.y0 + 6.7, yay(W - 1.2 * ol) + .15 * ol)), kum = a.y0 + 1.72 * oy, x1 = -W + .42 * ol, x2 = W - .02 * ol;
    u3.uTac.value.set(x1, ty1, x2, ty2); yield* palmiyeYap(Y, 0, -W + .30 * ol, kum + .10, x1, ty1, ol, -.42 * ol, TAC, 0); yield* palmiyeYap(Y, 1, W - .52 * ol, kum + .24, x2, ty2, ol * .92, -.34 * ol, TAC, 0);
    const tumsek = (x, y, g, h) => Y.koy(kure(22, 4), KU, { m: yer3(x, y, .1, [g, h, .5]), uv: KUM }); tumsek(-W + .28 * ol, kum + .02, 1.05 * ol, .30 * ol); tumsek(W - .45 * ol, kum + .16, .95 * ol, .28 * ol);
    /* kumdan kale: ortadaki ile sağdaki yavrunun arasında */
    const kx = Math.min(a.w * .182, 3.6), s = Math.min(1, a.w / 14) * .92, ky = a.y0 + 1.40 * oy, kule = (x, z, g, h, n) => { const M = yer3(kx + x * s, ky, z * s, s, .20, 0, 0); Y.koy(torna([[0, -.02], [g * 1.10, -.02], [g * 1.02, h * .45], [g * .96, h * .97], [g * 1.16, h * 1.0], [g * 1.18, h + .15], [g * 1.06, h + .17], [g * .86, h + .17], [g * .84, h + .06], [0, h + .06]], d), KU, { m: M, uv: KUM });
      for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 * PI + PI / 2, b = new THREE.BoxGeometry(g * 2.4 / n * 1.35, .15, .10, 1, 1, 1); b.deleteAttribute('uv'); Y.koy(b, 'ffebb8', { m: M.clone().multiply(yer3(Math.cos(q) * g * 1.02, h + .22, Math.sin(q) * g * 1.02, 1, 0, PI / 2 - q, 0)), uv: KUM }); } };
    yield; kule(0, -.12, .42, .96, 9); yield; kule(-.64, .10, .27, .60, 7); yield; kule(.64, .10, .27, .56, 7); yield;
    const duv = new THREE.BoxGeometry(1.0, .40, .22); duv.deleteAttribute('uv'); Y.koy(duv, 'ffdf9e', { m: yer3(kx, ky + .16 * s, .18 * s, s, .20), uv: KUM });
    const delik = (x, y, z, K, r) => Y.koy(yastik(K, .02), r || '9a5a48', { m: yer3(kx + x * s, ky + y * s, z * s, s, .20) }); delik(0, .02, .36, egri([[-.15, -.02, 1], [-.15, .22], [0, .40], [.15, .22], [.15, -.02, 1]], 4)); delik(0, .66, .30, elips(0, 0, .075, .10, 12)); delik(-.64, .36, .40, elips(0, 0, .05, .075, 10)); delik(.64, .33, .40, elips(0, 0, .05, .075, 10));
    Y.koy(boru([[0, .9], [0, 1.72]], .026, 6, 2), 'b98058', { m: yer3(kx, ky + .04 * s, -.05, s) });
    { const K = [], M = 8; for (let i = 0; i <= M; i++) K.push([i / M * .56, .13 + .02 * Math.sin(i)]); const P = [], I = [], A = []; for (let i = 0; i <= M; i++) { const t = i / M, y = 1.70 - .16 * t, h = .17 * (1 - t * .92); for (const z of [.014, -.014]) for (const e of [1, 0, -1]) { P.push(.02 + t * .60, y + e * h, z); A.push(t); } if (i) { const b = i * 6, c = b - 6; for (const [m, n, f] of [[0, 1, 1], [1, 2, 1], [3, 4, -1], [4, 5, -1], [3, 0, 1], [2, 5, 1]]) f > 0 ? I.push(c + m, c + n, b + m, b + m, c + n, b + n) : I.push(c + m, b + m, c + n, b + m, b + n, c + n); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); Y.koy(g, 'c493ff', { m: yer3(kx, ky + .04 * s, -.05, s), o: [4, 0, 0, 0] }); }
    Y.koy(kure(24, 4), KU, { m: yer3(kx, ky - .04, .1, [1.22 * s, .17 * s, .55 * s]), uv: KUM });
    yield; /* kova ve kürek: soldaki ile ortadaki yavrunun arasında */
    const bs = s * .86, F = yer3(-Math.min(a.w * .175, 3.3), a.y0 + 1.30 * oy, .1, bs, .24, 0, -.05), kv = (g, r, m, uv) => Y.koy(g, r, { m: m ? F.clone().multiply(m) : F, uv });
    kv(torna([[0, 0], [.32, 0], [.35, .04], [.43, .60], [.49, .60], [.52, .64], [.49, .69], [.42, .69], [.40, .60], [0, .58]], d), (x, y) => y > a.y0 + 1.30 * oy + .57 * bs ? 'b9c8ff' : '8299fa'); kv(boru([[-.47, .64], [-.40, .92, .06], [0, 1.12, .12], [.40, .92, .06], [.47, .64]], .035, 5, 9), 'fff3c4');
    kv(yastik(dizi(10, (_, i) => { const q = PI / 2 + i * PI / 5, l = i % 2 ? .085 : .17; return [Math.cos(q) * l, Math.sin(q) * l]; }), .05), 'ffffff', yer3(0, .30, .385, 1, -.12)); kv(kure(10, 5), KU, yer3(0, .60, 0, [.38, .20, .38]), KUM);
    kv(boru([[.66, -.02], [.90, .72]], .045, 7, 2), 'ffd76a', yer3(0, 0, .05, 1)); kv(yastik(egri([[.80, .72, 1], [.74, .98], [.95, 1.14], [1.16, .90], [1.00, .64, 1]], 5), .07), 'ffc64f', yer3(0, 0, .05, 1)); kv(kure(20, 4), KU, yer3(.12, -.05, .02, [.96, .13, .45]), KUM);
    yield; /* yelkenli (ortak eksende kurulur, KANCA taşır) */
    const T = { o: [3, 0, 0, 0], ince: .5 }, ts = .74 * ol, tk = (g, r, m, tur) => { if (tur) { const P = g.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push(tur, P.getY(i)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); } return Y.koy(g, r, Object.assign({ uvli: tur, m: yer3(0, 0, 0, ts).multiply(m || new THREE.Matrix4()) }, T)); };
    tk(yastik(egri([[-.74, .24, 1], [-.30, .19], [.20, .19], [.86, .30, 1], [.66, -.02], [.44, -.13], [-.40, -.13], [-.62, -.04]], 4), .26, (MV.pc ? [1, .93, .75, .4] : [1, .88, .5])), 'ffffff', null, 5);
    tk(boru([[0, .15], [0, 1.45]], .028, 6, 2), 'c98f63'); tk(yastik(egri([[.05, .30, 1], [.09, .8], [.02, 1.40, 1], [.52, .88], [.72, .31, 1]], 4), .12, null, -.5), 'ffffff', null, 6); tk(yastik(egri([[-.05, .32, 1], [-.04, 1.18, 1], [-.28, .74], [-.54, .34, 1]], 4), .10, null, -.5), 'ffe07a');
    yield; return yield* Y.geo();
  }
  function* onEsyaAg(a, F1, F2, W, dar) {
    const Y = Yigin(true), kabuk = (x, y, s, don, r1, r2) => { const n = 7, D = MV.pc ? 6 : 4, P = [], C = [], I = [], a1 = kari(r2, r1), be = new THREE.Color('#ffffff'), R = MV.pc ? [.12, .38, .66, .88, 1] : [.14, .55, .88, 1], T = n * D, RL = R.length; // yelpaze: oluklu kubbe
        for (const on of [1, 0]) { const b = P.length / 3; for (let j = 0; j < R.length; j++) for (let i = 0; i <= T; i++) { const q = PI * (1.06 - 1.12 * i / T), v = Math.cos((i / D) * 2 * PI), r = R[j] * .52 * (1 - (j > 2 ? .06 : .03) * v * (R[j])), u = R[j]; P.push(Math.cos(q) * r, Math.sin(q) * r * .98 - .20, on ? .30 * Math.sin(PI * Math.min(1, .16 + u * .80)) * (.55 + .45 * Math.sin(PI * i / T)) - .028 * v * u : -.10); const c = a1(u).lerp(be, .28 * Math.max(0, -v) + (j === RL - 2 ? .15 : 0)); C.push(c.r, c.g, c.b); if (i && j) { if (!on && j > 1) continue; const m = b + (on ? j : RL - 1) * (T + 1) + i, k = b + (j - 1) * (T + 1) + i; on ? I.push(k - 1, k, m - 1, m - 1, k, m) : I.push(k - 1, m - 1, k, m - 1, m, k); } } }
        const u = R.length * (T + 1); for (let i = 1; i <= T; i++) { const k = (R.length - 1) * (T + 1) + i; I.push(k - 1, k, k - 1 + u, k - 1 + u, k, k + u); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const M = yer3(x, y, 0, s, -.25, 0, don); Y.koy(g, null, { m: M }); Y.koy(yastik(egri([[-.24, -.16], [-.27, -.30], [0, -.27], [.27, -.30], [.24, -.16], [0, -.10]], 4), .12), r2, { m: M.clone() }); };
    const burgu = (x, y, s, don, r1, r2) => { const c = kari(r1, r2), n = MV.pc ? 40 : 24, g = MV.supur(n, MV.pc ? 14 : 7, t => V(-.42 + .92 * t, .02 * Math.sin(t * 6), 0), t => .29 * Math.pow(1 - t, .8) * (1 + .14 * Math.sin(t * 27)) * Math.min(1, .3 + t * 9) + .012, t => .29 * Math.pow(1 - t, .8) * (1 + .14 * Math.sin(t * 27)) * Math.min(1, .3 + t * 9) + .012, () => ({ x: V(0, 0, 1), y: V(.25, .97, 0) })); g.deleteAttribute('uv'); const P = g.attributes.position; const C = []; for (let i = 0; i < P.count; i++) { const k = c(.5 + .5 * Math.sin((P.getX(i) + .42) / .92 * 27 + 1.2)); C.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const M = yer3(x, y, 0, s, .1, -.35, don); Y.koy(g, null, { m: M }); };
    const yildiz = (no, x, y, s, don, renk) => { const K = []; for (let i = 0; i < 5; i++) { const q = PI / 2 + i * 2 * PI / 5; K.push([Math.cos(q - .24) * .50, Math.sin(q - .24) * .50], [Math.cos(q) * .565, Math.sin(q) * .565], [Math.cos(q + .24) * .50, Math.sin(q + .24) * .50], [Math.cos(q + PI / 5) * .29, Math.sin(q + PI / 5) * .29]); }
      const g = yastik(egri(K, MV.pc ? 4 : 3), .20, MV.pc ? [1, .93, .74, .45] : [1, .86, .5], .3), P = g.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push(10 + P.getX(i), P.getY(i)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); Y.koy(g, renk, { m: yer3(x, y, .12, s, -.10, 0, don), o: [5, 0, no, 0], uvli: 1 }); u3.uYy.value[no].set(x, y, 0, 0); };
    kabuk(-W * .335, F1(-W * .335) - .03, .50, .20, 'ffd3ea', 'f58fc4'); yield; yildiz(0, W * .475, F1(W * .475) + .02, .74, -.16, 'ff9d97'); yield; yildiz(1, -W * .815, F2(-W * .815) + .04, .62, .22, 'd3a0f8'); yield;
    kabuk(W * .885, F2(W * .885) + .02, .48, -.24, 'e6deff', 'a996f3'); yield; burgu(W * .125, F2(W * .125) + .03, .50, .10, 'fff0f4', 'eab4dc'); if (!dar) kabuk(-W * .225, F2(-W * .225) - .02, .32, -.12, 'fff6df', 'f2bf8a');
    yield; return yield* Y.geo();
  }
  const YDESEN = `
    if(vU.x>.5&&vU.x<1.5){ float s=gr(p.xy*34.+p.z*21.); c*=mix(.93,1.03,s); c=mix(c,R(214.,158.,98.),(1.-ks(.10,gr(p.xy*17.+p.z*9.+40.)))*.55); isl=.08; }
    else if(vU.x<2.5&&vU.x>1.5){ float k=vU.y; c=mix(c,doy(c,1.1)*.80,ks(.62,k)*.55); c=mix(c,R(214.,248.,150.),(1.-ks(.085,k))*.85); isl=.35; }
    else if(vU.x<3.5&&vU.x>2.5){ isl=.12; }
    else if(vU.x<5.5&&vU.x>4.5){ c=mix(c,R(255.,140.,168.),ks(.045,vU.y)*(1.-ks(.115,vU.y))); isl=.4; } else if(vU.x<6.5&&vU.x>5.5){ c=mix(c,R(150.,186.,255.),ks(.56,vU.y)*(1.-ks(.80,vU.y))); }
    else if(vU.x>8.){ vec2 q=vec2(vU.x-10.,vU.y); vec3 a=c; isl=.55; float r=length(q), an=atan(q.x,q.y), ku=abs(mod(an+.6283,1.2566)-.6283)*r; // yüz + kollarda benekler
      c=mix(c,min(c*1.25+.10,1.),(1.-ks(.030,length(vec2(ku,fract(r*9.)/9.-.055))))*step(.30,r)*step(r,.53)*.9);
      q=(q-vec2(0.,.012))/1.22; vec2 e=vec2(abs(q.x)-.105,q.y-.035); float gk=uKir; float g=length(e/vec2(.050,mix(.068,.012,gk))); float mu=1.-ks(1.,g); float gulen=(1.-ks(.017,abs(length(e+vec2(0.,.028))-.050)))*step(-.028,e.y); mu=mix(mu,gulen,step(.5,uSev)*(1.-step(.5,gk))); isl*=smoothstep(.15,.25,length(q-vec2(0.,.01)));
      c=mix(c,R(255.,120.,150.),(1.-ks(1.,length((vec2(abs(q.x)-.190,q.y+.035))/vec2(.045,.030))))*.75);
      vec2 m=q-vec2(0.,-.045); float ag=length(m/vec2(.072,.085)); float ic=(1.-ks(1.,ag))*step(m.y,0.)*uSev; float ci=(1.-ks(.013,abs(length(m)-.062)))*step(m.y,-.012); c=mix(c,R(43.,21.,64.),max(mu,ci*(1.-uSev))); c=mix(c,R(150.,40.,80.),ic); c=mix(c,R(255.,130.,150.),ic*(1.-ks(.045,length(m-vec2(0.,-.075)))));
      c=mix(c,vec3(1.),(1.-ks(.018,length(e-vec2(.014,.024))))*(1.-gk)*(1.-step(.5,uSev))); c=mix(c,vec3(1.),(1.-ks(.008,length(e-vec2(-.016,-.026))))*(1.-gk)*(1.-step(.5,uSev))); }`;
  const yuz = { uKir: { value: 0 }, uSev: { value: 0 } };
  function uclu(sira, ad, renk, kalin, geri) { // boyalı ağ + mürekkebi (geometri boyut değişince yenilenir)
    const m = kanca(MV.boya({ isl: .22, yum: .07, desen: YDESEN, u: yuz }), ad); m.vertexColors = true; const k = kanca(MV.kontur(kalin, { renk: new THREE.Color('#' + renk), geri: geri || .02 }), ad), g = new THREE.Group(); [m, k].forEach(x => { const o = new THREE.Mesh(new THREE.BufferGeometry(), x); o.frustumCulled = false; o.renderOrder = sira; g.add(o); }); grup.add(g); g.ver = y => { g.children.forEach((o, i) => { o.geometry.dispose(); o.geometry = y[i]; }); }; return g;
  }

  /* ---------- ön: kum tepecikleri, sahil otu, kabuklar, deniz yıldızları (mürekkepli) ---------- */
  const onG = () => gerec(`attribute vec3 aR; attribute vec4 aE; varying vec3 vR; uniform vec4 uDalga[4],uParmak; void main(){ float x=aE.z, eg=0.;
      if(aE.x>0.){ eg=.13*sin(uT*1.15-x*.42)+.06*sin(uT*2.3-x*1.1+aE.y)+uSevinc*.15*sin(uT*4.6+aE.y*.4+x*.5);
        for(int i=0;i<4;i++){ vec4 d=uDalga[i]; float dx=x-d.x, a=d.y-abs(dx)*.09; if(a>0.&&a<3.) eg+=d.z*exp(-a*2.6)*exp(-abs(dx)*.28)*sin(a*10.)*(dx<0.?-1.:1.); }
        float q=(x-uParmak.x)/1.3; eg+=uParmak.z*exp(-q*q)*uParmak.w; eg=clamp(eg,-.9,.9); }
      vec2 p=position.xy+vec2(aE.x*eg,-aE.x*eg*eg*.42); vec3 w=vec3(p.x+uKay.x,uAlan.z*(1.-2./cameraPosition.z)+p.y,2.+position.z); vR=aR; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, YUZ, { depthTest: true, depthWrite: true });
  let F1, F2; function* onAg(a, oy) {
    const r = Ressam(.0012), rnd = MV.rasgele(77), W = a.w / 2 * .965, X = W + 1, dar = a.w < 12.5;
    const yan = x => { const k = Math.max(0, Math.abs(x) / W - .70) / .30; return .52 * k * k; };
    const f1 = x => .40 + .09 * Math.sin(x * .72 + 2.2) + .05 * Math.sin(x * 1.63 + .4) + yan(x) * 1.2, f2 = x => .17 + .08 * Math.sin(x * .61 - .6) + .045 * Math.sin(x * 1.45 + 2.) + yan(x) * .75;
    F1 = f1; F2 = f2; const tepe = (f, r1, r2, r3) => { const N = MV.pc ? 150 : 76, U = dizi(N + 1, (_, i) => { const x = -X + 2 * X * i / N; return [x, f(x)]; }), band = (d1, d2, c1, c2) => r.serit(U.map(p => [p[0], p[1] - d1]), U.map(p => [p[0], p[1] - d2]), c1, c2); band(-.036, .01, MU, MU); band(0, .065, r1, r1); band(.055, .33, r2, r3); band(.32, 1.6, r3, r3); };
    /* ot öbeği */
    const ot = (x, y, n, boy, ters) => { const L = []; for (let i = 0; i < n; i++) L.push({ q: (i - (n - 1) / 2) / Math.max(1, n - 1) * 2, o: rnd() }); L.sort((p, q) => Math.abs(q.q) - Math.abs(p.q) + (p.o - q.o) * .5).forEach(b => {
      const h = boy * (1 - .30 * Math.abs(b.q)) * (.85 + .3 * b.o), e = b.q * .62 * h + (ters || 0), kx = x + b.q * .10, g = .062 + .030 * boy, K = [], w = [], M = MV.pc ? 6 : 4; const nk = t => [kx + e * t * t, y - .08 + h * t - Math.abs(e) * .22 * t * t], gg = t => g * Math.pow(1 - t, .62) * (.80 + .55 * t);
      for (let i = 0; i <= M; i++) { const t = i / M, p = nk(t); K.push([p[0] - gg(t), p[1]]); w.push(t); } for (let i = M - 1; i >= 0; i--) { const t = i / M, p = nk(t); K.push([p[0] + gg(t), p[1]]); w.push(t); }
      const fz = rnd() * 6; r.e = (_, __, t) => [Math.pow(t || 0, 1.7) * h * .9, fz, x, 0]; const c = [['c6ec72', '6fca68'], ['ddf38a', '8ad46c'], ['b2e36e', '5cbf69']][Math.floor(rnd() * 3)]; r.dolgu(K, c[0], c[1], .030, MU, w);
      const s = [], sw = []; for (let i = 0; i <= M; i++) { const t = i / M, p = nk(t); s.push([p[0], p[1]]); sw.push(t); } r.dolgu([...s, ...K.slice(M + 1)], H(c[0]).map(v => v * .90), H(c[1]).map(v => v * .88), 0, 0, [...sw, ...w.slice(M + 1)]); }); r.e = () => [0, 0, 0, 0]; };
    ot(-W * .985, f1(-W * .985), 7, 1.05); ot(-W * .85, f1(-W * .85), 5, .74); ot(W * .975, f1(W * .975), 7, 1.0); ot(W * .83, f1(W * .83), 5, .70); ot(-W * .47, f1(-W * .47), 5, .52); ot(W * .235, f1(W * .235), 4, .46); if (!dar) ot(W * .60, f1(W * .60), 4, .44);
    yield; tepe(f1, 'fff4d0', 'ffe6ae', 'f7cf8c');
    for (let i = 0; i < 46; i++) { const x = (rnd() * 2 - 1) * W, y = f1(x) - .12 - .30 * rnd(), s = .012 + .014 * rnd(); r.dolgu(elips(x, y, s * 1.3, s, 6), rnd() > .4 ? 'dfae72' : 'fff8df'); }
    ot(-W * .70, f2(-W * .70) + .02, 6, .62); ot(W * .72, f2(W * .72) + .02, 6, .60); ot(-W * .115, f2(-W * .115), 4, .40); if (W > 9) { ot(W * .35, f2(W * .35), 5, .46); ot(-W * .56, f2(-W * .56), 4, .42); }
    yield; tepe(f2, 'fff8de', 'ffedc0', 'fbd99b');
    for (let i = 0; i < 40; i++) { const x = (rnd() * 2 - 1) * W, y = f2(x) - .10 - .22 * rnd(), s = .012 + .014 * rnd(); r.dolgu(elips(x, y, s * 1.3, s, 6), rnd() > .4 ? 'e4b67c' : 'ffffff'); }
    yield; return r.geo();
  }

  const rs = MV.rasgele(MV.sessiz ? 9 : (Date.now() & 0xffff));

  /* yaylı hareket: palmiye gövdesi rüzgârla salınır, yapraklar gecikerek izler; deniz yıldızları göz kırpar, seride zıplar, kutlamada dans eder */
  const yay = (y, hedef, f, son, dt) => { const w = 2 * PI * f; y.v += (w * w * (hedef - y.x) - 2 * son * w * y.v) * dt; y.x += y.v * dt; return y.x; }, Yy = () => ({ x: 0, v: 0 });
  const go = [Yy(), Yy()], yp = dizi(18, () => [Yy(), Yy(), Yy()]), yz = dizi(2, () => ({ d: Yy(), e: Yy(), y: 0, vy: 0, bek: -1, k: Yy() })), faz = dizi(18, (_, i) => (i * 2.399) % 6.28); let kirp = 2, sev = 0;
  function sus3(dt, t) {
    if (dt <= 0) return; u3.uZ.value = t; agOrta.position.set(AU.uKay.value.x * .72 * agOrta.userData.f, AU.uKay.value.y * .6 * agOrta.userData.f, -12); agEsya.position.set(AU.uKay.value.x, agEsya.userData.y, 3);
    const sv = AU.uSevinc.value, ruz = .5 + .5 * Math.sin(t * .23 + 1); go.forEach((g, i) => { const e = g.v; yay(g, .10 * ruz * Math.sin(t * .62 + i * 1.9) + .05 + .10 * sv * Math.sin(t * 3.1 + i), .45, .22, dt); g.a = (g.v - e) / dt; }); u3.uGv.value.set(go[0].x, go[1].x);
    for (let i = 0; i < 18; i++) { const y = yp[i], g = go[i < 9 ? 0 : 1], f = faz[i], h = .035 * Math.sin(t * 1.05 + f) + .022 * ruz * Math.sin(t * 2.3 + f * 1.7) + .045 * sv * Math.sin(t * 4.6 + f) - g.v * .16; const a = yay(y[0], h, 1.1, .20, dt), b = yay(y[1], a * 1.5 + .05 * Math.sin(t * 1.6 + f), .85, .16, dt), c = yay(y[2], .10 * Math.sin(t * .9 + f * 2), .7, .3, dt); u3.uYp.value[i].set(a, b, c); }
    kirp -= dt; if (kirp < -.15) kirp = 2.2 + rs() * 2.8; yuz.uKir.value = kirp < 0 ? Math.sin(PI * MV.kis(-kirp / .15, 0, 1)) : 0; sev = Math.max(0, sev - dt); yuz.uSev.value = MV.yak(yuz.uSev.value, sev > 0 || sv > .7 ? 1 : 0, 14, dt);
    yz.forEach((z, i) => { if (z.bek > 0) { z.bek -= dt; if (z.bek <= .16) z.e.v -= 9 * dt; if (z.bek <= 0) { z.vy = z.g; z.e.v += 2.4; } } if (z.y > 0 || z.vy > 0) { z.y += z.vy * dt; z.vy -= 11 * dt; if (z.y <= 0) { z.y = 0; z.e.v -= z.g * .9; z.vy = 0; } } else if (sv > .8 && !(z.bek > 0)) { z.bek = .22 + i * .1; z.g = 2.1; }
      u3.uYh.value[i].set(yay(z.d, .06 * Math.sin(t * 1.1 + i * 2) + sv * .22 * Math.sin(t * 5 + i * 2), 1.6, .28, dt), MV.kis(yay(z.e, 0, 3.1, .22, dt), -.35, .35), z.y, yay(z.k, .16 * Math.sin(t * 1.7 + i) + (z.y > 0 ? .30 : 0), 2.2, .25, dt)); });
  }
  function hopla(i, g) { const z = yz[i]; if (z.y > 0 || z.bek > 0) return; z.bek = .18 + i * .12; z.g = g; }
  function esinti(g) { go.forEach(q => { q.v += g * .5; }); for (let i = 0; i < 18; i++) yp[i][0].v += (i % 2 ? 1 : -1) * g * (.6 + .5 * Math.sin(faz[i])); }
  let deniz3 = null;
  /* menü ve son ekranda yelkenli düğmelerin arkasında kalmasın: düğme ve yavru yerlerine göre boş x aranır (saniyede iki kez, yalnız bu ekranlarda) */
  const sakin = { su: 2.44, x: -2.8 }, tekne = { s: -1, x: 0, hx: 0, bek: 0, bas: false };
  function bosAra(gx) {
    const kap = document.querySelectorAll('#arayuz .orta'), a = alan, E = [], ol = MV.kis(a.w / 15.2, .66, 1.12), W = a.w / 2, uf = a.y0 + (UFUK - .16) * AU.uOy.value;
    kap.forEach(k => { if (k.offsetParent === null && !k.offsetWidth) return; const son = !!k.querySelector('.sofra') && kap[0] !== k; if (son !== (MV.durum.mod === 'son')) return; k.querySelectorAll('.dg').forEach(b => { let x = b.offsetWidth / 2, y = b.offsetHeight / 2, o = b; while (o && o.id !== 'arayuz') { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; } const p = MV.dunya(x, y), r = b.offsetWidth / 2 / MV.en * a.w; if (p.y - r < uf + 1.0 * ol && p.y + r > uf - .2) E.push([p.x, r]); }); });
    const yarim = .47 * ol, Y = MV.dino && MV.dino.liste || []; let en = 1e9, ex = gx; for (let x = -W + 1.55 * ol; x <= W - 1.35 * ol; x += .06) { let c = .05 * Math.abs(x - gx); E.forEach(e => { c += 6 * Math.max(0, e[1] + yarim + .06 - Math.abs(x - e[0])); }); Y.forEach(D => { const hx = D.x0 / (D.d || 1); c += 1.1 * Math.max(0, .75 * ol - Math.abs(x - hx)); }); if (c < en) { en = c; ex = x; } }
    return ex;
  }
  function tekneYurut(dt, t) {
    const oy = AU.uOy.value, gx = alan.w * (.05 + .15 * Math.sin(t * .04 + .9)), m = MV.durum.mod, sk = m === 'menu' || m === 'son' || (m === 'durdu' && tekne.sk); tekne.sk = sk;
    if (sk && (tekne.bek -= dt) <= 0) { tekne.bek = .5; tekne.hx = bosAra(gx); if (tekne.s <= 0) tekne.x = tekne.hx; } if (tekne.s < 0) tekne.s = sk ? 1 : 0;
    tekne.x = MV.yak(tekne.x, tekne.hx, 1.2, dt); tekne.s = MV.kis(tekne.s + (sk ? dt : -dt) / 3.2, 0, 1); const s = MV.yum(0, 1, tekne.s);
    uo.uTekne.value.set(MV.kar(gx, tekne.x, s) + .05 * s * Math.sin(t * .31), alan.y0 + (UFUK - .16) * oy + .025 * Math.sin(t * .9), .05 * Math.sin(t * .75), MV.kar(.55 + .25 * Math.sin(t * .13), .86 + .07 * Math.sin(t * .13), s));
  }
  /* Bütün ağlar önce hazırlanır, en son hep birlikte takılır: yarım yer hiç görünmez. Üreteçler (function*) her `yield`de durabilir: ilk kurulumda orada ekrana nefes verilir, ekran dönünce tek seferde biter. */
  function* aglar(a, oy, ol) { const u = yield* uzakAg(a, oy, ol); yield; const n = yield* onAg(a, oy); yield; const o = yield* ortaAg(a, oy, ol); yield; return [u, n, o, yield* onEsyaAg(a, F1, F2, a.w / 2 * .965, a.w < 12.5)]; }
  const ayniMi = a => a.w === sonW && a.h === sonH, kopya = a => ({ w: a.w, h: a.h, x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1 }), uretec = a => aglar(a, AU.uOy.value, MV.kis(a.w / 15.2, .66, 1.12));
  function agTak(a, g) {
    const cz = a.h / 2 / Math.tan(PI / 12), f = (cz + 12) / cz, tak = (o, y) => { o.geometry.dispose(); o.geometry = y; }; sonW = a.w; sonH = a.h; agOrta.scale.setScalar(f); agOrta.userData.f = f; agEsya.userData.y = a.y0 * (1 - 3 / cz);
    tak(agUzak, g[0]); tak(agOn, g[1]); agOrta.ver(g[2]); agEsya.ver(g[3]); denizYer(a);
  }
  function kurAglar(a) { if (!agEsya || ayniMi(a)) return; a = kopya(a); const u = uretec(a); let s; do s = u.next(); while (!s.done); agTak(a, s.value); }
  async function kurParca(a) { a = kopya(a); const u = uretec(a); let s; while (!(s = u.next()).done) await MV.yer.nefes(); agTak(a, s.value); }
  function denizYer(a) { if (deniz3) MV.susDeniz.yer({ su: SU * AU.uOy.value, sol: -a.w / 2 + 1.7, sag: a.w / 2 - 1.7, bos: uo.uTekne.value.x > 0 ? -1 : 1 }); }
  const yer = {
    palet: {
      menu: { gokUst: '6ecbfa', gokOrta: 'aee6fd', gokUfuk: 'fff3d6', gun: [-.55, .42, .80, .030, 0] },
      oyun: { gokUst: '58c3fb', gokOrta: '9fe0fe', gokUfuk: 'f2fbf3', gunes: 'fff6d2', bulut: 'ffffff', buluto: 'eefaff', bulutg: 'c4e6f7', cim: 'ffffff', gun: [-.9, 1.0, .75, .030, 0] },
      dev: { gokUst: '7cc6fb', gokOrta: 'd9e6f6', gokUfuk: 'ffe4a6', gunes: 'ffdc92', bulut: 'fffdf4', buluto: 'fff2d8', bulutg: 'ecd8cf', cim: 'fff3da', gun: [-.5, .95, .90, .022, 0] },
      kutlama: { gokUst: '8fa6f6', gokOrta: 'f0b9e2', gokUfuk: 'ffcb9e', gunes: 'ffc98a', bulut: 'fff6ee', buluto: 'ffe0e0', bulutg: 'ebb8d8', cim: 'ffe6da', gun: [.24, .20, .66, .030, 1] },
      tepe: false, zemin: false, cim: false, bulut: true, golge: ['8a5230', .36], perde: ['fff3c4', 'ffdf8a', '7be6e4', '35b8dc']
    },
    async kur(ctx, g) {
      grup = g; AU = MV.yer.u; alan = MV.alan; const bos = () => new THREE.BufferGeometry();
      agDeniz = deniz(); agUzak = ag(bos(), uzakG(), -97.6); agOrta = uclu(-97.2, 'ks1', '4a2f55', 6.2); agOn = ag(bos(), onG(), 5); agEsya = uclu(5.2, 'ks1', MU, 4.4, .16); await kurParca(alan); if (MV.susDeniz) try { await MV.yer.nefes(); const q = await MV.susDeniz.kur(ctx); if (q) { g.add(q.grup); deniz3 = q; denizYer(alan); } } catch (e) { MV.hata(e, 'sus deniz'); }
      if (!yer.dinliyor) { yer.dinliyor = 1; MV.on('seri', () => { sev = 1.4; hopla(0, 2.3); hopla(1, 2.0); esinti(.7); }); MV.on('devBitti', () => { sev = 2.5; hopla(0, 2.8); hopla(1, 2.6); esinti(1.8); }); }
    },
    guncelle(dt) {
      if (!alan) return; const t = AU.uT.value, oy = AU.uOy.value, ol = MV.kis(alan.w / 15.2, .66, 1.12);
      tekneYurut(MV.ctx.dtGercek || dt, t);
      sus3(MV.ctx.dtGercek ? Math.min(dt, .05) : dt, t);
      if (MV.susDeniz && deniz3) { MV.susDeniz.bos = uo.uTekne.value.x > 0 ? -1 : 1; const Y = MV.dino && MV.dino.liste, q = sakin; q.su = 2.44 * oy; q.x = -2.8; if (Y && Y.length > 1) { const s = MV.dino.bas(Y[0]).x, o = MV.dino.bas(Y[1]).x; q.x = o - s > 2.3 ? (s + o) / 2 : null; } /* ilk iki yavrunun O ANKİ başları arası; sığmıyorsa yunus çıkmaz */ MV.susDeniz.sakinYer = q; MV.susDeniz.guncelle(dt); }
    },
    boyut(a) { alan = a; tekne.bek = 0; if (AU) kurAglar(a); }
  };
  MV.yer.ekle('kumsal', yer);
})();
