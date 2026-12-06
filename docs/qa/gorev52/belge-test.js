// Görev 52 — "Belgeden doldur": Villasepeti formu, tarih uyarısı (yıl / geçmiş), çakışmaya çözüm (webkit).
// Sunucu (rezervasyon-oku) sahte: cevap testte verilir (sunucunun temizlediği biçimde), ağ / model yok. Veri "Geri yükle" ile;
// testte demo verisine bir elle girilmiş rezervasyon ve Villasepeti'nden gelmiş (bağlı takvim) bir rezervasyon eklenir;
// dış takvim bloğu sayfadaki DT'ye yazılır. Veritabanına dokunulmaz.
// Kullanım: node docs/qa/gorev52/belge-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path"), os = require("os");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// Villasepeti formu (docs/qa/gorev49/ornekler/villasepeti-form.*) için sunucunun döndüreceği alanlar (oku_test.ts ile aynı)
const VS = (g, c, ek = {}) => ({ misafir_adi: "Derya Kılınç", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: g, cikis_tarihi: c, giris_saati: "16:00", toplam_tutar: 77001, para_birimi: "TRY", alinan_odeme: null,
  kalan_odeme: 61913, kalan_odeme_tarihi: g, kaynak: "villasepeti", rezervasyon_kodu: "VS4K7P2Q", not: null,
  villa_adi: "Villa Mersin Çiçeği", gece: 5, gecelik_fiyat: 14400.2, konaklama_tutari: 72001, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 5000 }],
  depozito: 5000, platformdan_gelecek: 15088, yil_yazili: true, emin_olunmayanlar: [], ...ek });

// demo + elle girilmiş rezervasyon (Villa Lavanta, 15–21 Ağustos 2027) + Villasepeti'nden gelen isimsiz kayıt (10–15 Eylül 2027)
const demo = JSON.parse(fs.readFileSync(DEMO, "utf8"));
demo.villalar[1].rez.push({ id: "g52-elle", start: "2027-08-15", end: "2027-08-21", guest: "Ahmet Yılmaz", phone: "", people: "2", note: "",
  tutar: 30000, ekUcret: 0, odemeler: [], odenen: 0, color: "#3C4E8C", kaynak: "direkt" });
demo.villalar[1].rez.push({ id: "g52-vs", start: "2027-09-10", end: "2027-09-15", guest: "Villasepeti misafiri", phone: "", people: "", note: "",
  tutar: 0, ekUcret: 0, odemeler: [], odenen: 0, color: "#4F6B22", kaynak: "villasepeti" });
const DEMO2 = path.join(os.tmpdir(), "vt-g52-demo.json"); fs.writeFileSync(DEMO2, JSON.stringify(demo));

async function sayfa(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__DT=function(){ return DT; }; var BELGE={ is:null,");   // test: dış takvim bloğu eklemek için
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
  });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.cevap = null;
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    await bekle(300);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: p.cevap, model: "claude-sonnet-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO2); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  await p.click("#villalar button.kart >> nth=1"); await p.waitForSelector("#grid .cell"); await bekle(700);
  return p;
}
async function formAc(p) {
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel/.test(x.className) && !/gradient/.test(x.getAttribute("style"))).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      await p.click("#spRez"); await bekle(1000); return g; }
    await p.click("#next"); await bekle(500);
  }
}
const oku = async p => {
  if (!(await p.evaluate(() => { const e = document.getElementById("bd-metin"); return !!e && e.offsetParent !== null; }))) {
    await p.click('[data-bd="metin"]'); await bekle(250); }
  await p.fill("#bd-metin", fs.readFileSync(path.join(__dirname, "../gorev49/ornekler/villasepeti-form.txt"), "utf8").replace("VİLLA SEPETİ", "VS (test: Görev 63 telefonda okumasın, sahte sunucu okusun)"));
  await p.click("#bd-oku"); await bekle(1200);
};
const yazi = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, s);

