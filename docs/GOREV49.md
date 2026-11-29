# Görev 49 — "Belgeden doldur": rezervasyon bilgilerini yapay zekâ ile oku

## Amaç

Villa sahibi bir rezervasyon belgesi veriyor. Uygulama misafir bilgilerini okuyup rezervasyon formunu dolduruyor. Sahibi kontrol edip **kendisi** "Kaydet"e basıyor; uygulama asla kendiliğinden kaydetmiyor.

Kabul edilen belgeler:
- Airbnb / Booking onay PDF'i;
- uygulamanın ekran görüntüsü;
- kâğıt formun fotoğrafı;
- WhatsApp mesajı metni.

**Model:** Anthropic **Claude Haiku 5.5**, model kimliği `claude-haiku-5-5`. Ucuz ve hızlı; PDF ve resim okuyabiliyor.

**API anahtarı:** Zeyd Supabase Edge Function sırrı olarak ekleyecek, adı `ANTHROPIC_API_KEY`. Anahtar asla istemciye, repoya ya da günlüğe gitmez.

**Kurallar:**
- Veritabanı şemasına dokunma, bu görev şema değişikliği gerektirmiyor.
- Edge Function'ı **deploy etme**: kodu yaz, PM deploy edecek.
- Yayın yapma: `canli` yok.
- Her adım ayrı commit olsun, main'e push et.
- Testleri kısa tut.

---

## 49.1 — Edge Function: `supabase/functions/rezervasyon-oku/`

- **Giriş:** `POST`, kullanıcının oturum anahtarı ile (`verify_jwt: true`).
- **Kullanıcı kontrolü:** Kullanıcı `profiller` tablosunda `onay = true` ve `askida = false` olmalı. Değilse 403.
- **Gövde:**
  ```json
  { "tur": "pdf" | "resim" | "metin", "veri": "<base64 ya da düz metin>", "mime": "application/pdf|image/jpeg|image/png|image/webp", "ipucu": { "giris": "YYYY-MM-DD", "cikis": "YYYY-MM-DD" } }
  ```
  `ipucu` isteğe bağlı: takvimde seçili ya da iCal'dan gelen tarihler.
- **Sınırlar:**
  - Dosya en fazla 5 MB, PDF en fazla 4 sayfa, metin en fazla 8.000 karakter.
  - Kullanıcı başına **günde 30 okuma**. Sayım için `olaylar` tablosuna servis anahtarıyla `tur = 'belge_okuma'` satırı ekle, son 24 saattekileri say. Tablo var, şema değişikliği yok. `olaylar`'a belge içeriği, ad ya da telefon **yazılmaz**; sadece olay türü ve kullanıcı.
- **Anthropic çağrısı:**
  - `POST https://api.anthropic.com/v1/messages`, `anthropic-version: 2023-06-01`, model `claude-haiku-5-5`.
  - Belgeyi gönder:
    - PDF → `document` bloğu (base64);
    - resim → `image` bloğu;
    - metin → `text`.
  - Tek bir araç (tool) tanımla: `rezervasyon_bilgisi`. `tool_choice` ile bu araç zorunlu olsun, cevap her zaman yapılandırılmış gelsin.
  - Alanlar, hepsi isteğe bağlı ve bulunmazsa `null`:
    - `misafir_adi`;
    - `telefon`: uluslararası biçim, ör. +905321112233;
    - `yetiskin`, `cocuk`, `bebek`, `evcil`;
    - `giris_tarihi`, `cikis_tarihi`: YYYY-MM-DD;
    - `giris_saati`;
    - `toplam_tutar`, `para_birimi`: TRY / EUR / GBP / USD;
    - `alinan_odeme`: kapora ya da ön ödeme;
    - `kalan_odeme`;
    - `kaynak`: `KANAL_SIRA`'daki değerlerden biri ya da `diger`;
    - `rezervasyon_kodu`;
    - `not`: özel istekler, kısa;
    - `emin_olunmayanlar`: emin olunmayan alan adlarının listesi.
  - **Sistem talimatı** (Türkçe ve İngilizce belgeleri anlasın):
    - sadece belgede açıkça yazanı çıkar, **asla tahmin etme ya da uydurma**;
    - Türkçe tarih ve para biçimlerini doğru çevir ("3 Ağu", "12.500,00 ₺");
    - Airbnb'deki "misafir ödemesi" ile "ev sahibi kazancı" farkını not et; `toplam_tutar` için ev sahibine kalan tutarı tercih et ve `emin_olunmayanlar`'a ekle.
  - `max_tokens` 600 olsun. Zaman aşımı 25 sn.
- **Cevap:** `{ "alanlar": {...}, "model": "claude-haiku-5-5" }`. Hata olursa Türkçe kısa bir `hata` metni döner.
- **Gizlilik:**
  - Belge ve sonuç **hiçbir yerde saklanmaz**, günlüğe yazılmaz.
  - Hata günlüğüne sadece hata türü yazılır.
- Fonksiyonun Deno testi olsun: sahte Anthropic cevabıyla çalışsın, ağ kullanmasın.

## 49.2 — Uygulamada "Belgeden doldur"

**Nerede görünecek:**
- "Yeni rezervasyon" formu.
- Airbnb'den gelen bloğa "Misafir bilgisi ekle" (blok → rezervasyon) formu.
- Rezervasyon düzenleme.

Formun en üstünde, dikkat çeken ama sade bir düğme olsun: **"Belgeden doldur"**. Yanında küçük bir ikon, altında "PDF, ekran görüntüsü ya da mesaj" yazsın.

