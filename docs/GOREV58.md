# GÖREV 58 — İzin istemeyi önce biz soralım; reddedilince yol gösterelim

Zeyd'in 1 Aralık akşamı build 293 denemesi. Veritabanına dokunma, deploy etme, canlıya gönderme.
**TEK derleme kuralı:** bu görevi bitirince main'e push ETME; yerelde commit et, PROJE_DURUMU'na "Görev 58 hazır, push bekliyor" yaz.
Zeyd birkaç görevi birikip tek TestFlight derlemesiyle göndermek istiyor (PM ne zaman push edileceğini söyleyecek).

## 58.1 — Kamera / galeri / dosya: önce bizim kısa sorumuz, sonra iPhone'unki

Şimdi: "Fotoğraf çek"e basınca iPhone'un izin penceresi hemen çıkıyor; Zeyd yanlışlıkla "İzin verme"ye bastı. Sonra her basışta
altta küçük bir "Ayarlar'dan açabilirsiniz" yazısı çıkıyor; fark edilmiyor, yazısı da iyi değil.

İstenen (Fotoğraf çek, Galeriden seç ve gerekiyorsa Dosya için; izin durumu `Camera.checkPermissions()` ile okunur):
- **İzin hiç sorulmadıysa (prompt):** önce bizim küçük kartımız (alttan açılan değil, belge kartının içinde, yumuşak açılır):
  Kamera: "Belgenin fotoğrafını çekmek için kameraya izin vermeniz gerekiyor." [Devam] [Vazgeç].
  Galeri: "Belgenin ekran görüntüsünü seçmek için fotoğraflarınıza erişim gerekiyor. Yalnız seçtiğiniz fotoğraf okunur." [Devam] [Vazgeç].
  "Devam" → iPhone'un izin penceresi → izin verilirse kamera / galeri HEMEN açılır (kullanıcı tekrar basmaz).
- **Reddedildiyse (denied):** düğmeye basınca belge kartının içinde belirgin bir uyarı kutusu (amber, simgeli):
  "Kamera izni kapalı. Belgenin fotoğrafını çekmek için Ayarlar'dan Kamera'yı açın." + büyük [Ayarlar'ı aç] düğmesi
  (Galeri için: "Fotoğraflar izni kapalı…"). Ayarlar'ı aç → uygulamanın ayar sayfası.
- **Kutu zaten görünürken tekrar basılırsa:** kutu dikkat çeksin — kısa yatay sallanma (3 salınım, 300 ms) + `uyari` titreşimi +
  [Ayarlar'ı aç] düğmesinde bir kez nabız. Hareket azaltma açıksa yalnız titreşim + kenar rengi bir an koyulaşır.
- Kullanıcı Ayarlar'dan izni açıp uygulamaya dönünce (uygulama öne gelince yeniden denetle) kutu kendiliğinden kaybolur.
- Aynı davranış "Sınırlı erişim" (limited) için: galeri açılır, ek uyarı yok.
- Webde bu kartlar yok (tarayıcı kendi davranışı).

## 58.2 — Bildirim izni: soru hemen, doğru anda ve doğru cümleyle

Şimdi: "Misafir gelmeden 1 saat önce haber verelim mi?" kartı rezervasyon kaydedildikten bir süre sonra, geç geliyor.

İstenen:
- Kart, **"Rezervasyonu kaydet"e basıldığı anda**, başarı bildirimiyle birlikte (ya da hemen ardından) çıkar; gecikme yok.
- Metin: başlık "Rezervasyon yaklaşınca haber verelim mi?", alt yazı "Misafir gelmeden önce ve çıkış günü telefonunuza bildirim
  gelir." Düğmeler: [Evet, haber ver] [Şimdi değil].
- "Evet, haber ver" → iPhone'un izin penceresi o anda. İzin verilirse kısa başarı bildirimi "Bildirimler açık" + titreşim.
- iPhone izni reddedilirse: 58.1'deki gibi kart içinde "Bildirim izni kapalı. Ayarlar'dan Bildirimler'i açın." + [Ayarlar'ı aç].
- "Şimdi değil" → 3 rezervasyon sonra ya da 7 gün sonra bir kez daha sorulabilir; ikinci "Şimdi değil"den sonra yalnız
  Hesap → Bildirimler'den açılır.
- İzin zaten verilmişse kart hiç çıkmaz.

## 58.3 — Galeri: hiç izin istemeyelim (iPhone'un seçicisi zaten güvenli)

Zeyd iPhone'da "Sınırlı erişim" seçti ama galeride yine bütün fotoğrafları gördü. Bu iPhone'un kendi seçicisi (PHPicker): uygulamanın
dışında çalışır, hepsini gösterir ama uygulamaya YALNIZ seçilen fotoğraf gelir; izin gerektirmez. O yüzden galeri için izin sormak
hem gereksiz hem kafa karıştırıcı.
- "Galeriden seç" iOS 14+ seçicisini (PHPicker) izin İSTEMEDEN açsın. Capacitor Camera `getPhoto({source: Photos})` izin
  istiyorsa izin gerektirmeyen yolu kullan (`Camera.pickImages({limit:1})` ya da eşdeğeri) ve doğrula: izin penceresi hiç çıkmamalı.
- Galeri için 58.1'deki ön soru kartı ve "izin kapalı" kutusu GEREKMEZ (yalnız kamera ve bildirim için kalır).
- Info.plist'te NSPhotoLibraryUsageDescription artık gerekmiyorsa kaldır (App Store incelemesi gereksiz izin metnini sorgulayabilir);
  NSPhotoLibraryAddUsageDescription vb. başka yerde kullanılıyorsa dokunma.

## 58.4 — Takvim sekmesindeki "Belgeden rezervasyon ekle" kalksın

Görev 53'te hem Villalar'a hem Takvim (Ajanda) sekmesine eklendi. Zeyd yalnız **Villalar**'da istiyor. Takvim'deki kartı (`#ajBelgeYer`)
kaldır; Villalar'daki kalsın. Rezervasyon formlarındaki "Belgeden doldur" aynen kalır.

## Test (kısa, 15 dakikayı geçme)

Sahte ortamda izin durumları (prompt / granted / denied / limited) taklit edilerek ekran görüntüleri: ön soru kartı, reddedildi kutusu,
tekrar basınca sallanma (iki kare), bildirim kartının kaydetle aynı anda çıkışı.

## Bitince

Yerelde commit (PUSH YOK). PROJE_DURUMU güncelle. En altta çok kısa özet.
