# GÖREV 51 — Videodaki ekran ve dokunuş sorunları

Kaynak: Zeyd'in 30 Kasım iPhone ekran kaydı (TestFlight, build Görev 49/50). PM videoyu kare kare izledi; aşağıdaki her madde
videoda görüldü. Veritabanına ve Edge Function'lara dokunma. Canlıya (canli) gönderme.

Genel kural: her değişiklik büyük yazı modunda (Görev 42 kuralları) da bozulmamalı, 60 FPS kuralı (Görev 44/48) korunmalı.

## 51.1 — Alttan açılan pencereler ekranın tepesine, saatin altına kaçıyor (EN ÖNEMLİ)

Videoda: Villa → "Sıradaki" kartı → rezervasyon penceresi. Pencere aşağı kaydırılınca yukarı tamamen çıkıyor; "3 gece" ve misafir adı
saat / Dynamic Island / FPS göstergesinin altında kalıp okunmuyor. "Kapat" düğmesi saatin hizasında: Zeyd basmaya çalışınca iPhone'un
Denetim Merkezi aşağı iniyor. "Yeni rezervasyon" penceresi aynı (başlık saatin altına giriyor).

Sebep: `.overlay` kendi içinde kayıyor, `.sheet` `margin-top:auto` ile duruyor; pencere uzunsa üstü `env(safe-area-inset-top)`'u hiç
hesaba katmadan ekranın 0 noktasına kadar çıkıyor.

İstenen (tüm alttan açılan pencereler için, tek yerden):
- Pencerenin üstü hiçbir zaman `env(safe-area-inset-top) + 12px`'in üstüne çıkmaz. Arkada en az o kadar karartılmış alan görünür.
- Pencerenin tepesinde **yapışkan bir başlık çubuğu**: tutma çizgisi + başlık (ör. "Yeni rezervasyon", misafir adı + "3 gece") + "Kapat".
  İçerik bu çubuğun altından kayar, çubuk hep görünür. Çubuğun altına kayınca ince bir ayraç çizgisi belirsin.
- "Kapat" düğmesi en az 44×44 px dokunma alanı, hep ekranın güvenli alanının içinde.
- Aşağı çekip kapatma (Görev 41) ve geri kaydırma (Görev 43) aynen çalışmaya devam eder.
- Kontrol: iPhone 15 boyutu (390×844, üst güvenli alan 47 px) ve küçük ekran (375×667, üst güvenli alan 20 px).

## 51.2 — Ay sonunda giriş seçip sonraki aya geçince seçim siliniyor

Videoda: Takvimde 30 Kasım'a dokundu ("Çıkış gününü seçin · Giriş: 30 Kasım"). Çıkış için Aralık'a geçti, seçim silindi; 4 Aralık'a
dokununca 4 Aralık GİRİŞ oldu. Sonunda vazgeçip 1–4 Aralık seçti. Ay sonu giren misafir hiç girilemiyor.

İstenen:
- Ay değiştirmek (ok düğmeleri, kaydırma) yarım kalmış seçimi **silmez**. Giriş seçiliyken başka aya geçip çıkışa dokunmak aralığı tamamlar.
- Ayın son haftası satırı, sonraki ayın ilk günleriyle tamamlanır (aynı şekilde ilk satır önceki ayın son günleriyle). Bu günler soluk ama
  **dokunulabilir**, fiyatı ve dolu/boş durumu görünür. 30 Kasım girişli 3 Aralık çıkışlı bir rezervasyon ay değiştirmeden seçilebilmeli.
- Seçim iki aya yayılınca her iki ayda da doğru boyanır.
- Alt çubuk ("Çıkış gününü seçin · Giriş: 30 Kasım") ay değişse de kalır.

## 51.3 — Ücret satırları taşıyor, "Değiştir" alta kayıyor

Videoda yeni rezervasyon ücret kartı: "3 gece × 5.000 ₺" bir satır, tutar ve "Değiştir" alt satırda; "Kısa konaklama ücreti", "Hasar
depozitosu" da öyle. Kart çok uzuyor, bakınca hiçbir şey anlaşılmıyor.

İstenen: her ücret **tek satır**: solda ad, sağda tutar ve hemen yanında küçük kalem simgeli "Değiştir" düğmesi (simge + kısa yazı ya da
yalnız simge, erişilebilir adı "Değiştir"). Sağ-sol boşluklar daraltılsın. Satır içi düzenleme açılınca (alan + "Tamam") yine tek satırda
kalsın. Büyük yazıda sığmazsa önce yazı küçülmez; ad iki satıra kırılır, tutar ve düğme sağda kalır (harf harf kırılma yok, Görev 42).
"Konaklama ücreti" ve "Misafirden alınacak toplam" da aynı hizada.

## 51.4 — "Nasıl?" ve "Bu tarihler 10 dk sizin için ayrıldı" üst üste

Videoda bu ikisi alt alta iki satır kaplıyor. İstenen: tek satırda yan yana (solda "Nasıl?", sağda süre). Sığmazsa (büyük yazı) alt alta
geçebilir.

