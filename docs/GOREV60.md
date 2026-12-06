# GÖREV 60 — Bildirimler: soru sor, tek dokunuşla onaylat, sahibe yalnız önemlisi gitsin

iPhone bildirimleri artık çalışıyor (Görev 55, APNs). Zeyd'in 6 Aralık geri bildirimi: bildirimler doğru şeyi söylemiyor ve iş
akışına bağlı değil. Önce Görev 59 bitmiş olmalı (59.9 "Yerleşti yalnız onaylanınca").

**Kurallar:** Veritabanını DEĞİŞTİRME: bütün SQL'i `docs/VERITABANI_GOREV60.sql`'e yaz (geri alınan bir DO bloğunda denenebilir
olsun; PM Zeyd'in onayıyla uygular ve dener). `bildirim` function'ını değiştirebilirsin, DEPLOY ETME. **main'e PUSH ETME**
(Görev 59 + 60 tek derlemede gidecek, PM söyleyecek). Canlıya gönderme. Misafir adı / telefonu analitiğe yazılmaz (KVKK).

## Şimdiki durum (bildirim_kuyrugu, Görev 40)

09:00 "Bugün/Yarın 16:00 giriş · X", 09:00 "Bir saat sonra çıkış · X · iade edilecek depozito", 15:00 "16:00'da X gelecek · 1 saat
kaldı" (onay yoksa), 18:00 "X yerleştirildi mi?" (onay yoksa), **11:00 "X çıkış yaptı · villa hazırlığı" (onaysız kesin konuşuyor —
YANLIŞ)**, ayın 1'i 10:00 rapor hatırlatması, kayıt onayı, `bildirim_anlik` (yerlesme_bildir: sahibe ödeme durumu, bakıcıya
"yerleştirildi"). Bildirime dokununca yalnız uygulama açılıyor.

## 60.1 — Bildirime dokununca doğru yer açılsın

APNs payload'ına `eylem` ekle: `yerlestir` | `cikis` | `rapor` | `rezervasyon` (+ villa_id, rezervasyon_id; rapor için ay).
Uygulama bildirime dokunulunca (soğuk açılışta da) ilgili hızlı pencereyi açar (60.2 / 60.3 / rapor ekranı / rezervasyon ayrıntısı).

## 60.2 — Giriş: "X geldi mi?" hızlı onay (bildirimden ve Sıradaki kartından)

- 15:00 bildirimi: "Villa Salta · X 1 saat içinde gelecek · Girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)". eylem=yerlestir.
- Dokununca alttan küçük pencere, iki kısa adım (Sıradaki kartındaki "Misafiri yerleştir" de aynı pencereyi açar):
  1. **"Kalan ödemeyi aldınız mı?"** Tutar büyük: "10.200 ₺" altında küçük "Kapora 2.800 ₺ önceden alındı · 5.000 ₺ depozito dahil".
     [Evet, 10.200 ₺ aldım] · [Başka tutar aldım] (sayı alanı açılır) · [Henüz almadım]. Kalan 0 ise bu adım atlanır.
  2. **"Misafiri villaya yerleştirdiniz mi?"** [Evet, yerleştirdim] · [Henüz gelmedi].
  "Evet, yerleştirdim" → giris_onay + alınan ödeme (ve depozito alındı) mevcut kayıt yerlerine yazılır, başarı bildirimi + titreşim.
  "Henüz gelmedi" → pencere kapanır, hiçbir şey yazılmaz.
- 18:00 hatırlatma (onay yoksa) aynen, metin: "X yerleştirildi mi? Dokunup onaylayın." eylem=yerlestir.
- Onaydan sonra SAHİBE (onaylayan sahip değilse): "Villa Salta · X yerleştirildi · 10.200 ₺ alındı (onaylayan: Ahmet)".
  Eksik alındıysa: "… 8.000 ₺ alındı · 2.200 ₺ eksik". yerlesme_bildir'i buna göre güncelle.

## 60.3 — Çıkış: onaysız "çıktı" demek yok

