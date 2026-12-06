# GÖREV 63 — "Telefonda okuma": bilinen belgeler yapay zekâsız, telefonda okunsun; emin olmazsa izinle Claude

Zeyd'in kararı (6 Aralık): Kullanıcı "bilgilerim neden dışarı gidiyor" diyebilir. Bilinen platform belgeleri (önce Villasepeti)
**telefonun içinde, kurallarla** okunsun; belge dışarı çıkmasın. Okuyucu %100 emin değilse belgeyi Claude'a göndermeden önce
kullanıcıya **o belge için** sorsun. Telefonda çalışan yapay zekâ modeli (Apple / açık kaynak) YOK.

**Kurallar:** Veritabanına dokunma, deploy etme, canlıya gönderme. **main'e PUSH ETME** (yerelde commit; PM toplu derlemede gönderir).
Gerçek misafir bilgisi içeren belgeler repoya GİRMEZ: test örnekleri uydurma isimlerle, aynı düzende yeniden üretilir.

## 63.1 — Metni çıkar (telefonda)

- **PDF:** metin katmanını pdf.js ile çıkar (konumlarıyla: sayfa, x, y). Platform PDF'leri dijital, OCR gerekmez. pdf.js'i uygulamaya
  göm (dış sunucudan yükleme yok), yalnız belge okunurken tembel yüklensin (açılış hızını bozmasın).
- **Ekran görüntüsü / fotoğraf (iPhone):** Apple'ın cihaz üstü metin tanıması (Vision, `VNRecognizeTextRequest`, accurate,
  dil tr-TR + en-US; desteklenen dilleri çalışma anında sorgula) — küçük bir Capacitor eklentisiyle. Android'de şimdilik yok → 63.4'e düşer.
- **Yapıştırılan metin:** olduğu gibi.
Çıkan metin ve konumlar yalnız bellekte; hiçbir yere yazılmaz, günlüğe düşmez.

## 63.2 — Şablon okuyucu

- `www/okuyucu/` altında şablon dosyaları; her şablon: tanıma kuralları (ör. "VİLLA SEPETİ" / "Rezervasyon Formu" başlığı, kod öneki
  `VS`), alan kuralları (etiket → değer: aynı satırın sağı / alt satır / konum), sayı ve tarih ayrıştırıcıları (Türkçe biçimler,
  "16 Ağustos 2026, Pazar, 16:00", "14.400,2 ₺", "undefined" yok sayılır). Çıktı **rezervasyon-oku'nun döndürdüğü alanlarla aynı biçim**
  (`alanlar` nesnesi; oku.ts'deki ALAN_ADLARI), böylece form doldurma, eşleştirme (Görev 53/59) aynen çalışır.
- **İlk şablon: Villasepeti Rezervasyon Formu** (Görev 52'deki düzen): rezervasyon kodu, misafir, kişi sayısı, giriş/çıkış tarih+saat,
  gece, gecelik fiyat × gece = konaklama, Temizlik Ücreti → ek_ucretler, Toplam Ücret, "VS > ES Kalan Ödeme" → platformdan_gelecek,
  "Mis > ES Ödeme (tarih)" → kalan_odeme + kalan_odeme_tarihi, Hasar depozitosu → depozito, kaynak = villasepeti, villa adı.
- Yeni şablon eklemek tek dosya + test eklemek kadar kolay olsun (Zeyd zamanla 50–100 örnek gönderecek; PM her yeni düzen için şablon
  görevi yazacak). `docs/okuyucu-sablonlari.md`: şablon nasıl yazılır, kısa.

## 63.3 — "Emin miyiz?" denetimi (yanlış doldurmaktansa sormak)

Şablon sonucu ancak şunların HEPSİ tutarsa "emin" sayılır:
- Şablon tanındı ve zorunlu alanların hepsi bulundu (kod, misafir, giriş, çıkış, toplam).
- Tarihler geçerli, çıkış > giriş, (çıkış − giriş) = yazan gece sayısı.
- gecelik × gece ≈ konaklama (±1 ₺); konaklama + ek ücretler = toplam (±1 ₺).
- Villasepeti için: platformdan_gelecek + kalan_odeme = toplam (±1 ₺) (formda bu böyle; değilse düzen değişmiş olabilir).
- Hiçbir alan iki farklı değerle bulunmadı.
Biri bile tutmazsa → "emin değil" → 63.4. (Platform formatı değiştirirse okuyucu yanlış doldurmaz, Claude'a sormaya düşer.)

## 63.4 — Emin değilse: o belge için sor

- "Bu belgeyi telefonda okuyamadım. Daha güçlü okuma için belge Anthropic'e (Claude) gönderilsin mi? Belge saklanmaz."
  [Gönder ve oku] [Elle doldururum]. "Gönder" → mevcut rezervasyon-oku akışı.
- Hesap → Gizlilik: "Telefonda okunamayan belgeler": **Her seferinde sor** (varsayılan) / **Sormadan gönder** / **Hiç gönderme**.
  Eski tek seferlik Anthropic onayı (`belgeOnay`) bu ayara dönüşür; "Sormadan gönder" seçilmeden hiçbir belge sorusuz gitmez.
- Webde (tarayıcı) 63.1 PDF yolu çalışır; resimler için 63.4.

## 63.5 — Kullanıcıya görünen

- Telefonda okunduysa formun üstündeki yeşil şeritte: "Telefonda okundu · bilgileriniz dışarı gönderilmedi" (kilit simgesi).
- Claude ile okunduysa: "Claude ile okundu".
- Okuma telefonda anlık olmalı (≤ 1 sn PDF, ≤ 2 sn fotoğraf); takılma yok (Görev 44 kuralı).

## Test (kısa, 20 dakikayı geçme)

- Uydurma isimlerle Villasepeti PDF'i (aynı düzen, metin katmanlı) + aynı formun ekran görüntüsü üret; okuyucu testleri:
  doğru alanlar, "emin"; bir rakamı bozunca / bir satırı silince "emin değil"; başka platform belgesi → "tanınmadı".
- Sahte ortamda: telefonda okundu şeridi; emin değil sorusu; Hesap → Gizlilik ayarı ekran görüntüleri.

## Bitince

Yerelde commit (PUSH YOK). PROJE_DURUMU: "Görev 63 hazır, push bekliyor" + şablon ekleme notu. En altta çok kısa özet.
