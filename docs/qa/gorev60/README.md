# Görev 60: Bildirime dokununca tek ekranda onay, aylık rapor, bildirim düzeyi (6 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur (python -m http.server 8765 -d www --bind 127.0.0.1); webkit, 390 px.
# iPhone ortamı sahte: html "native" sınıfı + sahte VTNative.push. Bildirime dokunma, native.js'nin gönderdiği
# "vt-push-dokundu" olayıyla; uygulama kapalıyken açılış bekleyenDokunus ile. Supabase istekleri testte yakalanır
# (bildirim_duzeyi_oku / _yaz, bakici_odeme_ekle, bakici_depozito_yaz, PATCH rezervasyonlar); veritabanına dokunulmaz.
node docs/qa/gorev60/gorev60-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev60
# APNs gövdesi (eylem / ay) ve diğer Deno testleri:
node --no-warnings docs/qa/gorev32/deno-testleri.mjs
# SQL: docs/VERITABANI_GOREV60.sql içindeki "kontrol" sorguları ve en alttaki begin … rollback deneme bloğu (UYGULANMADI)
```

## Ne değişti

**60.1 Bildirimde ne yapılacağı (eylem)**

- APNs gövdesine `eylem` (yerlestir · cikis · rapor · rezervasyon) ve rapor için `ay` ("2026-11") eklendi; `villa_id`, `rezervasyon_id` eskisi gibi. Bilinmeyen eylem ve bozuk ay gövdeye girmez (apns_test.ts).
- Dokununca: yerlestir → 60.2 hızlı pencere; cikis → 60.3 hızlı pencere; rapor → Gelir & gider; rezervasyon (ya da eylemsiz eski bildirim) → rezervasyon ayrıntısı.
- Uygulama kapalıyken açıldıysa veriler yüklenince aynı şey olur. Veriler 1 dakikada gelmezse vazgeçilir (eskiden sonsuza dek denerdi).
- Onay zaten verilmişse (başkası yerleştirdiyse) hızlı pencere değil, rezervasyon ayrıntısı açılır.

**60.2 Giriş: "Kalan ödemeyi aldınız mı?" → "Misafiri villaya yerleştirdiniz mi?"**

- Adım 1: büyük "10.200 ₺", altında "Kapora 2.800 ₺ önceden alındı · 5.000 ₺ depozito dahil". [Evet, 10.200 ₺ aldım] · [Başka tutar aldım] (tutar alanı açılır) · [Henüz almadım]. Kalan 0 ise bu adım atlanır.
- Adım 2: üstte "✓ 10.200 ₺ alındı" ya da "8.000 ₺ alındı · 2.200 ₺ eksik" ya da "Ödeme alınmadı · 10.200 ₺ alınacak". [Evet, yerleştirdim] · [Henüz gelmedi].
- Hiçbir şey adım 2'deki "Evet"e kadar yazılmaz. "Henüz gelmedi" pencereyi kapatır, ödeme de yazılmaz.
- "Evet": önce ödeme (sahip: odemeler; bakıcı: rpc/bakici_odeme_ekle), sonra giriş onayı (rezervasyonlar.giris_onay). Sıra önemli: sahibe giden "yerleştirildi · 10.200 ₺ alındı" bildirimi tutarı onaydan okur. Başarı kartı + titreşim.
- Bakıcıya kapora tutarı gösterilmez (bakıcı para tablolarını görmez); yalnız "5.000 ₺ depozito dahil".
- Aynı pencere Sıradaki'deki "Yerleştir", Takvim ve Villalar'daki "Gelmesi bekleniyor · Yerleştir" düğmelerinden de açılır.

**60.3 Çıkış: "Ali V. çıktı mı?" → depozito**

- Adım 1: "Depozito 5.000 ₺ iade edilecek" + [Çıktı] · [Henüz çıkmadı]. Depozito yoksa "Çıktı" doğrudan kaydeder.
- Adım 2: "Depozitoyu iade ettiniz mi?" büyük 5.000 ₺. [Tamamını iade ettim] · [Bir kısmını kestim] (tutar + sebep) · [Hiç iade etmedim]. Kesinti depozitodan fazla olamaz.
- Kayıt: önce depozito (sahip: rezervasyon_mali, eskisi gibi; bakıcı: yeni rpc/bakici_depozito_yaz), sonra çıkış onayı. Sunucuda bakici_depozito_yaz yoksa (SQL uygulanmadan) çıkış yine kaydedilir, "Depozito kaydedilemedi … Villa sahibine haber verin." yazar.
- Başarı: "Ali Veli çıktı · depozitodan 2.000 ₺ kesildi" / "· depozito iade edildi" / "· depozito iade edilmedi".

**60.4 Hesap → Bildirimler: Tüm bildirimler · Yalnız önemli olanlar**

- İki seçim kartı; "Yalnız önemli olanlar": misafir yerleşti, misafir çıktı ve aylık rapor. Kendi profil satırına rpc/bildirim_duzeyi_yaz ile.
- Yalnız villa sahibi olan kullanıcıda görünür; bakıcısı olunan villa varsa "Bakıcısı olduğunuz villalarda iş bildirimleri (giriş, çıkış) her zaman gelir."
- Sunucuda fonksiyon yoksa (SQL uygulanmadan) bölüm hiç görünmez. Kaydedilemezse seçim eski hâline döner.

**60.5 Aylık rapor**

- Bildirime dokununca o villanın Gelir & gider ekranı, raporun ayı (Ay) seçili. Dönem çubuğunun altında "Kasım 2026 raporu · [PDF indir]" kartı (Daha fazla'daki "Dönem raporunu indir (PDF)" ile aynı rapor). Başka döneme geçince kart kalkar.

**60.6 Uygulama açıkken**

- Gelen bildirim uygulamanın kartında (başlık = villa adı) + titreşim; sağda ok. Karta dokununca bildirime dokunmakla aynı şey olur.

## Ekranlar

| Dosya | Ne gösteriyor |
| --- | --- |
| 601-yerlestir-adim1-390.png | 15:00 bildirimine dokununca: "Kalan ödemeyi aldınız mı?" 10.200 ₺ |
| 602-yerlestir-adim2-390.png | "Evet, aldım" → "Misafiri villaya yerleştirdiniz mi?" |
| 603-yerlestir-basari-390.png | Başarı kartı "Ayşe Yılmaz yerleştirildi · 10.200 ₺ alındı" |
| 604-yerlestir-baska-tutar-390.png | "Başka tutar aldım" → tutar alanı |
| 605-yerlestir-eksik-390.png | "8.000 ₺ alındı · 2.200 ₺ eksik" |
| 606-yerlestir-almadim-390.png | "Ödeme alınmadı · 10.200 ₺ alınacak" |
| 607-uygulama-ici-kart-390.png | Uygulama açıkken gelen bildirim kartı (dokunulur) |
| 611-cikis-adim1-390.png | 10:30 bildirimine dokununca: "Ali V. çıktı mı?" |
| 612-cikis-depozito-390.png | "Depozitoyu iade ettiniz mi?" |
| 613-cikis-kesinti-390.png | "Bir kısmını kestim": tutar + sebep |
| 614-cikis-basari-390.png | "Ali Veli çıktı · depozitodan 2.000 ₺ kesildi" |
| 621-rapor-gelir-gider-390.png | Rapor bildirimi → Gelir & gider, Kasım 2026, "PDF indir" |
| 631-hesap-bildirim-duzeyi-390.png | Hesap → Bildirimler: iki seçenek |
| 632-hesap-onemli-secildi-390.png | "Yalnız önemli olanlar" seçildi |
| 641-bakici-yerlestir-390.png | Bakıcı: kapora gösterilmez |
| 642-bakici-depozito-yok-390.png | Bakıcı: sunucuda depozito fonksiyonu yokken uyarı |

## Sonuç

57 kontrol, hepsi geçti (gorev60-test.js). Deno testleri: 32 geçti (apns eylem testi dahil). Eski testler: 59, 58, 56, 55, 54, 53, 52 geçiyor.

Bilinen sınır: bakıcı rezervasyonun kendi depozito tutarını göremez (para tabloları kapalı); depozito adımında villanın depozitosu gösterilir. Kesinti tutarını sunucu (bakici_depozito_yaz) eldeki depozitoyla sınırlar.
