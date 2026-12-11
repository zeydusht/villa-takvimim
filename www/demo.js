/* ============================================================
   VİLLA TAKVİMİM — demo modu (docs/GOREV_DEMO.md, Görev 65.1)
   İki yoldan açılır (index.html'in ilk satırı yükler); sayfanın bütün kodlarından ÖNCE çalışır:
   - adres ?demo=1 içerirse (web, eski bağlantılar)
   - 65.1: giriş ekranındaki "Demo'yu gez" düğmesi oturumluk bayrak (sessionStorage "vt-demo") koyup sayfayı yeniden yükleyince.
     Uygulamada URL parametresi yok; bayrak uygulama kapanınca kendiliğinden silinir, cihaza kalıcı hiçbir şey yazılmaz.
   - localStorage / sessionStorage bellekteki kopyayla değişir: bu cihazdaki gerçek kayıtlara (oturum dahil) dokunulmaz.
   - Sunucu kapalı: VT.kurulu() false (veri.js), başka adrese hiçbir istek gitmez (fetch / XHR / sendBeacon).
   - Hiçbir izin istenmez (bildirim, Face ID, kamera). Fotoğraflar uygulamanın içinde (img/demo): internet yokken de açılır.
   - Üstte sabit şerit: "Demo · örnek veriler, kaydedilmez" + "Demodan çık" (bayrak silinir, giriş ekranına dönülür).
   - Veriler sahte ve bugüne göre üretilir; sayfa yenilenince demo baştan başlar.
   ============================================================ */
