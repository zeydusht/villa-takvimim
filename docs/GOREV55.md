# GÖREV 55 — Gerçek iPhone bildirimleri (APNs)

Durum: uygulamada telefon bildirimi YOK. Bütün bildirim sistemi (15:00 "16:00'da X gelecek", "yerleştirildi", 18:00 hatırlatma,
takvim çakışmaları, talepler) Web Push (VAPID) ile gidiyor; iPhone uygulamasının içinde (WKWebView) Web Push çalışmıyor.
Yayındaki gönderici: `supabase/functions/bildirim/index.ts` (PM yayındaki v5'i repoya koydu), kuyruk `bildirim_kuyrugu()` RPC,
abonelik tablosu `push_abonelik` (adres, p256dh, auth).

Kurallar: Veritabanı değişikliğini UYGULAMA, SQL dosyası yaz (`docs/VERITABANI_GOREV55.sql`), PM Zeyd'in onayıyla uygular.
Edge Function'ı deploy etme (PM eder). Apple anahtarını hiçbir yere yazma; yalnız Supabase secrets'tan okunur. Canlıya gönderme.

## Zeyd'den gelecekler (PM ayrıca adım adım anlatacak; sen yalnız gerekenleri PROJE_DURUMU'na yaz)

- Apple Developer → Keys → "Apple Push Notifications service (APNs)" yetkili yeni anahtar (.p8) + Key ID.
- App ID `com.zeydtekin.villatakvim` → Push Notifications yeteneği açık.
- Supabase secrets: `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID` (= APPLE_TEAM_ID), `APNS_BUNDLE_ID`.
- Provisioning profili push yeteneğiyle yenilenmeli; CI imzalaması (ios.yml) bunu otomatik yapıyor mu kontrol et, yapmıyorsa ne gerektiğini yaz.

## 55.1 — Uygulama tarafı

- `@capacitor/push-notifications` ekle. Xcode: Push Notifications capability + `aps-environment` entitlement (TestFlight/App Store =
  production). `npx cap sync`, ios.yml derlemesi geçmeli.
- İzin isteme zamanı: ilk açılışta DEĞİL. İlk rezervasyon kaydedildikten sonra kısa bir kart: "Misafir gelmeden 1 saat önce haber
  verelim mi?" [Bildirimleri aç] [Şimdi değil]. "Aç" → iOS izin penceresi. Hesap → Bildirimler'de de aç/kapa (şimdi "bir sonraki
  sürümde" yazan yer).
- Token gelince sunucuya kaydet (55.2 tablosu), çıkış yapınca sil. Token değişirse güncelle.
- Bildirime dokununca ilgili rezervasyon açılsın (payload'da villa_id + rezervasyon_id).
- Uygulama açıkken gelen bildirim: Görev 51.6'daki uygulama içi bildirim kartı + titreşim (iOS banner yerine).

## 55.2 — Veritabanı (SQL dosyası, uygulama yok)

- `cihaz_token` tablosu: kullanici (auth.uid), token, platform ('ios'|'android'), ortam ('production'|'sandbox'), olusturma, son_gorulme.
  RLS: kullanıcı yalnız kendi satırını ekler / siler / görür. token tekil.
- `bildirim_kuyrugu()` hem Web Push aboneliklerini hem cihaz token'larını döndürsün (tür sütunu: 'web'|'apns'), ya da ayrı RPC; hangisi
  daha az riskliyse. Görev 40 mantığına (kime ne gider) dokunma.

## 55.3 — Gönderici (bildirim function)

- APNs HTTP/2: `https://api.push.apple.com/3/device/<token>`, JWT (ES256, .p8 ile, 50 dakikada bir yenile), başlıklar `apns-topic`
  (bundle id), `apns-push-type: alert`, `apns-priority: 10`. Payload: `aps.alert.title/body`, `aps.sound: "default"`, `thread-id`
  (villa), özel alanlar villa_id / rezervasyon_id.
- 410 / BadDeviceToken / Unregistered → token'ı sil. Diğer hatalar `hatalar` listesine (token yazılmaz, yalnız kod).
- Web Push gönderimi aynen çalışmaya devam eder.
- Sırları (APNS_*) yoksa APNs adımını atla, Web Push'u bozma.

## Test (kısa)

- JWT üretimi ve payload biçimi için ağsız Deno testi.
- Sahte ortamda izin kartı ve Hesap → Bildirimler ekran görüntüsü.
- Gerçek gönderim PM + Zeyd ile TestFlight'ta yapılacak; PROJE_DURUMU'na deneme adımlarını yaz.

## Bitince

Commit + push (main). PROJE_DURUMU: Zeyd'in yapacakları, PM'in uygulayacağı SQL ve deploy edeceği function.
En altta çok kısa özet.
