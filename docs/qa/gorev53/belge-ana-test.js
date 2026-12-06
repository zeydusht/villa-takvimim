// Görev 53 — ana ekrandan "Belgeden rezervasyon ekle": villa ve tarihleri belge bulur, onay kartı, form (webkit).
// Sunucu (rezervasyon-oku) sahte: cevap testte verilir. Veri "Geri yükle" ile; dış takvim bloğu sayfadaki DT'ye yazılır.
// (a) iCal bloğu eşleşen belge, (b) yalnız villa adı eşleşen belge, (c) hiç eşleşmeyen belge. Veritabanına dokunulmaz.
// Kullanım: node docs/qa/gorev53/belge-ana-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const LAVANTA = "6bd5ea51-aaa8-4f4d-8e96-52042b940854";
const VS = ek => ({ misafir_adi: "Derya Kılınç", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: "2027-07-16", cikis_tarihi: "2027-07-21", giris_saati: "16:00", toplam_tutar: 77001, para_birimi: "TRY", alinan_odeme: null,
  kalan_odeme: 61913, kalan_odeme_tarihi: "2027-07-16", kaynak: "villasepeti", rezervasyon_kodu: "VS4K7P2Q", not: null,
  villa_adi: "Villa Mersin Çiçeği", gece: 5, gecelik_fiyat: 14400.2, konaklama_tutari: 72001, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 5000 }],
  depozito: 5000, platformdan_gelecek: 15088, yil_yazili: true, emin_olunmayanlar: [], ...ek });

