# GÖREV 52 — Belgeden doldur: doğru okusun, galeri direkt açılsın, çakışmaya çözüm sunsun

Kaynak: Zeyd'in 30 Kasım ekran kaydı. Villasepeti'nin gerçek bir "Rezervasyon Formu" ekran görüntüsünü okuttu. Sonuç kötüydü.
Veritabanına dokunma. Edge Function kodunu (supabase/functions/rezervasyon-oku) DEĞİŞTİREBİLİRSİN ama **deploy etme**: bitince
PROJE_DURUMU'na "rezervasyon-oku yeniden deploy edilmeli" yaz, PM deploy eder. Canlıya (canli) gönderme.

## Videoda olanlar (belge: Villasepeti formu)

Belgenin içeriği (ekrandan okundu; aşağıdaki isimler gerçek kişi, repoya YAZMA, test için uydurma isimlerle aynı düzeni kur):
- Üstte büyük "VİLLA SEPETİ" logosu, "Rezervasyon Formu" başlığı.
- Ev Bilgileri: "Kalkan · Villa Salta · 8 kişi, 4 yatak odası…", "Ev sahibi adı soyadı: …".
- Rezervasyon Bilgileri: "Rezervasyon kodu: VS……" (VS + 6 karakter), misafir adı, "Konaklayacak kişi sayısı: 2 yetişkin",
  "Eve giriş tarihi: 16 Ağustos 2026, Pazar, 16:00", "Evden çıkış tarihi: 21 Ağustos 2026, Cuma, 10:00", "Konaklama: 5 gece".
- Ödeme Bilgileri:
  - "14.400,2 ₺ x 5 gece … 72.001 ₺"
  - "Temizlik Ücreti … 5.000 ₺"
  - "Toplam Ücret … 77.001 ₺"
  - "VS > ES Kalan Ödeme(undefined) … 15.088 ₺"   (VS = Villasepeti, ES = Ev Sahibi: platformun ev sahibine ödeyeceği)
  - "Mis > ES Ödeme (16.08.2026) … 61.913 ₺"     (Mis = Misafir: misafirin girişte ev sahibine ödeyeceği)
  - "Hasar depozitosu … 5.000 ₺ — Eve girişte alınan ve hasar yok ise çıkışta iade edilen bedeldir."

Uygulamanın yaptığı (hepsi yanlış ya da kafa karıştırıcı):
1. "Nereden geldi?" **Tatilsepeti** seçildi. Belgede kocaman Villasepeti yazıyor.
2. Ücret kartı: "3 gece × 5.000 ₺ … 72.001 ₺" (etiket seçili tarihlerin, tutar belgenin; anlamsız), üstüne otomatik
   "Kısa konaklama ücreti +5.000" eklendi; belgedeki temizlik ücreti hiç yok. Toplam tesadüfen tuttu.
3. "Alınan kapora 61.913 ₺, Kalan ödeme 20.088 ₺". Yanlış: 61.913 misafirin GİRİŞTE ödeyeceği (henüz alınmadı), 15.088 Villasepeti'den gelecek.
4. "Belgedeki tarihler 16–21 Ağustos, seçili tarihler 1–4 Aralık" — YIL yok. Belge 2026 Ağustos, yani GEÇMİŞTE; kullanıcıya söylenmedi.
5. "Belgedekini kullan"a basınca: "Çıkış günü seçtiğiniz günün sabahı dolu." Çözüm yok, ne yapacağı belli değil.
6. "Galeriden seç"e basınca galeri açılmadı; iPhone'un kendi menüsü (Photo Library / Take Photo / Choose File) yeniden çıktı.
   Zaten bizim menüde bu üç seçenek var; iki kere sorulmuş oluyor.

## 52.1 — Model: Claude Sonnet 5.5

`oku.ts` MODEL = "claude-sonnet-5-5" (Haiku 5.5 bu belgede kaynağı bile yanlış okudu). Belge başı maliyet ~2 kuruş dolar, aylık 10 $
sınırı içinde yüzlerce belge eder. max_tokens 1000 (yeni alanlar için). Zaman sınırı 25 sn kalsın; 504 gelirse hata metni zaten var.

## 52.2 — Okuma kuralları ve yeni alanlar (oku.ts SISTEM + ARAC)

