# Feza Meyve Şöleni 🍉🦕

5 yaşındaki Feza için yapılmış, Türkçe seslendirmeli, çizgi roman görünüşlü, üç boyutlu bir meyve kesme oyunu.
Meyveler havaya fırlıyor, Feza parmağıyla kesiyor, aşağıda bekleyen üç otçul yavru dinozor dilimleri havada kapıp yiyor.

**Nasıl oynanır?** Parmağını meyvelerin üstünden kaydır. Dokunmak ya da basılı tutmak da keser. Kimse dokunmazsa beyaz bir el nasıl yapılacağını gösterir.

- **Canı çeken dinozor:** Yavrulardan birinin başında bir baloncuk açılır; içindeki meyve havada altın gibi parlar. Onu kesince yavru sevinçle dans eder.
- **Sürprizli meyveler:** Buzlu meyve her şeyi bir süre yavaşlatır, balonlu meyve havada asılı kalır, mıknatıslı meyve ötekileri yan yana dizer.
- **Dört yer:** Kır, kumsal, karlı tepe ve ışıklı gece. Her yerin kendi müziği, meyveleri ve dostları var: gülen balon, yunusla minik balina, kızaklı penguenle kardan adam, uyku başlıklı ay.
- **Yumurtalar:** Her yerde bir yumurta bekler. Orada oynadıkça çatlar ve içinden yeni bir yavru çıkar. Feza sofraya hangi üç yavrunun oturacağını kendisi seçer.
- **Yedi yavru:** stegosaurus, uzunboyunlu, triceratops, ankilozor, parazorolof, pakisefalo ve iguanodon. Her birinin kendi huyu, şakası ve sevinç dansı var.
- Her kesiş gökyüzündeki gökkuşağını biraz doldurur. Gökkuşağı tamamlanınca dev bir meyve gelir; parçalanınca kutlama başlar.
- Aynı çizgide ya da art arda üç ve daha çok meyve kesince özel kutlama çıkar. Ara sıra gelen gökkuşağı meyvesi en özelidir.
- Kaybetmek, ceza, bomba ya da süre baskısı yok. Kaçan meyve sessizce çimenlerin arkasına iner.
- Bir tur yaklaşık iki dakika sürer ve her seferinde farklıdır. Okuma bilmek gerekmez.

17 meyve: karpuz, portakal, çilek, muz, ananas, elma, armut, şeftali, kivi, üzüm ve gökkuşağı meyvesi; kumsalda hindistancevizi ve mango, karda nar ve ahududu,
gecede ejder meyvesi ve incir. Meyveler gerçekten parmağın geçtiği yerden bölünür.

## iPad'e kurmak
Safari ile oyunun sayfasını aç › Paylaş › Ana Ekrana Ekle. Bir kez açıldıktan sonra internetsiz de çalışır.
Bilgisayarda `index.html` dosyasına çift tıklamak yeterlidir. Açılan yavrular ve yumurtalar o cihazda saklanır.

## Yapım
Oyunu **Claude Code** (Anthropic) ve **Codex** (OpenAI) yaptı. Grafik kütüphanesi three.js (MIT). Dinozorlar, öteki karakterler ve meyveler bu oyun için modellendi;
müzik ve efektler bilgisayarda üretildi, anlatıcı sesi yapay seslendirmedir (`gen_voice.py`).
