# GÖREV 66 — App Store sayfasını hazırla (1.0.0) + iki küçük düzeltme

Bağlam (PM, 12 Aralık): build 299 dış TestFlight incelemesinde. Sıradaki hedef 1.0.0'ı App Store incelemesine göndermek. Bu görev App Store Connect'teki mağaza sayfasını API ile doldurur ve ekran görüntülerini yeniler. İncelemeye GÖNDERMEZ.

Kararlar (Zeyd, 12 Aralık): uygulama bütün ülkelerde yayınlanacak. AB Dijital Hizmetler Yasası'na göre tacir DEĞİL (ücretsiz, satın alma yok); bu beyanı Zeyd App Store Connect'ten kendisi verir. İnceleme için demo hesap açılmaz ("Demo'yu gez" yeterli). Uzun adlar listede 2 satır. İnternetsiz salt okunur takvim 1.1'e kaldı.

Kurallar: veritabanına dokunma, deploy etme, canlıya gönderme. App Store Connect'te yalnız aşağıdakileri yaz. Repo herkese açık: günlüğe kişisel bilgi (telefon, e-posta, şifre) yazma.

## 66.0 — Önce durum
Actions → "TestFlight yönetimi" → mod=durum çalıştır. Build 299'un iç ve dış durumunu raporuna yaz.

## 66.1 — Mağaza ekran görüntüleri yeniden
- docs/appstore-ekranlar/ içindeki 12 görüntüyü (tr-1…6, en-1…6, 1320 × 2868) güncel arayüzle yeniden üret.
- Veri olarak giriş ekranındaki "Demo'yu gez" demosunu kullan (uygulamaya gömülü villa fotoğraflarıyla). Harf rozeti olmasın.
- Aynı 6 ekran, aynı başlıklar (docs/APPSTORE.md'deki tablo). Görüntülerde gerçek kişi adı, telefon, e-posta olmasın.
- Eskilerin üzerine yaz, [skip ci] ile commit et.

## 66.2 — App Store yönetimi iş akışı
.github/workflows/appstore.yml + ios/ci/appstore.mjs (testflight.mjs ve asc.mjs düzeninde, yalnız elle çalışır). İki mod:
- durum: 1.0.0 sürümü var mı, durumu ne; aşağıdaki alanların her biri dolu mu (yalnız evet/hayır); sürüme bağlı build; incelemeye göndermeye engel olarak ne kaldıysa liste. API'nin yazamadığı alanları (Uygulama Gizliliği etiketleri, AB tacir beyanı vb.; tacir beyanı okunabiliyorsa "verildi / verilmedi" yaz) ayrıca listele.
- hazirla (boşsa doldur, doluysa üzerine yaz):
  - 1.0.0 App Store sürümü (yoksa oluştur), telif: "2026 Zeyd Tekin".
  - TR ve en-US: ad, alt başlık, gizlilik adresi https://villatakvimim.com/gizlilik; açıklama, anahtar kelimeler, tanıtım metni, destek adresi https://villatakvimim.com/kosullar, pazarlama adresi https://villatakvimim.com. Metinler docs/APPSTORE.md'den aynen. İlk sürümde "Yenilikler" alanını yazma.
  - Birincil kategori Business, ikincil Productivity.
  - Yaş derecelendirmesi: docs/APPSTORE.md'deki cevaplar (hepsi yok / hayır) → 4+.
  - İçerik hakları: üçüncü taraf içerik kullanmıyor.
  - Fiyat: ücretsiz.
  - Satış bölgeleri: bütün ülke ve bölgeler; Apple'ın ileride eklediği yeni bölgeler de otomatik açık olsun.
  - İnceleme bilgileri: iletişim adı Zeyd Tekin, e-posta destek@villatakvimim.com, telefon ILETISIM_TEL gizli anahtarından; not olarak testflight.mjs'deki NOT metni. GitHub Secrets'ta INCELEME_EPOSTA ve INCELEME_SIFRE varsa "giriş gerekli" işaretlenip bunlar yazılır; yoksa giriş gerekmez.
  - Ekran görüntüleri: 66.1'deki 12 görüntü, 6,9" iPhone setine (TR ve en-US) sırayla; eskiler silinir, yenileri yüklenir.
  - Build: BUILD girdisi varsa o, yoksa en yeni geçerli build sürüme bağlanır.
- İncelemeye gönderme modu YAZMA. Gönderme ayrı görev olacak, Zeyd'in onayıyla.
- Çalıştır: önce durum, sonra hazirla, sonra yine durum.

## 66.3 — Pakette test dosyası kalmasın
www/ical-deneme/ klasörünü (airbnb-7f3k2.ics, booking-9q4m1.ics) paketten çıkar. Bir test kullanıyorsa test klasörüne taşı.

## 66.4 — Uzun villa ve misafir adları
Kartlarda ve listelerde en çok 2 satır, sonu "…". Rezervasyon ve villa ayrıntısında tam ad. Çok büyük yazıda da taşma olmasın.

## Push kuralı (yeni build tetiklenmesin)
- 66.0, 66.1, 66.2 ve PROJE_DURUMU güncellemesi main'de, her commit [skip ci] ile; tek push (önce git pull --rebase).
- 66.3 ve 66.4'ü main'den açtığın yerel "toplu-build" dalında yap ve commit et. Bu dalı GitHub'a "toplu-build" adıyla push et (yalnız main build tetikler, bu dal tetiklemez; bulut oturumunda iş kaybolmasın). main'e birleştirme; bir sonraki toplu build'de (Görev 67) gidecek.

## Bitince
PROJE_DURUMU'yu güncelle. En altta çok kısa özet: build 299'un durumu, App Store durum çıktısında kalan eksikler, ekran görüntülerinin linki: https://github.com/zeydusht/villa-takvimim/tree/main/docs/appstore-ekranlar
