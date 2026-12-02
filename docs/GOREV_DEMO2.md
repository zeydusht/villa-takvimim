# Görev Demo2: demo modu (?demo=1) düzeltmeleri

Dil Türkçe kalacak. Gerçek veritabanına hiçbir istek gitmeyecek. Telefonda ve bilgisayar tarayıcısında test edilecek.

1. Konum: demo villalarının hiçbiri Bodrum'da olmasın; hepsi Kalkan, Kaş / Antalya olsun.
2. Tarihler: demo verisindeki bütün tarihler (rezervasyonlar, giriş / çıkışlar, Hesap sayfasındaki yaklaşan kart, depozito
   hatırlatmaları) bugünün tarihine göre hesaplansın. Demo ne zaman açılırsa açılsın geçmiş bir tarih "yaklaşan" diye görünmesin.
3. Depozito sorusu: kartın 3 seçeneği aynen kalsın ("İade ettim", "Bir kısmını kestim", "Hiç iade etmedim"). Demoda art arda
   birden fazla bekleyen soru (1/2, 2/2) olmasın: yalnız en son çıkan misafir için tek bir soru. Cevaplayınca kart kapansın,
   arkasından başka soru gelmesin. Eski misafirlerin depozitoları demo verisinde iade edilmiş olarak dursun.
4. "Sıradaki" kartı: villa sayfasında depozito kartının üstüne alınsın; daha büyük ve dikkat çekici olsun (uygulamanın ana koyu
   yeşiliyle dolu kart, büyük saat ve isim, belirgin kalan gün etiketi). Sayfada ilk göze çarpan şey bu olsun.
5. Sıradaki listesi: aşağıdaki yaklaşan rezervasyonlar listesinde yalnız ilk 3 görünsün, gerisi "Tümünü gör" ile açılsın.
6. Belgeden rezervasyon ekle: Villalarım'da görünür bir "Belgeden rezervasyon ekle" düğmesi olsun. Demoda gerçek yapay zekâ / API
   çağrısı YAPILMASIN (link herkese açık; maliyet ve kötüye kullanım riski). Hazır bir örnek rezervasyon belgesi gösterilsin; kısa
   bir "okunuyor…" animasyonundan sonra villa, tarih, misafir ve fiyat alanları dolsun; onaylayınca rezervasyon demo takvimine
   eklensin. Akış gerçek uygulamadaki gibi görünsün.
7. (Zeyd, ek) Bilgisayardan açılınca açılış animasyonu (ev logosu, yükselen daire, desen) bütün ekranı kaplıyor, sonra ortada
   telefon boyutunda uygulama çıkıyor. En baştan telefon boyutunda olsun: açılış da ortadaki telefon boyutlu çerçevede oynasın,
   sağ ve sol kenarlar beyaz kalabilir. Bu yapıldıktan sonra push edilsin.

Bitince mesajın en altına çok kısa özet ve demo linki: https://zeydusht.github.io/villa-takvimim/?demo=1
