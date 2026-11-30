# Görev 52 — Belgeden doldur: doğru okusun, galeri doğrudan açılsın, çakışmaya çözüm sunsun (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# 1) Sunucu fonksiyonu (Deno; Deno yoksa Node ile, ağ yok, sahte model cevabı)
node --no-warnings docs/qa/gorev32/deno-testleri.mjs
# 2) Uygulama (webkit, sahte rezervasyon-oku cevabı; www/ 8765'te sunulur: python -m http.server 8765 -d www)
node docs/qa/gorev52/belge-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev52
# 3) Villasepeti örnek belgesi (uydurma isimler, "ÖRNEK" damgalı)
node docs/qa/gorev49/ornek-uret.js villasepeti
```

## Sonuçlar

**Sunucu, `oku_test.ts`: 8 test, hepsi geçti.** Deno testlerinin hepsi 27/27.
- Model `claude-sonnet-5-5`, 1000 token.
- Yeni alanlar: villa adı, gece, gecelik fiyat, konaklama, ek ücretler, depozito, platformdan gelecek, kalan ödeme tarihi, yıl yazılı.
- "VS > ES" (platformdan gelecek) ve "Mis > ES (tarih)" (kalan ödeme ve tarihi) satırları doğru alana gidiyor; alınan ödeme boş kalıyor.
- Depozito toplamın dışında kalıyor. Ek ücretlerde "Hasar depozitosu" satırı da düşüyor.
- "undefined", "null", "NaN" yazıları siliniyor.
- Tutarlılık denetimi:
  - Konaklama + ek ücretler toplamı tutmazsa ilgili alanlar "kontrol edin" oluyor.
  - Gece sayısı tarihlerle tutmazsa tarihler "kontrol edin" oluyor.
  - Yıl yazmıyorsa tarihler "kontrol edin" oluyor.
- VS kodlu belgeye "Tatilsepeti" denirse kaynak "kontrol edin" oluyor.
- Talimatta Villasepeti / Tatilsepeti ayrımı, ok kuralı ve depozito kuralı var.
- Türkçe binlik ayırıcı düzeltildi: "72.001 ₺" artık 72 değil 72001 okunuyor.

**Uygulama, `belge-test.js`: webkit, 18 kontrol, hepsi geçti.**

| Durum | Sonuç |
|---|---|
| Geçmiş tarihli belge: önce "Belgedeki tarihler geçmişte (16–21 Ağustos 2026). Yanlış belge olabilir." + Yine de kullan / Vazgeç; hiçbir alan dolmuyor | ✓ |
| Ücret kartı belgeyle aynı: "Belgeden 5 gece konaklama 72.001", "Temizlik Ücreti 5.000", "Toplam 77.001", "Hasar depozitosu (çıkışta iade) 5.000". "Kısa konaklama" ve "3 gece × …" yok | ✓ |
| Kaynak Villasepeti; "Kapora aldım" kapalı | ✓ |
| Ödeme planı: "Girişte misafirden alınacak 61.913 ₺ (16 Ağustos)", "Villasepeti'nden gelecek 15.088 ₺"; nota da yazılıyor (kod ve temizlik ücreti dahil) | ✓ |
| Tarih uyarısında yıl: "Belgede 16–21 Ağustos 2026, seçili 1–3 Aralık 2026." | ✓ |
| Aynı tarihli iCal bloğu: "Bu tarihlerde Villasepeti'nden gelen bir rezervasyon zaten var (16–21 Temmuz)…" → "Bilgileri ona ekle" bloğun formunu açıyor; tarihler kilitli, form belgeyle dolu, kayıt kendiliğinden yapılmıyor | ✓ |
| Aynı tarihte Villasepeti'nden gelmiş kayıt: düzenleme formu açılıyor; konaklama, ek ücret ve depozito dolu; kayıttaki ad ezilmiyor ("Belgede: …") | ✓ |
| Elle girilmiş başka rezervasyon: "16→17 Ağustos gecesi Ahmet Y. kalıyor (15–21 Ağustos)."; "O rezervasyonu aç" çalışıyor | ✓ |
| "Tarihleri düzelt": form kapanıyor, takvim Ağustos 2027'ye gidiyor, çakışan günler parlıyor, seçim kendiliğinden yapılmıyor | ✓ |
| "sabahı / akşamı dolu" gibi iç terimler görünmüyor; sayfa hatası yok | ✓ |

Eski testler:
- `gorev49/belge-test`: tarih uyarısı beklentisi yeni metne ("Belgede …, seçili …") çevrildi. Zararsız ResizeObserver bildirimi süzülüyor.
- `gorev51/ekran-test`: geçiyor.

## Ekran görüntüleri

- `524-gecmis-uyari-390.png`: geçmiş tarih uyarısı.
- `523-form-villasepeti-390.png`: Villasepeti belgesiyle dolmuş ücret kartı.
- `523-odeme-plani-390.png`: ödeme planı ve tarih uyarısı.
- `525-ical-cakisma-390.png`, `525-ical-form-390.png`: iCal çakışması ve "Bilgileri ona ekle" ile açılan form.
- `525-bagli-duzenle-390.png`: bağlı kaydın düzenleme formu.
- `525-elle-cakisma-390.png`: elle girilmiş rezervasyonla çakışma.

## Notlar

- **İsim kısaltma:** Çakışma mesajında misafir adı "Ahmet Y." gibi kısaltılıyor (ilk ad + soyadın baş harfi).
- **52.5 iCal eşitlemesi:**
  - `takvim-esitle` yalnız `dis_bloklar` tablosunu yazıyor (yeni satır, tarih, tür; görünmeyen blok silinir).
  - `rezervasyonlar` tablosunda yalnız `dis_kontrol` alanlarına dokunuyor.
  - Misafir adı, telefon, not ve ödemeler eşitlemede değişmiyor. Kod değişikliği gerekmedi.
- **52.6 galeri ve kamera:**
  - Uygulamada "Galeriden seç" `Camera.getPhoto({source: PHOTOS})` ile galeriyi, "Fotoğraf çek" `source: CAMERA` ile kamerayı doğrudan açıyor.
  - Sonuç JPEG, en uzun kenar 1600 px, kalite 85.
  - İzin reddinde "Fotoğraflara izin verilmedi. Ayarlar'dan açabilirsiniz." ve "Ayarları aç" (`app-settings:`) çıkıyor.
  - "Dosya (PDF)": `accept="application/pdf"`. WKWebView yalnız resim dışı tür istendiğinde menü göstermeden Dosyalar'ı (belge seçici) açar. Bu, gerçek iPhone'da doğrulanmalı.
  - Webde eski dosya seçici aynen duruyor.
  - Android: galeri ve kamera eklentinin kendi seçicisi ve niyetiyle açılıyor; ek izin eklenmedi. Android derlemesi yayında değil, denenmedi.
- **Gerçek iPhone denemesi:** Tarayıcı testi Camera eklentisini çalıştıramaz. TestFlight'ta denenecek.
