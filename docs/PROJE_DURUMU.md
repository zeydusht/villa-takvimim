# Villa Takvim — Proje Durumu

_Son güncelleme: 12 Aralık 2026_

**Şu an (12 Aralık, Görev 66): App Store sayfası 1.0.0 API ile dolduruldu (build 299 bağlı, incelemeye GÖNDERİLMEDİ); elle kalan: Uygulama Gizliliği etiketleri + AB tacir beyanı. App Store işleri: Actions → "App Store yönetimi" (durum / hazirla, ios/ci/appstore.mjs). 66.3 + 66.4 "toplu-build" dalında, Görev 67'de main'e. Build 299 dış teste gönderildi → Apple TestFlight incelemesi bekleniyor (WAITING_FOR_BETA_REVIEW). Herkese açık link: https://testflight.apple.com/join/cMbPZ65k (onaydan sonra çalışır). Canlı site 11 Aralık'ta yayınlandı (main → canli, gizlilik güncel). Görev 65 sunucu kuralı (bakıcı silemez) veritabanında uygulandı. TestFlight işleri: Actions → "TestFlight yönetimi" (mod durum / hazirla / gonder, ios/ci/testflight.mjs); inceleme telefonu gizli anahtar ILETISIM_TEL.**

## Ne bu?
Villa Takvim'in (villatakvim.netlify.app) iPhone/Android uygulaması. App adı: **Villa Takvimim**.
Repo: github.com/zeydusht/villa-takvimim (public; Claude GitHub App kurulu).
Site kodu **baştan yazılmadı**; Capacitor ile aynı HTML bir app kabuğuna sarıldı.
Veritabanı aynı: Supabase "VillaTakvim Project" (qmfyqixilkvcvidigngt).

## Klasörler
- `www/` → uygulamanın kendisi (siteyle aynı dosyalar). Canlı site bu klasörü yayınlar: yayınla (Cloudflare, docs/YAYIN.md). `netlify-yonlendirme/` → eski Netlify adresi için yalnız 301.
  - `www/native.js` → YENİ. Sadece app içinde çalışır, sitede hiçbir şey yapmaz:
    dış linkler (WhatsApp, gizlilik vb.) app içinde açılır, üst durum çubuğu rengi ekrana göre değişir, Android geri tuşu.
- `ios/` → iPhone projesi (Xcode). Bundle ID: `com.zeydtekin.villatakvim`
- `android/` → Android projesi
- `assets/` → ikon ve açılış ekranı kaynak görselleri (`npx capacitor-assets generate` ile yeniden üretilir)
- `.github/workflows/` → bulutta derleme
  - `android.yml` → her gönderimde deneme APK'sı (Actions sekmesinden indirilir)
  - `ios.yml` → her gönderimde iPhone derlemesi; Apple anahtarları ekliyse TestFlight'a yükler

## Siteye göre değişenler
1. `index.html` → `native.js` yükleniyor; app içinde bildirim ayarında "bir sonraki sürümde" yazıyor
2. `dil.js` → bu yazının İngilizcesi eklendi

## Kod değişince
`www/` içinde düzenle → `npx cap sync` → GitHub'a gönder → derlemeler kendiliğinden başlar.

## Bekleyenler (Zeyd'den)
- [x] GitHub repo açıldı, kod gönderildi; Android APK ve iOS derleme kontrolü başarılı (7 Kasım)
- [x] App Store Connect'te uygulama kaydı (bundle ID: com.zeydtekin.villatakvim) — 28 Kasım: build 278 yüklendi, demek ki kayıt var
      (sayfaya bakılmadı).
- [x] App Store Connect API anahtarı (Admin) + Team ID → GitHub repo Secrets:
      `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`
      28 Kasım: dört sır eklendi; Admin rollü anahtar T7Q3ZFT98L. İlk anahtar (24XGL5ZG5Y) Admin değildi, kullanılmıyor.
