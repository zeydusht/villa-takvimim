# GÖREV 65 — Giriş ekranında "Demo'yu gez" + QA'den kalan 3 küçük karar (dış TestFlight öncesi son sürüm)

Zeyd'in kararı (11 Aralık): Apple incelemecisi ve meraklı kullanıcı hesap açmadan uygulamayı gezebilsin. Görev Demo'daki girişsiz demo
modu (`?demo=1`, 4 fotoğraflı örnek villa, bellekte veri) uygulamanın giriş ekranından tek dokunuşla açılsın. Ayrı demo hesabı YOK.

**Kurallar:** Veritabanını değiştirme (gerekirse `docs/VERITABANI_GOREV65.sql`), deploy etme, canlıya gönderme. Her madde yerelde ayrı
commit; en sonda **TEK push** (önce `git pull --rebase`), GitHub Actions iOS yeşil olana kadar bekle, build numarasını yaz.

## 65.1 — "Demo'yu gez" düğmesi

- Giriş / kayıt ekranında, "Giriş yap"ın altında ikincil (çerçeveli) düğme: **"Demo'yu gez"**, altında küçük gri: "Hesap açmadan örnek
  villalarla deneyin". İngilizcesi: "Try the demo" / "Explore with sample villas, no account needed". Hem uygulamada hem webde.
- Dokununca Görev Demo'daki demo modu açılır (aynı örnek veri, aynı 4 fotoğraf). Uygulamada URL parametresi yok: aynı modu bir durum
  bayrağıyla aç (oturum açılmaz, gerçek veritabanına hiçbir istek gitmez, hiçbir şey cihaza kalıcı yazılmaz).
- **Fotoğraflar uygulamanın içinde paketli** olsun (internet yokken de demo açılsın); dış sunucudan yüklenmesin.
- Üstte ince, sabit şerit: "Demo · örnek veriler, kaydedilmez" + **"Demodan çık"**. Çıkınca giriş ekranına döner, demo verisi silinir.
- Demo açılırken hiçbir izin istenmez (bildirim, Face ID, kamera). Rehber (yardımlı mod) demo içinde normal çalışsın.
- Demo içinde sunucu gerektiren yerler kırılmasın: belge okuma telefonda (Villasepeti şablonu) çalışır, bulut gerekirse "Demo'da yalnız
  telefonda okuma çalışır" der; bildirim izni kartı, hesap silme, kullanıcı onayı, iCal bağlama "Demo'da kullanılamaz" diye kibarca
  söyler. Teklif linki / misafir sayfası demo içinde önizleme olarak açılsın (paylaşılabilir gerçek link üretmesin).
- Gerçek hesapla girişli bir kullanıcıda bu düğme görünmez (yalnız giriş ekranında). Demodan çıkınca önceki gerçek oturum varsa
  bozulmamış olmalı.
- `docs/APPSTORE.md` → İnceleme notu ve Beta App Review notu (TR/EN): "Giriş ekranında 'Demo'yu gez' (Try the demo) düğmesine
  dokunun; hesap gerekmez. Tüm ekranlar örnek verilerle açılır." "Giriş gerekli mi" satırını buna göre güncelle.

## 65.2 — Bakıcı rezervasyon iptal edemesin

QA: bakıcı rezervasyonu iptal edebiliyor. Karar: **iptal / silme yalnız villa sahibi**. Bakıcı hesabında iptal düğmesi görünmesin.
Veritabanı (RLS / RPC) da bakıcının silmesine izin veriyorsa sunucu tarafı için SQL'i `docs/VERITABANI_GOREV65.sql`'e yaz (PM uygular);
istemci tarafını şimdi yap.

## 65.3 — Kalandan fazla ödeme girilince sor

Ödeme eklerken tutar kalanı aşıyorsa kaydetmeden önce: "Kalan 10.200 ₺, siz 1.234.567 ₺ yazdınız. Doğru mu?" [Evet, kaydet]
[Düzelt]. Depozito dahil kalanı esas al (şimdiki hesap). Görev 60 hızlı onay penceresindeki "Başka tutar aldım" için de aynı.

## 65.4 — Belge bulut onayını geri alma

Hesap → Gizlilik: Görev 64.1'deki tek seferlik onay verildiyse satır: "Telefonda okunamayan belgeler Claude'a gönderilir · Onayı geri al".
Geri alınca bir sonraki zor belgede onay yeniden sorulur.

## Test (kısa, 15 dakikayı geçme)

Sahte ortamda: giriş ekranı → Demo'yu gez → villa, takvim, rezervasyon, teklif önizleme, Gelir & gider, rehber → Demodan çık → giriş
ekranı; internet yokken demo açılıyor; bakıcıda iptal yok; fazla ödeme sorusu; onayı geri al. Ekran görüntüleri (TR + EN).

## Bitince

Tek push, Actions yeşil, build numarası. PROJE_DURUMU güncelle. En altta çok kısa özet.
