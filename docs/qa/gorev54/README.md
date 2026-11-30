# Görev 54 — WhatsApp'tan "Paylaş → Villa Takvimim" (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur: python -m http.server 8765 -d www
node docs/qa/gorev54/paylas-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev54
```

Bu bilgisayar Windows; iOS simülatörü burada çalışmıyor. Bu yüzden gerçek "Paylaş" listesi denenemedi.

Test, sahte Capacitor eklentileriyle çalışıyor:
- App: `getLaunchUrl`, `appUrlOpen`.
- Filesystem: `readFile`, `deleteFile`.

iOS'un uygulamaya verdiği `file:///…/Documents/Inbox/…` adresinden sonrası uçtan uca deneniyor.

## Sonuç: webkit, 9 kontrol, hepsi geçti

| Durum | Sonuç |
|---|---|
| (1) Uygulama kapalıyken (soğuk açılış) ekran görüntüsü paylaşıldı. Giriş yapılmamışken bekliyor: pencere açılmıyor, dosya okunmuyor | ✓ |
| (1) Giriş yapılınca kaldığı yerden sürüyor: dosya okunuyor, Inbox'taki kopya siliniyor | ✓ |
| (1) Resim JPEG'e çevrilip gidiyor, onay ekranı kendiliğinden geliyor | ✓ |
| (2) Uygulama açıkken PDF paylaşıldı: PDF olarak gidiyor, kopya siliniyor, onay ekranı geliyor | ✓ |
| (2) Açık bir pencere (rezervasyon) varken bekliyor, pencere bozulmuyor; kapanınca akış başlıyor | ✓ |
| Sayfa hatası yok | ✓ |

Ekran görüntüleri:
- `541-kapaliyken-onay-390.png`: uygulama kapalıyken.
- `542-acikken-onay-390.png`: uygulama açıkken.

## Yapılanlar

- **54.1 iOS:**
  - **Info.plist:**
    - `CFBundleDocumentTypes`: PDF (`com.adobe.pdf`) ve resim (`public.jpeg`, `public.png`, `public.heic`); rol Viewer, `LSHandlerRank` Alternate.
    - `LSSupportsOpeningDocumentsInPlace` = false: dosya uygulamanın Inbox klasörüne kopyalanır.
  - **Dosya adresinin gelmesi:**
    - Açıkken `appUrlOpen` olayıyla, kapalıyken `getLaunchUrl` ile gelir.
    - Uygulama zaten Scene tabanlı (`SceneDelegate` → `SceneDelegateProxy`, `lastURL`).
  - **native.js:**
    - Gelen adresi `VTNative.gelenBelge` olarak saklar ve `vt-belge-gelen` olayını yollar.
    - `belgeOku` dosyayı okur (Filesystem.readFile, base64).
    - `belgeSil` Inbox'taki kopyayı siler (Filesystem.deleteFile).
  - **index.html:**
    - Akış uygulama hazır olunca başlar: giriş yapılmış, villalar yüklü; açılış perdesi, açık pencere ve rehber yok. Hazır değilse 1,5 sn'de bir yeniden dener.
    - Dosya okunur ve kopya hemen silinir. İlk kullanım onayından sonra Görev 53 akışı başlar: okuma → eşleştirme → onay ekranı.
    - Tür dosyanın ilk baytlarından anlaşılır; anlaşılmazsa uzantıya bakılır.
    - HEIC ve diğer resimler, WebView'in açabildiği ölçüde JPEG'e çevrilir (1600 px).
- **54.3 Android:**
  - `ACTION_VIEW` filtresi eklendi: content://, PDF ve `image/*` ("Birlikte aç → Villa Takvimim"). Aynı akış çalışır.
  - `ACTION_SEND` (Paylaş) eklenmedi. Capacitor gönderilen dosyayı (EXTRA_STREAM) sayfaya vermiyor; bunun için ek bir eklenti gerekir.
  - Android yalnız deneme APK'sı.
- **54.2 Paylaşım uzantısı (Share Extension):** Yapılmadı. Yalnız 54.1 WhatsApp listesinde görünmezse gerekir. O durumda yapılacaklar `docs/PROJE_DURUMU.md`'de.

## Zeyd'in iPhone'da denemesi

WhatsApp'ta belgeye uzun bas → Paylaş → Villa Takvimim. Uygulama açılır, belge okunur ve "Bu rezervasyon mu?" ekranı gelir.

Bunun için iki şey gerekiyor: yeni bir TestFlight build'i ve Görev 52'deki rezervasyon-oku deploy'u (villa adı için).
