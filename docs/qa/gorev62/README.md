# Görev 62 — Gerçek paylaşım uzantısı (Share Extension) + rehberin yeri

Test: `node docs/qa/gorev62/gorev62-test.js <adres> <demo.json> docs/qa/gorev62` (webkit, 390 px; büyük yazıda 390, çok büyük yazıda 320 px).
34 kontrol, 0 hata.

Bu bilgisayar Windows: Xcode / simülatör yok, Swift burada derlenmedi. Uzantının (ios/App/Paylas) ve uygulamanın küçük eklentisinin
(ios/App/App/VTPaylasimPlugin.swift) ilk derlemesi GitHub Actions'ta (macOS) yapılır; derleme, iki hedefin imzası, App Group ve
sürüm numaralarının eşitliği orada denetlenir (ios.yml). Simülatörde "Dosyalar → PDF → Paylaş → Villa Takvimim" ekran görüntüsü
bu yüzden yok; uygulamanın içindeki yol aşağıdaki sahte eklentiyle denendi.

Sahte ortam: uzantının App Group kabına (belge-gelen/) bıraktığı dosyalar sahte `VTPaylasim` eklentisinde durur (bekleyenler / oku / sil);
uzantının uygulamayı açtığı adres `villatakvim://belge?id=<ad>` sahte `App` eklentisinden gelir. Sunucu (rezervasyon-oku) sahte.
Belgeler uydurma adlarla (docs/qa/gorev49/ornekler); gerçek misafir bilgisi yok.

| Ekran | Ne gösteriyor |
|---|---|
| 621-kapaliyken-pdf-onay-390.png | Uygulama kapalıyken PDF paylaşıldı: giriş yapılınca belge kaptan okundu, silindi, onay kartı geldi (+ ilk seferlik ipucu) |
| 622-acikken-metin-onay-390.png | Uygulama açıkken WhatsApp mesaj metni paylaşıldı: UTF-8 metin olarak okundu, onay kartı |
| 623-pencere-satir-*.png | "Belgeden rezervasyon ekle" penceresi: seçeneklerin altında "WhatsApp'tan da gönderebilirsiniz · Nasıl? ›" (normal / büyük / çok büyük yazı) |
| 624-rehber-ust-*.png, 625-rehber-alt-*.png | 3 adımlı resimli rehber (normal / büyük / çok büyük yazı) |

Kontrol edilenler: soğuk açılışta giriş beklenir; okunan belge kaptan silinir; öne gelme olayı aynı belgeyi ikinci kez vermez; uzantı
uygulamayı açamadıysa uygulama öne gelince belgeyi kendisi bulur; boş metinde "Paylaşılan metin boş."; Villalar'da eski bağlantı yok;
düğme-satır yalnız iPhone uygulamasında (web sitesinde yok); rehber pencerenin üstünde açılır, "Anladım" ile kapanır, WhatsApp logosu yok.

Eski testler: 53, 54, 58, 59 (59.7 yeni yere göre güncellendi; 597a / 597b2 ekranları kaldırıldı), 61 geçiyor; 58'deki bildirim
titreşimi kontrolü bir kez zamanlamadan düştü, iki tekrarda geçti. ASC profil testi 20/20, Deno 32 test geçti.
