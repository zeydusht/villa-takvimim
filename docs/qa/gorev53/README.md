# Görev 53 — Ana ekrandan "Belgeden rezervasyon ekle" (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur: python -m http.server 8765 -d www
node docs/qa/gorev53/belge-ana-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev53
```

Sunucu (rezervasyon-oku) sahtedir; testte Villasepeti örneğinin alanları verilir. Dış takvim bloğu sayfadaki `DT`'ye yazılır.

## Sonuç: webkit, 15 kontrol, hepsi geçti

| Durum | Sonuç |
|---|---|
| Düğme Villalar'da (arama kutusunun üstünde) ve Takvim sekmesinde ("Hangi villam boş?" altında) var, alt yazısı "PDF, ekran görüntüsü ya da mesaj" | ✓ |
| Dokununca belge menüsü hemen açık; ilk kullanım onayı aynı. Bakıcı hesabında düğme yok | ✓ |
| (a) iCal bloğu eşleşiyor: onay kartında "Villa Lavanta · 16–21 Temmuz 2027 · 5 gece" ve "Villasepeti'nden gelen dolu günlerle birebir uyuyor"; özette misafir, kişi, toplam, girişte alınacak, kaynak | ✓ |
| (a) "Evet, doldur": bloğun "Misafir bilgisi" formu açılıyor, tarihler kilitli, form belgeyle dolu, kayıt yapılmıyor | ✓ |
| (b) Yalnız villa adı eşleşiyor: kartta "Belgede 'VİLLA DENİZ' yazıyor"; emin olunmayan alan amber "kontrol edin" | ✓ |
| (b) "Evet, doldur": Villa Deniz'in yeni rezervasyon formu, tarihler belgeden, form belgeyle dolu | ✓ |
| (c) Eşleşme yok: "Hangi villa?" listesi (belgedeki ad yazıyor). Villa seçilince takvimi belge ayında açılıyor, tarihler seçili; "Rezervasyon"a basınca form belgeyle dolu | ✓ |
| Sayfa hatası yok | ✓ |

## Eşleştirme sırası (53.2)

1. **Bağlı takvim kaydı.** Bütün villalarda, belgedeki giriş–çıkışla birebir aynı tarihli dış takvim bloğu ya da platformdan gelmiş rezervasyon aranır. Kaynak da uyuyorsa (Villasepeti ↔ Villasepeti) o seçilir.
   - Rezervasyon kodunu iCal açıklamasında aramak yapılmadı. `dis_bloklar` tablosunda açıklama saklanmıyor (yalnız uid, tarih, tür).
2. **Villa adı.** Büyük/küçük harf, Türkçe harf ve "Villa" kelimesi yok sayılır. Tam ya da içeren eşleşme aranır; tek villa çıkarsa o seçilir.
3. **Tarih boşluğu.** Birden çok villa varken o tarihlerde yalnız bir villa boşsa zayıf öneri olarak gösterilir: "zayıf eşleşme, kontrol edin".

## Diğer davranışlar

- **Geçmiş tarihli belge:** Kartta Görev 52.4 uyarısı çıkar, düğme "Yine de doldur" olur.
- **Tarihler başka bir misafirle çakışıyorsa:** Kartta "Bu tarihlerde Ahmet Y. kalıyor…" yazar, düğme "Takvimde göster" olur. Takvim açılır; tarih seçilip "Rezervasyon"a basılınca form belgeyle dolu gelir.
- **Hiç rezervasyonu olmayan hesap:** Villalar'daki düğme bir kez hafifçe vurgulanır (`vt-belge-vurgu`).
- **"Nasıl?":** Rehbere adım eklenmedi. Pencerenin "Nasıl?" düğmesi tek adımlık kısa bir açıklama gösterir.

## Ekran görüntüleri

- `531-villalar-dugme-390.png`: Villalar ekranındaki düğme.
- (a) iCal eşleşmesi: `53a-onay-ical-390.png` (onay kartı), `53a-form-390.png` (form).
- (b) Villa adı eşleşmesi: `53b-onay-ad-390.png` (onay kartı), `53b-form-390.png` (form).
- (c) Eşleşme yok: `53c-hangi-villa-390.png` (villa listesi), `53c-takvim-390.png` (takvim), `53c-form-390.png` (form).