- 09:00 "X 10:00'da çıkacak · 5.000 ₺ depozito iade edilecek" (var; eylem=cikis).
- 11:00 "çıkış yaptı · villa hazırlığı" KALDIR. Yerine 10:30 (onay yoksa): "X çıktı mı? Depozitoyu iade ettiniz mi?" eylem=cikis.
- Dokununca hızlı pencere: "X çıktı mı?" → [Çıktı] sonra depozito sorusu (Görev 56.2'deki üç seçenek: Tamamını iade ettim / Bir kısmını
  kestim (tutar) / Hiç iade etmedim; depozito yoksa bu adım yok) · [Henüz çıkmadı].
- Kaydedilince cikis_onay + depozito kaydı; SAHİBE (onaylayan sahip değilse): "Villa Salta · X çıktı · 5.000 ₺ depozito iade edildi"
  (ya da "3.000 ₺ kesildi"). Yeni tetikleyici `tr_cikis_bildir` (yerlesme_bildir'in kardeşi).
- "Villa hazırlığı" bildirimi bakıcıya, çıkış ONAYLANINCA gitsin: "Villa Salta boşaldı · Bir sonraki giriş 9 Aralık 16:00".

## 60.4 — Sahip için "Yalnız önemli bildirimler"

- Hesap → Bildirimler: iki seçenek: **Tüm bildirimler** (varsayılan) · **Yalnız önemli olanlar**: "Misafir yerleşti, misafir çıktı
  ve aylık rapor". Bakıcılar her zaman iş bildirimlerini alır (bu ayar bakıcı rolündeki villalara uygulanmaz).
- Saklama: `profiller.bildirim_duzeyi text not null default 'hepsi' check (bildirim_duzeyi in ('hepsi','onemli'))` (SQL dosyasına);
  kullanıcı yalnız kendi satırını güncelleyebilsin (mevcut RLS / RPC'ye uygun).
- bildirim_kuyrugu: 'onemli' kullanıcıya, SAHİP olduğu villalar için yalnız 60.2 / 60.3'teki "yerleşti" / "çıktı" bildirimleri,
  aylık rapor ve (yönetici / onaycıysa) kayıt onayı gider.

## 60.5 — Ayın 1'i: rapor özeti bildirimde

10:00 bildirimi (sahiplere, villa başına değil kullanıcı başına bir tane): "Kasım raporu hazır · 9 rezervasyon · 125.400 ₺ gelir ·
18.000 ₺ gider · Kaynak: Airbnb 4, Villasepeti 3, sizin girdiğiniz 2". Gelir / gider uygulamadaki Gelir & gider ekranıyla AYNI hesaptan
(çift hesap yazma; SQL'de aynı kuralları uygula ya da mevcut RPC'yi kullan, farkı PROJE_DURUMU'na yaz). eylem=rapor → Gelir & gider,
geçen ay seçili, "PDF indir" görünür. Rezervasyon yoksa: "Kasım'da rezervasyon yoktu · gider 3.000 ₺".

## 60.6 — Metinler ve sıklık

- Bildirim başlığı villa adı, metin kısa (iPhone kilit ekranında 2 satıra sığsın, ≤ 90 karakter).
- Aynı rezervasyon için aynı gün aynı tür bildirim bir kez (bildirim_gonderim, şimdiki gibi).
- Uygulama açıkken gelen bildirim: uygulama içi kart (Görev 51.6) + titreşim; dokununca 60.1 eylemi.

## Test (kısa, 20 dakikayı geçme)

- SQL: dosyayı yazarken her saat için (09, 10:30, 15, 18, ayın 1'i 10) beklenen kuyruk satırlarını yorum olarak yaz; PM uygulayınca
  geri alınan DO bloğunda dener.
- Sahte ortamda: bildirime dokunma taklidi → 60.2 penceresi iki adım (tam / başka tutar / henüz almadım), 60.3 penceresi,
  Hesap → Bildirimler seçeneği; ekran görüntüleri.
- apns.ts payload testi (eylem alanı).

## Bitince

Yerelde commit (PUSH YOK). PROJE_DURUMU: "VERITABANI_GOREV60.sql PM onayı bekliyor; bildirim function yeniden deploy edilmeli;
Görev 59 + 60 tek derleme için push bekliyor". En altta çok kısa özet.
