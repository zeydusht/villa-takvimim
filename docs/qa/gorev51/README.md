# Görev 51 — videodaki ekran ve dokunuş sorunları (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur: python -m http.server 8765 -d www
node docs/qa/gorev51/ekran-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev51
```

Tarayıcıda güvenli alan (`env(safe-area-inset-top)`) 0'dır. Test, sunulan sayfada bunu iPhone 15 için 47 px, küçük ekran için 20 px yapar.
Fiyatlar testte demo verisine eklenir (her gün 5.000 ₺, depozito 5.000 ₺).

## Sonuç: webkit, 33 kontrol, hepsi geçti

| Madde | Kontrol | Sonuç |
|---|---|---|
| 51.1 | 390×844 (üst 47) ve 375×667 (üst 20): Sıradaki ve Yeni rezervasyon en alta kaydırılmış. Başlık çubuğu güvenli alanın 12 px altında, ayraç görünüyor | ✓ |
| 51.1 | "Kapat" ≥ 44×44, güvenli alanın içinde; aşağı çekip kapatma çalışıyor | ✓ |
| 51.2 | Giriş ay sonunda (31 Mart). Ok ile sonraki aya geçince seçim ve alt çubuk kalıyor, 3 Nisan'a dokununca aralık tamamlanıyor | ✓ |
| 51.2 | Seçim iki ayda da doğru boyanıyor; ay değiştirmeden alt satırdaki soluk 3 Nisan'a dokunmak da aynı aralığı seçiyor | ✓ |
| 51.3 | Ücret kartı, normal ve çok büyük yazıda: ad · tutar · kalem tek satırda, üst üste binme yok, düğme ≥ 44 px | ✓ |
| 51.3 | "Değiştir" açılınca alan ve "Tamam" tek satırda | ✓ |
| 51.5 | Seçim çubuğunda tutar vurgulu (açık yeşil dolgu, koyu yeşil, kalın); "Depozito ayrıca alınır" altta | ✓ |
| 51.6 | Bildirim beyaz kart, solda simge, sekme çubuğunun üstünde | ✓ |
| 51.6 | Titreşim türü: başarı SUCCESS, uyarı WARNING, hata ERROR; aşağı itince hemen kapanıyor | ✓ |
| 51.7 | Ok yerine beyaz kuyruk; halka bir kez yayılıp sönüyor; adım geçişinde eski ve yeni yazı aynı anda görünmüyor | ✓ |
| — | Sayfa hatası yok | ✓ |

Eski testler yeniden çalıştırıldı:
- `gorev48/rehber-test` 20/20. Ok kontrolü 51.7'ye göre kuyruk kontrolüne çevrildi.
- `gorev48/titresim-test` hepsi geçti. 27 Kasım'a bağlı hücre yerine ilk dolu hücre kullanılıyor; tarih geçince test bozuluyordu.
- `gorev49/belge-test` 24/24.
- `gorev50/rehber-dokunus-test` 18/18.

## Ekran görüntüleri

- `511-siradaki-alt-390.png`, `511-siradaki-alt-375.png`: Sıradaki penceresi en altta. Kırmızımsı şerit yok; üstte karartılmış alan var.
- `511-yeni-rez-alt-390.png`, `511-yeni-rez-alt-375.png`: Yeni rezervasyon en altta.
- `512-iki-ay-onceki-ay.png`, `512-iki-ay-sonraki-ay.png`: 31 Mart → 3 Nisan, iki ayda da boyalı.
- `513-ucret-kart-normal-390.png`, `513-ucret-kart-cokbuyuk-390.png`: ücret kartı.
- `513-ucret-duzenle-normal-390.png`, `513-ucret-duzenle-cokbuyuk-390.png`: ücret kartı düzenleme açıkken.
- `515-secim-cubugu-390.png`: seçim çubuğu.
- `516-bildirim-basari-390.png`, `516-bildirim-hata-390.png`: bildirim kartı.
- `517-rehber-kuyruk-390.png`: rehber kuyruğu.

## Gerçek iPhone'da bakılacaklar (tarayıcıda ölçülemez)

- **51.8 akıcılık:**
  - Ölçüm uygulama gizliyken duruyor. Dosya veya fotoğraf seçici açıkken 1 saniyeden uzun duran kare de ölçümü sıfırlıyor. Videodaki "11335 ms" bu yüzden artık çıkmamalı.
  - Takılmalara yapılanlar:
    - Belge fotoğrafı `decode()` ile açılıyor, `toBlob` ile JPEG'e çevriliyor, büyük fotoğraf hemen bırakılıyor.
    - Belgeden dolan alanlarda vurgu bitince alanlar yeniden yerleşmiyor.
    - "Değiştir" açılırken kart yeniden ölçülmüyor; sayı klavyesi gelirken zorunlu yerleşim kalmadı.
    - Rehber yazı geçişi konum okumuyor.
  - Bunların telefonda 50 ms altına inip inmediği akıcılık göstergesiyle denenmeli.
- **51.9 titreşim:**
  - Kodda Görev 48 titreşimleri yerinde. 51.6 bildirim titreşimleri eklendi; ERROR türü native.js'e eklendi.
  - iPhone ekran kaydı alırken titreşimleri susturuyor olabilir. Kayıt dışında denenmeli.
