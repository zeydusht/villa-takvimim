# QA raporu — Görev 64.2 (uçtan uca, sınırları zorlayarak)

Tarih: 7 Aralık 2026. Test ortamı: sahte bulut (`docs/qa/gorev64/qa-ortam.js`: Supabase tamamen sahte ve bellekte, gerçek
veritabanına hiçbir istek gitmez), WebKit (iOS Safari motoru), 390×844 ve 375×667, normal / büyük / çok büyük yazı, açık tema,
Türkçe ve İngilizce. Belgeler ve kişiler uydurma.

- Ekran gezici: `docs/qa/gorev64/qa-ekranlar.js` — her ekranda yatay taşma, üst üste binen öğeler, kesik yazı, harf harf kırılan
  dar sütun, renk kontrastı (WCAG 4,5:1 / büyük yazıda 3:1), boş görünen liste, sayfa hatası, İngilizcede Türkçe kalan yazı,
  kaydırma akıcılığı (kare/sn).
- Akış testleri: `docs/qa/gorev64/qa-akislar.js` (A–F) ve `qa-akislar2.js` (G–L) — her akış tıklanarak, sonuna kadar.
- Veri setleri: boş hesap, 1 villa, 15 villa, 1 villada 300 rezervasyon, "sınır" (80 karakterlik Türkçe villa adı, 70+ karakterlik
  misafir adı, 9.999.999 ₺ tutarlar, 20 teklif, 10 opsiyon, 5 dış takvim — biri 3 gündür hata veren —, aynı gün giriş + çıkış,
  art arda tek gecelik rezervasyonlar), bakıcı hesabı, onaysız hesap.
- Kapsam: 39 kombinasyon (7 veri × 2 boyut × 3 yazı + İngilizce 3), 955 ekran kaydı; 12 akış.

Önem: P0 çöküyor / veri kaybı / yanlış para / güvenlik · P1 kullanıcı takılır, iş görmez · P2 görsel / küçük.

## Özet

| | Bulunan | Düzeltilen | Düzeltilmeyen |
|---|---|---|---|
| P0 | 0 | 0 | 0 |
| P1 | 1 | 1 | 0 |
| P2 | 12 | 11 | 1 (not, ürün kararı) |

Para hesapları (kalan, depozito, kesinti, kasa toplamları), teklif / misafir sayfası, iCal, PDF, hesap silme, bakıcı yetkileri
akışlarda doğru çıktı; P0 bulunmadı.

## Bulunan sorunlar