(async () => {
  const b = await webkit.launch();
  // ---------- 52.3 / 52.4: geçmiş tarihli Villasepeti belgesi → önce uyarı, "Yine de kullan" → form belgeyle aynı ----------
  {
    const p = await sayfa(b);
    await formAc(p);
    p.cevap = VS("2026-08-16", "2026-08-21");
    await oku(p);
    let s = await yazi(p, "#bd-sonuc");
    kontrol("52.4 geçmiş tarih: önce uyarı (yıl yazılı), hiçbir alan dolmadan", /Belgedeki tarihler geçmişte \(16–21 Ağustos 2026\)\. Yanlış belge olabilir\./.test(s) &&
      (await p.inputValue("#f-guest")) === "" && !!(await p.$("#bd-gecmisKullan")) && !!(await p.$("#bd-gecmisVaz")), s);
    await p.screenshot({ path: KLAS + "/524-gecmis-uyari-390.png" });
    await p.click("#bd-gecmisKullan"); await bekle(600);
    const uc = await yazi(p, "#f-ucret");
    kontrol("52.3 ücret kartı belgeyle aynı: 5 gece konaklama 72.001 · Temizlik 5.000 · Toplam 77.001 · depozito 5.000 (çıkışta iade)",
      /Belgeden 5 gece konaklama/.test(uc) && /72\.001/.test(uc) && /Temizlik Ücreti 5\.000/.test(uc) && /Toplam 77\.001/.test(uc) &&
      /Hasar depozitosu \(çıkışta iade\) 5\.000/.test(uc) && !/Kısa konaklama/.test(uc) && !/×/.test(uc), uc);
    const kn = await p.evaluate(() => { const e = document.querySelector("#f-kaynak .secili"); return e && e.dataset.kanal; });
    kontrol("52.3 kaynak Villasepeti", kn === "villasepeti", kn);
    const kp = await p.evaluate(() => document.getElementById("f-kaporaSw").classList.contains("on"));
    kontrol("52.3 'Kapora aldım' kapalı (alınan ödeme yok)", !kp);
    s = await yazi(p, "#bd-sonuc");
    kontrol("52.3 ödeme planı: girişte alınacak 61.913 (16 Ağustos), Villasepeti'nden gelecek 15.088",
      /Girişte misafirden alınacak 61\.913 ₺ \(16 Ağustos\)/.test(s) && /Villasepeti'nden gelecek 15\.088 ₺/.test(s), s);
    const not = (await p.inputValue("#f-note")).replace(/\s+/g, " ");
    // Görev 59.3: ödeme planı, ücretler ve kod artık nota yazılmaz; kod "Platform rezervasyon no." alanına gelir
    const pk = await p.inputValue("#f-pkod");
    kontrol("52.3 (59.3) ödeme planı / ücret / kod nota yazılmadı; kod platform no. alanında", !/15\.088|Temizlik|VS4K7P2Q/.test(not) && pk === "VS4K7P2Q", not + " | " + pk);
    kontrol("52.4 tarih uyarısında yıl: 'Belgede 16–21 Ağustos 2026, seçili … 2026/2027'", /Belgede 16–21 Ağustos 2026, seçili .+ 20\d\d\./.test(s), s);
    await (await p.$("#f-ucret")).scrollIntoViewIfNeeded(); await bekle(300);
    await p.screenshot({ path: KLAS + "/523-form-villasepeti-390.png" });
    await (await p.$("#bd-sonuc")).scrollIntoViewIfNeeded(); await bekle(300);
    await p.screenshot({ path: KLAS + "/523-odeme-plani-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 52.5 (1a) aynı tarihli dış takvim bloğu (bağlı rezervasyon yok) → "Bilgileri ona ekle" → bloğun formu, belgeyle dolu ----------
  {
    const p = await sayfa(b);
    // aktif villanın kimliği: takvimdeki villa (Villa Lavanta)
    await p.evaluate(() => { const DT = __DT(); const id = "6bd5ea51-aaa8-4f4d-8e96-52042b940854";
      DT.durum[id] = [{ id: "t-vs", kaynak: "villasepeti", ad: "Villasepeti", aktif: true, son_basari: null, hata_sayisi: 0 }];
      DT.bloklar[id] = [{ id: "b-vs", takvim: "t-vs", bas: "2027-07-16", bit: "2027-07-21", tur: "rezervasyon" }]; });
    await formAc(p);
    p.cevap = VS("2027-07-16", "2027-07-21");
    await oku(p);
    await p.click("#bd-tarihKullan"); await bekle(500);
    let s = await yazi(p, "#bd-tarihHata");
    kontrol("52.5 iCal bloğu: 'Bu tarihlerde Villasepeti'nden gelen bir rezervasyon zaten var (16–21 Temmuz)…'",
      /Bu tarihlerde Villasepeti'nden gelen bir rezervasyon zaten var \(16–21 Temmuz\)\. Belgedeki bilgileri ona ekleyelim mi\?/.test(s) && !/sabahı|akşamı/.test(s), s);
    await (await p.$("#bd-tarihHata")).scrollIntoViewIfNeeded(); await bekle(200);
    await p.screenshot({ path: KLAS + "/525-ical-cakisma-390.png" });
    await p.click("#bd-onaEkle"); await bekle(1500);
    const f = await p.evaluate(() => ({ ad: (document.getElementById("f-guest") || {}).value, kilit: !!document.getElementById("f-tarihKilit"),
      tarih: (document.querySelector("#f-tarihYazi") || {}).textContent, ozet: (document.getElementById("bd-sonuc") || {}).textContent,
      uc: (document.getElementById("f-ucret") || {}).textContent, serit: (document.querySelector(".overlay:not(.kapaniyor) .bdSerit") || {}).textContent }));
    kontrol("'Bilgileri ona ekle': bloğun formu (tarihler kilitli 16–21 Temmuz), belgeyle dolu, kayıt kendiliğinden yapılmadı",
      f.ad === "Derya Kılınç" && f.kilit && /16 Tem.*21 Tem/.test(f.tarih || "") && /72\.001/.test(f.uc || "") && /Belgeden \d+ bilgi dolduruldu/.test(f.serit || ""), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/525-ical-form-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 52.5 (1b) aynı tarihte Villasepeti'nden gelmiş kayıt var → düzenleme formu belgeyle dolu (yeni kayıt yok) ----------
  {
    const p = await sayfa(b);
    await formAc(p);
    p.cevap = VS("2027-09-10", "2027-09-15");
    await oku(p);
    await p.click("#bd-tarihKullan"); await bekle(500);
    const s = await yazi(p, "#bd-tarihHata");
    kontrol("52.5 bağlı kayıt: aynı mesaj", /Villasepeti'nden gelen bir rezervasyon zaten var \(10–15 Eylül\)/.test(s), s);
    const once = await p.evaluate(() => document.querySelectorAll("#grid .cell").length);
    await p.click("#bd-onaEkle"); await bekle(1500);
    const f = await p.evaluate(() => ({ bas: (document.querySelector(".sheet h2") || {}).textContent, tutar: (document.getElementById("dz-tutar") || {}).value,
      ek: (document.getElementById("dz-ek") || {}).value, dep: (document.getElementById("dz-dep") || {}).value, not: (document.getElementById("dz-note") || {}).value,
      ad: (document.getElementById("dz-guest") || {}).value, once: [...document.querySelectorAll(".belgeOnce")].map(x => x.textContent).join(" | ") }));
    // Görev 59.1: belgedeki ad kaydın üstüne yazılır, eskisi "Önceden: … · Geri al" satırında
    kontrol("düzenleme formu açıldı: konaklama 72.001, ek 5.000, depozito 5.000; ad belgeden (59.1: altında 'Önceden: … · Geri al')",
      /Rezervasyonu düzenle/.test(f.bas || "") && f.tutar === "72.001" && f.ek === "5.000" && f.dep === "5.000" && f.ad === "Derya Kılınç" && /Önceden: .+Geri al/.test(f.once), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/525-bagli-duzenle-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 52.5 (2) elle girilmiş başka rezervasyon → isimli mesaj + "O rezervasyonu aç" / "Tarihleri düzelt" ----------
  {
    const p = await sayfa(b);
    await formAc(p);
    p.cevap = VS("2027-08-16", "2027-08-21");
    await oku(p);
    await p.click("#bd-tarihKullan"); await bekle(500);
    const s = await yazi(p, "#bd-tarihHata");
    kontrol("52.5 elle girilmiş kayıt: '16→17 Ağustos gecesi Ahmet Y. kalıyor (15–21 Ağustos).'", /16→17 Ağustos gecesi Ahmet Y\. kalıyor \(15–21 Ağustos\)\./.test(s) &&
      !!(await p.$("#bd-rezAc")) && !!(await p.$("#bd-tarihDuzelt")) && !/sabahı|akşamı/.test(s), s);
    await (await p.$("#bd-tarihHata")).scrollIntoViewIfNeeded(); await bekle(200);
    await p.screenshot({ path: KLAS + "/525-elle-cakisma-390.png" });
    await p.click("#bd-rezAc"); await bekle(900);
    const h = await yazi(p, ".overlay:not(.kapaniyor) .sheet h3");
    kontrol("'O rezervasyonu aç' Ahmet Yılmaz'ın rezervasyonunu açıyor", /Ahmet Yılmaz/.test(h), h);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- "Tarihleri düzelt": seçimi kendiliğinden değiştirmez, takvimde gösterir ----------
  {
    const p = await sayfa(b);
    await formAc(p);
    p.cevap = VS("2027-08-16", "2027-08-21");
    await oku(p);
    await p.click("#bd-tarihKullan"); await bekle(500);
    await p.click("#bd-tarihDuzelt"); await bekle(900);
    const d = await p.evaluate(() => ({ ay: document.getElementById("ayad").textContent, panel: !!document.querySelector(".overlay:not(.kapaniyor)"),
      parla: document.querySelectorAll("#grid .cell.yeniParla").length, bild: [...document.querySelectorAll(".bildirim")].map(x => x.textContent).join(" | ") }));
    kontrol("'Tarihleri düzelt': form kapandı, takvim Ağustos 2027'de, çakışan günler parlıyor, seçim yapılmadı", !d.panel && /Ağustos 2027/.test(d.ay) && d.parla >= 5 &&
      /Çakışan günleri takvimde gösterdik/.test(d.bild), JSON.stringify(d));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
