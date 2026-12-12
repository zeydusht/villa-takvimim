# Görev 66.4 — uzun villa ve misafir adları

Kişiler ve villalar uydurma (`docs/qa/gorev64/qa-ortam.js`: 79 harflik villa adı, 70 harflik misafir adı). Gerçek veritabanına
istek gitmez (Görev 64'ün sahte Supabase'i).

## Kural

- Kartlarda ve listelerde ad en çok 2 satır, sonu "…" (kelime ortasından bölünmez).
- Rezervasyon ayrıntısında misafirin, villa sayfasının başlığında villanın tam adı.
- Kurulum ipucu cümlesinde ("Villa …: Fotoğraf ekleyin") uzun villa adı 32 harfte, kelime sınırında kısaltılır.
- Çok büyük yazı, 320 px: yatay taşma yok.

Kısaltılan yerler: villa kartı (ad, "Dolu · misafir", "Sıradaki: … · misafir"), villa sayfası (Sıradaki, Yaklaşan rezervasyonlar,
Tümünü gör, Teklifler, durum etiketi), Misafirler (villa), Gelir & gider (başlıktaki villa adı, Alınacak / Alınan ödemeler,
tahsilat satırları), Takvim ajandası (villa ve misafir), Takvim → Misafirler (ad ve "İlk kez · … · villa"), "Hangi villam boş?" sonuç kartı.

## Test

`gorev66-test.js <adres> <ekran klasörü>` (Playwright Chromium; `CHROME=<chrome.exe>` isteğe bağlı, `NODE_PATH` playwright-core).
Uzun adın geçtiği her yazının GÖRÜNEN satır sayısı ölçülür (kırpılan satırlar sayılmaz); ad bir cümlenin içindeyse yalnız adın kendisi.

Çalıştırma: `www` klasörünü 8765'te sun, sonra `node docs/qa/gorev66/gorev66-test.js http://127.0.0.1:8765/ docs/qa/gorev66`.

Sonuç (12 Aralık 2026): 390 px normal yazı ve 320 px çok büyük yazı, her biri 11 ekran / 95 yazı — hepsi geçti (10 kontrol).
Düzeltmeden önce: 390 px'te ve 320 px'te uzun adlar 3–7 satıra yayılıyordu; 320 px çok büyük yazıda Gelir & gider'deki
"Gider ekle" / "Gelir ekle" düğmeleri ekrandan taşıyordu (adlardan bağımsız, aynı görevde düzeltildi: düğme sığmazsa alt satıra iner).

Ekranlar: `664-<ekran>-390.png`, `664-<ekran>-320-cokbuyuk.png`.

Regresyon: `docs/qa/gorev65/gorev65-test.js` (83 kontrol) ve `docs/qa/gorev64/qa-akislar.js` — hepsi geçti.
