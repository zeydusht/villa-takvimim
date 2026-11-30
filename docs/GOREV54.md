# GÖREV 54 — WhatsApp'tan "Paylaş → Villa Takvimim": belge indirip kaydetmeden gelsin

Önce Görev 53 bitmiş olmalı (bu görev onun akışını kullanır). Veritabanına dokunma, deploy etme, canlıya gönderme.

## Neden

Platformlar ve misafirler rezervasyon PDF'ini / ekran görüntüsünü WhatsApp'tan atıyor. Ev sahibi indir-kaydet-uygulamayı aç-dosyayı bul
yapmak istemiyor. WhatsApp'ta belgeye uzun basıp "Paylaş" (ya da PDF'i açıp paylaş simgesi) → listede **Villa Takvimim** → uygulama açılır →
Görev 53'teki okuma + eşleştirme + onay ekranı kendiliğinden gelir.

## 54.1 — iOS: uygulama belge açabilsin (ilk yol, uzantısız)

- Info.plist: `CFBundleDocumentTypes` → PDF (`com.adobe.pdf`), resimler (`public.jpeg`, `public.png`, `public.heic`), rol Viewer,
  `LSHandlerRank` Alternate. `LSSupportsOpeningDocumentsInPlace` = false (dosya uygulamaya kopyalansın).
- Uygulama dosyayla açılınca (`@capacitor/app` `appUrlOpen`, file:// URL) dosyayı `@capacitor/filesystem` ile oku → base64 → Görev 53 akışı.
  Uygulama kapalıyken açıldıysa da (soğuk açılış) çalışsın: oturum yüklenip ana ekran hazır olunca akış başlasın.
- Giriş yapılmamışsa: önce giriş, sonra akış kaldığı yerden.
- Okunan dosya iş bitince uygulamanın Inbox klasöründen silinsin (belge saklanmaz kuralı).
- HEIC gelirse sunucuya göndermeden önce JPEG'e çevir (sunucu yalnız jpeg/png/webp kabul ediyor).
- ios.yml derlemesi geçmeli.

Doğrulama sorusu: iOS bu yolla Villa Takvimim'i WhatsApp paylaşım listesinde gösteriyor mu? Simülatörde Dosyalar uygulamasından bir PDF'i
"Paylaş"la deneyip ekran görüntüsü al. Göstermiyorsa 54.2'ye geç.

## 54.2 — Gerekirse: Paylaşım uzantısı (Share Extension)

Yalnız 54.1 WhatsApp'ta görünmezse ya da WhatsApp'tan düz METİN mesaj paylaşmak da istenirse:
- Xcode'da Share Extension hedefi; App Group ile ana uygulamaya dosyayı / metni bırakır, `villatakvim://belge` adresiyle ana uygulamayı açar.
- İmzalama: uzantı için ayrı bundle id (`com.zeydtekin.villatakvim.paylas`) ve provisioning profili gerekir. CI'daki imzalama (ios.yml,
  ios/ci/imza-duzelt.sh) bunu desteklemiyorsa DUR, PROJE_DURUMU'na Zeyd'in Apple'da yapması gerekenleri madde madde yaz (PM anlatacak).

## 54.3 — Android (varsa)

android klasörü kullanılıyorsa: `ACTION_SEND` / `ACTION_VIEW` intent filtreleri (application/pdf, image/*, text/plain) ve aynı akış.
Kullanılmıyorsa atla ve yaz.

## Test (kısa)

Simülatörde Dosyalar → PDF → Paylaş → Villa Takvimim → onay ekranı geliyor (ekran görüntüleri). Uygulama kapalıyken ve açıkken ayrı ayrı.

## Bitince

Commit + push (main) — DİKKAT: main'e push TestFlight'a yeni build yükler, bu istenen bir şey. PROJE_DURUMU güncelle.
En altta çok kısa özet: Zeyd'in iPhone'da nasıl deneyeceği (WhatsApp → belge → Paylaş → Villa Takvimim) tek cümle.
