# GÖREV 59 — Belgeden doldurma: doğru alanlar, eşleşen rezervasyonu gerçekten güncelle, kaydetmeden çıkma uyarısı

Zeyd'in 6 Aralık denemesi (TestFlight build 295). WhatsApp → Paylaş → Villa Takvimim → belge okundu, takvimdeki rezervasyonla eşleşti
(ad "x" olarak kayıtlıydı). Ekran görüntüleri: "Rezervasyonu düzenle" formu.

**Kurallar:** Veritabanı değişikliği gerekiyorsa UYGULAMA: `docs/VERITABANI_GOREV59.sql` yaz (PM, Zeyd'in onayıyla uygular).
Edge Function'ı değiştirebilirsin, DEPLOY ETME (PM eder). **main'e PUSH ETME**: yerelde commit et; Görev 60 da bitince PM tek
derleme için push ettirecek. Canlıya (canli) gönderme.

## 59.1 — Eşleşen rezervasyonu belgeyle GERÇEKTEN güncelle

Şimdi: eşleşen kayıtta ad "x" kaldı, altında amber "Belgede: Onur Çelik" yazıyor; konaklama 25.000 kaldı, altında "Belgede: 77.001 ₺".
Yani belge yalnız öneri gibi gösteriliyor, kullanıcı tek tek düzeltmek zorunda.

İstenen: belgeyle doldurulan her alan belgedeki değerle DEĞİŞİR; eski değer altında küçük gri satırda kalır:
"Önceden: x · Geri al" (Geri al o alanı eski değerine döndürür). Belgede olmayan alanlar (ör. telefon) eskisi gibi kalır.
Değişen alanlar 1,5 sn hafif vurgulanır (açık yeşil zemin, söner). Emin olunmayan alanlar amber kenarla işaretli kalır (şimdiki gibi).

## 59.2 — Ücretler doğru kutulara (not alanına değil)

Şimdi: "Kod VS6XHESF · Temizlik Ücreti 5.000 ₺" NOT alanına yazılmış; Konaklama ücreti kutusuna belgedeki TOPLAM (77.001) önerilmiş.

İstenen (Villasepeti örneği):
- **Konaklama ücreti** = `konaklama_tutari` (72.001). Yoksa toplam − ek ücretler.
- **Ek ücret** = `ek_ucretler` toplamı (5.000) ve etiketi: satır adı "Ek ücret (Temizlik)". Birden fazla ek ücret varsa adları
  "Temizlik + Havlu" diye birleşir, tutar toplamı yazılır.
- **Depozito** = `depozito` (5.000, toplamın dışında — şimdiki gibi).
- **Toplam** = 77.001 olmalı (konaklama + ek ücret); belgedeki toplamla tutmuyorsa toplam satırı amber + "Belgede 77.001 ₺".
- Ek ücret etiketi kaydedilsin. Uygulamada yeri yoksa: `rezervasyon_mali.ek_ucret_ad text` (SQL dosyasına).

## 59.3 — Rezervasyon numarası ayrı alan; bizimkiler VT ile başlasın

- Formda Not'un üstünde yeni alan: **"Platform rezervasyon no."** (isteğe bağlı; belgeden `rezervasyon_kodu` buraya, ör. VS6XHESF).
  Rezervasyon kartında ve ayrıntıda küçük rozet: "Villasepeti · VS6XHESF" (dokununca kopyalanır).
  Yer: `rezervasyonlar.platform_kodu text` (SQL dosyasına; iCal UID'lerine dokunma, `@villatakvim` aynen).
- Bizim kendi kodumuz (`rezKod`, ~14320) artık **VT + 6 karakter** (ör. VT7KQ2MZ; karışan harfler yok, şimdiki alfabe). Yalnız yeni
  kodlarda; var olan kodlar DEĞİŞMEZ (misafire gönderilmiş PDF'lerde yazıyor). Benzersizlik: aynı kullanıcının villalarında çakışırsa
  yeniden üret.
- **Not** alanına yalnız gerçek notlar: "Bir bebekle geliyor, bebek yatağı istiyor" gibi. Kod, ücret, tarih, kişi sayısı nota YAZILMAZ.
  Hem istemcide (birleştirme kodu) hem `oku.ts` SISTEM metninde: "not: yalnız özel istek / önemli bilgi; rezervasyon kodu, ücretler,
  tarihler, kişi sayısı ve kaynak zaten kendi alanlarında, nota yazma." Edge Function'ı değiştirirsen PROJE_DURUMU'na
  "rezervasyon-oku yeniden deploy edilmeli" yaz.

## 59.4 — Doldurduktan sonra form kendiliğinden aşağı kaysın

Şimdi: "Doldur"dan sonra ekran belge kartında kalıyor; kullanıcı bir şey olmadı sanıyor.
İstenen: doldurunca form yumuşakça (≈400 ms) doldurulan ilk alana kayar (tarihler), değişen alanlar 59.1'deki gibi vurgulanır, en
üstte kısa yeşil şerit: "Belgeden 9 bilgi dolduruldu · Kontrol edip Kaydet'e basın". Hareket azaltma açıksa kaydırma anında.

## 59.5 — "Yine de doldur" → "Doldur"

Geçmiş tarih uyarısındaki düğme metni "Doldur" olsun (uyarı metni kalsın: "Belgedeki tarihler geçmişte… Yanlış belge olabilir.").
Diğer "Yine de …" düğmelerini de gözden geçir; anlamı bozulmuyorsa kısa ve olumlu fiil.

## 59.6 — Kaydetmeden kapatırken sor

Rezervasyon formunda (yeni ve düzenle) değişiklik varsa ve kullanıcı Kapat'a basarsa / aşağı çekerse / geri kaydırırsa önce sor:
"Değişiklikler kaydedilmedi" — [Kaydet] (birincil) · [Kaydetmeden çık] (kırmızı yazı) · [Düzenlemeye dön].
Değişiklik yoksa sormadan kapanır. Aşağı çekmede pencere geri yaylanır, soru çıkar. Belgeden doldurulup kaydedilmemiş form da
"değişiklik var" sayılır. 10 dakikalık tarih tutma süresi dolmuşsa metne "Ayırdığınız tarihlerin süresi doldu" eklenir.

## 59.7 — Paylaşım listesinde Villa Takvimim'i öne almayı öğret

iPhone, uygulamaların paylaşım listesindeki sırasını değiştirmemize izin vermiyor; kullanıcı kendisi Favoriler'e ekleyebiliyor.
- "Belgeden rezervasyon ekle" kartının altında küçük bağlantı: "WhatsApp'tan tek dokunuşla göndermek için". Dokununca kısa, resimli
  3 adım (alttan açılan pencere): 1) WhatsApp'ta belgeye uzun bas → Paylaş. 2) Uygulama sırasının sonundaki **Diğer (•••)** →
  sağ üstte **Düzenle**. 3) Villa Takvimim'in yanındaki yeşil **+** → Favoriler'e eklenir, artık hep en başta.
  Çizimler basit, uygulamanın stilinde (gerçek ekran görüntüsü / Apple görseli değil).
- Uygulamaya ilk kez paylaşım yoluyla belge geldiğinde, okuma bitince bir kez küçük ipucu: "Bir dahaki sefere daha hızlı: Villa
  Takvimim'i paylaşım listesinde Favoriler'e ekleyin · Nasıl?".

## 59.8 — Sıradaki kartı eski görünümüne dönsün

Zeyd: Demo2'de (commit b8f4051) Sıradaki kartı koyu / çok yeşil ve büyük oldu; beğenmedi. **Demo2'den önceki** (dec3eac'deki)
Sıradaki görünümüne dön: aynı boyut, aynı açık yeşil ton, aynı yazı boyutları. Demo2'nin depozito kartını küçültmesi kalsın; kartın
sırası (en üstte) kalsın. Önce / sonra ekran görüntüsünü PROJE_DURUMU'na not et.

## 59.9 — "Yerleşti" / "Çıktı" yalnız onaylanınca

`girdiMi` (~4877) giriş saati geçince onay olmadan da true dönüyor; Takvim (Ajanda) bu yüzden onaysız "Yerleşti" yazıyor (Zeyd: "ben
almadan villaya girdi diyor"). Doluluk hesabı için girdiMi kalsın, ama kullanıcıya gösterilen etiketler:
- Giriş onayı yoksa ve saat geçtiyse: amber "Gelmesi bekleniyor · Yerleştir" (dokununca yerleştirme akışı, Görev 60.2).
- "Yerleşti · 16:42" yalnız `girisOnay` varsa. "Çıktı" yalnız `cikisOnay` varsa; yoksa saat geçince amber "Çıkış saati geçti · Onayla".
- Sıradaki kartı, Ajanda, villa listesi rozetleri aynı kurala uysun.

## Test (kısa, 20 dakikayı geçme)

Sahte ortamda sahte model cevabıyla (Villasepeti örneği, eşleşen kayıt adı "x", konaklama 25.000): doldurulmuş formun ekran görüntüsü
(ad Onur Çelik + "Önceden: x", konaklama 72.001, Ek ücret (Temizlik) 5.000, toplam 77.001, platform no VS…, not boş); kaydetmeden
Kapat → soru; yeni rezervasyon kodu VT ile başlıyor; Sıradaki kartı önce / sonra; onaysız giriş saati geçmiş rezervasyonda amber etiket.

## Bitince

Yerelde commit (PUSH YOK). SQL dosyası yazıldıysa PROJE_DURUMU'na "VERITABANI_GOREV59.sql PM onayı bekliyor". En altta çok kısa özet.
