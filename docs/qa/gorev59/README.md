# Görev 59: Belgeden doldurma gerçekten güncellesin, ücretler doğru yere, kaydetmeden çıkma sorusu (6 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur (python -m http.server 8765 -d www --bind 127.0.0.1); webkit, 390 px.
# rezervasyon-oku sahte: model cevabı testte verilir (Zeyd'in Villasepeti denemesi: 72.001 + temizlik 5.000, depozito 5.000).
# Veri "Geri yükle" ile; veritabanına dokunulmaz.
node docs/qa/gorev59/gorev59-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev59
# rezervasyon-oku kuralları (not alanı):
node --no-warnings docs/qa/gorev32/deno-testleri.mjs
```

## Ne değişti

**59.1 Eşleşen kayıt gerçekten güncelleniyor**

- "Bilgileri ona ekle" düzenle formunu belgeyle doldurur. Belgeden gelen değer eskisinin yerine yazılır; eskisi doluysa alanın altında "Önceden: x · Geri al" çıkar. "Geri al" eski değeri geri koyar.
- Değişen alanlar 1,5 sn yeşil yanıp söner. Model emin değilse (emin_olunmayanlar) alan amber çerçeveli ve "kontrol edin" yazılı kalır.
- Belgede olmayan alana (ör. telefon) dokunulmaz.

**59.2 Ücretler doğru satırda**

- Konaklama = belgedeki konaklama tutarı. Ek ücret = ek ücretlerin toplamı; satırın adı belgeden: "Ek ücret (Temizlik)", birden fazlaysa "Temizlik + Havlu".
- Depozito ayrı satırda ve toplamın dışında ("Depozito toplamın dışında, çıkışta iade edilir.").
- Toplam = konaklama + ek ücret. Belgedeki toplamla tutmazsa toplam amber olur ve yanında "Belgede 80.000 ₺" yazar.
- Ek ücretin adı `rezervasyon_mali.ek_ucret_ad` sütununa yazılır (SQL: docs/VERITABANI_GOREV59.sql).

**59.3 Platform rezervasyon no.**

- Formda Not'un üstünde "Platform rezervasyon no." alanı (isteğe bağlı). Belgedeki kod buraya gelir, nota yazılmaz.
- Kartta ve ayrıntıda rozet: "Villasepeti · VS6XHESF". Dokununca kopyalanır ("Rezervasyon no. kopyalandı.").
- Yeni rezervasyonların kendi kodu "VT" + 6 karakter (karışan O / 0 / I / 1 yok, villalar arasında tekil). Var olan kodlar değişmez.
- Not yalnız gerçek notlar: uygulama kod, tutar, tarih, kişi sayısı içeren parçaları ayıklar; "Varış saati" yalnız 16:00'dan farklıysa eklenir. rezervasyon-oku'ya da aynı kural yazıldı (deploy edilmedi).
- Sütun: `rezervasyonlar.platform_kodu`. Sütun yokken (SQL uygulanmadan) uygulama kaydı sütunsuz gönderir; değer telefonda kalır, hata vermez.

**59.4 Doldurduktan sonra**

- Form ~400 ms'de ilk dolan alana (tarihler) kayar; hareket azaltma açıksa anında.
- Başlığın altında yeşil şerit: "Belgeden 9 bilgi dolduruldu · Kontrol edip Kaydet'e basın".

**59.5** Geçmiş tarihli belgede düğme "Yine de doldur" değil "Doldur".

**59.6 Kaydetmeden çıkma**

- Rezervasyon formunda (yeni ve düzenle) değişiklik varken Kapat, aşağı çekme ya da Android geri tuşu: "Değişiklikler kaydedilmedi" [Kaydet] · [Kaydetmeden çık] (kırmızı) · [Düzenlemeye dön].
- Belgeyle doldurulmuş form, kullanıcı dokunmasa da değişmiş sayılır.
- 10 dk tarih ayırma dolduysa metne "Ayırdığınız tarihlerin süresi doldu." eklenir.
- Değişiklik yoksa sormadan kapanır.

**59.7 Paylaşım rehberi** (yalnız iPhone uygulamasında)

- Belge kartının altında "WhatsApp'tan tek dokunuşla göndermek için" bağlantısı → 3 adımlı, çizimli rehber (uzun bas → Paylaş · Diğer → Düzenle · yeşil + → Favoriler).
- Paylaşımla gelen ilk belgede bir kez: "Bir dahaki sefere daha hızlı: … Favoriler'e ekleyin · Nasıl?".

**59.8** Sıradaki kartı dec3eac'teki görünüme döndü (açık zemin, ödeme durumuna göre amber / yeşil). Önce: 598a, sonra: 598b.

**59.9** "Yerleşti" / "Çıktı" yalnız onaylanınca yazar. Giriş saati geçti ama onay yoksa amber "Gelmesi bekleniyor · Yerleştir" (villa listesi, Takvim, Sıradaki); çıkış saati geçtiyse "Çıkış saati geçti · Onayla".

## Ekran görüntüleri (390 px)

| Dosya | Ne |
|---|---|
| 591a-duzenle-belge-ust | Düzenle formu belgeyle dolu: yeşil şerit, "Önceden: x · Geri al" |
| 591b-duzenle-tutarlar | Konaklama / Ek ücret (Temizlik) / Toplam / Depozito |
| 592-toplam-tutmuyor | "Geri al" sonrası toplam belgeyle tutmuyor → amber "Belgede 77.001 ₺" |
| 593-yeni-form-belge | Yeni form belgeyle dolu, platform no. alanı |
| 593b-rozet-detay | Ayrıntıda "Villasepeti · VS6XHESF" rozeti |
| 596a-kapat-soru | "Değişiklikler kaydedilmedi" sorusu |
| 596b-sure-doldu | Soru + "Ayırdığınız tarihlerin süresi doldu." |
| 597a-paylas-baglanti | Belge kartındaki rehber bağlantısı |
| 597b-paylas-rehber, 597b2-paylas-rehber-alt | 3 adımlı rehber |
| 597c-paylas-ipucu | İlk paylaşımdan sonraki ipucu |
| 598a-siradaki-once, 598b-siradaki-sonra | Sıradaki kartı önce / sonra |
| 599a-siradaki-bekliyor, 599b-ajanda-bekliyor, 599c-villalar-bekliyor | Onaysız giriş: amber "Gelmesi bekleniyor · Yerleştir" |

## Sonuç: 39 kontrol, hepsi geçti

Eski testler de yeniden çalıştırıldı: 53, 54, 55, 56, 58 geçti. Görev 52 testi 59'un bilerek değiştirdiği üç davranışa göre
uyarlandı (not alanı, "Önceden: … · Geri al", yeşil şerit) ve geçti. Görev 49 testi `2026-12-09` hücresine tıklarken açık bir pencereye
takılıyor; aynı takılma 59'dan önceki sürümde (HEAD) de var, tarihe bağlı eski bir test sorunu.
