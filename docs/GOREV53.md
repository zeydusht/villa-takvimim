# GÖREV 53 — Ana ekrandan "Belge yükle": villayı ve tarihleri kendisi bulsun

Önce Görev 52 bitmiş olmalı (yeni alanlar: villa_adi, kaynak, rezervasyon_kodu, tarihler). Veritabanına dokunma, deploy etme,
canlıya gönderme.

## Neden (Zeyd'in anlattığı gerçek kullanım)

Kalkan'da villa işleri WhatsApp'tan dönüyor. Bir villa Airbnb'den ya da Villasepeti'nden doluyor; iCal sayesinde takvimde dolu görünüyor
ama içinde misafir adı, telefon, ödeme yok ("Booking.com misafiri" gibi). Platform ev sahibine bir PDF / ekran görüntüsü atıyor. Ev
sahibi hangi villa olduğuna bakmadan, rezervasyonu tek tek açmadan, belgeyi uygulamaya atıp bitirmek istiyor. Şu an "Belgeden doldur"
yalnız villanın içinde, tarih seçip yeni rezervasyon açınca var; bu en kullanışlı özelliğimizi saklıyor.

## 53.1 — Giriş noktası

- **Villalar** ekranında, arama kutusunun üstünde ya da "Villa ekle"nin yanında belirgin bir düğme: "Belgeden rezervasyon ekle"
  (alt yazı: "PDF, ekran görüntüsü ya da mesaj"). Takvim sekmesinde ("Hangi villam boş?" kartının altında) aynı düğme.
- Dokununca Görev 52'deki menü (Fotoğraf çek / Galeriden seç / Dosya / Metni yapıştır), ilk kullanım onayı (Anthropic) aynen.
- Bekçi (bakıcı) hesaplarında görünmez; yalnız villaya rezervasyon girebilen hesaplarda.

## 53.2 — Eşleştirme (istemcide, model sonucu geldikten sonra)

Sırayla dene, ilk güçlü eşleşmede dur:
1. **Bağlı takvimden gelmiş blok**: kullanıcının tüm villalarında, belgedeki giriş–çıkış ile birebir aynı tarihli iCal kaydı.
   Kaynak da uyuyorsa (Villasepeti ↔ Villasepeti takvimi) en güçlü eşleşme. Rezervasyon kodu iCal açıklamasında geçiyorsa o da.
2. **Villa adı**: villa_adi ile villa adlarının büyük/küçük harf, Türkçe karakter ve "Villa" kelimesinden bağımsız benzerliği.
3. **Tarih boşluğu**: tek bir villada o tarihler boşsa ve başka ipucu yoksa öneri olarak göster (zayıf eşleşme).

## 53.3 — Onay ekranı (AI olduğu için ikinci güven)

Tek kart, kısa:
- "Villa Salta · 16–21 Ağustos 2027 · 5 gece" (villa fotoğrafı küçük).
- Neden bu eşleşme: "Villasepeti'nden gelen dolu günlerle birebir uyuyor" ya da "Belgede 'Villa Salta' yazıyor".
- Okunanların özeti: misafir, kişi, toplam, girişte alınacak, kaynak. Emin olunmayanlar amber işaretli.
- Düğmeler: [Evet, doldur] [Başka villa seç] [Vazgeç]. "Başka villa seç" villa listesini açar.
- Eşleşme bulunamazsa: "Hangi villa?" listesi; seçince o villanın takviminde belge tarihleri seçili açılır.
- "Evet, doldur":
  - iCal bloğu eşleştiyse → Görev 52.5'teki "bilgileri ona ekle" düzenleme formu, belgeyle dolu.
  - Yoksa → yeni rezervasyon formu, tarihler belgeden, belgeyle dolu.
  - Her iki durumda kullanıcı formu görüp "Kaydet"e kendisi basar. Hiçbir şey otomatik kaydedilmez.
- Belge geçmiş tarihliyse Görev 52.4 uyarısı.

## 53.4 — Rehber ve boş durum

- Hiç rezervasyon girilmemiş hesaplarda Villalar ekranındaki düğme hafifçe vurgulu (bir kez).
- Rehbere tek adım ekleme; "Nasıl?" içine kısa açıklama yeterli.

## Test (kısa, 15 dakikayı geçme)

Sahte ortamda sahte model cevabıyla: (a) iCal bloğu eşleşen belge, (b) yalnız villa adı eşleşen belge, (c) hiç eşleşmeyen belge.
Her biri için onay ekranı ve sonraki form ekran görüntüsü.

## Bitince

Commit + push (main). PROJE_DURUMU güncelle. En altta çok kısa özet + deneme linki: https://zeydusht.github.io/villa-takvimim/
