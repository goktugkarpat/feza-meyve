/* Yüklenecek dosyalar, sırayla. Yeni dosya eklersen buraya bir satır ekle. Olmayan dosya oyunu durdurmaz (iş sürerken).
   Hepsi aynı anda istenir (async=false), yazıldıkları sırayla ve ayrı ayrı işlenir: ekran arada nefes alır.
   model/ altındaki yavrular burada YOK: yalnız sofradaki üçü yüklenir (MV.modelYukle dosyayı kendi ister). */
(function () {
  var L = ['src/kayit.js', 'src/goruntu.js', 'src/arkaplan.js', 'src/sus_deniz.js', 'src/yer_kumsal.js', 'src/sus_kar.js', 'src/yer_kar.js', 'src/yer_gece.js', 'src/meyve.js', 'src/meyve2.js', 'src/meyve3.js', 'src/meyve4.js', 'src/kesme.js', 'src/iz.js', 'src/su.js', 'src/efekt.js',
    'src/dino.js', 'src/istek.js', 'src/ozel.js', 'src/yumurta.js', 'src/ses.js', 'src/oyun.js', 'src/arayuz.js', 'src/secim.js'], AGIR = { 'src/meyve.js': .5, 'src/meyve2.js': .5, 'src/meyve3.js': 4, 'src/meyve4.js': 4 }, n = 0, w = 0, W = 0; // AGIR: çok iş yapan dosyaların gökkuşağındaki payı
  /* Eski meyvelerin tanımı parça parça kurulur (MV.kurBol): meyve2.js gelince beklenir, sonraki dosyalar tanımları hazır bulur. Beklerken onlar da iner (preload). */
  var DUR = L.indexOf('src/meyve2.js') + 1; MV.parcali = true;
  L.forEach(function (u) { W += AGIR[u] || 1; }); W += 12; // 12: eski meyvelerin parça parça kurulumu
  function bitti(u) { w += AGIR[u] || 1; n++; MV.yuk(.05 + .3 * w / W); if (n === DUR) MV.kurulumBitir(function (k) { MV.yuk(.05 + .3 * (w + 12 * k) / W); }).then(function () { w += 12; L.slice(DUR).forEach(ekle); }); else if (n === L.length) MV.kurulumBitir().then(MV.baslat); }
  function ekle(u) { var s = document.createElement('script'); s.async = false; s.src = u; s.onload = function () { bitti(u); }; s.onerror = function () { MV.eksik.push(u.split('/').pop()); bitti(u); }; document.body.appendChild(s); }
  L.slice(0, DUR).forEach(ekle);
  L.slice(DUR).forEach(function (u) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = u; document.head.appendChild(l); });
})();
