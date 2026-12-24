# İkinci tur sözleşmesi (24 Aralık; SPEC.md'nin üstüne yazar, gerisi geçerli)
**Ebeveyn:** "Dinozorları biraz daha küçültelim, meyveleri de. 2 kişilik ve serbest oyun olmasın. 1 (dinozorun canı meyve çekiyor), 2 (sürprizli meyveler), 4 (yumurtalar), 5 (yeni yerler) güzel, yapalım. Oyuna biraz karakter kazandıralım. İlk giriş garip bir şekilde donmuş gibi oluyordu; yükleme mi koyarsın…"
Eski sözler geçerli: neşeli, renkli, cilalı; **her şey birbirine girmesin, gözle seçilebilsin**; kurallar basit; iPad Pro M1'de 60 kare; kesme hissi tatmin edici. Ceza, kayıp, süre baskısı, yazı, bomba, korkutucu şey, **böcek** yok.

## Akış
`menu` (oynat + harita düğmesi + sofra düğmesi) → `oyun` → `dev` → `kutlama` → `yumurta` (yalnız bu yerin yavrusu daha çıkmadıysa) → `son` (tekrar, harita, sofra, ev).
Oynat her zaman tek dokunuşta son seçilen yerde başlar. Bütün yerler baştan açık (kilit yok). Yumurta: her turda biraz çatlar; `MV.kayit.gerek()` turda çatlar.
## Veri (`src/kayit.js`, hazır; oku): `MV.kayit.v = {yer, sofra:[3], acik:[], yumurta:{yer:n}, tur, yeni}`, `MV.kayit.yaz()`, `MV.YERLER`, `MV.YAVRULAR`, `MV.BOY` (bütün boylar buradan çarpılır).
Bayraklar: `&yer=kumsal|kar|gece` · `&sofra=anki,uzun,uc` · `&hepsi` (bütün yavrular açık) · `&yumurta=N` (bu yerin çatlak sayısı) · `&mod=yumurta` · `&kayit` (sessizde kalıcı kayıt) · `&guc=buz|balon|miknatis` (sık gelsin) · `&istek=cilek` (hemen istensin).
## Yeni olaylar
| olay | veri | kim |
|---|---|---|
| `yer` | `{yer}` yer değişti, sahnesi hazır | arkaplan |
| `yerSec` / `sofraSec` | `{yer}` / `{sofra:[3]}` seçildi | secim → arkaplan / dino uygular |
| `sofra` | `{sofra}` yavrular sahnede hazır | dino |
| `istek` | `{dino, tur}` dinozor meyve istedi | istek |
| `istekOldu` | `{dino, tur, x, y}` istenen dilim o dinozorun AĞZINA girdi | istek |
| `istekBitti` | `{dino, tur}` sessizce vazgeçti | istek |
| `guc` | `{guc, x, y, sn}` sürprizli meyve kesildi | ozel |
| `gucBitti` | `{guc}` | ozel |
| `yumurtaCatla` | `{yer, n, gerek}` | yumurta |
| `yavruCikti` | `{dino, yer}` | yumurta |
| `yumurtaBitti` | `{cikti}` → oyun `son`a geçer | yumurta |
| `yukle` | `{k:0..1}` gerçek hazırlık payı | çekirdek |
## Modüller arası arayüz
- **Yer** (`arkaplan.js`: `MV.yer`): `MV.yer.ekle(ad, {palet, kur(ctx,grup), guncelle(dt,t), boyut(alan)})`, `MV.yer.sec(ad)→Promise`, `MV.yer.simdi`. `palet`: gökyüzü (üst, orta, ufuk), bulut, uzak tepe, yakın tepe, zemin, ön bitki, gökkuşağı gücü, kutlama göğü. Çerçeve ortak gök/tepe/zemin/gökkuşağını paletle boyar; yer dosyası (`yer_<ad>.js`) kendi süslerini ve sürprizini ekler; istemezse ortak tepe/çim/bulutu kapatır (`palet.cim=false` …). Kullanılmayan yer çizilmez; kurulumu ilk seçilişte ya da açılışta parça parça. Gökkuşağı HER yerde görünür (gece: ay ışığında gökkuşağı). Zemin çizgisi ve dinozorların durduğu yer bütün yerlerde aynı.
- **Meyve** (`meyve3.js`: hindistan, mango, nar · `meyve4.js`: ahududu, ejder, incir): SPEC.md meyve sözleşmesi aynen. Ayrıca herkes `tanim[tur].simge` (küçük 2B SVG metni, baloncuk ve seçim için; mürekkep çizgili) verir; eski 11 meyvenin simgelerini **meyve3** ajanı `src/meyve3.js`'te ekler.
- **Dinozor** (`dino.js`): `MV.dino.liste` (soldan sağa üç yavru; alanlar aynı), `MV.dino.sofra([ad,ad,ad])→Promise` (gerekirse modeli yükler), `MV.dino.sevin(D, güç)`, `MV.dino.bas(D)→{x,y,r}` (z=0 düzleminde baş yeri), `MV.dino.yavru(ad)→Promise<{grup, …}>` (yumurta sahnesi için tek yavru). Dilim yollarken önce `MV.istek && MV.istek.hedef(tur)` sorulur; dinozor dönerse dilim ona gider.
- **İstek** (`istek.js`): `MV.istek.simdi = {dino, tur}|null`, `MV.istek.hedef(tur)`. Aynı anda EN ÇOK BİR istek. Baloncuk yavrunun başının üstünde ama küçük: yüzü ve kesme bölgesini kapatmaz, havadaki meyveyle karışmaz (soluk/beyaz baloncuk, meyve simgesi, altında kuyruk). oyun.js isteneni kısa sürede yollar (`MV.istek.simdi.tur`).
- **Güç** (`ozel.js`): normal bir meyvenin üstüne giydirilir: `MV.ozel.giydir(meyve, guc)`; meyvede `m.guc`. `buz`: meyve buz küpünde; kesilince buz çıtır çıtır, 4 sn her şey yavaşlar (`MV.kesme.yavas(oran, sn)`), hafif kar pırıltısı. `balon`: meyve balona bağlı, yavaşça yükselip ~5 sn asılı kalır; kesince balon da patlamaz, neşeyle uçar gider. `miknatis`: meyvenin yanında sevimli mıknatıs; kesilince havadaki meyveler (azsa oyun 2-3 meyve yollar) yumuşakça bir araya toplanır, tek çizgide kesilir. oyun.js yolu dışında yürütmek için `m.surucu = function(m, dt)`. Aynı anda en çok bir güçlü meyve, turda 4-6 kez.
- **Yumurta** (`yumurta.js`): `MV.yumurta.baslat(yer)`. Sahne: yavrular sevinçle bakarken ortaya yerin renginde desenli kocaman yumurta yuvarlanır; Feza dokundukça sallanır, tur sayısı kadar çatlar; son turda kabuk açılır, yavru çıkar, gözünü kırpar, ilk dilimi yer, sofraya katılır (`kayit`: acik, yeni). Çıkan yavru otomatik sofraya oturmaz ama `son` ekranında sofra düğmesi parlar. Dokunulmazsa 4 sn sonra kendi ilerler; en çok ~10 sn (yavru çıkınca ~16 sn).
- **Seçim** (`secim.js`): `MV.secim.ac('harita'|'sofra')`, `.kapat()`. Harita: dört yer kocaman, resimli, tek dokunuş = seç ve kapat; o yerin yumurtasının ne kadar çatladığı görünür. Sofra: açık yavrular ve gölge hâlinde gelecekler; dokununca oturur/kalkar, hep üç yavru. Yazı yok.
- **Modeller** (`model/dino_<ad>.js`, SPEC.md model sözleşmesi aynen: kemik ve şekil adları, ≤13 bin üçgen): `anki` ankilozor (topuz kuyruk, tombul zırh; açık turuncu/şeftali) · `para` parazorolof (arkaya uzanan ibik; pembe-mercan) · `paki` pakisefalo (kubbe kafa, etrafında minik yumrular; sarı-hardal) · `igu` iguanodon (başparmağı hep "aferin" gibi; açık yeşil-limon). Eski üçüyle aynı aileden, onlar kadar sevimli.
## Dosya sahipleri: yalnız kendi dosyana yaz
acilis: cekirdek.js, yukle.js, index.html, goruntu.js, style.css'te `#acilis` · yer: arkaplan.js · kumsal/kar/gece: yer_*.js · meyve3/meyve4 · davranis: dino.js · istek · ozel · oyun: oyun.js **ve kesme.js** · yumurta · arayuz: arayuz.js, style.css · secim: secim.js, secim.css (arayuz bağlar) · ses: ses.js, sesler/ · anki/para/paki/igu: model.
## Karakter
Oyunun kişiliği dinozorlardan gelir: her yavrunun kendi huyu, sevinci, sesi ve minik şakası olsun; birbirlerine baksın, kıskanmadan paylaşsınlar; isteği olunca kendi dansını yapsın. Şaka ekranı doldurmaz: aynı anda tek şaka.
## Bütçe: iPad'de SPEC.md ile aynı (120 bin üçgen, 90 çağrı, oyun sırasında derleme yok). Yeni yer ya da yavru açılışı uzatmasın.
## Arkadaki karakterler (ebeveyn, 24 Aralık 14:55; bağlayıcı)
"Karlı tepede arkada penguen, kardan adam vesaire var. Onların da kalitesi, animasyon ve çizim, model kalitesi dinozorlar kadar iyi olmalı. Meyveler kadar."
- Bütün yerlerdeki karakter ve sürprizler (penguen, kardan adam, yunus/balina, ay, balon/uçurtma, palmiye, ev, mantar…) aynı ölçüde: gerçek 3B, oyunun boyası (`MV.boya`) ve mürekkep çizgisi, düzgün biçim, canlı yüz (ışıltılı göz, gülüş), ağırlığı hissedilen kemikli/fizikli hareket (hazırlık, taşma, yerleşme), göz kırpma, oyuna tepki (kesişte bakma, seride sevinme, kutlamada dans). Düz kesilmiş kâğıt gibi duran, sallanan resim olmaz.
- Seçilecek kadar büyük olsunlar ama kesme bölgesine girmesin, dinozorların önüne geçmesin.
- Karakter modelleri ayrı dosyada: `model/sus_penguen.js`, `sus_kardan.js`, `sus_yunus.js`, `sus_balina.js` (dinozor modelleri gibi base64 GLB, `MV.modelYukle` benzeri tembel yükleme; ≤5 bin üçgen; şekil/kemik: `kirp`, `gulus`, baş, kol/yüzgeç, gövde). Yapanlar: `suskar` (penguen, kardan adam) ve `susdeniz` (yunus, balina). Yer ajanları bunları sahneye bağlar ve oynatır.
- Yer başına sınır: ~16 çizim çağrısı, 25 bin üçgen.
