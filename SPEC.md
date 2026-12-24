# Feza Meyve Şöleni — sözleşme (bağlayıcı)
5 yaşındaki Feza (okuma bilmiyor) için Fruit Ninja tarzı oyun. Seçilen görünüş: `../konsept/e/son.jpg` (BAK): çizgi roman mürekkep çizgisi, 3 basamak gölge, canlı renk, sade açık gökyüzü, altta yavru dinozorlar düşen dilimleri kapar.
**Ebeveynin sözleri:** "müthiş neşeli, renkli ve eğlenceli; ama her şey birbirine girmesin, gözle seçebilirim" · "efektleri, grafik motoru çok kaliteli, çok cilalı" · "iPad Pro M1'de rahatlıkla 60 FPS" · "kuralları basit" · **"dinozor modellerini çok iyi yap, meyveleri ve efektleri de; kesme hissi tatmin edici olmalı"**.
Konsept görüntüsü ALT SINIR: her parça ondan daha iyi olmalı.

## Oyun
- Menü (büyük oynat düğmesi) → `oyun`: meyveler alttan yay çizerek fırlar, Feza parmağını sürükleyip keser. Dilimler dinozorlara doğru süzülür, kapıp çiğnerler, sevinirler.
- Kaybetmek, ceza, bomba, süre baskısı, can YOK. Kaçan meyve sessizce çimin arkasına düşer.
- Her kesiş gökyüzündeki gökkuşağını biraz doldurur (7 renk). Dolunca `dev`: kocaman bir meyve gelir, defalarca kesilir, parçalanınca büyük şölen → `kutlama` → `son` (tekrar düğmesi). Bir tur 2–2,5 dakika.
- Aynı çizgide 3+ meyve = seri: büyük kutlama. Havada aynı anda en çok 5 bütün meyve, aralarında boşluk; tempo yumuşak artar, 5 yaşa göre (meyve en yüksekte ~1 sn asılı gibi kalır; r'den cömert isabet alanı).
- Oyunda yazı yok (rakam ve başlık resmi/yazısı hariç). Bıçak/silah görünmez; kesme izi sihirli ışık. Korkutucu şey, böcek, ekran sarsıntısı, hızlı yanıp sönme (saniyede 3'ten çok) yok. Meyve suyu kan gibi durmasın: açık, parlak, konturlu.
- Dinozorlar otçul: stego yavrusu, üçboynuz yavrusu, uzunboyun yavrusu. (T. rex yok.)

## Teknik
- Klasik betikler (ES module yok), `file://` ile çalışır, internetten hiçbir şey yüklenmez. three.js `lib/three.js` (global THREE, GLTFLoader ve MeshoptDecoder içinde). Ad alanı `MV` (`src/cekirdek.js`: oku). Kod Türkçe adlarla, kısa açıklamalı.
- Modül: `MV.ekle({ad, sira, kur(ctx), guncelle(dt,t), boyut(alan)})`. `dt` ağır çekimde küçülür; gerçek süre `ctx.dtGercek`. Olaylar `MV.on/MV.olay`. Yeni dosya → `src/yukle.js`'e satır.
- Koordinat: kamera +z'den bakar (30°), z=0 düzlemi `MV.alan` (4:3'te 16×12, merkez 0,0). Meyveler z≈0, yarımlar -1..1, arka plan z<-10, dinozorlar z≈-2..1 alt %25-30'da (y0..y0+3.6), ön çim z≈2. Yatay iPad 1366x1024 esas; 16:9, uzun telefon ve dikeyde bozulmasın.
- Boya: `MV.boya({desen, isl, map, yum})`, `MV.kontur(kalınlık)`, `MV.parca(geo, mat, kalınlık)`, `MV.supur`, `MV.yaprak` (`src/goruntu.js`). Mürekkep `#2b1540`. Herkes aynı boyayı kullanır; ekte istek varsa motor ajanına.
- **Bütçe (iPad):** ekranda en çok ~120 bin üçgen, ~90 çizim çağrısı, doku ≤1024, kare başına JS <4 ms, oyun sırasında çöp (new) ve yeni gölgelendirici derlemesi yok (havuz + açılışta ısıtma). Her karede rastgele titreşen görüntü yok. PC'de (`MV.pc`) kısıntı gerekmez.

## Olaylar (ad → veri). Adları değiştirme; alan ekleyebilirsin.
| olay | veri | kim yayar |
|---|---|---|
| `parmak` | `{id, x, y, px, py, hiz, faz:'bas'|'cek'|'birak'}` dünya birimi, her hareket | kesme |
| `kes` | `{meyve, tur, x, y, r, yx, yy (kesiş yönü birim), hiz, renk, renk2, sira (bu çizgide kaçıncı), dev, ozel}` | kesme |
| `seri` | `{n, x, y}` çizgi bitince n≥3 | kesme |
| `firlat` | `{meyve, tur}` | oyun |
| `kacti` | `{tur, x}` | oyun |
| `dilim` | `{parca}` dilim dinozora yönlendi | dino |
| `kap` | `{dino, tur, renk, x, y}` ağza girdi | dino |
| `puan` | `{puan, artis, x, y}` | oyun |
| `gokkusagi` | `{k: 0..1, renk: 0..6 yeni açılan ya da -1}` | oyun |
| `basla`, `durdur`, `devam`, `menu`, `tekrar` | `{}` | arayuz ister, oyun uygular |
| `mod` | `{mod, once}` | oyun |
| `devGeldi`, `devBitti` | `{x,y,tur}` | oyun |

## Meyve sözleşmesi (`src/meyve.js`, `src/meyve2.js`)
`MV.meyve.tanim[tur] = { renk:'#suyu', renk2:'#parlak suyu', r, yuvarlak:bool, eksen:Vector3 (güzel kesit düzleminin dikmesi, genelde y), govde: BufferGeometry (KAPALI, su geçirmez, ≤2500 üçgen, indexli), kabuk: malzeme, kalin: kontur, ekler:[{geo, mat, kalin, merkez}] (sap/yaprak; kesilmez, hangi yarıda kaldıysa onunla gider), ic: malzeme (kesit yüzü), dilim: {geo, mat} (dinozorun kaptığı küçük şirin dilim) }`
- `MV.meyve.uret(tur, ölçek)` → `{grup, tur, r, tanim}`; malzeme ve geometri türler arasında paylaşılır (her fırlatışta yeniden kurma yok).
- `ic` malzemesi kesit yüzünde çalışır; yerel 3B konumu `vP`, yüzün yerel dikmesi `vNo` bilir ve **hangi düzlemle kesilirse kesilsin** doğru, iştah açıcı iç gösterir (enine: portakal çarkı, karpuz halkası, kivi ışınları; boyuna: çileğin beyaz özü, ananas göbeği, muzun ortası). Çekirdekler kesit düzleminde 2B çizilir ki yarım çekirdek/kırpık leke olmasın. Uniform gerekirse `mat.userData.u`.
- meyve.js: karpuz, portakal, çilek, muz, ananas. meyve2.js: elma, kivi, üzüm (salkım: kesilince taneler dağılır), armut, şeftali + özel **gökkuşağı meyvesi** (tur `yildiz`: yıldız meyvesi/karambola, ışıl ışıl; kesilince büyük kutlama).
## Kesme (`src/kesme.js`): parmak, isabet, gerçek düzlemle ağ kesme, kapak yüzü, yarımların uçuşu
- `MV.kesme.canli` bütün meyveler dizisi: oyun.js `MV.kesme.ekle(meyve)` ile verir; meyve nesnesi: `{grup, tur, r, x, y, z, vx, vy, vz, donme:Vector3, dev?, can?}`; hareketi kesme.js yürütür (yerçekimi `MV.kesme.G`), ekran altına düşünce `kacti` için oyuna `MV.olay('dustu',{meyve})`.
- `MV.kesme.parcalar` uçuşan yarımlar: `{grup, tur, r, x, y, z, vx, vy, vz, renk, kapildi}`; dino.js bunların yolunu ağza çevirir.
## İz ve su
`src/iz.js` parmak izi (`parmak` olaylarından) · `src/su.js` meyve suyu (`kes` olayından) · `src/efekt.js` ışık patlaması, yıldız, konfeti, seri/dev/kutlama şöleni, ekranda leke, puan pırıltısı.
## Dinozor modeli sözleşmesi (`model/dino_stego.js`, `dino_uc.js`, `dino_uzun.js`)
`(window.MV_MODEL=window.MV_MODEL||{})["stego"]="<base64 GLB>"` (anahtarlar: `stego`, `uc`, `uzun`). Yüz +Z, ayaklar y=0, boy ~1 birim (baş dahil), tek deri ağı + ayrı göz ağları, ≤14 bin üçgen, tek 1024 doku (renk düz ve temiz, gölge pişirme az: gölgeyi oyun verir), sRGB.
Kemikler: `kok, govde, gogus, boyun1..n, kafa, cene, dil1, dil2, goz_L, goz_R, kuyruk1..n, kol_L/R, bacak_L/R` (varsa alt parçalar). `cene.rotation.x` + yönde açılır (0 kapalı, 0.9 kocaman açık); ağız içi temiz modellenmiş koyu pembe boşluk, dil, küt minik dişler. Şekil anahtarları: `kirp` (göz kapanır), `gulus`, `yanak` (ağzı dolu), `saskin`. Kafa yukarı bakıp ağzı açınca İÇİ ve gözler görünmeli; bu ana poz odur.
## Dinozor davranışı (`src/dino.js`)
Bekler (nefes, göz kırpma), en yakın meyveyi gözle/başla izler, dilim yaklaşınca başını kaldırıp ağzını açar, kapar (şap!), çiğner (yanaklar), yutar, sevinir (zıplar, kuyruk sallar), uzun beklerse yalanır. Her yavrunun ayrı huyu var.
## Ses (`src/ses.js`, `sesler/`): müzik, kesme/su/kapma/çiğneme sesleri, Türkçe kadın anlatıcı. `?sessiz` mutlak sessiz.
## Bayraklar: `?sessiz &sw0 &atla` (menüyü geç) `&oto` (kendi oynar, oyun.js) `&ipad` (iPad kısıtları) `&pc` `&tohum=N` `&mod=dev|kutlama|son` (o ana atla, oyun.js).

## iPad'in kenar şeritleri (ebeveyn isteği, 12:45; bağlayıcı)
"iPad'in en alt ve en üst çizgisi kullanılmaz oluyor; üstü karartıyor. Dinozorlar aşağıda kalsın, meyveler dinozorların üstünde olsun."
- `MV.guvenli = {ust, alt, ustPx, altPx}` (cekirdek.js; dünya y sınırları + piksel). Üst şerit: saat/pil, kararır. Alt şerit: ana ekran çizgisi, kaydırınca oyundan çıkar.
- Üst şeritte yalnız gökyüzü: puan, durdur, gökkuşağının tepesi, meyvelerin tepe noktası (yarıçapıyla), rakamlar `ust`ün altında.
- Alt şeritte yalnız çim ve dinozorların ayakları: yüzler, ağızlar, düğmeler `alt`ın üstünde. Bir meyveyi kesmek için parmağın alt şeride inmesi hiç gerekmesin.
- Kesme bölgesi dinozorların başının üstünde: meyveler orada oyalanır, dinozorların yüzünü uzun süre örtmez. Oto oyuncunun ve ipucu elinin çizgileri de bu bölgede.
- Denetim: adrese `&serit` ekle; iki şerit karartılmış görünür.
