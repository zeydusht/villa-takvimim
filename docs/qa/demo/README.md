# Görev Demo: CV için demo modu (`?demo=1`) — 2 Aralık 2026

Ayrıntı: `docs/GOREV_DEMO.md`. Kod: `www/demo.js`. Demo yalnız adres `demo=1` içerince yüklenir.

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur. webkit + chromium (kurulu değilse Edge); telefon 390×844 ve bilgisayar 1280×800.
node docs/qa/demo/demo-test.js http://127.0.0.1:8765/ docs/qa/demo
```

## Sonuç: 49 kontrol, hepsi geçti

Her tarayıcı ve her ekran boyutu için 12 kontrol (2 tarayıcı × 2 boyut = 48), artı uygulama içi 1 kontrol:

- Giriş ekranı çıkmıyor; ekranda 4 villa var, hepsi fotoğraflı.
- Tarayıcıdaki gerçek kayıtlar demoya karışmıyor.
- "Demo" etiketi üstte, başlıkla çakışmıyor. Dokununca açıklama çıkıyor.
- Villa takvimi dolu (ayın 30/31 günü).
- Demoda rezervasyon kaydedilebiliyor (yalnız bellekte). Bildirim kartı çıkmıyor, bildirim izni istenmiyor.
- Takvim ve Hesap sekmeleri açılıyor, sayfa hatası yok.
- Supabase'e hiç istek gitmiyor; dışarıya yalnız Unsplash görselleri isteniyor. Elle denenen `fetch` de engelleniyor.
- Sayfa yenilenince demo baştan başlıyor.
- Gerçek `localStorage` demodan önceki hâliyle birebir aynı kalıyor (önce gerçek villa, oturum ve yazı boyutu yazıldı; demo gezildikten sonra karşılaştırıldı).
- Uygulama içi (sahte Capacitor) kontrol: `?demo=1` ile rezervasyon kaydedilince iPhone bildirim kartı ve izin penceresi çıkmıyor.

| Ekran | Dosya |
|---|---|
| Villalarım (telefon / bilgisayar) | demo-1-villalar-telefon.png, demo-1-villalar-bilgisayar.png |
| Etikete dokununca açıklama | demo-2-etiket-bilgi-telefon.png |
| Villa ekranı | demo-3-villa-telefon.png, demo-3-villa-bilgisayar.png |
| Dolu takvim | demo-4-takvim-telefon.png |
| Takvim / Hesap sekmeleri | demo-5-takvim-*.png, demo-5-hesap-*.png |

Fotoğraflar Unsplash'in ücretsiz lisanslı fotoğrafları ve Unsplash'in görsel sunucusundan (images.unsplash.com) gösteriliyor. Repoya fotoğraf eklenmedi.
