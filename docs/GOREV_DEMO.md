# GÖREV DEMO: CV için demo modu (`?demo=1`)

Zeyd, 2 Aralık 2026. Veritabanına dokunma, deploy etme, canlıya gönderme.

## İstenen

- `https://zeydusht.github.io/villa-takvimim/?demo=1` açılınca giriş ekranı hiç çıkmaz; ziyaretçi doğrudan bir villa sahibinin
  ekranına girer.
- 4 örnek villa olur: güzel villa fotoğrafları, dolu takvimler ve örnek rezervasyonlar. Ziyaretçi her ekranı gezebilir.
- Gerçek kullanıcı verisine ASLA dokunulmaz:
  - Demo tamamen sahte, yerel veriyle çalışır.
  - Kaydet / sil gibi işlemler gerçek veritabanına yazmaz.
  - Bildirim izni istenmez.
- Ekranın üstünde küçük bir "Demo" etiketi olur.
- Demo telefonda ve bilgisayar tarayıcısında test edilir.

## Nasıl (Claude Code)

1. **Yalnız `?demo=1` ile yüklenir.** `index.html`'in en başındaki küçük satır yalnız adres `demo=1` içeriyorsa `demo.js`'i yükler.
   Normal kullanıcı için hiçbir şey değişmez; ek dosya da indirilmez.
2. **Saklama bellekte.** `demo.js`, sayfanın diğer kodlarından önce çalışır:
   - `localStorage` ve `sessionStorage`'ı bellekteki birer kopyayla değiştirir. Bu tarayıcıdaki gerçek kayıtlar, oturum ve
     villalar okunmaz da yazılmaz da.
   - Değiştirme başarısız olursa demo açılmaz; sayfa demosuz adrese gider.
   - Sayfa yenilenince demo baştan başlar.
3. **Sunucu kapalı.**
   - `window.VILLA_DEMO = true` iken `VT.kurulu()` false döner. Uygulama, zaten var olan "yalnız bu cihazda" yoluyla açılır: giriş
     ekranı yok, senkron yok, otomatik yayın yok.
   - Ayrıca `fetch`, `XMLHttpRequest` ve `sendBeacon` başka adreslere (Supabase, ölçüm, belge okuma) hiçbir istek göndermez.
     Bu ikinci bir güvencedir.
4. **Bildirim yok.** Web'de `Notification.requestPermission` ve push aboneliği demoda izin penceresi açmaz. Uygulamadaki iPhone
   bildirim kartı (`pushHazir`) demoda kapalıdır.
5. **Örnek veri.** Tarihler bugüne göre üretilir; demo her gün "dolu" görünür.
   - 4 villa: Bodrum, Kaş, Kalkan, Fethiye.
   - Her villada 3 fotoğraf. Fotoğraflar Unsplash'in ücretsiz lisanslı fotoğrafları ve Unsplash'in görsel sunucusundan gösteriliyor.
     Repoya dosya indirilmedi.
   - Geçmiş ve gelecek rezervasyonlar, farklı kanallar (Direkt, Airbnb, Booking…), ödemeler, kaporalar ve depozitolar.
   - Ayrıca sezon fiyatları, giderler ve villa bilgileri (kapasite, oda, havuz, konum).
6. **Etiket.** Üstte küçük bir "Demo" etiketi durur. Dokununca kısa bir açıklama çıkar: "Örnek verilerle demo. Yaptığınız
   değişiklikler kaydedilmez; sayfa yenilenince baştan başlar."
7. **Tanıtım turu, yazı boyutu sorusu ve ipuçları demoda kapalı.** Ziyaretçi doğrudan ekranları gezer.

## Test

`docs/qa/demo/demo-test.js` (webkit + chromium; telefon 390×844 ve bilgisayar 1280×800):

- Giriş ekranı çıkmıyor.
- 4 villa fotoğraflı görünüyor.
- Takvimler dolu.
- Hiçbir ağ isteği Supabase'e gitmiyor.
- Gerçek `localStorage` değişmiyor.
- Bildirim izni istenmiyor.
- "Demo" etiketi görünüyor.

## Bitince

- Yerelde commit edilir.
- Push için Zeyd'e sorulur. Link GitHub Pages'te `main`'e push ile çalışır, ama bu push iOS derlemesini de tetikler ve henüz
  push edilmemiş Görev 58 de onunla gider.
