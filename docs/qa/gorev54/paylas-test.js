// Görev 54 — "Paylaş → Villa Takvimim": uygulamaya dosyayla açılınca Görev 53 akışı kendiliğinden başlar (webkit).
// Gerçek iOS yok (Windows): sahte Capacitor (App: getLaunchUrl / appUrlOpen, Filesystem: readFile / deleteFile) ile
// (1) uygulama kapalıyken (soğuk açılış, giriş sonra yapılıyor) ve (2) uygulama açıkken paylaşım denenir.
// Sunucu (rezervasyon-oku) sahte. Kullanım: node docs/qa/gorev54/paylas-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const ORN = path.join(__dirname, "../gorev49/ornekler");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const PNG = fs.readFileSync(path.join(ORN, "villasepeti-form.png")).toString("base64");
const PDF = fs.readFileSync(path.join(ORN, "airbnb-onay.pdf")).toString("base64");
const ALAN = { misafir_adi: "Derya Kılınç", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: "2027-07-02", cikis_tarihi: "2027-07-07", giris_saati: "16:00", toplam_tutar: 77001, para_birimi: "TRY", alinan_odeme: null,
  kalan_odeme: 61913, kalan_odeme_tarihi: "2027-07-02", kaynak: "villasepeti", rezervasyon_kodu: "VS4K7P2Q", not: null,
  villa_adi: "Villa Deniz", gece: 5, gecelik_fiyat: 14400.2, konaklama_tutari: 72001, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 5000 }],
  depozito: 5000, platformdan_gelecek: 15088, yil_yazili: true, emin_olunmayanlar: [] };

async function sayfa(b, o) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    window.__K = { okunan: [], silinen: [], dinleyici: null };
    const dosyalar = o.dosyalar;
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      App: { addListener: (ad, f) => { if (ad === "appUrlOpen") window.__K.dinleyici = f; return Promise.resolve({ remove() {} }); },
        getLaunchUrl: () => Promise.resolve(o.acilis ? { url: o.acilis } : undefined) },
      Filesystem: { readFile: ({ path }) => { window.__K.okunan.push(path); return dosyalar[path] ? Promise.resolve({ data: dosyalar[path] }) : Promise.reject(new Error("yok")); },
        deleteFile: ({ path }) => { window.__K.silinen.push(path); return Promise.resolve(); } },
      Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
  }, o);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istekler = [];
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    p.istekler.push(JSON.parse(r.request().postData() || "{}"));
    await bekle(400);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: ALAN, model: "claude-sonnet-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1500);
  return p;
}
const kart = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });

(async () => {
  const b = await webkit.launch();
  // ---------- (1) uygulama kapalıyken: WhatsApp → Paylaş → Villa Takvimim (ekran görüntüsü). Önce giriş / veri, sonra akış ----------
  {
    const URL1 = "file:///var/mobile/Containers/Data/Application/X/Documents/Inbox/villasepeti-form.png";
    const p = await sayfa(b, { acilis: URL1, dosyalar: { [URL1]: PNG } });
    await bekle(1500);
    kontrol("(1) giriş yapılmamışken akış beklemede (pencere yok, dosya okunmadı)", !(await p.$(".overlay:not(.kapaniyor) .belgeAna")) &&
      (await p.evaluate(() => window.__K.okunan.length)) === 0);
    // giriş (testte: veri geri yükleme + sahte oturum)
    await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(400);
    await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
    await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
    await bekle(500);
    const k = await kart(p), K = await p.evaluate(() => window.__K);
    const ist = p.istekler[0] || {};
    kontrol("(1) giriş yapılınca kaldığı yerden: dosya okundu, Inbox'taki kopya silindi", K.okunan[0] === URL1 && K.silinen.includes(URL1), JSON.stringify(K));
    kontrol("(1) resim JPEG'e çevrilip sunucuya gitti", ist.tur === "resim" && ist.mime === "image/jpeg" && /^\/9j\//.test(ist.veri || ""), ist.tur + " " + ist.mime);
    kontrol("(1) onay ekranı kendiliğinden geldi (Villa Deniz · 2–7 Temmuz 2027)", /Villa Deniz/.test(k) && /2–7 Temmuz 2027/.test(k), k);
    await p.screenshot({ path: KLAS + "/541-kapaliyken-onay-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (2) uygulama açıkken: Dosyalar → PDF → Paylaş → Villa Takvimim ----------
  {
    const URL2 = "file:///var/mobile/Containers/Data/Application/X/Documents/Inbox/airbnb-onay.pdf";
    const p = await sayfa(b, { dosyalar: { [URL2]: PDF } });
    await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(400);
    await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
    await p.click("#villalar button.kart >> nth=0"); await bekle(800);   // kullanıcı başka bir ekranda
    await p.evaluate(u => window.__K.dinleyici({ url: u }), URL2);
    await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
    await bekle(500);
    const k = await kart(p), K = await p.evaluate(() => window.__K), ist = p.istekler[0] || {};
    kontrol("(2) açıkken paylaşım: PDF olarak gitti, kopya silindi, onay ekranı geldi", ist.tur === "pdf" && ist.mime === "application/pdf" &&
      K.silinen.includes(URL2) && /Villa Deniz/.test(k), ist.tur + " · " + k.slice(0, 60));
    await p.screenshot({ path: KLAS + "/542-acikken-onay-390.png" });
    // açık bir form varken paylaşım: form bozulmaz, kapanınca akış başlar
    await p.evaluate(() => document.querySelector(".overlay:not(.kapaniyor) #bg-vaz").click()); await bekle(600);
    await p.evaluate(() => { const c = [...document.querySelectorAll("#grid .cell.full:not(.disAy)")][0]; c && c.click(); }); await bekle(700);
    const URL3 = URL2.replace("airbnb-onay", "ikinci");
    await p.evaluate(u => { window.Capacitor.Plugins.Filesystem.readFile = ({ path }) => { window.__K.okunan.push(path); return Promise.resolve({ data: "JVBERi0xLjQK" }); }; window.__K.dinleyici({ url: u }); }, URL3);
    await bekle(1200);
    const acikDetay = await p.evaluate(() => !!document.querySelector(".overlay:not(.kapaniyor) .detayBas") && !document.querySelector(".overlay:not(.kapaniyor) .belgeAna"));
    kontrol("(2) açık pencere varken beklenir (rezervasyon penceresi bozulmadı)", acikDetay);
    await p.evaluate(() => document.querySelector(".overlay:not(.kapaniyor) .x").click()); await bekle(2500);
    const sonra = await p.evaluate(() => !!document.querySelector(".overlay:not(.kapaniyor) .belgeAna, .overlay:not(.kapaniyor) .bgKart"));
    kontrol("(2) pencere kapanınca paylaşılan belgenin akışı başladı", sonra);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
