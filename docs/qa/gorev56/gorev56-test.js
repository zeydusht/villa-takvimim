// Görev 56 — (56.1) "Belgeden doldur" seçenekleri hep açık, her biri doğrudan; (56.2) çıkan misafirin depozitosu villa sayfasında.
// webkit; uygulama için sahte Capacitor (Camera, PushNotifications, Haptics). Sunucu (rezervasyon-oku, rest) sahte; veritabanı yok.
// Kullanım: node docs/qa/gorev56/gorev56-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), os = require("os"), path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// ---- tarihler Türkiye saatine göre ----
const gun = n => new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const gunAy = k => { const d = new Date(k + "T00:00:00"); return d.getDate() + " " + AY[d.getMonth()]; };
const ZEYTIN = "5dd0d3c6-294a-4741-b83b-0386644a8957", LAVANTA = "6bd5ea51-aaa8-4f4d-8e96-52042b940854", DENIZ = "db1ad48e-fcd9-4294-8e26-bec6ec102483";
// Villa Deniz: Selin (6 gün önce çıktı, 3.000 ₺ elde), Ahmet (dün çıktı, 5.000 ₺ elde), 35 gün önce çıkan (gösterilmez).
// Villa Lavanta: Kerem bugün çıkış, "çıktı" onayı verilmiş (2.000 ₺ elde).
const demo = JSON.parse(fs.readFileSync(DEMO, "utf8"));
const rez = (id, a, b, ad, tutar, odenen, dep, ek) => Object.assign({ id, start: a, end: b, guest: ad, phone: "", people: "2", note: "", tutar, ekUcret: 0,
  odemeler: [{ id: id + "-o", tarih: a, tutar: odenen, not: "" }], odenen, depozito: { tutar: dep }, color: "#3C4E8C" }, ek || {});
const vD = demo.villalar.find(v => v.id === DENIZ), vL = demo.villalar.find(v => v.id === LAVANTA);
vD.rez.push(rez("g56-selin", gun(-9), gun(-6), "Selin Kara", 15000, 18000, 3000));
vD.rez.push(rez("g56-ahmet", gun(-4), gun(-1), "Ahmet Yılmaz", 20000, 25000, 5000));
vD.rez.push(rez("g56-eski", gun(-40), gun(-35), "Eski Misafir", 10000, 12000, 2000));
vL.rez.push(rez("g56-kerem", gun(-2), gun(0), "Kerem Aksoy", 12000, 14000, 2000, { cikisOnay: new Date(Date.now() - 36e5).toISOString() }));
const DEMO2 = path.join(os.tmpdir(), "vt-g56-demo.json"); fs.writeFileSync(DEMO2, JSON.stringify(demo));

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.gen || 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace(/  var APNS_ACIK=(true|false);/, "  var APNS_ACIK=" + (o.native ? "true" : "false") + "; window.__S=function(){ return S; }; window.__dep=function(v){ return depBekleyenler(v); };");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(([native, onayli, yazi]) => {
    window.__K = { foto: [], izin: "granted", dinle: {} };
    if (native) {
      const K = window.__K;
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
        Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() },
        Camera: { getPhoto: o => { K.foto.push(o.source); return Promise.reject(new Error("User cancelled photos app")); } },
        PushNotifications: {
          addListener: (ad, f) => { K.dinle[ad] = f; return Promise.resolve({ remove() {} }); },
          checkPermissions: () => Promise.resolve({ receive: "granted" }), requestPermissions: () => Promise.resolve({ receive: "granted" }),
          register: () => Promise.resolve(), unregister: () => Promise.resolve() } } };
    }
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    if (onayli) localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-bulut", "evet");
    if (yazi) localStorage.setItem("vt-yazi", yazi);
  }, [!!o.native, !!o.onayli, o.yazi || null]);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.secici = 0; p.on("filechooser", () => { p.secici++; });
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    await bekle(1500);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: { misafir_adi: null }, model: "claude-sonnet-5-5" }) }).catch(() => {});
  });
  await p.route("**/rest/v1/**", r => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }).catch(() => {}));
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO2); await p.waitForSelector("#villalar button.kart"); await bekle(700);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  // oturum sonradan verildiğinden ekran bir kez yeniden çizilir (sekme değişimi)
  await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); }); await bekle(400);
  await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[0].click(); }); await bekle(500);
  return p;
}
const metin = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, s);
const gorunur = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null && !e.closest(".hide"); }, s);
const overlay = p => p.evaluate(() => [...document.querySelectorAll(".overlay:not(.kapaniyor)")].length);
async function secenekSecici(p, tur) {
  const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 3000 }), p.click('[data-bd="' + tur + '"]')]);
  return fc.element().evaluate(e => ({ accept: e.accept, capture: e.getAttribute("capture") }));
}
async function formAc(p) {
  await p.click('#villalar button.kart[data-id="' + ZEYTIN + '"]'); await p.waitForSelector("#grid .cell"); await bekle(700);
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel/.test(x.className) && !/gradient/.test(x.getAttribute("style"))).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      await p.click("#spRez"); await bekle(1000); return; }
    await p.click("#next"); await bekle(500);
  }
}
const SECENEK = "Fotoğraf çek|Galeriden seç|Dosya (PDF)|Metni yapıştır";
const yapi = p => p.evaluate(() => ({
  bas: document.getElementById("bd-bas") && document.getElementById("bd-bas").tagName, eskiDugme: !!document.getElementById("bd-ac"),
  aria: !!document.querySelector("#bd [aria-expanded]"), sec: [...document.querySelectorAll("#bd-sec [data-bd]")].filter(x => x.offsetParent).map(x => x.textContent.trim()).join("|") }));

