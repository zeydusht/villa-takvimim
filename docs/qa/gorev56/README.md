# Görev 56: Belge seçenekleri hep açık + çıkan misafirin depozitosu (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur; webkit. Uygulama için sahte Capacitor (Camera, PushNotifications); sunucu çağrıları sahte, veritabanı yok.
node docs/qa/gorev56/gorev56-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev56
```

Test, demo verisine rezervasyon ekler. Tarihler testin çalıştığı güne göre hesaplanır:
- Villa Deniz:
  - Selin Kara: 6 gün önce çıktı, elde 3.000 ₺.
  - Ahmet Yılmaz: dün çıktı, elde 5.000 ₺.
  - 35 gün önce çıkan bir misafir: kartta gösterilmemeli.
- Villa Lavanta: Kerem Aksoy bugün çıkış yaptı ("çıktı" onayı var), elde 2.000 ₺.

## Sonuç: 31 kontrol, hepsi geçti

**56.1 Belgeden doldur**

| Durum | Sonuç |
|---|---|
| Web: başlık yalnız başlık (düğme değil, ok ve aria-expanded yok); dört seçenek hep açık: Fotoğraf çek, Galeriden seç, Dosya (PDF), Metni yapıştır | ✓ |
| Pencere açılınca onay sorulmuyor; ilk seçeneğe dokununca bir kez soruluyor | ✓ |
| "Devam" deyince seçilen seçenek hemen açılıyor (galeri: `image/*`); ikinci dokunuş gerekmiyor | ✓ |
| Web: "Fotoğraf çek" → `capture="environment"`; "Dosya (PDF)" → `application/pdf`; "Metni yapıştır" → metin alanı | ✓ |
| Okunurken seçenekler yerinde kalıyor ama soluk ve dokunulmuyor; "İptal" görünüyor. İptal'den sonra seçenekler yeniden çalışıyor | ✓ |
| Uygulama, yeni rezervasyon formu: aynı yapı | ✓ |
| Uygulama: "Galeriden seç" Capacitor Camera'yı PHOTOS ile, "Fotoğraf çek" CAMERA ile açıyor; dosya seçici açılmıyor, iPhone menüsü çıkmıyor | ✓ |
| Uygulama: galeri ya da kamerada vazgeçince hata yazısı çıkmıyor | ✓ |
| Uygulama: "Dosya (PDF)" yalnız PDF kabul eden seçiciyi açıyor | ✓ |
| Sayfa hatası yok | ✓ |

**56.2 Çıkan misafirin depozitosu**

| Durum | Sonuç |
|---|---|
| Villalar ekranı: Deniz ve Lavanta kartında "Depozito sorulmadı" etiketi var, Zeytin'de yok | ✓ |
| Yalnız son 30 günün çıkışları gösteriliyor, en eskisi önce; bakıcı hesabına kart çıkmıyor | ✓ |
| Bildirime dokununca villa sayfası açılıyor, kart görünüyor; rezervasyon penceresi açılmıyor | ✓ |
| Kart "Sıradaki"nin hemen üstünde: "Selin K. çıktı (25 Kasım)", "1/2", "Depozito 3.000 ₺ sizde. İade ettiniz mi?", üç düğme | ✓ |
| "İade ettim" tek dokunuşla kaydediyor (`durum: iade`), başarı bildirimi çıkıyor, pencere açılmıyor | ✓ |
| Sonra bekleyen ikinci misafirin kartı geliyor: "Ahmet Y. çıktı (30 Kasım)", 5.000 ₺; sayaç yok | ✓ |
| "Bir kısmını kestim" → tutar ve not alanı kartın içinde açılıyor; 3.000 ve "kırık bardak" yazılıp kaydediliyor (`kesildi`); kart kapanıyor | ✓ |
| Kayıttan sonra Villalar'daki etiket kalkıyor | ✓ |
| Takvim → Ajanda: Kerem'in satırında "Depozito iadesi" etiketi var | ✓ |
| Ajanda satırına dokununca aynı kart açılıyor (rezervasyon penceresi değil) | ✓ |
| "Hiç iade etmedim" tek dokunuşla kaydediyor (`tutuldu`, 2.000); pencere kapanıyor, etiket kalkıyor | ✓ |
| Büyük yazı (390) ve Çok büyük yazı (320): kartta taşma yok | ✓ |

Ekran görüntüleri:
- `561-belge-web-390.png`: web, "Belgeden rezervasyon ekle".
- `562-okunurken-390.png`: belge okunurken.
- `563-belge-uygulama-form-390.png`: uygulama, yeni rezervasyon formu.
- `564-villalar-etiket-390.png`: Villalar ekranında etiket.
- `565-depozito-kart-390.png`: villa sayfasında kart.
- `566-kesinti-390.png`: "Bir kısmını kestim".
- `567-ajanda-kart-390.png`: Ajanda'dan açılan kart.
- `568-depozito-buyuk-390.png`: büyük yazı.
- `569-depozito-cokbuyuk-320.png`: çok büyük yazı.

## Bilinen sınırlar

- **Webde galeri:** "Galeriden seç" (`image/*`) dokunulunca iPhone Safari kendi menüsünü (Fotoğraf Arşivi / Fotoğraf Çek / Dosya Seç) gösterebilir. Bunu web sayfası engelleyemez. "Fotoğraf çek" (`capture`) ve "Dosya (PDF)" webde de doğrudan açılır. Uygulamada (TestFlight) üçü de menüsüz açılır.
- **Uygulamada PDF:** Capacitor Camera PDF seçemez, bu yüzden PDF yalnız PDF kabul eden dosya seçiciyle açılır. WebKit'te seçici görüntü türü istemediğinde iPhone menüsü çıkmaz, Dosyalar doğrudan açılır. Bu testte doğrulanamaz; gerçek iPhone'da denenmeli.
- **Bildirim:** Bildirime dokunma kontrolü, uygulamanın bildirim olayıyla yapıldı; gerçek APNs bildirimi yok (Görev 55 Apple anahtarını bekliyor).
- **Kesinti girişi:** Kesinti alanı açıkken arka planda yapılan yeniden çizim kartı silmez; yazılan tutar kaybolmaz.