| # | Önem | Ekran | Adım | Beklenen / olan | Durum | Ekran görüntüsü (docs/qa/gorev64/) |
|---|---|---|---|---|---|---|
| 1 | P1 | Açılış | Onaylı hesap, internet yokken uygulamayı aç | Beklenen: "Bağlantı kurulamadı · Tekrar dene". Olan: "Hesabınız onay bekliyor" ekranı (profil okunamayınca hesap onaysız sayılıyordu). Aynısı uygulama çevrimdışıyken arka plandan öne gelince de oluyordu: kullanıcı onay ekranına atılıyor, cihazdaki veri siliniyordu. | Düzeltildi (a9438d3) | q01-cevrimdisi-acilis-once.png, q01-cevrimdisi-acilis-sonra.png |
| 2 | P2 | Gelir & gider | "Sınır" verisi, Yıl: 23.449.997 ₺ alınacak | Beklenen: tutar kutuya sığar. Olan: 8 haneli tutar kutudan taşıyordu. Artık sığacak kadar küçülür (en az 11 px), normal tutarlar aynı boyda. | Düzeltildi (4229e43) | q02-kasa-8-hane-once-390.png, q02-kasa-8-hane-sonra-390.png |
| 3 | P2 | Villa ekranı → Opsiyonlar | 10 opsiyonlu villa | Beklenen: liste ekranı doldurmaz, süren opsiyonlar önce. Olan: 10 opsiyonun hepsi alt alta, bitmişler arada. Artık ilk 3 + "Tümünü gör (10)", süren opsiyonlar önce (Teklifler / rezervasyonlar ile aynı düzen). | Düzeltildi (b897ed1) | q03-opsiyon-tumunu-gor-390.png, q03-opsiyon-tumunu-gor-cokbuyuk-375.png |
| 4 | P2 | Villa ekranı → takvim göstergesi | 4 kanaldan rezervasyonu olan ay (Airbnb, Booking.com, Vrbo, Villasepeti), 375 px | Beklenen: kanal açıklaması alt satıra geçer. Olan: tek satırda kalıp sayfayı yana kaydırıyordu (375'te 390 px, büyük yazıda 436, çok büyükte 482). Sebep: `.lejant span{display:flex}` kuralı `display:contents`'i eziyordu. | Düzeltildi (6e888f8) | q04-kanal-aciklama-once-375.png, q04-kanal-aciklama-sonra-375.png |
| 5 | P2 | Gelir & gider, Fiyatlar, Misafirler, Villa bilgileri | 80 karakterlik villa adı, çok büyük yazı | Beklenen: sayfa yana kaymaz. Olan: 412 > 390 px. Geri düğmesi yalnız ok gösterirken ölçüm için gizli duran villa adı kaydırma alanını genişletiyordu. Düğme artık bu yazıyı kendi içinde kırpar. | Düzeltildi (4722fb4) | — (ölçüm: sonra 390 = 390) |
| 6 | P2 | Villa ekranı → Yaklaşan rezervasyonlar | 300 rezervasyon, çok büyük yazı | Beklenen: "Tümünü gör (138)" ekranda. Olan: sağdan 13 px taşıyordu. Artık gerekirse iki satıra iner. | Düzeltildi (9776e5e) | q06-q07-tumunu-gor-tutar-cokbuyuk-390.png |
| 7 | P2 | Rezervasyon kartı | Çok büyük yazı, "4 gün sonra" + kalan 40.000 ₺ | Beklenen: tutar kartın içinde. Olan: "₺" kartın kenarında kesiliyordu. Artık sığmazsa alt satıra iner. | Düzeltildi (842df9f) | q06-q07-tumunu-gor-tutar-cokbuyuk-390.png |
| 8 | P2 | Villa ekranı (İngilizce) | Dil English | "Villa yönetimi" başlığı Türkçe kalıyordu → "Villa management". | Düzeltildi (ae5b0c6) | — |
| 9 | P2 | Villa ekranı (İngilizce) | Dil English, fiyat girilmiş ay | "December: 9,000 ₺ – 11,500 ₺ / gece" → "/ night" (gün sayılı biçim de). | Düzeltildi (a0c97bd) | — |
| 10 | P2 | Villa bilgileri, Teklifler, Bakıcılar panelleri | 375 px, normal yazı | Beklenen: villa rozeti başlığın yanında. Olan: rozet "✕ Kapat" hapının altında kalıyordu (sağ boşluk Görev 12'den kalma 3rem idi, Kapat o zaman yuvarlak ×'tı). | Düzeltildi (6138665) | q09-baslik-kapat-once-375.png, q09-baslik-kapat-sonra-375.png |
| 11 | P2 | Gelir & gider → Alınacak kutusu | "+ 1.009.999 ₺ depozito" | "+" tek başına satırda kalıyordu; artık tutara yapışık. | Düzeltildi (6e028e5) | q10-depozito-arti-sonra-390.png |
| 12 | P2 | Uygulama adı notu (docs/APPSTORE.md) | — | Eski not "üst çubukta Villa Takvim" diyordu; kontrol edildi, her yerde "Villa Takvimim". Not düzeltildi. | Düzeltildi (belge) | — |
| 13 | P2 | Villa ekranı üst kartı, Fiyatlar başlığı, "Dolu · ad" hapı | 80 karakterlik villa adı / 70+ karakterlik misafir adı | Uzun ad 3–4 satıra bölünüyor (kesilmiyor, taşmıyor). Kısaltıp "…" mı yapılsın, tam mı kalsın: ürün kararı. | Not, değiştirilmedi | gezici ekranları (sinir-*) |

## Hata sanılan ama doğru olanlar (değiştirilmedi)

- Yeni rezervasyon ve Villa bilgileri panellerinde alttaki sabit "Kaydet" çubuğu, kaydırırken form alanlarının üstünden geçiyor:
  bilerek böyle (Görev 20.1), son alanın altında boşluk var, klavye açılınca çubuk akışa iner.
- Gezici "yazısı kesik: Back: Villa Gökyüzü…" dedi: bu, geri düğmesinin gizli ölçüm yazısı; ekranda yalnız ok görünür.
- İngilizcede "Türkçe kaldı" görünen yazıların tamamı misafir / villa adları, baş harfler ve dil seçicideki "Türkçe".
- `docs/qa/demo2/demo2-test.js` testindeki "Sıradaki koyu yeşil" beklentisi Görev 59'daki kart tasarımından beri eski
  (uygulama doğru, testin beklentisi eski; test notu).

## Denenen akışlar (hepsi geçti)

A. Kayıt → onay bekliyor → onay → giriş; yeni cihaz kayıt ekranıyla açılır. B. Villa ekleme sihirbazı (yarıda bırakınca kaydeder).
C. Rezervasyon ekle / düzenle / iptal / geri al. D. Ödeme (1.234.567 ₺; kalan depozitoyu da sayar). E. Hesap silme (onay, çıkış,
veri gider). F. Bakıcı: villa, rezervasyon detayı, aynı gün iki rezervasyonda "Hangisini açmak istersiniz?". G. Teklif → kopyala →
villa sayfası kendiliğinden yayımlanır → misafir sayfasında "Selin Hanım, size özel teklif", üstü çizili 18.000 / 17.500; süresi
dolunca "süresi doldu", iptal edilince "artık geçerli değil". H. Opsiyon etiketleri, eski opsiyon sunucudan silinir, takvimde
işaret, yeni opsiyon, misafire yalnız süren opsiyonlar gider. I. Depozito: İade ettim / 1.500 kesinti + not / fazla kesinti hatası /
bir daha sorulmaz. J. 5 iCal takvimi, hata satırı "3 gündür ulaşılamıyor", dışa aktarma bağlantısı, kopyala, yenile, yanlış bağlantı
hatası, doğru bağlantı → bağlandı. K. PDF raporu (%PDF, 82 KB, "Villa Gökyüzü Şömineli - 2026.pdf"). L. Kaydedilmemiş formdan
çıkış: 3 seçenek, "Düzenlemeye dön" yazıyı korur, "Kaydetmeden çık" kaydetmez, "Kaydet" kaydeder; boş form sormadan kapanır.
Ayrıca: 64.1 belge onayı (24 kontrol), çevrimdışı açılış, yavaş bağlantı (2 sn / 11 sn), onaysız hesap, boş durumlar, kontrast.

## PM kararı gereken maddeler (yapılmadı)

1. Canlı `villatakvimim.com/gizlilik.html` eski (Görev 46): belge okuma / Anthropic bölümü yok. Uygulamadaki Gizlilik bağlantısı
   canlıyı açar. 64.1'deki yeni metin repoda hazır; harici TestFlight / incelemeden önce canlıya alınmalı (deploy Zeyd'in kararı).