- [x] Dağıtım sertifikası (.p12) → Secrets `IOS_DIST_P12` (base64) + `IOS_DIST_P12_SIFRE` (28 Kasım). Windows'ta openssl ile
      CSR → Apple Distribution (bitiş 27 Kasım 2027) → .p12. Dosyalar repo DIŞINDA: `C:\Users\zeydt\Downloads\vt-sertifika\`
      (gizli anahtar + şifre; silinmemeli, paylaşılmamalı). Şifre dosyasında Windows satır sonu (\r) olmamalı, yoksa Mac
      "passphrase not correct" der.
- [x] Görev 49: `ANTHROPIC_API_KEY` Supabase → Edge Functions → Secrets'a eklendi (Zeyd, 30 Kasım; Claude Code görmedi / doğrulamadı).
- [x] Görev 49: `rezervasyon-oku` PM tarafından deploy edildi (30 Kasım, v2, verify_jwt açık; oturumsuz istek 401 veriyor).
      Önce deploy yokken uygulama "İnternet bağlantısı gerekiyor" diyordu (CORS'suz 404 → TypeError) — Görev 50.1 bunu düzeltiyor.
      Gerçek modelle deneme: Zeyd uygulamadan deneyecek; sorun olursa Supabase → Edge Functions → rezervasyon-oku → Logs.
- [x] Görev 50: belge hata metni + rehberde gri alana dokunuş sessizce ölüyor (docs/GOREV50.md) — yapıldı, canlıya gönderilmedi.
- [ ] Görev 50: Zeyd iPhone'da (TestFlight) tanıtımı ve "Belgeden doldur"u bir kez denesin: gri alana dokununca rehber kapanıp
      altta "Rehber kapandı…" yazmalı; vurgulanan yere dokununca bir sonraki adıma geçmeli.
- [x] Görev 51: videodaki ekran / dokunuş sorunları (docs/GOREV51.md) — yapıldı, canlıya gönderilmedi.
- [ ] Görev 51: Zeyd iPhone'da (TestFlight) denesin: Sıradaki / Yeni rezervasyon penceresi aşağı kaydırılınca başlık ve "Kapat" saatin
      altında kalmalı; 30 Kasım gibi ay sonu girişte sonraki aya geçip çıkışı seçebilmeli; akıcılık göstergesinde Fotoğraflar'dan
      dönünce dev sayı çıkmamalı. Titreşim: ekran kaydı alırken iPhone titreşimleri susturuyor olabilir, kayıt DIŞINDA denenmeli
      (kodda titreşimler yerinde, bildirim kartlarına da eklendi).
- [x] Görev 52: Belgeden doldur doğru okusun, galeri doğrudan açılsın, çakışmaya çözüm (docs/GOREV52.md) — yapıldı, canlıya gönderilmedi.
- [x] Görev 52 (PM, 1 Aralık): rezervasyon-oku v3 deploy edildi (açılış testi: anon JWT → 401 'Oturum bulunamadı', fonksiyon çalışıyor). Önceki not: YENİDEN DEPLOY edilmeli (Sonnet 5.5, 1000 token, yeni alanlar: villa_adi, gece, gecelik_fiyat,
      konaklama_tutari, ek_ucretler, depozito, platformdan_gelecek, kalan_odeme_tarihi, yil_yazili). Deploy edilene kadar uygulama eski
      alanlarla da çalışır (yeni alanlar boş gelir). Claude Code deploy etmedi.
- [x] Görev 56: belge seçenekleri hep açık + çıkan misafirin depozitosu villa sayfasında (docs/GOREV56.md) — yapıldı, canlıya gönderilmedi.
- [x] Görev 57: iOS derlemesi düzeldi (docs/GOREV57.md) — arşiv dağıtım imzasıyla, build 293 TestFlight'a yüklendi (1 Aralık).
- [x] Görev Demo2 (docs/GOREV_DEMO2.md): demo villaları Kalkan / Kaş, tek depozito sorusu, örnek belgeyle "Belgeden rezervasyon
      ekle" (yapay zekâya istek yok); uygulamada da: Sıradaki kartı en üstte koyu yeşil, listede ilk 3; bilgisayarda açılış da ortadaki
      telefon boyutlu sütunda. Zeyd'in onayıyla main'e push edildi (3 Aralık) → TestFlight build 295; iOS, Android, Pages yeşil;
      canlı linkte demo2 (132) ve açılış testleri geçti. Link: https://zeydusht.github.io/villa-takvimim/?demo=1
- [x] Görev Demo (docs/GOREV_DEMO.md): `?demo=1` → girişsiz demo, 4 fotoğraflı örnek villa, bellekte veri. Zeyd'in onayıyla main'e
      push edildi (2 Aralık); canlı linkte telefon ve bilgisayar boyutunda denendi (giriş yok, 4 villa, Supabase'e 0 istek).
      Link: https://zeydusht.github.io/villa-takvimim/?demo=1
- [x] Görev 58 (docs/GOREV58.md, 58.1–58.4): kamera izni önce bizim kısa sorumuzla, reddedilince yol gösteren kutu; galeri izinsiz
      (PHPicker); bildirim kartı kaydetle aynı anda; Takvim'deki "Belgeden rezervasyon ekle" kartı kalktı. Zeyd'in onayıyla main'e push
      edildi (2 Aralık) → TestFlight build 294 (iOS, Android, Pages yeşil; CI'da kamera-yama "yamalandı"). Zeyd iPhone'da
      `docs/qa/gorev58/README.md` sonundaki adımları dener.
- [x] Görev 57.2 — PM 1 Aralık'ta çalıştırdı (Zeyd onayıyla, run 46683111854): 11 "Created via API" Apple Development iptal edildi; Zeyd'in kendi Development'ı ve 2 Distribution'a dokunulmadı. Eski not: GitHub → Actions → "Sertifika temizle (Apple Development)" → Run workflow → sil = evet.
      Claude Code yalnız KURU listeledi (Zeyd'in mesajı: "iptali sen çalıştırma"). Liste (1 Aralık): toplam 14; 11 × "Apple Development:
      Created via API" (CI'ın ürettiği, bitiş 27–30 Kasım 2027) iptal edilecek; "Apple Development: Zeyd TEKİN" (bitiş 29 Ekim 2027) ve
      2 × "Apple Distribution: Zeyd TEKİN" (bitiş 29 Ekim 2027 ve 27 Kasım 2027 = Secrets'taki) DOKUNULMAZ. Derleme bu temizliği
      beklemiyor (artık geliştirme sertifikası üretmiyor); temizlik yalnız hesabı toparlamak için. Sonra yeniden kuru çalıştırıp
      "iptal edilebilir: 0" görülmeli.
- [ ] Görev 56 — Zeyd iPhone'da (TestFlight build 293 ve sonrası): "Belgeden doldur"da "Galeriden seç" galeriyi, "Fotoğraf çek" kamerayı,
      "Dosya (PDF)" Dosyalar'ı arada menü OLMADAN açıyor mu. Webde (Safari) "Galeriden seç" Safari'nin kendi menüsünü gösterebilir: bunu
      web sayfası engelleyemez (kamera ve PDF webde de doğrudan). Çıkan misafirin depozito kartı: villa sayfasında Sıradaki'nin üstünde.
- [x] Görev 55 SQL (PM, 1 Aralık, Zeyd onayıyla): cihaz_token + RPC'ler + bildirim_kuyrugu_tum uygulandı, geri alınan işlemde denendi. "bildirim" function'ı HENÜZ deploy edilmedi (APNs anahtarı gelince PM deploy edip deneyecek).
- [ ] Görev 52 veritabanı önerisi (UYGULANMADI, PM + Zeyd onayıyla): şimdilik "platformdan gelecek", "girişte alınacak (tarih)" ve
      ek ücretlerin adları rezervasyonun NOT alanına yazılıyor (ek ücretlerin toplamı mevcut `ek_ucret` sütununa). Ayrı saklamak için:
      `alter table rezervasyon_mali add column ek_ucretler jsonb, add column platformdan_gelecek numeric, add column kalan_odeme_tarihi date;`
      (RLS mevcut rezervasyon_mali kurallarıyla aynı; veri.js okuma / yazma + bakıcı görünümü ayrıca yapılmalı.)
- [ ] Görev 52: Zeyd iPhone'da (TestFlight) "Belgeden doldur → Galeriden seç"in galeriyi DOĞRUDAN açtığını, "Dosya (PDF)"nin
      Dosyalar'ı açtığını ve Villasepeti formunun (deploy sonrası) doğru okunduğunu denesin.
- [x] Görev 53: ana ekrandan "Belgeden rezervasyon ekle" (docs/GOREV53.md) — yapıldı, canlıya gönderilmedi. Gerçek okuma için
      Görev 52'deki rezervasyon-oku deploy'u gerekir (villa_adi alanı).
- [x] Görev 54: "Paylaş → Villa Takvimim" (docs/GOREV54.md) — 54.1 (uzantısız yol) ve 54.3 (Android ACTION_VIEW) yapıldı; 54.2 bekliyor.
- [ ] Görev 54 DOĞRULAMA (Zeyd, TestFlight): WhatsApp'ta bir PDF'e / ekran görüntüsüne uzun bas → Paylaş: listede "Villa Takvimim"
      görünüyor mu? Görünüyorsa dokun → uygulama açılır, "Bu rezervasyon mu?" gelir (uygulama kapalıyken ve açıkken ayrı dene).
      Windows'ta simülatör olmadığı için Claude Code bunu denemedi (sahte Capacitor testi geçti: docs/qa/gorev54).
- [ ] Görev 54.2 (YALNIZ yukarıdaki denemede Villa Takvimim listede ÇIKMAZSA ya da WhatsApp'tan düz METİN paylaşmak istenirse):
      Paylaşım uzantısı (Share Extension) gerekir. Zeyd'in Apple Developer'da yapacakları (PM adım adım anlatacak):
      1) Identifiers → App Groups → yeni grup `group.com.zeydtekin.villatakvim`.
      2) Identifiers → `com.zeydtekin.villatakvim` → App Groups yeteneğini aç, bu grubu seç.
      3) Identifiers → yeni App ID `com.zeydtekin.villatakvim.paylas` (App Groups açık, aynı grup).
      4) Görev 57'den beri CI ELLE imzalıyor (Manual; profil `ios/ci/profil-al.mjs` ile API'den). Uzantı için o betiğe ikinci bundle
         id + profil (ör. "VT AppStore CI Paylas"), uzantı hedefine Manual imza ayarları, ExportOptions'a uzantı profili ve
         imza-duzelt.sh'nin uzantıyı da (PlugIns/*.appex) yeniden imzalaması Claude Code'un işi (o zaman yapılacak).
- [x] ÇÖZÜLDÜ (Görev 57, build 293): Zeyd'in sertifika iptal etmesine gerek kalmadan derleme düzeldi. Eski not: 1 Aralık'tan beri TestFlight derlemesi İMZADA düşüyor: "Your account has reached the maximum
      number of certificates … No profiles for 'com.zeydtekin.villatakvim' were found" (Görev 52 / 53 / 54 build'leri; Görev 51 build'i
      GitHub'ın Mac sunucusu bulunamadığı için hiç başlamadı). Kod hatası değil: CI otomatik imzada her derlemede yeni bir "Apple
      Development" sertifikası oluşturuyor, sınır doldu (IOS_YAYIN_DERSLERI §2). Çözüm: developer.apple.com → Certificates → eski
      "Apple Development" sertifikalarını (Created via API / Xcode Cloud) iptal et (Revoke). "Apple Distribution" (bitiş 27 Kasım 2027,
      Secrets'taki .p12) SİLİNMEMELİ. Sonra GitHub → Actions → son "iOS (TestFlight)" çalışmasında "Re-run" (ya da yeni bir push).
      Kalıcı çözüm önerisi (PM ile): arşivi de dağıtım sertifikasıyla imzalatmak (geliştirme sertifikası hiç oluşmasın) — ios.yml
      değişikliği, her deneme bir build olduğu için Claude Code kendi başına denemedi.
- [x] Görev 55: gerçek iPhone bildirimleri (docs/GOREV55.md) — kod hazır (uygulama, SQL dosyası, gönderici), DEVREYE ALINMADI.
- [x] Görev 55 — Zeyd (1 Aralık): Push açık, APNs anahtarı + APNS_* sırları Supabase'te. Eski not (Apple Developer; PM adım adım anlatacak):
      1) Keys → "+" → "Apple Push Notifications service (APNs)" yetkili yeni anahtar → .p8 indir (bir kez inebilir) + Key ID'yi not et.
      2) Identifiers → `com.zeydtekin.villatakvim` → Push Notifications yeteneğini aç (sertifika oluşturmaya gerek yok; .p8 kullanılıyor).
      3) Supabase → Edge Functions → Secrets: `APNS_KEY_P8` (.p8 dosyasının tüm içeriği), `APNS_KEY_ID`, `APNS_TEAM_ID` (= APPLE_TEAM_ID),
         `APNS_BUNDLE_ID` = com.zeydtekin.villatakvim. Anahtar hiçbir yere (sohbet, repo) yazılmaz.
      Provisioning (Görev 57): CI elle imzalıyor; "VT AppStore CI" profili API ile alınır ve Push yetkisi denetlenir (build 293'te var).
- [x] Görev 55 — PM (1 Aralık): SQL uygulandı, bildirim v6 deploy edildi. Eski not: (a) `docs/VERITABANI_GOREV55.sql`'i Zeyd'in onayıyla uygula (cihaz_token + RLS + cihaz_token_kaydet / _sil +
      bildirim_kuyrugu_tum; Görev 40 kuyruğuna dokunmaz). (b) `bildirim` function'ını deploy et (index.ts + yeni apns.ts; SQL yoksa eski
      kuyruğa, APNS_* yoksa yalnız Web Push'a döner — önce deploy edilse de bir şey bozulmaz).
- [x] Görev 55 — Claude Code (Görev 57'de yapıldı, build 293): project.pbxproj'a `CODE_SIGN_ENTITLEMENTS = App/App.entitlements` (Debug + Release;
      dosya hazır, aps-environment production) + index.html `APNS_ACIK=true` + sw sürümü; push → TestFlight. Ayrıca AppDelegate'e
      APNs jeton yönlendirmesi eklendi (eksikti; @capacitor/push-notifications jetonu bununla alır). Gerçek bildirim için hâlâ:
      APNs .p8 anahtarı Supabase'e (Zeyd) + `bildirim` function deploy (PM).
- [x] Görev 55 — gerçek deneme (1 Aralık 22:45): Zeyd'in iPhone jetonu cihaz_token'da; PM bildirim_anlik ile deneme gönderdi, APNs gonderilen=1, hata yok. Eski not: (PM + Zeyd, TestFlight, yukarıdakilerden sonra): 1) Uygulamada bir rezervasyon kaydet → "Misafir
      gelmeden 1 saat önce haber verelim mi?" → Bildirimleri aç → iOS izni. 2) PM: Supabase'te cihaz_token'da Zeyd'in satırı var mı.
      3) PM: bugün 15:00 için giriş tarihi bugün olan, yerleştirilmemiş bir deneme rezervasyonu (ya da bildirim_anlik'e bir satır) +
      `bildirim` function'ını elle çalıştır → yanıtta `apns.gonderilen: 1`. 4) Zeyd: telefon kilitliyken bildirim geliyor mu, dokununca
      o rezervasyon açılıyor mu; uygulama açıkken altta bildirim kartı çıkıyor mu. 5) Hesap → Bildirimler kapat → cihaz_token satırı silinmeli.
- [x] Görev 59 (docs/GOREV59.md): belgeden doldurma eşleşen kaydı gerçekten günceller, ücretler doğru satırda, platform rezervasyon no.,
      kaydetmeden çıkma sorusu, paylaşım rehberi, Sıradaki eski görünüm, "Yerleşti" yalnız onayla — yapıldı; 6 Aralık'ta Görev 60 ile tek
      push (main → TestFlight).
- [x] Görev 59 — PM (6 Aralık): `docs/VERITABANI_GOREV59.sql` uygulandı (rezervasyonlar.platform_kodu, rezervasyon_mali.ek_ucret_ad).
- [x] Görev 59 — PM (6 Aralık): `rezervasyon-oku` yeniden deploy edildi (oku.ts: not alanına yalnız gerçek not; kod, ücret, tarih, kişi
      sayısı yazılmaz).
- [x] Görev 60 (docs/GOREV60.md): bildirime dokununca tek ekranda giriş / çıkış onayı (ödeme + depozito), aylık rapor bildirimi,
      "Yalnız önemli olanlar" bildirim düzeyi — yapıldı; 6 Aralık'ta Görev 59 ile tek push (main → TestFlight).
- [x] Görev 60 — PM (6 Aralık): `docs/VERITABANI_GOREV60.sql` uygulandı; dosyanın sonundaki begin … rollback deneme bloğu geçti.
      (Yeni bildirim metinleri ve saatleri, profiller.bildirim_duzeyi, bakici_depozito_yaz, bildirim_anlik'e eylem sütunları,
      tr_cikis_bildir, bildirim_kuyrugu_tum dönüşüne eylem / ay.)
- [x] Görev 60 — PM (6 Aralık): `bildirim` function yeniden deploy edildi (APNs gövdesinde eylem / ay).
- [x] Görev 60 — PM (6 Aralık): bildirim zamanlayıcısı "5,35 * * * *" (her saatin 5. ve 35. dakikası). Saat blokları buna uyuyor:
      09:05 sabah, 10:05 ayın 1'i rapor, 10:35 "X çıktı mı?", 15:05 "1 saat içinde gelecek", 18:05 "yerleştirildi mi?"; aynı saatin
      ikinci çalışması aynı bildirimi tekrar göndermez (anahtar + bildirim_gonderim).
- [x] Görev 59 + 60 tek push ile main'e gönderildi (6 Aralık) → TestFlight build 296; Actions üçü de yeşil. Canlıya (canli) gönderilmedi; Zeyd söyleyince.
- [ ] Görev 61 (docs/GOREV61.md): Face ID kilidi durumları + izin kapalıysa Ayarlar'a yol — yapıldı, yerelde commit; Görev 61 hazır,
      push bekliyor (PM bir sonraki toplu derlemede gönderecek). Veritabanı / deploy yok.
- [ ] Görev 61 — Zeyd iPhone'da (yeni build gelince) denesin: Hesap → Güvenlik → kilit anahtarı → "Face ID izni kapalı" kutusu →
      [Ayarlar'ı aç] → Face ID'yi aç → uygulamaya dön: Face ID sorulmalı, kilit kendiliğinden açılmalı. Olmazsa Hesap → Gelişmiş →
      "Face ID durumu" satırındaki yazıyı PM'e söylesin.
- [ ] Görev 62 (docs/GOREV62.md): gerçek paylaşım uzantısı (Share Extension) + rehberin yeri — yapıldı, yerelde commit; 61 + 62 + 63 tek push.
      Apple tarafı Zeyd'de hazır: App Group group.com.zeydtekin.villatakvim, App ID com.zeydtekin.villatakvim.paylas (gruba bağlı), ana App ID
      de gruba bağlı (Push açık). CI ilk derlemede iki dağıtım profilini (uygulama + uzantı) App Group'lu yeniden üretir.
- [ ] Görev 62 — Zeyd iPhone'da (yeni build gelince) denesin: WhatsApp'ta bir rezervasyon PDF'ine dokunup açın → sağ alttaki Paylaş →
      uygulama sırasında Villa Takvimim → uygulama açılmalı ve onay kartı gelmeli. Listede yoksa sola kaydırıp Diğer (•••) → Düzenle → +.
- [ ] Görev 63 (docs/GOREV63.md): bilinen belgeler (Villasepeti rezervasyon formu) telefonda yapay zekâsız okunur; emin değilse o belge
      için izin sorulur, izinle Claude okur. Hesap → Gizlilik → "Telefonda okunamayan belgeler" (Her seferinde sor / Sormadan gönder /
      Hiç gönderme). Yapıldı, yerelde commit; 61 + 62 + 63 tek push. Yeni şablon (Airbnb, Booking…) eklemek: docs/okuyucu-sablonlari.md.
- [ ] Görev 63 — Zeyd iPhone'da (yeni build gelince) denesin: bir Villasepeti rezervasyon formu PDF'ini (ya da ekran görüntüsünü) WhatsApp →
      Paylaş → Villa Takvimim ile gönderin → form dolmalı, yeşil şeritte "Telefonda okundu · bilgileriniz dışarı gönderilmedi" yazmalı.
      Başka bir belge (ör. Airbnb) gönderince "Telefonda okunamadı … gönderilsin mi?" sorusu çıkmalı.
- [x] Görev 61 + 62 + 63 tek push ile main'e gönderildi (6 Aralık) → TestFlight build 297; Actions üçü de yeşil. Canlıya (canli) gönderilmedi; Zeyd söyleyince.
- [ ] DİKKAT: Artık main'e her push TestFlight'a yeni build yükler. Yalnız belge değişikliklerinde commit'e `[skip ci]` ekle.
- [ ] Nisan 2027'den önce: Apple, yüklemelerde iOS 27 SDK (Xcode 27) isteyecek (uyarı 90725). ios.yml `latest-stable` kullanıyor;
      Xcode 27 runner'a gelince kendiliğinden geçer, Mart 2027'de kontrol et.
- [ ] Veritabanı Adım C: canlı site (villatakvim.netlify.app) yeni sürüme geçirildikten SONRA Claude
      sohbetten yapacak. Önce yapılırsa canlı sitede fotoğraf yükleme çalışmaz.
      **Not (14 Kasım): Netlify güncellendi, artık yapılabilir — Claude yapacak.**
      Not (14 Kasım, GOREV11 madde 11.10'daki bilgiye göre — sohbetteki Claude): "eski klasörsüz yola yükleme kapandı
      (galeri_yukleyebilir: else → yalnız yönetici). Eski dosyalar okunmaya devam ediyor." Claude Code veritabanına bakmadı,
      bunu doğrulamadı; kutu, Zeyd veya sohbetteki Claude doğrulayınca işaretlenmeli.

## İnceleme raporu (7 Kasım)
Bulgular ve öncelik sırası claude.ai'daki "Villa Takvimim — Uygulama İnceleme Raporu" dokümanında.

## Test linki
https://zeydusht.github.io/villa-takvimim/ — GitHub Pages, main'e her gönderimde güncellenir.
Gerçek veritabanına bağlı. Canlı site (villatakvim.netlify.app) de 14 Kasım'dan beri yeni sürümde.

## Yön ve kararlar (Zeyd, 7 Kasım)
- **14 Kasım: Netlify yeni sürümde; her görevden sonra deploy edilir** (`npx netlify-cli deploy --prod --dir www`). Görev 46'dan sonra: yayınla (Cloudflare, docs/YAYIN.md).
  Misafir paylaşım linkleri villatakvim.netlify.app'e gidiyor, site her zaman GitHub ile aynı tutulur.
  Proje klasörü villatakvim sitesine bağlı (`.netlify/`, GitHub'a gönderilmez). Canlıda sw.js sürümü kontrol edilir.
  Hedef yine **uygulama**: istenen sürüme getirip **TestFlight**'a atmak.
- **Çalışma felsefesi:** Sürekli iterasyon. Her turda ekranlara ilk kez kullanan biri gözüyle bakılır:
  ne eklenebilir, ne daha iyi olur, ne kötü görünüyor, ne karmaşık, ne kullanışsız, ne okunmuyor.
  Claude (ürün yöneticisi) bunları bulur ve Claude Code'a net mesaj yazar; Zeyd yapıştırır; Claude
  GitHub'dan çekip test eder, ekran görüntüsü gösterir; tekrar. Tarz: sade, net, "uçak güvenlik kartı"
  gibi tek bakışta anlaşılır; yazılar kalınlaştırılmaz, tıklanabilir öğeler çerçeveli.

## SIRADAKİ ADIMLAR
1. **Sürekli UX iterasyonu (ŞU ANKİ İŞ).** Yukarıdaki felsefe: ekranları ilk kez kullanan gözüyle gez,
   karmaşık / kullanışsız / okunmayan yerleri bul, Claude Code mesajı yaz, test et, tekrarla.
2. Fotoğrafsız villada "Drive'dan al"a ulaşılamıyor → düzeltme mesajı yazılmıştı, yapıldı mı kontrol et.
3. Bakıcı para bilgisini veritabanında kapatma (plan Zeyd'in onayına sunulacak).
4. **TestFlight — SADECE Zeyd "hazırız" deyince.** Uygulama bitmeden kurulmayacak.
   Kurulum notu: App Store Connect'te uygulama kaydı (bundle ID com.zeydtekin.villatakvim,
   ad "Villa Takvimim"), App Store Connect API anahtarı (Admin) + Team ID → GitHub repo Secrets
   (APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8). ios.yml anahtar ekliyse otomatik yükler.
   Zeyd'e İngilizce menü adlarıyla adım adım anlat (konsol İngilizce).

## Çalışma şekli
Claude (sohbette) ürün yöneticisi: `docs/GOREVLER.md`'den bir bölüm seçip Claude Code'a mesaj yazar.
Zeyd mesajı Claude Code'a yapıştırır (yerel klasör: İndirilenler\Villa Takvimim). Claude Code
uygular, GitHub'a gönderir ve durur. Zeyd "bitti" der; Claude GitHub'dan çekip sahte veriyle
telefon boyutunda test eder, önce/sonra gösterir, sonraki bölümün mesajını yazar.

## İlerleme (GOREVLER.md)
- [x] 1. bölüm — app katmanı (1.6 bildirimler hariç) · test edildi
- [x] 2. bölüm — hatalar · test edildi. Karar: bakıcı sadece "girişte alınacak" kalan tutarı görür;
      bakıcının eklediği rezervasyonun tutarı gecelik fiyatlardan otomatik hesaplanır.
- [x] 3. bölüm — görsel tasarım · test edildi (rezervasyon detayı belirgin iyileşti; ana ekran
      düzeni 4. bölümde)
- [x] 4. bölüm — ekran düzeni · test edildi (kompakt kartlar, alt sekme barı, Pt-Pz, baş harfler)
- [x] Zeyd'in isteği (7 Kasım, yapıldı ve test edildi): yazılar kalın değil, butonların ÇERÇEVESİ belirgin olsun. Tıklanabilir
      kart/satır/butonlar 2px koyu (#5F6A64) çerçeve, basınca yeşil çerçeve + açık yeşil zemin +
      hafif küçülme (banka uygulaması netliği). Claude Code'a gönderildi.
- [x] Villa ekranı boş durumu · test edildi. Düzeltme Claude Code'a gönderildi: kurulum kartı
      rezervasyonu olan villada kapalı tek satır + takvimin altına; "+ Rezervasyon" butonu tek satır.
      (Eski not:: kurulum kartı (fiyat · fotoğraf ·
      bilgiler · paylaş), hızlı işlem butonları, ay özeti kutuları, takvim iyileştirmeleri,
      "boş günleri WhatsApp'tan paylaş". Mesajı sohbette yazıldı.)
- [ ] 5. bölüm — küçük kazanımlar
- [ ] 1.6 — telefon bildirimleri (Firebase/Apple anahtarı gerekecek)
- [x] Fiyat girme yeniden tasarımı · test edildi: sarı "fiyat modu" kalkar, ayrı "Fiyatlar"
      ekranı, "Aylar" (12 ay listesi, aya dokun → tüm aya fiyat, hafta sonu ayrı fiyat, çoklu ay seçimi)
      ve "Günler" (takvimde gün seç → fiyat gir) sekmeleri, son kullanılan fiyatlar, "Geri al".
- [x] Fotoğraflar ekranı · test edildi: villa ekranında ilk 3 foto + "+X", ayrı Fotoğraflar
      ekranı (3'lü ızgara, kapak etiketi, basılı tut-sürükle sıralama, çoklu seçip silme, tam ekran
      görüntüleme + kapak yap). Bakıcı silemez/sıralayamaz.
- [x] Drive'dan fotoğraf alma · TAMAM (arayüz test edildi, sahte klasörle). GOOGLE_API_KEY Zeyd tarafından eklendi.
      Açık: fotoğrafsız villada Drive'a ulaşılamıyordu → düzeltme Claude Code'a gönderildi. Zeyd gerçek
      klasörle denedi: ÇALIŞIYOR (7 Kasım). · sunucu fonksiyonu yazıldı: supabase/functions/drive-aktar/index.ts
      SUPABASE'E YÜKLENDİ (7 Kasım, Claude, Zeyd onayıyla; verify_jwt açık).
      Zeyd: Google Cloud'da API anahtarı + Supabase'de GOOGLE_API_KEY sırrı. Arayüz Claude Code'a gönderildi.
      (Eski not: Plan: kullanıcı
      herkese açık Drive klasör linkini yapıştırır → Supabase edge function (girişli + villaya erişim
      kontrolü, Google API anahtarı sır olarak) klasördeki görselleri listeler ve indirmeyi aracılık
      eder → istemci mevcut küçültme akışıyla (fotoHazirla) yükler, ilerleme gösterir, üst sınır ~60.
      Zeyd'in Google Cloud'da Drive API anahtarı oluşturması gerekecek (adım adım anlatılacak).)
- [x] Villa silme güvenliği · test edildi: buton Villa bilgileri altına, adı yazarak onay,
      "Geri al", Hesap → Silinen villalar (30 gün). Veritabanı: villalar.silindi_tarih sütunu EKLENDİ
      (7 Kasım, Zeyd onayıyla). 30 gün sonra kalıcı silmeyi uygulama yapar (sahip açınca).
      Not: canlı Netlify sitesi eski sürüm, bu alanı bilmiyor.
- [x] Gelir & gider sadeleştirme + kalıcı alt menü · test edildi: tek net kazanç kartı +
      açıklama, 3 etiketli satır (Alınan / Alınacak / Giderler), 12 aylık SVG çubuk grafik, rezervasyon
      satırlarında Ödendi/Kısmen/Ödenmedi/Tutar girilmedi etiketleri, ortalama gecelik fiyat hesabı
      düzeltmesi (500 ₺ hatası), yeşil seçici. Alt menü iç ekranlarda da kalır (Villalar seçili).
- [x] Gelir & gider hızlı ekleme · test edildi: satırlarda "+" butonları, hazır gider düğmeleri
      (Temizlik, Havuz bakımı…), son tutar önerisi, kaybolan başlık. KONTROL: Zeyd'in ekranında Villa
      Salta 2026 her şey 0 ₺ görünüyordu (önce 5.000/30.000/1.000 vardı) — hata olabilir, test et.
- [ ] Küçük düzeltmeler (mesajı yazıldı): alt menünün arkasından içerik/grafik çubuğu görünüyor
      (menü zemini opak + üstte olsun); kurulum kartındaki "Gizle" 24px, 44px olsun.
- [x] GOREVLER.md 6. bölüm — "ilk kez kullanan anlasın" (11 madde: Takvim sekmesi boş, tek terim
      "Kalan ödeme", rezervasyon adım şeridi, sade form, ödeme paneli, Türkçe tarih, Hesap düzeni,
      karşılama kartı…) · Claude Code'a gönderilecek
- [x] Veritabanı güvenlik düzeltmeleri — 1. bölüm (Claude, 7 Kasım).
      Fotoğraflar artık <villa id>/f/ klasörüne yükleniyor.
- [x] Bakıcı para bilgisi veritabanında da kapatıldı (Claude, 7 Kasım).
      Bakıcı kalan tutarı bakici_kalanlar fonksiyonundan alır; tutarı sunucu hesaplar; bakıcı sadece kendi giderlerini görür.
- [ ] SIRADAKİ: Claude bakıcı hesabıyla test edecek, sonra 5. bölüm küçük kazanımlar.
- [x] Görev 7 — İlk kullanım turu 2 (docs/GOREV7.md, 16 madde) · Claude Code yaptı, sahte veriyle test edildi.
      Takvim sekmesi Bugün/7 gün/30 gün + "Şu an konaklayan"; "gelir" sadece alınan para ("Bu ayın rezervasyonları");
      yazılar kalın değil; yazı alanları çerçeveli kutu, etiketler normal yazı; sayı alanlarında örnek yazı yok;
      özellik düğmeleri ve misafir satırları çerçeveli; "Seç" → "Birden fazla (ay) seç" butonu; kesilen yazılar düzeldi;
      "Fiyat girilmedi" gri; yüzde "%53"; doluluk ilk rezervasyondan; rezervasyon detayında "Ödeme al" en üstte,
      ön ödeme "… eksik / ✓ alındı"; Ödeme al panelinde Toplam·Alınan·Kalan kutuları, "Ön ödeme kalanı" düğmesi,
      alınan ödemeyi düzenleme; tekrar eden butonlar kalktı; boş villada boş kutular, "—" ve hafta sonu gölgesi yok;
      "3 misafir", "Şu an konaklıyor · çıkış …", ana ekran hatırlatması "Çıkış 9 Kasım · … alınacak", avatar "Villa"yı atlar.
      Kalan: GOREV7 "Sonra" listesi (Zeyd seçecek).
- [x] Görev 8 — para hesabı, kurulum rehberi, gezinme (docs/GOREV8.md, 19 madde) · Claude Code yaptı (8 Kasım),
      sahte veriyle test edildi.
      - Para: tek kural (konaklama ücreti = geceler + kısa konaklama; depozito ayrı, gelir değil; toplam = ikisi;
        kalan = toplam − alınan). "Ön ödeme" ve "İndirim" kalktı; tek kavram "Kapora" (villada "Önerilen kapora %").
        Eski kayıtlar açılışta taşınır: indirim tutardan düşülür; tarihli "depozito alındı" → "depozito" notlu ödeme.
      - Rezervasyon formunun en üstünde ücret kartı + "Fiyatı mesajla gönder"; kapora + canlı "Kalan ödeme".
      - Detay sade ("12.000 ₺ alınacak" / "✓ Ödemenin tamamı alındı"); "Alınan ödemeyi gir"; kalan depozito dahil.
      - Çıkışta depozito iadesi kartı (İade ettim / Bir kısmını kestim / Hiç iade etmedim); kesilen gelir sayılır;
        Takvim'de "Depozito iadesi bekliyor". Gelir & gider yeni kurala uydu.
      - Kurulum sihirbazı (6 adım, tam ekran, kaldığı yerden devam), villa bilgilerinde "Fiyat ve iletişim" üstte,
        özelliklere emoji (www/ozellik.js, misafir sayfası da kullanır), 4 kutulu fotoğraf alanı, "Villa sayfanız" kartı.
      - Hitap "Hasan Bey / Beyza Hanım" (www/adlar.js ~690 ad), misafir kartında "Bey / Hanım / Sadece ad".
      - Takvim'den detay Takvim'in üstünde açılır; destekten çıkınca Hesap → kullanıcıya dönülür; Takvim'de
        "Giriş/Çıkış" etiketleri ve "Bugün/Yarın/2 gün sonra çıkış".
      - Destek modu: üstte sarı şerit; uygulama tarafında sahip gibi tam yetki (veritabanı izni aşağıda).
      - Bakıcı daveti bağlantılı (UYGULAMA_ADRESI sabiti, şimdilik GitHub Pages); ?davet=KOD hatırlanır, girişte katılır.
      - X butonları çerçeveli + basınca dolan daire. Misafir sayfası: "Seçimi temizle" hatası düzeldi, toplamda depozito yok.
      Kalan / emin olunamayan:
      - Depozito iadesi seçimi ve hitap seçimi şimdilik SADECE o cihazda saklanıyor (veritabanında yeri yok, aşağıda).
      - "Fiyat için sorun" nedeni kesinleşmedi: büyük ihtimalle yayınlanmış sayfa dosyası güncellenemiyor (depo izni).
        Artık güncellenemezse villa ekranındaki "Villa sayfanız" kartında kırmızı yazıyla görünüyor.
      - Bakıcının gördüğü kalan tutar sunucuda hesaplanıyor; yeni kurala uyması için aşağıdaki değişiklik gerekli.

- [x] Görev 8 sonrası giriş hatası düzeltildi (davetBekleyenKullan kapsam hatası).

- [x] Görev 9 — his ve hız (docs/GOREV9.md, 10 madde) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      Hareket süreleri tek yerde (--hiz-bas 100 / --hiz-ac 220 / --hiz-kapa 180 / --hiz-ekran 200 ms; hiçbiri 300ms üstü değil).
      Kaydedince panel hemen kapanır, kayıt arkada gider; buluta yazılamazsa "Tekrar dene" + "Değişikliği geri al".
      "Yükleniyor…" yerine gri iskelet satırlar (400ms'den kısa yüklemede görünmez). Başarı bildirimleri "✓ …" ve
      aşağıdan belirip solar; ödeme sonrası detaya dönülür ve değişen satır bir kez yeşil parlar.
      Gerçek titreşim: @capacitor/haptics (VTNative.titret): başarı / uyarı / silme; Hesap → Titreşim aç/kapa (yalnız uygulamada).
      Paneller aşağıdan kayar, arka plan %40 kararır, aşağı çekerek kapanır. Yeni rezervasyon takvimde parlar; listelere
      eklenen satır yukarıdan açılır. Sihirbaz adımları sağdan/soldan kayar. Alt menü, seçiciler, aç-kapa düğmeleri hareketsiz;
      ay değişince kısa solma. "Hareketi Azalt" açıksa kayma/büyüme yok. Dokunma alanları en az 48px; "Gizle",
      "Şimdilik atla", "değiştir", "Şifremi unuttum", "Seçimi temizle" çerçeveli küçük butonlar.
      Denenecek: telefonda titreşim (APK / iPhone), panel aç-kapa ve aşağı çekerek kapatma, sihirbaz geçişleri.

- [x] Görev 10 — netlik ve vurgu (docs/GOREV10.md, 16 madde) · Claude Code yaptı (14 Kasım), sahte veriyle 390 ve 320px'te test edildi.
      10.16: Netlify'a yüklendi (14 Kasım); canlıda sw.js sürümü "vt-2026-11-14-g10", paylaşım linki yeni misafir sayfasını açıyor.
      Renk sistemi: koyu yeşil = ana eylem / dolu / tamam; açık yeşil + yeşil çerçeve = ikincil eylem; turuncu = boş / eksik;
      kırmızı sadece alınacak para ve hata. Villa ekranı: çerçeveli başlık kartı (ad, konum, "● Dolu · Ad" / "● Boş" etiketi),
      "+ Rezervasyon" dolu yeşil, "Fiyat gir"/"Paylaş" açık yeşil; "Bu ay N gece boş" butonların altında açık turuncu satır.
      Ay özeti "BU AY · X ₺ alındı", yazılar kesilmez. Geri ve ay okları 44px yuvarlak çerçeveli, basınca dolar. Geçmiş günler soluk
      (dolu blok %50). Bölüm başlıkları her yerde normal yazımla, 19px, koyu. Yaklaşan rezervasyonlar çerçeveli kartlar,
      "Sıradaki 6", 7 günden yakına turuncu "N gün sonra", 6'dan fazlaysa "Tümünü gör (N)" (ay ay gruplu panel).
      Kurulum durumu sihirbazın 6 adımına göre (ad+konum, kişi/oda, özellik, fiyat, fotoğraf, WhatsApp+paylaşım):
      "Villa bilgileri" satırı "✓ Tamam" ya da "Eksik · 4/6" (dokununca sihirbaz eksik ilk adımdan); sihirbazda
      "Tüm villa bilgileri" butonu (villa silme vb. her zaman ulaşılır). "Gizle" kartı tek satıra küçültür ("Villa kurulumu · 4/6 · Göster"),
      6/6 olunca kart kalkar. Misafirler/Gelir & gider/Bakıcılar satırlarında sayı yok. Ana ekran: "● 1 dolu" / "● 2 boş"
      etiketleri listeyi süzer; villa kartlarında aynı etiket. Alt menüde kayan açık yeşil kabarcık (dokununca kayar,
      sürükleyince parmağı izler). Misafir sayfası fiyat özeti: "3 gece" (farklı fiyatlarda dokununca gece gece döküm),
      "+ kısa konaklama", "Toplam" depozitosuz, altında depozito notu; seçim kutusu ve "Kaç kişi" panelinde aynı.
      iPhone'un tarihleri bağlantı gibi altını çizmesi kapatıldı (format-detection). sw.js sürümü artırıldı.
      Denenecek: villa ekranının üstü, alt menü kabarcığı (dokunarak ve sürükleyerek), kurulum kartını gizleyip geri açma,
      ana ekrandaki dolu/boş etiketleri.

- [x] Görev 11.9 — çizimler (14 Kasım) · 6 görsel Codex CLI ile üretildi (docs/CODEX_GORSELLER.md), 800px WebP (19–51 KB) olarak
      `www/img/` içinde: bos-villa (ana ekran "Hoş geldiniz" üstü), bos-rezervasyon (rezervasyonsuz villa), bos-foto (fotoğrafsız villa),
      sihirbaz-hosgeldin (sihirbaz 1. adım), sihirbaz-hazir ("Villanız hazır!"), bos-takvim (Takvim sekmesinde olay yoksa).
      Netlify'a yüklendi.

- [x] Görev 11 — renk ve ikon sistemi (docs/GOREV11.md, 11.1–11.8 ve 11.11) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      Lucide ikonları `www/ikonlar.js` içine gömülü (72 ikon, 14 KB, internetsiz çalışır): `ikon("cuzdan",{boy:22})`;
      iş → renk/ikon tablosu tek nesnede (`IS`). HTML'de `data-ik` (buton ikonu), `data-ikk="iş:ikon"` (satır ikon kutusu),
      `data-iki` (başlık ikonu) yazılır, küçük bir gözlemci ikonu yerleştirir. Elle yazılmış SVG'ler ikon()'a taşındı (logo ve grafik hariç).
      Dört buton türü: ana (dolu yeşil, ekranda en fazla 1) · renkli (iş rengi zemin/çerçeve/ikon) · sade (beyaz; sadece Vazgeç/Geri/Kapat/Tümünü gör türü) ·
      tehlikeli (beyaz, kırmızı çerçeve + çöp ikonu, hep en altta). Satırlar iPhone Ayarlar gibi: 36×36 renkli ikon kutusu, aynı bölüm tek kartta.
      Rezervasyon satırları: misafir renginde baş harf, yeşil giriş / gri çıkış ikonu, kalan ödeme altın cüzdan + kırmızı tutar.
      Detayda giriş/çıkış/kişi/telefon/not ikonlu; "alınacak" altın cüzdan, "tamamı alındı" yeşil tik. Ay özeti kutuları renkli.
      Alt menüde seçili sekmenin ikonu dolu. Kırmızı dolu "Evet, sil" onayları tehlikeli butona çevrildi (Vazgeç üstte, sil en altta).
      **11.11 sayım:** `grep -c "big ghost" www/index.html` = **15** (önce 67). Ekran ekran beyaz (sade) buton:
        Ana ekran 0 · Villa ekranı 1 (Tümünü gör; 6'dan fazla rezervasyonda) · Takvim sekmesi 0 · Hesap 0 · Hesabım 0 · Kullanıcılar 0 ·
        Silinen villalar 0 · Rezervasyon detayı 0 · Yeni rezervasyon 0 · Rezervasyonu düzenle 0 · Alınan ödemeyi gir 0 ·
        Ödeme kaydı 1 (Vazgeç) · Toplam tutar 0 · Rezervasyon formu 0 · Teklif hazırla 0 · Gelir & gider 0 · Gelir/Gider ekle 0 ·
        Gelir/gider kaydı 1 (Kapat) · Kalan ödemeler 0 · Giderlerim 0 · Depozitodan kesilen 0 · Fiyatlar 0 (seçim modunda 1: Temizle) ·
        Fotoğraflar 0 · Fotoğraf ekle 0 · Google Drive'dan al 0 (yüklerken 1: Durdur) · Villa bilgileri 0 · Villa sayfası/Paylaşım 0 ·
        Bakıcılar 0 · Davet kodu 0 · Misafirler 0 · Kurulum sihirbazı 1 (Geri) · Silme onayları 1 (Vazgeç).
        Her ekranda en fazla 1 dolu yeşil buton (testle sayıldı).
      11.10 (Veritabanı Adım C notu) işaretlenmedi: Claude Code veritabanına bakmadı, kapandığını doğrulayamadı (aşağıdaki maddeye bakın).

- [x] Görev 12 — renk düzeltmesi ve ince ayar (docs/GOREV12.md, 12.1–12.10) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      12.1 Sarı/altın/krem/turuncu kalktı: para işleri (ödeme, gelir & gider, fiyatlar, kapora, depozito) lacivert #3C4E8C,
      misafirler mor #7A4B8C, fotoğraflar petrol #2E6E8E. Tablo `www/ikonlar.js` → `IS` ve `index.html` → `.is-*` sınıflarında.
      "Boş" etiketi açık gri, "Eksik" lacivert çerçeve, "Yarın / 2 gün sonra" etiketleri açık lacivert.
      Kontrol grep'i yalnızca `PALET` satırını bulur (rezervasyon renk seçenekleri; görev "aynı kalsın" dediği için dokunulmadı).
      12.2 Villa ekranındaki "Bu ay N gece boş" satırı kalktı; "Boş günleri paylaş" Paylaş panelinde (yayınlanmamış villada önizlemede de).
      12.3 Bugünün rakamı 12px yukarıdaydı: villa durum kutusu için yazılmış `.today` kuralı (alt boşluk 24px) takvimdeki bugün hücresine de
      uyuyordu. Kural `div.today` yapıldı; dolu/boş/giriş günü/çıkış günü/tek gece/seçili durumlarında fark 0px (ölçüldü).
      12.4 "Sıradaki" kartı: en yakın giriş ya da içerideki misafirin çıkışı; dokununca detay; listede tekrar etmez; satırlarda "girecek / çıkacak".
      12.5 Fiyatlar → "Tüm aylara fiyat gir" (12 ay, hafta içi + hafta sonu kutusu açık gelir) ve seçim çubuğunda "Tümünü seç".
      12.6 Seçili ay açık lacivert zemin + lacivert çerçeve. 12.7 Paylaş paneli: Bağlantıyı paylaş / kopyala / Sayfayı önizle / Boş günleri paylaş;
      en altta çizgiyle ayrılmış "Villa sayfasını yayından kaldır" + açıklama + onay. 12.8 Fotoğraflar: başlık üstte, altında
      "Fotoğraf ekle / Drive'dan al / Birden fazla seç". 12.9 Gelir & gider, Misafirler, Fiyatlar, Fotoğraflar, Villa bilgileri, Bakıcılar
      başlığının sağında 44×44 kapak fotoğrafı (yoksa villa renginde baş harf). 12.10 Villa bilgileri 7 ikonlu bölüm, − / + sayaçlar,
      sabit "Kaydet"; özellik/olanak düğmeleri emojiden Lucide ikonlarına geçti (`www/ozellik.js`, misafir sayfası g.html aynı tabloyu kullanır).
      Sade (beyaz) buton sayısı 15 → 17 (yeni: Fiyatlar seçim çubuğunda "Tümünü seç", yayından kaldır onayında "Vazgeç").
      Her ekranda en fazla 1 dolu yeşil buton (testle yeniden sayıldı). Eski testler yeni düzene göre güncellenip hatasız geçti.

- [x] Görev 13 — konum, yataklar, kurallar, özel teklif (docs/GOREV13.md, 13.1–13.7) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      Veritabanı (`teklifler` + `teklif_getir`, kayıt: docs/VERITABANI_GOREV13.sql) ve `konum-coz` fonksiyonu
      (supabase/functions/konum-coz/index.ts) Claude tarafından kuruldu; Claude Code bunları sadece kullandı, kurmadı/deploy etmedi.
      13.1 Villa bilgileri → Konum: Google Haritalar bağlantısı + "Konumu bul" (konum-coz, girişli kullanıcının jetonuyla).
      Koordinat `bilgi.konumKoord`, bağlantı `bilgi.haritaLink`. En yakın 2 havalimanı istemcide hesaplanır (kuş uçuşu × 1,35, 5 km'ye;
      süre km ÷ 65 km/sa, 5 dk'ya). Mesafeler artık satır listesi (`bilgi.mesafeListe`: ad, mesafe, süre, tip hava/yer, oto):
      düzenlenebilir, elle düzeltilen "yaklaşık" yazısını kaybeder ve tekrar "Konumu bul"da ezilmez; "Mesafe ekle" ile yeni satır.
      Eski sabit mesafe alanları (Görev 7) açılışta satırlara çevrilir. Misafir sayfasında "Konum" bölümü: ad, mesafeler, "Haritada aç".
      13.2 Kapasite: çift kişilik / tek kişilik yatak / çekyat sayaçları; misafir sayfasında "3 çift kişilik · 2 tek kişilik yatak · 1 çekyat".
      13.3 Özellik ikonları gözden geçirildi: Lucide'da karşılığı olmayan 11 ikon (hamak, şömine, sineklik, mama sandalyesi, beşik, fırın,
      su ısıtıcı, saç kurutma, ütü, mangal, puset) aynı çizgi stilinde özel çizildi; çizimler `www/ikonlar.js`, ad → ikon tablosu `www/ozellik.js`.
      Misafir sayfası artık ikonlar.js'i de yüklüyor. Zeyd'in onayı için: docs/IKON_LISTESI.html (34 ad, 3 sütun).
      13.4 Kurallar: hazır aç/kapalar kaldı; altına kullanıcı kuralları (`bilgi.kurallar`): ekle, çöp ile sil (Geri al), tutamaktan sürükleyerek sırala.
      Misafir sayfasında ve rezervasyon formu PDF'inde madde madde (kural çoksa PDF'te yazı küçülür).
      13.5 Kaydırma hafızası (`goster()`): derine açılan ekran en üstten, geri dönünce / sekme değişince / panel kapanınca kaldığı yer.
      13.6 Boş günleri paylaş paneli: Bu ay · 2 ay · 3 ay · Sezon sonuna kadar (31 Ekim), "En az N gece" (varsayılan 2),
      düzenlenebilir mesaj + villa sayfası bağlantısı, "WhatsApp'ta gönder" / "Kopyala".
      13.7 Özel teklif: takvimde iki tarih seçilince "Rezervasyon ekle" / "Teklif gönder" (+ Rezervasyon ile başlandıysa doğrudan form);
      yeni rezervasyon formunda "Teklif olarak gönder"; Paylaş panelinde "Özel teklif oluştur". Teklif paneli: tarihler, normal ücret kartı,
      %5/%10/%15 düğmeleri, misafir adı (hitap "Hasan Bey"), geçerlilik 3 gün / 7 gün / tarih, düzenlenebilir mesaj.
      Gönder/kopyala anında `teklifler`'e kayıt (8 karakter kod, O/0/I/1 yok); bağlantı `<site>/<paylaşım adı>?teklif=KOD`.
      Sayfa yayında değilse önce "Yayınla". Misafir sayfası `rpc/teklif_getir` ile okur: tarihler seçili, yeşil şerit, özel fiyat,
      WhatsApp isteğine "Teklif kodu"; süresi dolmuşsa / tarihler doluysa gri şerit. Villa yönetimi → "Teklifler": Açık / Süresi doldu /
      Kabul edildi / İptal; "Rezervasyona çevir" (kaydedince teklif kabul olur), "Bağlantıyı tekrar gönder", "Teklifi iptal et" (Geri al).
      Canlı veritabanıyla değil, sahte sunucuyla test edildi; ilk gerçek teklifte bir kez denenmeli.

- [x] Görev 14 — misafir sayfası netliği, Gelir & gider, küçük düzeltmeler (docs/GOREV14.md, 14.1–14.11) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      Misafir sayfası (g.html) artık uygulamanın Lucide ikonlarını (ikonlar.js) ve renklerini kullanıyor; kalın yazı kalmadı.
      14.1 Başlık: büyük ad, altında iğne ikonlu konum. 14.2 Künye: 2 sütun, 40px yeşil daire + 22px rakam + 15px etiket
      (kişi, yatak odası, banyo, m²); yatak sayıları ayrı satırda. 14.3 Bölüm başlıklarında 22px ikon; "Uygunluk" → "Takvim"
      ("Giriş ve çıkış gününe dokunun"); seçim yapılınca lacivert cüzdanlı "Fiyat" başlığı. 14.4 Seçili giriş/çıkış gününe tekrar dokunmak
      seçimi temizler; takvimin altında ve alt çubukta "✕ Seçimi temizle". 14.5 Konum: ada göre ikon (plaj, market, merkez, restoran,
      hastane, havalimanı), mesafe/süre sağda 17px, petrol renkli "Haritada aç". 14.6 Ev kuralları: Giriş/Çıkış saat kutuları,
      Sigara / Evcil hayvan / Parti için Serbest-Yasak rozeti, Su / Elektrik için Dahil-Ayrı ücret; sahibin kuralları "i" ikonlu liste.
      14.7 Hasar depozitosu kartı (lacivert): fiyat özetinin altında büyük, kurallarda ve istek panelinde küçük; alt çubukta
      "+ 5.000 ₺ iade edilen depozito"; WhatsApp isteğinde depozito cümlesi.
      14.8 Fiyatlar: "Birden fazla ay seç" ve "Tüm yıla fiyat gir" aynı boyutta yan yana; yıl seçimi (bu yıl kalan aylar / gelecek yıl),
      hafta içi + hafta sonu; ay listesi en az 18 ay. Görev 12'deki "Tüm aylara fiyat gir" kaldırıldı.
      14.9 Gelir & gider: net kazanç kartı; Alındı (yeşil) / Alınacak (kırmızı, depozito hariç, altında "+ depozito") / Giderler (gri)
      kutuları ilgili listeye kaydırır; tek cümle özet; listeler: Alınacak ödemeler, Alınan ödemeler, Giderler (+ Gider ekle),
      Diğer gelirler (+ Gelir ekle); grafik, sezon özeti, PDF ve tüm rezervasyonlar "Daha fazla istatistik" altında kapalı.
      14.10 Fotoğraflar: "Fotoğraf ekle" / "Drive'dan al" alttaki sabit çubukta; "Birden fazla seç" küçük; seçim modunda
      "Kapak yap" (tek fotoğraf) / "Sil" / "Vazgeç". 14.11 Teklif panelinde "Teklifi kopyala" (mesajın tamamı + bağlantı, teklifi de kaydeder);
      Teklifler ayrıntısında "Teklifi tekrar gönder" + "Teklifi kopyala".
      Düzeltme (Zeyd'in denemesinden, 14 Kasım): misafir sayfasında fotoğraf şeridinin üzerinden aşağı kaydırma iPhone'da takılıyordu
      (şerit dikeyde de kaydırılabilir kalmıştı; sabit alt çubuk ve sayaçtaki bulanıklık efekti kaydırmayı kasıyordu) → şerit yalnız yatay,
      bulanıklık kaldırıldı, ilk fotoğraf öncelikli diğerleri sırası gelince yükleniyor. Villa ekranının başlığına da sağ üstte 44×44 villa fotoğrafı eklendi.

- [x] Görev 15 — referans siteden eksikler (docs/GOREV15.md, 15.1–15.8) · Claude Code yaptı (14 Kasım), sahte veriyle test edildi.
      Yeni alanların hepsi `villalar.bilgi` (JSON) içinde; yeni tablo/sütun yok. Boş olan hiçbir yerde görünmez.
      15.1 Misafir sayfasında konum haritası (Leaflet 1.9.4 cdnjs + OpenStreetMap, "© OpenStreetMap" yazısı). Villa bilgilerinde
      "Haritada göster": Yaklaşık bölge (varsayılan; ~800 m'lik yeşil daire, merkez villa id'den türetilen 300–500 m kaydırma ile)
      ya da Tam konum (nokta). Yaklaşık modda gerçek koordinat yayınlanan sayfaya hiç gitmez (`harita` alanı yayınlanırken hesaplanır).
      Küçük harita sabit (sayfa kaydırması engellenmez); dokununca tam ekran açılır, orada sürüklenir/yakınlaşır.
      Not: "Haritada aç" düğmesi sahibin yapıştırdığı Google Haritalar bağlantısını açar; o bağlantı evin tam yerini gösterir.
      Sayfanın `Referrer-Policy: no-referrer` ayarı yüzünden harita karoları `referrerPolicy` ile isteniyor (OSM kuralı).
      15.2 Odalar (`bilgi.odaListe`): tür, kat, yatak sayaçları, banyolu/klima/TV/balkon/jakuzi/deniz manzarası; sürükle-sırala, sil (Geri al).
      Oda girilince 13.2 yatak sayaçları odalardan hesaplanır ve kilitlenir. Misafir sayfasında "Odalar" bölümü (oda oda kart).
      15.3 Havuz (`bilgi.havuz`): en × boy, derinlik, çocuk havuzu, ısıtma (ücretli mi), korunaklı; havuzlu bir özellik seçiliyse görünür.
      Eski "Havuz ölçüsü/derinliği" alanları açılışta yeni bölüme taşınır. Misafir sayfasında künyenin altında tek satır.
      15.4 Opsiyon: takvimde iki tarih seçince "Opsiyon koy" (misafir adı, telefon, son geçerlilik 1/2/3 gün/tarih, not).
      Takvimde taralı mavi-gri, villa ekranında "Opsiyonlar" listesi, ayrıntıda Rezervasyona çevir / Süreyi uzat / Opsiyonu kaldır;
      ana ekranda "Opsiyon yarın bitiyor". Misafir sayfasında "Opsiyonlu" (seçilemez). Süresi dolan takvimden düşer, listede 7 gün kalır.
      Veri: `rezervasyonlar` tablosunda opsiyon için uygun sütun yok (notun içine işaret koymak bakıcıya ve eski sürümlere opsiyonu
      kesin rezervasyon gibi gösterirdi). Bu yüzden opsiyonlar `villalar.bilgi.opsiyonlar` içinde tutuluyor; veritabanı değişikliği
      gerekmedi. Yayınlanan sayfaya yalnız aktif opsiyonların tarihleri gider (ad/telefon gitmez). Bakıcı opsiyon koyamaz (villa bilgisi
      yalnız sahipte yazılır). İleride ayrı tutmak istenirse aşağıdaki "Veritabanı için gerekenler (Görev 15)" taslağı kullanılabilir.
      15.5 İptal ve iade (`bilgi.iptal`): Esnek / Orta / Katı / Kendi metnim, metin düzenlenebilir; misafir sayfasında ve PDF'te.
      15.6 Bilmeniz gerekenler (`bilgi.notlar`): ekle / sil / sırala + hazır öneriler; misafir sayfasında künyenin altında gri kutu, PDF'te de.
      15.7 Turizm izin belge no (`bilgi.belgeNo`): Fiyat ve iletişim + sihirbaz 6. adım; misafir sayfasının en altında ve PDF altbilgisinde;
      boşsa yayınlarken "İzin belge numaranızı girmeniz önerilir." uyarısı (engel değil).
      15.8 Misafir sayfasında 720px'ten geniş ekranda iki ay yan yana (sayfa da genişler); telefonda tek ay.
      Kurallar / odalar / notlar için ortak sürükle-sırala düzeltildi: satır taşınırken parmak takibi kaybolup sıralama kaydedilmiyordu.
- [x] Görev 15 eki — harita konumu (docs/GOREV15_EK_KONUM.md) · Claude Code (14 Kasım): yapıştırılan metinden bağlantı / düz koordinat ayıklanıyor, konum-coz Apple Haritalar'ı (maps.apple.com, maps.apple/p/…) okuyor, Kaydet'te konum yoksa bir kez deneniyor (bulamazsa "Kaydedildi. Harita için konum bulunamadı."), yayındaki sayfa otomatik yenileniyor; "Konumum / My Location" bağlantısında uyarı. konum-coz'un son hâli Claude tarafından yazılıp yüklendi (Google + Apple, cevapta `google` bağlantısı).
- [x] Harita linki düzeltmesi · Claude Code (14 Kasım): misafire giden bağlantı her zaman Google (`haritaLink` = koordinattan Google, yapıştırılan orijinal `kaynakLink`'te; düz koordinatta da). Misafir sayfasında "Haritada aç" konum varsa koordinattan Google'a gider, yoksa eski bağlantıya. Açılışta konumu olup bağlantısı Google olmayan villalar bir kerelik çevrilir. Villa bilgilerinde "✓ Konum bulundu · misafirleriniz Google Haritalar'da açacak" satırı. Ayrıca 15.1'deki bir hata düzeltildi: konumu olan villada yayınlanan sayfada dolu günler listesi bozuluyordu (yaklaşık modda dolu günler boş görünür, tam modda sayfa açılmazdı); canlıda konumu olan villa olmadığı için kimse etkilenmedi.
- [x] Görev 16 — açılış animasyonu ve Wise'tan uyarlamalar (docs/GOREV16.md, 16.1–16.9) · Claude Code (15 Kasım), sahte veriyle test edildi. **Netlify'a yüklenmedi** (görev gereği; sadece commit + push).
      16.1 Açılış deseni Codex CLI ile üretildi (ilk denemede uygun), `www/img/acilis-doku.webp` 1080×1920, 189 KB. Logo, native açılış
      görselinden (`assets/splash.png`) kesildi: `www/img/acilis-logo.webp`.
      16.2 `www/acilis.js` (tek modül, `<body>` başında): native açılış ekranıyla aynı görünümde web perdesi → hap şerit yükselir (550 ms)
      → yanlara açılır (300 ms) → veri hazırsa (en fazla 1,5 sn bekler) desen solar, ana ekran %96'dan büyüyerek gelir. Sadece
      transform / opacity / clip-path. Dokununca anında biter; "Hareketi azalt" açıksa logo → 200 ms solma. Web'de oturumda bir kez
      (sessionStorage), girişsiz kullanıcıda yok. `capacitor.config.json`: `launchAutoHide:false` — native açılış ekranını acilis.js
      gizler; bir şey ters giderse native.js 3 sn sonra yine gizler.
      16.3 Face ID / parmak izi kilidi: eklenti `@aparajita/capacitor-biometric-auth` 10.0.0 (Capacitor 8 için; `Capacitor.Plugins.BiometricAuthNative`).
      Hesap → Güvenlik (yalnız uygulamada, girişli kullanıcıda). Açarken bir kez doğrulanır; ayar cihazda (`vt-kilit`). Soğuk açılışta ve
      5 dakikadan uzun arka planda kalınca sorulur; başarısızsa "Tekrar dene" / "Şifreyle giriş" (çıkış yapıp giriş ekranı).
      iOS Info.plist: NSFaceIDUsageDescription. Gerçek Face ID yalnız yüklü uygulamada denenebilir (testte eklenti taklit edildi).
      16.4 Hızlı işlem hapları: villa ekranında Rezervasyon (dolu) · Teklif · Opsiyon · Fiyat gir · Paylaş (eski üç büyük buton kalktı;
      Teklif / Opsiyon da önce iki gün seçtirir, sonra ilgili paneli açar); ana ekranda Villa ekle · Takvim · Teklifler (alttaki büyük
      "Villa ekle" kalktı; birden çok villada Teklifler önce villa sorar).
      16.5 Rezervasyon detayında yuvarlak eylem butonları: Ara · WhatsApp · Ödeme gir · Düzenle; PDF ve iptal liste satırı (iptal en altta).
      16.6 "Tümünü gör" başlıkta: Yaklaşan rezervasyonlar, villa ekranında yeni Teklifler bölümü (son 3 teklif; varken "Teklifler" satırı
      gizlenir), Gelir & gider'in dört listesi (ilk 4 satır, gerisi "Tümünü gör (N)" ile açılır).
      16.7 Ana ekranda kapatılabilir ipucu kartı (en fazla 1, "Ana ekrana ekleyin" kartı varken çıkmaz): fotoğraf → gelecek ay fiyatı →
      belge no → bakıcı (bakıcı bilgisi yalnız bu sıraya gelince sunucudan sorulur). Kapatılan tür 30 gün çıkmaz (cihazda).
      16.8 Aşağı çekip yenile: ana ekran, villa ekranı, Takvim sekmesi (en üstteyken). Önce bekleyen değişiklikler gönderilir, sonra
      bulut verisi yeniden yüklenir; "✓ Güncel".
      16.9 Ödeme kaydı ve teklif detayında ortada 36px tutar + durum etiketi + tarih; rezervasyon detayında "… alınacak" ortalı 30px.
- [x] Uygulama ikonu adayları (docs/CODEX_APP_IKON.md) · Claude Code (15 Kasım). 10 aday, her biri ayrı Codex isteğiyle üretildi
      (hepsi ilk denemede, 1024×1024, saydamlıksız): `docs/ikonlar/ikon-01 … ikon-10`. Kontrol sayfası: `docs/ikon-adaylari.html`
      (büyük görünüm, 60 px iOS köşeli, açık / koyu duvar kağıdı, sahte ana ekran). Uygulamanın ikonu DEĞİŞMEDİ; seçim Zeyd'de.
- [x] İkon 2. tur (docs/CODEX_APP_IKON_2.md) · Claude Code (15 Kasım). Seçilen "takvim çatısı"nın Wise netliğinde 10 varyasyonu,
      her biri ayrı Codex isteği (hepsi ilk denemede, 1024×1024): `docs/ikonlar2/ikon2-01 … 10`. Kontrol sayfası `docs/ikon-adaylari-2.html`
      (telefon satırında 1. turdaki ikon da referans olarak var). Uygulamanın ikonu DEĞİŞMEDİ.
- [x] İkon 3. tur (docs/CODEX_APP_IKON_3.md) · Claude Code (15 Kasım). 1. turdaki ikon-02 çizimi, A renkleri (#9FE870 / #163300);
      her biri ayrı Codex isteği, referans görsel `-i` ile eklendi (hepsi ilk denemede): `docs/ikonlar3/ikon3-01 … 05`. Codex görseli
      ürettikten sonra tam iki renge indirip 1024×1024'e getirdi. Kontrol sayfası `docs/ikon-adaylari-3.html`. Uygulamanın ikonu DEĞİŞMEDİ.
- [x] YENİ UYGULAMA İKONU: `docs/ikonlar3/ikon3-02.png` (zemin #9FE870, sembol #163300) · Claude Code (15 Kasım). Netlify'a yüklenmedi.
      Tüm görseller ikon3-02'den, kenarları yumuşatılarak üretildi (Python/PIL): `assets/icon-only.png`; Android uyarlanabilir ikon
      (`icon-background.png` düz #9FE870, `icon-foreground.png` saydam, sembol %60 — capacitor-assets ön planı %16,7 içeriden çizdiği
      için yuvarlak ikonda da kesilmiyor); açılış `splash.png` / `splash-dark.png` (2732, sembol %22). `npx capacitor-assets generate`
      ile iOS ve Android ikonları + açılış ekranları üretildi (aracın kendiliğinden yazdığı `icons/` klasörü ve manifest değişikliği geri alındı).
      capacitor.config.json: backgroundColor / android / SplashScreen → #9FE870. Açılış animasyonu (acilis.js): zemin #9FE870, logo
      `www/img/acilis-logo.webp` açılış ekranından birebir (609/2732 ölçeği; ilk karede sembol aynı yerde, test edildi), yükselen şeridin
      tepesindeki daire #163300; kilit ekranı yazı/düğmeleri açık zeminde koyu. Web: icon-180/192/512 (köşesiz), `icon-512-maskable.png`
      (kenar boşluklu, manifest'te "any maskable"), `favicon.ico` + `favicon-32.png` (index.html ve g.html'de bağlantılı); manifest
      theme/background #9FE870. Uygulama içi logolar: üst çubukta `img/logo-acik.png` (#9FE870), giriş / yeni şifre / onay ekranında
      `img/logo-koyu.png` (#163300), "Ana ekrana ekleyin" kartında uygulama ikonu. `ikon3-05.png` (2×2) silindi.
- [x] İkon VEKTÖR sürümü · 15 Kasım. İkon Claude tarafından vektör olarak yeniden çizildi (yapay zekâ görselinin kenarları tırtıklıydı):
      `assets/ikon.svg` (tam ikon), `assets/sembol.svg` (sadece sembol, saydam) ve bunlardan üretilmiş assets/*.png + www ikonları/favicon
      (bu dosyalar elle değiştirilmez). Claude Code: `npx capacitor-assets generate` ile iOS/Android yeniden üretildi (aracın yazdığı
      `icons/` klasörü ve manifest değişikliği yine geri alındı); manifest'te icon-512 "any", icon-512-maskable "maskable".
      Üst çubuk, giriş / yeni şifre / onay ekranı ve açılış animasyonu logosu artık sembol.svg'den satır içi SVG (maske ile, renk
      currentColor; her örnekte ayrı maske kimliği). Açılış logosu splash'teki gibi 601/2732 ölçekte, ilk karede aynı yerde (test edildi).
      Eski PNG/WebP logolar (`img/acilis-logo.webp`, `img/logo-acik.png`, `img/logo-koyu.png`) silindi. Referans: `docs/ikonlar3/ikon3-02.png`.
- [x] Açılış animasyonu WISE RİTMİNDE · Claude Code (15 Kasım). Netlify'a yüklenmedi. Renkler: zemin #10180D, logo `assets/sembol-acik.svg`
      (#9FE870). Yeni `assets/splash.png` / `splash-dark.png` Claude'un (değiştirilmedi; sembol 2732'lik karede 382 px, tam ortada; iPhone 14'te
      ekran genişliğinin %30,3'ü). `npx capacitor-assets generate` ile iOS/Android açılış ekranları yeniden üretildi (araçtan gelen `icons/`,
      manifest ve AndroidManifest değişiklikleri yine geri alındı; ikonlar değişmedi). capacitor.config.json: backgroundColor / android /
      SplashScreen → #10180D.
      ANDROID: Capacitor 8 Android'de her sürümde sistemin açılış ekranını (Android 12 API, compat) kullanıyor; orada `splash.png` değil,
      zemin rengi + ortada ikon görünür. Bu yüzden `values/styles.xml`'de AppTheme.NoActionBarLaunch'a `windowSplashScreenBackground` #10180D
      ve `windowSplashScreenAnimatedIcon` = `drawable-xxxhdpi/splash_sembol.png` (288dp kare, sembol 120dp, saydam) eklendi; web'de Android'de
      logo da 120px ve ekranın ortasında (`#acilis.acAndroid`). Cihazda denenmedi: sistem çubukları web görünümünü kaydırırsa birkaç dp oynayabilir.
      ZAMAN ÇİZELGESİ (acilis.js, native açılış gizlendikten sonra; Web Animations API, tek zaman çizelgesi, hepsi aynı startTime):
      0–600 sadece logo · 600–900 şerit %8'e (cubic-bezier(0.2,0,0.2,1)) · 900–1430 %100'e hızlanarak (0.55,0,0.85,0.45) · 1430–1600
      yanlara açılır, daire tepeden çıkıp kaybolur (0.5,0,0.9,0.5) · 1600–1630 tam desen · 1630–1830 desen 1→0, ana ekran 0→1 ve 12px
      aşağıdan (ease-out). Veri 1630'da hazır değilse desende en fazla 1,5 sn bekler, sonra iskelet ekran. Dokununca anında biter.
      Hareketi azalt: logo 400 ms → (veri bekle) → 200 ms solma. Şerit: genişlik %14, tam yuvarlak uç, `img/acilis-doku.webp` ekrana göre
      sabit; tepede şerit genişliğinde #163300 daire, içinde #9FE870 ev; şerit logonun önünden geçer.
      Yapı (yalnız transform/opacity): ekranın sol ve sağ yarısında birer kırpma kutusu; her birinde üst köşesi yuvarlak panel translate ile
      yükselir ve yanlara açılır, içindeki desen ters yönde kayar (top/height/clip-path animasyonu yok). Desen görseli img.decode() ile
      çözülüp iki kare beklendikten sonra başlar; will-change yalnızca animasyon boyunca. Ana ekran perdenin arkasında önceden kendi
      katmanında çizilir (perde %99,9 opak), solma başlarken kare kaçmasın.
      DOĞRULAMA (Chrome, iPhone 14 görünümü 390×844):
      · Kare kare (60 fps ızgarası, 99 kare, animasyon durdurulup her kareye gidilerek): şerit yüksekliği ve açılma oranı beklenen eğriden
        en fazla %0,27 saptı (ekran yüksekliğine/genişliğine göre); desen her karede ekrana göre sabit.
      · Gerçek zamanlı ekran kaydı (CDP screencast, her kare zaman damgalı; Playwright'ın video kaydı 25 fps olduğu için bu kullanıldı):
        hareketli bölümde 65 kare, ortalama 16,9 ms (59 fps). Kayıt aracının sabit 16,5 ms (1 kare) gecikmesi düzeltilince en büyük sapma
        %0,51 (±%5 sınırının çok altında).
      · Performans izi (DevTools trace, CPU 4x yavaşlatma, 4 deneme): şerit ve solma boyunca her ekran yenilemesinde yeni kare çizildi;
        yalnızca şeridin ilk 1–2 karesinde (≈611 ve 628 ms, şerit henüz 1–2 px hareket etmişken) uygulamanın ana ekran verisini yerleştirdiği
        ana denk gelen 1–2 kare kaçtı (bir denemede 845 ms'de 1 kare). Yavaşlatma olmadan (2 deneme) hiç kare düşmesi yok.
      · İlk kare / açılış ekranı: logo kutusu birebir aynı (3x'te 1 piksel), fark yalnızca kenar yumuşatması. Android görünümünde logo 120px, tam orta.
      · Dokunma, hareketi azalt, yavaş veri (1 / 2,5 / 6 sn) ve eski kilit / giriş / ana ekran testleri geçti.
- [x] Açılış animasyonu WISE ÖLÇÜMLERİYLE YENİDEN · Claude Code (15 Kasım). Netlify'a yüklenmedi. Önceki tarifteki şerit genişliği (%14)
      ve cubic-bezier eğrileri yanlıştı; `docs/ACILIS_OLCUMLER.md` tabloları WAAPI anahtar kareleri olarak birebir girildi (offset'li,
      aralar linear). 800 ms logo → limon kapsül (%29) + içinden yetişen koyu daire (çap %92, içinde ev) → baş yükselir, desenli gövde
      %29'dan %49,7'ye genişler → 816–983 gövde tüm ekranı kaplar → 1000–1233 solma (cubic-bezier(0.4,0,0.2,1)), ana ekran 12px aşağıdan.
      Toplam ~2,03 sn. Gövde: sol/sağ yarım kaplar translate ile (scale denendi, takıldı). Ana ekran logo + hareket boyunca
      content-visibility:hidden (veri logo sırasında gelirse hemen açılır). Tüm animasyonlar en başta tek zaman çizelgesinde oluşturulur.
      Ayrıntı ve tüm ölçüm tabloları: `docs/ACILIS_DOGRULAMA.md`. Özet:
      · Kare kare (animasyon durdurularak): en büyük sapma 0,11 / 0,10 / 0,49 puan (kapsül / daire / gövde).
      · Playwright 60 fps kayıt: 60 kare/sn, boşluk yok. 12 kaydın 11'inde ham zaman damgaları izden ölçülen 33,3 ms çizim hattı
        gecikmesi kadar geride (ham ±17 ms ölçütü bu kayıtlarda karşılanmıyor; 1 kayıtta gecikme ~16 ms, ham da 48/48 geçti);
        33,3 ms düşülünce 5 kaydın hepsinde 48/48 satır ±1,5 puan içinde (en çok 0,51).
      · Solma tam 1000 ms'de başlıyor, eğriden en büyük fark 0,002.
      · Kare düşmesi (performans izi): 1x'te 10/10 denemede sıfır. 4x'te 24 denemenin 22'sinde sıfır; 2 denemede toplam 4 + 1 kare
        (nedeni yakalanamadı, tekrarlanmadı).
      · iPhone Safari'de ölçülmedi.
- [x] Açılış animasyonu ORTADA NEFES ANI · Claude Code (15 Kasım). Netlify'a yüklenmedi. Yeni ritim `docs/ACILIS_OLCUMLER.md`'de
      "Villa Takvimim sürümü (Zeyd, 15 Kasım): ortada nefes anı" bölümünde. ACILIS_YAVAS = 1,15 (tüm süreler çarpılır), logo 1000 ms sabit.
      2a: baş yavaşlayarak ortaya (daire merkezi logonun 30 pt altına), 2b: ortada nefes (daire logoya oturur; logo 1→0 ve %100→%85
      küçülerek daireye girer; ev ikonu bir kez 1→1,12→1 atar), 2c: hızlanarak tepeye, gövde %29→%49,7. Toplam ~2,95 sn.
      Logo artık başın önünde (arkasında zemin renginde siluet; baş altına girerken pencerelerinden daire görünmez); dönüşümü px ile
      ve ortadan ölçekli (sol üste kaymaz). Ev ikonu logoyla aynı merkezde; logo (118 px) daireden (104 px) büyük olduğu için aynı boy
      mümkün değil, ev atışta da daireye sığacak en büyük boyda (~66 px görünür, eskiden ~33). Ayrıntı: `docs/ACILIS_DOGRULAMA.md`.
      · Kare kare: baş 0,11 / daire 0,12 / gövde 0,48 puan; logo opaklığı 0,005, ölçeği 0,008; ikon ölçeği 0,013.
      · 2b sonunda daire merkezi logo merkezine x 0,0 / y −0,5 px (ölçüt ±2 pt); Android görünümünde (logo 120 px) de aynı.
      · Playwright 60 fps kayıt (7 kayıt): boşluk yok; 33,3 ms çizim hattı gecikmesi düşülünce 179/179 satır geçti (en çok 1,39 puan).
      · Solma 1683,6 ms'de başlıyor, eğriden fark 0,002.
      · Kare düşmesi: son seride 1x 12/12 ve 4x 12/12 denemede sıfır. İlk 1x serisinde 12 denemenin 3'ünde 1–2 kare düştü; iz,
        sayfanın kareyi zamanında ürettiğini, tarayıcının ekran birleştiricisinin beklediğini gösterdi (logo/ikon kapatılınca da
        rastgele duraklamalar oldu: makine yükü).
      · iPhone Safari'de ölçülmedi.
- [x] Açılış animasyonu İPHONE KAYDI DÜZELTMELERİ · Claude Code (15 Kasım). Netlify'a yüklenmedi. Ayrıntı: `docs/ACILIS_DOGRULAMA.md`.
      1) Sol üstteki elips (boyutu verilmeden çizilen baş dairesi): kapsül/gövde/daire/sembol CSS'te gizli başlıyor, animasyon
      başlarken görünür. Eski sürümde Chrome'da da üretildi (ilk 2 kare); yeni sürümde ilk 20 karede logo dışında açık piksel 0.
      2) Gri ilk kare: <head> başında koyu zemin + theme-color #10180D (açılış bitince #0B5B57); native'de açılışta durum çubuğu
      yazısı beyaz; ana ekrana eklenen web sürümünde status-bar-style "black". 3) Desen beklemesi: oturum yenilemesi (jeton
      geçerliyken) arka planda, profil ve villalar aynı anda (300 ms gecikmeli sahte sunucuda liste 1,4 sn → 0,8 sn); kayıtlı
      oturumda ilk ekran iskeletli ana ekran; desen tam ekranken en fazla 300 ms bekleme, sonra iskelet. 4) Dairede logonun
      aynısı (sembol): 1–2a çapın %55'i, 2b'de logoyla aynı yer ve boy (logo solarken yerini alır), 2c'de %55'e küçülür; ev
      ikonu ve atışı kaldırıldı, logo küçülmüyor. 5) Logo baştan kendi katmanında, native ekran +50 ms sonra kalkıyor (iPhone'daki
      soluk başlangıç Chrome'da üretilemedi; cihazda bakılmalı).
      · Kare kare: baş 0,11 / daire 0,12 / gövde 0,48 puan; sembol yeri 0,46 px, ölçeği 0,007; 2b sonunda daire logoya y −0,5 px.
      · 60 fps kayıt: boşluk yok, 179/179 satır geçti. Kare düşmesi: 4x 12/12 sıfır; 1x 12'de 1 kare (2b'de; sayfa kareyi
        zamanında üretti, GPU süreci bir yenileme boyunca hiç çalışmadı). Kilit, giriş, hap, yenileme, detay, ipucu testleri geçti.
      · iPhone Safari'de ölçülmedi.
