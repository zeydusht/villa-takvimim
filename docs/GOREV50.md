# GÖREV 50 — Belgeden doldur hata metni + rehberde "dokunuş geçmiyor" sorunu

Kısa görev. Veritabanına ve Edge Function'lara dokunma (rezervasyon-oku PM tarafından yayınlandı, çalışıyor).

## Zeyd'in yaşadığı

1. "Belgeden doldur"u denedi, **"İnternet bağlantısı gerekiyor"** dedi. İnterneti vardı.
   Sebep: fonksiyon henüz yayında değildi, sunucu CORS'suz 404 döndü, `fetch` TypeError attı, kod bunu "internet yok" sandı
   (`www/index.html` ~9289: `e.name==="TypeError"` → internet metni). Fonksiyon artık yayında, ama metin yanlış yönlendiriyor.
2. Rehber (onboarding): "Gri ekran geldi, dokundum, dokunmadı. İlla 'Tamam / onayla'ya bastım, ondan sonra dokundurttu."
   Yani kullanıcı ekranda bir yere dokunuyor, hiçbir şey olmuyor, ne olduğunu anlamıyor. Bu kabul edilemez.

## 50.1 — Belge hata metni

- `navigator.onLine === false` → "İnternet bağlantısı gerekiyor." (aynen kalsın)
- Çevrimiçi ama istek hiç cevap alamadı (TypeError, CORS, 404, 5xx gövdesiz) → **"Belge okuma şu an çalışmıyor. Biraz sonra tekrar deneyin ya da bilgileri elle girin."**
- Sunucu `{hata: "..."}` döndürdüyse o metni göster (zaten öyle, bozma).
- dil.js'e İngilizcesini ekle.

## 50.2 — Rehberde hiçbir dokunuş "sessizce ölmesin"

Kural: **kullanıcının her dokunuşu ya işe yarar ya da görünür bir sonuç verir.** Hiçbir şey olmaması yasak.

1. **Önce sorunu bul.** Sahte ortamda (harness) ilk açılış rehberini baştan sona yürüt. Her adımda:
   - vurgulanan yerin (deliğin) ortasına dokun → beklenen şey İLK dokunuşta olmalı;
   - gri alana dokun → ne olduğunu not et.
   Ayrıca şu iki durumu özellikle dene, Zeyd'in gördüğü bunlardan biri olabilir:
   - Rehber açıkken başka bir gri pencere açılıyor (ör. "Belgeden doldur" ilk kullanım onayı `belgeOnay`, ödeme penceresi vb.).
     Rehberin belge düzeyindeki dokunuş yakalayıcısı bu pencerenin dokunuşlarını yutuyor mu?
   - Yazı bekleyen adım (`bekle:"deger"`): alan dolmadan başka yere dokununca ne oluyor?
   Bulduğun sebebi PROJE_DURUMU'na bir satırla yaz.
2. **Gri alana dokunmak = rehber kapanır** (✕ ile aynı: yalnız o anki rehber kapanır, Yardımlı mod değişmez, kalınan adım saklanır).
   Hafif titreşim + altta kısa bildirim: "Rehber kapandı. Devam etmek için ? düğmesine dokunun." Dokunuşun kendisi arkaya geçmez
   (yanlışlıkla bir şey silinmesin). `serbest` alanlar eskisi gibi serbest kalır.
3. **Rehber açıkken üstte başka bir pencere (overlay/sheet) açılırsa** rehber o pencere kapanana kadar duraklar
   (perde, delik, baloncuk gizlenir, dokunuş yakalayıcı kapalı). Pencere kapanınca kaldığı yerden devam eder.
4. "Tamam" / "Bu adımı geç" düğmesine basmak hiçbir adımda dokunmanın ön şartı olmasın.

## Test (kısa tut)

- Sahte ortamda ilk açılış rehberi: her adımda deliğe 1 dokunuş → ilerliyor; gri alana 1 dokunuş → rehber kapanıyor + bildirim.
- Rehber açıkken belgeOnay penceresi: "Devam" ve "Vazgeç" ilk dokunuşta çalışıyor.
- Belge hata metni: çevrimdışı → internet metni; çevrimiçi + sahte 404 → "şu an çalışmıyor" metni.
- Büyük test matrisine girme; bu üç madde yeterli. 10 dakikayı geçen test yok.

## Bitince

- Commit + push (main). Canlıya (canli) GÖNDERME, Zeyd "yayınla" demeden yok.
- PROJE_DURUMU.md güncelle.
- En altta çok kısa özet + deneme linki: https://zeydusht.github.io/villa-takvimim/