async function sayfa(b, blok) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__DT=function(){ return DT; }; window.__S=function(){ return S; }; var BELGE={ is:null,");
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
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  if (blok) await p.evaluate(id => { const DT = __DT();
    DT.durum[id] = [{ id: "t-vs", kaynak: "villasepeti", ad: "Villasepeti", aktif: true, son_basari: null, hata_sayisi: 0 }];
    DT.bloklar[id] = [{ id: "b-vs", takvim: "t-vs", bas: "2027-07-16", bit: "2027-07-21", tur: "rezervasyon" }]; }, LAVANTA);
  return p;
}
// Villalar ekranındaki düğmeyle belgeyi okut
async function okut(p, cevap) {
  p.cevap = cevap;
  await p.evaluate(() => { const b = document.querySelector("#anaBelgeYer .belgeGiris"); if (b) b.click(); });
  await bekle(800);
  await p.click('[data-bd="metin"]'); await bekle(200);
  await p.fill("#bd-metin", fs.readFileSync(path.join(__dirname, "../gorev49/ornekler/villasepeti-form.txt"), "utf8").replace("VİLLA SEPETİ", "VS (test: Görev 63 telefonda okumasın, sahte sunucu okusun)"));
  await p.click("#bd-oku"); await bekle(1300);
}
const metin = (p, s) => p.evaluate(s => { const l = document.querySelectorAll(".overlay:not(.kapaniyor) " + s); const e = l[l.length - 1]; return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, s);

(async () => {
  const b = await webkit.launch();
  // ---------- giriş noktaları ----------
  {
    const p = await sayfa(b, false);
    // oturum test için sonradan verildiğinden ekran bir kez yeniden çizilir (sekme değişimi)
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1] && t[1].click(); }); await bekle(500);
    const aj = await p.evaluate(() => !!document.querySelector("#ajBelgeYer .belgeGiris"));
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[0] && t[0].click(); }); await bekle(500);
    const ana = await p.evaluate(() => { const e = document.querySelector("#anaBelgeYer .belgeGiris"); return e && e.innerText.replace(/\s+/g, " "); });
    // 58.4: Takvim sekmesindeki düğme kaldırıldı (yalnız Villalar'da)
    kontrol("53.1 Villalar ekranında 'Belgeden rezervasyon ekle' (alt yazıyla); 58.4: Takvim sekmesinde YOK", /Belgeden rezervasyon ekle PDF, ekran görüntüsü ya da mesaj/.test(ana || "") && !aj, ana);
    await p.screenshot({ path: KLAS + "/531-villalar-dugme-390.png" });
    await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(800);
    const menu = await p.evaluate(() => [...document.querySelectorAll(".overlay:not(.kapaniyor) [data-bd]")].filter(x => x.offsetParent).map(x => x.dataset.bd).join(","));
    kontrol("53.1 / 56.1 dokununca belge seçenekleri açık (sitede de dört seçenek)", menu === "kamera,galeri,dosya,metin", menu);
    // bakıcı: düğme görünmez
    await p.evaluate(() => { const S = __S(); S.bulut = true; S.villalar.forEach(v => v.rol = "bakici"); }); await p.evaluate(() => document.querySelector(".overlay .x").click()); await bekle(500);
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); }); await bekle(400);
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[0].click(); }); await bekle(400);
    kontrol("53.1 bakıcı hesabında düğme yok", !(await p.$("#anaBelgeYer .belgeGiris")) && !(await p.$("#ajBelgeYer .belgeGiris")));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (a) iCal bloğu eşleşen belge ----------
  {
    const p = await sayfa(b, true);
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); t[0].click(); }); await bekle(500);
    await okut(p, VS({ villa_adi: "Başka Bir Ad" }));
    const k = await metin(p, ".bgKart");
    kontrol("(a) onay kartı: Villa Lavanta · 16–21 Temmuz 2027 · 5 gece; neden: Villasepeti'nden gelen dolu günlerle birebir",
      /Villa Lavanta/.test(k) && /16–21 Temmuz 2027 · 5 gece/.test(k) && /Villasepeti'nden gelen dolu günlerle birebir uyuyor/.test(k), k);
    kontrol("(a) özet: misafir, kişi, toplam, girişte alınacak, kaynak", /Derya Kılınç/.test(k) && /2 kişi/.test(k) && /77\.001/.test(k) && /61\.913/.test(k) && /Villasepeti/.test(k), k);
    await p.screenshot({ path: KLAS + "/53a-onay-ical-390.png" });
    await p.click("#bg-evet"); await bekle(1600);
    const f = await p.evaluate(() => ({ ad: (document.getElementById("f-guest") || {}).value, kilit: !!document.getElementById("f-tarihKilit"),
      tarih: (document.getElementById("f-tarihYazi") || {}).textContent, ucret: (document.getElementById("f-ucret") || {}).textContent }));
    kontrol("(a) 'Evet, doldur' → bloğun 'bilgileri ona ekle' formu (tarihler kilitli), belgeyle dolu; kayıt yok", f.ad === "Derya Kılınç" && f.kilit && /16 Tem/.test(f.tarih || "") && /72\.001/.test(f.ucret || ""), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/53a-form-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (b) yalnız villa adı eşleşen belge ----------
  {
    const p = await sayfa(b, false);
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); t[0].click(); }); await bekle(500);
    await okut(p, VS({ villa_adi: "VİLLA DENİZ", giris_tarihi: "2027-07-02", cikis_tarihi: "2027-07-07", kalan_odeme_tarihi: "2027-07-02", emin_olunmayanlar: ["toplam_tutar"] }));
    const k = await metin(p, ".bgKart");
    kontrol("(b) onay kartı: Villa Deniz; neden: Belgede 'VİLLA DENİZ' yazıyor; emin olunmayan amber", /Villa Deniz/.test(k) && /Belgede 'VİLLA DENİZ' yazıyor/.test(k) &&
      !!(await p.$(".overlay:not(.kapaniyor) .bgOzet .belgeKontrol")), k);
    await p.screenshot({ path: KLAS + "/53b-onay-ad-390.png" });
    await p.click("#bg-evet"); await bekle(1600);
    const f = await p.evaluate(() => ({ ad: (document.getElementById("f-guest") || {}).value, tarih: (document.getElementById("f-tarihYazi") || {}).textContent,
      baslik: (document.querySelector(".overlay:not(.kapaniyor) .sheet h2") || {}).textContent, villa: document.querySelector(".vbAd") && document.querySelector(".vbAd").textContent }));
    kontrol("(b) 'Evet, doldur' → yeni rezervasyon formu, tarihler belgeden (2 → 7 Temmuz), belgeyle dolu; villa ekranı Villa Deniz",
      /Yeni rezervasyon/.test(f.baslik || "") && f.ad === "Derya Kılınç" && /2 Tem.*7 Tem/.test(f.tarih || "") && /Villa Deniz/.test(f.villa || ""), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/53b-form-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (c) hiç eşleşmeyen belge → "Hangi villa?" → seçilen villanın takvimi, belge tarihleri seçili ----------
  {
    const p = await sayfa(b, false);
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); t[0].click(); }); await bekle(500);
    await okut(p, VS({ villa_adi: "Villa Mersin Çiçeği", giris_tarihi: "2027-06-10", cikis_tarihi: "2027-06-13", kalan_odeme_tarihi: "2027-06-10", gece: 3 }));
    const h = await metin(p, ".sheet");
    kontrol("(c) eşleşme yok → 'Hangi villa?' listesi (belgedeki ad yazıyor)", /Hangi villa\?/.test(h) && /Mersin Çiçeği/.test(h) && (await p.$$(".bgVillaSec")).length === 3, h.slice(0, 120));
    await p.screenshot({ path: KLAS + "/53c-hangi-villa-390.png" });
    await p.click(".bgVillaSec >> nth=2"); await bekle(1200);
    const t = await p.evaluate(() => ({ ay: document.getElementById("ayad").textContent, sp: (document.querySelector("#secPanel .spBas") || {}).textContent,
      villa: document.querySelector(".vbAd") && document.querySelector(".vbAd").textContent, panel: !!document.querySelector(".overlay:not(.kapaniyor)") }));
    kontrol("(c) villa seçilince takvimi açılıyor, belge tarihleri seçili (10 → 13 Haziran)", /Haziran 2027/.test(t.ay) && /10 → 13 Haziran · 3 gece/.test(t.sp || "") && !t.panel, JSON.stringify(t));
    await p.screenshot({ path: KLAS + "/53c-takvim-390.png" });
    await p.click("#spRez"); await bekle(1400);
    const f = await p.evaluate(() => ({ ad: (document.getElementById("f-guest") || {}).value, ucret: (document.getElementById("f-ucret") || {}).textContent }));
    kontrol("(c) 'Rezervasyon' → form belgeyle dolu açılıyor", f.ad === "Derya Kılınç" && /72\.001/.test(f.ucret || ""), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/53c-form-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