(function () {
  "use strict";
  var URL_DEMO = /[?&]demo=1(&|$)/.test(location.search);
  var gLS = null, gSS = null, bayrak = null;
  try { gLS = window.localStorage; gSS = window.sessionStorage; bayrak = gSS.getItem("vt-demo"); } catch (e) {}
  if (!URL_DEMO && !bayrak) return;
  // gerçek saklamadan yalnız okunan, kişisel olmayan tercihler: dil, yazı boyutu, yardımlı mod, açılış perdesi (bu oturumda görüldü mü)
  var oku = function (s, k) { try { return s ? s.getItem(k) : null; } catch (e) { return null; } };
  var tercih = { dil: oku(gSS, "vt-demo-dil") || oku(gLS, "villa-takvim-dil"), yazi: oku(gLS, "vt-yazi"), yardim: oku(gLS, "vt-yardim"),
    acilis: oku(gSS, "vt-acilis") };

  // ---------- 1) bellekte saklama ----------
  function Bellek() {
    var d = Object.create(null);
    var s = {
      getItem: function (k) { k = String(k); return k in d ? d[k] : null; },
      setItem: function (k, v) { d[String(k)] = String(v); },
      removeItem: function (k) { delete d[String(k)]; },
      clear: function () { Object.keys(d).forEach(function (k) { delete d[k]; }); },
      key: function (i) { return Object.keys(d)[i] || null; }
    };
    Object.defineProperty(s, "length", { get: function () { return Object.keys(d).length; } });
    return s;
  }
  var LS = Bellek(), SS = Bellek();
  try {
    Object.defineProperty(window, "localStorage", { value: LS, configurable: true, writable: false });
    Object.defineProperty(window, "sessionStorage", { value: SS, configurable: true, writable: false });
  } catch (e) {}
  // Değiştirilemediyse demo AÇILMAZ (gerçek kayıtların üstüne yazılmasın): demosuz adrese gidilir
  if (window.localStorage !== LS || window.sessionStorage !== SS) {
    try { gSS.removeItem("vt-demo"); } catch (e) {}   // 65.1: düğmeyle açıldıysa döngüye girmesin
    location.replace(location.pathname + location.hash);
    throw new Error("demo: saklama ayrılamadı");
  }
  window.VILLA_DEMO = true;
  document.documentElement.classList.add("demo");
  // 65.1: demodan çıkış ve dil seçimi (dil değişince sayfa yenilenir; seçim demo bitene kadar oturumluk saklamada durur)
  window.VTDemo = {
    dugme: !URL_DEMO,
    cik: function () {
      try { gSS.removeItem("vt-demo"); gSS.removeItem("vt-demo-dil"); } catch (e) {}
      location.replace(location.pathname);
    },
    dilYaz: function (d) { try { gSS.setItem("vt-demo-dil", d); } catch (e) {} }
  };

  // ---------- 2) ağ: yalnız bu sitenin kendi dosyaları ----------
  function buSite(u) {
    try { return new URL(String(u), location.href).origin === location.origin; } catch (e) { return false; }
  }
  var eskiFetch = window.fetch;
  if (eskiFetch) window.fetch = function (girdi) {
    var u = typeof girdi === "string" ? girdi : (girdi && girdi.url) || String(girdi);
    if (!buSite(u)) return Promise.reject(new Error("Demo: sunucu kapalı"));
    return eskiFetch.apply(this, arguments);
  };
  if (window.XMLHttpRequest) {
    var eskiAc = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) {
      if (!buSite(u)) throw new Error("Demo: sunucu kapalı");
      return eskiAc.apply(this, arguments);
    };
  }
  if (navigator.sendBeacon) {
    var eskiBeacon = navigator.sendBeacon.bind(navigator);
    try { navigator.sendBeacon = function (u, v) { return buSite(u) ? eskiBeacon(u, v) : true; }; } catch (e) {}
  }

  // ---------- 3) bildirim izni istenmez ----------
  try {
    if (window.Notification) Notification.requestPermission = function (cb) { if (cb) cb("default"); return Promise.resolve("default"); };
    if (window.PushManager) PushManager.prototype.subscribe = function () { return Promise.reject(new Error("Demo: bildirim kapalı")); };
  } catch (e) {}

  // ---------- 4) örnek veri (bugüne göre) ----------
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var fmt = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  // bugün Türkiye saatiyle (uygulama da trSimdi ile UTC+3 kullanır): demo hangi saat diliminde açılırsa açılsın tarihler aynı günden sayılır
  var tr = new Date(Date.now() + 3 * 36e5);
  var bugun = new Date(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate());
  var gun = function (n) { var x = new Date(bugun); x.setDate(x.getDate() + n); return x; };
  var uid = function () {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });
  };
  // her gün aynı görünsün diye sabit tohumlu rastgele
  function rastgele(tohum) {
    var a = tohum >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Fotoğraflar: Unsplash (ücretsiz Unsplash lisansı). 65.1: uygulamanın içinde (img/demo/<villa>-<n>.webp, 1000 px; -k: 320 px kare),
  // internetsiz de açılır. Kaynak: images.unsplash.com/photo-<VILLALAR[].foto>
  var foto = function (k, i, ad) {
    var u = "img/demo/" + ad + "-" + (i + 1);
    return { id: uid(), tam: u + ".webp", thumb: u + "-k.webp" };
  };
  var ADLAR = ["Ayşe Demir", "Mehmet Kaya", "Elif Şahin", "Can Yıldız", "Zeynep Arslan", "Emre Koç", "Selin Aydın", "Burak Öztürk",
    "Deniz Çelik", "Hakan Polat", "Merve Kurt", "Oğuz Erdem", "Sophie Müller", "James Carter", "Anna Petrova", "Lukas Schneider",
    "Ece Tunç", "Kerem Aksoy", "Gizem Yalçın", "Tolga Uçar", "Ella Johnson", "Murat Şen", "Pınar Güneş", "Baran Doğan",
    "Nil Ateş", "Cem Karaca", "İrem Bulut", "Sarah Wilson", "Ali Vural", "Derya Kılıç"];
  var KANALLAR = ["direkt", "direkt", "airbnb", "booking", "airbnb", "tavsiye", "villasepeti", "direkt"];
  var NOTLAR = ["Geç giriş, 21:00 civarı", "Bebek yatağı istendi", "Havaalanı transferi soruldu", "Evcil hayvan yok, 2 çocuk",
    "Yıldönümü: karşılama için şarap", "", "", "", "", ""];
  // sezon fiyatı (gecelik): yaz yüksek, yılbaşı haftası en yüksek
  function gecelik(taban, d) {
    var ay = d.getMonth(), g = d.getDate();
    var c = ay >= 5 && ay <= 8 ? 2.1 : (ay === 4 || ay === 9) ? 1.4 : 1;
    if ((ay === 11 && g >= 27) || (ay === 0 && g <= 2)) c = 2.4;
    if (d.getDay() === 5 || d.getDay() === 6) c *= 1.12;
    return Math.round(taban * c / 250) * 250;
  }
  var VILLALAR = [
    { ad: "Villa Zeytin", dosya: "zeytin", renk: "#0B5B57", taban: 7500, tohum: 11, konum: "Kızıltaş, Kalkan / Antalya", kapasite: "8", oda: "4", banyo: "3", m2: "240",
      cift: "3", tek: "2", aciklama: "Zeytin ağaçları arasında, Kalkan koyuna ve gün batımına bakan taş villa. Özel havuz, geniş bahçe, plaja 900 m.",
      foto: ["1613977257365-aaae5a9817ff", "1582610116397-edb318620f90", "1615722440048-da4ccf6de048"] },
    { ad: "Villa Lavanta", dosya: "lavanta", renk: "#8C3A5E", taban: 6000, tohum: 23, konum: "Çukurbağ Yarımadası, Kaş / Antalya", kapasite: "6", oda: "3", banyo: "2", m2: "170",
      cift: "2", tek: "2", aciklama: "Meis manzaralı, muhafazakâr havuzlu, sakin bir yarımada villası.",
      foto: ["1596178067639-5c6e68aea6dc", "1544984243-ec57ea16fe25", "1692736933760-8a8a9b8c1b6f"] },
    { ad: "Villa Deniz", dosya: "deniz", renk: "#3C4E8C", taban: 9500, tohum: 37, konum: "Kalamar, Kalkan / Antalya", kapasite: "10", oda: "5", banyo: "4", m2: "310",
      cift: "4", tek: "2", aciklama: "Koya bakan sonsuzluk havuzu, jakuzi ve denize yürüme mesafesi.",
      foto: ["1543489822-c49534f3271f", "1664876080601-acf03b40c5e3", "1599777560450-e462cffc5368"] },
    { ad: "Villa Defne", dosya: "defne", renk: "#4F6B22", taban: 4500, tohum: 41, konum: "Limanağzı, Kaş / Antalya", kapasite: "4", oda: "2", banyo: "2", m2: "120",
      cift: "2", tek: "0", aciklama: "Kaş merkezine yürüme mesafesinde, balayı çiftleri ve küçük aileler için havuzlu villa.",
      foto: ["1594479125841-ff7800c6afcc", "1607567618395-62fc2d132c3e", "1721989518229-3e84837fc398"] }
  ];
  function villaUret(t, sira) {
    var r = rastgele(t.tohum), sec = function (l) { return l[Math.floor(r() * l.length)]; };
    var v = { id: uid(), ad: t.ad, color: t.renk, rez: [], giderler: [], gelirler: [], fiyatlar: {}, misafirNot: {},
      fotolar: t.foto.map(function (k, i) { return foto(k, i, t.dosya); }),
      bilgi: { konum: t.konum, kapasite: t.kapasite, oda: t.oda, banyo: t.banyo, m2: t.m2, ciftYatak: t.cift, tekYatak: t.tek,
        aciklama: t.aciklama, depozito: t.taban >= 7000 ? 5000 : 3000, onOdeme: 30, sahip: "Demo Villa Sahibi", kurulumGizli: true,
        // 65.1: misafir sayfası önizlemesinde "Rezervasyon isteği oluştur" görünsün (demoda WhatsApp bağlantıları açılmaz; numara örnek)
        whatsapp: "+90 500 000 00 00" } };
    for (var i = -10; i <= 180; i++) { var fd = gun(i); v.fiyatlar[fmt(fd)] = gecelik(t.taban, fd); }
    // rezervasyonlar: 70 gün önceden 150 gün sonrasına; yakın tarihler daha dolu
    var g = -70 + Math.floor(r() * 4), adSira = sira * 7;
    while (g < 150) {
      var gece = 3 + Math.floor(r() * 6), bas = gun(g), bit = gun(g + gece);
      var tutar = 0; for (var j = 0; j < gece; j++) tutar += gecelik(t.taban, gun(g + j));
      var ek = r() < .35 ? 1500 : 0, kapora = Math.round((tutar + ek) * .3 / 500) * 500;
      var gecmis = g + gece <= 0, suAn = g <= 0 && g + gece > 0;
      var odemeler = [];
      if (gecmis || suAn || r() < .8) odemeler.push({ id: uid(), tarih: fmt(gun(Math.min(g - 20, -1))), tutar: kapora, not: "kapora" });
      if (gecmis || (suAn && r() < .5)) odemeler.push({ id: uid(), tarih: fmt(bas), tutar: tutar + ek - kapora, not: "" });
      var dep = r() < .55 ? { tutar: v.bilgi.depozito } : undefined;
      if (dep && (gecmis || suAn)) odemeler.push({ id: uid(), tarih: fmt(bas), tutar: dep.tutar, not: "depozito" });
      var rez = { id: uid(), start: fmt(bas), end: fmt(bit), guest: ADLAR[(adSira++) % ADLAR.length],
        phone: "+90 5" + (30 + Math.floor(r() * 25)) + " " + (100 + Math.floor(r() * 899)) + " " + pad(Math.floor(r() * 99)) + " " + pad(Math.floor(r() * 99)),
        people: String(Math.max(2, Math.min(+t.kapasite, 2 + Math.floor(r() * +t.kapasite)))), note: sec(NOTLAR),
        tutar: tutar, ekUcret: ek, kaynak: sec(KANALLAR), odemeler: odemeler,
        odenen: odemeler.reduce(function (a, o) { return a + o.tutar; }, 0), color: t.renk };
      if (dep) rez.depozito = dep;
      v.rez.push(rez);
      g += gece + (g < 30 ? Math.floor(r() * 3) : 1 + Math.floor(r() * 6));
    }
    var GIDER = [["Havuz bakımı", 3500], ["Temizlik", 2000], ["Bahçe bakımı", 1800], ["Elektrik faturası", 2650], ["Su faturası", 900],
      ["Çamaşırhane", 1200], ["Klima servisi", 2400]];
    for (var k = 0; k < 6; k++) {
      var gd = GIDER[(k + sira) % GIDER.length];
      v.giderler.push({ id: uid(), aciklama: gd[0], tutar: gd[1], tarih: fmt(gun(-55 + k * 9 + Math.floor(r() * 5))) });
    }
    return v;
  }
  var villalar = VILLALAR.map(villaUret);

  // Depozito: yalnız EN SON çıkan misafir için tek bir bekleyen soru (Demo2). Daha önce çıkanların depozitosu iade edilmiş; bugün
  // çıkacak olanın depozitosu yok (çıkış saati geçince ikinci soru çıkmasın). Uygulama son 30 günde çıkanları sorar (56.2).
  var bugunK = fmt(bugun), son = null;
  villalar.forEach(function (v) {
    v.rez.forEach(function (r) { if (r.end < bugunK && (!son || r.end > son.r.end)) son = { v: v, r: r }; });
  });
  villalar.forEach(function (v) {
    v.rez.forEach(function (r) {
      if (son && r === son.r) return;
      if (r.end === bugunK && r.depozito) {
        delete r.depozito;
        r.odemeler = r.odemeler.filter(function (o) { return o.not !== "depozito"; });
        r.odenen = r.odemeler.reduce(function (a, o) { return a + o.tutar; }, 0);
      } else if (r.end < bugunK && r.depozito) {
        r.depIade = { durum: "iade", kesilen: 0, tarih: r.end };
      }
    });
  });
  if (son && !son.r.depozito) {
    son.r.depozito = { tutar: son.v.bilgi.depozito };
    son.r.odemeler.push({ id: uid(), tarih: son.r.start, tutar: son.v.bilgi.depozito, not: "depozito" });
    son.r.odenen += son.v.bilgi.depozito;
  }

  // "Belgeden rezervasyon ekle" için hazır örnek belge (Demo2): Villa Lavanta'da 21. günden 5 gece. O günler boş tutulur.
  // Belge sunucuya / yapay zekâya gönderilmez: index.html "okunuyor" beklemesinden sonra bu alanları okunmuş sayar.
  var bv = villalar[1], bg = 21, bc = 26, bgK = fmt(gun(bg)), bcK = fmt(gun(bc));
  bv.rez = bv.rez.filter(function (r) { return !(r.start < bcK && bgK < r.end); });
  var konak = 0; for (var q = bg; q < bc; q++) konak += bv.fiyatlar[fmt(gun(q))] || gecelik(VILLALAR[1].taban, gun(q));
  var temiz = 1500, toplam = konak + temiz, alinan = Math.round(toplam * .3 / 500) * 500;
  var tl = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " ₺"; };
  var AYLAR_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  var uzun = function (d) { return d.getDate() + " " + AYLAR_TR[d.getMonth()] + " " + d.getFullYear(); };
  window.VILLA_DEMO_BELGE = {
    alanlar: { misafir_adi: "Laura Bennett", telefon: "+447700900123", yetiskin: 2, cocuk: 1, bebek: null, evcil: null,
      giris_tarihi: bgK, cikis_tarihi: bcK, giris_saati: "16:00", toplam_tutar: toplam, para_birimi: "TRY", alinan_odeme: alinan,
      kalan_odeme: toplam - alinan, kalan_odeme_tarihi: bgK, kaynak: "direkt", rezervasyon_kodu: "VT-24817", not: "Geç giriş, 20:00 civarı",
      villa_adi: "Villa Lavanta", gece: bc - bg, gecelik_fiyat: null, konaklama_tutari: konak, ek_ucretler: [{ ad: "Temizlik", tutar: temiz }],
      depozito: bv.bilgi.depozito, platformdan_gelecek: null, yil_yazili: true, emin_olunmayanlar: [] },
    gorunum: { kod: "No. VT-24817", villa: "Villa Lavanta", konum: VILLALAR[1].konum, misafir: "Laura Bennett",
      giris: uzun(gun(bg)) + " · 16:00", cikis: uzun(gun(bc)) + " · 10:00", kisi: "2 yetişkin, 1 çocuk",
      konaklama: tl(konak) + " (" + (bc - bg) + " gece)", temizlik: tl(temiz), toplam: tl(toplam), alinan: tl(alinan), kalan: tl(toplam - alinan) }
  };
  LS.setItem("villa-takvim-v2", JSON.stringify({ villalar: villalar }));
  // tanıtım turu, yazı boyutu sorusu ve ipuçları demoda kapalı: ziyaretçi doğrudan gezer
  LS.setItem("vt-tur", "1"); LS.setItem("vt-yazi-soruldu", "1");
  // belge bulut onayı (vt-belge-bulut) demoda hiç yok: demoda belge yalnız telefonda okunur, hiçbir yere gönderilmez
  // yardımlı mod: ?demo=1 bağlantısında kapalı (Görev Demo); düğmeyle açılan demoda gerçek kullanıcıdaki gibi (65.1: rehber normal çalışır)
  if (URL_DEMO) LS.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
  else if (tercih.yardim) LS.setItem("vt-yardim", tercih.yardim);
  if (tercih.dil) LS.setItem("villa-takvim-dil", tercih.dil);
  if (tercih.yazi) LS.setItem("vt-yazi", tercih.yazi);
  if (tercih.acilis) SS.setItem("vt-acilis", tercih.acilis);

  // ---------- 5) üst şerit (65.1): "Demo · örnek veriler, kaydedilmez" + "Demodan çık" ----------
  // Ekranın en üstünde sabit (saatin / Dynamic Island'ın altından başlar). Yüksekliği --demoH ile index.html'e bildirilir:
  // üst bar, pencereler, tam ekran paneller ve fotoğraf görüntüleyici şeridin altından başlar (CSS index.html, "65.1 demo şeridi").
  function serit() {
    if (document.getElementById("demoSerit")) return;
    var st = document.createElement("style");
    st.textContent =
      "html.demo #kurKart, html.demo #siraIpucu, html.demo #ipucu{display:none !important}" +   // ana ekrana ekle, sıralama ve kurulum ipuçları demoda yok
      "#demoSerit{position:fixed; z-index:2147483000; top:0; left:0; right:0; padding-top:env(safe-area-inset-top);" +
      " background:#FFF3D1; color:#5C3D00; border-bottom:1px solid #E3A400; font:600 .75rem/1.25 system-ui,-apple-system,sans-serif;" +
      " -webkit-text-size-adjust:100%; text-size-adjust:100%}" +
      "#demoSerit .dsIc{max-width:28rem; margin:0 auto; display:flex; align-items:center; gap:.5rem; min-height:2.75rem;" +
      " padding:.25rem max(.5rem, env(safe-area-inset-right)) .25rem max(.75rem, env(safe-area-inset-left))}" +
      "#demoSerit .dsYazi{flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:.4375rem}" +
      "#demoSerit .dsYazi i{flex:none; width:.5rem; height:.5rem; border-radius:99px; background:#E3A400}" +
      "#demoCik{flex:none; position:relative; min-height:2.25rem; padding:.25rem .75rem; border-radius:99px; background:#fff;" +
      " border:1px solid #D9A21B; color:#5C3D00; font:inherit; cursor:pointer; -webkit-tap-highlight-color:transparent; white-space:nowrap}" +
      "#demoCik::after{content:''; position:absolute; inset:-.25rem -.25rem}" +   // dokunma alanı 44 pt
      "#demoCik:active{background:#FBE7B0}" +
      "#demoCik:focus-visible{outline:2px solid #5C3D00; outline-offset:2px}";
    document.head.appendChild(st);
    var s = document.createElement("div");
    s.id = "demoSerit"; s.setAttribute("role", "region"); s.setAttribute("aria-label", "Demo");
    s.innerHTML = '<div class="dsIc"><span class="dsYazi"><i aria-hidden="true"></i><span>Demo · örnek veriler, kaydedilmez</span></span>' +
      '<button type="button" id="demoCik">Demodan çık</button></div>';
    s.querySelector("#demoCik").onclick = function () { window.VTDemo.cik(); };
    document.body.insertBefore(s, document.body.firstChild);
    var ic = s.querySelector(".dsIc");
    var olc = function () { document.documentElement.style.setProperty("--demoH", (ic.offsetHeight + 1) + "px"); };
    olc();
    if (window.ResizeObserver) new ResizeObserver(olc).observe(ic); else window.addEventListener("resize", olc);
  }
  if (document.body) serit(); else document.addEventListener("DOMContentLoaded", serit);
})();