- [x] Açılış animasyonu İNCE AYAR (daire–logo buluşması) · Claude Code (15 Kasım). Netlify'a yüklenmedi. Ayrıntı: `docs/ACILIS_DOGRULAMA.md`.
      1) Logo ortası ekran yüksekliğinin %49,5'inde: assets/splash.png + splash-dark.png'de sembol 13 px yukarı, capacitor-assets ile
      iOS/Android açılış görselleri yeniden üretildi; Android 12 sistem açılış simgesi (splash_sembol) 4 dp yukarı; web logosu aynı yerde
      (390×844'te 417,83 px, ikisi birebir). 2) Animasyon girişsiz kullanıcıda da oynuyor; perde açılınca oturum varsa ana ekran, bu
      cihazda daha önce giriş yapılmışsa "Giriş yap", hiç yapılmamışsa "Kayıt ol" + altında "Zaten hesabın var mı? Giriş yap" bağlantısı
      (cihazda "vt-giris-yapildi" işareti). 3) 2a: daire logonun arkasında, konum ve çapla aynı eğriyle D = logo × 1,42'ye büyür (halka ve
      gövde de; gövde hiç daireden dar değil); 2b: çap D → D×1,04 → D yumuşak yay; 2c: logo ve daire tek parça yükselir, 1 → 0,7 küçülür;
      logo 2c'ye kadar hiç değişmez; dairede ayrı ikon yok.
      · Kare kare: 2a sonunda daire–logo merkezi x 0,0 / y 0,1 px, çap 167,2 px (D 167,6); 2b–2c boyunca hiza ≤ 0,7 px (gerçek
        zamanlı kayıtta ≤ 0,57 px). Baş/daire/gövde 0,11/0,11/0,49 puan.
      · Kare düşmesi: 1x'te denemelerin yarısında aynı anda (2532 ms) 1 kare kaçıyor (önceki sürüm aynı koşulda 0); 4x'te önceki
        sürümden az. Neden: GPU sürecinde saniyelik bekleme (sayfa kareyi zamanında üretiyor); birkaç düzeltme denendi, kalkmadı.
      · iPhone Safari'de ölçülmedi.
