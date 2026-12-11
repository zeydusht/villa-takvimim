# Görev 65 — Demo'yu gez, bakıcı iptal edemez, fazla ödeme sorusu, onayı geri al

Kişiler, villalar ve belgeler uydurma. Gerçek veritabanına istek gitmez: Supabase uçları `docs/qa/gorev64/qa-ortam.js`
içinde sahte ve bellekte. Sunucu kuralı (65.2) `docs/VERITABANI_GOREV65.sql` dosyasında, uygulanmadı.

## Test

`gorev65-test.js <adres> <ekran klasörü> [ABCD]` (Playwright WebKit, 390 px; `NODE_PATH` playwright-core'un kurulu olduğu yeri göstermeli)

- A — 65.1 "Demo'yu gez": giriş ekranındaki düğme (TR / EN), demo açılışı ve üst şerit, villa, rezervasyon, teklif önizlemesi,
  villa sayfası önizlemesi (WhatsApp bağlantısı açılmaz, not çıkar), Gelir & gider, Takvim, Hesap; "Demo'da kullanılamaz"
  (Airbnb/Booking takvim bağlama, bakıcılar, hesap silme, bildirimler); belge telefonda okunur, okunamayan belgede
  "Demo'da yalnız telefonda okuma çalışır"; demo boyunca dışarıya hiç istek yok, fotoğraflar uygulamanın içinden;
  "Demodan çık" → giriş ekranı, cihazdaki kayıtlar aynen; rehber (yardımlı mod) çalışır; internetsiz açılır;
  girişli kullanıcıda düğme yok ve demodan çıkınca gerçek oturum yerinde; demoda dil değiştirme; iPhone (sahte uygulama
  ortamı): açılışta hiçbir izin istenmez, bildirim kartında "Evet" → "Demo'da kullanılamaz", durum çubuğu yazısı koyu;
  bilgisayarda şerit boydan boya.
- B — 65.2 bakıcı rezervasyonda "Rezervasyonu iptal et" görmez; sahip görür.
- C — 65.3 kalandan fazla ödeme: Ödemeler, "Ödemeyi al", hızlı pencere "Başka tutar aldım" (TR / EN); kalan kadar girince soru yok.
- D — 65.4 Hesap → Gizlilik: onay verildiyse satır görünür; "Onayı geri al" → bildirim + Geri al; geri alınınca bir sonraki
  zor belgede yeniden sorulur; onay yoksa satır yok; çok büyük yazı 320 px.

Çalıştırma: `www` klasörünü 8765'te sun, sonra `node docs/qa/gorev65/gorev65-test.js http://127.0.0.1:8765/ docs/qa/gorev65`.

Sonuç: 83 kontrol, hepsi geçti (A 50, B 5, C 16, D 12).

Regresyon: `docs/qa/gorev64/qa-akislar.js` (D akışı yeni fazla ödeme sorusuyla; ekran akislar/akis-D1b-fazla-odeme-sorusu-390.png),
`qa-akislar2.js`, `belge-onay-test.js`, `docs/qa/gorev60/gorev60-test.js`, `docs/qa/demo/demo-test.js` (etiket yerine şerit,
paketli fotoğraflar, yazı boyutu tercihi demoya taşınır), `docs/qa/demo2/acilis-test.js` — geçti.
`docs/qa/demo2/demo2-test.js`: şerit kontrolü geçti; "Sıradaki koyu yeşil, saat ≥ 40 px" kontrolü (6 satır) Görev 59'da kart
yeniden tasarlandığından beri eski, Görev 65 ile ilgisi yok; dokunulmadı.

## Demo fotoğrafları

`www/img/demo/` — 4 örnek villa × 3 fotoğraf (1000 px, webp) + küçük kare (320 px): 24 dosya, toplam yaklaşık 2,2 MB.
Önceki demoda Unsplash'ten (images.unsplash.com) canlı yüklenen aynı 12 fotoğraf; Unsplash lisansı. Uygulamaya gömülü,
demo internetsiz çalışır.

## Ekran görüntüleri

| Dosya | Ne gösteriyor |
|---|---|
| 651-giris-demoyu-gez-390.png, …-en.png | Giriş ekranı: "Demo'yu gez" / "Try the demo" ve alt yazı |
| 651-demo-villalar-390.png, …-en.png | Demo açıldı: üstte "Demo · örnek veriler, kaydedilmez" + "Demodan çık" |
| 651-demo-villa-390.png, 651-demo-rezervasyon-390.png | Villa ekranı, rezervasyon detayı |
| 651-demo-teklif-onizleme-390.png | Teklif → "Teklifi önizle": misafirin göreceği teklif, bağlantı oluşturulmaz |
| 651-demo-villa-sayfasi-onizleme-390.png, …-en.png | Villa sayfası önizlemesi |
| 651-demo-onizleme-whatsapp-notu-390.png | Önizlemede WhatsApp düğmesi açılmaz, kısa not |
| 651-demo-gelir-gider-390.png, 651-demo-takvim-390.png | Gelir & gider, Takvim sekmesi |
| 651-demo-ical-kullanilamaz-390.png, …-en.png | Airbnb/Booking takvim bağlama → "Demo'da kullanılamaz" |
| 651-demo-hesap-silme-kullanilamaz-390.png | Hesap silme → "Demo'da kullanılamaz" |
| 651-demo-belge-yalniz-telefonda-390.png | Telefonda okunamayan belge → "Demo'da yalnız telefonda okuma çalışır" |
| 651-demo-rehber-390.png | Yardımlı mod açıkken rehber demoda çalışıyor |
| 651-demo-internetsiz-390.png | İnternet yokken demo |
| 651-demo-iphone-bildirim-kullanilamaz-390.png | iPhone: bildirim kartında "Evet" → "Demo'da kullanılamaz" |
| 651-demo-bilgisayar-1280.png | Bilgisayarda şerit |
| 651-demodan-cikis-giris-390.png | "Demodan çık" → giriş ekranı |
| 652-bakici-iptal-yok-390.png | Bakıcının rezervasyon penceresinde iptal düğmesi yok |
| 653-fazla-odeme-soru-390.png, …-en.png | "Kalan … ₺, siz … ₺ yazdınız. Doğru mu?" [Evet, kaydet] [Düzelt] |
| 653-hizli-pencere-baska-tutar-390.png | Hızlı pencere "Başka tutar aldım" ile fazla tutar |
| 654-gizlilik-onay-satiri-390.png, …-en.png, …-cokbuyuk-320.png | Hesap → Gizlilik: "Telefonda okunamayan belgeler Claude'a gönderilir · Onayı geri al" |
| 654-onay-geri-alindi-390.png | Geri alındı bildirimi + Geri al |
| 654-sonraki-belgede-yeniden-soruldu-390.png | Geri alındıktan sonra zor belgede onay yeniden soruldu |