(async () => {
  const b = await webkit.launch();
  // ================= 56.1 WEB (tarayıcı) =================
  {
    const p = await sayfa(b);
    await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(800);
    let y = await yapi(p);
    kontrol("web: başlık yalnız başlık (dokunulmaz, ok / aria-expanded yok), dört seçenek hep açık", y.bas === "DIV" && !y.eskiDugme && !y.aria && y.sec === SECENEK, JSON.stringify(y));
    // Görev 63 / 64.1: belge seçerken onay sorulmaz (telefonda okunur); Anthropic onayı yalnız belge buluta gidecekken (docs/qa/gorev64/belge-onay-test.js)
    kontrol("web: pencere açılınca onay sorulmadı", !(await p.$(".belgeOnayKatman")));
    await p.screenshot({ path: KLAS + "/561-belge-web-390.png" });
    const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 3000 }).catch(() => null), p.click('[data-bd="galeri"]')]);
    const onay = !!(await p.$(".belgeOnayKatman"));
    const g = fc && await fc.element().evaluate(e => ({ accept: e.accept, capture: e.getAttribute("capture") }));
    kontrol("web: Galeriden seç → galeri ilk dokunuşta açıldı (onay yok), accept image/*", !onay && g && g.accept === "image/*" && !g.capture, JSON.stringify(g));
    const k = await secenekSecici(p, "kamera");
    kontrol("web: Fotoğraf çek → kamera doğrudan (capture=environment, image/*)", k.accept === "image/*" && k.capture === "environment", JSON.stringify(k));
    const d = await secenekSecici(p, "dosya");
    kontrol("web: Dosya (PDF) → yalnız PDF (application/pdf)", d.accept === "application/pdf" && !d.capture, JSON.stringify(d));
    await p.click('[data-bd="metin"]'); await bekle(200);
    kontrol("web: Metni yapıştır → metin alanı", await gorunur(p, "#bd-metin"));
    await p.fill("#bd-metin", "Merhaba, 12-15 Ağustos 4 kişi"); await p.click("#bd-oku"); await bekle(350);
    const ok = await p.evaluate(() => ({ pasif: document.getElementById("bd-sec").classList.contains("bdPasif"),
      kapali: [...document.querySelectorAll("#bd-sec button")].every(x => x.disabled), gor: document.getElementById("bd-sec").offsetParent !== null,
      iptal: !document.getElementById("bd-yukle").classList.contains("hide") && document.getElementById("bd-iptal").offsetParent !== null }));
    kontrol("okunurken seçenekler yerinde, soluk ve dokunulmaz; İptal görünür", ok.pasif && ok.kapali && ok.gor && ok.iptal, JSON.stringify(ok));
    await p.screenshot({ path: KLAS + "/562-okunurken-390.png" });
    await p.click("#bd-iptal"); await bekle(300);
    kontrol("İptal → seçenekler yeniden dokunulur", await p.evaluate(() => !document.getElementById("bd-sec").classList.contains("bdPasif") && [...document.querySelectorAll("#bd-sec button")].every(x => !x.disabled)));
    kontrol("web: sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 56.1 UYGULAMA (sahte Capacitor) =================
  {
    const p = await sayfa(b, { native: true, onayli: true });
    await formAc(p);
    let y = await yapi(p);
    kontrol("uygulama, yeni rezervasyon formu: başlık dokunulmaz, dört seçenek hep açık", y.bas === "DIV" && !y.eskiDugme && !y.aria && y.sec === SECENEK, JSON.stringify(y));
    await p.evaluate(() => document.getElementById("bd").scrollIntoView({ block: "start" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/563-belge-uygulama-form-390.png" });
    const s0 = p.secici;
    await p.click('[data-bd="galeri"]'); await bekle(300);
    await p.click('[data-bd="kamera"]'); await bekle(300);
    const K = await p.evaluate(() => __K.foto);
    kontrol("uygulama: Galeriden seç → Capacitor Camera PHOTOS, Fotoğraf çek → CAMERA; dosya seçici / iPhone menüsü açılmadı",
      K.join(",") === "PHOTOS,CAMERA" && p.secici === s0, K.join(",") + " seçici:" + (p.secici - s0));
    kontrol("uygulama: vazgeçince (iptal) sessiz, hata yazısı yok", !(await metin(p, "#bd-sonuc")));
    const d = await secenekSecici(p, "dosya");
    kontrol("uygulama: Dosya (PDF) → yalnız PDF kabul eden seçici (görüntü türü yok → iOS menüsüz Dosyalar)", d.accept === "application/pdf" && !d.capture, JSON.stringify(d));
    kontrol("uygulama: sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 56.2 DEPOZİTO KARTI =================
  {
    const p = await sayfa(b, { native: true, onayli: true });
    const et = await p.evaluate(() => [...document.querySelectorAll("#villalar button.kart")].map(k => k.dataset.id + ":" + (k.querySelector(".depEt") ? k.querySelector(".depEt").textContent : "")));
    kontrol("Villalar: Deniz ve Lavanta kartında 'Depozito sorulmadı', Zeytin'de yok",
      et.includes(DENIZ + ":Depozito sorulmadı") && et.includes(LAVANTA + ":Depozito sorulmadı") && et.includes(ZEYTIN + ":"), et.join(" | "));
    await p.screenshot({ path: KLAS + "/564-villalar-etiket-390.png" });
    // yetki: bakıcıya ve 30 günden eskiye kart yok
    const yt = await p.evaluate(id => { const S = __S(), v = S.villalar.find(x => x.id === id), eskiB = S.bulut, eskiR = v.rol;
      const once = __dep(v).map(r => r.id); S.bulut = true; v.rol = "bakici"; const bak = __dep(v).length; S.bulut = eskiB; v.rol = eskiR; return { once, bak }; }, DENIZ);
    kontrol("yalnız son 30 gün, en eskisi önce; bakıcı hesabına kart yok", yt.once.join(",") === "g56-selin,g56-ahmet" && yt.bak === 0, JSON.stringify(yt));
    // bildirime dokunma (11:00 "çıkış yaptı"): villa sayfası, kart; rezervasyon penceresi açılmaz
    await p.evaluate(d => window.dispatchEvent(new CustomEvent("vt-push-dokundu", { detail: d })), { villa_id: DENIZ, rezervasyon_id: "g56-ahmet" });
    await bekle(1800);
    kontrol("bildirime dokununca villa sayfası açılır, depozito kartı görünür, rezervasyon penceresi açılmaz",
      (await gorunur(p, "#depBekYer .depBek")) && (await overlay(p)) === 0 && await p.evaluate(() => !document.getElementById("takvim").classList.contains("hide")));
    const kart = await p.evaluate(() => { const k = document.querySelector("#depBekYer .depBek"), s = document.getElementById("siradaki");
      return { bas: k.querySelector(".dbBas").textContent, say: (k.querySelector(".dbSay") || {}).textContent || "", met: k.querySelector(".dbMetin").textContent,
        btn: [...k.querySelectorAll(".dbBtn button")].map(x => x.textContent.trim()).join("|"),
        // Demo2: Sıradaki kartı en üstte, depozito kartı hemen altında
        ustte: s.getBoundingClientRect().bottom <= k.getBoundingClientRect().top + 1 && !!(s.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
    kontrol("kart Sıradaki'nin hemen altında: 'Selin K. çıktı (" + gunAy(gun(-6)) + ")' · 1/2 · 'Depozito 3.000 ₺ sizde. İade ettiniz mi?' · 3 düğme",
      kart.bas === "Selin K. çıktı (" + gunAy(gun(-6)) + ")" && kart.say === "1/2" && /^Depozito 3\.000\s₺ sizde\. İade ettiniz mi\?$/.test(kart.met) &&
      kart.btn === "İade ettim|Bir kısmını kestim|Hiç iade etmedim" && kart.ustte, JSON.stringify(kart));
    await p.evaluate(() => window.scrollTo(0, 0)); await bekle(300);
    await p.screenshot({ path: KLAS + "/565-depozito-kart-390.png" });
    // İade ettim → tek dokunuş
    await p.click('#depBekYer [data-db="iade"]'); await bekle(700);
    const s1 = await p.evaluate(() => ({ d: __S().villalar.find(v => v.id === "db1ad48e-fcd9-4294-8e26-bec6ec102483").rez.find(r => r.id === "g56-selin").depIade,
      bk: [...document.querySelectorAll(".bildirim.bkart")].map(x => x.className + ":" + x.textContent).join(" | ") }));
    kontrol("'İade ettim' tek dokunuş: kaydedildi (durum iade), başarı bildirimi, pencere açılmadı",
      s1.d && s1.d.durum === "iade" && s1.d.kesilen === 0 && /basari/.test(s1.bk) && /Depozito iadesi kaydedildi/.test(s1.bk) && (await overlay(p)) === 0, JSON.stringify(s1));
    const k2 = await p.evaluate(() => { const k = document.querySelector("#depBekYer .depBek"); return k ? { bas: k.querySelector(".dbBas").textContent, say: !!k.querySelector(".dbSay"), met: k.querySelector(".dbMetin").textContent } : null; });
    kontrol("sıradaki bekleyen geldi: 'Ahmet Y. çıktı (" + gunAy(gun(-1)) + ")', 5.000 ₺, sayaç yok", k2 && k2.bas === "Ahmet Y. çıktı (" + gunAy(gun(-1)) + ")" && !k2.say && /5\.000/.test(k2.met), JSON.stringify(k2));
    // Bir kısmını kestim 3.000 → kartın içinde
    await p.click('#depBekYer [data-db="kes"]'); await bekle(400);
    kontrol("'Bir kısmını kestim' → tutar ve not alanı kartın içinde; pencere açılmadı", (await gorunur(p, "#depBekYer .dbTutar")) && (await gorunur(p, "#depBekYer .dbNot")) && (await overlay(p)) === 0);
    await p.fill("#depBekYer .dbTutar", "3000"); await p.fill("#depBekYer .dbNot", "kırık bardak");
    await p.evaluate(() => document.querySelector("#depBekYer .depBek").scrollIntoView({ block: "center" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/566-kesinti-390.png" });
    await p.click('#depBekYer [data-db="kaydet"]'); await bekle(700);
    const s2 = await p.evaluate(() => __S().villalar.find(v => v.id === "db1ad48e-fcd9-4294-8e26-bec6ec102483").rez.find(r => r.id === "g56-ahmet").depIade);
    kontrol("kesinti kaydedildi (kesildi, 3.000, not), kart kalktı", s2 && s2.durum === "kesildi" && s2.kesilen === 3000 && s2.not === "kırık bardak" && !(await p.$("#depBekYer .depBek")), JSON.stringify(s2));
    await p.click('#sekmeler [data-sekme="ana"]'); await bekle(800);
    kontrol("Villalar: Deniz'in etiketi kalktı", await p.evaluate(id => !document.querySelector('#villalar button.kart[data-id="' + id + '"] .depEt'), DENIZ));
    // Takvim → Ajanda: "Depozito iadesi" → aynı kart; Hiç iade etmedim
    await p.click('#sekmeler [data-sekme="ajanda"]'); await bekle(900);
    const ai = await p.evaluate(() => { const l = [...document.querySelectorAll("#ajandaListe .ajKart")].filter(x => /Kerem Aksoy/.test(x.textContent) && x.querySelector(".ajDepEt")); return l.length; });
    kontrol("Ajanda: Kerem'in satırında 'Depozito iadesi' etiketi", ai === 1);
    await p.evaluate(() => [...document.querySelectorAll("#ajandaListe .ajKart")].find(x => /Kerem Aksoy/.test(x.textContent) && x.querySelector(".ajDepEt")).click()); await bekle(900);
    const pk = await p.evaluate(() => { const o = document.querySelector(".overlay:not(.kapaniyor)"); return o ? { kart: !!o.querySelector(".depBek"), bas: (o.querySelector(".dbBas") || {}).textContent, detay: !!o.querySelector(".detayBas") } : null; });
    kontrol("dokununca aynı kart açılıyor (rezervasyon penceresi değil)", pk && pk.kart && /^Kerem A\. çıktı/.test(pk.bas) && !pk.detay, JSON.stringify(pk));
    await p.screenshot({ path: KLAS + "/567-ajanda-kart-390.png" });
    await p.click('.overlay:not(.kapaniyor) [data-db="yok"]'); await bekle(900);
    const s3 = await p.evaluate(() => __S().villalar.find(v => v.id === "6bd5ea51-aaa8-4f4d-8e96-52042b940854").rez.find(r => r.id === "g56-kerem").depIade);
    kontrol("'Hiç iade etmedim' tek dokunuş: kaydedildi (tutuldu, 2.000), pencere kapandı, etiket kalktı",
      s3 && s3.durum === "tutuldu" && s3.kesilen === 2000 && (await overlay(p)) === 0 &&
      await p.evaluate(() => ![...document.querySelectorAll("#ajandaListe .ajKart")].some(x => /Kerem Aksoy/.test(x.textContent) && x.querySelector(".ajDepEt"))), JSON.stringify(s3));
    kontrol("depozito sayfası: sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 56.2 büyük yazı ve 320 =================
  for (const [yazi, gen, ad] of [["buyuk", 390, "568-depozito-buyuk-390"], ["cokbuyuk", 320, "569-depozito-cokbuyuk-320"]]) {
    const p = await sayfa(b, { onayli: true, yazi, gen });
    await p.click('#villalar button.kart[data-id="' + DENIZ + '"]'); await p.waitForSelector("#depBekYer .depBek"); await bekle(600);
    await p.click('#depBekYer [data-db="kes"]'); await bekle(300);
    const tasan = await p.evaluate(() => { const k = document.querySelector("#depBekYer .depBek");
      return [k, ...k.querySelectorAll("button, input, .dbBas, .dbMetin")].filter(x => x.offsetParent && (x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > innerWidth + 0.5)).map(x => x.className || x.tagName); });
    kontrol(yazi + " yazı, " + gen + " px: kartta taşma yok", !tasan.length, tasan.join(", "));
    await p.evaluate(() => document.querySelector("#depBekYer .depBek").scrollIntoView({ block: "center" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/" + ad + ".png" });
    kontrol(yazi + ": sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