- [x] Açılış animasyonu: LOGO DAİREYE GİRER (Zeyd: "daire çok büyük oldu") · Claude Code (16 Kasım). Netlify'a yüklenmedi.
      Ayrıntı: `docs/ACILIS_DOGRULAMA.md`.
      1) Daire boyu eski hâline döndü: çap = şerit × 0,92 (~%27 genişlik, 390×844'te 104 px), 2a'da büyümüyor; × 1,42 kuralı kaldırıldı.
      2) Logo yerinde (%49,5) ve hep dairenin önünde (z-index), opaklığı 1. Daire alttan gelip merkezine oturuyor. Dairenin üst kenarı
      logonun alt kenarına değdiği anda logo küçülmeye başlıyor, daire oturduğu anda (690 ms) genişliği çapın %56'sı. Küçülme dairenin
      konumuna bağlı (aynı eğri, aynı bitiş). 2b 200 ms (ekranda 230): daire + logo birlikte 1 → 1,04 → 1 yumuşak yay. 2c: tek parça
      yükselir, birlikte 1 → 0,85. Sonraki aşamalar 60 ms öne kaydı (toplam ~2,88 sn).
      · Kare kare: küçülme başı ile değme aynı kare (440 ms; model 438,8); küçülme bitişi ile oturma aynı an (690 ms; ilerleme
        oranları her karede ≤ 0,009 farklı); oturduğunda merkez farkı x 0,00 / y 0,18 px, logo / çap %56,1; 2b–2c boyunca hiza
        ≤ 0,73 px, logo / çap %56,0–56,6. Android görünümünde %55,9.
      · Kare düşmesi (dönüşümlü, önceki turla): 1x'te yeni 10 denemenin 2'sinde (3 kare), önceki 10'un 1'inde (1 kare); hepsi
        sayfa zamanı ~1800 ms'de, iki sürümde aynı anda. 4x'te ikisi de 0.
      · iPhone Safari'de ölçülmedi.
- [x] Görev 17 — Villa ekranı: Sıradaki öne, giriş saati, yerleştirme onayı, gezinme · Claude Code (16 Kasım). Netlify'a yüklenmedi.
      Ayrıntı: `docs/GOREV17.md`.
      17.1) "Sıradaki" kartı villa başlığının hemen altında. Üst satırda "SIRADAKİ" ve yanında zaman etiketi
      ("Bugün" yeşil dolu; "Yarın", "N gün sonra" açık lacivert; 7 gün ve sonrası kısa tarih). Tarih satırı kalktı.
      Altında "16:00 · abc girecek" (çıkışta "10:00 · abc çıkacak"), sağda kırmızı "13.000 ₺ alınacak" ya da yeşil "Ödeme alındı".
      17.2) Durum Türkiye saatine göre (UTC+3). Giriş günü 16:00'dan önce ve yerleştirilmediyse "Boş" + "Bugün 16:00'da abc girecek".
      Saat geçti ya da onay verildiyse "Dolu · abc" + "Bugün 16:00'da giriş yaptı" / "14:42'de yerleştirildi". Çıkış günü 10:00'a
      (ya da "çıktı" onayına) kadar dolu, sonra boş. Aynı kural ana ekran kartlarında, dolu/boş sayısında, "Bugün ve yarın" kartında
      ve Takvim sekmesinde ("Yerleşti", "Çıktı" etiketleri). Takvim hücresindeki yarım gün çizimi değişmedi. Saat 10:00 / 16:00'ı
      geçince açık ekran kendiliğinden güncelleniyor (30 sn'de bir bakılır; panel açıkken beklenir).
      17.3) Villa ekranındaki 3 özet kutusu (Doluluk · Bu ay · Sonraki giriş) kalktı. Hızlı işlem hapları ay başlığı ile gün
      başlıkları arasında, tek yerde: + Rezervasyon · Teklif · Fiyat gir · Opsiyon · Paylaş. Sığmayınca ekranın sağ kenarındaki hap
      ~yarım görünür (390 px'te %41; haplar arası boşluk ve iç boşluk otomatik ayarlanır). Sağda 32 px beyaza solan gölge, sona
      gelince kaybolur; başta değilse solda gölge. Cihazda ilk görüşte haplar 400 ms sola kayıp geri gelir ("vt-hap-ipucu";
      hareketi azalt açıksa yok).
      17.4) Rezervasyon detayının en üstünde (giriş günü ya da villanın sıradaki girişi):
        · Büyük "13.000 ₺ alınacak (5.000 ₺ depozito dahil)" ve yeşil "Ödemeyi al ve misafiri yerleştir" (giriş günü değilse "Ödemeyi al").
        · Panel: "Alınan tutar" ("Tamamı · 13.000 ₺" seçili, değiştirilebilir) → Kaydet → aynı panelde kayarak
          "Misafiri yerleştirdiniz mi?" → "Evet, yerleştirdim" / "Henüz değil". Evet: onay saatiyle kaydedilir, başarı titreşimi,
          "✓ abc yerleştirildi · 13.000 ₺ alındı", villa anında "Dolu".
        · Giriş günü "Ödeme almadan yerleştir"; ödeme tamamsa doğrudan "Misafiri yerleştir".
        · Onaydan sonra "Yerleştirildi · 14:42 · geri al".
        · Çıkış günü "Misafir çıktı mı?" → "Evet, çıktı" → depozito iadesi kartı (8.5) hemen açılır; "Çıktı · 10:12 · geri al".
        · Sahip ödemeyi mevcut yoldan (odemeler, not: "Girişte alındı · 14:40") kaydeder.
        · Bakıcı rpc/bakici_odeme_ekle(p_rez, p_tutar, p_not) ile kaydeder; p_not = "Bakıcı aldı · <bakıcının adı> · 14:40".
          Dönen yeni kalan ekranda kullanılır.
        · Onay: rezervasyonlar.giris_onay / cikis_onay (+ _onaylayan = kullanıcı id) PATCH ile.
        · Hata olursa düzgün mesaj çıkar: fonksiyon/sütun yoksa "bu özellik sunucuda henüz hazır değil", yetki yoksa "yetkiniz yok",
          bağlantı yoksa "İnternet bağlantınızı kontrol edin". Onay reddedilirse ekran eski hâline döner.
      17.5) Her sekme kendi yığınını hatırlıyor: villa (ya da Gelir & gider vb. alt ekranı) açıkken Hesap/Takvim'e geçip
      Villalar'a dönünce aynı villa, aynı ay ve aynı kaydırma konumu. Seçili sekmeye tekrar basınca kök (villa → liste);
      kökteyken en üste kayar. Takvim ve Hesap'ta da seçiliyken basınca en üste kayar, dönünce kaldığı yerde.
      · Tarayıcı testleri (Chrome, sahte sunucu, saat 01:09 / 14:40 / 16:30 / çıkış günü 09:00 ve 10:30): hepsi beklenen gibi.
        Sahip, bakıcı, bakıcı-fonksiyon-yok, onay-sütunu-yok, çıkış akışı, sekme dönüşleri, İngilizce görünüm denendi; eski
        testler (hap, detay, yenileme, ipucu, kilit, giriş) geçti. iPhone'da denenmedi.
      · Veritabanı: 17.4'ün sütunları ve bakici_odeme_ekle fonksiyonu Claude tarafından kurulacak; kuruldukları bu turda
        DOĞRULANMADI (veritabanına dokunulmadı). Aşağıdaki "Görev 17" bölümüne bakın.

- [x] Görev 18 — Gece görevi: tarih seçimi, kurulum turu, Villalarım, Takvim sekmesi, akıcılık · Claude Code (16–17 Kasım gecesi).
      Netlify'a yüklenmedi; her bölüm GitHub'a gönderildi (test: https://zeydusht.github.io/villa-takvimim/). Ayrıntı: `docs/GOREV18.md`,
      QA: `docs/qa/gorev18/` (önce/sonra görüntüleri 390×844 ve 360×740, `secim-testi.md` 40/40, `ek-duzeltmeler.md`).
      A) Tarih seçimi durum makinesi (uygulama + misafir sayfası): başlangıç → aralık; Y < S yeni başlangıç; Y = S ya da aralık
         seçiliyken herhangi bir dokunuş seçimi kaldırır; arada dolu gece varsa Y yeni başlangıç + "Bu tarihler arasında dolu gün var.".
         Seçim rezervasyon çizim diliyle (tam geceler koyu yeşil, giriş/çıkış yarım açık yeşil). Seçim işlemleri alt menünün üstünde
         kayan panelde (başlangıç bilgisi + ✕; aralıkta "24 → 27 Kasım · 3 gece · 9.000 ₺" ve eşit genişlikte Rezervasyon · Teklif ·
         Opsiyon). Üstteki adım şeridi kalktı. Haplar içeriğe göre, 48 px.
      B) "Sıradaki" kartı rezervasyon yokken de var ("Nasıl yapılır?" → takvim turu, gerçek dokunuşlarla). Takvim başlığıyla üstteki
         kart arasında 24 px; ay okları 48 px. Villa yönetimi: Villa bilgileri · Fiyatlar · Teklifler · Misafirler · Gelir & gider · Bakıcılar.
      C) "İsimsiz" kalktı ("Hasan Bey · 24–27 Kasım" / "Teklif · 24–27 Kasım"). Fiyatlar: yıl seçici, seçili yılın 12 ayı, geçmiş aylar
         soluk + "geçmiş" etiketi (düzenlerken onay sorusu), "Geçen yıl: 7.000–9.000 ₺" notu, "Tüm yıla fiyat gir" seçili yıl için.
      D) "Villa ekle" yalnız ad sorar → 7 adımlı sihirbaz (ad+konum, kapasite kartları, nesi var, bu ayın fiyatı, fotoğraflar 0/20,
         iletişim, villa sayfası tek butonla) → "Villanız hazır!" → "Takvime git" → ilk kez 4 adımlı uygulama turu. Her adımda çizim
         (codex ile 5 yeni çizim: sihirbaz-kapasite/ozellikler/fiyat/iletisim/sayfa). Geçişler: sihirbazda yatay kayma, ekranlar arası
         30 px kayma + solma, basınca 0,97; ölçüm: geçişlerde kareler 16,7 ms (gün dokunuşu 20–40 ms).
      E) Villalarım: başlığın sağında dolu/boş etiketleri, altında yalnız "+ Villa ekle"; villalar basılı tutup sürükleyerek sıralanır
         (sıra cihazda); "Bugün ve yarın" en fazla 4 satır + "+N olay daha · Takvim'de gör", satır rezervasyonu açar.
      F) Aşağı çekip yenile: gösterge üst çubuğun altından içerikle birlikte iner (lastik etkisi), eşikte titreşim, "✓ Güncel".
      G) Takvim sekmesi yeniden: tek cümle özet, büyük gün başlıkları, her olay ayrı kart, kapalı-açılır "N villada misafir var".
      H) Hesap: "Villama bakıcı ekle" (villa seçimi → davet), Yardım: turu tekrar göster, 6 soruluk SSS, "Bize ulaşın".
      I) Ek düzeltmeler (`docs/qa/gorev18/ek-duzeltmeler.md`): turuncu/hardal renkler paletten çıktı (kaydet düğmeleri hep yeşil),
         detayda tutar tekrarı ve "Ödeme gir/Ödemeyi al" çift adı, villa başlığındaki "Sıradaki" tekrarı, 48 px dokunma alanları.
      · Kalanlar: "Bize ulaşın" için destek WhatsApp numarası (DESTEK_WHATSAPP) girilmeli; villa sırası şimdilik yalnız cihazda
        (aşağıda veritabanı taslağı); gerçek iPhone'da denenmedi.

- [x] Görev 19 — Yardımlı mod: her işlem rehberle, sürüklerken sayfa yenilenmesi hatası · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi (test: https://zeydusht.github.io/villa-takvimim/). Ayrıntı: `docs/GOREV19.md`,
      QA: `docs/qa/gorev19/` (README: hangi test, sonuç; `rehber/` her adımın 390×844 ve 360×740 görüntüsü, `surukle/`, `tur/`).
      A) Tek rehber motoru `www/rehber.js`: rehber = adım listesi (veri). Adım: hedef, metin, bekle (dokunus/deger/olay/ileri),
         atla_eger, hazirla/cikis, donus, istege, dokunulmaz, gizli. %60 perde + yuvarlak delik + nabız halkası; baloncuk sığan
         tarafta, hedefi gösteren okla; sayaç ●●○○, Geri, "Yardımı kapat". Perde yanlış dokunuşu yutar, baloncuk sallanır.
         Paneller içinde de çalışır (perde paneli kapsar); üstüne uyarı açılırsa bekler. Klavye açılınca görünen alana göre yerleşir.
         Delik hedefler arasında 280 ms kayar, baloncuk solarak yer değiştirir; "Hareketi azalt"a uyar. Bitişte büyük ✓ + titreşim.
         Tüm cümleler tek sözlükte (Rehber.M), İngilizceleri dil.js'te. Eski uygulama turu ve "Nasıl yapılır?" da bu motorla.
         Hesap → Yardım: "Yardımlı mod" (varsayılan açık). Aynı rehber 3 kez bitince bir kez "Bu işlem için yardımı kapatayım mı?";
         kapatılanlar Hesap'tan "Kapatılan yardımları geri aç" ile döner. Tercihler cihazda (vt-yardim).
      B) Rehberler: + Rezervasyon (tarihler → form kendiliğinden açılır → ücret → ad → kişi → telefon → kapora → kaydet), Teklif,
         Opsiyon, Fiyat gir, Paylaş, Ödemeyi al ve yerleştir, Alınan ödemeyi gir, Gider ekle, Fotoğraf ekle / Drive'dan al,
         Bakıcı ekle; villa ekleme sihirbazında her adımda üstte küçük ipucu. Tarihler seçiliyken haplar paneli hemen açar.
         Tarih adımlarında takvimin üstündeki hap sırası gizlenir (küçük ekranda takvim + baloncuk sığsın).
      C) Villa sıralarken sayfa yenilenmesi düzeldi: ortak sürükleme yardımcısı (villalar + fotoğraflar): 400 ms basılı tut,
         öncesinde parmak kayarsa normal kaydırma; sürüklerken sayfa kaydırması, aşağı çekip yenileme ve kenardan geri kilitli
         (yalnız bu sırada passive olmayan touchmove), kenara yaklaşınca liste kendi kayar. Yenilemede ilk 10 px ölü bölge.
      · Kendi bulduklarım: teklifteki %5/%10/%15 ve ödemedeki "Henüz değil" düğmeleri 44 px idi → 48 px.
      · Kalanlar: gerçek iPhone'da (klavye, titreşim) denenmedi; "Bize ulaşın" numarası hâlâ boş.

- [x] Görev 19B — Rehber ve klavye ince ayarı (Zeyd'in iPhone denemesinden) · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV19B.md`, QA: `docs/qa/gorev19b/` (README).
      1) Rehberde nabız yok: çerçeve sabit, ilk görünüşte 200 ms'de solarak belirir (takvimdeki ilk boş günün nabzı da kalktı).
      2) Çerçeve hedeften hedefe 450 ms, --egri-gecis ile tek harekette kayar (tek "delik" öğesi: konum transform, boyut
         genişlik/yükseklik; perde = 200vmax box-shadow). Baloncuk aynı anda, aynı eğriyle kayar; metin 120 ms çapraz geçiş.
         Ölçüm: geçişte kareler ortalama 16,7 ms, en uzun 16,9 ms.
      3) Kaydırmada gecikme yok: rehber katmanı hedefin kaydırma kabının içinde (sayfa: belge; panel: panelin kendisi; sabit öğe:
         ekran). Ölçüm: 10 kare kaydırmada çerçeve–hedef farkı 0 px (sayfada ve panelde).
      4) Klavye: panel açıkken arkadaki sayfa kilitli (body position:fixed, konum saklanır, kapanınca geri döner). Klavye açılınca
         panelin alt kenarı klavyenin hemen üstünde (--klavye; uygulamada @capacitor/keyboard, resize: none, keyboardWillShow;
         web'de visualViewport). Odaklanan alan yalnız gerekiyorsa 250 ms'de kaydırılır. Rehber açıkken odaklı alan rehberin
         hedefi olur, baloncuk alanı kapatmaz. Tüm yazı alanları ≥ 16 px.
         GERÇEK İPHONE'DA TEST EDİLECEK (iOS'un klavye açılırken web görünümünü kaydırması emülasyonda yok).
      5) İki standart eğri (:root): --egri-gecis (yer değiştirme, kapanış) ve --egri-giris (belirme); paneller, ekran geçişleri,
         sihirbaz, bildirimler, rehber ve misafir sayfası bunları kullanıyor (açılış animasyonuna dokunulmadı).

- [x] Görev 20 — Rehber düzeltmeleri, tarih seçim paneli, form sadeleştirme (Zeyd'in iPhone kaydından) · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV20.md`, QA: `docs/qa/gorev20/` (README, capraz-butonlar.md).
      A) Rehber: baloncuk hedefle asla çakışmaz (üstte → altta → yer yoksa görünen alanın en üstünde tek satır şerit
         "Misafirin adını yazın · Tamam"); klavye açıkken sabit "Kaydet" çubuğu formun sonunda akar (alanı örtmesin).
         Perde dokunuşu ve kaydırmayı yutmaz: karartılmış yerden kaydırılabilir, hedef dışındaki dokunuşlar belge düzeyinde
         iptal edilir (baloncuk sallanır). "Bu işlemi biliyor musunuz?" sorusu ve işlem bazında kapatma kalktı; "Yardımı kapat"
         Yardımlı modu kapatır ("Yardım kapatıldı. Hesap → Yardım'dan tekrar açabilirsiniz.", 2 sn). Ücret kartında "Değiştir"
         → alan + "Tamam"; kartta açık düzenleme varken rehberde "İleri" pasif; kapora tutarında da "Tamam" (özet satırı).
         Rezervasyon ve opsiyon rehberine "Not" adımı.
      B) Rehbersiz takvim seçimi: ilk dokunuşta takvim ekranın ortasına (400 ms, --egri-gecis; tamamen görünüyorsa kaymaz,
         küçük ekranda seçili günler panelin üstünde). Panel büyük, alttan kayar (320 ms, --egri-giris); başlık kalın ve yeşil:
         "Çıkış gününü seçin" + "Giriş: 27 Kasım Cuma · 16:00". Aralıkta "27 → 28 Kasım · 1 gece", sağda büyük toplam,
         döküm satırı, 3 eşit buton; içerik 40 ms arayla belirir; ekranın geri kalanı %35 kararır (dokununca seçim kalkar).
         Toplam = geceler + kısa konaklama (depozito hariç), tek yerde: `www/fiyat.js` (uygulama ve misafir sayfası).
      C) Rezervasyon formundan "Teklif olarak gönder" / "Fiyatı mesajla gönder", paylaşım panelinden "Özel teklif oluştur" kalktı.
      D) Klavye: dokununca odak bizde (önce panel içi kaydırma, sonra focus({preventScroll:true})); panel klavyeyle birlikte
         kayar; klavye kapanınca panel yerinde kalır (gerekirse altına boşluk). GERÇEK İPHONE'DA TEST EDİLECEK.

- [x] Görev 21 — Rehber: sabit odak şeridi (pencere sabit, sayfa kayar) · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV21.md`, ölçümler: `docs/qa/gorev21/olcum.md`.
      20.1'deki "en üste yapışan şerit" ve hedefi en üste kaydırma kaldırıldı. Yerine ODAK HATTI: hedefin alt kenarı klavye
      açıkken klavyenin 12 px üstünde, kapalıyken görünen alanın alttan %28'inde (panelde sabit "Kaydet" varsa onun 16 px
      üstünde). Baloncuk hedefin 8 px üstünde, hedefin genişliğinde. "İleri"de pencere ve baloncuk yerinde kalır, arkadaki
      içerik 420 ms kayar (--egri-gecis); pencere aynı karede yeni boya geçer; metin 120 ms çapraz geçiş. Uzun hedef (takvim,
      ücret kartı) hatta sığmazsa ikisinin birlikte görüneceği en düşük konum. Kaydırma yetmezse geçici boşluk (bitince yumuşakça
      kalkar). Panel açılırken içerik baştan son yerine konur (önce yukarı fırlayıp geri gelme yok). Klavye açılıp kapanınca
      hat klavyeyle birlikte hareket eder (250 ms). Elle kaydırmada pencere hedefi gecikmesiz izler. Tarih adımlarında alttaki
      seçim paneli ve sekmeler gizli (takvim + baloncuk küçük ekranda sığsın); yalnız "Geri" varsa baloncuğun üst satırında.
      GERÇEK İPHONE'DA TEST EDİLECEK (iOS klavye animasyonuyla eşzamanlılık).

- [x] Görev 22 — Rehberi kapatmak geçici · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV22.md`, QA: `docs/qa/gorev22/README.md`.
      Baloncuktaki "Yardımı kapat" yerine sağ üstte "✕ Kapat": yalnız o anki rehber kapanır (200 ms solar, bildirim yok),
      form/panel açık kalır, Yardımlı mod değişmez; sonraki işlemde rehber yine baştan gelir (20.3 kuralı değişti).
      Rehberi olan panellerin başlığının yanında "?" (circle-help, 48 px): o işlemin rehberini kalınan adımdan (bilinmiyorsa
      ilk boş alandan) tek seferlik açar; Yardımlı mod kapalıyken de görünür, rehber açıkken görünmez. Kalıcı kapatma yalnız
      Hesap → Yardım → Yardımlı mod ("Açıkken her işlemde adım adım yardım gösterilir."). Geçiş: cihazdaki "vt-yardim" kaydı
      bu sürümde bir kez sıfırlanır (mod açık; eski işlem başına kapatma kayıtları silinir; işaret: s:22).

