# GÖREV 56 — Belge seçenekleri hep açık + çıkan misafirin depozitosu tek dokunuşla

Zeyd'in 1 Aralık geri bildirimi. Veritabanına dokunma, deploy etme, canlıya gönderme.
(PM notu: rezervasyon-oku Sonnet 5.5 ile yayında (v3); Görev 55 SQL'i uygulandı — cihaz_token, cihaz_token_kaydet/sil, bildirim_kuyrugu_tum.)

## 56.1 — "Belgeden doldur": seçenekler hep görünsün, kart açılıp kapanmasın

Şimdi: "Belgeden doldur" kartı bir düğme (`#bd-ac`, aria-expanded); dokununca altında seçenekler açılıp kapanıyor. Zeyd bunu istemiyor.

İstenen (yeni rezervasyon formunda, düzenleme formunda ve Görev 53'ün "Belgeden rezervasyon ekle" penceresinde aynı):
- Kartın başlığı ("Belgeden doldur · PDF, ekran görüntüsü ya da mesaj") yalnız başlık: dokunulamaz, açılıp kapanmaz, ok / aria-expanded yok.
- Altında seçenekler HEP açık, her biri ayrı ve tek dokunuşla doğrudan açar:
  - **Fotoğraf çek** → kamera doğrudan.
  - **Galeriden seç** → fotoğraf galerisi doğrudan.
  - **Dosya (PDF)** → Dosyalar doğrudan.
  - **Metni yapıştır** → metin alanı.
  Arada iPhone'un "Photo Library / Take Photo / Choose File" menüsü ÇIKMAMALI (uygulamada Görev 52.6'daki Capacitor Camera ile; bunun
  her üç girişte de kullanıldığını doğrula).
- Webde (tarayıcıda) şimdi tek "Dosya ya da fotoğraf" düğmesi var: webde de dört ayrı düğme olsun (kamera: `capture="environment"`,
  galeri: `accept="image/*"`, dosya: `accept="application/pdf"`). Safari'nin kendi menüsü webde engellenemiyorsa PROJE_DURUMU'na yaz;
  uygulamada (TestFlight) doğrudan açılması esas.
- İlk kullanım onayı (Anthropic) ilk seçeneğe dokununca bir kez çıkar, "Devam" deyince o seçenek hemen açılır (kullanıcı tekrar
  dokunmak zorunda kalmaz).
- Rehberdeki "Belgeden doldur" ipucu (`bekle:"ileri"`, `bd-ac` hedefi) yeni yapıya uyarlansın: hedef seçenekler satırı, ipucu bir kez.
- Belge okunurken seçenekler soluk ve dokunulmaz; "İptal" görünür (şimdiki gibi).

## 56.2 — Çıkan misafirin depozitosu: villaya girmeden sorulsun

Şimdi: çıkış günü gelince depozito sorusu ("Depozito 5.000 ₺ sizde. Misafire iade ettiniz mi?" · İade ettim / Bir kısmını kestim /
Hiç iade etmedim — `depIadeKart`, index.html ~10282) yalnız o eski rezervasyonun penceresinin içinde. Zeyd: "Sıradaki misafiri
görüyorum ama bir önceki çıkan misafirin depozitosunu verdik mi, onu girmek için ta eski adama girmem lazım, unutturuyor."

İstenen: depozitosu sorulmamış çıkmış misafir varsa, kullanıcı aramadan önüne gelsin:
- **Villa sayfasında**, "Sıradaki" kartının hemen ÜSTÜNDE küçük bir kart:
  "Ahmet Y. çıktı (30 Kasım) · Depozito 5.000 ₺ sizde. İade ettiniz mi?"
  Düğmeler aynı satırda / hemen altında: [İade ettim] [Bir kısmını kestim] [Hiç iade etmedim].
  - "İade ettim" → tek dokunuş, kaydeder, kart başarı bildirimiyle (Görev 51.6) kapanır, titreşim.
  - "Bir kısmını kestim" → kartın içinde tutar alanı ("Kesilen tutar") + isteğe bağlı kısa not + "Kaydet". Pencere açılmaz.
  - "Hiç iade etmedim" → tek dokunuş.
  Kaydı mevcut depozito iadesi kaydıyla aynı yere yaz (rezervasyon_mali / `r.depIade`; Görev 8.5 mantığı). Sonradan o rezervasyonun
  içinden "değiştir" ile düzeltilebilir (şimdiki gibi).
- **Villalar listesinde** o villanın kartında küçük amber etiket: "Depozito sorulmadı" (dokununca villa sayfası açılır, kart en üstte).
- **Takvim → Ajanda**'da "Depozito iadesi" etiketi zaten var; dokununca aynı kart açılsın.
- Birden fazla bekleyen varsa (ör. iki misafir çıktı) en eskisi önce, kartta "1/2" gösterilir.
- Kart ne zaman görünür: çıkış günü saat 10:00'dan sonra (çıkış saati) ve elde depozito > 0 ve iade kaydı yoksa. 30 günden eski
  çıkışlar için gösterme (eski veriler kullanıcıyı boğmasın).
- Yetki: depozito iadesini şimdi kim işaretleyebiliyorsa kart yalnız ona görünür (bakıcı da yazabiliyorsa bakıcıya da). Yetki
  kurallarını değiştirme; yazamayan hesaba kart çıkmasın.
- Bildirime bağlantı: 11:00 "X çıkış yaptı · villa hazırlığı" bildirimine dokunulunca villa sayfası bu kart en üstte açılsın
  (Görev 55 payload'ında villa_id / rezervasyon_id var).

## Test (kısa, 15 dakikayı geçme)

- Sahte ortamda: belge kartı (uygulama ve web) ekran görüntüsü; her düğme doğrudan ilgili seçiciyi çağırıyor.
- Dünkü tarihte çıkmış, 5.000 ₺ depozitolu sahte rezervasyon → villa sayfasında kart; "İade ettim", "Bir kısmını kestim 3.000",
  "Hiç iade etmedim" ayrı ayrı; Villalar etiketi; ekran görüntüleri (normal ve büyük yazı).

## Bitince

Commit + push (main). PROJE_DURUMU güncelle. En altta çok kısa özet + deneme linki: https://zeydusht.github.io/villa-takvimim/
