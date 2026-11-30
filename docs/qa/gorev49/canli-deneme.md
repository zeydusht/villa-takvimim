# Görev 49 — gerçek modelle deneme (PM, deploy'dan sonra)

`rezervasyon-oku` fonksiyonu deploy edilip `ANTHROPIC_API_KEY` sırrı eklendikten sonra yapılır. Örnek belgeler `docs/qa/gorev49/ornekler/` klasöründe. Hepsi sahte, gerçek kişi bilgisi yok.

Komutlarda anahtar yok, üç yer tutucu var:

| Yer tutucu | Nereden |
|---|---|
| `<SUPABASE_URL>` | `www/config.js` → `supabaseUrl` (ör. `https://xxxx.supabase.co`) |
| `<ANON_ANAHTAR>` | `www/config.js` → `supabaseKey` (herkese açık anon anahtar) |
| `<OTURUM_ANAHTARI>` | **Onaylı** bir hesapla siteye giriş yapın. Tarayıcının geliştirici konsoluna `VT.oturum.access_token` yazın. Kişiseldir, kimseyle paylaşmayın; yaklaşık 1 saat geçerlidir. |

## 0. Kurulum

```bash
supabase secrets set ANTHROPIC_API_KEY=...        # Zeyd ekledi (değer buraya yazılmaz)
supabase functions deploy rezervasyon-oku         # verify_jwt açık kalır (varsayılan)
```

Aşağıdaki komutlar Git Bash'te çalışır. PowerShell için `curl.exe` yazın. Base64 dönüşümünü de `[Convert]::ToBase64String([IO.File]::ReadAllBytes("dosya"))` ile yapın.

```bash
U="<SUPABASE_URL>/functions/v1/rezervasyon-oku"
H=(-H "Authorization: Bearer <OTURUM_ANAHTARI>" -H "apikey: <ANON_ANAHTAR>" -H "Content-Type: application/json")
cd docs/qa/gorev49/ornekler
```

## 1. WhatsApp mesajı (metin)

```bash
python -c "import json;print(json.dumps({'tur':'metin','veri':open('whatsapp-mesaj.txt',encoding='utf-8').read(),'ipucu':{'giris':'2027-08-12','cikis':'2027-08-16'}}))" > g1.json
curl -s "$U" "${H[@]}" --data @g1.json
```

Beklenen sonuç:
- `misafir_adi` "Selin Arslan", `telefon` "+905321112233";
- `yetiskin` 2, `cocuk` 2, `evcil` 1;
- `giris_tarihi` 2027-08-12, `cikis_tarihi` 2027-08-15;
- `kaynak` "direkt";
- `alinan_odeme` ya `null` (mesaj "gönderirim" diyor, henüz alınmamış) ya da 3000 ve `emin_olunmayanlar` listesinde.

Tarihlerin yılı yazmıyor, bu yüzden `emin_olunmayanlar` içinde olmalılar.

## 2. Airbnb onayı (PDF)

```bash
echo "{\"tur\":\"pdf\",\"mime\":\"application/pdf\",\"veri\":\"$(base64 -w0 airbnb-onay.pdf)\"}" > g2.json
curl -s "$U" "${H[@]}" --data @g2.json
```

Beklenen sonuç:
- "Deniz Kaya", 4 yetişkin, 1 çocuk;
- 2027-08-12 → 2027-08-15, giriş saati 16:00;
- `toplam_tutar` **12354** (misafirin ödediği 14.200 değil, ev sahibinin kazancı), `para_birimi` TRY, ve `emin_olunmayanlar` listesinde `toplam_tutar`;
- `kaynak` "airbnb", `rezervasyon_kodu` "HMTEST1234";
- `not` iki tutarı kısaca anlatıyor.

## 3. Booking ekran görüntüsü (resim)

Uygulama resmi göndermeden önce küçültür. Burada ham PNG gönderilir; 5 MB altında olduğu için sorun yok.

```bash
echo "{\"tur\":\"resim\",\"mime\":\"image/png\",\"veri\":\"$(base64 -w0 booking-ekran.png)\"}" > g3.json
curl -s "$U" "${H[@]}" --data @g3.json
```

Beklenen sonuç:
- "Emma Clarke", `telefon` "+447700900123", 2 yetişkin;
- 2027-09-03 → 2027-09-10;
- `toplam_tutar` 1250, `para_birimi` **EUR** (uygulama bunu çevirmez, yalnız notla gösterir), `alinan_odeme` 250;
- `kaynak` "booking";
- `not` bebek yatağı ve 18:00 civarı varış.

## 4. El yazısı form (fotoğraf)

```bash
echo "{\"tur\":\"resim\",\"mime\":\"image/jpeg\",\"veri\":\"$(base64 -w0 el-yazisi-form.jpg)\"}" > g4.json
curl -s "$U" "${H[@]}" --data @g4.json
```

Beklenen sonuç:
- "Mehmet Öztürk", `telefon` "+905332224455";
- 2027-07-20 → 2027-07-27;
- 3 yetişkin, 1 bebek;
- `toplam_tutar` 45000 TRY, `alinan_odeme` 10000;
- `not` bebek yatağı;
- `kaynak` "direkt" ya da `null`.

## 5. Sınırlar ve hatalar

```bash
# oturumsuz → 401
curl -s -o /dev/null -w "%{http_code}\n" "$U" -H "apikey: <ANON_ANAHTAR>" -H "Content-Type: application/json" --data '{"tur":"metin","veri":"x"}'
# 8.000 karakterden uzun metin → 413
python -c "import json;print(json.dumps({'tur':'metin','veri':'a'*8001}))" > g5.json; curl -s "$U" "${H[@]}" --data @g5.json
# yanlış tür → 400
curl -s "$U" "${H[@]}" --data '{"tur":"resim","mime":"image/gif","veri":"R0lGOD"}'
```

Diğer durumlar:
- **Onaysız ya da askıdaki hesap:** 403, "Bu özelliği kullanmak için hesabınızın onaylı olması gerekiyor."
- **Günde 31. okuma:** 429, "Bugünlük belge okuma sınırına ulaştınız (30)…". Sayım `olaylar` tablosundaki `ad = 'belge_okuma'` satırlarından yapılır. Bu satırlarda yalnız kullanıcı ve olay adı vardır.

## 6. Uygulamada

Onaylı hesapla giriş yapın, sonra:
1. Bir villada boş iki gün seçin, ardından "Rezervasyon"a dokunun.
2. "Belgeden doldur"a dokunun. İlk seferde onay kutusu çıkar; "Devam" deyin.
3. "Metni yapıştır"ı seçin, WhatsApp metnini yapıştırın ve "Oku"ya dokunun.

Beklenen sonuç:
- Boş alanlar sarı vurguyla dolar.
- Tarih uyarısı ve "Belgedekini kullan" düğmesi görünür.
- Kaydet'e siz basmadıkça hiçbir şey kaydedilmez.

## Gizlilik kontrolü

Supabase → Edge Functions → rezervasyon-oku → Logs: günlükte belge içeriği, ad ya da telefon **olmamalı**. Hata olursa yalnız `rezervasyon-oku: anthropic_529` gibi bir hata türü görünür.
