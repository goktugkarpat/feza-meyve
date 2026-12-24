/* Kalıcı durum ve yer/dinozor listeleri. Sahibi: ana oturum. Okuma/yazma: MV.kayit.v.*, değiştirince MV.kayit.yaz(). */
(function () {
  'use strict';
  MV.YERLER = { // yumurta: o yerde çatlayan yumurtadan çıkan yavru; ozel: yalnız o yerde gelen meyveler
    kir: { yumurta: 'anki', ozel: [] }, kumsal: { yumurta: 'para', ozel: ['hindistan', 'mango'] },
    kar: { yumurta: 'paki', ozel: ['nar', 'ahududu'] }, gece: { yumurta: 'igu', ozel: ['ejder', 'incir'] }
  };
  MV.YAVRULAR = ['stego', 'uzun', 'uc', 'anki', 'para', 'paki', 'igu'];
  var AD = 'fezaMeyve', v = { yer: 'kir', sofra: ['stego', 'uzun', 'uc'], yumurta: {}, acik: ['stego', 'uzun', 'uc'], tur: 0, yeni: null, gerek: {} };
  var saf = MV.q.has('sessiz') && !MV.q.has('kayit');                                    // denemeler hep aynı başlasın; kalıcılığı denemek için &kayit
  if (!saf) try { var o = JSON.parse(localStorage.getItem(AD)); if (o) for (var k in v) if (o[k] !== undefined) v[k] = o[k]; } catch (e) { }
  if (MV.q.get('yer') in MV.YERLER) v.yer = MV.q.get('yer'); if (!(v.yer in MV.YERLER)) v.yer = 'kir';
  if (MV.q.has('hepsi')) v.acik = MV.YAVRULAR.slice();
  if (MV.q.get('sofra')) { v.sofra = MV.q.get('sofra').split(','); v.sofra.forEach(function (a) { if (v.acik.indexOf(a) < 0) v.acik.push(a); }); }
  v.acik = v.acik.filter(function (a) { return MV.YAVRULAR.indexOf(a) >= 0; }); v.sofra = v.sofra.filter(function (a, i, L) { return v.acik.indexOf(a) >= 0 && L.indexOf(a) === i; });
  ['stego', 'uzun', 'uc'].forEach(function (a) { if (v.acik.indexOf(a) < 0) v.acik.push(a); if (v.sofra.length < 3 && v.sofra.indexOf(a) < 0) v.sofra.push(a); }); v.sofra.length = 3;
  if (MV.q.get('yumurta')) v.yumurta[v.yer] = +MV.q.get('yumurta');
  MV.kayit = {
    v: v, yaz: function () { if (!saf) try { localStorage.setItem(AD, JSON.stringify(v)); } catch (e) { } },
    gerek: function (yer) {                                                                // ilk yumurta 2, sonrakiler 3 turda çatlar
      var y = yer || v.yer, n = v.gerek[y] || (v.acik.length <= 3 ? 2 : 3);
      if (v.yumurta[y] > 0) v.gerek[y] = n;                                                // çatlamaya başlayan yumurtanın sayısı değişmez
      return n;
    },
    yumurtaVar: function (yer) { return v.acik.indexOf(MV.YERLER[yer || v.yer].yumurta) < 0; } // bu yerin yavrusu daha çıkmadı mı
  };
})();
