# GÖREV 64 — Uçtan uca QA (sınırları zorla) + belge okuma ayarı sadeleşsin + App Store son kontrolü

Zeyd uyuyor; sabaha kadar zaman var, acele yok. Sen bu gece **ürün yöneticisi gözüyle test eden QA'sın**: uygulamanın HER ekranını,
gerçekçi ve aşırı verilerle kurcala, sorunları bul, önemlileri düzelt, kalanları rapora yaz. Hedef: dış TestFlight'a (external
testers) çıkmaya hazır, App Store kurallarına uyan bir sürüm.

**Kurallar:** Veritabanını DEĞİŞTİRME (gerekirse `docs/VERITABANI_GOREV64.sql` yaz, PM uygular). Edge Function deploy etme. Canlıya
(canli) gönderme. Testler yalnız sahte ortamda (harness) / demo verisiyle; gerçek hesap verisine dokunma. Her düzeltmeyi yerelde
ayrı commit et; **en sonda TEK push** (önce `git pull --rebase`), GitHub Actions iOS yeşil olana kadar bekle ve doğrula.
Bir düzeltme büyükse ya da bir ürün kararı gerektiriyorsa YAPMA, rapora "PM kararı gerekiyor" diye yaz.

## 64.1 — Belge okuma: üç seçenekli ayar kalksın, tek seferlik onay kalsın

Zeyd: "Hesap → Gizlilik'teki 'Telefonda okunamayan belgeler' (Her seferinde sor / Sormadan gönder / Hiç gönderme) gerek yok, kaldırın.
Önce bizim okuyucu çalışsın, çözemezse cloud'a gitsin, kullanıcıya her seferinde sormayalım."
- Ayarı ve her belgede sorulan "Claude'a gönderilsin mi?" sorusunu KALDIR. Akış: telefonda okuma → emin değilse otomatik Claude.
- **AMA** App Store kuralı 5.1.2(i) üçüncü taraf yapay zekâya kişisel veri göndermeden önce açık izin istiyor. Bu yüzden
  **yalnız ilk kez** buluta gönderilmesi gerektiğinde kısa bir onay kalır (Görev 49'daki tek seferlik onay gibi): "Telefonda okunamayan
  belgeler okunmak için Anthropic'e (Claude) gönderilir; saklanmaz, eğitimde kullanılmaz. [Tamam] [Vazgeç]". Tamam denince o cihazda bir
  daha sorulmaz. Vazgeç → bu belge elle doldurulur (bir sonraki zor belgede tekrar sorulur).
- Telefonda okunduğunda "Telefonda okundu" şeridi kalsın; bulutta okunduğunda "Claude ile okundu".
- **gizlilik.html düzelt:** şu an "Anthropic'te saklanmaz" yazıyor — YANLIŞ. Doğrusu: Anthropic API girdileri ve çıktıları en fazla 30 gün
  içinde siler, model eğitiminde kullanmaz; bizde hiç saklanmaz. Ayar anlatan cümleleri (üç seçenek) kaldır, tek seferlik onayı anlat.

## 64.2 — Uçtan uca QA (sınırları zorla)

Sahte ortamda şu veri setleriyle her ekranı gez (390×844 ve 375×667, normal / büyük / çok büyük yazı, açık tema):
- **Boş hesap** (hiç villa yok), **1 villa**, **15 villa**, **1 villada 300 rezervasyon** (geçmiş + gelecek), **aynı gün giriş + çıkış**,
  **çok uzun villa / misafir adı** (60+ karakter, Türkçe karakterler), **çok büyük tutarlar** (9.999.999 ₺), **EUR / GBP**,
  **20 teklif**, **10 opsiyon**, **5 bağlı iCal takvimi** (biri hata veren), **bakıcı hesabı** (kısıtlı yetki), **onaysız yeni hesap**,
  **internet yok**, **yavaş internet** (istekler 5 sn).
- Her ekranda bak: liste uzunluğu (Sıradaki gibi: kısa önizleme + "Tümünü gör"), taşan / kesilen yazı, harf harf kırılma, üst üste binme,
  boş durum metni, yükleniyor durumu, hata mesajı (anlaşılır Türkçe mi?), geri / kapat davranışı, kaydetmeden çıkma, 60 FPS (uzun listede
  kaydırma), titreşim, karanlık arka planda okunurluk, erişilebilirlik (dokunma alanı ≥ 44 px, ekran okuyucu etiketleri).
- Akışlar: kayıt → onay bekleme → giriş; villa ekle / düzenle / sil; rezervasyon ekle / düzenle / iptal; belgeden doldur (telefonda +
  bulut, sahte cevap); paylaşım uzantısından gelen belge (taklit); teklif oluştur → misafir sayfası; opsiyon süresi dolması; ödeme ekle /
  depozito iade; giriş / çıkış onayı (Görev 60 pencereleri); bildirim izni; Face ID kilidi; Gelir & gider + PDF; iCal dışa / içe aktarma;
  yardımlı mod rehberi baştan sona; hesap silme; çıkış yap / tekrar gir; dil (İngilizce) — İngilizce metinde eksik çeviri var mı.
- Bulduğun her sorunu `docs/qa/QA_RAPORU_64.md`'ye yaz: ekran, adım, beklenen / olan, ekran görüntüsü yolu, önem:
  **P0** (çöküyor / veri kaybı / yanlış para / güvenlik) · **P1** (kullanıcı takılır, iş görmez) · **P2** (görsel / küçük).
- **P0 ve P1'leri düzelt**, P2'leri listede bırak (kolay ve risksizse düzelt). Her düzeltmeden sonra ilgili akışı tekrar dene.

## 64.3 — App Store / dış TestFlight son kontrolü

Kontrol et, eksikse düzelt ya da rapora yaz:
- Hesap silme uygulama içinden bulunabilir ve çalışıyor (5.1.1(v)).
- Gizlilik politikası bağlantısı uygulamada ve App Store Connect'te kullanılacak URL çalışıyor (villatakvimim.com/gizlilik.html canlıda
  eski olabilir — PM'e not).
- Üçüncü taraf yapay zekâ onayı (64.1) ilk gönderimden ÖNCE çıkıyor (5.1.2(i)).
- Her izin metni (kamera, Face ID, bildirim; galeri artık izinsiz) Türkçe ve amacını söylüyor; kullanılmayan izin metni yok.
- Demo / boş / "yakında" içerik, kırık bağlantı, deneme verisi (ör. "Deneme Villa (iCal testi)") görünmüyor (2.1, 2.3).
- Uygulama Apple ile giriş gerektirmiyor mu (yalnız e-posta/şifre ise gerekmez — doğrula) (4.8).
- Paylaşım uzantısı ve belge türleri doğru adla görünüyor; uzantı çökmesiz.
- ITSAppUsesNonExemptEncryption doğru; iPhone-only (TARGETED_DEVICE_FAMILY=1) bilinçli.
- `docs/APPSTORE.md`'yi güncelle: dış TestFlight için "Test bilgileri" (ne test edilmeli — Türkçe + İngilizce kısa metin), geri bildirim
  e-postası (destek@villatakvimim.com), App Review demo hesabının nasıl kullanılacağı (hazır değilse PM'e not), "Beta App Description".

## Bitince

- Tek push, Actions yeşil, build numarası.
- PROJE_DURUMU güncelle.
- En altta: kaç sorun bulundu (P0/P1/P2), kaçı düzeltildi, PM kararı gereken maddeler (madde madde, kısa), build numarası.
