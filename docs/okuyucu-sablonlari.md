# Okuyucu şablonları (Görev 63) — yeni belge düzeni nasıl eklenir

Bilinen platform belgeleri telefonun içinde, yapay zekâsız okunur (`www/okuyucu/`). Her düzen bir şablon dosyasıdır.
Şablon emin değilse belge kullanıcıya sorularak Claude'a (rezervasyon-oku) gider; yani yanlış bir şablon yanlış doldurmaz,
en kötü "emin değil"e düşer.

## Dosyalar

- `www/okuyucu/okuyucu.js` — çekirdek: metin çıkarma (pdf.js / Vision kutuları / yapıştırılan metin), satır kurma, Türkçe sayı ve
  tarih ayrıştırıcıları, "emin" denetimi. Şablon listesi en üstte: `var SABLONLAR = ["villasepeti"];`
- `www/okuyucu/sablonlar/<ad>.js` — şablonlar. Örnek: `villasepeti.js`.
- `www/okuyucu/pdfjs/` — Mozilla pdf.js 6.5.438 (legacy derleme, Apache-2.0). Yalnız PDF okunurken yüklenir.
- Test: `docs/qa/gorev63/okuyucu-test.js` (tarayıcıda, Chromium + WebKit), örnek üretici `docs/qa/gorev63/uret.js`.

## Yeni şablon (3 adım)

1. `www/okuyucu/sablonlar/<ad>.js` yaz (aşağıdaki kalıp), `SABLONLAR` listesine `<ad>` ekle.
2. Uydurma adlarla aynı düzende bir örnek üret (gerçek misafir belgesi REPOYA GİRMEZ): `uret.js`'deki `formHTML` gibi bir HTML →
   PDF / ekran görüntüsü. Zeyd'in gönderdiği gerçek belge yalnız düzeni görmek için kullanılır, kaydedilmez.
3. `okuyucu-test.js`'e o örnek için "emin + alanlar doğru" ve bir "bozuk → emin değil" denetimi ekle.

```js
(function (O) {
  if (!O) return;
  O.sablonEkle({
    ad: "ornekplatform", baslik: "Örnek Platform Onayı", kaynak: "ornekplatform",   // kaynak: uygulamadaki KANAL kimliği
    zorunlu: ["rezervasyon_kodu", "misafir_adi", "giris_tarihi", "cikis_tarihi", "toplam_tutar"],
    tani: function (b) { return b.sikisik(/ornekplatform/) && b.var(/rezervasyon onayi/); },
    oku: function (b) {
      var a = {};
      a.rezervasyon_kodu = b.deger("rezervasyon_kodu", /^onay no\b/, "kod");
      a.misafir_adi = b.deger("misafir_adi", /^misafir\b/, "metin");
      var g = b.deger("giris", /^giris\b/, "tarih");
      if (g) { a.giris_tarihi = g.tarih; a.giris_saati = g.saat; a.yil_yazili = g.yil; }
      a.toplam_tutar = b.deger("toplam_tutar", /^toplam\b/, "para");
      return a;
    },
    denetle: function (a) { return []; }   // şablona özgü ek denetimler (ör. Villasepeti: VS + misafir = toplam)
  });
})(typeof window !== "undefined" ? window.VTOkuyucu : globalThis.VTOkuyucu);
```

## Kurallar

- Etiketler **aksansız küçük harfle** yazılır: belge satırı karşılaştırmadan önce çevrilir (`İ/I/ı → i`, `ş → s`, `ğ → g`, `ü → u`,
  `ö → o`, `ç → c`). Satır başı için `^` kullanılır (her satır ayrı denenir).
- Satırlar: aynı yükseklikteki parçalar bir satırdır; sütunlar arasında iki boşluk vardır ("Toplam Ücret  77.001 ₺"). Solda etiket iki
  satıra, sağda değer iki satıra kırılmış olsa da (tarih) tek satır olur.
- `b.deger(alan, etiket, tur)`: etiketten sonrası (aynı satırda boşsa alt satır). `tur`: `metin` (ilk sütun), `kod` (boşluksuz, büyük
  harf), `para` (₺/TL yazan ilk tutar; tarihler ve "5 gece" atlanır), `sayi`, `tarih` ({tarih, saat, yil}), `kisi`
  ({yetiskin, cocuk, bebek, evcil}) ya da `function (bulunan) { … }`. Aynı alan farklı değerle iki kez bulunursa "emin değil".
- `b.bul(etiket)` → `[{ i, o, k, m, sonra }]`, `b.ara(basEtiket, sonEtiket)` → aradaki satırlar, `b.kaydet(alan, deger)` (çift değer
  denetimine katmak için), `b.var(re)` / `b.sikisik(re)` (boşluksuz; harf aralıklı başlıklar için).
- Çıktı alan adları rezervasyon-oku ile aynıdır (`supabase/functions/rezervasyon-oku/oku.ts` → `ALAN_ADLARI`). Bilinmeyen ad yok sayılır.
- Çekirdeğin ortak "emin" denetimi (63.3): zorunlu alanlar var; tarihler geçerli, çıkış > giriş; yıl yazılı; (çıkış − giriş) = gece;
  gecelik × gece ≈ konaklama (±1 ₺); konaklama + ek ücretler = toplam (±1 ₺); hiçbir alan iki farklı değerle bulunmadı.
- Belge ve okunan metin hiçbir yere yazılmaz: `console.log` yok, analitiğe (olc) olay yok, ağ isteği yok.
