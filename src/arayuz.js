/* Arayüz: menü, puan, durdurma, son ekran. Harf ve rakamlar yazı tipi değil, burada çizilen kalın çizgilerdir (her cihazda aynı görünür).
   Oyunu değiştirmez; yalnız `basla durdur devam menu tekrar` ister, `mod` ve `puan` dinler. Ek olaylar: `ayar` {muzik,efekt,ses}, `arayuz` {ad:'dugme'|'say'|'rekor'}. Sahibi: arayuz ajanı. */
(function () {
  'use strict';
  var INK = '#2b1540', kok, el = {}, mod = '', sonMod = '', W = 0, H = 0;

  /* ---------- harfler: [genişlik, iskelet yolu, ince ek yol] · taban y=100 ---------- */
  var HARF = {
    F: [64, 'M12 100V14H56M12 57H47'], e: [62, 'M9 66H53C53 44 45 31 31 31C16 31 8 46 8 66C8 88 18 100 33 100C41 100 47 97 52 91'],
    z: [62, 'M10 32H52L10 100H54'], a: [64, 'M54 32V100M54 66C54 44 45 31 31 31C16 31 8 46 8 66C8 86 16 100 31 100C45 100 54 88 54 66'],
    M: [94, 'M12 100V14L47 70L82 14V100'], y: [64, 'M9 32L33 88M57 32L33 96C27 112 19 121 6 119'], v: [64, 'M9 32L32 98L55 32'],
    'Ş': [66, 'M56 26C51 17 43 12 33 12C19 12 11 20 11 31C11 54 57 47 57 73C57 86 47 93 33 93C21 93 12 89 7 80', 'M34 100V112C48 113 47 131 27 129'],
    'ö': [74, ''], l: [34, 'M12 10V84C12 95 17 100 27 100'], n: [64, 'M11 100V32M11 62C13 42 22 31 35 31C48 31 54 41 54 57V100'], i: [24, 'M12 38V100'], ' ': [30, '']
  };
  var RAKAM = {
    0: [62, 'M31 12C14 12 9 34 9 56C9 78 14 100 31 100C48 100 53 78 53 56C53 34 48 12 31 12Z'], 1: [40, 'M9 31L27 14V100'],
    2: [64, 'M10 33C12 20 21 12 33 12C46 12 54 21 54 34C54 53 30 70 10 100H56'], 3: [62, 'M9 22C15 15 22 12 31 12C44 12 51 20 51 32C51 45 42 53 28 53C44 53 54 62 54 76C54 91 44 100 30 100C20 100 12 96 7 88'],
    4: [66, 'M43 100V14L8 74H58'], 5: [62, 'M50 14H17L13 52C19 46 25 44 32 44C46 44 54 55 54 71C54 89 44 100 30 100C20 100 12 96 8 89'],
    6: [62, 'M49 21C44 15 38 12 32 12C16 12 9 32 9 62C9 87 17 100 32 100C46 100 54 90 54 75C54 60 46 50 33 50C20 50 11 58 9 70'], 7: [62, 'M9 14H54L26 100'],
    8: [64, 'M32 53C20 53 13 44 13 33C13 21 20 12 32 12C44 12 51 21 51 33C51 44 44 53 32 53C17 53 9 63 9 76C9 90 18 100 32 100C46 100 55 90 55 76C55 63 47 53 32 53Z'],
    9: [62, 'M13 91C18 97 24 100 30 100C46 100 53 80 53 50C53 25 45 12 30 12C16 12 8 22 8 37C8 52 16 62 29 62C42 62 51 54 53 42']
  };
  /* renk: [ana, gölge, açık, çekirdek] */
  var R = { karpuz: ['#ff4f6e', '#d42a5c', '#ff8b9b', '#5a1238'], portakal: ['#ff9f1c', '#e8710a', '#ffc457', ''], limon: ['#ffdf3a', '#f5ae14', '#fff08a', ''], kivi: ['#8fdc3c', '#4fae2c', '#c3f277', '#245c1c'],
    deniz: ['#33d1c9', '#149aa6', '#86efe2', ''], uzum: ['#a972f5', '#7440cc', '#cfa8ff', ''], cilek: ['#ff5a4a', '#d62a36', '#ff9582', '#ffe48a'], beyaz: ['#ffffff', '#cfc4ee', '#ffffff', ''] };
  function cizgi(d, r, kal, ek) { // mürekkep + gölge + ana renk + çekirdek + parıltı
    var K = PAR[d] || [-3, 17, 9], dol = DOLU[d] ? ' fill="' + INK + '"' : '', p = function (renk, g, x, y, e) { return '<path d="' + d + '" stroke="' + renk + '" stroke-width="' + g + '"' + (x || y ? ' transform="translate(' + x + ' ' + y + ')"' : '') + (e || '') + '/>'; };
    return (ek === 2 ? '' : p(INK, kal + 13, 0, 7, dol) + p(INK, kal + (d === HARF['Ş'][1] ? 14 : 12), 0, 0, dol)) + (ek === 3 ? '' : p(r[1], kal, 0, 0) + p(r[0], kal - 6, -1.2, -2.4) + (ek === 1 || ek === 3 ? '' : (r[3] ? p(r[3], 5, 0, 0, ' stroke-dasharray=".1 21" stroke-dashoffset="-12"') : '') + p('#fff', 4.6, -4.4, -5.2, ' stroke-dasharray="' + K[1] + ' ' + K[2] + ' .1 900" stroke-dashoffset="' + K[0] + '" opacity=".92"')));
  }
  /* parıltının yol üstündeki yeri (harfin sol üstüne düşsün): [-başlangıç, uzunluk, ara] */
  var DOLU = {}; [0, 6, 8, 9].forEach(function (i) { DOLU[RAKAM[i][1]] = 1; }); // küçük göbeklerde gökyüzü kırıntısı kalmasın
  var PAR = {}; PAR[HARF.e[1]] = [-88, 20, 9]; PAR[HARF.a[1]] = [-84, 22, 9]; PAR[HARF.F[1]] = [-8, 42, 10]; PAR[HARF.M[1]] = [-6, 40, 10]; PAR[HARF['Ş'][1]] = [-26, 18, 9]; PAR[HARF.z[1]] = [-1, 18, 9];
  function svg(vb, ic, sinif) { return '<svg class="' + (sinif || '') + '" viewBox="' + vb + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg>'; }
  function halka(cx, cy, r, renk) { // turunçgil çarkı: dilimler
    var s = '<circle cx="' + cx + '" cy="' + (cy + 5) + '" r="' + (r + 5) + '" fill="' + INK + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 5) + '" fill="' + INK + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + renk[0] + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r * .86 + '" fill="#fff3cf"/>', n = 8;
    for (var i = 0; i < n; i++) { var a = (i + .5) / n * 6.2832, b = 6.2832 / n / 2 * .80, q = r * .78, k = r * .14, P = function (t, m) { return (cx + Math.cos(t) * m).toFixed(1) + ' ' + (cy + Math.sin(t) * m).toFixed(1); };
      s += '<path d="M' + P(a, k) + 'L' + P(a - b, q) + 'A' + q + ' ' + q + ' 0 0 1 ' + P(a + b, q) + 'Z" fill="' + (Math.sin(a) > .3 ? renk[1] : renk[2]) + '" stroke="' + (Math.sin(a) > .3 ? renk[1] : renk[2]) + '" stroke-width="' + r * .05 + '"/>'; }
    return s;
  }
  function harfCiz(h, renk) {
    var g = HARF[h], r = R[renk], ic = '';
    if (h === 'ö') ic = halka(37, 66, 39, ['#ff9f1c', '#ff9a2b', '#ffb649']) + ['18 14', '56 14'].map(function (m, i) { return '<g transform="translate(' + m + ') rotate(' + (i ? 28 : -28) + ')"><path d="M0 13C-13 5-11-9 0-17C11-9 13 5 0 13Z" fill="#6ccf3a" stroke="' + INK + '" stroke-width="6"/><path d="M0 8V-7" stroke="#2f8f2e" stroke-width="3"/></g>'; }).join('');
    else { ic = g[2] ? cizgi(g[1], r, 23, 3) + cizgi(g[2], r, 13, 1) + cizgi(g[1], r, 23, 2) : cizgi(g[1], r, 23);
      if (h === 'i') ic += '<g transform="translate(12 6)"><circle r="15" fill="' + INK + '"/><circle r="9.6" fill="#ff4f6e"/><circle cx="-3" cy="-3.4" r="2.8" fill="#fff"/><path d="M2-10C5-20 13-22 19-20C17-12 10-8 2-10Z" fill="#6ccf3a" stroke="' + INK + '" stroke-width="4.5"/></g>'; }
    return svg('-10 -20 ' + (g[0] + 20) + ' 165', ic);
  }
  function rakamCiz(r, renk) { return svg('-10 -8 ' + (RAKAM[r][0] + 20) + ' 128', cizgi(RAKAM[r][1], R[renk || 'beyaz'], 24, 1)); }
  function sayiYaz(d, n) { // yalnız değişen basamağı yeniden çizer
    var s = String(Math.max(0, Math.round(n))), c = d.children; if (d.dataset.n === s) return; d.dataset.n = s;
    while (c.length > s.length) d.removeChild(d.lastChild);
    for (var i = 0; i < s.length; i++) { var b = c[i] || d.appendChild(document.createElement('span')); if (b.dataset.r !== s[i]) { b.dataset.r = s[i]; b.style.width = (RAKAM[s[i]][0] + 20) / 100 + 'em'; b.innerHTML = rakamCiz(s[i], d.dataset.renk); } }
  }

  /* ---------- simgeler ---------- */
  var cekirdek = function (L, r) { return L.map(function (c) { return '<path transform="translate(' + c[0] + ' ' + c[1] + ') rotate(' + (c[2] || 0) + ') scale(' + r + ')" d="M0-7C5 0 5 6 0 6C-5 6-5 0 0-7Z" fill="' + INK + '"/>'; }).join(''); };
  function dilimKarpuz() { return svg('0 0 120 84', '<path d="M8 13H112C112 48 90 77 60 77S8 48 8 13Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="13"/><path d="M8 13H112C112 48 90 77 60 77S8 48 8 13Z" fill="#2fae4c"/><path d="M15 13H105C105 44 86 69 60 69S15 44 15 13Z" fill="#eafcc4"/><path d="M21 13H99C99 41 82 62 60 62S21 41 21 13Z" fill="#ff5370"/><path d="M21 13H99L97 24H23Z" fill="#ff8294"/>' + cekirdek([[41, 32, 12], [60, 28], [79, 32, -12], [51, 47, 8], [69, 47, -8]], .85)); }
  function yildiz(renk) { return svg('-52 -52 104 104', '<path transform="translate(0 4)" d="' + YIL + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="22"/><path d="' + YIL + '" fill="' + (renk || '#ffd52e') + '" stroke="' + INK + '" stroke-width="20"/><path d="' + YIL + '" fill="#ffd52e" stroke="#ffd52e" stroke-width="8"/><path d="M-13-10L-4-27" stroke="#fffbe0" stroke-width="7"/><path d="M27 1L15 13L18 28" stroke="#f5a614" stroke-width="7"/>'); }
  var YIL = (function () { var s = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 36; s += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return s + 'Z'; })();
  /* beyaz işaretler: mürekkep konturlu */
  function isaret(d, dolu, g) { g = g || 15; var p = function (r, k, y) { return '<path d="' + d + '" stroke="' + r + '" stroke-width="' + k + '" fill="' + (dolu ? r : 'none') + '"' + (y ? ' transform="translate(0 ' + y + ')"' : '') + '/>'; }; return p(INK, g + 13, 4) + p(INK, g + 12) + p('#fff', g); }
  function okIsaret() { var y = 'M133 114A37 37 0 1 1 121 68', u = 'M143 84L133 51L108 84Z', p = function (r, k, t) { return '<g transform="translate(0 ' + t + ')" stroke="' + r + '"><path d="' + y + '" stroke-width="' + (17 + k) + '"/><path d="' + u + '" fill="' + r + '" stroke-width="' + (7 + k) + '"/></g>'; }; return p(INK, 13, 4) + p(INK, 12, 0) + p('#fff', 0, 0); }
  var ISARET = {
    oynat: isaret('M88 66L142 100L88 134Z', 1, 18), tekrar: okIsaret(),
    ev: isaret('M60 100L100 64L140 100M74 98V136H126V98', 0, 15)
  };
  function meyveDugme(tur, isr) { // kesilmiş meyve yüzü = düğme
    var s = '<ellipse cx="100" cy="111" rx="92" ry="87" fill="' + INK + '"/><circle cx="100" cy="98" r="92" fill="' + INK + '"/>', i, a;
    if (tur === 'karpuz') {
      s += '<circle cx="100" cy="98" r="84" fill="#1f9a45"/>';
      for (i = 0; i < 14; i++) { a = i / 14 * 6.2832; s += '<path d="M' + (100 + 83 * Math.cos(a - .1)).toFixed(1) + ' ' + (98 + 83 * Math.sin(a - .1)).toFixed(1) + 'L' + (100 + 72 * Math.cos(a)).toFixed(1) + ' ' + (98 + 72 * Math.sin(a)).toFixed(1) + 'L' + (100 + 83 * Math.cos(a + .1)).toFixed(1) + ' ' + (98 + 83 * Math.sin(a + .1)).toFixed(1) + 'Z" fill="#7ddb55"/>'; }
      s += '<circle cx="100" cy="98" r="74" fill="#eafcc4"/><circle cx="100" cy="98" r="66" fill="#e63560"/><circle cx="99" cy="95" r="62" fill="#ff5370"/>';
      var C = []; for (i = 0; i < 11; i++) { a = i / 11 * 6.2832 + .28; if (isr === 'oynat' && Math.sin(a) > .9) continue; if (isr === 'oynat' && Math.cos(a) > -.62 && !(Math.abs(Math.sin(a)) > .82 && Math.cos(a) > .1) && !(Math.abs(Math.sin(a)) > .5 && Math.cos(a) > .4)) continue; C.push([100 + 51 * Math.cos(a), 97 + 51 * Math.sin(a), a * 57.3 + 90]); } s += cekirdek(C, .85);
    } else if (tur === 'portakal') s += '<g>' + halka(100, 98, 84, ['#ff9416', '#ff9320', '#ffb03c']).replace(/<circle[^>]*#2b1540[^>]*>/g, '') + '</g>';
    else { s += '<circle cx="100" cy="98" r="84" fill="#8a5a34"/><circle cx="100" cy="98" r="75" fill="#6fc22f"/><circle cx="99" cy="95" r="70" fill="#97de45"/>';
      for (i = 0; i < 18; i++) { a = i / 18 * 6.2832; s += '<path d="M' + (100 + 34 * Math.cos(a)).toFixed(1) + ' ' + (97 + 34 * Math.sin(a)).toFixed(1) + 'L' + (100 + 62 * Math.cos(a)).toFixed(1) + ' ' + (97 + 62 * Math.sin(a)).toFixed(1) + '" stroke="#c6f284" stroke-width="4"/>'; }
      var K = []; for (i = 0; i < 18; i++) { a = (i + .5) / 18 * 6.2832; K.push([100 + 49 * Math.cos(a), 97 + 49 * Math.sin(a), a * 57.3 + 90]); } s += cekirdek(K, .62) + '<circle cx="100" cy="97" r="30" fill="#f2fbd0"/>'; }
    s += '<path d="M38 68A70 70 0 0 1 74 34" stroke="#fff" stroke-width="9" opacity=".9"/><path d="M88 29.500L89 29.400" stroke="#fff" stroke-width="9" opacity=".9"/>';
    return svg('0 0 200 202', s + ISARET[isr]);
  }
  /* yavru yüzleri (2B; secim.js de kullanabilir): merkez 0,0, yaklaşık -58..58 */
  var YUZ = { // ten, koyu benek, alt çene, göz, arka süs, ön süs, burun
    stego: ['#43dcb8', '#23b79a', '#fff0cf', '#e5861f', '<path d="M-9-34C-10-54-2-68 7-72C15-60 15-46 10-34Z" fill="#ff9a2b" K/><path d="M2-38C2-50 5-58 8-63" stroke="#ff6a3c" stroke-width="5"/>', '', 'g'],
    uzun: ['#3fa9f7', '#2467d6', '#fff0cf', '#b86a1e', '', '<g fill="#2467d6"><ellipse cx="-13" cy="-30.500" rx="6.500" ry="4" transform="rotate(-14 -13 -30.500)"/><ellipse cx="13" cy="-30.500" rx="6.500" ry="4" transform="rotate(14 13 -30.500)"/><circle cy="-21" r="3"/></g>', 'd'],
    uc: ['#9465ec', '#6f42cc', '#fff0cf', '#2fae72', '<path d="M-52 22C-70 14-66-2-62-8C-74-22-58-38-50-40C-50-56-32-62-24-56C-14-70 14-70 24-56C32-62 50-56 50-40C58-38 74-22 62-8C66-2 70 14 52 22Z" fill="#25c9bd" K/><path d="M-55-2C-58-32-34-46-22-46C-12-58 12-58 22-46C34-46 58-32 55-2Z" fill="#ffb02e"/><path d="M-40-8L-49-22M-6-30L-7-50M6-30L7-50M40-8L49-22" stroke="#ffd95a" stroke-width="7"/>', '<path d="M-25-28L-30-54C-24-58-20-56-17-51L-13-31Z" fill="#fff3da" K/><path d="M25-28L30-54C24-58 20-56 17-51L13-31Z" fill="#fff3da" K/>', 'g'],
    anki: ['#ff9f5e', '#e5703a', '#fff0cf', '#2f86e0', '<path d="M-38-22L-58-34L-49-8Z M38-22L58-34L49-8Z" fill="#fff3da" K/>', '<g fill="#3fd3ae" K><path d="M-36-29C-37-43-20-48-15-36C-17-29-30-24-36-29Z"/><path d="M36-29C37-43 20-48 15-36C17-29 30-24 36-29Z"/><path d="M-14-37C-14-54 14-54 14-37C8-30-8-30-14-37Z"/></g>', 'g'],
    para: ['#ff7a7a', '#2cc4b4', '#fff0cf', '#8a4fd0', '<path d="M-14-32C-16-52-13-78 4-80S20-60 17-32Z" fill="#ff7a7a" K/><path d="M-9-47H14M-8-64H13" stroke="#2cc4b4" stroke-width="8" stroke-linecap="butt"/>', '<g fill="#2cc4b4"><circle cx="-12" cy="-30" r="3.500"/><circle cx="12" cy="-30" r="3.500"/><circle cy="-24" r="3"/></g>', 'g'],
    paki: ['#ffc93c', '#e59a1e', '#fff6dc', '#2f86e0', '<path d="M-37-16C-42-80 42-80 37-16Z" fill="#4a9cf5" K/><path d="M-21-47C-16-56-9-60-3-60" stroke="#c9e6ff" stroke-width="7"/>', '<g fill="#ff9350" stroke="' + INK + '" stroke-width="4"><circle cx="-37" cy="-24" r="6"/><circle cx="-20" cy="-32" r="6"/><circle cx="0" cy="-35" r="6"/><circle cx="20" cy="-32" r="6"/><circle cx="37" cy="-24" r="6"/></g>', 'g'],
    igu: ['#b4e636', '#7dac1c', '#fff6dc', '#2f86e0', '<path d="M-11-36C-9-50-3-60 2-64C9-58 12-48 11-36Z" fill="#3a5fd0" K/>', '<g fill="#3a5fd0"><ellipse cx="-14" cy="-30.500" rx="6" ry="3.800" transform="rotate(-14 -14 -30.500)"/><ellipse cx="14" cy="-30.500" rx="6" ry="3.800" transform="rotate(14 14 -30.500)"/><circle cy="-23" r="3"/></g>', 'd']
  };
  function yuz(ad) {
    var r = YUZ[ad] || YUZ.stego, K = 'stroke="' + INK + '" stroke-width="6"', kafa = 'M0-42C32-42 48-24 50 0C52 30 30 47 0 47S-52 30-50 0C-48-24-32-42 0-42Z';
    var goz = function (x) { return '<g transform="translate(' + x + ' -7)"><circle r="17" fill="' + INK + '"/><circle r="14" fill="#fff"/><circle cx="' + (x > 0 ? -1.5 : 1.5) + '" cy=".5" r="11.500" fill="' + r[3] + '"/><circle cx="' + (x > 0 ? -1.5 : 1.5) + '" cy=".5" r="8.300" fill="#1c0f2c"/><circle cx="-4" cy="-5" r="4" fill="#fff"/><circle cx="4" cy="5" r="2" fill="#fff"/></g>'; };
    return r[4].replace(/K(?=\/?>)/g, K) + '<path d="' + kafa + '" fill="' + r[0] + '" stroke="' + INK + '" stroke-width="8"/><path d="M-47 9C-30 24 30 24 47 9C48 32 28 43.500 0 43.500S-48 32-47 9Z" fill="' + r[2] + '"/>' + r[5].replace(/K(?=\/?>)/g, K) +
      '<ellipse cx="-38" cy="14" rx="7" ry="5" fill="#ff7f9d" opacity=".75"/><ellipse cx="38" cy="14" rx="7" ry="5" fill="#ff7f9d" opacity=".75"/><path d="M-29 14C-12 24 12 24 29 14C27 32 14 38 0 38S-27 32-29 14Z" fill="#d23a68" stroke="' + INK + '" stroke-width="4.500"/><path d="M-13 32C-7 25 7 25 13 32C8 36-8 36-13 32Z" fill="#ff93a8"/><path d="M-8 21.500V25H-1V22M1 22V25H8V21.500" fill="#fff" stroke="#fff" stroke-width="3"/>' + goz(-24) + goz(24) +
      (r[6] === 'g' ? '<ellipse cy="10" rx="15" ry="9.500" fill="#ffd57a"/>' : '') + '<circle cx="-5" cy="8" r="2" fill="' + (r[6] === 'g' ? '#7a4a2a' : r[1]) + '"/><circle cx="5" cy="8" r="2" fill="' + (r[6] === 'g' ? '#7a4a2a' : r[1]) + '"/>';
  }
  function kabuk(renk, ic) { return '<ellipse cx="100" cy="111" rx="92" ry="87" fill="' + INK + '"/><circle cx="100" cy="98" r="92" fill="' + INK + '"/><circle cx="100" cy="98" r="84" fill="' + renk[0] + '"/><circle cx="100" cy="98" r="76" fill="' + renk[1] + '"/><circle cx="100" cy="98" r="71" fill="' + INK + '"/>' + ic + '<path d="M29 72A76 76 0 0 1 72 27" stroke="#fff" stroke-width="7" opacity=".9"/><path d="M87 21.500L88 21.400" stroke="#fff" stroke-width="7" opacity=".9"/>'; }
  var kirpNo = 0;
  function haritaDugme() { // dört yerin küçük resmi: kır, kumsal, kar, gece
    var K = ' stroke="' + INK + '" stroke-width="5"';
    return svg('0 0 200 202', kabuk(['#ffc21f', '#fff0a8'], '<clipPath id="mvHr' + (++kirpNo) + '"><circle cx="100" cy="98" r="66"/></clipPath><g clip-path="url(#mvHr' + kirpNo + ')">' +
      '<path d="M30 28H100V98H30Z" fill="#8fd9ff"/><path d="M30 84C50 70 78 72 100 82V98H30Z" fill="#7ccf3f"/><path d="M71 86V62" stroke="#8a5530" stroke-width="7"/><circle cx="71" cy="55" r="17" fill="#3fae48"' + K + '/><g fill="#ff4f6e"><circle cx="65" cy="52" r="3.600"/><circle cx="77" cy="50" r="3.600"/><circle cx="72" cy="62" r="3.600"/></g>' +
      '<path d="M100 28H170V98H100Z" fill="#aef0ff"/><circle cx="116" cy="50" r="9" fill="#ffd52e"/><path d="M100 72H170V98H100Z" fill="#27b8cf"/><path d="M100 98C108 80 150 78 170 90V98Z" fill="#ffdf94"/><path d="M137 86C140 74 139 66 135 56" stroke="#a8683a" stroke-width="7"/><path d="M135 56C126 46 116 50 113 59C122 56 128 56 135 56C131 43 141 37 149 39C146 46 141 50 135 56C147 48 157 54 158 64C150 58 143 56 135 56Z" fill="#2fae4c" stroke="#2fae4c" stroke-width="5"/>' +
      '<path d="M30 98H100V168H30Z" fill="#cfe9ff"/><path d="M30 150C50 138 80 140 100 148V168H30Z" fill="#fff"/><circle cx="73" cy="142" r="14.500" fill="#fff"' + K + '/><circle cx="73" cy="121" r="11" fill="#fff"' + K + '/><path d="M73 123L63 126L73 127Z" fill="#ff8a1f" stroke="#ff8a1f" stroke-width="2"/><circle cx="69.500" cy="118" r="1.900" fill="' + INK + '"/><circle cx="77" cy="118" r="1.900" fill="' + INK + '"/><path d="M63 131C70 135 77 135 83 131" stroke="#ff4f6e" stroke-width="5"/><g fill="#fff"><circle cx="50" cy="112" r="3"/><circle cx="91" cy="108" r="3"/><circle cx="48" cy="130" r="2.500"/></g>' +
      '<path d="M100 98H170V168H100Z" fill="#4a3596"/><path d="M100 148C118 138 150 140 170 146V168H100Z" fill="#2f5f8f"/><path d="M137 108A18 18 0 1 0 146 135A15 15 0 0 1 137 108Z" fill="#ffe680" stroke="#ffe680" stroke-width="3"/><g fill="#fff"><circle cx="112" cy="112" r="2.600"/><circle cx="153" cy="118" r="2.600"/><circle cx="112" cy="138" r="2"/></g>' +
      '</g><path d="M100 32V164M34 98H166" stroke="' + INK + '" stroke-width="7"/>'));
  }
  function sofraDugme(L, yeni) { // sofradaki üç yavru; yeni yavru çıktıysa tek başına kocaman
    var Y = function (ad, x, y, b) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + b + ')">' + yuz(ad) + '</g>'; };
    return svg('0 0 200 202', kabuk(yeni ? ['#ffd52e', '#fff6c2'] : ['#b57bff', '#ecd9ff'], '<circle cx="100" cy="98" r="66" fill="' + (yeni ? '#ff9ec0' : '#ffeec2') + '"/>' + (yeni ? Y(yeni, 100, yeni === 'para' || yeni === 'paki' ? 114 : 104, yeni === 'para' ? .97 : 1.04) : '<path d="M36 114A66 66 0 0 0 164 114Z" fill="#ff8aa0"/>' + Y(L[0], 65, 84, .58) + Y(L[2], 135, 84, .58) + Y(L[1], 100, 122, .74))));
  }
  var ISIN = (function () { var s = ''; for (var i = 0; i < 12; i++) s += '<path transform="rotate(' + i * 30 + ')" d="M0-40L' + (i % 2 ? '-7-66' : '-9-76') + 'H' + (i % 2 ? '7' : '9') + 'Z"/>'; return svg('-80 -80 160 160', '<g fill="#ffe14a" stroke="#ffe14a" stroke-width="4">' + s + '</g>', 'isin'); })();
  var SES = { // kaydırma başlıkları
    muzik: '<path d="M40 74V28L78 20V66" stroke="' + INK + '" stroke-width="19"/><path d="M40 74V28L78 20V66M40 40L78 32" stroke="#a972f5" stroke-width="8"/><ellipse cx="31" cy="75" rx="13" ry="11" fill="#a972f5" stroke="' + INK + '" stroke-width="6"/><ellipse cx="69" cy="67" rx="13" ry="11" fill="#a972f5" stroke="' + INK + '" stroke-width="6"/>',
    efekt: '<path d="M50 6L59 27L79 15L74 37L95 43L76 55L89 74L67 71L64 93L49 76L33 92L32 70L9 72L24 54L5 41L28 36L24 14L43 26Z" fill="#ff9f1c" stroke="' + INK + '" stroke-width="7"/><path d="M50 32L55 44L68 45L58 54L61 66L50 60L39 66L42 54L32 45L45 44Z" fill="#fff4b8" stroke="#fff4b8" stroke-width="3"/>',
    ses: '<path d="M50 12C76 12 93 26 93 46S76 80 52 80L30 94L33 76C16 71 7 60 7 46C7 26 24 12 50 12Z" fill="#fff" stroke="' + INK + '" stroke-width="7"/><path d="M28 40C40 46 60 46 72 40C70 58 62 66 50 66S30 58 28 40Z" fill="#d42a5c" stroke="' + INK + '" stroke-width="6"/><path d="M39 57C45 52 55 52 61 57C57 62 43 62 39 57Z" fill="#ff8b9b"/>'
  };

  /* ---------- kayıt (gizli gezinmede hata verebilir; sessiz geç) ---------- */
  function oku(k, v) { try { var s = localStorage.getItem('fezaMeyve' + k); return s == null ? v : JSON.parse(s); } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem('fezaMeyve' + k, JSON.stringify(v)); } catch (e) { } }
  var enIyi = +oku('EnIyi', 0) || 0;
  (function () { var a = oku('Ayar', null); if (a) ['muzik', 'efekt', 'ses'].forEach(function (k) { if (typeof a[k] === 'number' && a[k] >= 0 && a[k] <= 1) MV.ayar[k] = a[k]; }); })();

  /* ---------- kurulum ---------- */
  function yap(ad, sinif, ana, ic) { var d = document.createElement('div'); d.className = sinif || ''; if (ic) d.innerHTML = ic; (ana || kok).appendChild(d); if (ad) el[ad] = d; return d; }
  /* yanlışlıkla basma koruması: ekran yeni geldiyse (son ekran, açılış perdesi) düğmeler, tam göründükten sonra VE önceki dokunuştan .6 sn geçince çalışır; en geç `son`da açılır.
     Erken dokunuş yalnız düğmeyi kıpırdatır. Süreler MV.zaman.gercek ile */
  var kilit = { ilk: 0, son: 0 }, dokun = { son: -9, ara: 9 };
  function kilitle(ilk, son) { var t = MV.zaman.gercek; kilit.ilk = t + ilk; kilit.son = t + son; }
  function kilitli(ara) { var t = MV.zaman.gercek; return t < kilit.son && (t < kilit.ilk || ara < .6); }
  function kipirda(b) { var i = b.querySelector('i'); if (i.animate) i.animate([{ transform: 'none' }, { transform: 'scale(1.05,.96) rotate(-2.5deg)', offset: .3 }, { transform: 'scale(.98,1.03) rotate(2deg)', offset: .65 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
  addEventListener('pointerdown', function () { dokun.ara = MV.zaman.gercek - dokun.son; dokun.son = MV.zaman.gercek; }, true);
  ['pointerup', 'pointercancel'].forEach(function (a) { addEventListener(a, function () { dokun.son = MV.zaman.gercek; }, true); });
  var DUGMELER = []; // ekran değişince basılı kalmış düğme olmasın
  function dugme(ana, sinif, ic, etiket, is, tutmali) { // basınca çöker, parmak üstünde kalkarsa çalışır; tutmali: yarım saniye basılı tutunca (halka dolar)
    var b = document.createElement('button'), id = null, x0 = 0, y0 = 0, z = 0, son = 0; b.type = 'button'; b.className = 'dg ' + sinif + (tutmali ? ' tutmali' : ''); b.setAttribute('aria-label', etiket); ana.appendChild(b);
    b.innerHTML = '<i>' + ic + '</i>' + (tutmali ? svg('0 0 100 100', '<path pathLength="100" d="M50 4A46 46 0 1 1 49.900 4" stroke="' + INK + '" stroke-width="13"/><path class="hl" pathLength="100" d="M50 4A46 46 0 1 1 49.900 4" stroke="#ffd52e" stroke-width="7"/>', 'halka') : '');
    function birak() { id = null; clearTimeout(z); b.classList.remove('bas'); } DUGMELER.push(birak);
    function calis() { var t = performance.now(); if (t - son < 350) return; son = t; MV.olay('arayuz', { ad: 'dugme' }); is(); }
    b.addEventListener('pointerdown', function (e) { if (id !== null) return; if (kilitli(dokun.ara)) { e.stopPropagation(); kipirda(b); return; } id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(id); } catch (x) { } b.classList.add('bas'); e.stopPropagation(); if (tutmali) z = setTimeout(function () { birak(); calis(); }, 500); });
    b.addEventListener('pointermove', function (e) { if (tutmali && e.pointerId === id && Math.hypot(e.clientX - x0, e.clientY - y0) > 34) birak(); });
    b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; birak(); sesAc(); var k = b.getBoundingClientRect(), p = 30; if (!tutmali && e.clientX > k.left - p && e.clientX < k.right + p && e.clientY > k.top - p && e.clientY < k.bottom + p) calis(); });
    ['pointercancel', 'lostpointercapture'].forEach(function (a) { b.addEventListener(a, function (e) { if (e.pointerId === id) birak(); }); }); // Safari'de kalkış olayı gelmeyebilir
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && !kilitli(9)) calis(); } }); return b;
  }
  function surgu(ana, ad, renk, etiket) {
    var s = yap(null, 'sg sg-' + ad, ana, svg('0 0 100 100', SES[ad], 'im') + '<div class="yol"><div class="dol"></div><div class="top"></div></div>'), yol = s.querySelector('.yol'), id = null;
    s.setAttribute('role', 'slider'); s.setAttribute('aria-label', etiket); s.setAttribute('aria-valuemin', 0); s.setAttribute('aria-valuemax', 100); s.style.setProperty('--r', renk);
    function goster() { s.style.setProperty('--k', MV.ayar[ad]); s.classList.toggle('kapali', MV.ayar[ad] < .02); s.setAttribute('aria-valuenow', Math.round(MV.ayar[ad] * 100)); }
    function ayarla(e) { var k = yol.getBoundingClientRect(), y = k.height / 2, v = MV.kis((e.clientX - k.left - y) / (k.width - 2 * y), 0, 1); MV.ayar[ad] = v < .04 ? 0 : v > .97 ? 1 : v; goster(); MV.olay('ayar', MV.ayar); }
    s.addEventListener('pointerdown', function (e) { if (id !== null) return; id = e.pointerId; try { s.setPointerCapture(id); } catch (x) { } e.stopPropagation(); if (e.target.closest('.im')) { MV.ayar[ad] = MV.ayar[ad] > .02 ? 0 : .7; goster(); MV.olay('ayar', MV.ayar); id = null; yaz('Ayar', MV.ayar); } else { s.classList.add('tut'); ayarla(e); } });
    s.addEventListener('pointermove', function (e) { if (e.pointerId === id) ayarla(e); });
    function bit(e) { if (e.pointerId !== id) return; id = null; s.classList.remove('tut'); yaz('Ayar', MV.ayar); MV.olay('arayuz', { ad: 'surgu', tur: ad }); } s.addEventListener('pointerup', bit); s.addEventListener('pointercancel', bit); s.addEventListener('lostpointercapture', bit); goster();
  }
  function sesAc() { if (!MV.sessiz && MV.ses && MV.ses.ac) try { MV.ses.ac(); } catch (e) { MV.hata(e, 'ses.ac'); } }

  /* yer ve yavru seçimi (secim.js açar). Sofra düğmesinde o anki üç yavru; yeni çıkan yavru varsa onun yüzü, ışınlar içinde */
  function secimAc(ne) { if (MV.secim && MV.secim.ac) try { MV.secim.ac(ne); } catch (e) { MV.hata(e, 'secim'); } }
  var SOFRA = [], sofraAn = null, yeniAn;
  function haritaEkle(o) { dugme(o, 'yan harita', haritaDugme(), 'Yerler', function () { secimAc('harita'); }); }
  function sofraEkle(o) { var b = dugme(o, 'yan sofra', '', 'Yavrular', function () { secimAc('sofra'); }); b.insertAdjacentHTML('afterbegin', ISIN); SOFRA.push(b); }
  function sofraYaz() { var v = MV.kayit && MV.kayit.v, L = v && v.sofra && v.sofra.length === 3 ? v.sofra : ['stego', 'uzun', 'uc'], y = v && YUZ[v.yeni] ? v.yeni : null, k = L.join() + y; yeniAn = v && v.yeni; if (k === sofraAn) return; sofraAn = k; SOFRA.forEach(function (b) { b.querySelector('i').innerHTML = sofraDugme(L, y); b.classList.toggle('yeni', !!y); }); }

  /* başlık: satır bölünüşü ekrana en büyük sığan */
  var SATIR = [['Feza Meyve Şöleni'], ['Feza', 'Meyve Şöleni'], ['Feza', 'Meyve', 'Şöleni']], RENK = 'limon portakal karpuz uzum  karpuz kivi deniz limon cilek  uzum portakal kivi karpuz deniz limon'.split(' ').filter(Boolean), kurulu = -1;
  var aralik = 4, gen = function (s) { var t = 0; for (var i = 0; i < s.length; i++) t += HARF[s[i]][0] + aralik; return (t + 16) / 100; };
  function baslikKur(j) {
    if (j === kurulu) return; kurulu = j; el.baslik.innerHTML = ''; var n = 0;
    SATIR[j].forEach(function (s, si) {
      var d = yap(null, 'st', el.baslik), top = gen(s) * 100, x = 8;
      s.split('').forEach(function (h) {
        var g = HARF[h][0]; if (h !== ' ') { var o = (x + g / 2) / top * 2 - 1, b = yap(null, 'hf', d, harfCiz(h, RENK[n])); // hafif kemer
          b.style.width = (g + 20) / 100 + 'em'; b.style.left = (x - 10) / 100 + 'em'; b.style.setProperty('--y', (o * o * (s.length > 6 ? .17 : .07)).toFixed(3) + 'em'); b.style.setProperty('--a', (o * (s.length > 6 ? 6 : 5) + (n % 2 ? 2 : -2)).toFixed(1) + 'deg'); b.style.setProperty('--g', (n * .045).toFixed(3) + 's'); b.style.zIndex = n; n++; }
        x += g + aralik;
      }); d.style.width = top / 100 + 'em';
    });
  }
  var kuruldu = false;
  var O = { ust: 36, alt: 64, yan: 16, b: 1, eb: 0, ej: 0 }; // son ölçüler
  /* Sayfa üst üste yeniden dizilmesin: tek okuma en başta (kenar payı), gerisi hesap; yazmalar en sonda. Yazılacak ölçüler style.css'tekilerle aynı olmalı (denetim: arayuz/duzen.py) */
  function olc() {
    var gv = MV.guvenli, c = getComputedStyle(kok); W = MV.en || innerWidth; H = MV.boy || innerHeight; // iPad'in üstte kararan, altta kaydırılan şeritleri boş kalır
    O.yan = parseFloat(c.paddingLeft) || 0; O.ust = gv ? Math.ceil(gv.ustPx) : parseFloat(c.paddingTop) || 0; O.alt = gv ? Math.ceil(gv.altPx) : parseFloat(c.paddingBottom) || 0; O.b = +MV.kis(Math.min(W, H) / 1024, .56, 1.15).toFixed(3);
    O.kisa = H < 560; O.yatay = W > H * 1.05; O.eb = O.ej = 0; var en = Math.min(W - 2 * O.yan - 24, W * .9);
    SATIR.forEach(function (S, j) { var g = Math.max.apply(0, S.map(gen)), f = Math.min(en / g, (O.kisa && O.yatay ? H * .28 : O.yatay ? H * .36 : H * .42) / (S.length * 1.16 + .34)); if (f > O.eb * 1.04) { O.eb = f; O.ej = j; } });
  }
  function sonUstBoy() { // son ekranda puan + yıldız bloğunun boyu (.ust)
    var b = O.b, dar = W < 500, em = O.yatay ? 150 * b : Math.min(170 * b, W * .24), y = O.kisa ? 42 : 60 * b;
    return Math.round((dar ? 72 : O.kisa ? 0 : 16 * b) + em * (el.sonSayi.firstChild ? 1.28 : .945) + (O.kisa ? 4 : 10 * b) + y * 1.5);
  }
  function boyut() {
    if (!kuruldu) return; olc(); var ust = O.ust, alt = O.alt, yan = O.yan, kisa = O.kisa, yatay = O.yatay, eb = O.eb, ej = O.ej, Y = {};
    // düğmeler başlıkla dinozorların başı arasına sığsın (baş yeri gerçek yavrulardan ölçülür)
    var bh = eb * (SATIR[ej].length * 1.16 + .34), L = (MV.dino && MV.dino.liste || []).filter(function (D) { return D.boy && D.d; }).map(function (D) { return MV.ekran(D.x0 / D.d, (D.y0 + D.boy) / D.d); }).sort(function (a, b) { return a.x - b.x; }), dino = L.length ? H - alt : Math.min(H - alt, H * (1 - 4 / MV.alan.h));
    L.forEach(function (q) { dino = Math.min(dino, q.y - 8); }); Y['--dn'] = Math.round(H - alt - dino);
    var enb = Math.min(W * (yatay ? .3 : .42), 310), oy = Math.round(MV.kis((dino - ust - bh - 10) * .88, 96, enb)); Y['--oy'] = oy;
    var ub = kisa && yatay ? 0 : sonUstBoy(); var os = Math.round(MV.kis((dino - ust - ub - 10) * .84, 96, kisa && yatay ? Math.min(140, W * .162) : Math.min(enb, 290))); Y['--os'] = os;
    Y['--as'] = Math.round(MV.kis((W - 2 * yan - os - 2 * Math.max(72, os * .57)) / 2 - 8, 2, os * .12));
    // yandaki iki düğme: yer varsa oynatın yanında biraz aşağıda (gülümseyen yay); telefonda iki yavrunun arasına iner, yüzler açık kalır
    var yanB = Math.max(72, Math.round(oy * .57)), in1 = oy * .18, ac = 0; if (kisa && yatay && L.length > 2) { yanB = 76; in1 = 26; ac = Math.max(0, (L[2].x - L[0].x) / 4 - oy / 2 - yanB / 2); }
    Y['--ya'] = yanB; Y['--in'] = Math.round(in1); Y['--ac'] = Math.round(ac || MV.kis(oy * .13, 8, Math.max(8, (W - 2 * yan - oy - 2 * yanB) / 2 - 6)));
    baslikKur(ej); el.baslik.style.fontSize = eb.toFixed(1) + 'px'; Y['--ust'] = ust; Y['--alt'] = alt; var st = kok.style; for (var k in Y) st.setProperty(k, Y[k] + 'px'); st.setProperty('--b', O.b.toFixed(3));
    kok.classList.toggle('yatay', yatay); kok.classList.toggle('kisa', kisa); kok.classList.toggle('dar', W < 500); hedefYaz();
  }

  function hedefYaz() { // puan yıldızlarının uçacağı yer
    var b = O.b; if (MV.efekt && el.puan) MV.efekt.hedef = MV.dunya(O.yan + 10 * b + 64 * b * .71, O.ust + 4 * b + 64 * b * .64);
  }

  /* ---------- durdurma: basılı tutunca. Düğme dokunmayı yutmaz (altındaki meyve kesilebilir); parmak pencereden izlenir ---------- */
  var tut = null;
  function tutBas(e) {
    if (mod !== 'oyun' && mod !== 'dev') return; var k = el.dur.getBoundingClientRect(), m = Math.max(0, (76 - k.width) / 2);
    if (e.clientX < k.left - m || e.clientX > k.right + m || e.clientY < k.top - m || e.clientY > k.bottom + m || tut) return;
    tut = { id: e.pointerId, x: e.clientX, y: e.clientY, z: setTimeout(function () { tutBirak(); MV.olay('arayuz', { ad: 'dugme' }); MV.olay('durdur', {}); }, 500) }; el.dur.classList.add('tut');
  }
  function tutBirak() { if (!tut) return; clearTimeout(tut.z); tut = null; el.dur.classList.remove('tut'); }

  function modDegis(m) {
    if (m === mod) return; sonMod = mod; mod = m; tutBirak(); DUGMELER.forEach(function (f) { f(); }); kok.dataset.mod = m; ['menu', 'durak', 'son'].forEach(function (k) { var ac = k === ({ menu: 'menu', durdu: 'durak', son: 'son' })[m]; el[k].classList.toggle('acik', ac); el[k].inert = !ac; });
    if (m === 'menu' || m === 'son') sofraYaz();
    if (m === 'menu') { sayiYaz(el.rekorSayi, enIyi); el.rekor.classList.toggle('var', enIyi > 0); }
    if (m === 'oyun') hedefYaz();
    if (m === 'oyun' && sonMod !== 'durdu' && sonMod !== 'dev') sayiYaz(el.puanSayi, MV.durum.puan || 0);
    if (m === 'son') kilitle(1.75, MV.kayit && MV.kayit.v.yeni ? 5.5 : 3); else kilit.son = 0; // düğmeler 1,3 sn'de belirir, .45 sn'de yerine oturur
    if (m === 'son') { var p = MV.durum.puan || 0; say.hedef = p; say.t = 0; say.bitti = false; say.son = 0; say.rekor = p > enIyi; say.eski = enIyi; sayiYaz(el.sonSayi, 0); el.son.classList.remove('rekor', 'tamam', 'dugmeli'); sayiYaz(el.sonRekor, enIyi); el.sonYildiz.classList.toggle('var', enIyi > 0); if (say.rekor) { enIyi = p; yaz('EnIyi', p); } }
  }
  var say = { t: 0, hedef: 0, bitti: true, son: 0 };
  function sayac(dt) { // puan sayılarak artar
    if (mod !== 'son' || say.bitti) return; say.t += dt; if (say.t > 1.3) el.son.classList.add('dugmeli'); var s = MV.kis(.7 + say.hedef * .02, 1, 2.2), k = MV.kis((say.t - .55) / s, 0, 1), n = Math.round(say.hedef * (1 - Math.pow(1 - k, 1.7)));
    if (n !== say.son) { say.son = n; sayiYaz(el.sonSayi, n); zipla(el.sonPuan, .09); if (say.t - (say.ses || 0) > .07 || say.t < (say.ses || 0)) { say.ses = say.t; MV.olay('arayuz', { ad: 'say', k: k }); } }
    if (k >= 1) { say.bitti = true; zipla(el.sonPuan, .3); el.son.classList.add('tamam', 'dugmeli'); if (say.rekor) { sayiYaz(el.sonRekor, say.hedef); el.sonYildiz.classList.add('var'); el.son.classList.add('rekor'); MV.olay('arayuz', { ad: 'rekor', puan: say.hedef }); } }
  }
  function zipla(d, g) { if (d.animate) { if (d._z) d._z.cancel(); d._z = d.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + (1 + g) + ',' + (1 + g * 1.25) + ') translateY(' + (d === el.puanSayi || d === el.puanKarpuz ? 0 : -g * 18) + '%)', offset: .32 }, { transform: 'scale(' + (1 + g * .35) + ',' + (1 - g * .4) + ')', offset: .62 }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' }); } }

  async function kur() { // parça parça: araya giren boyut/olaylar yarım menüye dokunmasın diye hepsi `kuruldu`yu bekler
    kok = document.getElementById('arayuz'); if (!kok) return; kok.innerHTML = '';
    el.puan = yap('puan', 'puan', kok, '<div class="kp">' + dilimKarpuz() + '</div>'); el.puanKarpuz = el.puan.firstChild; yap('puanSayi', 'sayi', el.puan); el.puanSayi.dataset.renk = 'beyaz';
    await MV.nefes(); yap('dur', 'dur', kok, svg('0 0 100 100', '<circle cx="50" cy="53" r="42" fill="' + INK + '"/><circle cx="50" cy="50" r="42" fill="' + INK + '"/><circle cx="50" cy="50" r="35" fill="#fff8e6"/><path class="hl" pathLength="100" d="M50 11A39 39 0 1 1 49.900 11" stroke="#ff9f1c" stroke-width="9"/><path d="M40 37V63M60 37V63" stroke="' + INK + '" stroke-width="11"/>'));
    await MV.nefes(); yap('menu', 'ek menu', kok); yap('rekor', 'rekor', el.menu, '<div class="yz">' + yildiz() + '</div>'); yap('rekorSayi', 'sayi', el.rekor);
    yap('baslik', 'baslik', el.menu); el.baslik.setAttribute('role', 'heading'); el.baslik.setAttribute('aria-level', 1); el.baslik.setAttribute('aria-label', 'Feza Meyve Şöleni');
    await MV.nefes(); var o = yap(null, 'orta', el.menu); haritaEkle(o); el.oynat = dugme(o, 'oynat', meyveDugme('karpuz', 'oynat'), 'Oyna', function () { MV.olay('basla', {}); }); sofraEkle(o);
    await MV.nefes(); yap('durak', 'ek durak', kok); var p = yap(null, 'kart', el.durak), sol = yap(null, 'sol', p), sag = yap(null, 'sag', p);
    dugme(sol, 'devam', meyveDugme('karpuz', 'oynat'), 'Devam', function () { MV.olay('devam', {}); }); 
    await MV.nefes(); surgu(sag, 'muzik', '#a972f5', 'Müzik'); surgu(sag, 'efekt', '#ff9f1c', 'Efekt'); surgu(sag, 'ses', '#ff5370', 'Anlatıcı');
    await MV.nefes(); var alt = yap(null, 'ikili', p); // turu silen iki düğme: kartın öbür ucunda, sönük, basılı tutunca
    dugme(alt, 'kucuk', meyveDugme('portakal', 'tekrar'), 'Baştan', function () { MV.olay('tekrar', {}); }, true); dugme(alt, 'kucuk', meyveDugme('kivi', 'ev'), 'Ana ekran', function () { MV.olay('menu', {}); }, true);
    await MV.nefes(); yap('son', 'ek son', kok); var u = yap(null, 'ust', el.son); yap('sonPuan', 'sonpuan', u, '<div class="kp">' + dilimKarpuz() + '</div>'); yap('sonSayi', 'sayi', el.sonPuan); yap('sonYildiz', 'sonyildiz', u, '<div class="yz">' + yildiz() + '</div>'); yap('sonRekor', 'sayi', el.sonYildiz);
    await MV.nefes(); dugme(el.son, 'evk', meyveDugme('kivi', 'ev'), 'Ana ekran', function () { MV.olay('menu', {}); });
    var a = yap(null, 'orta', el.son); haritaEkle(a); dugme(a, 'oynat', meyveDugme('portakal', 'tekrar'), 'Tekrar oyna', function () { MV.olay('tekrar', {}); }); sofraEkle(a); await MV.nefes(); sofraYaz();
    await MV.nefes(0); olc(); baslikKur(O.ej); // başlığın harfleri ayrı dilimde
    await MV.nefes(0); kuruldu = true; kok.dataset.yer = MV.kayit ? MV.kayit.v.yer : 'kir'; sayiYaz(el.puanSayi, 0); boyut(); modDegis(MV.durum.mod);

    addEventListener('pointerdown', tutBas, true); addEventListener('pointermove', function (e) { if (tut && e.pointerId === tut.id && Math.hypot(e.clientX - tut.x, e.clientY - tut.y) > 26) tutBirak(); }, true);
    ['pointerup', 'pointercancel'].forEach(function (a) { addEventListener(a, function (e) { if (tut && e.pointerId === tut.id) tutBirak(); }, true); });
    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(function (a) { addEventListener(a, function f() { sesAc(); if (a !== 'pointerdown') removeEventListener(a, f, true); }, { capture: true, once: a === 'pointerdown' }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && (mod === 'oyun' || mod === 'dev')) MV.olay('durdur', {}); });
    addEventListener('keydown', function (e) { if (e.repeat || (MV.secim && MV.secim.acik)) return; if (e.key !== 'Escape' && kilitli(9)) return; if (e.key === 'Escape') { if (mod === 'durdu') MV.olay('devam', {}); else if (mod === 'oyun' || mod === 'dev') MV.olay('durdur', {}); } else if ((e.key === 'Enter' || e.key === ' ') && mod === 'menu') MV.olay('basla', {}); else if ((e.key === 'Enter' || e.key === ' ') && mod === 'son') MV.olay('tekrar', {}); });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  }
  MV.on('mod', function (v) { if (kuruldu) modDegis(v.mod); });
  MV.on('puan', function (v) { if (!kuruldu) return; sayiYaz(el.puanSayi, v.puan); if (v.artis) { zipla(el.puanSayi, .28); if (!MV.efekt) zipla(el.puanKarpuz, .2); } });
  MV.on('puanVardi', function () { if (kuruldu) zipla(el.puanKarpuz, .24); });
  MV.on('acildi', function () { document.documentElement.classList.add('hazir'); if (mod === 'menu') kilitle(.7, 2.5); }); // yükleme perdesi kalkmaya başlayınca menü canlanır
  ['yerSec', 'yer'].forEach(function (a) { MV.on(a, function (v) { if (kuruldu && v && v.yer) kok.dataset.yer = v.yer; }); });
  ['sofraSec', 'sofra', 'yavruCikti', 'yumurtaBitti'].forEach(function (a) { MV.on(a, function () { if (!kuruldu) return; sofraYaz(); if (a === 'sofra') boyut(); }); });
  (function () { var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'secim.css'; document.head.appendChild(c); })();
  MV.arayuz = { yuz: yuz, sayiYaz: sayiYaz, boyut: boyut, enIyi: function () { return enIyi; } };
  MV.ekle({ ad: 'arayuz', sira: 95, kur: kur, boyut: boyut, guncelle: function () { if (MV.durum.mod !== mod) modDegis(MV.durum.mod); if (MV.kayit && MV.kayit.v.yeni !== yeniAn) sofraYaz(); sayac(MV.ctx.dtGercek); } });
})();
