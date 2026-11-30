# Görev 49 — "Belgeden doldur" test raporu (30 Kasım 2026)

## Nasıl çalıştırılır

```bash
# 1) Sunucu fonksiyonu (Deno testi; Deno yoksa Node ile, ağ yok, sahte Anthropic cevabı)
node --no-warnings docs/qa/gorev32/deno-testleri.mjs
# 2) Uygulama (webkit, sahte Edge Function cevabı; www/ 8765'te sunulur: python -m http.server 8765 -d www)
node docs/qa/gorev49/belge-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev49
# 3) Örnek belgeleri yeniden üretmek (Chromium)
node docs/qa/gorev49/ornek-uret.js
```

## Sonuçlar

**Sunucu (`supabase/functions/rezervasyon-oku/oku_test.ts`): 5 test, hepsi geçti.** Kapsananlar:
- **İstek:** Haiku 5.5, zorunlu araç, `document` bloğu, 600 token, `anthropic-version`, ipucu tarihleri.
- **Yetki:** oturum yoksa 401; onaysız ya da askıdaki hesapta 403 ve Anthropic çağrılmıyor.
- **Sınırlar:** günde 30, metin 8.000 karakter, PDF 4 sayfa, tür ve imza kontrolü.
- **Hatalar:** 503, 504, 422; günlüğe yalnız hata türü yazılıyor.
- **Temizleme:** telefon, Türkçe ve İngilizce tutar, tarih, kaynak, para birimi.

**Uygulama (`belge-test.js`, webkit): 24 kontrol, hepsi geçti.**

| Durum | Sonuç |
|---|---|
| Düğme formun en üstünde | ✓ |
| Beklerken "Belge okunuyor…" ve İptal | ✓ |
| Metin isteği; takvimdeki tarihler ipucu olarak gidiyor | ✓ |
| Boş alanlar doluyor: ad, kişi (2+2), not (evcil hayvan + istek), kapora | ✓ |
| Sarı vurgu görünüyor (4 alan; saydamlık 1'den 0'a, yalnız `opacity`) | ✓ |
| Kullanıcının yazdığı telefon ezilmiyor, altında "Belgede: +905321112233" | ✓ |
| Özet: "Belgeden 4 bilgi alındı. Kontrol edip Kaydet'e basın." | ✓ |
| Tarih uyuşmazlığı uyarısı; tarihler kendiliğinden değişmiyor | ✓ |
| "Belgedekini kullan" tarihleri değiştiriyor, belgeden gelen tutar korunuyor | ✓ |
| PDF isteği (`tur: pdf`); tutar ev sahibi kazancı, "kontrol edin" etiketi, kaynak Airbnb | ✓ |
| Resim JPEG'e çevrilip küçültülüyor (1170×2280 PNG → 821×1600 JPEG) | ✓ |
| EUR çevrilmiyor: "Belgede 1.250 EUR yazıyor."; kapora alanı boş kalıyor | ✓ |
| Hata metinleri: günlük sınır (30), okunamadı, internet yok; form aynen kalıyor | ✓ |
| İptal: bekleme kapanıyor, gelen sonuç yok sayılıyor | ✓ |
| Düzenleme formu: kayıttaki ad ezilmiyor; ad, kaynak, kişi, telefon ve tutar farkları "Belgede: …" notuyla | ✓ |
| İlk kullanım onayı: Vazgeç bir şey açmıyor, Devam cihazda hatırlanıyor | ✓ |
| 320 px + Çok büyük yazı: taşma yok | ✓ |
| Sayfa hatası yok (5 senaryoda) | ✓ |

**Gerçek modelle deneme:** PM fonksiyonu deploy ettikten sonra yapılacak (`canli-deneme.md`).

## Ekran görüntüleri

| | 390 | 320 + Çok büyük |
|---|---|---|
| Düğme | `494-dugme-390.png` | `494-dugme-320-cokbuyuk.png` (seçenekler açık) |
| Yükleniyor | `494-yukleniyor-390.png` | `494-yukleniyor-320-cokbuyuk.png` |
| Tarih uyarısı | `494-tarih-uyarisi-390.png` | `494-tarih-uyarisi-320-cokbuyuk.png` |
| Dolmuş form | `494-dolmus-form-390.png` | `494-dolmus-form-320-cokbuyuk.png` |

## Örnek belgeler (`ornekler/`, hepsi sahte ve "ÖRNEK" damgalı)

- `airbnb-onay.pdf`: Airbnb onayına benzeyen PDF. Yalnız "Airbnb" metni var, logo yok. Misafirin ödediği tutar ile ev sahibi kazancı ayrı yazıyor.
- `booking-ekran.png`: Booking onay ekranı, İngilizce, EUR.
- `whatsapp-mesaj.txt`: "Merhaba, 12-15 Ağustos 4 kişi geliyoruz, adım Selin Arslan, numaram 0532 …"
- `el-yazisi-form.jpg`: el yazısıyla doldurulmuş kâğıt form (sentetik, 2700×1950).

## Bilinen sınırlar

- **HEIC:** iPhone WebView'ı HEIC'i açabildiği için uygulamada JPEG'e çevrilir. HEIC açamayan tarayıcılarda (Windows Chrome) "Bu fotoğraf açılamadı…" denir.
- **Bakıcı:** tutarları zaten göremez. Belgedeki tutar ve kapora ona hiç gösterilmez.
- **Düzenleme formu:** kayıttaki dolu alanlara yazılmaz, farklar "Belgede: …" notuyla gösterilir. Belgedeki kapora ödemeye eklenmez; not "Ödemeler'den ekleyebilirsiniz" der.
