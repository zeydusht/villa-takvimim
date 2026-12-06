# Görev 63 — Telefonda okuma (bilinen belgeler yapay zekâsız; emin değilse izinle Claude)

Belgeler uydurma adlarla (gerçek misafir bilgisi yok). Örnekler `ornekler/` (üretici: `node docs/qa/gorev63/uret.js`):
`villasepeti-uydurma.pdf` (metin katmanlı), `villasepeti-uydurma.png` (aynı formun ekran görüntüsü),
`villasepeti-uydurma-vision.json` (o ekran görüntüsünde Apple Vision'ın vereceği gibi satır kutuları).

## Testler

- `okuyucu-test.js <adres>` — okuyucu, tarayıcıda (Chromium + WebKit), 2 × 16 kontrol, 0 hata:
  PDF → emin, bütün alanlar doğru; ekran görüntüsü kutuları (ve biraz kaymış kutular) → emin, doğru; yapıştırılan metin → emin;
  Toplam'da bir rakam bozuk / Temizlik satırı yok / gece tarihlere uymuyor / kod biçimi yanlış / VS + misafir ≠ toplam / OCR bir
  tutarı yanlış okudu / aynı alan iki farklı değer → "emin değil"; Airbnb PDF ve WhatsApp mesajı → "tanınmadı"; Türkçe sayı, para,
  tarih ayrıştırıcıları. Süre: PDF (pdf.js ilk yükleme dahil) Chromium ≈ 0,2 sn, WebKit ≈ 0,3 sn (soğuk ilk çalıştırmada bir kez
  1,15 sn görüldü; ikinci okuma ≈ 0,2–0,5 sn). Ekran görüntüsü kutularından şablon ≈ 1–10 ms (+ telefonda Vision'ın kendi süresi).
- `gorev63-test.js <adres> <demo.json> <klasör>` — uygulamada (webkit 390 px, sahte ortam; sahte rezervasyon-oku her isteği sayar),
  27 kontrol, 0 hata.

| Ekran | Ne gösteriyor |
|---|---|
| 631-telefonda-okundu-kart-390.png | PDF telefonda okundu, sunucuya istek yok, onay kartı (≈ 0,4 sn) |
| 632-form-telefonda-okundu-serit-390.png | Formun yeşil şeridi: "… dolduruldu · Kontrol edip Kaydet'e basın" + kilit "Telefonda okundu · bilgileriniz dışarı gönderilmedi" |
| 633-emin-degil-soru-390.png | Emin değil: "Bu belgeyi telefonda okuyamadım. Daha güçlü okuma için belge Anthropic'e (Claude) gönderilsin mi? Belge saklanmaz." [Gönder ve oku] [Elle doldururum] |
| 634-form-claude-ile-okundu-390.png | "Gönder ve oku" sonrası şeritte "Claude ile okundu" |
| 635-hic-gonderme-390.png | Ayar "Hiç gönderme": soru yok, gönderilmez, nerede değiştirileceği yazar |
| 636-gizlilik-ayar-390.png, 636-gizlilik-ayar-cokbuyuk-320.png | Hesap → Gizlilik → "Telefonda okunamayan belgeler": Her seferinde sor (varsayılan) / Sormadan gönder / Hiç gönderme |

iPhone'daki Vision eklentisi (ios/App/App/VTMetinTaniPlugin.swift) Windows'ta derlenemez ve çalışmaz: testte sahte `VTMetinTani`
eklentisi `villasepeti-uydurma-vision.json`'u döndürür (350 ms gecikmeyle). İlk gerçek derleme GitHub Actions'ta. Android'de ve
webde fotoğraf telefonda okunmaz → soruya düşer (test edildi).

Eski testlerle ilişki: 49.3'teki tek seferlik "Belge Anthropic'e gönderilir. Devam?" onayı bu görevle kalktı (yerine o belge için soru
ve Gizlilik ayarı). Bu yüzden 49, 50 ve 56'daki o onaya bakan kontroller artık geçerli değil. Sahte sunucuya giden eski testlere
(52, 53, 54, 58, 59, 60, 61, 62) "Sormadan gönder" ayarı eklendi; 59'da şerit metni `.bdSeritBas`'tan okunuyor.

Görev 58 testi: kaydın başarı titreşimi tik çizilince (≈ 450 ms) geliyor; test "Evet, haber ver"e o titreşimden 80 ms içinde
basınca 48.2'deki "aynı titreşim 80 ms içinde iki kez çalmaz" kuralı ikinciyi yutuyordu (uygulama hatası değil, zamanlama yarışı;
63'te sayfa biraz farklı zamanlandığı için her seferinde düşmeye başladı). Test artık o titreşimi bekleyip basıyor; 3 kez üst üste geçti.

Görev 64.1 ile bu testin (3)–(5) bölümleri (üç seçenekli ayar, her belgede soru) kalktı; yerine tek seferlik onay testi: `docs/qa/gorev64/belge-onay-test.js`. 633–636 ekranları eski davranışı gösterir.
