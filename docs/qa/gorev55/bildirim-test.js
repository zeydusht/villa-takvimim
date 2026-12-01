// Görev 55.1 — iPhone bildirimleri, uygulama tarafı (webkit). Sahte Capacitor PushNotifications; APNS_ACIK testte açılır
// (gerçek uygulamada Apple'da Push yeteneği + entitlement bağlanınca açılacak). Sunucu çağrıları (rpc) sahte; veritabanı yok.
// Kullanım: node docs/qa/gorev55/bildirim-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const TOKEN = "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

async function sayfa(b, acik = true) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace(/  var APNS_ACIK=(true|false);/, "  var APNS_ACIK=" + (acik ? "true" : "false") + "; window.__S=function(){ return S; };");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(() => {
    window.__P = { izin: "prompt", dinle: {}, kayit: 0, kaldir: 0, istek: 0 };
    const P = window.__P;
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() },
      PushNotifications: {
        addListener: (ad, f) => { P.dinle[ad] = f; return Promise.resolve({ remove() {} }); },
        checkPermissions: () => Promise.resolve({ receive: P.izin }),
        requestPermissions: () => { P.istek++; P.izin = "granted"; return Promise.resolve({ receive: "granted" }); },
        register: () => { P.kayit++; setTimeout(() => P.dinle.registration && P.dinle.registration({ value: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90" }), 50); return Promise.resolve(); },
        unregister: () => { P.kaldir++; return Promise.resolve(); } } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
  });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.rpc = [];
  await p.route("**/rest/v1/**", async r => {
    const u = r.request().url();
    if (/rpc\/cihaz_token/.test(u)) p.rpc.push({ ad: u.split("rpc/")[1], govde: JSON.parse(r.request().postData() || "{}") });
    r.fulfill({ status: 200, contentType: "application/json", body: "[]" }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  return p;
}
async function rezKaydet(p) {
  await p.click("#villalar button.kart >> nth=1"); await p.waitForSelector("#grid .cell"); await bekle(600);
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel/.test(x.className) && !/gradient/.test(x.getAttribute("style"))).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(300); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(600);
      await p.click("#spRez"); await bekle(1000); break; }
    await p.click("#next"); await bekle(400);
  }
  await p.fill("#f-guest", "Test Misafir"); await p.click("#f-kaydet"); await bekle(800);
}

(async () => {
  const b = await webkit.launch();
  // ---------- bayrak kapalıyken (bugünkü uygulama): bildirimle ilgili hiçbir şey görünmez ----------
  {
    const p = await sayfa(b, false);
    await rezKaydet(p); await bekle(3500);
    kontrol("APNS_ACIK=false: rezervasyondan sonra izin kartı yok, izin istenmedi", !(await p.$(".pushKart")) && (await p.evaluate(() => __P.istek)) === 0);
    await p.context().close();
  }
  // ---------- açılış: izin İSTENMEZ; ilk rezervasyondan sonra kart ----------
  const p = await sayfa(b, true);
  await bekle(1500);
  kontrol("ilk açılışta izin istenmedi, kart yok", (await p.evaluate(() => __P.istek)) === 0 && !(await p.$(".pushKart")));
  await rezKaydet(p);
  await p.waitForSelector(".overlay:not(.kapaniyor) .pushKart", { timeout: 8000 }).catch(() => {});
  await bekle(500);
  const kart = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .pushKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
  // Görev 58.2: metin değişti (kart kaydetle aynı anda; ayrıntı docs/qa/gorev58)
  kontrol("ilk rezervasyondan sonra kart: 'Rezervasyon yaklaşınca haber verelim mi?' [Evet, haber ver] [Şimdi değil]",
    /Rezervasyon yaklaşınca haber verelim mi\?/.test(kart) && /Evet, haber ver/.test(kart) && /Şimdi değil/.test(kart), kart);
  await p.screenshot({ path: KLAS + "/551-izin-karti-390.png" });
  await p.click("#push-ac"); await bekle(900);
  const P = await p.evaluate(() => __P);
  const kay = p.rpc.filter(x => x.ad === "cihaz_token_kaydet")[0];
  kontrol("'Evet, haber ver' → iOS izni, kayıt, token sunucuya (cihaz_token_kaydet: ios / production)", P.istek === 1 && P.kayit === 1 && kay &&
    kay.govde.p_token === TOKEN && kay.govde.p_platform === "ios" && kay.govde.p_ortam === "production", JSON.stringify(kay));
  // ---------- uygulama açıkken gelen bildirim: uygulamanın kartı ----------
  await p.evaluate(() => __P.dinle.pushNotificationReceived({ title: "Villa Zeytin", body: "16:00'da Ayşe Demir gelecek · 1 saat kaldı", data: {} }));
  await bekle(600);
  const bk = await p.evaluate(() => [...document.querySelectorAll(".bildirim.bkart")].map(x => x.textContent).join(" | "));
  kontrol("açıkken gelen bildirim uygulamanın bildirim kartında", /Villa Zeytin · 16:00'da Ayşe Demir gelecek/.test(bk), bk);
  await p.screenshot({ path: KLAS + "/552-acikken-bildirim-390.png", clip: { x: 0, y: 560, width: 390, height: 284 } });
  // ---------- bildirime dokununca rezervasyon açılır ----------
  const hedef = await p.evaluate(() => { const S = __S(), v = S.villalar[0], r = v.rez[0]; return { villa_id: v.id, rezervasyon_id: r.id, ad: r.guest }; });
  await p.evaluate(d => __P.dinle.pushNotificationActionPerformed({ actionId: "tap", notification: { data: d } }), hedef);
  await bekle(1200);
  const h3 = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .detayBas h3"); return e ? e.textContent : ""; });
  kontrol("bildirime dokununca ilgili rezervasyon açılıyor", h3 === hedef.ad, h3 + " / " + hedef.ad);
  await p.evaluate(() => document.querySelector(".overlay:not(.kapaniyor) .x").click()); await bekle(500);
  // ---------- Hesap → Bildirimler (uygulamada) ----------
  await p.evaluate(() => { __S().bulut = true; document.querySelector('#sekmeler [data-sekme="hesapEkran"]').click(); }); await bekle(900);
  const hs = await p.evaluate(() => { const g = document.getElementById("hsBildirimBolum"); return { gor: !g.classList.contains("hide"), on: document.getElementById("hs-bildirim").classList.contains("on"),
    not: document.getElementById("hs-bildirimNot").textContent }; });
  kontrol("Hesap → Bildirimler uygulamada görünüyor, açık ('bir sonraki sürümde' yazısı yok)", hs.gor && hs.on && /Açık/.test(hs.not) && !/sonraki sürüm/.test(hs.not), JSON.stringify(hs));
  await (await p.$("#hsBildirimBolum")).scrollIntoViewIfNeeded(); await bekle(300);
  await p.screenshot({ path: KLAS + "/553-hesap-bildirimler-390.png" });
  await p.click("#hs-bildirim"); await bekle(700);
  const kapa = await p.evaluate(() => ({ on: document.getElementById("hs-bildirim").classList.contains("on"), not: document.getElementById("hs-bildirimNot").textContent, kaldir: __P.kaldir }));
  kontrol("kapatınca token sunucudan silindi (cihaz_token_sil), anahtar kapalı", !kapa.on && /Kapalı/.test(kapa.not) && kapa.kaldir === 1 &&
    p.rpc.some(x => x.ad === "cihaz_token_sil" && x.govde.p_token === TOKEN), JSON.stringify(kapa));
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
