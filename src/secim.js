/* Seçim ekranları (yazısız): MV.secim.ac('harita') dört yer · MV.secim.ac('sofra') yedi yavru, üç sandalye. Sahibi: secim ajanı. Görünüş: secim.css.
   Seçilince MV.kayit yazılır ve `yerSec {yer}` / `sofraSec {sofra}` yayılır; arkaplan.js ve dino.js uygular. Ek olaylar: `secim {ad, acik}`, `secimSes {ad, yer?, dino?}`.
   Resimler: resim/yavru_<ad>.png (gülen) ve resim/yavru_<ad>_kirp.png (gözü kapalı; yoksa sorun olmaz). */
(function () {
  'use strict';
  var INK = '#2b1540', kok, el = {}, W = 0, H = 0, no = 0, kurulu = false, zaman = [], KY = MV.kayit, YERLER = ['kir', 'kumsal', 'kar', 'gece'];
  var EV = {}; YERLER.forEach(function (y) { EV[MV.YERLER[y].yumurta] = y; }); // yavru → yumurtasının olduğu yer
  var AD = { kir: 'Kır', kumsal: 'Kumsal', kar: 'Karlı tepe', gece: 'Işıklı gece', stego: 'Stego yavrusu', uzun: 'Uzunboyun yavrusu', uc: 'Üçboynuz yavrusu', anki: 'Ankilozor yavrusu', para: 'İbikli yavru', paki: 'Kubbe kafalı yavru', igu: 'İguanodon yavrusu' };

  /* ---------- çizim yardımcıları ---------- */
  function svg(vb, ic, sinif, ek) { return '<svg class="' + (sinif || '') + '" viewBox="' + vb + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (ek || '') + '>' + ic + '</svg>'; }
  function y(d, dolgu, kal, ek) { return '<path d="' + d + '" fill="' + dolgu + '"' + (kal ? ' stroke="' + INK + '" stroke-width="' + kal + '"' : '') + (ek || '') + '/>'; }          // mürekkepli dolu biçim
  function c(d, renk, kal, ek) { return '<path d="' + d + '" stroke="' + renk + '" stroke-width="' + kal + '"' + (ek || '') + '/>'; }                                                        // düz çizgi
  function o(x, z, r, dolgu, kal, ry) { return '<ellipse cx="' + x + '" cy="' + z + '" rx="' + r + '" ry="' + (ry || r) + '" fill="' + dolgu + '"' + (kal ? ' stroke="' + INK + '" stroke-width="' + kal + '"' : '') + '/>'; }
  function g(x, z, ic, don, olc) { return '<g transform="translate(' + x + ' ' + z + ')' + (don ? ' rotate(' + don + ')' : '') + (olc ? ' scale(' + olc + ')' : '') + '">' + ic + '</g>'; }
  function gok(L) { var id = 'sg' + (++no); return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + L.map(function (r) { return '<stop offset="' + r[0] + '" stop-color="' + r[1] + '"/>'; }).join('') + '</linearGradient></defs><path d="M-2-2H482V442H-2Z" fill="url(#' + id + ')"/>'; }
  /* sahnenin kendi başına oynayan küçük parçası: aynı koordinatlarda kutu (x y w h), yalnız transform/opacity oynar */
  function bit(x, z, w, h, ic, sinif, koken, gecik) { return '<div class="bt ' + sinif + '" style="left:' + x / 4.8 + '%;top:' + z / 4.4 + '%;width:' + w / 4.8 + '%;height:' + h / 4.4 + '%;transform-origin:' + (koken || '50% 50%') + (gecik ? ';animation-delay:-' + gecik + 's' : '') + '">' + svg(x + ' ' + z + ' ' + w + ' ' + h, ic) + '</div>'; }
  var YIL = (function () { var s = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 36; s += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return s + 'Z'; })();
  function yildiz(renk, k) { return y(YIL, renk || '#ffd52e', 0, ' stroke="' + INK + '" stroke-width="' + (k || 22) + '"') + y(YIL, renk || '#ffd52e', 0, ' stroke="' + (renk || '#ffd52e') + '" stroke-width="7"') + c('M-13-10L-4-27', '#fffbe0', 7); }
  function papatya(r) { var s = ''; for (var i = 0; i < 8; i++) s += '<ellipse cx="0" cy="-15" rx="8" ry="12" fill="' + (r || '#fff') + '" stroke="' + INK + '" stroke-width="4.5" transform="rotate(' + i * 45 + ')"/>'; return s + o(0, 0, 9, '#ffc928', 4.5); }
  function bulut(yuz) { return y('M-62 24C-84 24-86-4-62-7C-62-34-26-42-12-22C2-44 42-38 42-10C70-12 76 24 48 24Z', '#ffffff', 0) + y('M-62 24C-70 24-76 20-78 14C-50 20 20 18 66 8C66 17 60 24 48 24Z', '#d5ebfb', 0) + (yuz ? c('M-24-2Q-18-10-12-2M8-2Q14-10 20-2M-9 5Q-2 13 5 5', '#5d8fc4', 4) : ''); }
  function cam(b) { return y('M-8 6V-14H8V6Z', '#8a5a3c', 5) + y('M0-112L38-58H22L48-14H-48L-22-58H-38Z', '#3f9f8e', 6) + y('M0-112L38-58C28-50 22-62 12-54C4-48-4-62-14-54C-22-48-30-52-38-58Z', '#ffffff', 5) + (b ? c('M-20-30Q-12-24-6-31M8-28Q16-22 22-30', '#2c7c72', 4.5) : ''); }
  function mantar(r, k, isik) { return y('M-13 0C-9-22-10-34-12-48H12C10-34 9-22 13 0C8 6-8 6-13 0Z', '#fff0dc', 6) + y('M-46-44C-46-80-22-100 0-100C22-100 46-80 46-44C30-34-30-34-46-44Z', r, 6) + y('M-34-46C-20-40 20-40 34-46C22-52-22-52-34-46Z', k, 0) + o(-18, -70, 8, isik, 0, 7) + o(9, -82, 9, isik, 0, 7) + o(24, -60, 6.5, isik, 0, 6); }

  /* ---------- dört yer: 480x440; her ekranda görünen kısım x 45-435, y 90-440. Sağ altta yuva, sol altta (seçiliyse) yavrular durur ---------- */
  var SAHNE = {
    kir: function () {
      var gk = ['#ff6b7f', '#ffa53d', '#ffe04a', '#7bdc5a', '#4fc3f7', '#a48bf5'].map(function (r, i) { return '<circle cx="300" cy="330" r="' + (206 - i * 13) + '" stroke="' + r + '" stroke-width="14"/>'; }).join('');
      return svg('0 0 480 440', gok([[0, '#5ec2f7'], [.62, '#d8f4ff']]) + '<g opacity=".92">' + gk + '</g>' +
        y('M-10 300C60 236 120 262 190 280C260 220 350 236 490 292V450H-10Z', '#a5e3b4', 0) + y('M-10 330C90 270 210 300 270 318C350 280 420 290 490 312V450H-10Z', '#6fd05f', 6.5) + y('M-10 366C120 322 260 372 490 346V450H-10Z', '#46b54a', 6.5) +
        c('M40 392q6-12 12 0M210 410q6-12 12 0M330 392q6-12 12 0', '#2f963f', 5) + c('M330 316q5-10 10 0M430 316q5-10 10 0', '#4fb04c', 5)) +
        bit(24, 116, 150, 78, g(100, 152, bulut(1), 0, .92), 'suz') +
        bit(100, 160, 164, 190, y('M166 344C174 318 170 292 172 266H196C196 296 196 320 206 344C194 352 178 352 166 344Z', '#a8683c', 6.5) + y('M184 170C214 162 240 184 236 210C258 228 246 266 218 266C204 284 164 284 150 266C120 268 108 230 130 212C126 186 154 162 184 170Z', '#4fc04e', 6.5) + c('M146 206C150 194 160 187 170 187M202 184C210 186 216 192 218 199', '#a5ec7d', 8) + [[158, 226], [196, 214], [214, 244], [176, 254]].map(function (p) { return g(p[0], p[1], o(0, 0, 10.5, '#ff4f5e', 5) + c('M-4-4L-3-5', '#fff', 5) + c('M0-10Q2-17 7-18', INK, 4)); }).join(''), 'sal', '51% 96%') +
        bit(262, 322, 60, 82, c('M292 400C288 380 293 366 292 350', INK, 11) + c('M292 400C288 380 293 366 292 350', '#3f9f3c', 5) + g(292, 348, papatya(), 0, .92), 'sal2', '50% 100%') + bit(48, 356, 52, 74, c('M74 426C76 408 72 396 74 384', INK, 11) + c('M74 426C76 408 72 396 74 384', '#3f9f3c', 5) + g(74, 381, papatya('#ffb3d1'), 12, .8), 'sal2', '50% 100%', 1.3);
    },
    kumsal: function () {
      var isin = ''; for (var i = 0; i < 10; i++) isin += c('M0-45V-57', '#ffd52e', 9, ' transform="rotate(' + i * 36 + ')"');
      return svg('0 0 480 440', gok([[0, '#4fc4fb'], [.6, '#d4f6ff']]) + g(104, 122, bulut(), 0, .6) + y('M-10 262H490V450H-10Z', '#2fb6df', 6.5) + c('M52 282H92M196 278H232M392 284H436M130 300H158', '#a5ecff', 6)) +
        bit(300, 84, 130, 130, g(365, 149, isin), 'don') + svg('0 0 480 440', o(365, 149, 34, '#ffdf3a', 6.5) + c('M352 146Q356 140 360 146M370 146Q374 140 378 146M356 156Q365 165 374 156', INK, 4.5) + c('M345 138Q349 128 358 124', '#fffbd0', 6)) +
        bit(258, 186, 130, 104, '<g transform="translate(322 246) rotate(-14)">' + y('M-10-26C-14-42-24-48-30-49C-28-40-30-32-28-22Z', '#6f6be0', 5.5) + y('M-50 16C-40-18-8-34 22-28C38-25 46-14 47-6C56-5 64-2 64 2C63 8 52 9 44 10C30 22 4 22-14 16C-28 12-38 20-44 30C-48 35-54 31-52 24C-60 27-68 23-66 18C-63 13-56 17-50 16Z', '#8482f4', 6) + y('M46 8C31 19 6 19-10 14C4 5 26 3 46 3Z', '#fff0df', 0) + y('M4 7C-4 18-2 28 6 33C15 26 18 16 16 7Z', '#6f6be0', 5) + c('M-34-4C-26-15-14-21-2-23', '#c3c2ff', 5.5) + o(30, -10, 8.5, '#fff', 3) + o(31.5, -9.5, 6, '#22a8c4', 0) + o(32, -9.5, 4.2, INK, 0) + o(29.5, -12.5, 2.2, '#fff', 0) + o(24, 2, 4.4, '#ff9ac0', 0, 3) + c('M42 3Q50 6 58 1', INK, 3.5) + '</g>', 'yunus', '46% 100%') +
        bit(-20, 268, 520, 76, y('M-20 300C10 284 30 284 60 300S110 316 140 300S190 284 220 300S270 316 300 300S350 284 380 300S430 316 460 300S500 286 520 300V350H-20Z', '#8fe9e0', 6.5) + c('M-10 306C14 292 34 294 56 308M142 308C166 292 190 292 216 308M302 308C326 292 350 292 376 308', '#ffffff', 7), 'dalga') +
        svg('0 0 480 440', y('M-10 350C80 320 200 336 280 344C360 352 420 340 490 330V450H-10Z', '#ffe6ad', 6.5) + c('M60 392q10 6 20 0M230 404q10 6 20 0M330 372q8 5 16 0M300 420q8 5 16 0', '#efc070', 5) + g(296, 386, y(YIL, '#ff8aa0', 0, ' stroke="' + INK + '" stroke-width="24"') + y(YIL, '#ff8aa0', 0, ' stroke="#ff8aa0" stroke-width="12"') + o(-8, -3, 3.4, INK, 0) + o(8, -3, 3.4, INK, 0) + c('M-5 6Q0 11 5 6', INK, 4), -12, .62)) +
        bit(14, 120, 210, 244, '<g transform="translate(-30 0)">' + y('M128 360C126 304 136 254 160 210L178 216C158 260 152 308 156 360C148 366 136 366 128 360Z', '#d9a06a', 6.5) + c('M131 326H152M134 296H154M141 266L160 270M152 240L168 245', '#a86f42', 5) +
          [[-150, '.95 -.95'], [-196, '1 -1'], [-28, '.98'], [16, '.95'], [-88, '.82']].map(function (p, i) { return g(170, 206, y('M0 0C18-26 54-30 88-6C70-8 66 0 60 2C54-4 46-4 42 4C36-2 28 0 24 8C18 2 8 4 0 0Z', i % 2 ? '#46bf7a' : '#5fd48a', 6), p[0], p[1]); }).join('') + o(160, 220, 11, '#8a5a3c', 5) + o(180, 222, 11, '#a06a45', 5) + c('M176 218L177 217', '#e6bd94', 5) + '</g>', 'sal', '46% 98%');
    },
    kar: function () {
      var kr = function (L) { return L.map(function (p) { return o(p[0], p[1], p[2], '#fff', 0); }).join(''); };
      return svg('0 0 480 440', gok([[0, '#79b4f0'], [.34, '#afcdf5'], [.62, '#f6d3e6']]) + y('M-20 330L70 206L132 270L236 116L330 252L392 194L500 330V450H-20Z', '#aebff0', 6.5) + y('M236 116L286 189C274 200 264 182 252 196C242 207 230 184 218 198C208 206 198 196 187 189Z', '#ffffff', 6) + y('M70 206L104 241C94 248 88 238 78 246C68 252 60 240 45 240Z', '#ffffff', 6) + y('M392 194L426 229C416 236 408 226 398 234C388 240 376 230 363 224Z', '#ffffff', 6) + c('M262 222L280 250M96 262L112 284', '#8fa3e2', 7) +
        y('M-10 336C80 282 190 292 260 316C340 288 420 292 490 316V450H-10Z', '#dcebff', 6.5) + y('M-10 372C110 326 270 372 490 346V450H-10Z', '#ffffff', 6.5) + c('M54 402q14-9 28 0M220 414q14-9 28 0M330 388q12-8 24 0', '#bcd3f5', 6)) +
        svg('0 0 480 440', g(196, 338, cam(), 0, .78) + '<g transform="translate(112 352)">' + y('M20-84V-116H38V-70Z', '#b9785a', 6) + y('M16-112C16-122 42-122 42-112V-108H16Z', '#fff', 5) + y('M-46 0V-52H46V0C20 6-20 6-46 0Z', '#ffd3ae', 6.5) + y('M-12 2V-26C-12-40 12-40 12-26V2Z', '#c9694f', 5.5) + o(6, -16, 2.6, '#ffe27a', 0) + y('M22-36H38V-20H22Z', '#ffe27a', 5) + y('M-38-36H-22V-20H-38Z', '#ffe27a', 5) + y('M-62-46C-44-62-20-88 0-100C20-88 44-62 62-46C54-34 44-44 34-38C24-32 14-42 2-38C-10-32-18-42-30-38C-42-32-54-36-62-46Z', '#fff', 6.5) + c('M-34-56Q-20-72-6-82', '#c3d7f5', 6) + '</g>' + g(60, 366, cam(1), 0, .74)) +
        bit(138, 178, 60, 74, o(162, 236, 8, '#fff', 0) + o(168, 220, 10, '#fff', 0) + o(160, 200, 12, '#fff', 0), 'duman') + bit(206, 200, 140, 176, c('M252 318L226 304M300 318L326 304M236 309L233 298M316 309L319 298', INK, 10) + c('M252 318L226 304M300 318L326 304M236 309L233 298M316 309L319 298', '#9a6b48', 4.5) + o(221, 301, 9.5, '#ff6f8f', 5) + o(331, 301, 9.5, '#ff6f8f', 5) + o(276, 340, 34, '#fff', 6.5, 31) + c('M252 354Q264 366 284 365', '#c3d7f5', 7) + o(276, 284, 30, '#fff', 6.5, 28) + o(276, 330, 3, INK, 0) + o(276, 343, 3, INK, 0) + y('M248 304C258 313 294 313 304 304L307 316C292 325 260 325 245 316Z', '#38c9b4', 5.5) + y('M288 314L292 344L307 341L302 312Z', '#38c9b4', 5) + c('M292 327L303 325M262 310V317M278 311V319', '#a8f3e4', 4.5) + o(264, 281, 5.6, INK, 0, 6.8) + o(288, 281, 5.6, INK, 0, 6.8) + o(262, 278, 2.1, '#fff', 0) + o(286, 278, 2.1, '#fff', 0) + o(255, 292, 4.6, '#ff9eb8', 0, 3.4) + o(297, 292, 4.6, '#ff9eb8', 0, 3.4) + y('M273 287C282 286 291 289 294 293C287 296 278 296 273 294Z', '#ff9f1c', 3.5) + c('M266 297Q274 304 283 299', INK, 3.5) + y('M256 256L253 218C264 212 288 212 299 218L296 256Z', '#7a68ea', 6) + c('M258 247H294', '#ffc53d', 6) + y('M242 258C256 250 296 250 310 258C306 268 246 268 242 258Z', '#7a68ea', 5.5) + c('M263 224L264 238', '#b5a9ff', 5), 'sal', '50% 96%') +
        bit(40, 60, 400, 250, kr([[70, 90, 6], [132, 150, 5], [196, 96, 7], [262, 180, 5], [330, 110, 6.5], [404, 168, 6], [92, 230, 6], [230, 262, 6], [360, 250, 5]]), 'kar1') + bit(40, 60, 400, 250, kr([[100, 120, 4], [168, 220, 5], [240, 120, 4.5], [300, 230, 4], [374, 90, 5], [420, 250, 4.5], [54, 190, 4.5]]), 'kar1 yv', '', 2.2);
    },
    gece: function () {
      var gk = ['#ff9ad0', '#ffc78f', '#fff0a0', '#a0f0c4', '#8fd0ff', '#c3a4ff'].map(function (r, i) { return '<circle cx="236" cy="336" r="' + (208 - i * 11) + '" stroke="' + r + '" stroke-width="12"/>'; }).join(''), yl = function (L) { return L.map(function (p) { return g(p[0], p[1], y(YIL, '#fff3a6', 0, ' stroke="#fff3a6" stroke-width="12"'), p[2], p[3]); }).join(''); };
      return svg('0 0 480 440', gok([[0, '#4a42c0'], [.36, '#7a6bec'], [.68, '#f0b6f2']]) + '<g opacity=".42">' + gk + '</g>' + [[60, 180], [150, 110], [214, 156], [300, 96], [330, 196], [426, 230], [120, 240], [260, 236]].map(function (p) { return o(p[0], p[1], 3.2, '#e6dcff', 0); }).join('')) +
        bit(271, 65, 180, 180, '', 'ay') + bit(296, 86, 136, 134, o(361, 163, 44, '#fff6cc', 6.5) + y('M331 193C352 206 390 196 400 160C402 186 386 203 361 204C349 204 338 200 331 193Z', '#ffd9a0', 0) + o(348, 163, 5.6, '#4a2f7a', 0, 7) + o(376, 163, 5.6, '#4a2f7a', 0, 7) + o(346, 160, 2.2, '#fff', 0) + o(374, 160, 2.2, '#fff', 0) + c('M354 175Q362 183 370 175', '#6b459a', 4.5) + o(337, 173, 6, '#ff9eaa', 0, 4.5) + o(388, 173, 6, '#ff9eaa', 0, 4.5) + y('M320 142C326 112 348 94 376 98C400 101 414 112 416 126C404 118 398 122 402 142C376 128 346 128 320 142Z', '#ff70a0', 6) + c('M350 126L357 104M376 126L382 106', '#ffb0cc', 8) + y('M316 145C342 128 380 128 406 145C408 152 404 156 398 154C374 144 348 144 324 154C318 156 314 151 316 145Z', '#fff6e8', 5) + o(417, 130, 9, '#fff6e8', 5), 'salin', '50% 0') +
        bit(40, 90, 250, 150, yl([[84, 122, 0, .42], [246, 118, 14, .34], [196, 206, -10, .26]]), 'goz') + bit(150, 90, 290, 170, yl([[176, 148, 8, .3], [290, 160, 0, .28], [106, 176, 10, .3]]), 'goz', '', 1.1) +
        svg('0 0 480 440', y('M-10 316C70 254 160 270 220 300C300 250 400 262 490 306V450H-10Z', '#9086ec', 6.5) + y('M-10 366C120 318 260 368 490 342V450H-10Z', '#55b4b6', 6.5) + c('M40 396q6-12 12 0M226 408q6-12 12 0M330 390q6-12 12 0', '#8fe0c8', 5)) +
        bit(52, 152, 200, 200, '', 'parla pb') + svg('0 0 480 440', g(152, 366, mantar('#ff6fae', '#ffd0e6', '#ffe9f4'), 0, 1.62) + g(82, 378, mantar('#ffb545', '#ffe6b0', '#fff6d8'), -7, .78)) +
        bit(206, 256, 132, 132, '', 'parla tk', '', 1) + [[262, 226, 0, 54], [338, 256, 1.2, 46], [82, 246, 2.1, 50], [226, 300, .6, 40]].map(function (p) { return bit(p[0] - p[3] / 2, p[1] - p[3] / 2, p[3], p[3], '', 'top3', '', p[2]); }).join('') + svg('0 0 480 440', g(272, 376, mantar('#3fd9c8', '#c8fff2', '#eafffb'), 5, .95));
    }
  };

  /* ---------- yumurta: 120x150; f: ne kadar çatladı (0..1) ---------- */
  var YB = 'M60 6C92 6 112 58 112 92C112 126 88 144 60 144C32 144 8 126 8 92C8 58 28 6 60 6Z';
  var DESEN = {
    kir: ['#ffd9a8', '#f7b26c', function () { return [[34, 58, 0], [84, 44, 20], [62, 92, 10], [22, 104, 30], [100, 98, 0], [58, 134, 0], [58, 22, 0]].map(function (p) { return g(p[0], p[1], [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-8" rx="5" ry="6.500" fill="#fff" transform="rotate(' + a + ')"/>'; }).join('') + o(0, 0, 4.6, '#ff9f1c', 0), p[2], 1.12); }).join(''); }],
    kumsal: ['#fff1cf', '#f0cf94', function () { return c('M-6 54Q6 42 18 54T42 54T66 54T90 54T114 54T138 54', '#5fd8dc', 11) + c('M-6 106Q6 94 18 106T42 106T66 106T90 106T114 106T138 106', '#2fb8cf', 11) + [[34, 80, 8], [82, 78, -14], [60, 26, 0], [58, 130, 10]].map(function (p) { return g(p[0], p[1], y(YIL, '#ff9aa8', 0, ' stroke="#ff9aa8" stroke-width="12"'), p[2], .27); }).join(''); }],
    kar: ['#e4f2ff', '#a9c8f2', function () { return c('M-4 104L14 88L32 104L50 88L68 104L86 88L104 104L122 88', '#6fa8ee', 9) + [[36, 58], [84, 52], [60, 126], [58, 24]].map(function (p) { return g(p[0], p[1], [0, 60, 120].map(function (a) { return c('M0-12V12M-4-9L0-5L4-9M-4 9L0 5L4 9', '#5f97e6', 3.6, ' transform="rotate(' + a + ')"'); }).join('')); }).join(''); }],
    gece: ['#8d6fe8', '#5f45bd', function () { return [[34, 56, 0, .3], [86, 50, 14, .24], [62, 90, -8, .36], [22, 102, 10, .22], [100, 100, 0, .26], [56, 130, 0, .24], [58, 24, 0, .24]].map(function (p) { return g(p[0], p[1], y(YIL, '#ffe98a', 0, ' stroke="#ffe98a" stroke-width="12"'), p[2], p[3]); }).join(''); }]
  };
  var TEN = { kir: ['#ffa866', '#ffbf87'], kumsal: ['#ff8f9d', '#ffabb5'], kar: ['#f2c13c', '#f9d668'], gece: ['#93dd55', '#b2ec7d'] }; // çıkacak yavrunun rengi
  function kabuk(yer, d, ek) { var D = DESEN[yer], id = 'sk' + (++no); return '<defs><clipPath id="' + id + '"><path d="' + d + '"/></clipPath></defs><g' + (ek || '') + '><path d="' + d + '" fill="' + D[0] + '"/><g clip-path="url(#' + id + ')">' + D[2]() + '<path d="M108 30C116 70 108 118 60 128C40 132 20 124 6 108V156H126V30Z" fill="' + D[1] + '" opacity=".48"/></g>' + '<path d="' + d + '" stroke="' + INK + '" stroke-width="7.500"/></g>'; }
  var ALT = 'M9 90L24 101L37 88L51 103L66 89L80 102L95 89L111 96C111 127 88 144 60 144C32 144 8 126 9 90Z', UST = 'M9 90L24 101L37 88L51 103L66 89L80 102L95 89L111 96C113 60 92 6 60 6C28 6 8 56 9 90Z';
  function yumurta(yer, f) {
    var pr = c('M27 60C31 44 38 32 46 25', '#fff', 8, ' opacity=".95"') + c('M23 77L23 76', '#fff', 8, ' opacity=".95"'), s; f = +f || 0;
    if (f > .4) { var T = TEN[yer]; s = '<g transform="translate(9 21) scale(.85)">' + y('M12 96C8 50 32 30 60 30S112 50 108 98L96 118H24Z', '#4a2560', 0) + '<g class="bak">' + y('M20 108C14 62 34 42 60 42S106 62 100 108V124H22Z', T[0], 5) + c('M33 66C38 56 47 50 57 49', T[1], 7) + o(43, 68, 12.5, '#fff', 4, 13.5) + o(78, 68, 12.5, '#fff', 4, 13.5) + o(45, 69, 7.6, INK, 0, 8.8) + o(80, 69, 7.6, INK, 0, 8.8) + o(42, 65, 3.1, '#fff', 0) + o(77, 65, 3.1, '#fff', 0) + o(31, 82, 5.5, '#ff7f96', 0, 4) + o(91, 82, 5.5, '#ff7f96', 0, 4) + c('M53 80Q61 88 69 80', INK, 4) + '</g>' + kabuk(yer, ALT, ' transform="translate(0 9)"') + '<g class="kapak">' + kabuk(yer, UST, ' transform="translate(0 -48) rotate(5 60 60)"') + '<g transform="translate(0 -48) rotate(5 60 60)">' + c('M27 60C31 44 38 32 46 25', '#fff', 8, ' opacity=".95"') + '</g></g></g>'; }
    else { s = kabuk(yer, YB) + pr; if (f > 0) s += c('M106 74L94 84L84 69L71 86L60 73', INK, 6.5) + c('M84 69L87 57M71 86L69 97', INK, 5); }
    return svg('0 -4 120 154', s, 'yum');
  }
  function yariKabuk(yer) { return svg('0 74 120 76', kabuk(yer, 'M8 88L22 100L34 84L48 101L60 85L73 101L86 84L99 100L112 88C114 126 88 144 60 144C32 144 6 126 8 88Z'), 'yarim'); }
  /* yuva: arkası ve önü ayrı; içindeki arada durur */
  var YUVA = [svg('0 0 240 100', o(120, 40, 104, '#8a5530', 7.5, 26) + o(120, 44, 84, '#5b3422', 0, 16), 'ya'),
    svg('0 0 240 100', y('M12 38C20 62 60 70 120 70S220 62 228 38C240 72 200 96 120 96S0 72 12 38Z', '#d99a55', 7.5) + c('M26 60C60 80 150 84 214 60M20 52C50 70 90 76 130 76M60 86C110 94 170 88 206 74', '#b87538', 5.5) + c('M34 58C70 72 100 76 126 77M150 78C180 75 200 68 212 58', '#f6cc8b', 5) + c('M10 40L-4 30M228 42L244 34M196 90L210 98M40 86L28 96', INK, 10) + c('M10 40L-4 30M228 42L244 34M196 90L210 98M40 86L28 96', '#d99a55', 4), 'yo')];
  /* küçük yer simgesi: bu yavru nerede çıkacak */
  function rozet(yer) {
    var ic = { kir: y('M-34 14C-14 2 14 2 34 14L30 36H-30Z', '#46b54a', 0) + c('M0 26V4', '#2f8f3c', 6) + g(0, -4, papatya(), 0, .95),
      kumsal: y('M-38 14H38V38H-38Z', '#2fb6df', 0) + y('M-38 24C-16 14 16 14 38 24V38H-38Z', '#ffe6ad', 0) + c('M-3 22C-3 8 0-2 4-10', INK, 11) + c('M-3 22C-3 8 0-2 4-10', '#d9a06a', 6) + [[-158, 1], [-22, 1], [20, 1], [160, 1]].map(function (p) { return g(4, -11, y(Math.abs(p[0]) > 90 ? 'M0 0C8 12 22 12 30 0C20 2 8 2 0 0Z' : 'M0 0C8-12 22-12 30 0C20-2 8-2 0 0Z', '#46bf7a', 4.5), p[0]); }).join(''),
      kar: y('M-40 30L-4-22L14 4L22-6L44 30Z', '#8fabf0', 5) + y('M-4-22L8-5C3 0 0-6-5-1C-9 3-12-2-16-5Z', '#fff', 4.5) + y('M-40 24C-14 12 14 18 40 24V40H-40Z', '#fff', 0),
      gece: y('M8-26C-14-28-28-10-24 8C-20 26 2 32 18 20C2 18-6 6-4-6C-3-15 2-22 8-26Z', '#ffe98a', 5) + g(19, -6, y(YIL, '#fff3a6', 0, ' stroke="#fff3a6" stroke-width="12"'), 0, .3) + g(12, -24, y(YIL, '#fff3a6', 0, ' stroke="#fff3a6" stroke-width="12"'), 0, .18) }[yer], id = 'sr' + (++no);
    return svg('-50 -50 100 104', o(0, 4, 47, INK, 0) + o(0, 0, 47, INK, 0) + o(0, 0, 41, '#fff', 0) + '<defs><clipPath id="' + id + '"><circle r="36"/></clipPath></defs><g clip-path="url(#' + id + ')">' + o(0, 0, 37, { kir: '#7fd2fa', kumsal: '#8be0ff', kar: '#cfe4ff', gece: '#4a3bab' }[yer], 0) + ic + '</g>', 'rozet');
  }
  var KAPA = { // meyve düğmeleriyle aynı aile: harita → çarpı (çilek), sofra → tamam (kivi)
    harita: dugmeYuz('#c8283f', '#ff5a6b', '#ff8794', 'M72 70L128 126M128 70L72 126'), sofra: dugmeYuz('#3f8f2a', '#86d63c', '#b4ef6c', 'M66 100L90 124L136 74') };
  function dugmeYuz(koyu, ana, acik, d) { return svg('0 0 200 202', o(100, 111, 92, INK, 0, 87) + o(100, 98, 92, INK, 0) + o(100, 98, 84, koyu, 0) + o(99, 94, 77, ana, 0) + c('M38 68A70 70 0 0 1 74 34', '#fff', 9) + c('M88 29.500L89 29.400', '#fff', 9) + c('M52 122A56 56 0 0 0 148 122', acik, 8, ' opacity=".7"') + c(d, INK, 34, ' transform="translate(0 4)"') + c(d, INK, 33) + c(d, '#fff', 19)); }
  function tabak(i) { var m = ['<path d="M-46-34H46C46-6 28 14 0 14S-46-6-46-34Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="12"/><path d="M-46-34H46C46-6 28 14 0 14S-46-6-46-34Z" fill="#2fae4c"/><path d="M-39-34H39C39-10 24 7 0 7S-39-10-39-34Z" fill="#eafcc4"/><path d="M-34-34H34C34-12 21 2 0 2S-34-12-34-34Z" fill="#ff5370"/>' + c('M-16-20V-18M0-23V-21M16-20V-18M-8-9V-7M8-9V-7', INK, 6),
      o(0, -16, 32, '#ff9416', 6.5) + o(0, -16, 24, '#fff3cf', 0) + [0, 60, 120, 180, 240, 300].map(function (a) { return '<path d="M0-4L-8-20H8Z" fill="#ffae35" stroke="#ffae35" stroke-width="4" transform="translate(0 -16) rotate(' + a + ')"/>'; }).join(''),
      y('M0 16C-26 4-36-20-28-34C-18-46 18-46 28-34C36-20 26 4 0 16Z', '#ff4f5e', 6.5) + c('M-14-18V-17M2-22V-21M16-16V-15M-5-4V-3M9-3V-2', '#ffe48a', 6) + y('M0-34L-22-36L-10-44L-8-54L2-46L14-54L12-44L24-36Z', '#5cc83e', 5.5)][i];
    return svg('-100 -62 200 100', o(0, 16, 92, INK, 0, 22) + o(0, 11, 92, '#fff', 6.5, 21) + o(0, 9, 66, '#d9ecfb', 0, 12) + g(0, 0, m), 'tabak'); }
  function sandalye(i) { var r = [['#ff8a5c', '#e8643c'], ['#ffd23f', '#f0ac1c'], ['#4fd0c4', '#259fa6']][i]; return svg('0 0 300 300', y('M30 330V120C30 40 80 14 150 14S270 40 270 120V330Z', r[1], 9) + y('M52 330V128C52 62 92 38 150 38S248 62 248 128V330Z', r[0], 0) + c('M66 118C72 82 94 62 124 56', '#fff', 10, ' opacity=".75"') + g(150, 14, papatya(), 0, 1.15), 'sand'); }

  /* ---------- DOM ---------- */
  function yap(sinif, ana, ic, etiket) { var d = document.createElement(etiket || 'div'); d.className = sinif; if (ic) d.innerHTML = ic; if (ana) ana.appendChild(d); return d; }
  function buton(sinif, ana, ic, ad) { var b = yap(sinif, ana, ic, 'button'); b.type = 'button'; b.setAttribute('aria-label', ad); return b; }
  function yavruHtml() { return '<i class="yv"><img alt="" draggable="false"><img alt="" draggable="false" class="kr"></i>'; }
  function yavruKoy(kap, ad) { var L = kap.querySelectorAll('img'); if (kap.dataset.ad === ad) return; kap.dataset.ad = ad || ''; if (!ad) return; L[0].onerror = function () { L[0].style.visibility = 'hidden'; }; L[0].onload = function () { L[0].style.visibility = ''; }; L[0].src = 'resim/yavru_' + ad + '.png'; if (L[1]) { L[1].classList.remove('var'); L[1].onload = function () { L[1].classList.add('var'); }; L[1].onerror = function () { }; L[1].src = 'resim/yavru_' + ad + '_kirp.png'; } }
  function ses(ad, v) { v = v || {}; v.ad = ad; MV.olay('secimSes', v); }
  function sonra(f, ms) { zaman.push(setTimeout(f, ms)); }
  function oyna(d, K, ms, ek) { if (!d || !d.animate) return null; var a = {}; a.duration = ms; a.easing = 'ease-out'; for (var k in ek || {}) a[k] = ek[k]; return d.animate(K, a); }
  function sac(x, z, n, boy) { // yıldız patlaması
    var R = ['#ffd52e', '#ff6f91', '#6fd8ff', '#9be15d', '#ffa53d'];
    for (var i = 0; i < n; i++) (function (i) { var d = yap('kivil', kok, svg('-50 -50 100 100', yildiz(R[i % 5]))), a = i / n * 6.2832 + .3, r = boy * (i % 2 ? 1 : .68), b = boy * (i % 3 ? .20 : .28), X = Math.cos(a) * r, Y = Math.sin(a) * r; d.style.cssText = 'left:' + x + 'px;top:' + z + 'px;width:' + b + 'px;margin:' + -b / 2 + 'px';
      var q = oyna(d, [{ transform: 'translate(0,0) scale(.2)', opacity: 1 }, { transform: 'translate(' + X * .8 + 'px,' + (Y * .8 - boy * .1) + 'px) scale(1.1) rotate(' + (i % 2 ? 90 : -90) + 'deg)', opacity: 1, offset: .45 }, { transform: 'translate(' + X + 'px,' + (Y + boy * .22) + 'px) scale(0) rotate(' + (i % 2 ? 200 : -200) + 'deg)', opacity: 1 }], 820 + i % 3 * 90, { fill: 'both', easing: 'cubic-bezier(.2,.7,.4,1)' }); if (q) q.onfinish = function () { d.remove(); }; else d.remove(); })(i);
  }
  function catlak(yer) { return MV.kis((KY.v.yumurta[yer] || 0) / Math.max(1, KY.gerek()), 0, 1); }

  function kur() { // bir kez; ekran kapalıyken display:none olduğundan yük getirmez
    if (kurulu) return; kurulu = true;
    if (!document.querySelector('link[href*="secim.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'secim.css'; document.head.appendChild(l); }
    kok = document.createElement('div'); kok.id = 'secim'; kok.setAttribute('data-dugme', ''); document.body.appendChild(kok); kok.addEventListener('contextmenu', function (e) { e.preventDefault(); }); kok.addEventListener('dragstart', function (e) { e.preventDefault(); });
    /* harita */
    var h = el.harita = yap('sc harita', kok, '<div class="kagit"></div><svg class="iz" fill="none" aria-hidden="true"></svg>'); el.iz = h.querySelector('.iz'); el.yer = {};
    YERLER.forEach(function (yer, i) {
      var b = el.yer[yer] = buton('yer y-' + yer, h, '<div class="cer"><div class="ic"><div class="dunya">' + SAHNE[yer]() + '</div><div class="uclu">' + [0, 1, 2].map(yavruHtml).join('') + '</div></div></div><div class="yuva"><div class="ytut">' + YUVA[0] + '<div class="icinde"></div>' + YUVA[1] + '</div></div>', AD[yer]); b.style.setProperty('--i', i); dokun(b, function () { yerSec(yer, b); });
    });
    /* sofra */
    var s = el.sofra = yap('sc sofra', kok, '<div class="gokyuzu">' + svg('0 0 480 200', g(80, 60, bulut(1), 0, .8) + g(404, 46, bulut(1), 0, .62) + g(250, 34, bulut(), 0, .34), 'bl') + '</div><div class="tepe t1"></div><div class="tepe t2"></div><div class="tepe t3"></div><div class="cicek">' + [[3, 26, 1, '#fff'], [32.500, 34, .9, '#ffb3d1'], [36, 128, 1.15, '#ffe27a'], [64.500, 122, 1.05, '#fff'], [67, 26, .95, '#ffb3d1'], [97, 30, 1, '#fff']].map(function (p) { return '<div style="left:' + p[0] + '%;top:' + p[1] + '%;width:calc(54px*var(--b)*' + p[2] + ')">' + svg('-30 -30 60 74', c('M0 42V6', INK, 12) + c('M0 42V6', '#3f9f3c', 5.5) + y('M0 34C8 20 20 20 24 24C20 34 10 38 0 36Z', '#4fc04e', 4.5) + papatya(p[3])) + '</div>'; }).join('') + '</div>'); el.bek = []; el.otur = [];
    for (var i = 0; i < 4; i++) { var b = buton('bek', s, '<div class="isik"><img alt="" draggable="false" src="resim/isik_isin.png"></div><div class="ytut">' + YUVA[0] + '<div class="kes"><div class="icinde"></div></div>' + YUVA[1] + '</div><div class="rz"></div>', ''); b.style.setProperty('--i', i); el.bek.push(b); }
    for (i = 0; i < 3; i++) { b = buton('otur', s, sandalye(i) + '<div class="kap"><div class="icinde">' + yavruHtml() + '</div></div>', ''); b.style.setProperty('--i', i); el.otur.push(b); }
    el.masa = yap('masa', s, '<div class="ustu"></div><div class="onu"></div>'); el.tabak = [0, 1, 2].map(function (i) { return yap('tb', s, tabak(i)); });
    el.tasi = yap('tasi', s, '<div class="tic">' + yavruHtml() + '</div>');
    ['harita', 'sofra'].forEach(function (e) { dokun(buton('kapa', el[e], '<i>' + KAPA[e] + '</i>', e === 'harita' ? 'Kapat' : 'Tamam'), function () { MV.olay('arayuz', { ad: 'dugme' }); kapat(); }); });
    s.addEventListener('pointerdown', sBas); s.addEventListener('pointermove', sCek); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (a) { s.addEventListener(a, sBirak); });
    addEventListener('keydown', function (e) { if (MV.secim.acik && e.key === 'Escape') { e.stopImmediatePropagation(); kapat(); } }, true);
    kok.addEventListener('pointerdown', function (e) { var t = performance.now(); if (t < yutT) { yutT = Math.max(yutT, t + 350); e.stopImmediatePropagation(); e.preventDefault(); } }, true); // ekranı açan çift dokunuş kart seçmesin
    ['pointerdown', 'pointermove', 'pointerup', 'keydown'].forEach(function (a) { kok.addEventListener(a, function (e) { e.stopPropagation(); }); }); // arkadaki oyun duymasın
    ['pembe', 'turkuaz', 'ay', 'top', 'madalyon'].forEach(function (a) { new Image().src = 'resim/isik_' + a + '.png'; });
    KY.v.acik.forEach(function (ad) { ['', '_kirp'].forEach(function (k) { new Image().src = 'resim/yavru_' + ad + k + '.png'; }); });
  }
  function dokun(b, is) { // basınca çöker, üstünde bırakınca çalışır (parmak biraz kaysa da)
    var id = null, son = 0; function bitir() { id = null; b.classList.remove('bas'); } function calis() { var t = performance.now(); if (t - son < 350 || !MV.secim.acik) return; son = t; is(); }
    b.addEventListener('pointerdown', function (e) { if (id !== null || (e.pointerType === 'mouse' && e.button)) return; id = e.pointerId; try { b.setPointerCapture(id); } catch (x) { } b.classList.add('bas'); });
    b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; bitir(); var k = b.getBoundingClientRect(), p = 24; if (e.clientX > k.left - p && e.clientX < k.right + p && e.clientY > k.top - p && e.clientY < k.bottom + p) calis(); });
    ['pointercancel', 'lostpointercapture'].forEach(function (a) { b.addEventListener(a, function (e) { if (e.pointerId === id) bitir(); }); });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); calis(); } });
  }

  /* ---------- harita ---------- */
  function yuvaDoldur(kap, yer) { // yumurta ya da çıkan yavru
    var var_ = KY.yumurtaVar(yer), f = catlak(yer), an = var_ ? 'y' + f.toFixed(2) : 'c'; kap.classList.toggle('sofrada', KY.v.sofra.indexOf(MV.YERLER[yer].yumurta) >= 0); if (kap.dataset.an === an) return; var ic = kap.querySelector('.icinde'); kap.classList.toggle('cikti', !var_); kap.classList.toggle('catlak', var_ && f > 0);
    kap.dataset.an = an; ic.innerHTML = var_ ? yumurta(yer, f) : yavruHtml() + yariKabuk(yer); ic.removeAttribute('data-ad'); if (!var_) yavruKoy(ic, MV.YERLER[yer].yumurta);
  }
  function haritaDoldur() {
    YERLER.forEach(function (yer) { var b = el.yer[yer], s = yer === KY.v.yer; b.classList.toggle('secili', s); b.setAttribute('aria-pressed', s); yuvaDoldur(b.querySelector('.yuva'), yer); var U = b.querySelectorAll('.uclu .yv'); KY.v.sofra.forEach(function (ad, i) { yavruKoy(U[i], ad); }); });
  }
  var mesgul = false, bekYer = null;
  function yerSec(yer, b) { // kutla, kapan; `yerSec` kapanırken yayılır ki arkadaki renkli geçiş görünsün
    if (mesgul) return; mesgul = true; var k = b.getBoundingClientRect(), ayni = b.classList.contains('secili'); ses('yer', { yer: yer });
    oyna(b.querySelector('.cer'), [{ transform: 'scale(.95,.93)' }, { transform: 'scale(1.05,1.07)', offset: .35 }, { transform: 'scale(.985,.975)', offset: .65 }, { transform: 'none' }], 620);
    oyna(b.querySelector('.ytut'), [{ transform: 'none' }, { transform: 'translateY(-22%) rotate(-7deg)', offset: .3 }, { transform: 'translateY(0) scale(1.08,.9)', offset: .6 }, { transform: 'none' }], 640);
    sac(k.left + k.width / 2, k.top + k.height * .45, 14, Math.min(k.width, k.height) * .62);
    if (!ayni) { bekYer = yer; YERLER.forEach(function (a) { el.yer[a].classList.toggle('secili', a === yer); }); } sonra(kapat, ayni ? 750 : 1150);
  }
  function yerBildir() { if (!bekYer) return; var yer = bekYer; bekYer = null; MV.olay('yerSec', { yer: yer }); if (KY.v.yer !== yer) { KY.v.yer = yer; KY.yaz(); } }

  /* ---------- sofra ---------- */
  var bekL = [], yas = [], kalkik = -1, ilkSofra = '', P = new Map(), tas = null, kalkT = 0;
  function acikMi(ad) { return KY.v.acik.indexOf(ad) >= 0; }
  function bekDoldur(i) {
    var b = el.bek[i], ad = bekL[i], ic = b.querySelector('.icinde'), var_ = acikMi(ad), yer = EV[ad], an = ad + var_ + (yer ? catlak(yer) : ''); if (b.dataset.an === an) return; b.dataset.an = an; b.classList.toggle('yumurtali', !var_); b.classList.toggle('yeni', KY.v.yeni === ad); b.setAttribute('aria-label', var_ ? AD[ad] : 'Yumurta: ' + AD[yer]);
    ic.removeAttribute('data-ad'); if (var_) { ic.innerHTML = yavruHtml(); yavruKoy(ic, ad); b.querySelector('.rz').innerHTML = ''; } else { ic.innerHTML = yumurta(yer, catlak(yer)); b.querySelector('.rz').innerHTML = rozet(yer); }
  }
  function oturDoldur(i) { var ad = KY.v.sofra[i], b = el.otur[i]; yavruKoy(b.querySelector('.icinde'), ad); b.setAttribute('aria-label', AD[ad]); }
  function sofraDoldur() {
    bekL = MV.YAVRULAR.filter(function (a) { return KY.v.sofra.indexOf(a) < 0; }); if (yas.slice().sort().join() !== KY.v.sofra.slice().sort().join()) yas = KY.v.sofra.slice(); ilkSofra = KY.v.sofra.join(); kaldir(-1);
    for (var i = 0; i < 4; i++) { el.bek[i].dataset.an = ''; bekDoldur(i); } for (i = 0; i < 3; i++) oturDoldur(i);
  }
  function icinde(b) { return b.querySelector('.icinde'); }
  function degis(b, doldur, gecik) { // aşağı saklanır, değişir, yaylanarak çıkar
    var n = b._n = (b._n || 0) + 1, ic = icinde(b); b.classList.add('degisiyor'); oyna(ic, [{ transform: 'none' }, { transform: 'translateY(-6%) scale(.98,1.04)', offset: .25 }, { transform: 'translateY(104%)' }], 190, { fill: 'forwards', easing: 'ease-in', delay: gecik || 0 });
    sonra(function () { if (b._n !== n) return; doldur(); ic.getAnimations && ic.getAnimations().forEach(function (a) { a.cancel(); }); b.classList.remove('degisiyor'); oyna(ic, [{ transform: 'translateY(104%) scale(.9,1.1)' }, { transform: 'translateY(-13%) scale(.96,1.07)', offset: .45 }, { transform: 'translateY(3%) scale(1.05,.95)', offset: .7 }, { transform: 'none' }], 520); }, 200 + (gecik || 0));
  }
  function haber() { KY.yaz(); }
  function bildir() { // ekran kapanırken bir kez: eskisinin el sallayıp gidişi, yenisinin zıplayarak gelişi görünsün
    var s = KY.v.sofra.join(); if (s === ilkSofra) return; ilkSofra = s; MV.olay('sofraSec', { sofra: KY.v.sofra.slice() }); }
  function oturt(i, j) { // i: bekleyen, j: sandalye
    var gelen = bekL[i], giden = KY.v.sofra[j]; if (!acikMi(gelen)) return; KY.v.sofra[j] = gelen; bekL[i] = giden; yas = yas.filter(function (a) { return a !== giden; }); yas.push(gelen); if (KY.v.yeni === gelen) KY.v.yeni = null; kaldir(-1); ses('otur', { dino: gelen });
    degis(el.otur[j], function () { oturDoldur(j); }, 60); degis(el.bek[i], function () { bekDoldur(i); }); haber();
    sonra(function () { var k = el.otur[j].getBoundingClientRect(); sac(k.left + k.width / 2, k.top + k.height * .42, 10, k.width * .62); oyna(el.tabak[j].firstChild, [{ transform: 'none' }, { transform: 'translateY(-26%) rotate(8deg)', offset: .35 }, { transform: 'scale(1.08,.9)', offset: .7 }, { transform: 'none' }], 460); }, 330);
  }
  function yerDegis(a, b) { var s = KY.v.sofra, t = s[a]; s[a] = s[b]; s[b] = t; kaldir(-1); ses('otur', { dino: s[b] }); [a, b].forEach(function (j) { degis(el.otur[j], function () { oturDoldur(j); }); }); haber(); }
  function kaldir(j) { kalkik = j; clearTimeout(kalkT); el.otur.forEach(function (b, i) { b.classList.toggle('kalkik', i === j); }); el.sofra.classList.toggle('sec', j >= 0); if (j >= 0) kalkT = setTimeout(function () { kaldir(-1); }, 6000); }
  function bekBas(i) {
    var ad = bekL[i], b = el.bek[i]; if (acikMi(ad)) return oturt(i, kalkik >= 0 ? kalkik : KY.v.sofra.indexOf(yas[0]));
    ses('yumurta', { yer: EV[ad] }); oyna(icinde(b), [0, -13, 11, -9, 7, -4, 0].map(function (a, k) { return { transform: 'rotate(' + a + 'deg) translateY(' + (k % 2 ? -3 : 0) + '%)' }; }), 720, { easing: 'ease-in-out' }); oyna(b.querySelector('.rz'), [{ transform: 'none' }, { transform: 'scale(1.45) rotate(-8deg)', offset: .3 }, { transform: 'scale(1.3) rotate(8deg)', offset: .6 }, { transform: 'none' }], 1000);
  }
  function oturBas(j) {
    var b = el.otur[j]; ses('gidik', { dino: KY.v.sofra[j] }); kirp(b, 620); if (!b.classList.contains('degisiyor')) oyna(b.querySelector('.yv'), [{ transform: 'none' }, { transform: 'rotate(-6deg) scale(.96,1.07)', offset: .22 }, { transform: 'rotate(5deg) scale(1.05,.94)', offset: .45 }, { transform: 'rotate(-3deg) scale(.98,1.04)', offset: .68 }, { transform: 'none' }], 680);
    if (bekL.some(acikMi)) kaldir(kalkik === j ? -1 : j); // yer değiştirebileceği biri varsa ayağa kalkar
  }
  /* parmak: kısa dokunuş ya da sürükleme */
  function kim(t) { var b = t.closest && t.closest('.bek,.otur'); if (!b) return null; var i = el.bek.indexOf(b); return i >= 0 ? { b: b, tur: 'bek', i: i } : { b: b, tur: 'otur', i: el.otur.indexOf(b) }; }
  function sBas(e) { if (!MV.secim.acik || (e.pointerType === 'mouse' && e.button)) return; var k = kim(e.target); if (!k) return; k.x = e.clientX; k.y = e.clientY; P.set(e.pointerId, k); try { k.b.setPointerCapture(e.pointerId); } catch (x) { } k.b.classList.add('bas'); }
  function sCek(e) {
    var k = P.get(e.pointerId); if (!k) return; var dx = e.clientX - k.x, dy = e.clientY - k.y;
    if (!k.sur) { if (tas || Math.hypot(dx, dy) < 22 || (k.tur === 'bek' && !acikMi(bekL[k.i]))) return; k.sur = tas = k; k.ad = k.tur === 'bek' ? bekL[k.i] : KY.v.sofra[k.i]; k.b.classList.remove('bas'); k.b.classList.add('bos'); yavruKoy(el.tasi.querySelector('.tic'), k.ad); el.tasi.classList.add('var'); el.sofra.classList.add('suruyor'); kaldir(-1); ses('tut', { dino: k.ad }); oyna(el.tasi.firstChild, [{ transform: 'scale(.6)' }, { transform: 'scale(1.1)', offset: .6 }, { transform: 'none' }], 260); }
    k.px = e.clientX; k.py = e.clientY; el.tasi.style.transform = 'translate(' + k.px + 'px,' + k.py + 'px)'; var h = hedef(k); el.otur.concat(el.bek).forEach(function (b) { b.classList.toggle('hedef', !!h && h.b === b); });
  }
  function hedef(k) { // bırakınca nereye: alt yarı → en yakın sandalye, üst yarı → en yakın bekleyen yavru
    var ust = k.py < (el.masaY || H) - el.oturBoy * 1.02, L = ust ? el.bek : el.otur, en = null, u = 1e9; L.forEach(function (b, i) { if (ust && !acikMi(bekL[i])) return; var q = b.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - k.px, (q.top + q.height / 2 - k.py) * .6); if (d < u) { u = d; en = { b: b, i: i, tur: ust ? 'bek' : 'otur' }; } });
    if (!en || en.b === k.b || (ust && (k.tur === 'bek' || u > el.bekBoy * 1.1))) return null; return en;
  }
  function sBirak(e) {
    var k = P.get(e.pointerId); if (!k) return; P.delete(e.pointerId); k.b.classList.remove('bas');
    if (!k.sur) { if (e.type !== 'pointerup') return; var t = performance.now(); if (t - (k.b._t || 0) < 260) return; k.b._t = t; return k.tur === 'bek' ? bekBas(k.i) : oturBas(k.i); }
    var h = e.type === 'pointerup' || e.type === 'lostpointercapture' ? hedef(k) : null; tas = null; el.sofra.classList.remove('suruyor'); el.otur.concat(el.bek).forEach(function (b) { b.classList.remove('hedef'); }); k.b.classList.remove('bos'); el.tasi.classList.remove('var'); ses('birak', { dino: k.ad });
    if (!h) return void oyna(icinde(k.b), [{ transform: 'translateY(70%)' }, { transform: 'translateY(-8%)', offset: .55 }, { transform: 'none' }], 380); // yuvasına döner
    if (k.tur === 'bek') oturt(k.i, h.i); else if (h.tur === 'bek') oturt(h.i, k.i); else yerDegis(k.i, h.i);
  }

  /* göz kırpma: iki resim arasında geçiş */
  function kirp(kap, ms) { var L = kap.querySelectorAll('.yv'); L.forEach(function (v) { if (!v.querySelector('.kr.var')) return; v.classList.add('kirpik'); setTimeout(function () { v.classList.remove('kirpik'); }, ms || 130); }); }
  function kirpDon() { if (!MV.secim.acik) return; var L = Array.prototype.filter.call(el[MV.secim.ekran].querySelectorAll('.yv'), function (v) { return v.offsetParent && v.querySelector('.kr.var'); }); if (L.length) { var v = L[Math.floor(Math.random() * L.length)]; v.classList.add('kirpik'); setTimeout(function () { v.classList.remove('kirpik'); }, 140); } sonra(kirpDon, 500 + Math.random() * 900); }

  /* ---------- yerleşim ---------- */
  function boyut() {
    if (!kurulu) return; W = kok.clientWidth || innerWidth; H = kok.clientHeight || innerHeight; var G = MV.guvenli || { ustPx: 36, altPx: 64 }, ust = Math.ceil(G.ustPx) + 6, alt = Math.ceil(G.altPx), b = MV.kis(Math.min(W, H) / 1024, .5, 1.15), kb = Math.max(108 * b, 76), yan = Math.max(16, 22 * b), boy = H - ust - alt;
    kok.style.setProperty('--b', b.toFixed(3)); kok.style.setProperty('--kb', kb + 'px'); kok.style.setProperty('--kx', yan + 'px'); kok.style.setProperty('--ky', ust + 'px');
    /* harita: en büyük kartları veren düzen; kapatma düğmesi ya yanda ya üstte */
    var en = null, ara = 34 * b, sark = .10; [[2, 2], [4, 1], [1, 4]].forEach(function (d) { [0, 1].forEach(function (ustte) {
      var gx = W - 2 * yan - (ustte ? 0 : 2 * (kb + 14 * b)), gy = boy - (ustte ? kb + 10 : 0), w = (gx - ara * (d[0] - 1)) / d[0], h = gy / d[1] - ara; w = Math.min(w, h * 1.31); h = Math.min(h, w * 1.2); var p = Math.min(w, h * 1.15); if (!en || p > en.p * 1.02) en = { p: p, w: w, h: h, d: d, ustte: ustte, gy: gy }; }); });
    var w = en.w, h = en.h, tw = en.d[0] * w + (en.d[0] - 1) * ara, adimY = h + ara * 1.1, th = en.d[1] * adimY, x0 = (W - tw) / 2, y0 = ust + (en.ustte ? kb + 10 : 0) + Math.max(0, (en.gy - th) / 2);
    YERLER.forEach(function (yer, i) { var kx = en.d[0] === 2 ? [0, 1, 0, 1][i] : en.d[0] === 4 ? i : 0, ky = en.d[0] === 2 ? [0, 0, 1, 1][i] : en.d[0] === 4 ? 0 : i, s = el.yer[yer].style, X = x0 + kx * (w + ara), Y = y0 + ky * adimY; s.left = X + 'px'; s.top = Y + 'px'; s.width = w + 'px'; s.height = h + 'px';
      var dn = el.yer[yer].querySelector('.dunya').style, g_ = Math.max(w, h * 480 / 440); dn.width = g_ + 'px'; dn.height = g_ * 440 / 480 + 'px'; }); kok.style.setProperty('--yb', Math.min(w * .40, h * .52) + 'px');
    el.iz.setAttribute('viewBox', '0 0 ' + W + ' ' + H); el.iz.innerHTML = ayaklar(x0, x0 + tw, b, ust + kb, H - alt);
    /* sofra */
    var dar = W < 560, n = dar ? 2 : 4, yanlar = dar || W < H ? 0 : 2 * (kb + 10), bw = Math.min((W - 2 * yan - yanlar) / n * .94, boy * (dar ? .19 : .335)), satir = dar ? 2 : 1, usb = W < H ? (dar ? 0 : kb + 8) : 0, os = Math.min((W - 2 * yan) / 3 * .92, (boy - usb - bw * satir * 1.0 - 18 * b) / 1.24), bosY = boy - usb - bw * satir - os * 1.24, by = ust + usb + bosY * .30, adim = (W - 2 * yan - yanlar - (dar ? kb : 0)) / n; adim = Math.min(adim, bw * 1.22);
    el.bek.forEach(function (d, i) { var s = d.style, k = i % n, r = Math.floor(i / n); s.width = s.height = bw + 'px'; s.left = W / 2 + (k - (n - 1) / 2) * adim - bw / 2 - (dar ? kb * .3 : 0) + 'px'; s.top = by + r * bw * 1.02 + 'px'; });
    var masa = H - alt - os * .24 - Math.max(0, bosY) * .22, oad = Math.min((W - 2 * yan) / 3, os * 1.24); el.masaY = masa; el.oturBoy = os; el.bekBoy = bw;
    el.otur.forEach(function (d, i) { var s = d.style; s.width = s.height = os + 'px'; s.left = W / 2 + (i - 1) * oad - os / 2 + 'px'; s.top = masa - os + 'px'; });
    el.masa.style.top = masa - 4 + 'px'; kok.style.setProperty('--ustu', os * .23 + 'px'); el.tabak.forEach(function (d, i) { var s = d.style; s.width = os * .56 + 'px'; s.left = W / 2 + (i - 1) * oad - os * .28 + 'px'; s.top = masa - os * .075 + 'px'; });
    var cimen = by + bw * satir * 1.02 - bw * .16; kok.style.setProperty('--c1', cimen - bw * .55 + 'px'); kok.style.setProperty('--c2', cimen + 'px'); kok.style.setProperty('--c3', kar(cimen, masa, .52) + 'px'); kok.style.setProperty('--ch', Math.max(0, masa - os * .86 - cimen - bw * .1) + 'px'); kok.style.setProperty('--ct', cimen + bw * .17 + 'px'); el.tasi.style.width = el.tasi.style.height = Math.max(bw * .92, 110) + 'px';
  }
  function kar(a, b, t) { return a + (b - a) * t; }
  function ayaklar(sol, sag, b, y0, y1) { // boş kalan yanlarda dinozor ayak izleri
    var s = '', q = 46 * b; if (sol < 84 * b) return ''; [[sol / 2, 1], [(W + sag) / 2, -1]].forEach(function (k) { for (var Y = y1 - q, i = 0; Y > y0 + q * (k[1] < 0 ? 1 : -.4); Y -= q * 1.75, i++) s += '<g transform="translate(' + (k[0] + (i % 2 ? 1 : -1) * q * .42) + ' ' + Y + ') rotate(' + (i % 2 ? 10 : -10) + ') scale(' + q / 60 + ')" fill="#efcf90"><path d="M0 26C-10 26-13 16-11 8C-20 4-28-6-27-15C-18-14-10-9-6-3C-7-14-5-26 0-32C5-26 7-14 6-3C10-9 18-14 27-15C28-6 20 4 11 8C13 16 10 26 0 26Z"/></g>'; }); return s;
  }

  /* ---------- aç / kapat ---------- */
  var kapT = 0, yutT = 0;
  function ac(ad) {
    if (ad !== 'sofra') ad = 'harita'; kur(); isitBitir(); yerBildir(); if (ilkSofra) bildir(); if (MV.secim.acik && MV.secim.ekran === ad) return; clearTimeout(kapT); zaman.forEach(clearTimeout); zaman = []; mesgul = false; P.clear(); tas = null; el.tasi.classList.remove('var');
    yutT = performance.now() + 650; MV.secim.acik = true; MV.secim.ekran = ad; el.harita.classList.toggle('gor', ad === 'harita'); el.sofra.classList.toggle('gor', ad === 'sofra'); kok.classList.add('gor'); kok.classList.remove('gidiyor', 'geldi'); void kok.offsetWidth; boyut(); if (ad === 'harita') haritaDoldur(); else sofraDoldur();
    kok.classList.add('geldi'); ses('ac', { ekran: ad }); MV.olay('secim', { ad: ad, acik: true }); sonra(kirpDon, 900); sonra(function () { MV.secim.ortuyor = true; }, 420);
    if (ad === 'sofra') sonra(function () { if (KY.v.yeni) { KY.v.yeni = null; KY.yaz(); } }, 1200); // yeni yavru gösterildi (ışığı ekran kapanana dek kalır)
  }
  function kapat() {
    if (!MV.secim.acik) return; var ad = MV.secim.ekran; MV.secim.acik = MV.secim.ortuyor = false;  zaman.forEach(clearTimeout); zaman = []; P.clear(); if (tas) { tas.b.classList.remove('bos'); tas = null; el.tasi.classList.remove('var'); el.sofra.classList.remove('suruyor'); }
    kok.classList.add('gidiyor'); ses('kapa', { ekran: ad }); MV.olay('secim', { ad: ad, acik: false }); setTimeout(ad === 'sofra' ? bildir : yerBildir, 160);
    kapT = setTimeout(function () { kok.classList.remove('gor', 'gidiyor', 'geldi'); kok.querySelectorAll('.kivil').forEach(function (d) { d.remove(); }); el.otur.concat(el.bek).forEach(function (b) { b.classList.remove('degisiyor'); icinde(b).getAnimations && icinde(b).getAnimations().forEach(function (a) { a.cancel(); }); }); }, 300);
  }
  MV.secim = { acik: false, ortuyor: false /* ekranı tümüyle kapladı: arkada çizim gerekmez */, ekran: '', ac: ac, kapat: kapat, rozet: rozet, yumurta: yumurta };
  /* ısıtma: tarayıcı bir çizim türünü ilk kez boyarken ekran kartı programını derler (ekran takılır). Yükleme perdesi varken iki ekran neredeyse saydam
     boyanır; yükleme beklemez, perde kalkınca biter. Yuvarlak ışıklar CSS radial-gradient OLMASIN: tek başına 130 ms derlenir (secim/isik.py resmi çizer). */
  var isiT = 0, isiniyor = false;
  function isitEkran(e) { el.harita.classList.toggle('gor', e === 'harita'); el.sofra.classList.toggle('gor', e === 'sofra'); kok.classList.remove('geldi'); kok.classList.add('gor', 'isit'); boyut(); if (e === 'harita') haritaDoldur(); else { sofraDoldur(); ilkSofra = ''; } kok.classList.add('geldi'); }
  function isit() { if (MV.hazir || MV.secim.acik) return; kur(); isiniyor = true; isitEkran('harita'); isiT = setTimeout(function () { isitEkran('sofra'); isiT = setTimeout(isitBitir, 700); }, 900); }
  function isitBitir() { clearTimeout(isiT); if (!isiniyor) return; isiniyor = false; kok.classList.remove('isit', 'gor', 'geldi'); el.harita.classList.remove('gor'); el.sofra.classList.remove('gor'); }
  setTimeout(isit, 0); MV.on('acildi', isitBitir); MV.on('hazir', function () { setTimeout(kur, 1200); });
  MV.ekle({ ad: 'secim', sira: 96, boyut: function () { if (kurulu && MV.secim.acik) boyut(); } });
})();