## 51.5 — Takvimde seçim çubuğu: fiyat öne çıksın

Videoda: "7 → 12 Aralık · 5 gece / 25.000 konaklama · depozito ayrıca / 25.000 ₺". Zeyd: "25.000 daha çok dikkat çekmeli."

İstenen:
- Üst satır: "7 → 12 Aralık · 5 gece".
- Altında **tutar büyük ve vurgulu**: uygulamanın yeşilinin açık tonunda, hafif dolgu (fosforlu kalem etkisi) üstünde koyu yeşil, kalın.
  Yanında "konaklama" küçük.
- "Depozito ayrıca alınır" tutarın ALTINDA ayrı satırda, küçük ve soluk.
- Biraz daha nefes alan boşluk. Düğmeler (Rezervasyon / Teklif / Opsiyon) aynı kalsın.
- Fiyat girilmemişse ("2 gecenin fiyatı girilmemiş") vurgu yok, uyarı rengi.

## 51.6 — "Rezervasyon kaydedildi" bildirimi eski usul siyah hap

`bildir()` (index.html ~8817) siyah (#101613) hap çıkarıyor. İstenen: uygulamanın diliyle aynı bildirim kartı:
- Beyaz kart, ince kenar, yumuşak gölge, köşe yarıçapı diğer kartlarla aynı; solda durum simgesi (başarı: yeşil daire içinde ✓ çizilerek
  gelir; uyarı: amber; hata: kırmızı), yanında metin.
- Yukarıdan değil alttan, sekme çubuğunun üstünde (şimdiki yerinde) yaylanarak gelir, kendiliğinden iner, aşağı itilince hemen kapanır.
- **Her bildirimde titreşim**: başarı → `basari`, uyarı → `uyari`, hata → `hata` (Görev 48 `TITRESIM_DILI`'nde yoksa ekle). Bütün
  `bildir(...)` çağrılarını gez, türünü doğru ver (şimdi hepsi tek tür).

## 51.7 — Rehber: yeşil aşağı ok çirkin, baloncuk yazıları üst üste biniyor

- Baloncuğun altındaki zıplayan yeşil ok "eski oyun gibi" duruyor. Kaldır. Yerine: baloncuğun hedefe bakan kenarında küçük bir **kuyruk**
  (konuşma balonu ucu, baloncukla aynı renk) + hedefin etrafında 1 kez yavaşça yayılıp sönen ince halka (sonra durur, sürekli yanıp sönmez).
  Hareket azaltma açıksa halka yok.
- Videoda (4:42–4:44) adım değişirken eski ve yeni baloncuk yazısı bir an üst üste okunuyor ("Not eklemek isterseniz…" ile
  "Rezervasyonu kaydetmek için…"). Geçişte eski yazı tamamen kaybolmadan yenisi görünmesin (sırayla: eski söner → yeni gelir, toplam ≤ 240 ms).

## 51.8 — Akıcılık göstergesi ve takılmalar

Videoda gösterge çoğunlukla 59–61 FPS, iyi. Ama:
- Fotoğraflar uygulamasından geri dönünce "en uzun 11335 ms" yazdı: uygulama arka plandayken geçen süre takılma sayılıyor. Uygulama gizliyken
  (visibilitychange) ölçüm durmalı, dönünce sıfırdan devam etmeli.
- Gerçek takılmalar (bunları bul, düzelt): belgeden doldurduktan sonra formu kaydırırken "en uzun 518 ms"; fiyat düzenleme alanı açılıp
  sayı klavyesi gelirken "126 ms"; belge okunurken "86 ms"; rehber adım değişirken 60–70 ms. Hedef: hiçbiri 50 ms'yi geçmesin.

## 51.9 — Titreşim (bilgi)

Zeyd videoda titreşim olmadığını söyledi. iPhone ekran kaydı alırken titreşimleri susturuyor olabilir; bu bizim hatamız olmayabilir.
Yine de kontrol et: Görev 48'deki titreşimler yerinde mi, 51.6'daki bildirim titreşimleri eklendi mi. Kodda bir şey kırılmadıysa
PROJE_DURUMU'na "ekran kaydında titreşim yok, kayıt dışında denenmeli" yaz.

## Test (kısa tut, 15 dakikayı geçme)

- Sahte ortamda 390×844 ve 375×667: Sıradaki penceresi ve Yeni rezervasyon penceresi en aşağı kaydırılmış hâlde ekran görüntüsü →
  başlık çubuğu ve Kapat güvenli alanın altında.
- 30 Kasım → 3 Aralık seçimi hem ay değiştirerek hem alt satırdaki Aralık günlerine dokunarak yapılabiliyor.
- Ücret kartı büyük yazıda ve normal yazıda ekran görüntüsü.
- Seçim çubuğu ve yeni bildirim kartı ekran görüntüsü.

## Bitince

Commit + push (main). PROJE_DURUMU güncelle. En altta çok kısa özet + deneme linki: https://zeydusht.github.io/villa-takvimim/
