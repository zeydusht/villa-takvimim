// Görev 63 — uygulamada "telefonda okuma" (webkit, sahte ortam). Belgeler uydurma (uret.js); sunucu (rezervasyon-oku) sahte ve
// her isteği sayar: telefonda okunan belgede İSTEK OLMAMALI.
// (1) web: Dosya (PDF) → telefonda okundu → onay kartı → form şeridi "Telefonda okundu · bilgileriniz dışarı gönderilmedi"
// (2) iPhone (sahte Vision eklentisi): paylaşılan ekran görüntüsü → telefonda okundu (≤ 2 sn)
// (3) emin değil + "Her seferinde sor": soru → Elle doldururum (istek yok) → Gönder ve oku (istek) → "Claude ile okundu"
// (4) "Hiç gönderme" / "Sormadan gönder"; tanınmayan PDF ve webde resim de soruya düşer
// (5) Hesap → Gizlilik → "Telefonda okunamayan belgeler" (normal ve çok büyük yazı)
// Kullanım: node docs/qa/gorev63/gorev63-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path"), os = require("os");
const { VERI, formHTML, uret, chromiumAc } = require("./uret.js");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const ORN = path.join(__dirname, "ornekler"), ORN49 = path.join(__dirname, "../gorev49/ornekler");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const DOGRU = path.join(ORN, "villasepeti-uydurma.pdf");
const PNG = fs.readFileSync(path.join(ORN, "villasepeti-uydurma.png")).toString("base64");
const VISION = JSON.parse(fs.readFileSync(path.join(ORN, "villasepeti-uydurma-vision.json"), "utf8"));
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "g63-"));
const BOZUK = path.join(GECICI, "villasepeti-bozuk.pdf");
// sunucunun (Claude) cevabı: bozuk belgede de okunmuş gibi
const SUNUCU = { misafir_adi: "Selin Aksoy", telefon: null, yetiskin: 3, cocuk: 1, bebek: null, evcil: null, giris_tarihi: "2027-08-10",
  cikis_tarihi: "2027-08-16", giris_saati: "16:00", toplam_tutar: 79000, para_birimi: "TRY", alinan_odeme: null, kalan_odeme: 63200,
  kalan_odeme_tarihi: "2027-08-10", kaynak: "villasepeti", rezervasyon_kodu: "VS7TQ3MZ", not: null, villa_adi: "Villa Zeytin", gece: 6,
  gecelik_fiyat: 12500, konaklama_tutari: 75000, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 4000 }], depozito: 5000,
  platformdan_gelecek: 15800, yil_yazili: true, emin_olunmayanlar: [] };

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.gen || 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    window.__K = { vision: 0, kap: {}, url: null };
    if (o.ios) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      App: { addListener: (ad, f) => { if (ad === "appUrlOpen") window.__K.url = f; return Promise.resolve({ remove() {} }); }, getLaunchUrl: () => Promise.resolve(undefined) },
      VTPaylasim: { bekleyenler: () => Promise.resolve({ belgeler: Object.keys(window.__K.kap).map(ad => ({ ad })) }),
        oku: ({ ad }) => Promise.resolve({ veri: window.__K.kap[ad] }), sil: ({ ad }) => { delete window.__K.kap[ad]; return Promise.resolve(); } },
      VTMetinTani: { tani: ({ veri }) => { window.__K.vision++; window.__K.visionJpeg = /^\/9j\//.test(veri);
        return new Promise(r => setTimeout(() => r(o.vision), 350)); } },   // gerçek telefonda ≈ 0,3–0,8 sn
      Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    if (o.ayar) localStorage.setItem("vt-belge-gonder", o.ayar);
    if (o.yazi) localStorage.setItem("vt-yazi", o.yazi);
  }, { ios: !!o.ios, vision: VISION, ayar: o.ayar || null, yazi: o.yazi || null });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istek = 0;
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    p.istek++; await bekle(300);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: SUNUCU, model: "claude-haiku-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(400);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  for (const i of [1, 0]) { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); }
  return p;
}
const kart = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
const serit = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bdSerit"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
const soru = p => p.evaluate(() => { const e = document.querySelector(".belgeIzin"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
async function dosyaSec(p, dosya, tur) {
  await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(700);
  const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="' + (tur || "dosya") + '"]')]);
  const t0 = Date.now(); await fc.setFiles(dosya); return t0;
}
const kartiBekle = async (p, t0) => { await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {}); return Date.now() - t0; };

(async () => {
  const ch = await chromiumAc();
  fs.writeFileSync(BOZUK, (await uret(ch, formHTML(Object.assign(JSON.parse(JSON.stringify(VERI)), { odeme: VERI.odeme.map((x, i) => i === 2 ? ["Toplam Ücret", "79.010 ₺", true] : x) })), "bozuk", null, false)).pdf);
  await ch.close();
  const b = await webkit.launch();

  // ---------- (1) web: PDF telefonda okundu ----------
  {
    const p = await sayfa(b, {});
    const t0 = await dosyaSec(p, DOGRU);
    const ms = await kartiBekle(p, t0); await bekle(300);
    const k = await kart(p), yer = await p.evaluate(() => window.__S ? null : null);
    kontrol("(1) PDF telefonda okundu: sunucuya istek YOK, onay kartı geldi (Villa Zeytin · 10–16 Ağustos 2027) — " + ms + " ms",
      p.istek === 0 && /Villa Zeytin/.test(k) && /10–16 Ağustos 2027/.test(k) && ms <= 1500, "istek " + p.istek + " · " + k.slice(0, 80));
    kontrol("(1) eski tek seferlik onay penceresi çıkmadı, soru da yok", !(await p.$(".belgeOnayKatman")));
    await p.screenshot({ path: KLAS + "/631-telefonda-okundu-kart-390.png" });
    await p.click("#bg-evet"); await bekle(1600);
    const s = await serit(p);
    const f = await p.evaluate(() => { const o = document.querySelector(".overlay:not(.kapaniyor)"); const v = id => { const e = o.querySelector("#" + id); return e ? e.value : null; };
      return { ad: v("f-guest") || v("guest") || "", t: o.innerText.replace(/\s+/g, " ") }; });
    kontrol("(1) formda yeşil şerit: '… dolduruldu · Kontrol edip Kaydet'e basın' + 'Telefonda okundu · bilgileriniz dışarı gönderilmedi' (kilit)",
      /bilgi dolduruldu · Kontrol edip Kaydet'e basın Telefonda okundu · bilgileriniz dışarı gönderilmedi$/.test(s) &&
      !!(await p.$(".overlay:not(.kapaniyor) .bdOkuyan.telefon svg")), s);
    kontrol("(1) form belgeyle dolu (Selin Aksoy, 79.000, VS7TQ3MZ)", /Selin Aksoy|VS7TQ3MZ/.test(f.t + " " + f.ad) && /79\.000/.test(f.t), f.t.slice(0, 120));
    kontrol("(1) okuma boyunca hiç istek yok", p.istek === 0);
    await p.screenshot({ path: KLAS + "/632-form-telefonda-okundu-serit-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (2) iPhone: paylaşılan ekran görüntüsü → Apple Vision (sahte) → telefonda okundu ----------
  {
    const p = await sayfa(b, { ios: true });
    const AD = "resim-1796000000000-a1b2c3d4.jpg";
    await p.evaluate(([ad, v]) => { window.__K.kap[ad] = v; window.__K.url({ url: "villatakvim://belge?id=" + ad }); }, [AD, PNG]);
    await p.waitForSelector(".overlay:not(.kapaniyor) .belgeAna", { timeout: 8000 }).catch(() => {});
    const t0 = Date.now();   // okuma başladı (pencere açıldı): küçültme + Vision + şablon
    const ms = await kartiBekle(p, t0); await bekle(300);
    const K = await p.evaluate(() => ({ vision: window.__K.vision, jpeg: window.__K.visionJpeg }));
    kontrol("(2) ekran görüntüsü telefonda (Vision) okundu: istek YOK, onay kartı — " + ms + " ms (≤ 2 sn; sahte Vision 350 ms)",
      p.istek === 0 && K.vision === 1 && K.jpeg && /Villa Zeytin/.test(await kart(p)) && ms <= 2000, JSON.stringify(K) + " istek " + p.istek);
    await p.click("#bg-evet"); await bekle(1600);
    kontrol("(2) şeritte 'Telefonda okundu · bilgileriniz dışarı gönderilmedi'", /Telefonda okundu · bilgileriniz dışarı gönderilmedi$/.test(await serit(p)));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (3) emin değil + "Her seferinde sor" (varsayılan) ----------
  {
    const p = await sayfa(b, {});
    await dosyaSec(p, BOZUK);
    await p.waitForSelector(".belgeIzin", { timeout: 8000 }).catch(() => {}); await bekle(400);
    const t = await soru(p);
    kontrol("(3) bozuk belge: soru 'Bu belgeyi telefonda okuyamadım. Daha güçlü okuma için belge Anthropic'e (Claude) gönderilsin mi? Belge saklanmaz.' [Gönder ve oku] [Elle doldururum]; henüz istek yok",
      /Bu belgeyi telefonda okuyamadım\. Daha güçlü okuma için belge Anthropic'e \(Claude\) gönderilsin mi\? Belge saklanmaz\./.test(t) &&
      /Gönder ve oku/.test(t) && /Elle doldururum/.test(t) && p.istek === 0, t);
    await p.screenshot({ path: KLAS + "/633-emin-degil-soru-390.png" });
    await p.click("#bo-elle"); await bekle(600);
    const bilgi = await p.evaluate(() => (document.getElementById("bd-sonuc") || {}).innerText || "");
    kontrol("(3) 'Elle doldururum': istek YOK, 'Belge gönderilmedi. Bilgileri elle girebilirsiniz.'", p.istek === 0 && /Belge gönderilmedi\. Bilgileri elle girebilirsiniz\./.test(bilgi), bilgi);
    const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="dosya"]')]); await fc.setFiles(BOZUK);
    await p.waitForSelector(".belgeIzin", { timeout: 8000 }).catch(() => {}); await bekle(300);
    kontrol("(3) aynı belge yeniden: yine sorulur (izin o belge için)", !!(await p.$(".belgeIzin")) && p.istek === 0);
    await p.click("#bo-gonder");
    await kartiBekle(p, Date.now()); await bekle(300);
    kontrol("(3) 'Gönder ve oku': rezervasyon-oku'ya 1 istek, onay kartı geldi", p.istek === 1 && /Villa Zeytin/.test(await kart(p)), "istek " + p.istek);
    await p.click("#bg-evet"); await bekle(1600);
    const s = await serit(p);
    kontrol("(3) şeritte 'Claude ile okundu'", /Kontrol edip Kaydet'e basın Claude ile okundu$/.test(s), s);
    await p.screenshot({ path: KLAS + "/634-form-claude-ile-okundu-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (4) ayar: Hiç gönderme / Sormadan gönder; tanınmayan PDF; webde resim ----------
  {
    const p = await sayfa(b, { ayar: "hic" });
    await dosyaSec(p, BOZUK); await bekle(2500);
    const bilgi = await p.evaluate(() => (document.getElementById("bd-sonuc") || {}).innerText || "");
    kontrol("(4) 'Hiç gönderme': soru yok, istek yok, 'Bu belge telefonda okunamadı; … Hesap → Gizlilik.'", !(await p.$(".belgeIzin")) && p.istek === 0 &&
      /Bu belge telefonda okunamadı; bilgileri elle girebilirsiniz\. Belgeyi Claude ile okutmak için: Hesap → Gizlilik\./.test(bilgi), bilgi);
    await p.screenshot({ path: KLAS + "/635-hic-gonderme-390.png" });
    await p.context().close();
  }
  {
    const p = await sayfa(b, { ayar: "gonder" });
    const t0 = await dosyaSec(p, BOZUK); await kartiBekle(p, t0);
    kontrol("(4) 'Sormadan gönder': soru yok, 1 istek, onay kartı", !(await p.$(".belgeIzin")) && p.istek === 1 && /Villa Zeytin/.test(await kart(p)), "istek " + p.istek);
    await p.context().close();
  }
  {
    const p = await sayfa(b, {});
    await dosyaSec(p, path.join(ORN49, "airbnb-onay.pdf"));
    await p.waitForSelector(".belgeIzin", { timeout: 8000 }).catch(() => {});
    kontrol("(4) tanınmayan platform (Airbnb PDF) → soru, istek yok", !!(await p.$(".belgeIzin")) && p.istek === 0);
    await p.click("#bo-elle"); await bekle(400);
    await p.evaluate(() => document.querySelector(".overlay:not(.kapaniyor) .x").click()); await bekle(600);
    await dosyaSec(p, path.join(ORN, "villasepeti-uydurma.png"), "galeri");
    await p.waitForSelector(".belgeIzin", { timeout: 8000 }).catch(() => {});
    kontrol("(4) webde resim (Vision yok) → soru, istek yok", !!(await p.$(".belgeIzin")) && p.istek === 0);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (5) Hesap → Gizlilik ----------
  for (const [yazi, gen, ek] of [[null, 390, "390"], ["cokbuyuk", 320, "cokbuyuk-320"]]) {
    const p = await sayfa(b, { yazi, gen });
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[2].click(); }); await bekle(700);
    await p.evaluate(() => document.getElementById("olcumSatir").scrollIntoView({ block: "start" })); await bekle(400);
    const d = await p.evaluate(() => ({ t: document.getElementById("hsBelgeGonder").innerText.replace(/\s+/g, " ").trim(),
      on: [...document.querySelectorAll("#hsBelgeGonder [data-bgg]")].filter(x => x.getAttribute("aria-checked") === "true").map(x => x.dataset.bgg),
      not: document.getElementById("belgeGizlilik").innerText,
      tasan: [...document.querySelectorAll("#hsBelgeGonder .secKart")].filter(x => x.getBoundingClientRect().right > innerWidth + 0.5).length }));
    kontrol(ek + ": Gizlilik'te 'Telefonda okunamayan belgeler': Her seferinde sor (seçili) / Sormadan gönder / Hiç gönderme; taşma yok",
      /^Her seferinde sor .* Sormadan gönder .* Hiç gönderme /.test(d.t + " ") && JSON.stringify(d.on) === '["sor"]' && !d.tasan, JSON.stringify(d.on) + " " + d.t.slice(0, 80));
    kontrol(ek + ": gizlilik notu yeni davranışı anlatıyor", /telefonunuzun içinde okunur, dışarı gönderilmez/.test(d.not));
    await p.screenshot({ path: KLAS + "/636-gizlilik-ayar-" + ek + ".png" });
    if (!yazi) {
      await p.click('#hsBelgeGonder [data-bgg="hic"]'); await bekle(300);
      const k = await p.evaluate(() => ({ ls: localStorage.getItem("vt-belge-gonder"), on: document.querySelector('#hsBelgeGonder [data-bgg="hic"]').getAttribute("aria-checked") }));
      kontrol("'Hiç gönderme'ye dokununca seçilir ve cihazda saklanır", k.ls === "hic" && k.on === "true", JSON.stringify(k));
    }
    kontrol(ek + ": sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  fs.rmSync(GECICI, { recursive: true, force: true });
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
