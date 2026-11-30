# Görev 50 — test raporu (30 Kasım 2026)

```bash
python -m http.server 8765 -d www
node docs/qa/gorev50/rehber-dokunus-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev50
```

**Sonuç: webkit (dokunmatik, 390 px) 18 kontrol, hepsi geçti.** Bunlara ek olarak `gorev48/rehber-test.js` 20/20 ve `gorev49/belge-test.js` 24/24 geçti.

## Sebep (düzeltmeden önce)

| Tanıtım adımı | Vurgulanan yere dokunuş | Gri alana dokunuş |
|---|---|---|
| 1 Villalar sekmesi | hiçbir şey (baloncuk sallandı) | hiçbir şey |
| 2 Takvim | hiçbir şey | hiçbir şey |
| 3 Bilgi (vurgu yok) | — | hiçbir şey |
| 4 Villa sayfası | hiçbir şey | hiçbir şey |

Tanıtımın adımları "dokunulmaz" işaretliydi. Motor her dokunuşu iptal edip yalnız baloncuğu sallıyordu; ilerlemenin tek yolu "İleri" düğmesiydi.

## Kontroller

| Durum | Sonuç |
|---|---|
| Tanıtım: her adımda vurgulanan yere 1 dokunuş → sonraki adım | ✓ |
| Gri alana 1 dokunuş → rehber kapandı, "Rehber kapandı. Devam etmek için ? düğmesine dokunun." | ✓ |
| Gri alana dokunuş arkadaki öğeye geçmedi; Yardımlı mod değişmedi | ✓ |
| Rezervasyon rehberi açıkken onay penceresi açılınca rehber duraklıyor | ✓ |
| Onay penceresinde "Vazgeç" ilk dokunuşta kapatıyor, rehber kaldığı yerden sürüyor | ✓ |
| Onay penceresinde "Devam" ilk dokunuşta çalışıyor | ✓ |
| "Belgeden doldur" ipucundayken düğmeye 1 dokunuş: ipucu biter, pencere açılır | ✓ |
| Çevrimdışı → "İnternet bağlantısı gerekiyor." | ✓ |
| Çevrimiçi, CORS'suz 404 ya da gövdesiz 503 → "Belge okuma şu an çalışmıyor…" | ✓ |
| Sunucu `{hata}` gönderdiyse o metin aynen gösteriliyor | ✓ |
| Sayfa hatası yok (WebKit'in zararsız "ResizeObserver loop" bildirimi sayılmaz) | ✓ |

## Ekran görüntüleri

- `502-gri-once-390.png`: tanıtım açık.
- `502-gri-sonra-390.png`: gri alana dokunulduktan sonra rehber kapanmış, bildirim görünüyor.
- `502-onay-rehber-390.png`: onay penceresi açıkken rehber gizli.
- `501-calismiyor-390.png`: yeni hata metni.
