# GÖREV 61 — Face ID kilidi: "ayarlı değil" diyor (Zeyd'in iPhone'unda Face ID var)

Zeyd (6 Aralık, TestFlight): Hesap → Güvenlik → "Uygulamayı Face ID / parmak izi ile kilitle" açınca alttan
"Bu cihazda Face ID veya parmak izi ayarlı değil." çıkıyor. Telefonunda Face ID kurulu ve çalışıyor.

Kod: `www/acilis.js` ~590 `kilitAyarla` → `BIO.checkBiometry()` → `isAvailable` false ise bu metin. Eklenti
`@aparajita/capacitor-biometric-auth` v10, Info.plist'te NSFaceIDUsageDescription VAR.

**Kurallar:** Veritabanına dokunma, deploy etme, canlıya gönderme. **main'e PUSH ETME**: yerelde commit et; PM bir sonraki
toplu derlemede gönderecek.

## 61.0 — SEBEP BULUNDU (Zeyd denedi)

Zeyd ilk denemede iOS'un "Villa Takvimim Face ID kullansın mı?" sorusuna bilerek **İzin Verme** dedi; sonra her denemede
"ayarlı değil" çıkıyor. Yani durum (b). Zeyd'in istediği: bu durumda yanlış metin yerine "Face ID izni kapalı" + **Ayarlar'ı aç**
düğmesi → doğrudan uygulamanın ayar sayfası (iOS orada "Face ID" anahtarını gösterir; daha derin bir sayfaya gitmek mümkün değil).
Kullanıcı açıp geri dönünce (uygulama öne gelince) kilit kurulumu kendiliğinden kaldığı yerden devam etsin: doğrula → aç.

## 61.1 — Sebebi bul (yine de diğer durumları da doğru ayır)

- `BIO`'nun gerçekten yerel eklenti nesnesi olduğunu, `checkBiometry`'nin yerelde çağrıldığını doğrula (web yedeği / yanlış nesne mi?).
  Eklentinin v10 API'sinde dönen alanlar (`isAvailable`, `biometryType`, `reason`, `code`, `deviceIsSecure`,
  `strongBiometryIsAvailable` vb.) neler, kod hangisine bakmalı?
- Olası sebepler: (a) yanlış alan / yanlış nesne; (b) kullanıcı daha önce "Face ID kullanılsın mı?" sorusuna izin vermedi
  (iOS: Ayarlar → Face ID ve Parola → Diğer Uygulamalar); (c) `checkBiometry` uygulama tam açılmadan çağrılıyor.
- Hesap → Gelişmiş (yalnız yönetici) altına "Face ID durumu" satırı: checkBiometry sonucunun alanlarını (yalnız tür / kod / evet-hayır;
  kişisel veri yok) göster. Zeyd telefonda bakıp PM'e söyleyebilsin.

## 61.2 — Duruma göre doğru mesaj ve yol

- Kullanılabilir → doğrula, aç (şimdiki gibi).
- Uygulamaya izin verilmemiş (biometryNotAvailable / izin yok) → "Villa Takvimim'in Face ID kullanmasına izin verilmemiş.
  Ayarlar'dan açabilirsiniz." + [Ayarlar'ı aç] (uygulamanın ayar sayfası; Görev 58'deki gibi).
- Face ID kurulu değil (not enrolled) → "iPhone'da Face ID kurulu değil. Ayarlar → Face ID ve Parola'dan kurabilirsiniz."
- Biyometri yok ama cihazda parola var (`deviceIsSecure`) → kilit **telefon parolasıyla** çalışsın: `allowDeviceCredential: true`
  (Face ID başarısız olursa da parolaya düşsün). Metin: "Face ID kullanılamıyor; telefon parolanızla açılacak."
- Hiçbiri yoksa → "Bu cihazda ekran kilidi yok, uygulama kilidi açılamaz."
- Uyarı penceresi Görev 58'deki izin kutularıyla aynı stil; tekrar basınca sallanma + titreşim.

## Test (kısa)

Sahte ortamda checkBiometry'nin her durumunu taklit et → doğru metin + düğme ekran görüntüleri. Simülatörde Face ID'yi
"Enrolled" yapıp aç / kapa dene (ios.yml derlemesi yerelde değil, CI'da: kodun derlendiğinden emin ol).

## Bitince

Yerelde commit (PUSH YOK). PROJE_DURUMU: "Görev 61 hazır, push bekliyor". En altta çok kısa özet.
