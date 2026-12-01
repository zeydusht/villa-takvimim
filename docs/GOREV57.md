# GÖREV 57 — ACİL: iOS derlemesi Görev 51'den beri kırık (TestFlight güncellenmiyor)

Görev 51, 52, 53, 54, 55, 56'nın iOS (TestFlight) derlemelerinin HEPSİ başarısız. Son başarılı build Görev 50. Zeyd'in telefonundaki
uygulama Görev 50'de kaldı; 51–56'nın hiçbiri telefonda yok.

Hata (Arşivle adımı, run 46585485809):
```
error: Choose a certificate to revoke. Your account has reached the maximum number of certificates. To create a new one,
you must choose a certificate to revoke.
error: No profiles for 'com.zeydtekin.villatakvim' were found: Xcode couldn't find any iOS App Development provisioning profiles
```
Sebep: `ios.yml` arşivi `CODE_SIGN_STYLE=Automatic` + `-allowProvisioningUpdates` ile alıyor. Her yeni (boş) Mac runner'da Xcode
arşiv için yeni bir **Apple Development** sertifikası üretiyor; sınır doldu. Dağıtım (.p12) sertifikası zaten anahtar zincirinde ama
arşiv geliştirme imzasıyla yapılıyor.

Veritabanına dokunma, deploy etme, canlıya gönderme. Apple anahtarlarını / sertifikaları hiçbir yere yazma.

## 57.1 — Arşivi dağıtım imzasıyla al (bir daha geliştirme sertifikası üretilmesin)

- Arşiv: `CODE_SIGN_STYLE=Manual`, `CODE_SIGN_IDENTITY="Apple Distribution"`, `DEVELOPMENT_TEAM`, `PROVISIONING_PROFILE_SPECIFIER`
  = App Store dağıtım profili. Profili CI'da App Store Connect API (mevcut ASC_* sırları) ile al: bundle id için App Store türünde,
  .p12'deki dağıtım sertifikasını içeren profil varsa indir, yoksa oluştur; `~/Library/MobileDevice/Provisioning Profiles/` altına koy.
  (fastlane `sigh` / `match` kullanma; küçük bir betik `ios/ci/profil-al.sh` ya da Python/JWT yeterli. JWT için ASC_KEY_P8.)
- Profil Push Notifications yeteneğini içermeli (Zeyd App ID'de Push'u açtı). Görev 55'in `App.entitlements` dosyası
  (`aps-environment production`) ve Görev 54'ün belge türleri bu profille imzalanabilmeli; `CODE_SIGN_ENTITLEMENTS = App/App.entitlements`
  ve `APNS_ACIK=true` (PROJE_DURUMU'ndaki Görev 55 Claude Code maddesi) bu görevde yapılsın.
- Dışa aktarma (`ExportOptions.plist`): `signingStyle manual`, `provisioningProfiles` → bundle id: profil adı, `signingCertificate`
  "Apple Distribution". `-allowProvisioningUpdates` arşivden kaldırılsın (dışa aktarmada gerekmiyorsa oradan da).
- `ios/ci/imza-duzelt.sh` (TEKİN'deki İ) aynen çalışmaya devam etmeli.

## 57.2 — Dolmuş geliştirme sertifikalarını temizle (Zeyd 1 Aralık'ta ONAY VERDİ)

App Store Connect API ile hesaptaki **yalnız Apple Development (DEVELOPMENT / IOS_DEVELOPMENT)** türündeki sertifikaları iptal et
(revoke). **Apple Distribution sertifikasına (Secrets'taki .p12, bitiş 27 Kasım 2027) KESİNLİKLE dokunma**; DISTRIBUTION /
IOS_DISTRIBUTION türündeki hiçbir sertifikaya dokunma.
- Tek seferlik, elle tetiklenen iş akışı: `.github/workflows/sertifika-temizle.yml` (`workflow_dispatch`, girdi `sil`: hayir/evet).
- Elle tetiklenebilmesi için bu dosya main'de olmalı: yalnız bu dosyayı `[skip ci]` ile ayrı push et (derleme başlamaz).
- Önce `sil=hayir` (kuru çalıştırma): tür + ad + son kullanma tarihi listesi günlüğe. Listeyi kontrol et: içinde Distribution varsa DUR.
- Liste yalnız Development ise `sil=evet` ile çalıştır, sonra yeniden listeleyip hesapta Development kalmadığını doğrula.
- Sonucu (kaç sertifika iptal edildi) PROJE_DURUMU'na yaz.

## 57.3 — TEK derleme (Zeyd'in isteği: boşuna build yok)

Bütün değişiklikleri (57.1 imzalama, entitlements, APNS_ACIK=true, sw sürümü) yerelde commit et, **main'e TEK push** yap; ara
commit'leri ayrı ayrı push etme (her push bir TestFlight derlemesi başlatır). Yalnız belge değişen commit'lerde `[skip ci]`.
Sertifika temizliği (57.2) bu push'tan ÖNCE yapılsın. Push'tan önce workflow dosyasını `actionlint` ya da en azından YAML
doğrulamasıyla kontrol et, imza betiklerini kuru çalıştır; böylece derleme ilk denemede geçsin.

## Kontrol

- main'e push → iOS (TestFlight) iş akışı yeşil, build TestFlight'a yüklendi. GitHub Actions sonucunu bekle ve doğrula (gh run watch).
- Kırmızıysa hatayı PROJE_DURUMU'na yaz ve dur.

## Bitince

PROJE_DURUMU güncelle. En altta çok kısa özet: build numarası ve "TestFlight'ta Görev 51–56 + bildirim izni var".