2. İnternet yokken açılış artık "Bağlantı kurulamadı · Tekrar dene" diyor (doğru). Bunun yerine son görülen takvim salt okunur
   gösterilsin mi?
3. Belge bulut onayı (64.1) cihazda bir kez verilir; geri almanın bir yolu yok (ayar kaldırıldı). Gerekirse Hesap → Gizlilik'e
   "Onayı geri al" eklenebilir.
4. Onay metni "bizde saklanmaz; Anthropic en fazla 30 gün tutar" diyor; hukuken bu ifadenin yeterli olduğu onaylanmalı.
5. Bakıcı rezervasyon iptal edebiliyor. İstenen bu mu?
6. Kalandan çok büyük ödeme (ör. 40.000 kalanken 1.234.567 ₺) onay sorulmadan kabul ediliyor, yalnız "fazla alındı" yazıyor.
   Kalanı çok aşan tutarda "Emin misiniz?" sorulsun mu?
7. Uzun villa / misafir adları tam gösteriliyor (3–4 satır). Kısaltılsın mı? (#13)
8. Gerçek hesapta "Deneme Villa (iCal testi)" gibi test verisi var; App Store inceleme / demo hesabı temizlenmeli ve hazır olmalı
   (docs/APPSTORE.md → Harici TestFlight bölümü).
9. Uygulama paketinde `www/ical-deneme/` test .ics dosyaları duruyor (zararsız, küçük). Çıkarılsın mı?