**Düğmeye basınca seçenekler:** Fotoğraf çek · Galeriden seç · Dosya (PDF) · Metni yapıştır.
- Uygulamada mevcut kamera ve galeri yolu kullanılsın.
- Webde `<input type=file accept="application/pdf,image/*">` kullanılsın.

**Göndermeden önce küçült:** Resimler istemcide en uzun kenar 1600 px, JPEG kalite 0,8 olacak şekilde küçültülsün. HEIC'i tarayıcı/WebView JPEG'e çeviriyorsa çevir.

**Beklerken:** "Belge okunuyor…" yazsın, ilerleme hissi veren sakin bir animasyon olsun (60 FPS kuralları geçerli). "İptal" düğmesi olsun.

**Sonuç gelince:**
- Boş olan alanları doldur. Kullanıcının **zaten yazdığı alanların üstüne yazma**; farkı küçük bir notla göster: "Belgede: …".
- Doldurulan her alan kısa süre **açık sarı** zeminle vurgulansın. `emin_olunmayanlar`'daki alanların yanında "kontrol edin" etiketi kalsın.
- Formun üstünde tek satır özet: "Belgeden 6 bilgi alındı. Kontrol edip Kaydet'e basın."
- **Tarih uyumsuzluğu:** Belgedeki tarihler seçili tarihlerle (ya da Airbnb bloğuyla) uyuşmuyorsa sarı uyarı göster: "Belgedeki tarihler 12–15 Ağustos, seçili tarihler 12–16 Ağustos." Tarihleri kendiliğinden değiştirme. Uyarının yanında "Belgedekini kullan" düğmesi olsun.
- **Kaynak:** Kaynak (Airbnb vb.) bulunduysa "Nereden geldi?" seçimi otomatik işaretlensin. Kilitli kaynak (Airbnb bloğu) varsa ona dokunma.
- **Para:** Para birimi TRY değilse tutarı **çevirme**. Alana yazmadan, notla göster: "Belgede 450 EUR yazıyor."

**Hata ve sınır durumları:**
- **Okunamadı:** "Belge okunamadı, bilgileri elle girebilirsiniz." Form aynen kalsın.
- **Günlük sınır:** "Bugünlük belge okuma sınırına ulaştınız (30). Yarın tekrar deneyebilirsiniz."
- **İnternet yok:** "İnternet bağlantısı gerekiyor."

**Rehber:** 48.3 kurallarına uygun olsun. Bu düğme için tek bir ipucu olsun, ilk kez "Yeni rezervasyon" açılınca bir kere çıksın: "Airbnb onayını ya da mesajı buradan okutabilirsiniz."

**Titreşim:** Okuma bitince `basari`, hata olursa `uyari`.

## 49.3 — Gizlilik metni ve App Store

- **Gizlilik sayfası** (gizlilik ve KVKK metni). Belgeden doldur bölümü ekle:
  > Belgeden doldur özelliğini kullandığınızda seçtiğiniz belge, içindeki bilgileri okumak için Anthropic'e (yapay zekâ hizmeti) gönderilir. Belge ve okunan bilgiler bizde ya da Anthropic'te saklanmaz, yapay zekâ eğitiminde kullanılmaz. Özelliği kullanmak isteğe bağlıdır.

  Metin İngilizce sürümde de olsun (`dil.js`).
- **App Store:** `docs/APPSTORE.md` dosyasındaki App Privacy taslağına, üçüncü tarafa giden veri olarak "belgedeki misafir bilgileri, yalnız istek anında işlenir" notunu ekle.
- **İlk kullanım onayı:** Özelliği ilk kullanımda bir kez kısa bir bilgi kutusu göstersin: "Belge okunmak için Anthropic'e gönderilir, saklanmaz. Devam?" Seçenekler: Devam / Vazgeç. Cevap cihazda hatırlansın.

## 49.4 — Test

- **Sahte belgeler** üret, `docs/qa/gorev49/ornekler/` klasörüne koy. Gerçek kişi bilgisi olmasın:
  1. Airbnb onayına benzeyen bir PDF. Uydurma marka değil, sadece "Airbnb" metni ve sahte misafir bilgileri.
  2. Booking onay ekranının ekran görüntüsü.
  3. WhatsApp mesajı metni: "Merhaba, 12-15 Ağustos 4 kişi geliyoruz, adım Selin Arslan, numaram 0532 …".
  4. El yazısıyla doldurulmuş kâğıt formun fotoğrafı. Sentetik bir görüntü olabilir.
- **İstemci testi:** Uygulama tarafında sahte Edge Function cevabıyla:
  - doldurma çalışıyor;
  - sarı vurgu görünüyor;
  - kullanıcının yazdığı alan ezilmiyor;
  - tarih uyuşmazlığı uyarısı çıkıyor;
  - hata metinleri doğru.
- **Gerçek modelle deneme:** Bunu PM deploy ettikten sonra yapacak. Sen `docs/qa/gorev49/canli-deneme.md` dosyasına PM'in çalıştıracağı `curl` örneklerini yaz. Anahtarsız olsun, kullanıcı oturumu gerekiyor; yer tutucuyla göster.
- Ekran görüntüleri: düğme, yükleniyor, dolmuş form, tarih uyarısı. 390 ve 320 + Çok büyük yazı.

## 49.5 — Bitiş

- `docs/PROJE_DURUMU.md` dosyasına Görev 49'u ekle. Bekleyenleri yaz: Zeyd'in eklemesi gereken anahtar (`ANTHROPIC_API_KEY`) ve PM'in deploy etmesi gereken fonksiyon.
- Mesajının en altına çok kısa özet yaz, altına test linkini koy: https://zeydusht.github.io/villa-takvimim/
