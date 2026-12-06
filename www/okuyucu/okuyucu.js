/* Görev 63 — Telefonda okuma (VTOkuyucu)
   Bilinen platform belgeleri yapay zekâsız, kurallarla, cihazın içinde okunur. Belge ve çıkan metin yalnız bellekte durur;
   hiçbir yere yazılmaz, günlüğe düşmez, sunucuya gitmez.
   Akış: metin çıkar (PDF → pdf.js, iPhone'da fotoğraf → Apple Vision eklentisi, yapıştırılan metin olduğu gibi) → satırlar →
   şablon tanınır → alanlar okunur → "emin" denetimi (63.3). Emin değilse sayfa kullanıcıya sorar (index.html → belgeYerel).
   Çıktı rezervasyon-oku'nun döndürdüğü `alanlar` biçimindedir (supabase/functions/rezervasyon-oku/oku.ts → ALAN_ADLARI).
   Yeni şablon: www/okuyucu/sablonlar/<ad>.js + aşağıdaki SABLONLAR listesine adı (bkz. docs/okuyucu-sablonlari.md).
   Bu dosya yalnız belge okunurken yüklenir (açılışı yavaşlatmaz); pdf.js de yalnız PDF okunurken. */
(function (kok) {
  "use strict";
  if (kok.VTOkuyucu && kok.VTOkuyucu.oku) return;

  var SABLONLAR = ["villasepeti"];
  var ALAN_ADLARI = ["misafir_adi", "telefon", "yetiskin", "cocuk", "bebek", "evcil", "giris_tarihi", "cikis_tarihi", "giris_saati",
    "toplam_tutar", "para_birimi", "alinan_odeme", "kalan_odeme", "kaynak", "rezervasyon_kodu", "not",
    "villa_adi", "gece", "gecelik_fiyat", "konaklama_tutari", "ek_ucretler", "depozito", "platformdan_gelecek", "kalan_odeme_tarihi", "yil_yazili"];
  var VARSAYILAN_ZORUNLU = ["rezervasyon_kodu", "misafir_adi", "giris_tarihi", "cikis_tarihi", "toplam_tutar"];
  var sablonlar = [];
  var O = { ALAN_ADLARI: ALAN_ADLARI, sablonlar: sablonlar };

  // ---------- metin ----------
  // Karşılaştırma için: küçük harf (Türkçe), aksansız (ı→i, ş→s …). UZUNLUK KORUNUR: eşleşmenin yeri asıl metinde de aynıdır.
  function kat(t) {
    t = String(t == null ? "" : t);
    var s = "";
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i), l = c.toLocaleLowerCase("tr");
      if (l.length !== 1) l = l.charAt(0) || " ";
      if (l === "ı") l = "i";
      else if (l > "\u007f") { var d = l.normalize("NFD").replace(/[̀-ͯ]/g, ""); l = d.length === 1 ? d : l; }
      s += l;
    }
    return s;
  }
  O.kat = kat;
  function bosMu(t) { var k = kat(t).trim(); return !k || k === "undefined" || k === "null" || k === "-" || k === "—"; }

  // ---------- sayı / para ----------
  // "14.400,2" → 14400.2 · "72.001" → 72001 · "5.000 ₺" → 5000 · "1,5" → 1.5 · "1,234.50" → 1234.5
  function sayiCoz(t) {
    t = String(t || "").replace(/\s+/g, "");
    if (!/\d/.test(t)) return null;
    var virgul = t.lastIndexOf(","), nokta = t.lastIndexOf(".");
    if (virgul >= 0 && nokta >= 0) t = virgul > nokta ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (virgul >= 0) t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
    else if (nokta >= 0 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    var n = Number(t);
    return isFinite(n) ? n : null;
  }
  O.sayi = sayiCoz;
  var SAYI_RE = /\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/g;
  var TARIH_SAYI_RE = /\b\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}\b/g;
  // metindeki para: önce ₺ / TL / TRY yazan sayı; yoksa (tarih ve "5 gece" gibi sayılar atılarak) son sayı
  function paraCoz(t) {
    var k = kat(t).replace(TARIH_SAYI_RE, function (x) { return x.replace(/./g, " "); });
    var m, liste = [];
    SAYI_RE.lastIndex = 0;
    while ((m = SAYI_RE.exec(k))) {
      var sonra = k.slice(m.index + m[0].length, m.index + m[0].length + 8);
      if (/^\s*(gece|kisi|yetiskin|cocuk|bebek|gun|adet)\b/.test(sonra)) continue;
      liste.push({ s: m[0], tl: /^\s*(₺|tl\b|try\b)/.test(sonra) });
    }
    if (!liste.length) return null;
    var tl = liste.filter(function (x) { return x.tl; });
    return sayiCoz((tl.length ? tl[0] : liste[liste.length - 1]).s);
  }
  O.para = paraCoz;

  // ---------- tarih ----------
  var AY = { ocak: 1, subat: 2, mart: 3, nisan: 4, mayis: 5, haziran: 6, temmuz: 7, agustos: 8, eylul: 9, ekim: 10, kasim: 11, aralik: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  var AY_RE = new RegExp("(\\d{1,2})\\s*\\.?\\s*(" + Object.keys(AY).join("|") + ")\\b\\s*,?\\s*(\\d{4})?");
  function ikiHane(n) { return (n < 10 ? "0" : "") + n; }
  function gecerliTarih(y, a, g) {
    if (!(y >= 2000 && y <= 2100 && a >= 1 && a <= 12 && g >= 1 && g <= 31)) return null;
    var d = new Date(Date.UTC(y, a - 1, g));
    return d.getUTCMonth() === a - 1 && d.getUTCDate() === g ? y + "-" + ikiHane(a) + "-" + ikiHane(g) : null;
  }
  // "16 Ağustos 2026, Pazar, 16:00" · "16.08.2026 16:00" → { tarih: "2026-08-16", saat: "16:00" | null, yil: true }
  function tarihCoz(t) {
    var k = kat(t), m = AY_RE.exec(k), sonra = "", y = null, a, g;
    if (m) { g = +m[1]; a = AY[m[2]]; y = m[3] ? +m[3] : null; sonra = k.slice(m.index + m[0].length); }
    else {
      m = /\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4}|\d{2})\b/.exec(k);
      if (!m) return null;
      g = +m[1]; a = +m[2]; y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; sonra = k.slice(m.index + m[0].length);
    }
    var yil = !!y;
    var tarih = gecerliTarih(y || new Date().getFullYear(), a, g);
    if (!tarih) return null;
    var s = /(?:^|[^\d])(\d{1,2}):(\d{2})(?!\d)/.exec(sonra), saat = null;
    if (s && +s[1] < 24 && +s[2] < 60) saat = ikiHane(+s[1]) + ":" + s[2];
    return { tarih: tarih, saat: saat, yil: yil };
  }
  O.tarih = tarihCoz;

  // "2 yetişkin, 1 çocuk, 1 bebek" → { yetiskin: 2, cocuk: 1, bebek: 1, evcil: null }
  function kisiCoz(t) {
    var k = kat(t), r = { yetiskin: null, cocuk: null, bebek: null, evcil: null }, var1 = false;
    [["yetiskin", /(\d+)\s*(yetiskin|buyuk|adult)/], ["cocuk", /(\d+)\s*(cocuk|child)/], ["bebek", /(\d+)\s*(bebek|infant|baby)/],
      ["evcil", /(\d+)\s*(evcil|hayvan|pet)/]].forEach(function (x) { var m = x[1].exec(k); if (m) { r[x[0]] = +m[1]; var1 = true; } });
    if (!var1) { var m = /(\d+)\s*(kisi|misafir|guest)/.exec(k) || /^\s*(\d+)\s*$/.exec(k); if (m) { r.yetiskin = +m[1]; var1 = true; } }
    return var1 ? r : null;
  }
  O.kisi = kisiCoz;

  // ---------- konumlu parçalardan satırlar ----------
  // oge: { s: metin, x, y (üstten), w, h, sayfa }. Aynı yükseklikte (dikeyde örtüşen) parçalar bir "tablo satırı" olur: solda etiket
  // iki satıra kırılmış, sağda değer iki satır (tarih) olsa da tek satırda birleşir. Satır içinde sütunlar (yatayda örtüşmeyen
  // gruplar) soldan sağa "  " (iki boşluk) ile, bir sütunun satırları yukarıdan aşağı tek boşlukla birleşir.
  function satirlarYap(ogeler) {
    var l = (ogeler || []).filter(function (o) { return o && String(o.s || "").trim() && o.h > 0; })
      .map(function (o) { return { s: String(o.s).replace(/\s+/g, " ").trim(), x: +o.x, y: +o.y, w: Math.max(+o.w || 0, 0), h: +o.h, p: o.sayfa || 1 }; });
    l.sort(function (a, b) { return a.p - b.p || a.y - b.y || a.x - b.x; });
    var satirlar = [], sat = null;
    l.forEach(function (o) {
      if (sat && sat.p === o.p) {
        var ust = Math.max(sat.ust, o.y), alt = Math.min(sat.alt, o.y + o.h);
        if (alt - ust >= 0.3 * Math.min(o.h, sat.hOrt)) {
          sat.ogeler.push(o); sat.ust = Math.min(sat.ust, o.y); sat.alt = Math.max(sat.alt, o.y + o.h);
          sat.hOrt = (sat.hOrt * (sat.ogeler.length - 1) + o.h) / sat.ogeler.length;
          return;
        }
      }
      sat = { p: o.p, ust: o.y, alt: o.y + o.h, hOrt: o.h, ogeler: [o] };
      satirlar.push(sat);
    });
    return satirlar.map(function (st) {
      var sut = [];
      st.ogeler.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (o) {
        var bosluk = 0.6 * st.hOrt;
        var s = sut.filter(function (c) { return o.x <= c.sag + bosluk && o.x + o.w >= c.sol - bosluk; })[0];
        if (s) { s.ogeler.push(o); s.sol = Math.min(s.sol, o.x); s.sag = Math.max(s.sag, o.x + o.w); }
        else sut.push({ sol: o.x, sag: o.x + o.w, ogeler: [o] });
      });
      sut.sort(function (a, b) { return a.sol - b.sol; });
      return sut.map(function (c) {
        var ic = c.ogeler.sort(function (a, b) { return (Math.abs(a.y - b.y) < 0.5 * Math.min(a.h, b.h) ? 0 : a.y - b.y) || a.x - b.x; }), m = "";
        ic.forEach(function (o, i) {
          if (!i) { m = o.s; return; }
          var on = ic[i - 1], ayniSatir = Math.abs(on.y - o.y) < 0.5 * Math.min(on.h, o.h);
          var ara = ayniSatir ? o.x - (on.x + on.w) : 1e9;
          m += (ayniSatir && ara < 0.12 * o.h) ? o.s : " " + o.s;
        });
        return m.replace(/\s+/g, " ").trim();
      }).join("  ");
    });
  }
  O.satirlarYap = satirlarYap;
  function metinSatirlari(t) {
    return String(t || "").replace(/\r/g, "").split("\n").map(function (s) { return s.replace(/\t/g, "  ").replace(/[  ]+$/g, "").trim(); })
      .filter(function (s) { return s; });
  }
  O.metinSatirlari = metinSatirlari;

  // ---------- şablonların kullandığı belge yardımcısı ----------
  function Belge(satirlar) {
    this.satirlar = satirlar.map(function (s) { return { o: s, k: kat(s) }; });
    this.duz = this.satirlar.map(function (s) { return s.k; }).join("\n");
    this.bulunan = {};
  }
  Belge.prototype.var = function (re) { return re.test(this.duz); };
  // boşluklar atılarak ("V İ L L A  S E P E T İ" gibi harf aralıklı başlıklar için): b.sikisik(/villasepeti/)
  Belge.prototype.sikisik = function (re) { return re.test(this.duz.replace(/\s+/g, "")); };
  // etiketin geçtiği satırlar: { i, o (asıl satır), k, m (eşleşme), sonra (etiketten sonrası; boşsa alt satır) }
  Belge.prototype.bul = function (re) {
    var r = [], l = this.satirlar;
    l.forEach(function (s, i) {
      var m = re.exec(s.k); if (!m) return;
      var sonra = s.o.slice(m.index + m[0].length).replace(/^[\s:：\-–]+/, "");
      if (!sonra.trim() && l[i + 1]) sonra = l[i + 1].o;
      r.push({ i: i, o: s.o, k: s.k, m: m, sonra: sonra });
    });
    return r;
  };
  // alanın değeri; aynı alan farklı değerlerle bulunursa (63.3) not edilir. tur: "metin" | "kod" | "para" | "sayi" | "tarih" | "kisi"
  // ya da function(bulunan) → değer
  Belge.prototype.deger = function (alan, re, tur) {
    var self = this, ilk;
    this.bul(re).forEach(function (b) {
      var v = cevir(b, tur);
      if (v == null || v === "") return;
      self.kaydet(alan, v);
      if (ilk === undefined) ilk = v;
    });
    return ilk === undefined ? null : ilk;
  };
  Belge.prototype.kaydet = function (alan, v) {
    var s = JSON.stringify(v);
    (this.bulunan[alan] = this.bulunan[alan] || {})[s] = 1;
  };
  // iki etiket arasındaki satırlar (ikisi hariç)
  Belge.prototype.ara = function (basRe, sonRe) {
    var l = this.satirlar, bas = -1, son = -1;
    for (var i = 0; i < l.length; i++) { if (bas < 0 && basRe.test(l[i].k)) bas = i; else if (bas >= 0 && sonRe.test(l[i].k)) { son = i; break; } }
    return bas < 0 || son < 0 ? [] : l.slice(bas + 1, son);
  };
  function ilkSutun(t) { return String(t || "").split(/\s{2,}/)[0].trim(); }
  function cevir(b, tur) {
    var t = b.sonra;
    if (typeof tur === "function") return tur(b);
    if (tur === "para") return paraCoz(t);
    if (tur === "sayi") { var m = /\d+/.exec(t); return m ? +m[0] : null; }
    if (tur === "tarih") return tarihCoz(t);
    if (tur === "kisi") return kisiCoz(ilkSutun(t));
    var v = ilkSutun(t).replace(/[\s.,;:]+$/, "");
    if (bosMu(v)) return null;
    if (tur === "kod") return v.replace(/\s+/g, "").toUpperCase();
    return v;
  }
  O.Belge = Belge;
  O.ilkSutun = ilkSutun;

  // ---------- şablonlar ----------
  // { ad, baslik, kaynak, tani(b) → bool, oku(b, O) → alanlar, zorunlu?: [...], denetle?(a, b, O) → [sorun] }
  O.sablonEkle = function (s) {
    if (!s || !s.ad || typeof s.tani !== "function" || typeof s.oku !== "function") return;
    for (var i = 0; i < sablonlar.length; i++) if (sablonlar[i].ad === s.ad) { sablonlar[i] = s; return; }
    sablonlar.push(s);
  };

  // ---------- 63.3 "Emin miyiz?" ----------
  function yakin(a, b) { return Math.abs(a - b) <= 1; }
  function geceSay(g, c) { return Math.round((Date.parse(c + "T00:00:00Z") - Date.parse(g + "T00:00:00Z")) / 864e5); }
  function denetle(a, b, s) {
    var sorun = [];
    (s.zorunlu || VARSAYILAN_ZORUNLU).forEach(function (k) {
      var v = a[k];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) sorun.push("eksik:" + k);
    });
    if (a.giris_tarihi && a.cikis_tarihi) {
      var n = geceSay(a.giris_tarihi, a.cikis_tarihi);
      if (!(n > 0)) sorun.push("tarih:cikis_girisi_gecmiyor");
      else if (a.gece != null && n !== a.gece) sorun.push("gece:" + n + "≠" + a.gece);
      if (a.yil_yazili === false) sorun.push("tarih:yil_yok");
    }
    if (a.gecelik_fiyat != null && a.gece != null && a.konaklama_tutari != null && !yakin(a.gecelik_fiyat * a.gece, a.konaklama_tutari))
      sorun.push("konaklama:gecelik×gece");
    if (a.konaklama_tutari != null && a.toplam_tutar != null) {
      var ek = (a.ek_ucretler || []).reduce(function (t, e) { return t + (+e.tutar || 0); }, 0);
      if (!yakin(a.konaklama_tutari + ek, a.toplam_tutar)) sorun.push("toplam:konaklama+ek");
    }
    Object.keys(b.bulunan).forEach(function (k) { if (Object.keys(b.bulunan[k]).length > 1) sorun.push("cakisma:" + k); });
    if (s.denetle) sorun = sorun.concat(s.denetle(a, b, O) || []);
    return sorun;
  }

  // satirlar → { durum: "emin" | "emin_degil" | "taninmadi", sablon, alanlar, sorunlar }
  O.oku = function (satirlar) {
    var b = new Belge(satirlar || []), s = null;
    for (var i = 0; i < sablonlar.length && !s; i++) { try { if (sablonlar[i].tani(b, O)) s = sablonlar[i]; } catch (e) {} }
    if (!s) return { durum: "taninmadi", sablon: null, alanlar: null, sorunlar: [] };
    var a = {};
    ALAN_ADLARI.forEach(function (k) { a[k] = null; });
    var okunan;
    try { okunan = s.oku(b, O) || {}; }
    catch (e) { return { durum: "emin_degil", sablon: s.ad, alanlar: null, sorunlar: ["sablon_hatasi"] }; }
    Object.keys(okunan).forEach(function (k) { if (ALAN_ADLARI.indexOf(k) >= 0 && okunan[k] !== undefined) a[k] = okunan[k]; });
    a.kaynak = a.kaynak || s.kaynak || null;
    if (a.para_birimi == null && a.toplam_tutar != null) a.para_birimi = "TRY";
    a.emin_olunmayanlar = [];
    var sorunlar = denetle(a, b, s);
    return { durum: sorunlar.length ? "emin_degil" : "emin", sablon: s.ad, alanlar: a, sorunlar: sorunlar };
  };

  // ---------- dosyalar (tarayıcıda) ----------
  var KOK = (function () {
    try { var c = document.currentScript; if (c && c.src) return c.src.replace(/[^\/]*$/, ""); } catch (e) {}
    return "okuyucu/";
  })();
  function betik(u) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = u; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { no(new Error("yuklenemedi")); };
      document.head.appendChild(s);
    });
  }
  var sablonSozu = null;
  O.yukle = function () {
    if (!sablonSozu) sablonSozu = Promise.all(SABLONLAR.map(function (ad) { return betik(KOK + "sablonlar/" + ad + ".js"); }))
      .catch(function (e) { sablonSozu = null; throw e; });
    return sablonSozu;
  };

  // pdf.js (www/okuyucu/pdfjs; Mozilla, Apache-2.0) — yalnız PDF okunurken bir kez yüklenir. Eski bir tarayıcı yükleyemezse hata
  // verir; sayfa bunu "emin değil" sayar (Claude'a sorma yolu).
  var pdfSozu = null;
  function pdfjs() {
    if (!pdfSozu) {
      pdfSozu = (new Function("u", "return import(u)"))(KOK + "pdfjs/pdf.min.js").then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = KOK + "pdfjs/pdf.worker.min.js";
        return lib;
      }).catch(function (e) { pdfSozu = null; throw e; });
    }
    return pdfSozu;
  }
  // pdf.js belgesinden konumlu parçalar (en fazla ilk 3 sayfa; üstten ölçülür)
  O.pdfOgeleri = function (lib, veri) {
    var gorev = lib.getDocument({ data: veri, isEvalSupported: false, disableFontFace: true, useSystemFonts: false,
      stopAtErrors: false, enableXfa: false });
    return gorev.promise.then(function (pdf) {
      var n = Math.min(pdf.numPages, 3), is = [];
      for (var i = 1; i <= n; i++) is.push(pdf.getPage(i).then(function (sayfa) {
        var H = sayfa.view[3] - sayfa.view[1];
        return sayfa.getTextContent().then(function (tc) {
          return tc.items.filter(function (it) { return it.str && it.str.trim(); }).map(function (it) {
            var t = it.transform, boy = Math.hypot(t[2], t[3]) || it.height || 10;
            return { s: it.str, x: t[4], y: H - t[5] - boy * 0.8, w: it.width, h: boy, sayfa: sayfa.pageNumber };
          });
        });
      }));
      return Promise.all(is).then(function (l) { try { pdf.destroy(); } catch (e) {} return [].concat.apply([], l); });
    });
  };
  function b64Bayt(b64) {
    var s = atob(b64), d = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) d[i] = s.charCodeAt(i);
    return d;
  }
  O.pdfSatirlari = function (b64) {
    return pdfjs().then(function (lib) { return O.pdfOgeleri(lib, b64Bayt(b64)); }).then(satirlarYap);
  };

  kok.VTOkuyucu = O;
  if (typeof module !== "undefined" && module.exports) module.exports = O;
})(typeof window !== "undefined" ? window : globalThis);
