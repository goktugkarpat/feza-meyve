# Feza Meyve Şöleni – bu oyuna özel kurallar

Üst klasördeki `CLAUDE.md` geçerlidir. Teknik sözleşme: `SPEC.md`; 2. turda eklenenler (yerler, yumurta, sofra, istek, sürprizli meyveler, arkadaki karakterler): `SPEC2.md`, çelişirse o geçer.

## Ebeveynin istekleri
- Neşeli, renkli, çok cilalı; ama "her şey birbirine girmesin, gözle seçilebilsin": havada en çok 5 bütün meyve. Kurallar basit. iPad Pro M1'de 60 kare.
- En önemlisi: dinozor modelleri çok iyi, meyveler ve efektler çok iyi, **kesme hissi tatmin edici**.
- Seçilen görünüş: çizgi roman çizgisi, altta dilimleri kapan yavru dinozorlar.
- iPad'in en üst şeridi kararıyor, en alt çizgisi oyundan çıkarıyor: ikisinde de dokunulacak ya da önemli bir şey olmasın (`MV.guvenli`, denemek için `?serit`).
- Dinozorlar aşağıda durur, meyveler üstlerinde kesilir; meyve, dilim ve efekt dinozorların yüzünü örtmesin.
- Bıçak, bomba, kan gibi duran su, böcek, korkutucu şey, kaybetmek yok. Dinozorlar otçuldur (T. rex yok).
- **2. tur (24 Aralık 2026):** dinozorlar iki, meyveler üç kez küçültüldü (`MV.BOY`; ebeveyn: "meyveler hâlâ büyük"), yeniden büyütme. Meyve küçülünce parmak payı artırıldı (`kesme.js` `isabetR`). İki kişilik oyun ve serbest oyun İSTENMİYOR. Oyunun karakteri olsun: her yavrunun kendi huyu, şakası, dansı var.
- **Arkadaki karakterler** (penguen, kardan adam, yunus, balina, ay, balon…) model, çizim ve animasyonda dinozorlar ve meyveler kadar iyi olmalı.
- Açılışta ekran donmuş gibi durmasın: ağır işler `MV.hazirlik`, `MV.nefes()` ve `MV.isitParca()` ile parçalanır; yumurtalı yükleme ekranı `index.html` içindedir.

## Denemek
- `index.html?sessiz&sw0` her zaman sessiz. `&atla` menüyü geçer, `&oto(=yavas|rastgele|dokun)` kendi oynar, `&mod=dev|kutlama|yumurta|son` o ana atlar, `&ipad` iPad ayarı, `&tohum=5` aynı turu tekrarlar.
- `&yer=kir|kumsal|kar|gece`, `&sofra=anki,para,igu`, `&hepsi` (bütün yavrular açık), `&yumurta=N`, `&guc=buz|balon|miknatis`, `&istek=cilek`. Sessiz denemede ilerleme kaydedilmez; kaydı denemek için `&kayit`.
- Gölgelendirici hataları hız için konsola yazılmaz; hata ararken `&denetle` ekle.
- Dosya değişince `python3 tools/sw_uret.py` (yayinla.command bunu kendisi yapar).
