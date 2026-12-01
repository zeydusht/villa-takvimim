# Görev 57: iOS derlemesi dağıtım imzasıyla + sertifika temizliği (1 Aralık 2026)

## Ne değişti

- **İmza elle (Manual):** Arşiv artık Xcode'un otomatik imzasıyla (`-allowProvisioningUpdates`) alınmıyor. Bu imza her yeni Mac'te
  yeni bir "Apple Development" sertifikası üretiyordu ve Apple'ın sınırı doldu. Değişiklikler:
  - `project.pbxproj`, App hedefi, Release: `CODE_SIGN_STYLE = Manual`, `CODE_SIGN_IDENTITY = "Apple Distribution"`,
    `PROVISIONING_PROFILE_SPECIFIER = "VT AppStore CI"`.
  - `CODE_SIGN_ENTITLEMENTS = App/App.entitlements` hem Debug hem Release'te.
  - Ayarlar komut satırında verilmiyor. Verilirse Swift paket hedeflerine de geçer.
- **Profil:** `ios/ci/profil-al.mjs`, App Store Connect API ve ES256 JWT kullanıyor; fastlane yok.
  - Secrets'taki .p12'nin sertifikasını parmak iziyle bulur.
  - Ardından "VT AppStore CI" adlı App Store profilini arar. Profil etkin olmalı, bu sertifikayı içermeli, Push yetkili olmalı ve en az 7 gün daha geçerli olmalı.
  - Uygun profil yoksa yenisini oluşturur ve Mac'te iki profil klasörüne koyar.
  - Profilde Push yoksa açık bir hata verir.
- **Dışa aktarma:** `ExportOptions.plist` artık `signingStyle manual`. `signingCertificate` "Apple Distribution", `provisioningProfiles` için bundle id → "VT AppStore CI".
- **Push yetkisi kontrolü:** Dışa aktarmadan sonra arşivdeki uygulamanın imzasında `aps-environment` aranıyor.
- **İ düzeltmesi:** `ios/ci/imza-duzelt.sh` değişmedi.
- **Bildirimler açık:** `APNS_ACIK=true`. AppDelegate'e cihaz jetonu yönlendirmesi eklendi (`capacitorDidRegisterForRemoteNotifications` / `...Fail...`). Bu yönlendirme olmadan `@capacitor/push-notifications` jeton alamaz.
- **Sertifika temizliği:** `.github/workflows/sertifika-temizle.yml` yalnız elle çalışır (`workflow_dispatch`).
  - Girdi `sil` varsayılan olarak `hayir`: yalnız listeler.
  - `sil=evet` ile yalnız CI'ın ürettiği ("Created via API") DEVELOPMENT ve IOS_DEVELOPMENT sertifikalarını iptal eder.
  - Distribution sertifikalarına ve Zeyd'in kendi adıyla oluşturduğu geliştirme sertifikasına dokunmaz.

## Testler

```bash
node docs/qa/gorev57/asc-test.mjs     # ağsız: JWT biçimi ve imzası, profil seçme kuralları, iptal süzgeci (14 kontrol)
```

- `asc-test.mjs`: 14 kontrolün hepsi geçti.
- Görev 55 bildirim testi, Görev 56 testi (31 kontrol), 53, 54 ve 49 webkit testleri geçti. Görev 55 ve 56 testleri bayrağı artık `true/false` ikisinden de çeviriyor.
- Gerçek API denemesi, derleme yapmadan, iki geçici dalda yapıldı. İki dal da sonra silindi.
  - Sertifika listesi (kuru): 14 sertifika. 11'i "Apple Development: Created via API" (CI), 1'i "Apple Development: Zeyd TEKİN" (bitiş 29 Ekim 2027), 2'si Apple Distribution (bitiş 29 Ekim 2027 ve 27 Kasım 2027; Secrets'taki 27 Kasım olanı). Hiçbiri iptal edilmedi.
  - Profil: dağıtım sertifikası bulundu, "VT AppStore CI" profili oluşturuldu, Push yetkili.
