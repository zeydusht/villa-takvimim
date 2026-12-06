# Görev 61: Face ID kilidi "ayarlı değil" diyordu: durumlar ayrıldı, izin kapalıysa Ayarlar'a yol (6 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur (python -m http.server 8765 -d www --bind 127.0.0.1); webkit, 390 px.
# Sahte Capacitor: BiometricAuthNative.checkBiometry / internalAuthenticate (cevaplar eklentinin v10 iOS kodundaki alanlarla
# aynı biçimde), Haptics, App appStateChange ("öne geldi"). Sunucu istekleri sahte; veritabanına dokunulmaz.
node docs/qa/gorev61/gorev61-test.js http://127.0.0.1:8765/ docs/appstore/demo-yedek.json docs/qa/gorev61
```

Sonuç: 41 kontrol geçti (iki kez çalıştırıldı). Önceki görevlerin testleri: 58 ve 60 geçti; 59'da "59.4 form tarihlere kaydı"
ilk çalıştırmada bir kez düştü (zamanlama, scrollTop 0), tekrarında hepsi geçti. Deno testleri 32/32.

Simülatörde Face ID "Enrolled" aç / kapa denemesi yapılmadı: Windows'ta simülatör yok, ios.yml CI'da derler ve bu görev
push edilmediği için CI çalışmadı. Değişiklik yalnız JavaScript (www/acilis.js, www/index.html, www/dil.js); yerel (Swift)
kod ve eklenti değişmedi, bu yüzden derlemeyi etkilemez.

## Sebep (61.0 / 61.1)

- `BIO` = `Capacitor.Plugins.BiometricAuthNative`: eklentinin yerel nesnesi; `checkBiometry` doğrudan iOS'taki `LAContext`'e gider
  (web yedeği yok). Yani (a) yanlış nesne değil; (c) erken çağrı da değil (anahtara basınca çağrılıyor).
- Eklentinin v10 iOS kodu: `isAvailable = canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics)`,
  `deviceIsSecure = canEvaluatePolicy(.deviceOwnerAuthentication)`, `biometryType` (0 yok, 1 Touch ID, 2 Face ID, 4 Optic ID),
  `code` (biometryNotAvailable, biometryNotEnrolled, biometryLockout, passcodeNotSet …).
- Zeyd ilk soruda "İzin Verme" dedi → iOS bundan sonra `isAvailable: false`, `code: "biometryNotAvailable"` verir; tür yine Face ID (2).
  Eski kod yalnız `isAvailable`'a bakıp her durumda "Bu cihazda Face ID veya parmak izi ayarlı değil." diyordu. Yani durum (b).

## Ne değişti

Durum ayrımı (`VTAcilis.kilitDurumu`, acilis.js):

| checkBiometry | durum | ne olur |
|---|---|---|
| isAvailable | hazir | Face ID sorulur, kilit açılır |
| biometryNotAvailable + tür ≠ 0 | izin | amber kutu "Face ID izni kapalı. Villa Takvimim'in Face ID kullanmasına izin verilmemiş. Ayarlar'dan açabilirsiniz." + [Ayarlar'ı aç] |
| biometryNotEnrolled | kurulu_degil | amber kutu "iPhone'da Face ID kurulu değil. Ayarlar → Face ID ve Parola'dan kurabilirsiniz." |
| tür 0 ya da biometryLockout, ekran kilidi var | parola | telefon parolası sorulur, kilit açılır; bilgi kutusu "Face ID kullanılamıyor; telefon parolanızla açılacak." |
| passcodeNotSet / deviceIsSecure false | kilitsiz | amber kutu "Bu cihazda ekran kilidi yok, uygulama kilidi açılamaz." |

- Kutular Görev 58'deki izin kutularıyla aynı (yumuşak açılır, amber, simgeli, role=alert). Kutu görünürken anahtara yine basılırsa
  kutu sallanır, Ayarlar düğmesinde nabız, uyarı titreşimi.
- [Ayarlar'ı aç] → uygulamanın ayar sayfası (`app-settings:`). Uygulama öne gelince durum yeniden okunur; izin açıldıysa (ya da Face ID
  kurulduysa) kurulum kendiliğinden sürer: Face ID sorulur → kilit açılır → "Uygulama kilidi açıldı". İzin hâlâ kapalıysa kutu yerinde
  kalır, sallanmaz. Ayarlar'a gidiş anı 10 dakika saklanır: iOS izin değişince uygulamayı yeniden başlatırsa da açılışta sürer.
- `allowDeviceCredential: true`: Face ID başarısız olursa, kilitlenirse ya da izni sonradan kapatılırsa iPhone telefon parolasını sorar
  (kilit kimseyi dışarıda bırakmaz). Açılıştaki kilit de aynı `dogrula()`yı kullanır.
- İlk soruda "İzin Verme" deyip iOS'un parola ekranından geçilirse kilit parolayla açılır; bilgi kutusunda [Ayarlar'ı aç] da çıkar.
- Touch ID'li telefonda metinlerde "Face ID" yerine "Touch ID".
- Hesap → Gelişmiş (yalnız yönetici, yalnız uygulamada): "Face ID durumu" satırı: Tür · Kullanılabilir · Kod · Ekran kilidi · Sonuç ·
  Kilit açık. Yalnız tür / kod / evet-hayır; kişisel veri ve iOS'un açıklama metni yok. Dokununca yeniden okunur.
- İngilizce metinler dil.js'de. sw.js SURUM vt-2026-12-06-g61.

## Ekran görüntüleri

- 611 izin kapalı kutusu + Ayarlar'ı aç
- 612 tekrar basınca sallanma (bir kare)
- 613 Ayarlar'dan dönünce kendiliğinden açıldı
- 614 Face ID kurulu değil
- 615 telefon parolasıyla (bilgi kutusu)
- 616 ekran kilidi yok
- 617 kullanılabilir → açıldı (kutu yok)
- 618 ilk soruda "İzin Verme" + parola → kilit parolayla açık, bilgi kutusunda Ayarlar'ı aç
- 619 Gelişmiş → Face ID durumu (yönetici)
- 620 İngilizce izin kapalı kutusu
