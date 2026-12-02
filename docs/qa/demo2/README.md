# Görev Demo2: demo modu düzeltmeleri (3 Aralık 2026)

## Nasıl çalıştırılır

```bash
# www/ 8765'te sunulur; webkit + chromium (yoksa Edge), telefon 390×844 ve bilgisayar 1280×800;
# webkit'te ayrıca saat 15 Mart 2027 ve 30 Temmuz 2027'ye çekilerek (demo başka bir günde açılmış gibi).
node docs/qa/demo2/demo2-test.js http://127.0.0.1:8765/ docs/qa/demo2
```

## Ne değişti

1. Konum: villalar Kızıltaş, Kalkan · Çukurbağ Yarımadası, Kaş · Kalamar, Kalkan · Limanağzı, Kaş (hepsi "/ Antalya"). Bodrum ve Fethiye yok.
2. Tarihler:
   - Demo verisi zaten açıldığı güne göre üretiliyordu. Artık "bugün" Türkiye saatiyle hesaplanıyor (uygulama da öyle sayıyor), böylece başka saat diliminden açılınca bir gün kayma olmuyor.
   - Hesap → Görünüm'deki yazı boyutu örneğinde sabit "Pazartesi 23 Kasım · Hasan Demir girecek" yazıyordu. Artık bugünden 3 gün sonrası yazıyor. Bu düzeltme uygulamanın kendisinde de geçerli.
3. Depozito:
   - Demoda yalnız en son çıkan misafir için tek bir soru var.
   - Daha önce çıkanların depozitosu "iade edildi" kayıtlı. Bugün çıkacak misafirin depozitosu yok; çıkış saati geçince ikinci soru çıkmasın diye.
   - Üç seçenek aynen duruyor.
   - Cevaplayınca kart kapanıyor, başka soru gelmiyor; Villalar'daki "Depozito sorulmadı" etiketi de kalkıyor.
   - Gerçek uygulamada birden fazla misafirin depozitosu bekliyorsa "1/2" yine çıkıyor; değiştirilmedi.
4. "Sıradaki" kartı (uygulamanın kendisinde de):
   - Villa başlığının hemen altında, depozito kartının üstünde.
   - Koyu yeşil (#0B5B57) dolu bir kart: büyük saat (~47 px) ve büyük misafir adı; altında "girecek / çıkacak · tarih gün".
   - Sağ üstte beyaz, kalın kalan gün etiketi ("3 gün sonra", "Yarın"); "Bugün" sarı.
   - Ödeme durumu (Görev 43.1) artık kartın rengi değil. Kartın içinde ikon ve yazıyla gösteriliyor: tam yeşil, eksik amber, fazla kırmızı.
5. Yaklaşan rezervasyonlar listesinde ilk 3 kart görünüyor (önce 6). Gerisi başlıktaki "Tümünü gör (N)" ile açılıyor. Bu da uygulamanın kendisinde geçerli.
6. Belgeden rezervasyon ekle (demo):
   - Villalarım'da "Belgeden rezervasyon ekle" düğmesi görünüyor.
   - Pencerede hazır bir örnek belge var: "Rezervasyon onayı", Villa Lavanta, Laura Bennett, 21. günden 5 gece, tutarlar.
   - "Bu belgeyi oku" düğmesine ya da dört seçenekten herhangi birine basılınca "Belge okunuyor…" çubuğu çıkıyor, belgenin üstünden tarama çizgisi geçiyor (yaklaşık 1,8 sn).
   - Sonra gerçek uygulamadaki akış izleniyor: "Bu rezervasyon mu?" (villa, tarih, misafir, kişi, toplam, girişte alınacak) → "Evet, doldur" → belgeyle dolu form → "Rezervasyonu kaydet" → rezervasyon demo takvimine ekleniyor.
   - Sunucuya ya da yapay zekâya hiçbir istek gitmiyor; belge okuma demoda tamamen yerel çalışıyor.
   - "Belge Anthropic'e gönderilir" onayı demoda sorulmuyor, çünkü hiçbir şey gönderilmiyor.
   - Formdaki "Belgeden doldur" da demoda aynı örnek belgeyi kullanıyor.
7. Pencere açıkken üstteki "Demo" etiketi gizleniyor; önceden pencerenin "Kapat" düğmesinin üstüne biniyordu.
8. Bilgisayarda açılış (uygulamanın kendisinde de, geniş ekranda):
   - Açılış perdesi (ev logosu, yükselen daire, desen) artık bütün ekranı kaplamıyor; ortadaki uygulama sütununda (28rem) oynuyor ve iki yan beyaz kalıyor.
   - İlk kare de öyle: sayfa yüklenirken yalnız ortadaki sütun koyu.
   - Logonun boyu sütuna göre hesaplanıyor, ardından uygulama aynı çerçevede beliriyor.
   - Telefonlarda (480 px altı) hiçbir şey değişmedi.
   - Test: `node docs/qa/demo2/acilis-test.js http://127.0.0.1:8765/ docs/qa/demo2`. webkit ve chromium'da, telefon ve bilgisayarda çalışıyor. Açılışın 7 anından kareler: acilis-bilgisayar-1…7.png, acilis-telefon-1…7.png.

## Sonuç: 132 kontrol, hepsi geçti

Eski testler de geçti: demo, 58, 56 (depozito kartı artık Sıradaki'nin altında bekleniyor), 53, 55, 49, 54. Görev 42 okunabilirlik taraması (webkit, 320 px, Çok büyük; villa sayfası, rezervasyon detayı ve ana ekran) yeni sorun göstermedi.

| Ekran | Dosya |
|---|---|
| Villalarım: belge düğmesi, Kalkan / Kaş villaları | d2-1-villalar-telefon.png, d2-1-villalar-bilgisayar.png |
| Villa sayfası: Sıradaki en üstte, altında tek depozito sorusu | d2-2-villa-telefon.png, d2-2-villa-bilgisayar.png |
| Hesap: yazı boyutu örneği bugüne göre | d2-3-hesap-telefon.png |
| Örnek belge | d2-4-belge-telefon.png, d2-4-belge-bilgisayar.png |
| Okunuyor (tarama) | d2-5-okunuyor-telefon.png |
| Bu rezervasyon mu? | d2-6-eslesme-telefon.png, d2-6-eslesme-bilgisayar.png |
| Belgeyle dolu form | d2-7-form-telefon.png, d2-7-form-bilgisayar.png |
| Takvime eklendi | d2-8-eklendi-telefon.png, d2-8-eklendi-bilgisayar.png |
