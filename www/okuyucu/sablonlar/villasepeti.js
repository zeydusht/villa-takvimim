/* Görev 63 — Şablon: Villasepeti "Rezervasyon Formu" (Görev 52'deki düzen).
   Düzen: üstte "VİLLA SEPETİ / Rezervasyon Formu"; Ev Bilgileri ("Kalkan · Villa Adı · 8 kişi …"); Rezervasyon Bilgileri tablosu
   (solda etiket, sağda değer); Ödeme Bilgileri ("14.400,2 ₺ x 5 gece  72.001 ₺", ek ücretler, Toplam Ücret, "VS > ES Kalan Ödeme",
   "Mis > ES Ödeme (16.08.2026)", Hasar depozitosu). Etiketler aksansız küçük harfle yazılır (b.k: "ı→i, ş→s, ü→u …").
   Örnek ve test: docs/qa/gorev63 (uydurma adlarla). */
(function (O) {
  if (!O) return;
  var PARA_SATIRI = /^(.+?)\s{2,}.*?\d[\d.,]*\s*(?:₺|tl\b)/;   // "Temizlik Ücreti  5.000 ₺"
  O.sablonEkle({
    ad: "villasepeti",
    baslik: "Villasepeti Rezervasyon Formu",
    kaynak: "villasepeti",
    zorunlu: ["rezervasyon_kodu", "misafir_adi", "giris_tarihi", "cikis_tarihi", "gece", "gecelik_fiyat", "konaklama_tutari", "toplam_tutar",
      "platformdan_gelecek", "kalan_odeme"],
    tani: function (b) { return b.sikisik(/villasepeti/) && b.sikisik(/rezervasyonformu/); },
    oku: function (b) {
      var a = {};
      a.rezervasyon_kodu = b.deger("rezervasyon_kodu", /^rezervasyon\s*kodu\b/, "kod");
      a.misafir_adi = b.deger("misafir_adi", /^misafir\s*adi\s*soyadi\b/, "metin");
      var k = b.deger("kisi", /^konaklayacak\s*kisi\s*sayisi\b/, "kisi");
      if (k) { a.yetiskin = k.yetiskin; a.cocuk = k.cocuk; a.bebek = k.bebek; a.evcil = k.evcil; }
      var g = b.deger("giris", /^eve\s*giris\s*tarihi\b/, "tarih"), c = b.deger("cikis", /^evden\s*cikis\s*tarihi\b/, "tarih");
      if (g) { a.giris_tarihi = g.tarih; a.giris_saati = g.saat; }
      if (c) a.cikis_tarihi = c.tarih;
      a.yil_yazili = g && c ? !!(g.yil && c.yil) : null;
      a.gece = b.deger("gece", /^konaklama\b(?!\s*bilgi)/, "sayi");
      // "14.400,2 ₺ x 5 gece  72.001 ₺": gecelik × gece = konaklama
      b.bul(/^([\d.,]+)\s*(?:₺|tl)?\s*[x×*]\s*(\d+)\s*gece/).forEach(function (s) {
        var gecelik = O.sayi(s.m[1]), gece = +s.m[2], konaklama = O.para(s.sonra);
        if (gecelik != null) { b.kaydet("gecelik_fiyat", gecelik); if (a.gecelik_fiyat == null) a.gecelik_fiyat = gecelik; }
        b.kaydet("gece", gece); if (a.gece == null) a.gece = gece;
        if (konaklama != null) { b.kaydet("konaklama_tutari", konaklama); if (a.konaklama_tutari == null) a.konaklama_tutari = konaklama; }
      });
      a.toplam_tutar = b.deger("toplam_tutar", /^toplam\s*ucret\b/, "para");
      a.platformdan_gelecek = b.deger("platformdan_gelecek", /^vs\s*[>›»]?\s*es\s*kalan\s*odeme/, "para");
      var kalan = b.bul(/^mis\s*[>›»]?\s*es\s*odeme\s*(?:\(([^)]*)\))?/);
      kalan.forEach(function (s) {
        var t = O.para(s.sonra); if (t != null) { b.kaydet("kalan_odeme", t); if (a.kalan_odeme == null) a.kalan_odeme = t; }
        var tr = s.m[1] && O.tarih(s.m[1]);
        if (tr) { b.kaydet("kalan_odeme_tarihi", tr.tarih); if (a.kalan_odeme_tarihi == null) a.kalan_odeme_tarihi = tr.tarih; }
      });
      a.depozito = b.deger("depozito", /^hasar\s*depozito(su)?\b/, "para");
      // ek ücretler: konaklama satırı ile "Toplam Ücret" arasındaki "ad  tutar ₺" satırları
      var ek = [];
      b.ara(/^[\d.,]+\s*(?:₺|tl)?\s*[x×*]\s*\d+\s*gece/, /^toplam\s*ucret\b/).forEach(function (s) {
        var m = PARA_SATIRI.exec(s.k), t = O.para(s.o);
        if (m && t != null) ek.push({ ad: s.o.slice(0, m[1].length).trim(), tutar: t });
      });
      a.ek_ucretler = ek.length ? ek : null;
      // villa adı: "Ev Bilgileri" altındaki ilk satır: "Kalkan · Villa Mersin Çiçeği · 8 kişi, …"
      var ev = b.bul(/^ev\s*bilgileri\b/)[0];
      var sat = ev && b.satirlar[ev.i + 1];
      if (sat) {
        var parca = sat.o.split(/\s+[·•∙|.\-–]\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
        var v = parca.filter(function (x) { return /\bvilla\b/i.test(O.kat(x)); })[0] || (parca.length > 2 ? parca[1] : null);
        if (v && !/^ev sahibi/.test(O.kat(v))) a.villa_adi = v;
      }
      return a;
    },
    // kod "VS" + harf/rakam; formda VS'nin ödeyeceği + misafirin girişte ödeyeceği = toplam
    denetle: function (a) {
      if (a.rezervasyon_kodu && !/^VS[A-Z0-9]{4,12}$/.test(a.rezervasyon_kodu)) return ["villasepeti:kod_bicimi"];
      if (a.platformdan_gelecek != null && a.kalan_odeme != null && a.toplam_tutar != null &&
          Math.abs(a.platformdan_gelecek + a.kalan_odeme - a.toplam_tutar) > 1) return ["villasepeti:vs+misafir≠toplam"];
      return [];
    }
  });
})(typeof window !== "undefined" ? window.VTOkuyucu : globalThis.VTOkuyucu);