Yeni alanlar (hepsi null olabilir, alanlariTemizle'de doğrula):
- `villa_adi` (belgedeki villa / ilan adı) — Görev 53 eşleştirmesi için.
- `gece` (belgede yazan gece sayısı).
- `gecelik_fiyat` (belgede yazıyorsa).
- `konaklama_tutari` (yalnız konaklama, ek ücretler hariç; örnekte 72.001).
- `ek_ucretler`: [{ad, tutar}] (temizlik, havlu, ısıtma, evcil hayvan…; örnekte [{"Temizlik ücreti", 5000}]).
- `depozito` (hasar depozitosu; örnekte 5.000; toplamın PARÇASI DEĞİL).
- `toplam_tutar` = belgedeki toplam (örnekte 77.001; depozito hariç).
- `platformdan_gelecek` (platformun ev sahibine ödeyeceği; örnekte 15.088).
- `alinan_odeme` (ev sahibinin ELİNE GEÇMİŞ para; belgede açıkça "alındı / ödendi / tahsil edildi" yazmıyorsa null).
- `kalan_odeme` (misafirin ev sahibine ödeyeceği; örnekte 61.913) ve `kalan_odeme_tarihi` (örnekte 2026-08-16).
- `yil_yazili` (boolean: belgede tarihlerin yılı açıkça yazıyor mu).

Kurallar (SISTEM'e ekle, kısa ve net):
- Kaynak: önce logo / başlık / alan adı / rezervasyon kodu öneki (VS… → villasepeti). "Villasepeti" ile "Tatilsepeti" farklı
  şirketlerdir; birini diğeri sanma. Emin değilsen null + emin_olunmayanlar.
- "A > B" ok gösterimi para akışıdır: kimden kime. Mis/Misafir, ES/Ev sahibi, VS/Villasepeti, TS/Tatilsepeti vb.
  "Platform > Ev sahibi" → platformdan_gelecek. "Misafir > Ev sahibi" → kalan_odeme (tarih varsa kalan_odeme_tarihi).
  "Misafir > Platform" (ön ödeme) ev sahibinin eline geçmiş para DEĞİLDİR.
- Depozito iade edilen bedeldir; toplam_tutar'a ekleme, depozito alanına yaz.
- Tarih yılı belgede yazıyorsa AYNEN kullan (geçmiş olsa bile). Yazmıyorsa mevcut kural (sonraki uygun yıl + emin_olunmayanlar).
- "undefined", "null", "NaN" gibi bozuk yazıları yok say.

alanlariTemizle tutarlılık denetimleri: konaklama_tutari + ek_ucretler toplamı ≠ toplam_tutar ise ilgili alanları emin_olunmayanlar'a ekle;
gece ≠ (çıkış − giriş) ise tarihleri emin_olunmayanlar'a ekle.

Örnek belge: `docs/qa/gorev49/` altına uydurma isimlerle bu Villasepeti düzeninde bir örnek (metin + PNG) ekle, oku_test.ts'e
beklenen çıktı testi yaz (sahte model cevabıyla temizleme/denetim testleri; gerçek API çağrısı yok).

## 52.3 — Formu doldururken belge esas alınsın

Belgeden gelen ücretler uygulamanın kendi hesabının YERİNE geçer:
- Ücret kartı: "Belgeden · 5 gece konaklama  72.001 ₺", "Temizlik ücreti  5.000 ₺" (ek_ucretler her biri ayrı satır), "Toplam  77.001 ₺",
  "Hasar depozitosu  5.000 ₺ (çıkışta iade)". Otomatik "Kısa konaklama ücreti" ve gecelik fiyat hesabı belge varken EKLENMEZ.
  "3 gece × 5.000" gibi seçili tarih etiketi belgeden gelen tutarla aynı satırda durmaz.
- Ödeme: alinan_odeme null ise "Kapora aldım" kapalı kalır. kalan_odeme → "Girişte misafirden alınacak 61.913 ₺ (16 Ağustos)".
  platformdan_gelecek → "Villasepeti'nden gelecek 15.088 ₺" satırı (kaynak adıyla). Bunlar uygulamada nereye kaydediliyorsa (ödeme
  planı / not) mevcut yapıya uydur; yeni sütun gerekiyorsa DURMA: not alanına "Villasepeti'nden gelecek 15.088 ₺" yaz ve PROJE_DURUMU'na
  "veritabanı önerisi" olarak SQL taslağını yaz (uygulama, PM onayından sonra).
- Ek ücretler uygulamada bir rezervasyona eklenebiliyorsa oraya, yoksa aynı şekilde not + öneri.
- Belge tutarları "kontrol edin" etiketiyle gelir (şimdiki gibi).

## 52.4 — Tarih uyarısı: yıl ve geçmiş

- Belge tarihleri seçili tarihlerden farklıysa uyarıda yıl her zaman yazsın: "Belgede 16–21 Ağustos 2026, seçili 1–4 Aralık 2026."
- Belge tarihleri bugünden önceyse: "Belgedeki tarihler geçmişte (16–21 Ağustos 2026). Yanlış belge olabilir." + [Yine de kullan] [Vazgeç].
- yil_yazili false ise mevcut "emin değil" vurgusu.

## 52.5 — "Belgedekini kullan" dolu güne çarpınca çözüm sun

Şimdiki metin: "Çıkış günü seçtiğiniz günün sabahı dolu." (dogrula / dogrulaHaric, index.html ~4750). Kullanıcı ne yapacağını bilmiyor.

İstenen: çakışan kaydı bul ve ona göre konuş:
1. **Çakışan kayıt aynı tarihlerde, bağlı takvimden (iCal: Airbnb, Booking, Villasepeti…) gelmiş bir bloksa** — en olası durum: belgenin
   rezervasyonu takvime zaten düşmüş. Metin: "Bu tarihlerde Villasepeti'nden gelen bir rezervasyon zaten var (16–21 Ağustos). Belgedeki
   bilgileri ona ekleyelim mi?" [Bilgileri ona ekle] [Vazgeç]. "Ekle" o kaydı güncelleyen düzenleme formunu belgeyle doldurulmuş açar
   (yeni kayıt açılmaz, çift rezervasyon olmaz). iCal eşitlemesi sonradan bu bilgileri SİLMEMELİ: eşitleme kodunu kontrol et, misafir adı /
   telefon / not / ödemeler eşitlemede korunuyor mu; korunmuyorsa koru (UID'ler `@villatakvim` değişmez).
2. **Çakışan kayıt elle girilmiş başka bir rezervasyonsa**: "20→21 Ağustos gecesi Ahmet Y. kalıyor (15–21 Ağustos)." [O rezervasyonu aç]
   [Tarihleri düzelt] — "Tarihleri düzelt" seçimi çakışmayan en yakın aralığa getirmez, kullanıcıya takvimde gösterir.
3. **Yalnız gün dönümü çakışması** (bizim çıkış = onların girişi aynı gün): bu çakışma değildir; zaten izin veriliyorsa sorun yok,
   değilse mesaj "aynı gün giriş-çıkış" olarak açıklansın.
Metinler kısa, her zaman kim / hangi gece / ne yapılabilir içersin. "Sabahı dolu / akşamı dolu" gibi iç terimler kullanıcıya gösterilmez.

## 52.6 — "Galeriden seç" galeriyi DİREKT açsın

`belgeDosyaSec` (index.html ~9186) `<input type=file accept="image/*">` kullanıyor; iOS bunun için kendi menüsünü açıyor.
- Uygulamada (native): `@capacitor/camera` ekle. "Galeriden seç" → `Camera.getPhoto({source: Photos, resultType: Base64/DataUrl,
  quality: 85})` direkt galeri. "Fotoğraf çek" → `source: Camera` direkt kamera. "Dosya (PDF)" → `accept="application/pdf"` (iOS
  Dosyalar'ı direkt açıyor mu doğrula; açmıyorsa nedenini yaz).
- Info.plist: NSPhotoLibraryUsageDescription ve NSCameraUsageDescription Türkçe kısa açıklama ("Rezervasyon belgesini okumak için").
  Android izinleri gerekiyorsa ekle. `npx cap sync` sonrası ios.yml derlemesinin geçtiğini kontrol et.
- Webde (tarayıcı) mevcut input davranışı kalsın.
- İzin reddedilirse: "Fotoğraflara izin verilmedi. Ayarlar'dan açabilirsiniz." + [Ayarları aç] (App plugin openUrl app-settings:).

## Test (kısa tut, 15 dakikayı geçme)

- oku_test.ts: yeni alanlar, ok gösterimi ödemeleri, depozito toplam dışı, Villasepeti/Tatilsepeti, bozuk "undefined" yazısı.
- Sahte ortamda sahte model cevabıyla (Villasepeti örneği) formun ekran görüntüsü: ücret kartı belgeyle aynı, kaynak Villasepeti,
  kapora kapalı, girişte alınacak 61.913, Villasepeti'nden gelecek 15.088.
- Çakışma: sahte iCal bloğu aynı tarihlerde → "Bilgileri ona ekle" akışı; başka elle girilmiş rezervasyon → isimli mesaj.

## Bitince

Commit + push (main). PROJE_DURUMU: "rezervasyon-oku yeniden deploy edilmeli (Sonnet 5.5, yeni alanlar)" + varsa veritabanı önerisi.
En altta çok kısa özet + deneme linki: https://zeydusht.github.io/villa-takvimim/
