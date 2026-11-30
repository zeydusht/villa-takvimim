# Görev 55 — Gerçek iPhone bildirimleri (APNs) (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# 1) Gönderici (APNs): JWT ve bildirim içeriği; ağ yok. Test kendi P-256 anahtarını üretir.
node --no-warnings docs/qa/gorev32/deno-testleri.mjs
# 2) Uygulama (webkit, sahte PushNotifications eklentisi; www/ 8765'te sunulur)
node docs/qa/gorev55/bildirim-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev55
```

## Sonuçlar

**Gönderici (`supabase/functions/bildirim/apns_test.ts`): 4 test, hepsi geçti** (Deno testlerinin hepsi 31/31).
- **JWT:** başlık `{alg: ES256, kid}`, gövde `{iss: takım, iat}`. İmza 64 baytlık ham r||s; anahtarın açık yarısıyla doğrulanıyor. 50 dakika önbellekte kalıyor.
- **Bildirim içeriği:** `aps.alert.title/body`, `sound: default`, `thread-id` (villa), `villa_id` ve `rezervasyon_id`. Sandbox ortamı ayrı sunucuya gidiyor.
- **Başlıklar:** `apns-topic` (bundle id), `apns-push-type: alert`, `apns-priority: 10`, `authorization: bearer <JWT>`.
- **Hatalar:**
  - 410, BadDeviceToken ve Unregistered gelirse token silinecekler listesine giriyor.
  - Diğer hatalarda yalnız kod ve Apple'ın nedeni kaydediliyor; token ve anahtar sonuca düşmüyor.
- **Sırlar:** APNS_* sırları eksikse APNs adımı atlanıyor, Web Push aynen çalışıyor.

**Uygulama (`bildirim-test.js`, webkit): 9 kontrol, hepsi geçti.**

| Durum | Sonuç |
|---|---|
| Bugünkü uygulama (`APNS_ACIK=false`): bildirimle ilgili hiçbir şey görünmüyor, izin istenmiyor | ✓ |
| İlk açılışta izin istenmiyor | ✓ |
| İlk rezervasyondan sonra kart çıkıyor: "Misafir gelmeden 1 saat önce haber verelim mi?" [Bildirimleri aç] [Şimdi değil] | ✓ |
| "Bildirimleri aç" → iOS izni ve kayıt; token sunucuya gidiyor (`cihaz_token_kaydet`, ios, production) | ✓ |
| Uygulama açıkken gelen bildirim, uygulamanın kendi bildirim kartında çıkıyor (Görev 51.6) | ✓ |
| Bildirime dokununca ilgili rezervasyon açılıyor (villa_id, rezervasyon_id) | ✓ |
| Hesap → Bildirimler uygulamada görünüyor ("bir sonraki sürümde" yazısı yok) | ✓ |
| Hesap → Bildirimler'den kapatınca token sunucudan siliniyor (`cihaz_token_sil`) | ✓ |
| Sayfa hatası yok | ✓ |

Ekran görüntüleri:
- `551-izin-karti-390.png`: izin kartı.
- `552-acikken-bildirim-390.png`: uygulama açıkken gelen bildirim.
- `553-hesap-bildirimler-390.png`: Hesap → Bildirimler.

## Neler hazır, neler bekliyor

**Uygulama (55.1):**
- `@capacitor/push-notifications` 8.1.3 kuruldu.
- `capacitor.config.json` içinde `PushNotifications.presentationOptions: []`: uygulama açıkken iOS bildirim bandı çıkmaz, uygulamanın kendi kartı çıkar.
- native.js'te `VTNative.push` var: `durum`, `ac`, `kapat`, `tazele` ve olaylar.
- veri.js'te `VT.cihazTokenKaydet` ve `VT.cihazTokenSil` var.
- Çıkış yapınca token siliniyor. Token değişirse yenisi kaydediliyor, eskisi siliniyor.
- Uygulama her açıldığında, izin varsa yeniden kayıt oluyor.

**Uygulamada bildirim şimdilik kapalı:**
- index.html'de `APNS_ACIK=false`. `ios/App/App/App.entitlements` (`aps-environment: production`) hazır, ama projeye bağlı değil.
- Sebep: App ID'de Push yeteneği açılmadan entitlement bağlanırsa TestFlight derlemesi imzada düşer.
- Apple'ın "yarım özellik" kuralı yüzünden, çalışmayan bildirim ayarı da uygulamada görünmemeli.

**Veritabanı (55.2): `docs/VERITABANI_GOREV55.sql`. Uygulanmadı.**
- `cihaz_token` tablosu eklenir. RLS kuralları: kullanıcı yalnız kendi satırını görür, ekler, siler. Token tekildir.
- `cihaz_token_kaydet` ve `cihaz_token_sil` RPC'leri eklenir.
- `bildirim_kuyrugu_tum()` eklenir:
  - İçeride `bildirim_kuyrugu()`'nu aynen çağırır; Görev 40 mantığına dokunmaz.
  - Aynı işlemdeki geçici `_kuyruk` tablosundan cihaz token'larına giden satırları da döndürür (`tur` sütunu: web / apns).
  - Rezervasyon kimliğini anahtardan bulur.

**Gönderici (55.3): `bildirim` function'ı. Deploy edilmedi.**
- `bildirim_kuyrugu_tum` yoksa eski kuyruğa döner (yalnız Web Push).
- APNS_* sırları yoksa APNs adımı atlanır.
- Gönderim yanıtına bir `apns` özeti eklendi.

## Gerçek deneme (PM + Zeyd, TestFlight)

Ayrıntılı adımlar `docs/PROJE_DURUMU.md`'de, Görev 55 maddelerinde.
