# Görev 64 — uçtan uca QA, belge okuma onayı sadeleşti, App Store son kontrolü

Rapor: `docs/qa/QA_RAPORU_64.md` (bulunan sorunlar, önem, durum, PM kararları). App Store / TestFlight: `docs/APPSTORE.md`
("Harici TestFlight — Test bilgileri (Görev 64.3)" bölümü).

Kişiler, villalar ve belgeler uydurma. Gerçek veritabanına istek gitmez: Supabase uçları `qa-ortam.js` içinde sahte ve bellekte.

## Araçlar

- `qa-ortam.js` — ortak test ortamı (sahte Supabase: auth, tablolar, RPC, depolama, edge function; veri setleri:
  bos, tek, onbes, uc300, sinir, bakici, onaysiz; ekran boyutu 390 / 375 / 320; yazı normal / büyük / çok büyük; dil;
  çevrimdışı / yavaş bağlantı; `denetle()`: taşma, üst üste binme, kesik yazı, dar sütun, WCAG kontrastı, İngilizcede kalan Türkçe).
- `qa-ekranlar.js <adres> <klasör> [veri=…] [boyut=…] [yazi=…] [dil=en]` — 23 ekranı her kombinasyonda gezer, ekran görüntüsü +
  `sonuc.json`. 39 kombinasyon, 955 ekran kaydı çalıştırıldı.
- `qa-akislar.js <adres> <klasör> [ABCDEF]` — A kayıt/onay/giriş, B villa ekleme, C rezervasyon ekle/düzenle/iptal/geri al,
  D ödeme, E hesap silme, F bakıcı.
- `qa-akislar2.js <adres> <klasör> [GHIJKL]` — G teklif + misafir sayfası (geçerli / süresi dolmuş / iptal), G2 teklif iptali,
  H opsiyonlar, I depozito iadesi / kesinti, J iCal (5 takvim, hata, dışa aktarma, bağlama), K PDF raporu, L kaydedilmemiş formdan çıkış.
- `belge-onay-test.js <adres> <demo.json> <klasör>` — 64.1 tek seferlik belge bulut onayı (24 kontrol).

Çalıştırma: `cd www && python -m http.server 8765`, sonra ör. `node docs/qa/gorev64/qa-akislar.js http://127.0.0.1:8765/ çıktı`.
(Playwright WebKit gerekir; `NODE_PATH` playwright-core'un kurulu olduğu yeri göstermeli.)

## Ekran görüntüleri

| Dosya | Ne gösteriyor |
|---|---|
| 641-belge-onay-390.png, 645-belge-onay-en-390.png | 64.1: ilk zor belgede tek seferlik onay [Tamam] [Vazgeç] (TR / EN) |
| 642-vazgec-390.png | Vazgeç: belge gönderilmez, form elle |
| 643-claude-ile-okundu-390.png | Tamam sonrası "Claude ile okundu" |
| 644-gizlilik-390.png, 644-gizlilik-cokbuyuk-320.png | Hesap → Gizlilik: ayar yok, düzeltilmiş metin (Anthropic en fazla 30 gün) |
| q01-cevrimdisi-acilis-once/sonra.png | #1 P1: internet yokken açılış — önce "onay bekliyor", sonra "Bağlantı kurulamadı · Tekrar dene" |
| q02-kasa-8-hane-once/sonra-390.png | #2: 23.449.997 ₺ kutudan taşıyordu → sığar |
| q03-opsiyon-tumunu-gor-390.png, …-cokbuyuk-375.png | #3: opsiyonlar ilk 3 + "Tümünü gör (10)", süren önce |
| q04-kanal-aciklama-once/sonra-375.png | #4: kanal açıklaması ("Villasep…" kesik, sayfa yana kayıyor) → alt satıra geçer |
| q06-q07-tumunu-gor-tutar-cokbuyuk-390.png | #6 / #7: çok büyük yazıda "Tümünü gör (138)" iki satır, kartta tutar alt satırda |
| q09-baslik-kapat-once/sonra-375.png | #10: Villa bilgileri başlığında rozet Kapat'ın altındaydı → başlığın yanında |
| q10-depozito-arti-sonra-390.png | #11: "+ 1.009.999 ₺" birlikte |
| akislar/akis-*.png | A–L akışlarından seçilmiş adımlar |

## Sonuç

Bulunan: P0 0, P1 1, P2 12. Düzeltilen: P1 1, P2 11 (biri ürün kararı için not). Ayrıntı ve PM maddeleri raporda.

Eski testler (Görev 64.1 / 59 / 63 değişikliklerine göre beklentileri güncellendi, hepsi geçiyor): `gorev48/rehber-test.js`
(ResizeObserver uyarısı süzüldü), `gorev49/belge-test.js`, `gorev50/rehber-dokunus-test.js`, `gorev56/gorev56-test.js`.
Bilinen: `demo2/demo2-test.js` "Sıradaki koyu yeşil" beklentisi Görev 59'dan beri eski (uygulama doğru).
