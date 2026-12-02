# Görev 58: İzni önce biz soralım; reddedilince yol gösterelim (1 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur; webkit. Sahte Capacitor: Camera (izin durumları prompt / granted / denied / limited), PushNotifications,
# Haptics, App (öne gelme). Sunucu çağrıları sahte, veritabanı yok.
node docs/qa/gorev58/gorev58-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev58
# 58.3 yaması (sunucu gerekmez):
node docs/qa/gorev58/kamera-yama-test.js
```

## Ne değişti

**58.1 Kamera izni** (yalnız uygulamada; webde kart yok, tarayıcı kendi davranışını gösterir)

- İzin, `Camera.checkPermissions()` ile önce okunuyor (`VTNative.fotoIzin`).
- İzin hiç sorulmadıysa (prompt): belge kartının içinde, yumuşak açılan küçük bir kart çıkıyor. Kartta kendi metnimiz, [Devam] ve [Vazgeç] var.
  - "Devam" iPhone'un izin penceresini açıyor (`VTNative.fotoIzinIste`).
  - İzin verilirse kamera hemen açılıyor; kullanıcının tekrar basması gerekmiyor.
- İzin reddedildiyse (denied): kartın içinde amber, simgeli bir kutu çıkıyor. Kutuda "Kamera izni kapalı. …" yazıyor ve büyük bir [Ayarlar'ı aç] düğmesi var.
- Kutu görünürken aynı düğmeye tekrar basılırsa:
  - Kutu 300 ms'de 3 kez yatay sallanıyor.
  - `uyari` titreşimi çalışıyor.
  - Ardından [Ayarlar'ı aç] düğmesinde bir kez nabız atıyor.
  - Hareket azaltma açıksa sallanma ve nabız olmuyor; yalnız titreşim çalışıyor ve kutunun kenarı bir an koyulaşıyor.
- Uygulama öne gelince (Ayarlar'dan dönüş: `appStateChange` ya da `visibilitychange`) izin yeniden okunuyor. İzin açıldıysa kutu kendiliğinden kayboluyor.
- Dosya (PDF) izin istemiyor (iPhone'un dosya seçicisi), onda kart yok.
- Eski küçük "Ayarlar'dan açabilirsiniz" yazısı kaldırıldı.

**58.3 Galeri izinsiz** (58.1'in galeri kısmının yerine geçti)

- "Galeriden seç" iPhone'un fotoğraf seçicisini (PHPicker) doğrudan açıyor: ne bizim kartımız ne iPhone'un izin penceresi çıkıyor.
- @capacitor/camera galeri için önce fotoğraf izni istiyordu. `scripts/kamera-yama.js` eklentinin `showPhotos()`'unu seçiciyi doğrudan açacak şekilde değiştiriyor; `npm ci` sonrası `postinstall` ile kendiliğinden çalışıyor (CI'da da). Eklenti güncellenip beklenen kod bulunamazsa hata veriyor, sessizce geçmiyor.
- Info.plist'teki `NSPhotoLibraryUsageDescription` kaldı: eklentinin `getPhoto`'su üç izin metninden biri eksikse hiç çalışmıyor. Artık izin penceresi açılmadığı için kullanıcı bu metni görmüyor.

**58.4** Takvim'deki "Belgeden rezervasyon ekle" kartı kaldırıldı; belgeden ekleme ana ekranda duruyor.

**58.2 Bildirim izni**

- Kart "Rezervasyonu kaydet"e basıldığı anda, "Rezervasyon kaydedildi" bildirimiyle birlikte çıkıyor.
  - Eskiden 2,6 sn gecikme vardı; artık yok.
  - Form kapanırken kart üstte ayrı bir katmanda açılıyor.
  - "Rezervasyon kaydedildi" bildirimi kartın üstüne taşınıyor, böylece düğmeleri örtmüyor.
- Kartın metni:
  - Başlık: "Rezervasyon yaklaşınca haber verelim mi?"
  - Alt yazı: "Misafir gelmeden önce ve çıkış günü telefonunuza bildirim gelir."
  - Düğmeler: [Evet, haber ver] [Şimdi değil]
- "Evet, haber ver" iPhone'un izin penceresini o anda açıyor.
  - İzin verilirse "Bildirimler açık" bildirimi çıkıyor ve başarı titreşimi çalışıyor.
  - APNs kaydı ve token arkadan yapılıyor (`push.izinIste` + `push.kaydol`).
- İzin reddedilirse kartın içinde amber bir kutu çıkıyor: "Bildirim izni kapalı. Ayarlar'dan Bildirimler'i açın." + [Ayarlar'ı aç].
  - "Evet" düğmesi gizleniyor, "Şimdi değil" düğmesi "Kapat" oluyor.
  - Ayarlar'dan izin açılıp dönülünce kart kapanıyor ve "Bildirimler açık" bildirimi çıkıyor.
- "Şimdi değil" denirse (ya da kart kapatılırsa) kart bir kez daha soruluyor: 3 rezervasyon sonra ya da 7 gün sonra, hangisi önce olursa.
  - İkinci "Şimdi değil"den sonra bildirimler yalnız Hesap → Bildirimler'den açılıyor.
  - Bu durum `vt-bildirim-soruldu` = `{n, t, r}` olarak saklanıyor. Görev 55'in eski `"1"` kaydı "bir kez soruldu" sayılıyor.
- İzin zaten verilmişse (ya da reddedilmişse) kart hiç çıkmıyor.

## Sonuç: 34 kontrol + yama testi 7 kontrol, hepsi geçti

Eski testler de geçti: Görev 55 (bildirim; metinler güncellendi), 56, 49, 53 (Takvim'de düğme artık beklenmiyor), 54.

| Ekran | Dosya |
|---|---|
| Kamera izni: bizim ön sorumuz (belge kartının içinde) | 581-on-soru-kamera-390.png |
| Kamera reddedildi: amber kutu + Ayarlar'ı aç | 583-reddedildi-kamera-390.png |
| Tekrar basınca sallanma, iki kare (sola / sağa) | 584a-sallanma-kare1-390.png, 584b-sallanma-kare2-390.png |
| Bildirim kartı kaydetle aynı anda ("Rezervasyon kaydedildi" kartın üstünde) | 585-bildirim-kaydetle-390.png |
| Bildirim izni reddedildi: kart içinde kutu | 586-bildirim-reddedildi-390.png |

## iPhone'da denenecek (TestFlight, push sonrası)

İzin durumunu sıfırlamak için uygulamayı silip yeniden kurun.

1. "Fotoğraf çek"e basın. Önce bizim kartımız çıkmalı. "Devam"a basınca iPhone'un penceresi çıkmalı; "İzin ver" denince kamera kendiliğinden açılmalı.
2. Yeniden kurun ve 1. adımı tekrarlayın, bu kez "İzin verme" deyin. Amber kutu çıkmalı. "Fotoğraf çek"e tekrar basınca kutu sallanmalı ve telefon titremeli. "Ayarlar'ı aç" uygulamanın ayar sayfasını açmalı. Kamera'yı açıp geri dönünce kutu kendiliğinden kaybolmalı.
3. "Galeriden seç"e basın. Hiç izin penceresi çıkmadan fotoğraf seçici açılmalı; seçilen fotoğraf okunmalı.
4. Takvim'de "Belgeden rezervasyon ekle" kartı olmamalı.
5. Rezervasyon kaydedin. Bildirim kartı hemen, "Rezervasyon kaydedildi" ile birlikte çıkmalı.