- [x] Görev 23 — Rehber hataları: telefon alanı klavye altında, kapora adımında "çökme" · Claude Code (16 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV23.md`, sebep: `docs/qa/gorev23/sebep.md`,
      testler: `docs/qa/gorev23/test.md`.
      Sebep 1: rehber klavyedeki değişimi yalnız tek karede 40 px'ten büyük sıçramada fark ediyordu; kademeli açılan klavye ve
      sonradan gelen "Otomatik doldur" çubuğu (telefon alanı) kaçıyordu; uygulamada klavye yüksekliği keyboardWillShow'dan
      saklanıyordu. Artık odak hattı ve panelin alt kenarı her seferinde güncel visualViewport'tan; görünen alanın her
      değişiminde yeniden hizalama (büyük sıçrama 250 ms, küçük adımlar aynı karede). keyboardDidShow yalnız doğrulama/yedek.
      Sebep 2 (kapora): klavye açıkken baloncuk düğme satırının üstüne oturuyor, sağ üstteki "Yardımı kapat" tam kapora
      düğmesinin üstüne geliyordu; düğmeye dokunan rehberi (ve Yardımlı modu) kapatıyordu. Konsolda hata yoktu. Kapora iki adım:
      (a) düğme satırı, düğme açılınca kendiliğinden (b) tutar alanı (odak, klavye, odak hattı); düğme kapalıysa (b) atlanır.
      Genel: hedef her karede seçiciyle bulunur, ResizeObserver ile içerik kayınca yeniden hizalama, hedef 300 ms'de yoksa adım
      atlanır (konsola uyarı), rehberde yakalanmamış hata olursa rehber sessizce kapanır (form kullanılabilir kalır).
      GERÇEK İPHONE'DA TEST EDİLECEK (iOS'un resize olaylarının gerçek sırası).
      (Görev 24'te klavye hizalaması baştan sadeleştirildi; yukarıdaki "her değişimde yeniden hizalama" ve ResizeObserver kalktı.)

- [x] Görev 24 — Klavye ve rehber sadeleşti, takvim odağı, beyaz ekran · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV24.md`, ne kaldırıldı: `docs/qa/gorev24/sadelestirme.md`,
      testler: `docs/qa/gorev24/test.md`, regresyon: `docs/qa/gorev24/README.md`.
      24.1 tek klavye kuralı (index.html `klavyeyeHizala`, başka klavye hizalama kodu yok): odakta hiçbir şey kaymaz; klavye
      oturunca (görünen alan 120 ms sabit / uygulamada keyboardDidShow) TEK kaydırma, 300 ms --egri-gecis: alanın altı görünen
      alanın 12 pt üstüne; alan zaten görünüyorsa kaydırma yok; klavye yoksa (masaüstü) kaydırma yok. Rehber açıksa pencere ve
      baloncuk alanla birlikte (Rehber.klavyeKutu); rehber klavyenin oturmuş hâlini kullanır. Klavye kapanınca panel kendi yerine
      300 ms'de iner. Panel artık ekranı kaplar; klavye payı panelin beyaz alt dolgusu (.sheet padding-bottom, --klavye):
      klavye kapanırken arkadan takvim görünmez. Kaldırılanlar: onceKaydir, alanGoster (4 çağrı), 20.9 klavyeBosluk,
      .overlay bottom geçişi, rehberde visualViewport resize/scroll dinleyicileri, her karede hatDenetle, ResizeObserver
      zinciri, geçiş sonrası düzeltme.
      24.2 ücret kartında "Değiştir" açıkken rehber hedefi o fiyat alanı + Tamam ("Yeni tutarı yazın, sonra ‘Tamam’a
      dokunun."); Tamam'da yine tüm kart, kart zıplamaz. Değiştir odağı sayfayı kaydırmaz.
      24.3 takvimde giriş günü seçilince takvimin tamamı panelin üstündeki alanın ortasına (400 ms); sığmazsa son satırları
      panelin 8 pt üstünde, seçili gün görünür. Giriş günü seçiliyken de takvim dışı %35 kararır.
      24.4 manifest zemin/tema #10180D; www/img/acilis/ 11 iPhone açılış görseli (apple-touch-startup-image, logo web
      açılışının ilk karesiyle aynı yer ve boyut, durum çubuğu payı dahil). Zeyd ana ekrandaki simgeyi silip yeniden eklemeli.
      GERÇEK İPHONE'DA TEST EDİLECEK (klavye olaylarının sırası, açılış görselinin gösterilmesi ve durum çubuğu payı).
      (24.3'teki takvim kaydırması iPhone'da çalışmıyordu; Görev 25'te yeniden yapıldı.)

- [x] Görev 25 — Takvim seçiminde iki aşamalı otomatik konumlama · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV25.md`, sebep: `docs/qa/gorev25/sebep.md`,
      testler: `docs/qa/gorev25/README.md`.
      Sebep: 24.3'teki kaydırma her karede kendi yazdığı sayfa konumunu geri okuyup 2 px'ten fazla fark görünce "kullanıcı
      kaydırdı" sayıp duruyordu; iPhone'da sayfanın kaydırma konumu geç bildirildiği için 3–5 px'te duruyordu (taklitle
      yeniden üretildi). Görev 24 testi de "sayfa en üstte" durumunu denememişti (test yardımcısı günü önce ortaya kaydırıyordu).
      Yeni: takvimKonumla — aşama 1 (giriş günü): ay başlığı üst çubuğun 8 pt altına; sığmazsa ızgaranın son satırı panelin
      12 pt üstüne. Aşama 2 (çıkış günü): ızgaranın son satırı panelin 12 pt üstüne; ızgara sığmazsa seçili satırlar ortada.
      Panelin animasyonu bitince, gerçek yeri ölçülerek; tek hareket 400 ms --egri-gecis; konum geri okunmaz, kullanıcının
      dokunuşu/kaydırması animasyonu bırakır. Seçim kalkınca sayfa yerinde kalır (panel payı gerekmeyene kadar kalır: secPay).
      Rehberli seçimde konumu rehber verir (alt panel gizli, baloncuk takvimin üstünde).
      GERÇEK İPHONE'DA TEST EDİLECEK.
- [x] Görev 26 — Akıcılık, bugün işareti, kademeli girişler, tam denetim, yazı boyutu, stil rehberi · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV26.md`, testler: `docs/qa/gorev26/README.md`.
      Denetim raporu: `docs/DENETIM.md` (Ö1/Ö2 bulguları düzeltildi; Ö3 listesi Zeyd'in seçimini bekliyor).
      Stil rehberi: `docs/STIL.md` (renkler, yazı boyutları, düğmeler, ikonlar, boşluklar, hareket süreleri, terimler).
      Bundan sonraki işler STIL.md'ye uyacak; değerler index.html'de CSS değişkenlerinde.
      26.1: gün seçiminde ve panel açmada gereksiz yeniden hesaplamalar kaldırıldı (ızgara yalnız değişen hücreleri yazar,
      odak karartması yalnız yerleşim değişince konumlanır). Ölçüm Chrome iziyle; kare düşmesi gerçek iPhone'da görülmeli.
      26.2: bugün her zeminde kırmızı çerçeve (--bugun), lejantta da. 26.3–26.4: ekranlarda kartlar sırayla gelir;
      misafir sayfasında aşağı kaydırınca bölümler belirir. 26.6: silmelerde "Geri al", çevrimdışı şeridi,
      küçük düğme/yazı düzeltmeleri, yeni rehberler ve "?" düğmeleri. 26.7: Hesap → Görünüm → Yazı boyutu
      (Normal/Büyük/Çok büyük; iPhone'da büyük yazı açıksa bir kez önerilir). 26.8: STIL.md.
      Veritabanına dokunulmadı. GERÇEK İPHONE'DA TEST EDİLECEK (akıcılık, sistem yazı boyutu, çevrimdışı).

- [x] Görev 27 — Müsaitlik arama: "17–21 arası hangi villam boş?" · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi (her madde ayrı commit). Ayrıntı: `docs/GOREV27.md`, testler: `docs/qa/gorev27/README.md`.
      Takvim sekmesinin üstünde "Hangi villam boş?" kartı (Villalarım başlığında büyüteç de var) → tam ekran panel: sade takvim
      (18.1 kuralı, 18.2 görünüm), hızlı seçim (bu / gelecek hafta sonu, 7 gece), isteğe bağlı kişi sayısı → sonuç: boş villalar
      toplam fiyatla (20.7 konaklamaHesap), eksik fiyat, kural engeli, kısmen boş, hiç yoksa en yakın boşluk; kartta Rezervasyon ·
      Teklif · Opsiyon (form kapanınca sonuca dönülür); "Seç ve gönder" → düzenlenebilir WhatsApp mesajı.
      Villa sayfası bağlantıları ?giris=…&cikis=… ile o tarihleri seçili açar (g.html). DİKKAT: villa sayfaları Netlify'da;
      g.html'deki bu değişiklik Netlify'a yüklenene kadar bağlantılar tarihleri seçili açmaz (sayfa yine açılır).
      Yeni ayar: Villa bilgileri → "En az konaklama (gece)" + dönem kuralları (GOREV27'deki "Görev 15.9 dönem kuralı" uygulamada
      yoktu). villalar.bilgi içinde (enAz, enAzDonem); veritabanı yapısı değişmedi. Bakıcıda arama fiyatsız.
      GERÇEK İPHONE'DA TEST EDİLECEK (tam ekran panel, WhatsApp'ın açılması).
- [x] Görev 28 — Müsaitlik arama düzeltmeleri · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi. Ayrıntı: `docs/GOREV28.md`, sebep: `docs/qa/gorev28/sebep.md`, testler: `docs/qa/gorev28/README.md`.
      28.1: Villalarım başlığındaki büyüteç kaldırıldı (başlık satırı 18.15'teki hâlinde); arama yalnız Takvim sekmesinin üstünde.
      28.2 sebep: arama paneli önceki tarihleri saklıyordu; rehber tarih adımlarını atlayıp yalnız "Boş villaları göster" düğmesini
      açık bırakıyor, takvime dokunuşları yutuyordu (kullanıcı kilitleniyordu). Düzeltme: panel her açılışta temiz ("Son arama: …
      · tekrar ara" bağlantısı var); rehber seçim durumuna göre başlar ve kendini ayarlar; rehber motoruna `serbest` (deliğin
      dışında dokunulabilen yerler) eklendi; villa her açılışta seçim temiz (eski aralık ve alt panel geri gelmiyordu).
      GERÇEK İPHONE'DA TEST EDİLECEK.
- [x] Görev 29 — Ölçüm, yönetim paneli, App Store hazırlığı · Claude Code (17 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi (29.1–29.7 ayrı commit). Ayrıntı: `docs/GOREV29.md`, testler: `docs/qa/gorev29/README.md`.
      ÖNCE: `docs/VERITABANI_GOREV29.sql` Supabase'e uygulanmalı (ürün yöneticisi). Uygulanana kadar: ölçüm istekleri sunucuda
      reddedilir (uygulama etkilenmez, sessizce atılır); yönetim istatistikleri "sunucu güncellemesi bekleniyor" der.
      29.1 olcum.js: VT.olay, izinli olay listesi, yalnız sayı / evet-hayır / listeden değer; Hesap → Gizlilik → "Kullanım
      istatistiklerini paylaş". Sürüm config.js'te (surum: 1.0.0). 29.2 hata türü + dosya:satır (mesaj yok), oturumda en çok 5.
      29.3 Yönetim bölümü yalnız yöneticiye DOM'a eklenir: özet ve istatistikler, son görülme, sıralama, "Etkinliği gör" (onaylı).
      29.4 gizlilik metni. 29.5 iOS: PrivacyInfo.xcprivacy (projeye bağlı), InfoPlist.strings tr/en, MARKETING_VERSION 1.0.0.
      App Store Connect "App Privacy" yanıtları PrivacyInfo.xcprivacy ile aynı olmalı.
      29.6 yönetici iki adımlı doğrulama (TOTP) hazır; veritabanında aal2 kuralı AÇILMADI (Zeyd ve Berat kurduktan sonra açılacak).
      GERÇEK İPHONE'DA TEST EDİLECEK (TestFlight derlemesi, izin metinleri, QR okutma).
- [x] Görev 30 — Abonelik (istemci tarafı, şimdilik kapalı) + App Store metinleri + kalite turu · Claude Code (18 Kasım, gece görevi).
      Netlify'a yüklenmedi; GitHub'a gönderildi (30.1–30.6 ayrı commit). Kararlar: `docs/GECE_RAPORU.md`, testler: `docs/qa/gorev30/README.md`.
      Veritabanı (VERITABANI_GOREV29 ve 30) ürün yöneticisi tarafından 18 Kasım'da uygulandı. `sinir_acik` = false: kimse etkilenmez.
      30.1 Pro ekranı + `www/kosullar.html` + gizlilikte abonelik bölümü. 30.2 `www/magaza.js` (RevenueCat 14.1.0; config.js'te
      RC_IOS_KEY / RC_ANDROID_KEY boş → "Yakında"). 30.3 Pro ekranı yalnız sinir_acik ve villa_ekleyebilir=false iken (4. villa).
      30.4 Hesap → Üyelik. 30.5 yönetimde rozet, üyelik ver / kaldır (onaylı). 30.6 `supabase/functions/abonelik-webhook` (DEPLOY EDİLMEDİ).
      App Store: `docs/APPSTORE.md`, `docs/appstore-ekranlar/` (6 × 2 dil, 1320 × 2868).
      Abonelik açılmadan önce: mağaza ürünleri + RevenueCat + anahtarlar + webhook deploy + PrivacyInfo'ya "Purchase History".
- [x] Görev 31 — Tasarım dili 2.0: hareket, his, netlik · Claude Code (18 Kasım).
      Netlify'a yüklenmedi; GitHub'a gönderildi (31.1–31.14 ayrı commit). Testler ve kararlar: `docs/qa/gorev31/README.md`,
      videolar: `docs/qa/gorev31/video/`. Bütün değerler `:root` değişkenlerinde ve `docs/STIL.md`'de. Veritabanı değişmedi.
      31.1 panel 340 / 220 ms çekmece eğrisi, bildirim geçişi. 31.2 panellerde kademeli giriş. 31.3 basınca %97 (120 / 200 ms).
      31.4 tek titreşim tablosu (`TITRESIM_DILI`). 31.5 eşit genişlikte rakam, sayarak değişen toplam. 31.6 tik çizimi, "ilk" kartları.
      31.7 iskelet (300 / 400 ms), "Kaydediliyor… / Tekrar dene". 31.8 boş hâller. 31.9 sade hata metni, alan titremesi.
      31.10 gövde 17 px, en küçük 14 px, "? Nasıl?", "✕ Kapat". 31.11 ekranda tek ana düğme. 31.12 hızla çekip kapatma, lastik,
      kapanırken dokununca geri açılma. 31.13 `?yavas=3` (yalnız inceleme için).
      GERÇEK İPHONE'DA BAKILACAK: titreşimler (özellikle yeni `secim`), çekmece hissi, 17 px'lik yazı.
- [x] Görev 32 — Dış takvimler (Airbnb, Booking, Vrbo, Villasepeti; iCal), 10 dk ayırma, Kaydet'te anlık kontrol, çakışma alarmı
      · Claude Code (18 Kasım). Netlify'a yüklenmedi; GitHub'a gönderildi (32.1–32.9 ayrı commit). Testler ve açma adımları:
      `docs/qa/gorev32/README.md`.
      ÖNCE (ürün yöneticisi): `docs/VERITABANI_GOREV32.sql` uygulanır; `takvim-esitle` ve `takvim-ver` deploy edilir
      (`--no-verify-jwt`); `ESITLE_GIZLI` gizli değişkeni ve iki zamanlayıcı (10 dk "tam", 1 dk "dakika") kurulur.
      Uygulanana kadar uygulama bugünkü gibi çalışır, dış takvim bölümleri gizli kalır.
      Sunucu: `supabase/functions/takvim-esitle` (okuma, SSRF koruması, bekleyen onayı, çakışma ve ulaşılamıyor bildirimleri),
      `supabase/functions/takvim-ver` (bizden dışarıya .ics; misafir bilgisi yok). Ortak: `supabase/functions/_shared`.
      GERÇEK HESAPLARLA DENENECEK: Airbnb / Booking / Vrbo'nun gerçek linkleri ve bizim linkin o sitelere yapıştırılması.
- [x] Görev 33 — Dış satış düzeltmeleri (yarım gün, "Misafir bilgisi ekle" önce form), rezervasyon kaynağı ("Nereden geldi?",
      kanal etiketleri ve renkleri, komisyon), Gelir & gider'de kanal raporu, Misafirler (CRM), "Bağlamayı bize bırakın" (talep +
      yönetim paneli) · Claude Code (20–23 Kasım). 33.1–33.9 ayrı commit; Netlify'a yüklenmedi. Testler: `docs/qa/gorev33/README.md`.
      ÖNCE (ürün yöneticisi): `takvim-esitle` yeniden deploy (talep bildirimleri, yeni yerel siteler). Veritabanı uygulandı.
- [x] Görev 34 — Airbnb kalitesinde geçişler, 3D görseller, ad ("Villa Takvimim"), gizlilikte iletişim · 34.1–34.9 ürün yöneticisi
      (bulut), 34.10 videolar Claude Code (23 Kasım). Rapor ve videolar: `docs/qa/gorev34/README.md`. 3D görsellerin PNG'leri
      repoda değil (yalnız webp). GERÇEK İPHONE'DA BAKILACAK: arama açılışındaki bulanıklık (şu an ilk karede tam) ve kaydırma akıcılığı.
- [x] Görev 35 — 3D görseller her yerde (2. set: sihirbaz, sekme başlıkları, misafir sayfası; liste dolunca küçük görsel), misafir
      sayfasında canlı doluluk (`villa_doluluk`: dış satışlar ve bakıcının rezervasyonları dahil, 60 sn'de bir) · Claude Code
      (23 Kasım). 35.1–35.7 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev35/README.md`. Eski düz çizimler silindi.
- [x] Görev 36 — 3D görsel cilası: görsellerin arkasında hiçbir hâlde daire / zemin / gölge yok (misafir sayfasında da), boyutlar
      `:root`'ta tek tabloda (`--g3d-*`), başlık görselleri 3x ekranda 512 px, görseller başlık satırını itmiyor ve yazıyı bölmüyor
      (yer yoksa küçülüp kayboluyor), kaydırınca yarım kesik kalmıyor · Claude Code (23 Kasım). 36.1–36.6 ayrı commit; Netlify'a
      yüklenmedi. Rapor: `docs/qa/gorev36/README.md` (köşe + kenar ortası piksel denetimi, 320 / 390 / 430 × açık / gece × yazı boyutu).
- [x] Görev 37 — Sekme başlıklarında önce görsel sonra yazı (yazı hiç bölünmez; görsel alttaki öğeden en az 8 pt uzak, 36.7),
      dolu / boş etiketleri "Villa ekle" satırında (sığmazsa alt satırda sola yaslı), boş ekranda tek ve büyük (192 pt) görsel
      · Claude Code (23 Kasım). 37.1–37.5 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev37/README.md`.
      Sınır: 320 pt genişlik + çok büyük yazıda boş Villalarım'ın "Villa ekle" düğmesi ilk ekrana sığmıyor (kaydırınca görünür).
- [x] Görev 38 — Başlık görseli kaybolma hatası düzeltildi, Villalarım / Takvim / Hesap başlığı sayfanın tam ortasında (görsel solunda)
      · Claude Code (24 Kasım). 38.1–38.4 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev38/README.md`.
      Gerçek sebep: boş hâlde görsel gizliyken `baslikGuncelle()` yüksekliğini 0 ölçüp görsele kalıcı `opacity:0` yazıyordu;
      ancak kaydırınca siliniyordu (WebKit ve Chromium'da aynı). Artık görselin görünüp görünmeyeceğine JS karar veriyor
      (`baslikGorselDurum` → `h1.gorselGizli`), CSS `:has()` / container sorgusu yok. Testler webkit + chromium.
- [x] Görev 39 — İçerik bölümü başlıklarında çizgi ikon yerine 3D görsel (villa sayfası, Gelir & gider, misafir kartı);
      yazı görselin dikey ortasında, boş bölümde çizgi ikon geri gelir · Claude Code (24 Kasım). 39.1–39.6 ayrı commit;
      Netlify'a yüklenmedi. 8 yeni görsel `codex exec` ile (`docs/CODEX_3D_GORSELLER_3.md`). Rapor: `docs/qa/gorev39/README.md`.
      Hesap'taki ayar başlıkları çizgi ikonla kaldı.
- [x] Görev 40 — Villa sayfası üst kartında büyük kare fotoğraf (dokununca galeri, yoksa "Fotoğraf ekle"), yeni `bolum-teklif`
- [x] Görev 40 (veritabanı, PM uyguladı 25 Kasım) — `VERITABANI_GOREV40.sql`: 17:00 otomatik "giriş yaptı" kaldırıldı; 15:00 "16:00'da X gelecek · 1 saat kaldı" (yerleştirildiyse gitmez); "Misafiri yerleştir" anında bildirim (`tr_yerlesme_bildir` → `bildirim_anlik` → `bildirim_tetikle`; sahibe ödeme durumu, bakıcıya sadece "yerleşti", işaretleyene gitmez); 18:00 "yerleştirildi mi?" hatırlatması. Test edildi (geri alınan işlemde).
      görseli, sekme başlığı görselleri sola yaslı ve aynı yükseklikte, Villalarım'da "Bugün ve yarın" yerine arama (4+ villa;
      dolu / boş süzgeci), giriş yeşil / çıkış kırmızı, gri alana dokununca pencere kapanır (kaydedilmemiş değişiklik sorulur),
      yeni Ödemeler ekranı (Alınacak · Alınan · Kalan, ödeme listesi), hizalı tutar satırları · Claude Code (24 Kasım).
      40.1–40.9 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev40/README.md`. "Fazla alındı" turuncu yerine lacivert
      (sıcak renk yasağı). ÖNCE (ürün yöneticisi): `docs/VERITABANI_GOREV40.sql` (giriş bildirimleri) henüz uygulanmadı.
- [x] Görev 41 — Ödemeler tek bakışta (tam / eksik / fazla / hiç; fazla ödemede "tamamı alındı" yok), Sıradaki kartının rengi
      ödeme ve yerleştirme durumunu söylüyor (bekliyor amber, tam yeşil, eksik / fazla kırmızı, çıkış nötr; Ajanda da aynı), detayda
      "Nasıl?" yok, alttan açılan pencereler sağa sola ve aşağı kaymıyor, içerik en üstteyken aşağı çekince pencere kapanıyor,
      "Yerleştirildi · 11:45" / "Çıktı" satırında "Geri al" yerine "Düzenle" (saat değiştir / geri al) · Claude Code (24–25 Kasım).
      41.1–41.7 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev41/README.md`. Amber yalnız Sıradaki "bekliyor" hâlinde
      (STIL.md'de sarı yasağının tek istisnası).
- [x] Görev 42 — Büyük yazıda okunabilirlik: kelime asla bölünmüyor ("Villa bilgileri" artık harf harf alt alta dizilmiyor),
      yazı sütunu en az ≈ 8 harf, satırlarda sağdaki etiket / tutar sığmazsa başlığın altına iniyor, büyük yazıda "✕ Kapat" yerine
      yuvarlak ×, Ödemeler / Fiyatlar / fotoğraf kutuları dar yerde alt alta · Claude Code (25 Kasım). 42.1–42.5 ayrı commit;
      Netlify'a yüklenmedi. Rapor: `docs/qa/gorev42/README.md` (önce / sonra görüntüleri). Kalıcı test
      `docs/qa/gorev42/test/okunabilirlik.js`: 43 ekranda 0 bölünmüş kelime / 0 dar / 0 taşma (öncesi 124 / 210 / 8).
      Sapma: "dar" kuralı paragrafın kısa son satırını saymıyor; × Kapat 48 pt (dokunma alanı kuralı).
- [x] Görev 43 — Ödeme durumu tek kural, her yerde aynı renk (tam yeşil ✓, eksik / hiç alınmadı amber !, fazla kırmızı ⚠; detay,
      "Ödemeler" düğmesi rozetli, Ödemeler ekranı, Sıradaki, Ajanda, liste, Gelir & gider), soldan kaydırarak geri (ekran parmağı
      takip eder, arkadaki ekran -%25'ten gelir), geri düğmesi "‹ Villalar" (sığmazsa yalnız ok), tutarlarda ₺ bölünmez
      · Claude Code (25 Kasım). 43.1–43.5 ayrı commit; Netlify'a yüklenmedi. Rapor: `docs/qa/gorev43/README.md`.
      Kenar hareketi ana ekrana eklenmiş uygulamada / Capacitor'da; Safari sekmesinde Safari'ninki kalır. Misafir kartı pencere
      olduğu için orada kenar hareketi yok. GERÇEK İPHONE'DA BAKILACAK: kenardan kaydırma hissi (takip, yaylanma, fiske).
- [x] Görev 44 — Başlık görseli filtreyle / boş hâlde kaybolmuyor (yalnız yer yoksa gizli), akıcılık (zorunlu layout tekrarları,
      content-visibility, bulanıklık kalktı, iOS 120 Hz anahtarı; en kötü kare villa girişi 1083 → 233 ms, CPU 4x yavaş), Villalar ve
      Hesap başlık görselleri yeniden (yatay, Takvim'le aynı stil; oran 1,31 / 1,38) · Claude Code (25 Kasım). 44.1–44.4 ayrı commit;
      Netlify'a yüklenmedi. Rapor: `docs/qa/gorev44/README.md`, ölçüm `performans.md`, adaylar `www/img/3d/aday/`.
      Kalan: ekran açılışının ilk karesi hâlâ 50 ms'yi geçiyor (büyük ekranı parça parça çizmek ayrı iş). Görev 43.1'de silinen
      `odemeTam` (giriş günü detay hatası) 44.2'de düzeltildi. GERÇEK İPHONE'DA BAKILACAK: akıcılık, 120 Hz.
- [x] Görev 45 — Cloudflare Pages'e geçişe hazırlık (villatakvimim.com) ve WhatsApp önizlemesi · Claude Code (27 Kasım). 45.1–45.7
      ayrı commit; Netlify'a yüklenmedi, veritabanına dokunulmadı. Adres hâlâ `villatakvim.netlify.app`.
      45.1: `/* → g.html` kuralı Cloudflare'da her adresi (config.js, resimler dahil) /g'ye yönlendiriyordu. Kural `www/_redirects`'ten
      `netlify.toml`'a taşındı; Netlify CLI bu dosyayı yayınla birlikte yüklüyor, davranış aynı. Cloudflare'da `functions/[[yol]].js`
      (dosya yoksa g.html, 200), `www/_routes.json` (dosyalar Function'a uğramaz), `www/404.html` (Function çalışmazsa yedek).
      45.2: adres tek yerde (`config.js` siteUrl); davet adresi `davetUrl` (hâlâ test sitesi, eskisi gibi); `npm run alan-adi`.
      45.3: `destekPosta` (boş → "yakında eklenecek"). 45.4: `docs/YAYIN.md`. 45.5: `docs/ALAN_ADI_GECIS.md`.
      45.6: WhatsApp/iMessage önizlemesi — Cloudflare'da villaya özel og etiketleri ("Villa Salta · Kalkan", kapak fotoğrafı);
      Netlify'da genel etiketler + `www/img/paylasim-genel.jpg`. Rapor: `docs/qa/gorev45/README.md`, taklit `onizleme.png`.
      GEÇİŞ İÇİN BEKLEYEN: domain + Cloudflare Pages bağlantısı + Supabase adresleri (Site URL / Redirect URLs).
      Not: `robots.txt` her şeyi kapatıyor (Disallow: /). WhatsApp/iMessage önizlemeyi telefondan çektiği için etkilenmez;
      Facebook/Telegram gibi robots'a bakan önizlemeler görmeyebilir. Gerekirse ayrı karar. (46.2'de çözüldü.)
- [x] Görev 46 — villatakvimim.com geçişi HAZIR (yayınlanmadı) · Claude Code (27 Kasım). 46.1–46.6 ayrı commit; Netlify'a ve
      `canli` dalına yayın yapılmadı, veritabanına dokunulmadı. 46.1: `siteUrl` ve `davetUrl` → https://villatakvimim.com,
      `destekPosta` → destek@villatakvimim.com, `npm run alan-adi`, sw.js `vt-2026-11-27-46`, cap sync (davet linki yerel
      Cloudflare'da denendi). 46.2: robots.txt önizleme botlarına açık (facebookexternalhit, WhatsApp, TelegramBot …), diğerlerine
      kapalı; noindex başlıkları aynen. 46.3: `paylasim-genel.jpg` yeni villa görseliyle (57 KB). 46.4: `netlify-yonlendirme/_redirects`
      (301! → villatakvimim.com), `docs/YAYIN.md` geçiş sırası. 46.5: `docs/APPSTORE.md` adresleri (…/gizlilik, …/kosullar; canlıda 200).
      46.6: `docs/ALAN_ADI_GECIS.md` işaretlendi.
      YAYIN GÜNÜ (Zeyd "yayınla" deyince, docs/YAYIN.md → "Geçiş yayını"): 1) `git push origin main:canli` 2) Netlify'a yalnız
      `netlify-yonlendirme/` 3) PM: Supabase Site URL → https://villatakvimim.com. Ayrıca: destek@ e-posta yönlendirmesi (PM),
      www.villatakvimim.com şu an yönlenmiyor, aynı siteyi açıyor (isteğe bağlı Redirect Rule). Yayına kadar uygulama ve test sitesi
      yeni adresle link üretir; canlı Cloudflare sitesi Görev 45 sürümünde ama aynı paylaşım adlarını açtığı için linkler çalışır.
- [x] iOS riskleri (docs/IOS_YAYIN_DERSLERI.md, "Claude Code için yapılacaklar" 1–9) · Claude Code (27 Kasım). Yayın, TestFlight,
      App Store Connect ve veritabanı yok. ios.yml: arşiv → .ipa (ExportOptions `destination=export`) → `ios/ci/imza-duzelt.sh`
      (İ: 49cc87 → c4b0, yeniden imza, verify) → `altool --validate-app` → `altool --upload-app`; isteğe bağlı `IOS_DIST_P12` /
      `IOS_DIST_P12_SIFRE` sırrı (tek dağıtım sertifikası). Info.plist: `NSPhotoLibraryAddUsageDescription` (TR/EN) eklendi;
      şifreleme NO, iPhone-only, diğer izin metinleri zaten vardı. `.gitattributes` (LF), `.gitignore` (p12, profil, .env, tarayıcı
      profilleri). App'te gizlenen: bildirim ayarı, Pro/üyelik (mağaza kapalıyken), "Bize ulaşın"daki "yakında" → destek e-postası.
      Ad: görünür "Villa Takvim" yoktu; yedek dosya adları `villa-takvimim-…json`. `docs/IPHONE_KONTROL.md` hazır. sw `vt-2026-11-27-ios1`.
- [x] Görev 47 — TestFlight'a gönderilebilir hâle getir · Claude Code (28 Kasım). TAMAM: build 278 TestFlight'a yüklendi
      (run 46085313638, Delivery UUID ca044be6-9950-40e4-8ec3-4fc8ef659916). Kendi .p12 sertifikamızla imza kuralı zaten doğru
      çıktı (c4b0, "satisfies its Designated Requirement"), düzeltme gerekmedi; İ hatası yalnız Apple'ın bulut imzasında oluyor.
      altool doğrulama: hata yok, 1 uyarı (90725, iOS 27 SDK Nisan 2027). Ayrıntılı geçmiş:
      47.1: gh kuruldu; `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`, `ASC_KEY_P8` Secrets'a eklendi (Zeyd'in verdiği değerler;
      .p8 İndirilenler'de kaldı, repoya kopyalanmadı). 47.2: ios.yml elle tetiklendi (run 46083515964, build 275): arşiv TAMAM,
      .ipa dışa aktarma DURDU → "Cloud signing permission error", "No signing certificate iOS Distribution", "No profiles for
      com.zeydtekin.villatakvim". Anahtar bulut imzalama yetkisine sahip değil: App Store Connect → Users and Access →
      Integrations → Team Keys'te ROLÜ ADMIN olan yeni anahtar gerekiyor (sonra ASC_KEY_ID ve ASC_KEY_P8 güncellenir).
      Zeyd Admin anahtar T7Q3ZFT98L'yi oluşturdu, iki sır güncellendi. Run 46084159980 (build 276): arşiv TAMAM, .ipa TAMAM,
      imza kontrolü DURDU: Capacitor.framework, Cordova.framework ve App.app'te kural bozuk (49cc87, İ harfi; §1 tahmini doğru).
      Bulut imzası kullanıldığı için sertifikanın özel anahtarı makinede yok, yeniden imzalanamadı. Çözüm: kendi "Apple
      Distribution" sertifikamız (.p12) Secrets'a (§2). Apple doğrulaması ve TestFlight yüklemesi henüz çalışmadı. 47.3: zaten vardı (`docs/appstore-ekranlar/`,
      6 TR + 6 EN, 1320 × 2868). 47.4: zaten vardı (`docs/APPSTORE.md` → App Privacy, Review Notes; demo hesap satırı boş).
      App Store Connect'te "Villa Takvimim" kaydı açılıp açılmadığı kontrol edilemedi (Apple sitesine girilmedi).
- [x] Görev 48 — Rehber ve karartma akıcılığı, titreşim, rehber daha az ısrarcı · Claude Code (28 Kasım). 48.1–48.4 ayrı commit, `[skip ci]`
      YOK (her biri TestFlight derlemesi). Veritabanı ve yayın yok. Test: `docs/qa/gorev48/` (webkit).
      48.1: pencere karartması ayrı katman (`.overlay::before`), yalnız saydamlık (eskiden zemin rengi her karede değişiyordu);
      aşağı çekmede duraklatılmış animasyon (`perdeYaz`). Rehber perdesi 200vmax gölge yerine 4 düz renk parçası (transform),
      baloncuk transform ile, boy ölçümü önbellekte, katman boyu 12 karede bir. Hesap → Gelişmiş → "Akıcılık göstergesi" (yalnız
      yönetici; `vt-fps`). WebKit'te CPU 4x yapılamadı (yöntem ve tablolar `performans.md`): WebKit 3x'te rehber adım geçişinde
      33 ms'yi geçen kare 39 → 1, rehber açılışında en kötü kare 62 → 42 ms; pencere çekmede Windows-WebKit'te kötüleşti
      (yazılım birleştirme), telefonda göstergeyle doğrulanmalı.
      48.2: TITRESIM_DILI: sekme impact LIGHT; ana düğme basınca, kart, pencere açılınca LIGHT; çekme eşiği MEDIUM, kenardan geri
      eşiği LIGHT; segment selection. Kaydırmada yok, 80 ms tekrar yok, asenkron; yalnız uygulamada (`html.native`).
      48.3: tanıtım 4 adım, yalnız gösterir; her adımda "Rehberi kapat" + "İleri" (aynı boy), ✕ kalktı; yazı / düzenleme adımında
      "Bu adımı geç" (asla pasif değil), yazı adımı dokunuşu engellemez; lime ok (3 kez sallanır); ipuçları hesaba bağlı bir kez
      (`vt-ipucu:<hesap>`), işi yapan kullanıcıya hiç, 2 kez kapatınca susar; Yardımlı mod yeniden açılınca sıfırlanır;
      Hesap → Yardım → "Tanıtımı baştan göster". 48.4: rehber 20 / titreşim 15 kontrol 0 hata; demo-yedek.json'a rezervasyon
      renkleri. sw `vt-2026-11-28-48d`.
- [x] Görev 49 — "Belgeden doldur": rezervasyon belgesini Claude Haiku 5.5 ile okuma · Claude Code (30 Kasım). 49.1–49.5 ayrı commit;
      49.1 ve 49.5 `[skip ci]` (uygulama değişmedi), 49.2–49.4 TestFlight derlemesi. Veritabanı şeması ve yayın yok; fonksiyon DEPLOY EDİLMEDİ.
      49.1: `supabase/functions/rezervasyon-oku/` (index.ts bağlar, oku.ts iş, oku_test.ts ağsız Deno testi). POST + oturum; profiller
      onay = true ve askida = false değilse 403; dosya ≤ 5 MB, PDF ≤ 4 sayfa (kütüphanesiz sayım), metin ≤ 8.000; ilk baytlarla tür
      kontrolü; günde 30 okuma: `olaylar`'a servis anahtarıyla `ad = 'belge_okuma'` (GOREV49 "tur" diyor ama tabloda sütun `ad`;
      yalnız kullanıcı + olay adı). Anthropic Messages API (fetch, `anthropic-version: 2023-06-01`), `claude-haiku-5-5`, tek araç
      `rezervasyon_bilgisi` + `tool_choice` zorunlu (Haiku 5.5 kabul ediyor; düşünme o zaman atlanır), max_tokens 600, 25 sn.
      Cevap sunucuda temizlenir (telefon +90…, TR/EN tutar, tarih, kaynak KANAL_SIRA ya da diger, para birimi). Belge ve sonuç
      saklanmaz; günlüğe yalnız hata türü. 49.2: yeni rezervasyon, Airbnb bloğundan misafir bilgisi (aynı form) ve düzenleme formunda
      en üstte "Belgeden doldur" (yalnız girişliyken). Uygulamada Fotoğraf çek · Galeriden seç · Dosya (PDF) · Metni yapıştır; webde
      Dosya ya da fotoğraf (`application/pdf,image/*`) · Metni yapıştır. Resim istemcide 1600 px / JPEG 0,8. Yalnız boş alan dolar;
      dolu alanda "Belgede: …"; sarı vurgu (`::after`, yalnız opacity), `emin_olunmayanlar` → "kontrol edin"; özet satırı; tarih
      uyuşmazlığında sarı uyarı + "Belgedekini kullan" (Airbnb bloğunda tarih kilitli, yalnız uyarı); kilitli kaynağa dokunulmaz;
      TRY dışı tutar ve kapora alana yazılmaz, notla; hata metinleri, İptal, 40 sn istemci süresi; tek rehber ipucu (`belge`);
      titreşim `belge_tamam` basari / `belge_hata` uyari. Sarı / amber: ödeme dışında Görev 49'un istediği ikinci istisna.
      49.3: gizlilik.html bölümü (#belge) + yurt dışı işleme notu; Hesap → Gizlilik'te aynı metin (İngilizcesi dil.js);
      APPSTORE.md App Privacy notu; ilk kullanım onayı (Devam `vt-belge-onay` = evet; Vazgeç hatırlanmaz, yine sorulur).
      49.4: `docs/qa/gorev49/` Deno 5 test + webkit 24 kontrol 0 hata; 4 sahte belge; `canli-deneme.md`; 8 ekran görüntüsü.
      sw `vt-2026-11-30-49c`.
- [x] Görev 50 — belge hata metni + rehberde dokunuş sessizce ölmesin · Claude Code (30 Kasım). Veritabanı / Edge Function yok, canlı yok.
      SEBEP (Zeyd'in gördüğü): ilk açılış tanıtımının hedefli 3 adımı `dokunulmaz` + `bekle:"ileri"` idi; motor (rehber.js) deliğe de gri
      alana da dokunuşu iptal edip yalnız baloncuğu sallıyordu, ilerletmenin tek yolu "İleri" düğmesiydi (harness: 4 adımın 4'ünde de
      deliğe ve griye dokunuş "hiçbir şey"). Aynısı "Belgeden doldur" ipucunda (`#bd-ac` dokunulmaz). Belge onay penceresi `.overlay`
      olduğu için rehber zaten duraklıyordu (yutma yoktu); hedefsiz adımda (tanıtım 3) duraklama yoktu. Yazı adımında gri dokunuş
      arkaya geçiyordu, rehber açık kalıyordu.
      50.1: çevrimdışı → "İnternet bağlantısı gerekiyor."; çevrimiçi ama cevapsız (TypeError / CORS'suz 404) ya da gövdesiz 404 / 5xx →
      "Belge okuma şu an çalışmıyor. Biraz sonra tekrar deneyin ya da bilgileri elle girin."; sunucu `{hata}` → o metin. "henüz hazır
      değil" metni kalktı. İngilizcesi dil.js.
      50.2: rehber.js: gri alana dokunuş = "Rehberi kapat" (yalnız o rehber; Yardımlı mod aynı, kalınan adım saklanır, 2. kapatmada
      ipuçları susar — ✕ ile aynı) + hafif titreşim (`rehber_kapandi`) + bildirim "Rehber kapandı. Devam etmek için ? düğmesine
      dokunun."; dokunuş arkaya geçmez (iptal edilemeyen touchend sonrası tıklama da 600 ms yutulur). `dokunulmaz` adımda deliğe
      dokunuş = "İleri". Yeni adım seçeneği `dokununca_ilerle`: dokunuş uygulamaya geçer ve adım biter (belge ipucu: düğme ilk
      dokunuşta açılır). Duraklama: hedefli adımda hedef en üst panelde değilse, hedefsiz adımda adım başladıktan sonra panel
      açıldıysa; yakalayıcı duraklamayı dokunuş anında da denetler. Yazı adımı da artık gri dokunuşta kapanır (48.3'teki "engellemez"
      yerine). `serbest` alanlar aynı. 50.3: `docs/qa/gorev50/rehber-dokunus-test.js` webkit 18 kontrol 0 hata; gorev48 rehber-test
      20/20, gorev49 belge-test 24/24 (bağlantı kopması beklentisi yeni metne güncellendi). sw `vt-2026-11-30-50a`.
- [x] Görev 51 — videodaki ekran ve dokunuş sorunları · Claude Code (1 Aralık). Veritabanı / Edge Function yok, canlı yok.
      51.1: alttan açılan bütün pencereler (perde()) tek yerden: kaydırma alanı `env(safe-area-inset-top) + 12px` altından başlar
      (overlay'in üst kenarlığı; gri alana dokunmak yine kapatır); başlık + Kapat + tutma çizgisi `.sheetBas` yapışkan çubukta, kayınca
      ince ayraç (IntersectionObserver, kaydırma dinleyicisi yok). Klavye ve rehber hizalaması çubuğun altını görünen alan sayar.
      Müsaitlik (tam ekran) ve fotoğraf görücü hariç. 51.4: "Nasıl?" ve "Bu tarihler 10 dk…" çubuğun altında tek satırda (`.basAlt`).
      51.2: ay değişince yarım seçim silinmez; takvimin ilk / son satırı komşu ayın günleriyle dolar (soluk, dokunulabilir, fiyat ve
      doluluk görünür, seçim aynı kuralla boyanır). 51.3: ücret satırı tek satır (ad · tutar · kalem; dar yerde yalnız kalem,
      aria-label "Değiştir"), açılınca alan + Tamam aynı satırda; ad sığmazsa kelime kelime iki satır. 51.5: seçim çubuğunda tutar
      fosforlu kalem vurgusu, "konaklama" küçük, "Depozito ayrıca alınır" altta; eksik fiyatta uyarı rengi. 51.6: bildir() beyaz
      kart (başarı ✓ çizilerek / uyarı amber / hata kırmızı / bilgi), alttan yaylanarak, aşağı itince kapanır; 64 çağrının türü
      verildi; titreşim `bildir_*` (native.js'e ERROR eklendi). "Geri al" bildirimi de aynı kart. 51.7: rehberde yeşil ok yerine
      baloncuk kuyruğu + hedefte bir kez yayılan halka (hareket azaltmada yok); adım geçişinde eski yazı söner, sonra yeni gelir
      (230 ms). 51.8: akıcılık göstergesi gizliyken durur, 1 sn'den uzun kare (seçici açık) ölçümü sıfırlar; belge fotoğrafı
      decode() + toBlob ile, vurgu bitince alanlar yeniden yerleşmez, "Değiştir" açılırken ölçüm yok, rehber yazı geçişi konum
      okumaz (telefonda doğrulanmadı). 51.9: titreşimler yerinde; ekran kaydında titreşim yok, kayıt dışında denenmeli.
      Test: `docs/qa/gorev51/ekran-test.js` webkit 33 kontrol 0 hata; gorev48/49/50 testleri geçiyor (48'de ok kontrolü kuyruğa,
      titreşim testinde tarihe bağlı hücre ilk dolu hücreye çevrildi). sw `vt-2026-12-01-51a`.
- [x] Görev 52 — Belgeden doldur: doğru okuma, galeri, çakışma · Claude Code (1 Aralık). Veritabanı yok; rezervasyon-oku KODU değişti,
      DEPLOY EDİLMEDİ (PM). Canlı yok.
      52.1: model claude-sonnet-5-5, max_tokens 1000, süre 25 sn aynı. 52.2: yeni alanlar (villa_adi, gece, gecelik_fiyat, konaklama_tutari,
      ek_ucretler [{ad,tutar}], depozito, platformdan_gelecek, kalan_odeme_tarihi, yil_yazili); talimata kaynak (logo / kod öneki,
      Villasepeti ≠ Tatilsepeti), "A > B" para akışı, depozito toplam dışı, alinan_odeme yalnız elde edilmiş para, yıl aynen, bozuk
      "undefined" kuralları. Temizlemede tutarlılık (konaklama + ek ≠ toplam; gece ≠ tarih farkı; yıl yok → "kontrol edin"), VS kodu
      + Tatilsepeti çelişkisi, "72.001" binlik okuma düzeltmesi. Örnek: docs/qa/gorev49/ornekler/villasepeti-form.png/.txt (uydurma).
      52.3: belge dökümü formun hesabının yerine (Belgeden · N gece konaklama, ek ücretler ayrı satır, Toplam, depozito çıkışta iade;
      kısa konaklama / gecelik hesap yok); düzenleme formunda konaklama / ek / depozito alanlarına. Kapora yalnız alinan_odeme varsa;
      "Girişte misafirden alınacak …", "Villasepeti'nden gelecek …" kutusu + nota. Tutarlar hep "kontrol edin". 52.4: uyarıda yıl;
      geçmiş tarihli belgede önce "Yanlış belge olabilir" + Yine de kullan / Vazgeç. 52.5: "Belgedekini kullan" çakışınca: aynı tarihli
      bağlı takvim kaydı → "…'nden gelen bir rezervasyon zaten var … ona ekleyelim mi?" → var olan kaydın düzenleme formu ya da bloğun
      "Misafir bilgisi" formu belgeyle dolu (BELGE.bekleyen; çift kayıt yok); elle girilmiş kayıt → "16→17 Ağustos gecesi Ahmet Y.
      kalıyor (15–21 Ağustos)." + O rezervasyonu aç / Tarihleri düzelt (takvimde gösterir); farklı tarihli dış satış → bilgi. Eşitleme
      (takvim-esitle) yalnız dis_bloklar'ı yazıyor, rezervasyondaki misafir bilgisine dokunmuyor: değişiklik gerekmedi. 52.6:
      @capacitor/camera 8.2.7; uygulamada Galeriden seç / Fotoğraf çek doğrudan (getPhoto PHOTOS / CAMERA, base64 JPEG 1600 px %85);
      izin reddinde "Ayarları aç" (app-settings:); PDF input aynı; webde değişiklik yok; Info.plist kamera / galeri metinlerine "rezervasyon
      belgesini okumak için" (TR / EN). Test: Deno 27/27, `docs/qa/gorev52/belge-test.js` webkit 18 kontrol 0 hata; gorev49 (metin
      beklentisi güncellendi) ve gorev51 geçiyor. sw `vt-2026-12-01-52a`.
- [x] Görev 53 — ana ekrandan "Belgeden rezervasyon ekle" · Claude Code (1 Aralık). Veritabanı / deploy / canlı yok.
      53.1: Villalar'da (arama kutusunun üstünde) ve Takvim sekmesinde ("Hangi villam boş?" altında) düğme; aynı menü ve ilk kullanım
      onayı; bakıcıda (rezervasyon giremeyen) görünmez. 53.2 eşleştirme (istemcide): aynı tarihli bağlı takvim kaydı (kaynak uyarsa en
      güçlü) → villa adı (harf / Türkçe / "Villa" bağımsız) → tek boş villa (zayıf). Rezervasyon kodu iCal açıklamasında aranamıyor
      (dis_bloklar'da açıklama yok). 53.3 onay kartı: villa (foto), tarih + yıl + gece, neden, özet (misafir, kişi, toplam, girişte
      alınacak, kaynak; emin olunmayan amber), [Evet, doldur] [Başka villa seç] [Vazgeç]; eşleşme yoksa "Hangi villa?" → villanın
      takvimi belge tarihleri seçili; iCal → 52.5 "bilgileri ona ekle" formu, yoksa yeni form (tarihler belgeden); geçmiş tarih uyarısı;
      çakışmada "Takvimde göster". Hiçbir şey kendiliğinden kaydedilmez. 53.4: hiç rezervasyonu olmayan hesapta düğme bir kez vurgulu;
      "Nasıl?" tek adımlık açıklama. Test: `docs/qa/gorev53/belge-ana-test.js` webkit 15 kontrol 0 hata. sw `vt-2026-12-01-53a`.
- [x] Görev 54 — "Paylaş → Villa Takvimim" · Claude Code (1 Aralık). Veritabanı / deploy / canlı yok.
      54.1: Info.plist CFBundleDocumentTypes (PDF com.adobe.pdf; resim public.jpeg / png / heic; Viewer, Alternate),
      LSSupportsOpeningDocumentsInPlace=false. Adres: açıkken appUrlOpen, kapalıyken getLaunchUrl (SceneDelegateProxy lastURL).
      native.js: VTNative.gelenBelge + "vt-belge-gelen" olayı, belgeOku (Filesystem.readFile) / belgeSil (Inbox kopyası). index.html:
      uygulama hazır olunca (girişli, villalar yüklü, açılış perdesi / açık pencere / rehber yok; değilse 1,5 sn'de bir dener) dosya
      okunur, kopya hemen silinir, onaydan sonra Görev 53 akışı (okuma → eşleştirme → onay ekranı). Tür ilk baytlardan; HEIC ve
      diğer resimler JPEG'e (1600 px). 54.3: android ACTION_VIEW filtresi (content://, PDF ve image/*); ACTION_SEND için Capacitor
      dosyayı vermiyor (eklenti gerekir) — yapılmadı. 54.2 (Share Extension) yapılmadı: 54.1 iPhone'da denenince karar.
      Test: `docs/qa/gorev54/paylas-test.js` webkit 9 kontrol 0 hata (sahte Capacitor; simülatör yok). sw `vt-2026-12-01-54a`.
- [x] Görev 55 — gerçek iPhone bildirimleri (APNs) · Claude Code (1 Aralık). Veritabanı UYGULANMADI (SQL dosyası), deploy YOK, canlı yok.
      Apple anahtarı / Push yeteneği Zeyd'de: uygulamada bildirim bayrakla kapalı (APNS_ACIK=false) — bugünkü sürümde hiçbir şey görünmez.
      55.1: @capacitor/push-notifications 8.1.3; capacitor.config presentationOptions [] (açıkken iOS bandı yerine 51.6 kartı + titreşim);
      native.js VTNative.push (durum / ac / kapat / tazele; registration, pushNotificationReceived, ActionPerformed olayları); izin ilk
      açılışta değil, ilk rezervasyon kaydından sonra bir kez kart ("Misafir gelmeden 1 saat önce haber verelim mi?" Bildirimleri aç /
      Şimdi değil); Hesap → Bildirimler uygulamada aç / kapa (izin reddinde Ayarlar); token → cihaz_token_kaydet (ios, production),
      değişince yenisi kaydedilir eskisi silinir, çıkışta silinir; dokununca villa_id / rezervasyon_id ile o rezervasyon açılır.
      App.entitlements (aps-environment production) hazır, projeye BAĞLANMADI (App ID'de Push açılmadan bağlanırsa derleme düşer).
      55.2: docs/VERITABANI_GOREV55.sql (cihaz_token + RLS, iki RPC, bildirim_kuyrugu_tum: Görev 40 kuyruğunu aynen çağırıp aynı
      işlemdeki _kuyruk'tan apns satırları; rezervasyon kimliği anahtardan). 55.3: bildirim/apns.ts (ES256 JWT WebCrypto, 50 dk
      önbellek, HTTP/2 fetch, başlıklar, aps.alert / sound / thread-id + villa_id / rezervasyon_id; 410 / BadDeviceToken / Unregistered
      → token silinir; diğer hata yalnız kod) + index.ts (bildirim_kuyrugu_tum yoksa eski kuyruk; sır yoksa APNs atlanır; Web Push aynı).
      Test: Deno 31/31 (apns_test 4), `docs/qa/gorev55/bildirim-test.js` webkit 9 kontrol 0 hata; gorev48 titreşim, 50, 51–54 testleri
      geçiyor. sw `vt-2026-12-01-55a`.
- [x] Görev 56 — belge seçenekleri hep açık + çıkan misafirin depozitosu · Claude Code (1 Aralık). Veritabanı / deploy / canlı yok.
      56.1: "Belgeden doldur" başlığı yalnız başlık (düğme değil, ok / aria-expanded yok); altında dört seçenek HEP açık (yeni form,
      düzenleme formu, Görev 53 penceresi; webde de dört düğme): Fotoğraf çek (uygulama: Capacitor Camera CAMERA; web: capture=environment),
      Galeriden seç (uygulama: Camera PHOTOS; web: image/*), Dosya (PDF) (yalnız application/pdf: WebKit görüntü türü istenmeyince iPhone
      menüsü çıkmadan Dosyalar'ı açar), Metni yapıştır. İlk kullanım onayı ilk seçeneğe dokununca bir kez; "Devam" deyince o seçenek
      hemen açılır. Okunurken seçenekler yerinde, soluk ve dokunulmaz; İptal görünür. Rehberdeki belge ipucunun hedefi seçenekler satırı.
      56.2: depozitosu sorulmamış çıkmış misafir (çıkış saati 10:00 geçmiş ya da "çıktı" onayı; elde depozito > 0; iade kaydı yok; son
      30 gün) → villa sayfasında Sıradaki'nin hemen üstünde amber kart: "Ahmet Y. çıktı (30 Kasım) · Depozito 5.000 ₺ sizde. İade ettiniz
      mi?" [İade ettim] [Bir kısmını kestim] [Hiç iade etmedim]. İade / Hiç iade etmedim tek dokunuş; Bir kısmını kestim → kartın içinde
      tutar + isteğe bağlı not + Kaydet (pencere açılmaz). Başarı bildirimi (51.6) + titreşim; kayıt 8.5 ile aynı yere (r.depIade →
      rezervasyon_mali), rezervasyonun içindeki "değiştir" aynen. Birden fazlaysa en eskisi önce, "1/2". Villalar kartında amber
      "Depozito sorulmadı" etiketi. Ajanda'da "Depozito iadesi" etiketli (çıkmış) satıra dokununca aynı kart pencerede (+ "Rezervasyonu
      aç"). Bildirime dokununca (villa_id / rezervasyon_id) depozitosu bekleyen rezervasyonsa villa sayfası açılır, kart öne çıkar.
      Yetki değişmedi: kart rezervasyon penceresindeki depozito sorusuyla aynı kurala göre (bakıcıya ve salt okunur görünüme çıkmaz).
      Test: `docs/qa/gorev56/gorev56-test.js` webkit 31 kontrol 0 hata (web + sahte Capacitor; normal, büyük ve çok büyük yazı);
      49, 50, 52, 53 testleri yeni yapıya uyarlandı ve geçiyor; 48 rehber / titreşim, 51, 54, 55 geçiyor. sw `vt-2026-12-01-56a`.
- [x] Görev 57 — iOS derlemesi dağıtım imzasıyla + sertifika temizliği · Claude Code (1 Aralık). Veritabanı / deploy / canlı yok.
      Sebep: arşiv CODE_SIGN_STYLE=Automatic + -allowProvisioningUpdates ile alınıyordu; her yeni Mac'te Xcode yeni bir "Apple
      Development" sertifikası üretiyordu, sınır doldu (Görev 51–56 build'leri düştü). 57.1: project.pbxproj (App hedefi, Release):
      Manual + "Apple Distribution" + PROVISIONING_PROFILE_SPECIFIER "VT AppStore CI"; CODE_SIGN_ENTITLEMENTS App/App.entitlements
      (Debug + Release). Ayarlar komut satırında değil (Swift paket hedeflerine geçmesin). `ios/ci/profil-al.mjs` (Node, ES256 JWT,
      fastlane yok): .p12'nin sertifikasını parmak iziyle bulur, "VT AppStore CI" App Store profilini (etkin, bu sertifikalı, Push
      yetkili, ≥7 gün) kullanır ya da oluşturur, iki profil klasörüne koyar. ExportOptions manual (signingCertificate + provisioningProfiles).
      -allowProvisioningUpdates arşivden ve dışa aktarmadan kalktı. Dışa aktarmadan sonra imzada aps-environment kontrolü. İ düzeltmesi
      (imza-duzelt.sh) aynen. APNS_ACIK=true + AppDelegate APNs jeton yönlendirmesi; sw `vt-2026-12-01-57a`.
      57.2: `.github/workflows/sertifika-temizle.yml` (yalnız workflow_dispatch; sil varsayılan hayir = yalnız liste; sil=evet yalnız
      "Created via API" DEVELOPMENT / IOS_DEVELOPMENT iptal eder; Distribution ve Zeyd'in kendi geliştirme sertifikası asla). Kuru
      liste geçici bir dalda push ile alındı (oturum / jeton gerekmedi; dal silindi): 14 sertifika, 11 iptal edilebilir, iptal YAPILMADI.
      57.3: önce yalnız sertifika iş akışı `[skip ci]` ile; profil betiği de geçici dalda derlemesiz gerçek API'ye karşı denendi (profil
      oluşturuldu, Push var; dal silindi); sonra TEK push (ff8a302) → iOS run 46638938764 YEŞİL: profil → arşiv → .ipa → İ kontrolü →
      Apple doğrulaması → TestFlight'a yüklendi, build 293. Android ve Pages de yeşil.
      Test: `docs/qa/gorev57/asc-test.mjs` 14 kontrol (JWT, profil seçimi, iptal süzgeci); gorev55 / 56 testleri bayrağı iki yönde
      çevirecek şekilde uyarlandı, 49, 53, 54, 55, 56 geçiyor.
- [x] Görev 58 — izni önce biz soralım, reddedilince yol gösterelim · Claude Code (1–2 Aralık). Push: 2 Aralık (Zeyd onayıyla).
      Veritabanı / deploy / canlı yok. 58.1 (yalnız uygulama; webde kart yok): "Fotoğraf çek" / "Galeriden seç" önce izni okur
      (`VTNative.fotoIzin` = Camera.checkPermissions). prompt → belge kartının içinde yumuşak açılan ön soru [Devam] [Vazgeç]; Devam →
      iPhone penceresi (`fotoIzinIste`) → izin verilirse kamera / galeri HEMEN açılır. denied → kart içinde amber, simgeli kutu
      ("Kamera izni kapalı. …" / "Fotoğraflar izni kapalı. …") + büyük [Ayarlar'ı aç]; kutu görünürken tekrar basınca 300 ms 3 salınım
      + uyarı titreşimi + düğmede nabız (hareket azaltılmışsa yalnız titreşim + kenar koyulaşır). Uygulama öne gelince (App
      appStateChange → "vt-one-geldi", ayrıca visibilitychange) yeniden okunur, izin açıldıysa kutu kaybolur. limited → doğrudan,
      uyarı yok. Dosya (PDF) izin istemez, kart yok. Eski küçük "Ayarlar'dan açabilirsiniz" yazısı kalktı.
      58.2: bildirim kartı kaydetle aynı anda (2,6 sn gecikme kalktı; perde katman, form kapanışı bozulmaz; "Rezervasyon kaydedildi"
      kartın üstüne taşınır). Metin "Rezervasyon yaklaşınca haber verelim mi?" / "Misafir gelmeden önce ve çıkış günü telefonunuza
      bildirim gelir." [Evet, haber ver] [Şimdi değil]. Evet → iPhone izni (`push.izinIste`); verildi → "Bildirimler açık" + başarı
      titreşimi, kayıt ve token arkadan (`push.kaydol`); reddedildi → kart içinde amber kutu + [Ayarlar'ı aç], dönünce izin açıldıysa
      kart kapanır. "Şimdi değil" → 3 rezervasyon ya da 7 gün sonra bir kez daha; ikinciden sonra yalnız Hesap → Bildirimler
      (`vt-bildirim-soruldu` = {n, t, r}; 55.1'in eski "1" kaydı bir kez soruldu sayılır). İzin verilmiş / reddedilmişse kart yok.
      Test: `docs/qa/gorev58/gorev58-test.js` webkit 36 kontrol 0 hata (sahte izin durumları prompt / granted / denied / limited;
      ekran görüntüleri: ön soru, reddedildi kutusu, sallanma iki kare, bildirim kartı kaydetle aynı anda, bildirim reddedildi).
      55 testi yeni metne uyarlandı; 49, 53, 54, 55, 56 geçiyor. sw `vt-2026-12-01-58a`; `npx cap sync` yapıldı.
      58.3 / 58.4 (push sırasında uzak GOREV58.md'de çıktı; tek TestFlight derlemesi olsun diye push'tan önce yapıldı):
      58.3 galeri izinsiz: "Galeriden seç" ön soru da iPhone izin penceresi de olmadan PHPicker'ı açar. @capacitor/camera 8.2.7 galeri
      için seçiciden önce PHPhotoLibrary izni istiyordu (getPhoto da pickImages da showPhotos'tan geçiyor); yeni bağımlılık eklemek yerine
      `scripts/kamera-yama.js` showPhotos()'u doğrudan seçiciyi açacak şekilde değiştirir (package.json postinstall → npm ci sonrası,
      CI'da da; tekrar çalışınca dokunmaz; eklenti değişip kod bulunamazsa HATA verir). İzin yokken eklenti yalnız EXIF'i boş bırakır.
      NSPhotoLibraryUsageDescription Info.plist'te KALDI: eklentinin getPhoto'su (kamera dahil) üç izin metninden biri eksikse hiç
      çalışmıyor; artık izin penceresi açılmadığı için kullanıcı görmez. Sayfada galeri için ön soru / kutu / IZIN_METIN.galeri silindi.
      58.4: Takvim'deki "Belgeden rezervasyon ekle" kartı (`#ajBelgeYer`) kaldırıldı; ana ekrandaki giriş duruyor.
      Test: gorev58-test 34 kontrol (galeri prompt / denied iken doğrudan açılır, kart yok; 58.4 kontrolü), `kamera-yama-test.js` 7
      kontrol, 53 testi Takvim'de düğme beklemeyecek şekilde uyarlandı; 49, 53, 54, 55, 56, demo geçiyor. sw `vt-2026-12-02-58c`.
- [x] Görev Demo — CV için demo modu (`?demo=1`) · Claude Code (2 Aralık). Push: 2 Aralık (Zeyd onayıyla). Veritabanı / deploy / canlı yok.
      `www/demo.js` yalnız adres demo=1 içerince yüklenir (index.html'in ilk satırı; normal açılışta hiçbir şey indirilmez), sayfanın
      bütün kodlarından önce çalışır: localStorage / sessionStorage bellekteki kopyayla değişir (değişmezse demo açılmaz), VT.kurulu()
      false (veri.js) → uygulamanın "yalnız bu cihazda" yolu: giriş ekranı, senkron, otomatik yayın yok; fetch / XHR / sendBeacon başka
      adrese gitmez; Notification.requestPermission ve push aboneliği pencere açmaz; pushHazir demoda false. Veri bugüne göre üretilir
      (sabit tohum): 4 villa (Bodrum, Kaş, Kalkan, Fethiye), her birinde 3 Unsplash fotoğrafı (ücretsiz lisans, images.unsplash.com'dan;
      repoya dosya eklenmedi), 70 gün önceden 150 gün sonrasına rezervasyonlar (kanal, kapora, ödeme, depozito), sezon fiyatları,
      giderler, villa bilgileri. Tanıtım turu, yazı sorusu, ipuçları ve "Ana ekrana ekleyin" kartı demoda yok. Üstte sağda küçük amber
      "Demo" etiketi (bilgisayarda uygulama sütununun içinde); dokununca "değişiklikler kaydedilmez" açıklaması. Yenileyince demo baştan.
      Test: `docs/qa/demo/demo-test.js` 49 kontrol 0 hata (webkit + chromium/Edge, telefon 390×844 + bilgisayar 1280×800: giriş yok,
      4 fotoğraflı villa, takvim dolu, Supabase'e 0 istek, gerçek localStorage birebir aynı, bildirim izni yok, uygulama içinde bildirim
      kartı yok). Gerçek iPhone'da denenmedi (push edilmediği için link henüz çalışmıyor). sw `vt-2026-12-02-demo`.

- [x] Görev Demo2 — demo düzeltmeleri · Claude Code (3 Aralık). Push: 3 Aralık (Zeyd onayıyla). Veritabanı / deploy / canlı yok.
      Demo (www/demo.js): villalar Kızıltaş / Kalamar, Kalkan ve Çukurbağ / Limanağzı, Kaş (Antalya); "bugün" Türkiye saatiyle (UTC+3,
      uygulamayla aynı); depozito: yalnız en son çıkan misafir için tek bekleyen soru, eskiler depIade "iade", bugün çıkanın depozitosu
      yok; örnek belge (VILLA_DEMO_BELGE: Villa Lavanta, Laura Bennett, 21. günden 5 gece; o günler boş tutulur), "vt-belge-onay" evet.
      index.html: belgeKullanilir() demoda örnek belge varsa true; belgeIstek demoda istek atmaz (demoBelgeIstek 1,8 sn sonra alanları
      verir); belgeHTML demoda kâğıt görünümlü örnek belge + "Bu belgeyi oku" (dört seçenek de örneği okur), okunurken tarama çizgisi.
      Akış gerçekteki gibi: Bu rezervasyon mu? → Evet, doldur → form → kaydet. Pencere açıkken "Demo" etiketi gizli.
      Uygulamanın kendisinde de (Zeyd'in istediği görünüm): "Sıradaki" kartı depozito kartının ÜSTÜNDE (56.2'de altındaydı), koyu
      yeşil dolu, büyük saat + isim, sağ üstte belirgin kalan gün etiketi (Bugün sarı); 43.1 ödeme durumu kartın rengi yerine
      içerdeki beyaz etikette (ikon + yazı + renk). Yaklaşan rezervasyonlar listesinde ilk 3 (önce 6), "Tümünü gör (N)". Hesap'taki
      yazı boyutu örneği sabit "23 Kasım" yerine bugün + 3 gün.
      Test: `docs/qa/demo2/demo2-test.js` 132 kontrol 0 hata (webkit + chromium/Edge, telefon + bilgisayar, saat 15 Mart ve
      30 Temmuz 2027'ye çekilerek de; Supabase / functions / Anthropic'e 0 istek). demo, 58, 56 (sıra uyarlandı), 53, 55, 49, 54
      geçiyor; 42 okunabilirlik (villa sayfası, rezervasyon, ana) yeni sorun yok. sw `vt-2026-12-03-demo2`; `npx cap sync` yapıldı.
      Ek (Zeyd): geniş ekranda (≥ 30rem) açılış perdesi (acilis.js #acilis) uygulama sütununda (28rem, ortada), logo boyu sütuna göre;
      index.html'in ilk karedeki koyu zemini (#vtIlkZemin) de yalnız ortada, yanlar beyaz. Telefonda değişiklik yok. Test:
      `docs/qa/demo2/acilis-test.js` (webkit + chromium, telefon + bilgisayar, 7 kare). sw `vt-2026-12-03-demo2b`.

- [x] Görev 59 — belgeden doldurma, ücretler, platform no., kaydetmeden çıkma · Claude Code (6 Aralık). Yerelde commit, PUSH YOK.
      Veritabanı / deploy / canlı yok. SQL: `docs/VERITABANI_GOREV59.sql` (6 Aralık'ta PM uyguladı). rezervasyon-oku değişti (6 Aralık'ta PM deploy etti).
      59.1 belgeUygula baştan: belgedeki değer alanın yerine yazılır, eskisi doluysa altında "Önceden: x · Geri al"; değişen alanlar
      1,5 sn yeşil; modelin emin olmadığı alan amber çerçeve + "kontrol edin". 59.2 düzenle formunda Konaklama / "Ek ücret (Temizlik)"
      (birden fazlaysa "Temizlik + Havlu") / Toplam (= konaklama + ek; belgedekiyle tutmazsa amber "Belgede X ₺") / Depozito (toplamın
      dışında); yeni formda da aynı amber uyarı. 59.3 "Platform rezervasyon no." alanı (Not'un üstünde), kartta ve ayrıntıda
      "Villasepeti · VS6XHESF" rozeti (dokununca kopyalanır); yeni kodlar "VT" + 6 karakter (var olanlar aynı); not alanına yalnız gerçek
      not (uygulama ayıklıyor + oku.ts kuralı). veri.js: yeni sütunlar yoksa (PGRST204) istek sütunsuz tekrarlanır (KOLON). 59.4 form
      ~400 ms'de tarihlere kayar + başlıkta yeşil şerit "Belgeden N bilgi dolduruldu · Kontrol edip Kaydet'e basın" (hareket azaltmada
      anında). 59.5 "Doldur". 59.6 rezervasyon formunda (yeni / düzenle) değişiklik varken Kapat / aşağı çekme / Android geri tuşu
      (native.js yeni "vt-geri" olayı) → "Değişiklikler kaydedilmedi" [Kaydet] · [Kaydetmeden çık] (kırmızı) · [Düzenlemeye dön];
      belgeyle doldurulmuş form değişmiş sayılır; 10 dk ayırma dolduysa "Ayırdığınız tarihlerin süresi doldu." 59.7 iPhone'da belge
      kartının altında paylaşım rehberi bağlantısı (3 adım, çizimli), ilk paylaşımdan sonra bir kez ipucu. 59.8 Sıradaki kartı dec3eac
      görünümüne döndü (önce: docs/qa/gorev59/598a-siradaki-once-390.png, sonra: 598b-siradaki-sonra-390.png). 59.9 "Yerleşti" /
      "Çıktı" yalnız onayla; saat geçtiyse amber "Gelmesi bekleniyor · Yerleştir" / "Çıkış saati geçti · Onayla" (villa listesi,
      Takvim, Sıradaki). "Yerleştir" / "Onayla" şimdilik rezervasyon ayrıntısını açıyor; Görev 60 hızlı pencereyi bağlayacak.
      Test: `docs/qa/gorev59/gorev59-test.js` 39 kontrol 0 hata (webkit 390 px; sahte rezervasyon-oku). Eski testler: 53, 54, 55, 56, 58
      geçiyor; 52 testi 59'un bilerek değiştirdiği 3 davranışa uyarlandı, geçiyor; 49 testi `2026-12-09` hücresinde açık pencereye
      takılıyor — aynı takılma 59'dan önceki sürümde de var (tarihe bağlı eski test sorunu). Deno: 31 test geçti. sw `vt-2026-12-06-g59`;
      `npx cap sync` yapıldı.

- [x] Görev 60 — bildirime dokununca hızlı onay, aylık rapor, bildirim düzeyi · Claude Code (6 Aralık). Yerelde commit, PUSH YOK.
      Veritabanı / deploy / canlı yok. SQL: `docs/VERITABANI_GOREV60.sql` (6 Aralık'ta PM uyguladı). `bildirim` function değişti (6 Aralık'ta PM deploy etti).
      60.1 APNs gövdesine `eylem` (yerlestir · cikis · rapor · rezervasyon) ve `ay`; dokununca (uygulama kapalıyken de) eyleme göre hızlı
      pencere / Gelir & gider / rezervasyon. Onay zaten verildiyse ayrıntı açılır; veriler 1 dk'da gelmezse vazgeçilir.
      60.2 hızlı giriş penceresi: "Kalan ödemeyi aldınız mı?" büyük tutar + "Kapora X önceden alındı · Y depozito dahil" → [Evet, X aldım] ·
      [Başka tutar aldım] · [Henüz almadım] → "Misafiri villaya yerleştirdiniz mi?" [Evet, yerleştirdim] · [Henüz gelmedi]. Kalan 0 ise
      ilk adım yok. "Evet"te önce ödeme (sahip odemeler / bakıcı rpc/bakici_odeme_ekle), sonra giris_onay; "Henüz gelmedi" hiçbir şey
      yazmaz. Bakıcıya kapora tutarı gösterilmez. Sıradaki / Takvim / Villalar'daki "Yerleştir" de bu pencereyi açar.
      60.3 hızlı çıkış penceresi: "X çıktı mı?" [Çıktı] · [Henüz çıkmadı] → depozito varsa "Depozitoyu iade ettiniz mi?" [Tamamını iade
      ettim] · [Bir kısmını kestim] (tutar + sebep) · [Hiç iade etmedim]. Önce depozito (sahip rezervasyon_mali / bakıcı yeni
      rpc/bakici_depozito_yaz), sonra cikis_onay. RPC yoksa çıkış kaydedilir + "Villa sahibine haber verin". Sahibe / bakıcıya giden
      anlık bildirimler (yerleştirildi · X alındı / eksik, çıktı · depozito, "Villa boşaldı · Bir sonraki giriş …") SQL tetikleyicilerinde.
      60.4 Hesap → Bildirimler: "Tüm bildirimler" · "Yalnız önemli olanlar" (profiller.bildirim_duzeyi, rpc ile kendi satırı); yalnız villa
      sahibinde, SQL uygulanmadıysa görünmez; bakıcısı olunan villalarda iş bildirimleri her zaman gelir (sunucu süzer).
      60.5 ayın 1'i 10:00 "Kasım raporu hazır" (kullanıcı başına bir tane); dokununca o ay seçili Gelir & gider + "Kasım 2026 raporu ·
      PDF indir" kartı. 60.6 başlık villa adı, metin ≤ 90 karakter, aynı gün aynı tür bir kez; uygulama açıkken kart + titreşim, karta
      dokununca aynı eylem.
      Kararlar / farklar: (1) Rapor örneği 90 karakteri aşıyor → başlık "Kasım raporu hazır", metin "9 rezervasyon · 125.400 ₺ gelir ·
      18.000 ₺ gider · Kaynak: …" (sığmazsa "Kaynak:" düşer, en az kullanılan kaynaklar "diğer N"). (2) Rapor sahibi olunan BÜTÜN
      villaların toplamı; dokununca o ay en çok rezervasyonu olan villanın Gelir & gider ekranı açılır (uygulama villa başına gösterir).
      (3) Rapor hesabı uygulamadaki Gelir & gider ile aynı kurallar; farklar: mali satırı olmayan rezervasyonda SQL konaklamayı 0 sayar
      (uygulama villa ayarından hesaplar), aynı gün birden çok ödemede sıra olusturma zamanına göre. (4) 09:00'daki eski "Bugün 10:00
      çıkış · X" ve 11:00 "çıkış yaptı · villa hazırlığı" kalktı (yerine 09:00 "X 10:00'da çıkacak · depozito" ve 10:30 "X çıktı mı?").
      (5) Bakıcı rezervasyonun kendi depozitosunu göremez; çıkış penceresinde villanın depozitosu yazar, kesinti tutarını sunucu sınırlar.
      Test: `docs/qa/gorev60/gorev60-test.js` 57 kontrol 0 hata (webkit 390 px; sahte VTNative.push ve sahte Supabase cevapları). Eski testler:
      59, 58, 56, 55, 54, 53, 52 geçiyor. Deno: 32 test geçti (apns eylem / ay testi dahil). SQL: pglast ile sözdizimi denetlendi; deneme bloğu çalıştırılmadı
      (veritabanına dokunulmadı). sw `vt-2026-12-06-g60`; `npx cap sync` yapıldı.

- [x] Görev 61 — Face ID kilidi "ayarlı değil" diyordu · Claude Code (6 Aralık). Yerelde commit, PUSH YOK. Veritabanı / deploy / canlı yok.
      Sebep (b): Zeyd ilk soruda "İzin Verme" dedi; iOS bundan sonra checkBiometry'de isAvailable false + code "biometryNotAvailable" verir
      (tür yine Face ID = 2). Eski kod yalnız isAvailable'a bakıp her durumda "Bu cihazda Face ID veya parmak izi ayarlı değil." diyordu.
      (a) değil: BIO = Capacitor.Plugins.BiometricAuthNative, eklentinin (v10) yerel nesnesi, checkBiometry doğrudan LAContext'e gider.
      (c) değil: anahtara basınca çağrılıyor.
      61.2 acilis.js `kilitDurumu()`: hazir · izin (biometryNotAvailable + tür ≠ 0) · kurulu_degil (biometryNotEnrolled) · parola (tür 0 ya
      da biometryLockout, telefon parolası var) · kilitsiz (passcodeNotSet / deviceIsSecure false). Hesap → Güvenlik'te anahtarın altında
      Görev 58 stili kutu: izin → "Face ID izni kapalı. Villa Takvimim'in Face ID kullanmasına izin verilmemiş. Ayarlar'dan açabilirsiniz."
      + [Ayarlar'ı aç] (app-settings:); kurulu_degil → "iPhone'da Face ID kurulu değil. Ayarlar → Face ID ve Parola'dan kurabilirsiniz.";
      kilitsiz → "Bu cihazda ekran kilidi yok, uygulama kilidi açılamaz."; parola → kilit telefon parolasıyla açılır, bilgi kutusu
      "Face ID kullanılamıyor; telefon parolanızla açılacak.". Kutu görünürken yine basılırsa sallanma + nabız + uyarı titreşimi.
      Uygulama öne gelince (appStateChange / visibilitychange) durum yeniden okunur; artık kullanılabiliyorsa kurulum kendiliğinden sürer
      (Face ID → kilit açık → "Uygulama kilidi açıldı"). Ayarlar'a gidiş anı 10 dk saklanır (iOS uygulamayı yeniden başlatırsa açılışta sürer).
      `allowDeviceCredential: true` (açılıştaki kilit dahil): Face ID başarısız / kilitli / izni kapalıysa iPhone telefon parolasını sorar.
      Touch ID'li telefonda metinlerde "Touch ID". 61.1 Hesap → Gelişmiş (yalnız yönetici, yalnız uygulamada) "Face ID durumu": Tür ·
      Kullanılabilir · Kod · Ekran kilidi · Sonuç · Kilit açık (kişisel veri ve iOS açıklama metni yok; dokununca yeniden okunur).
      Test: `docs/qa/gorev61/gorev61-test.js` 41 kontrol 0 hata (webkit 390 px; sahte checkBiometry / internalAuthenticate, her durum +
      Ayarlar'dan dönüş + İngilizce). Eski testler: 58, 60 geçiyor; 59 geçiyor (59.4 bir kez zamanlamadan düştü, tekrarında geçti).
      Deno 32/32. Simülatörde Face ID "Enrolled" denemesi yapılmadı (Windows; CI push olmadan çalışmaz); değişiklik yalnız JS, yerel
      kod / eklenti değişmedi. sw `vt-2026-12-06-g61`; `npx cap sync` yapıldı.

- [x] Görev 62 — gerçek paylaşım uzantısı + rehberin yeri · Claude Code (6 Aralık). Yerelde commit; 61 + 62 + 63 tek push. Veritabanı / deploy / canlı yok.
      62.1 Yeni hedef ios/App/Paylas (Share Extension, bundle com.zeydtekin.villatakvim.paylas, ASCII adlar). Kendi küçük ekranı (yeşil kart,
      "Villa Takvimim'e gönderiliyor…"). Paylaşılan PDF (en fazla 5 MB) / resim (en uzun kenar 2000 px JPEG'e küçültülür) / düz metin
      App Group kabına (belge-gelen/, dosya koruması açık) yazılır, uygulama villatakvim://belge?id=<ad> ile açılır; açamazsa "Villa Takvimim'i
      açın, belge sizi bekliyor." 24 saatten eski bekleyenler silinir. Uygulamada: Info.plist'e villatakvim URL şeması; uygulamanın kendi
      eklentisi VTPaylasim (bekleyenler / oku / sil; ad yalnız harf-rakam-.-_) VTBridgeViewController ile kaydedilir (SceneDelegate).
      native.js açılışta, adres gelince ve her öne gelişte kabı tarar; belge "paylasim:<ad>" olarak Görev 54 yoluna girer (giriş bekler,
      açık pencereyi bozmaz), okununca kaptan silinir, aynı belge iki kez verilmez. Metin (.txt) UTF-8 çözülüp 8000 karakterle okunur.
      Eski "Aç / Kopyala" (CFBundleDocumentTypes) yolu da duruyor. CI: profil-al.mjs iki profil (VT AppStore CI, VT AppStore CI Paylas),
      App Group'u olmayan eski profili silip yeniden üretir; ExportOptions iki profil; ios.yml dışa aktarımdan sonra Paylas.appex var mı,
      iki imzada App Group var mı, sürüm / build numaraları eşit mi diye bakar. Uzantı ve eklenti Swift'i yalnız CI'da derlenir (Windows).
      62.3 Villalar'daki "WhatsApp'tan tek dokunuşla göndermek için" bağlantısı kalktı. "Belgeden rezervasyon ekle" penceresinde seçeneklerin
      altında düğme-satır (kendi paylaş simgemiz · "WhatsApp'tan da gönderebilirsiniz" · "Nasıl? ›"; yalnız iPhone uygulamasında). Rehber
      3 resimli adım: PDF'e dokunup açın → sağ alttaki Paylaş → Villa Takvimim (yoksa sola kaydır → Diğer (•••) → Düzenle → +). İlk
      paylaşımdaki tek seferlik ipucu bu adımlarla. İngilizce metinler dil.js'de.
      Test: `docs/qa/gorev62/gorev62-test.js` 34 kontrol 0 hata (sahte VTPaylasim + App; soğuk açılış, açıkken, öne gelince, metin, boş metin,
      rehber normal / büyük / çok büyük yazı). 59.7 testi yeni yere göre güncellendi. Eski testler 53, 54, 58, 59, 61 geçiyor (58'de bildirim
      titreşimi bir kez zamanlamadan düştü, tekrarında geçti). ASC profil testi 20/20, Deno 32. sw `vt-2026-12-06-g62`; `npx cap sync` yapıldı.

- [x] Görev 63 — telefonda okuma (bilinen belgeler yapay zekâsız; emin değilse izinle Claude) · Claude Code (6 Aralık). Yerelde commit;
      61 + 62 + 63 tek push. Veritabanı / deploy / canlı yok; rezervasyon-oku Edge Function'ına dokunulmadı.
      63.1 www/okuyucu/: okuyucu.js (satır kurma, Türkçe sayı / para / tarih / kişi ayrıştırıcıları, şablon kaydı, ortak denetimler:
      zorunlu alanlar, tarih sırası ve yıl, gece = tarih farkı, gecelik × gece ≈ konaklama, konaklama + ek = toplam, aynı alana iki farklı
      değer → emin değil) ve sablonlar/villasepeti.js (VS kodu biçimi, VS + misafir = toplam). Çıktı rezervasyon-oku'nun "alanlar" biçiminde,
      onay kartı / form aynı. PDF: pdf.js 6.5.438 (www/okuyucu/pdfjs, Apache-2.0, yalnız gerekince yüklenir, ilk 3 sayfa). Resim: iPhone'da
      yeni yerel eklenti VTMetinTani (Apple Vision, cihazda, tr-TR + en-US; ios/App/App/VTMetinTaniPlugin.swift, VTBridgeViewController'da
      kaydedilir). Android ve web resimde telefonda okuyamaz → soruya düşer. Yapıştırılan metin de önce telefonda denenir.
      63.2 Emin değil / tanınmadı → "Telefonda okunamadı" sorusu [Gönder ve oku] [Elle doldururum]; eski 49.3 tek seferlik onay kalktı.
      63.3 Formun yeşil şeridinde kim okudu: kilit "Telefonda okundu · bilgileriniz dışarı gönderilmedi" ya da "Claude ile okundu".
      63.4 Hesap → Gizlilik → "Telefonda okunamayan belgeler" (cihazda vt-belge-gonder; varsayılan "Her seferinde sor"). gizlilik.html güncellendi.
      Analitiğe yeni olay / misafir bilgisi eklenmedi. Örnek belgeler uydurma adlarla (docs/qa/gorev63/ornekler, üretici uret.js).
      Test: okuyucu-test.js Chromium + WebKit 2 × 16 kontrol 0 hata (PDF ≈ 0,2–0,3 sn); gorev63-test.js 27 kontrol 0 hata (webkit 390 px,
      sahte Vision). Eski testler 52, 53, 54, 58, 59, 60, 61, 62 geçiyor; 58'deki bildirim titreşimi kontrolü zamanlama yarışıymış, test
      düzeltildi (README). Vision eklentisi Windows'ta derlenmez; ilk gerçek derleme CI'da. sw `vt-2026-12-06-g63`; `npx cap sync` yapıldı.

## Veritabanı için gerekenler (Görev 18) — YAPILMADI (taslak; şimdilik cihazda saklanıyor)
1. **Villa sırası kullanıcıya özel ve kalıcı olsun (18.16).** Şu an sıra cihazda (`vt-villa-sira`); başka telefonda varsayılan sıra görünür.
   ```sql
   alter table public.villa_erisim add column if not exists sira integer;
   -- kullanıcı yalnız kendi satırının sırasını değiştirebilsin
   create policy p_erisim_sira on public.villa_erisim for update
     using (kullanici = auth.uid()) with check (kullanici = auth.uid());
   ```
   Kurulunca uygulama `villa_erisim?select=villa_id,rol,sira` ile okuyup sıralar, sürükleyince `PATCH villa_erisim?kullanici=eq.<id>&villa_id=eq.<villa>`
   ile `sira` yazar (uygulama tarafı bu kurulunca yapılacak). Var olan `villa_erisim` güncelleme izinleri kontrol edilmeden kurulmamalı.

## Veritabanı için gerekenler (Görev 17) — Claude kuracak (uygulama hazır, kurulum doğrulanmadı)
1. `rezervasyonlar`: `giris_onay`, `cikis_onay` (timestamptz), `giris_onaylayan`, `cikis_onaylayan` (uuid). Uygulama
   okurken bu sütunları kullanır, yazarken `PATCH rezervasyonlar?id=eq.<id>` gönderir. Bakıcı da yazabilmeli; yazma izni
   yoksa ve satır dönmezse uygulama "yetkiniz yok" der.
2. `rpc/bakici_odeme_ekle(p_rez uuid, p_tutar bigint, p_not text)`: yeni kalan tutarı döndürsün (sayı ya da tek sütunlu satır).
   Sahip tarafında Gelir & gider'de "kim aldı" görünsün diye **p_not, odemeler.aciklama'ya yazılmalı** (uygulama
   "Bakıcı aldı · Ali · 14:40" gönderiyor; Gelir & gider ödeme satırında not olarak görünür).
3. Kurulmadan önce de uygulama çalışır: bakıcı ödemesinde "bu özellik sunucuda henüz hazır değil. Villa sahibine haber verin.",
   yerleştirmede "bu özellik sunucuda henüz hazır değil" mesajı çıkar, ekran eski hâline döner.

## Veritabanı için gerekenler (Görev 8) — YAPILDI (8 Kasım, Claude)
Kayıt: docs/VERITABANI_GOREV8.sql. Uygulama tarafı da bağlandı (8 Kasım, Claude Code).

1. ✅ **Depozito iadesi kalıcı.** rezervasyon_mali'ye 4 sütun eklendi; uygulama okuyup yazıyor (bakıcı yazmaz).
   Cihazda kalmış eski seçimler ilk açılışta veritabanına aktarılıp cihazdan siliniyor.
   ```sql
   alter table rezervasyon_mali
     add column if not exists depozito_durum text check (depozito_durum in ('iade','kesildi','tutuldu')),
     add column if not exists depozito_kesilen numeric default 0,
     add column if not exists depozito_not text,
     add column if not exists depozito_islem_tarih date;
   ```
2. ⏭️ **Gerek kalmadı, eski kayıt yoktu.** (Taslak kayıt için:) Eski "depozito alındı" kayıtlarını tek seferde taşı (uygulama sahibin cihazında da taşıyor; sunucu tarafı bakıcı hesabı için):
   ```sql
   insert into odemeler (id, villa_id, rezervasyon_id, tutar, tarih, aciklama)
   select gen_random_uuid(), m.villa_id, m.rezervasyon_id, m.depozito_tutar, m.depozito_tarih, 'depozito'
   from rezervasyon_mali m
   where m.depozito_tarih is not null and m.depozito_tutar > 0
     and not exists (select 1 from odemeler o where o.rezervasyon_id = m.rezervasyon_id
                     and o.aciklama = 'depozito' and o.tutar = m.depozito_tutar);
   update rezervasyon_mali set depozito_tarih = null where depozito_tarih is not null;
   ```
   Not: `depozito_tutar` artık "bu rezervasyonun depozito tutarı" demek (alındı işareti değil); `depozito_tarih` kullanılmıyor.
3. ✅ **bakici_kalanlar yeni kurala göre güncellendi:**
   kalan = tutar + ek_ucret + coalesce(depozito_tutar, (villalar.bilgi->>'depozito')::numeric, 0) − sum(odemeler.tutar)
   (0'dan küçük değil); depozito = kalanın depozito kısmı = least(depozito, greatest(0, kalan − greatest(0, tutar + ek_ucret − odenen))).
   `depozito_tarih`'e bakmasın. İndirim sütunu kullanılmıyor.
4. ✅ **Destek modunda yönetici tam yetkili** (gelirler ve fiyatlar için yazma izni eklendi; uygulama zaten hazırdı): destek oturumu açık yöneticiye bu villa için `villalar` (update),
   `rezervasyonlar`, `rezervasyon_mali`, `odemeler`, `fiyatlar`, `giderler`, `gelirler`, `villa_fotograflar`
   üzerinde select/insert/update/delete izni (mevcut destek kaydı/fonksiyonuyla koşullu). Uygulama hazır; izin yoksa
   kayıtta "Buluta kaydedilemedi" hatası çıkar. Villa silme destek modunda bilerek kapalı.
5. ⏳ **Hitap kalıcı olsun (henüz yapılmadı):** `alter table misafir_notlari add column if not exists hitap text check (hitap in ('bey','hanim','ad'));`
   Sonra veri.js'te okunup yazılacak (şu an cihazda: villa-takvim-hitap).
6. ⏳ **Villa sayfası güncellenebiliyor mu? (kontrol edilecek)** Sahip, `galeri/<ad>.json` dosyasının ÜZERİNE yazabilmeli (upsert/update izni).
   "Fiyat için sorun" şikâyetinin en olası nedeni bu; kontrol edilmeli.

## Veritabanı için gerekenler (Görev 15) — ŞİMDİLİK GEREKMİYOR
Opsiyonlar şu an `villalar.bilgi.opsiyonlar` içinde çalışıyor. İleride rezervasyonlarla aynı tabloda tutmak istenirse taslak:
```sql
alter table public.rezervasyonlar
  add column if not exists durum text not null default 'kesin' check (durum in ('kesin','opsiyon')),
  add column if not exists opsiyon_bitis date;
```
Bu yapılırsa bakıcı tarafı, kalan ödeme hesapları (bakici_kalanlar) ve çakışma kontrolleri `durum = 'kesin'` ile süzülmeli;
uygulama da opsiyonları bilgi'den bu sütunlara taşıyacak şekilde güncellenmeli.

## Gelecek fikirler
- 3D / sanal tur: villa fotoğraflarından 3D görünüm (Zeyd'in fikri, 14 Kasım). Şimdilik park edildi.

## Sonraki fazlar
- Bakıcı davet bağlantısı yüklü uygulamayı doğrudan açsın (iOS universal link / Android app link). Şimdilik web adresi açılır.
- UYGULAMA_ADRESI (index.html) şu an GitHub Pages test adresi; kalıcı adres belli olunca değiştirilecek.
- **Faz 3 / bildirimler:** Web Push app içinde çalışmıyor. Firebase/APNs ile native bildirim
  (@capacitor/push-notifications) + Supabase edge function'ı buna göre güncellemek.
- Şifre sıfırlama e-postası şu an siteye yönlendiriyor (çalışıyor ama app'e dönmüyor) → ileride deep link.
- App Store incelemesi için app'e özel özellikler (Apple "sadece site" uygulamalarını reddedebilir).
- Paylaş (navigator.share) ve PDF dışa aktarma gerçek iPhone'da test edilecek.

## Cloudflare Pages kurulumu (27 Kasım 2026, PM)
- Domain alındı: **villatakvimim.com** (Cloudflare Registrar, Zeyd'in Cloudflare hesabı).
- Cloudflare Pages projesi **villatakvimim** kuruldu, GitHub'a bağlandı (Cloudflare GitHub uygulaması yalnız `zeydusht/villa-takvimim` deposuna erişebiliyor).
  - Canlı dal: **`canli`** (otomatik yayın açık → "yayınla" = `git push origin main:canli`). Önizleme dağıtımları kapalı (main'e push Cloudflare'ı etkilemez).
  - Build komutu yok, çıktı klasörü `www`, Functions `functions/` (WhatsApp önizlemesi).
  - Özel alan adları: `villatakvimim.com` ve `www.villatakvimim.com` (DNS CNAME → villatakvimim.pages.dev, proxied). villatakvimim.com çalışıyor (giriş ekranı açılıyor, config.js/resimler/paylaşım yolu doğru).
- **Henüz yapılmayan (geçiş günü, docs/ALAN_ADI_GECIS.md):** `config.js` siteUrl → villatakvimim.com, destek@ e-posta yönlendirmesi, Netlify → 301 yönlendirme, robots.txt önizleme botları, paylasim-genel.jpg yeni görsel.
- Supabase Redirect URLs eklendi (27 Kasım, Zeyd onayıyla): `https://villatakvimim.com/**`, `https://www.villatakvimim.com/**`, `https://villatakvim.netlify.app/**`. Site URL hâlâ `https://villatakvim.netlify.app` — geçiş günü `https://villatakvimim.com` yapılacak (PM, Supabase panelinden).
- Netlify hâlâ canlı ve paylaşım linkleri hâlâ Netlify adresini üretiyor.

## Yayın (27 Kasım 2026, 17:25)
- Zeyd "yayınla" dedi: PM `main` → `canli` itti (e912eff), Cloudflare yayınladı. villatakvimim.com'da siteUrl yeni domain, robots, gizlilik doğrulandı.
- Supabase Site URL → `https://villatakvimim.com` (PM, panelden).
- **Bekleyen:** Netlify'a `netlify-yonlendirme/` yayını (Claude Code, Netlify oturumu Zeyd'in PC'sinde), destek@villatakvimim.com e-posta yönlendirmesi (Zeyd'in e-posta onayı bekleniyor).

## 1 Aralık 2026 — Görev 51–55 özeti (Claude Code)
- Bitti: Görev 51 (pencereler saatin altında + yapışkan başlık, ay sonu seçimi, ücret satırı, seçim çubuğu, bildirim kartı, rehber
  kuyruğu, akıcılık), Görev 52 (belgeden doldur: Sonnet 5.5 + yeni alanlar, belge dökümü, yıl / geçmiş uyarısı, çakışmaya çözüm,
  galeri doğrudan), Görev 53 (ana ekrandan "Belgeden rezervasyon ekle"), Görev 54 (Paylaş → Villa Takvimim; 54.1 ve Android).
- Bekliyor:
  - Görev 52: rezervasyon-oku deploy (PM).
  - Görev 54.2: paylaşım uzantısı. Yalnız iPhone denemesinde Villa Takvimim paylaşım listesinde çıkmazsa gerekir.
  - Görev 55: Apple'da APNs anahtarı ve Push yeteneği (Zeyd), SQL ve deploy (PM), ardından entitlement bağlanır ve bayrak açılır.
  - ACİL: TestFlight derlemesi Apple sertifika sınırında düşüyor. Zeyd eski "Apple Development" sertifikalarını iptal etmeli.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.
- Deneme linki: https://zeydusht.github.io/villa-takvimim/

## 1 Aralık 2026 — Görev 56 özeti (Claude Code)
- Bitti: Görev 56. "Belgeden doldur"da dört seçenek hep açık, her biri tek dokunuşla doğrudan açılıyor. Çıkan misafirin depozitosu
  villa sayfasında Sıradaki'nin üstünde soruluyor; Villalar'da etiket, Ajanda'dan ve bildirimden aynı kart açılıyor.
- Bekliyor: iPhone'da deneme (TestFlight). TestFlight derlemesi hâlâ Apple sertifika sınırında düşüyor (son deneme: Görev 55);
  Zeyd eski "Apple Development" sertifikalarını iptal edince Görev 56 da TestFlight'a gider.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.
- Deneme linki: https://zeydusht.github.io/villa-takvimim/

## 1 Aralık 2026 — Görev 57 özeti (Claude Code)
- Build 293: TestFlight'ta Görev 51–56 + bildirim izni var. iOS iş akışı yeşil (Apple doğrulaması geçti, yüklendi; işlenmesi 10–30 dk).
- Düzeltme: arşiv artık Secrets'taki dağıtım sertifikası + API ile alınan "VT AppStore CI" profiliyle elle imzalanıyor; CI bir daha
  "Apple Development" sertifikası üretmez.
- Sertifika temizliği: yalnız kuru liste yapıldı (11 CI sertifikası iptal edilebilir). Gerçek iptal PM'de (sil=evet).
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.
- Deneme linki: https://zeydusht.github.io/villa-takvimim/

## 1 Aralık 2026 — Görev 58 özeti (Claude Code)
- Görev 58 yapıldı; 2 Aralık'ta Zeyd'in onayıyla Demo ve 58.3 / 58.4 ile birlikte tek push (tek TestFlight derlemesi: build 294).
- Kamera / galeri: önce bizim kısa sorumuz, sonra iPhone'unki; izin verilince kamera hemen açılır. Reddedildiyse belge kartında amber
  kutu + "Ayarlar'ı aç"; tekrar basınca kutu sallanır ve titrer; Ayarlar'dan dönünce kendiliğinden kaybolur.
- Bildirim kartı kaydetle aynı anda, yeni metinle; reddedilince kart içinde "Ayarlar'ı aç"; "Şimdi değil" en çok bir kez daha sorulur.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.

## 2 Aralık 2026 — Görev Demo özeti (Claude Code)
- Görev Demo yapıldı ve push edildi (2 Aralık): `?demo=1` ile giriş ekranı olmadan örnek villa sahibi ekranı (4 fotoğraflı villa, dolu takvimler).
- Gerçek veriye dokunmaz: her şey bellekte, sunucuya istek yok, bildirim izni yok; yenileyince demo baştan.
- Demo linki: https://zeydusht.github.io/villa-takvimim/?demo=1
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.

## 3 Aralık 2026 — Görev Demo2 özeti (Claude Code)
- Görev Demo2 yapıldı ve Zeyd'in onayıyla push edildi (TestFlight build 295); bilgisayarda açılış da ortadaki telefon boyutlu çerçevede.
- Demo: villalar Kalkan / Kaş, tarihler bugüne göre, tek depozito sorusu, örnek belgeyle "Belgeden rezervasyon ekle" (sunucuya istek yok).
- Uygulamada da: "Sıradaki" kartı en üstte, koyu yeşil ve büyük; yaklaşan listede ilk 3.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.

## 6 Aralık 2026 — Görev 59 özeti (Claude Code)
- Görev 59 yapıldı, yerelde commit edildi; push edilmedi (Görev 60 ile tek derlemede gidecek).
- Belgeden doldurunca eşleşen rezervasyon gerçekten güncelleniyor ("Önceden: … · Geri al"), ücretler doğru satırlarda, platform rezervasyon
  numarası kendi alanında, kaydetmeden çıkarken soruluyor, iPhone paylaşım rehberi eklendi, Sıradaki eski görünümünde.
- Bekleyen: VERITABANI_GOREV59.sql PM onayı bekliyor; rezervasyon-oku yeniden deploy edilmeli. (6 Aralık'ta PM tamamladı.)
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.

## 6 Aralık 2026 — Görev 60 özeti (Claude Code)
- Görev 59 + 60 hazır, SQL ve deploy PM onayı bekliyor, push bekliyor. İkisi yerelde ayrı commit; main'e push edilmedi.
- Bildirime dokununca tek ekran: girişte "Kalan ödemeyi aldınız mı?" → "Misafiri villaya yerleştirdiniz mi?"; çıkışta "X çıktı mı?" →
  "Depozitoyu iade ettiniz mi?". Ayın 1'inde rapor bildirimi → Gelir & gider + PDF. Hesap → Bildirimler'de "Yalnız önemli olanlar".
- Bekleyen: VERITABANI_GOREV60.sql PM onayı bekliyor; bildirim function yeniden deploy edilmeli; Görev 59 + 60 tek derleme için push bekliyor.
  (6 Aralık'ta PM sunucu tarafını tamamladı; push aşağıda.)
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Edge Function deploy edilmedi.

## 6 Aralık 2026 — Görev 59 + 60 gönderildi (Claude Code)
- Sunucu tarafı PM'de tamam: VERITABANI_GOREV59.sql ve VERITABANI_GOREV60.sql uygulandı (60 deneme bloğu geçti), bildirim (eylem / ay)
  ve rezervasyon-oku (not kuralı) deploy edildi, bildirim zamanlayıcısı "5,35 * * * *".
- Uygulama: Görev 59 + 60 commit'leri `git pull --rebase` sonrası main'e TEK push ile gitti (uzakta yalnız belge commit'leri vardı, çakışma yok).
- GitHub Actions: iOS (TestFlight) yeşil → TestFlight build 296 (işlenmesi 10–30 dk); Android deneme APK yeşil; test sitesi yeşil
  (zeydusht.github.io/villa-takvimim sw `vt-2026-12-06-g60`).
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy Claude Code tarafından yapılmadı.

## 6 Aralık 2026 — Görev 61 özeti (Claude Code)
- Görev 61 hazır, push bekliyor. Yerelde commit edildi; main'e push edilmedi.
- Face ID izni kapalıyken artık "Face ID izni kapalı" + [Ayarlar'ı aç] çıkıyor; açıp dönünce kilit kendiliğinden kuruluyor. Kurulu değil,
  ekran kilidi yok ve parolayla durumları ayrı metinle. Hesap → Gelişmiş'te (yönetici) "Face ID durumu" satırı.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

## 6 Aralık 2026 — Görev 62 özeti (Claude Code)
- Görev 62 yapıldı, yerelde commit edildi; Görev 61 ve 63 ile tek push'ta gidecek.
- iPhone'da WhatsApp / Dosyalar → Paylaş → Villa Takvimim artık gerçek paylaşım uzantısıyla: belge uygulamaya geçer, uygulama açılır, onay kartı gelir.
- Rehber "Belgeden rezervasyon ekle" penceresine taşındı, adımlar doğru sırayla (PDF'i aç → Paylaş → Villa Takvimim).
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

## 6 Aralık 2026 — Görev 63 özeti (Claude Code)
- Görev 63 yapıldı, yerelde commit edildi; Görev 61 ve 62 ile tek push'ta gidiyor.
- Villasepeti rezervasyon formu artık telefonda, yapay zekâsız ve dışarı gönderilmeden okunuyor (PDF, ekran görüntüsü, yapıştırılan metin).
  Telefon emin değilse o belge için izin soruluyor; izin verilirse Claude okuyor. Hesap → Gizlilik'te bunun ayarı var.
- Yeni belge türü eklemek için: docs/okuyucu-sablonlari.md.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

## 6 Aralık 2026 — Görev 61 + 62 + 63 gönderildi (Claude Code)
- Üç commit (61, 62, 63) `git pull --rebase` sonrası main'e TEK push ile gitti (uzakta yeni commit yoktu).
- GitHub Actions: iOS (TestFlight) yeşil → TestFlight build 297 (işlenmesi 10–30 dk). İki dağıtım profili (VT AppStore CI, VT AppStore CI Paylas)
  App Group'lu hazırlandı; "Paylaşım uzantısı içeride, App Group ikisinde de var, sürümler aynı"; Push yetkisi imzada var. Vision eklentisi ve
  paylaşım uzantısı ilk kez derlendi, hata yok. Yüklemede yalnız bilinen iOS 27 SDK uyarısı (Nisan 2027). Android deneme APK yeşil; test sitesi
  yeşil (zeydusht.github.io/villa-takvimim sw `vt-2026-12-06-g63`).
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

## 7 Aralık 2026 — Görev 64 özeti (Claude Code)
- 64.1: Belge okumadaki üç seçenekli ayar ve her belgedeki soru kalktı. Telefon okuyamazsa yalnız ilk seferde (gönderimden önce)
  bir kez onay soruluyor [Tamam] [Vazgeç]; Tamam o cihazda saklanıyor. Gizlilik metni düzeltildi: bizde saklanmaz, Anthropic en fazla
  30 gün içinde siler, eğitimde kullanmaz (www/gizlilik.html + Hesap notu).
- 64.2: Sahte bulutta (gerçek veritabanına istek yok) 39 kombinasyon / 955 ekran (7 veri seti × 390-375 × normal-büyük-çok büyük + İngilizce)
  ve 12 akış (kayıt-onay, villa, rezervasyon, ödeme, hesap silme, bakıcı, teklif + misafir sayfası, opsiyon, depozito, iCal, PDF,
  kaydedilmemiş form) uçtan uca denendi. Rapor: docs/qa/QA_RAPORU_64.md; araçlar ve ekranlar: docs/qa/gorev64/.
- 64.3: App Store / TestFlight kontrolü: izin metinleri TR/EN, şifreleme beyanı, yalnız iPhone, hesap silme, destek e-postası, Pro
  ödeme ekranı kapalı; Sign in with Apple gerekmiyor (başka giriş yok). docs/APPSTORE.md'ye harici TestFlight test bilgileri
  (Beta App Description, What to Test TR/EN, inceleme notu) ve gizlilik etiketi notu eklendi.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

Bulunan / düzeltilen sorunlar:
- P0: 0 bulundu.
- P1: 1 bulundu, 1 düzeltildi — internet yokken açılışta "Hesabınız onay bekliyor" çıkıyor, cihazdaki veri siliniyordu.
- P2: 12 bulundu, 11 düzeltildi — 8 haneli kasa tutarı, opsiyon listesi (Tümünü gör), kanal açıklaması ve uzun villa adı sayfayı
  yana kaydırıyordu, çok büyük yazıda "Tümünü gör (138)" ve kart tutarı taşıyordu, İngilizcede "Villa yönetimi" ve "/ gece" Türkçe
  kalıyordu, panel başlığında villa rozeti Kapat'ın altında kalıyordu, depozito satırında "+" tek kalıyordu, APPSTORE.md'deki eski
  uygulama adı notu. Düzeltilmeyen 1: uzun adların kısaltılması (ürün kararı).

PM kararı gereken maddeler:
1. Canlı villatakvimim.com/gizlilik.html eski (belge / Anthropic bölümü yok); uygulamadaki bağlantı canlıyı açıyor. Harici
   TestFlight / incelemeden önce yayınlanmalı.
2. İnternet yokken açılışta son görülen takvim salt okunur gösterilsin mi (şimdi "Bağlantı kurulamadı · Tekrar dene")?
3. Belge bulut onayını geri almanın yolu yok; Hesap → Gizlilik'e "Onayı geri al" eklensin mi?
4. Onay metnindeki "bizde saklanmaz, Anthropic en fazla 30 gün" ifadesi hukuken onaylanmalı.
5. Bakıcı rezervasyon iptal edebiliyor; istenen bu mu?
6. Kalanı çok aşan ödeme (ör. 1.234.567 ₺) sorulmadan kabul ediliyor, yalnız "fazla alındı" yazıyor; onay sorulsun mu?
7. Uzun villa / misafir adları 3–4 satır tam gösteriliyor; kısaltılsın mı?
8. Gerçek hesapta "Deneme Villa (iCal testi)" gibi test verisi var; inceleme / demo hesabı temizlenip hazırlanmalı.
9. Paketteki www/ical-deneme/ test .ics dosyaları çıkarılsın mı (zararsız)?

Gönderim: Görev 64'ün commit'leri `git pull --rebase` sonrası main'e TEK push ile gitti. GitHub Actions iOS (TestFlight): yeşil → TestFlight build 298 (işlenmesi 10–30 dk). Test sitesi sw `vt-2026-12-07-g64b`.
  Regresyon: A–L akışları (106 kontrol), 64.1 belge onayı (24), Görev 48 / 58 / 60 / 61 / 62 / 63 testleri — hepsi geçti.

## 11 Aralık 2026 — Görev 65 özeti (Claude Code)
- 65.1: Giriş / kayıt ekranında "Demo'yu gez" (EN "Try the demo") + "Hesap açmadan örnek villalarla deneyin". Hesap, oturum,
  sunucu isteği yok; her şey bellekte, hiçbir şey kaydedilmez. 4 örnek villanın fotoğrafları uygulamaya gömülü (www/img/demo,
  24 webp, ~2,2 MB; önceki demonun Unsplash fotoğrafları) → internetsiz açılır. Üstte ince şerit "Demo · örnek veriler,
  kaydedilmez" + "Demodan çık" (giriş ekranına döner; gerçek oturum bozulmaz). Açılışta izin istenmez, rehber çalışır.
  Teklif ve villa sayfası önizleme olarak açılır (bağlantı oluşmaz). Belge telefonda okunur; bulut gerekirse "Demo'da yalnız
  telefonda okuma çalışır". Bildirim, hesap silme, bakıcılar, Airbnb/Booking takvim bağlama: "Demo'da kullanılamaz".
  APPSTORE.md inceleme notları (TR/EN) ve "Giriş gerekli mi: Hayır" güncellendi.
- 65.2: Bakıcı rezervasyonu iptal edemez (düğme yalnız sahipte). Sunucu kuralı docs/VERITABANI_GOREV65.sql — UYGULANMADI.
- 65.3: Kalandan fazla ödeme girilince kaydetmeden önce "Kalan X ₺, siz Y ₺ yazdınız. Doğru mu?" [Evet, kaydet] [Düzelt].
- 65.4: Hesap → Gizlilik: belge onayı verildiyse "Telefonda okunamayan belgeler Claude'a gönderilir · Onayı geri al";
  geri alınınca bir sonraki zor belgede yeniden sorulur.
- Ek düzeltme: misafir sayfası İngilizcede "WhatsApp'tan bilgi al" Türkçe kalıyordu.
- Test: docs/qa/gorev65/ (83 kontrol, TR + EN ekranlar) ve Görev 60 / 64 / Demo regresyonları geçti.
- Canlıya (canli) gönderilmedi. Veritabanına dokunulmadı. Deploy edilmedi.

PM kararı / işi:
1. docs/VERITABANI_GOREV65.sql Supabase'de uygulanmalı (bakıcının iptali sunucuda da engellensin).
2. App Store Connect → TestFlight → "Sign-in required" işareti kaldırılabilir (demo hesapsız çalışıyor).

Gönderim: Görev 65 commit'leri `git pull --rebase` sonrası main'e TEK push ile gitti. GitHub Actions iOS (TestFlight): yeşil →
TestFlight build 299. Test sitesi sw `vt-2026-12-11-g65`.

## 12 Aralık 2026 — Görev 66 özeti (Claude Code)
- 66.0: TestFlight durumu (Actions "TestFlight yönetimi", durum): build 299 · işlem VALID · iç test IN_BETA_TESTING ·
  dış test WAITING_FOR_BETA_REVIEW (Apple incelemesi bekleniyor). "Dış Test" grubunda 299, herkese açık link açık.
- 66.1: docs/appstore-ekranlar/ 12 görüntü (tr-1…6, en-1…6, 1320 × 2868, saydamlıksız PNG) "Demo'yu gez" verisiyle yeniden:
  villa fotoğrafları, harf rozeti yok, demo şeridi gizli, telefon "+90 500 000 00 00". Üretici: docs/appstore/ekran-uret.js.
- 66.2: .github/workflows/appstore.yml + ios/ci/appstore.mjs (yalnız elle; durum / hazirla; incelemeye göndermez).
  durum → hazirla → durum çalıştırıldı. App Store Connect'te yazılanlar: sürüm 1.0 → 1.0.0, telif "2026 Zeyd Tekin";
  TR + en-US ad, alt başlık, gizlilik (villatakvimim.com/gizlilik), açıklama, anahtar kelimeler, tanıtım metni, destek
  (/kosullar), pazarlama (APPSTORE.md'den aynen; "Yenilikler" yazılmadı); kategori Business / Productivity; yaş
  derecelendirmesi hepsi yok / hayır → 4+; içerik hakları: üçüncü taraf içerik yok; ücretsiz; 175 / 175 ülke ve bölge,
  yeni bölgeler otomatik; inceleme bilgileri (Zeyd Tekin, destek@, telefon ILETISIM_TEL'den, not testflight.mjs NOT,
  giriş gerekmez — INCELEME_EPOSTA / INCELEME_SIFRE yok); 6,9" ekran görüntüleri TR + EN 6'şar (Apple işledi); build 299 bağlı.
- 66.3 (toplu-build dalı): www/ical-deneme/ paketten ve _routes.json'dan çıkarıldı; hiçbir test kullanmıyordu.
  Not: canlıya gidince gerçek hesaptaki "Deneme Villa (iCal testi)" takvim bağlantıları 404 verir (test verisi zaten silinecek).
- 66.4 (toplu-build dalı): uzun villa / misafir adları kartlarda ve listelerde en çok 2 satır, sonu "…"; rezervasyon
  ayrıntısında ve villa sayfası başlığında tam ad. Çok büyük yazıda 320 px'te Gelir & gider "Gider ekle / Gelir ekle"
  taşması da giderildi. Test docs/qa/gorev66/ (10 kontrol, 390 + 320 çok büyük) ve Görev 64 / 65 regresyonları geçti.
  sw vt-2026-12-12-g66 (toplu-build dalında).
- Veritabanına dokunulmadı, deploy / canlı yok, incelemeye gönderilmedi.

App Store durum çıktısı (son): incelemeye göndermeye engel (API'nin gördüğü) YOK. Elle kalanlar:
1. App Store Connect → Uygulama Gizliliği: docs/APPSTORE.md "App Privacy" tablosu doldurulup Yayınla (API okuyamıyor).
2. AB Dijital Hizmetler Yasası tacir beyanı: "tacir değil" (Zeyd verir; API okuyamıyor, verildi / verilmedi bilinmiyor).
3. Gönderim ayrı görev (Zeyd'in onayıyla).

Not: EN demo görüntüsünde (en-4) ödeme notu "(kapora)" Türkçe görünüyor; demo verisindeki not metni çevrilmiyor (küçük, 1.1).
Ekran görüntüleri: https://github.com/zeydusht/villa-takvimim/tree/main/docs/appstore-ekranlar

Gönderim: 66.0–66.2 commit'leri main'e [skip ci] ile gitti (iş akışının Actions'ta görünmesi ve düzeltmeler için birkaç push;
hiçbiri build tetiklemedi). 66.3 + 66.4 yerel ve GitHub'daki "toplu-build" dalında, main'e birleştirilmedi (Görev 67).
