// GÖREV DEMO — ?demo=1: giriş ekranı yok, 4 fotoğraflı örnek villa, dolu takvimler, "Demo" etiketi;
// gerçek localStorage'a dokunulmaz, sunucuya (Supabase) hiçbir istek gitmez, bildirim izni istenmez.
// Görev 65.1'den sonra: etiket yerine üstte sabit şerit ("Demo · örnek veriler, kaydedilmez" + "Demodan çık"),
// fotoğraflar uygulamanın içinde (img/demo/), dışarıya hiç istek yok; iPhone bildirim kartı "Demo'da kullanılamaz" der.
// webkit + chromium; telefon (390×844, dokunmatik) ve bilgisayar (1280×800).
// Kullanım: node docs/qa/demo/demo-test.js <adres> <ekran klasörü>
const { webkit, chromium } = require("playwright-core");
const [ADRES, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const DEMO = ADRES.replace(/\/?$/, "/") + "?demo=1";
// sayfanın kodunu çalıştırmadan aynı kökenin localStorage'ını okumak / yazmak için düz dosya
const DUZ = ADRES.replace(/\/?$/, "/") + "robots.txt";

async function senaryo(tarayici, ad, cihaz) {
  const tel = cihaz === "telefon";
  const ctx = await tarayici.newContext(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }
    : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  // bildirim izni istenirse sayılır (sayfanın kodlarından önce sarılır; demo.js'in kendi sarmalayıcısının altında kalır)
  await ctx.addInitScript(() => {
    window.__izin = 0;
    if (window.Notification && Notification.requestPermission) {
      const o = Notification.requestPermission.bind(Notification);
      Notification.requestPermission = function () { window.__izin++; return o.apply(null, arguments); };
    }
  });
  const p = await ctx.newPage();
  const hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) hatalar.push(e.message); });
  const istek = []; p.on("request", r => istek.push({ u: r.url(), t: r.resourceType() }));
  const on = ad + " · " + cihaz + ": ";

  // 1) bu tarayıcıda gerçek bir kullanıcının kayıtları var
  await p.goto(DUZ);
  await p.evaluate(() => {
    localStorage.setItem("villa-takvim-v2", JSON.stringify({ villalar: [{ id: "g", ad: "Gerçek Villa", color: "#0B5B57", rez: [] }] }));
    localStorage.setItem("villa-takvim-oturum", JSON.stringify({ access_token: "gercek-oturum" }));
    localStorage.setItem("vt-yazi", "buyuk");
  });
  const once = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));

  // 2) demo
  istek.length = 0;
  await p.goto(DEMO); await bekle(3500);
  const a = await p.evaluate(() => ({
    demo: !!window.VILLA_DEMO, giris: !document.getElementById("giris").classList.contains("hide"),
    villalar: [...document.querySelectorAll("#villalar button.kart")].map(k => ({ ad: (k.querySelector(".kAd,.vAd,h3,.ad") || k).textContent.trim().split("\n")[0],
      foto: /img\/demo\/[a-z]+-1(-k)?\.webp/.test(k.innerHTML + getComputedStyle(k.querySelector("[style*=background],img") || k).backgroundImage) })),
    yazi: document.documentElement.getAttribute("data-yazi") }));
  kontrol(on + "giriş ekranı yok, doğrudan Villalarım; 4 villa, hepsi fotoğraflı", a.demo && !a.giris && a.villalar.length === 4 && a.villalar.every(v => v.foto), JSON.stringify(a.villalar.map(v => v.foto)));
  // 65.1: yazı boyutu tercihi (vt-yazi) bilerek demoya taşınır; veriler taşınmaz
  kontrol(on + "gerçek kayıtlar demoya karışmadı (gerçek villa görünmüyor); yazı boyutu tercihi demoda da geçerli", !(await p.evaluate(() => document.body.innerText.includes("Gerçek Villa"))) && a.yazi === "buyuk", a.yazi);
  // 65.1: etiket yerine üstte sabit şerit; uygulama çubuğu şeridin altında başlar
  const et = await p.evaluate(() => { const e = document.getElementById("demoSerit"), r = e.getBoundingClientRect(), b = document.querySelector(".appBar").getBoundingClientRect();
    return { ust: r.top, alt: Math.round(r.bottom), bar: Math.round(b.top), metin: e.innerText.replace(/\s+/g, " ").trim(), cik: !!document.getElementById("demoCik"), eski: !!document.getElementById("demoEtiket") }; });
  kontrol(on + "üstte şerit 'Demo · örnek veriler, kaydedilmez' + 'Demodan çık'; uygulama çubuğuyla çakışmıyor",
    et.ust === 0 && et.metin === "Demo · örnek veriler, kaydedilmez Demodan çık" && et.cik && !et.eski && et.bar >= et.alt - 1, JSON.stringify(et));
  if (ad === "webkit") await p.screenshot({ path: KLAS + "/demo-1-villalar-" + cihaz + ".png" });

  // 3) villa ekranı: dolu takvim
  await p.click("#villalar button.kart >> nth=2"); await p.waitForSelector("#grid .cell"); await bekle(1200);
  const tk = await p.evaluate(() => { const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")];
    return { gun: c.length, dolu: c.filter(x => /full|gir|cik/.test(x.className) || /gradient/.test(x.getAttribute("style") || "")).length }; });
  kontrol(on + "villa takvimi dolu (ayın yarısından fazlası)", tk.dolu > tk.gun / 2, tk.dolu + "/" + tk.gun);
  if (ad === "webkit") await p.screenshot({ path: KLAS + "/demo-3-villa-" + cihaz + ".png" });
  if (ad === "webkit" && tel) {
    await p.evaluate(() => document.getElementById("grid").scrollIntoView({ block: "start" })); await bekle(400);
    await p.screenshot({ path: KLAS + "/demo-4-takvim-telefon.png" });
  }
  // 4) yeni rezervasyon kaydedilebiliyor (yalnız bellekte)
  let kayit = false;
  for (let i = 0; i < 6 && !kayit; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel|gir|cik/.test(x.className) && !/gradient/.test(x.getAttribute("style") || "")).map(x => x.dataset.k);
      for (let j = 0; j + 1 < c.length; j++) if (new Date(c[j + 1]) - new Date(c[j]) === 864e5) return [c[j], c[j + 1]]; return null; });
    if (g) {
      await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(350); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(600);
      await p.click("#spRez"); await bekle(900); await p.fill("#f-guest", "Demo Ziyaretçi"); await p.click("#f-kaydet"); await bekle(1200);
      kayit = await p.evaluate(() => JSON.parse(localStorage.getItem("villa-takvim-v2")).villalar.some(v => v.rez.some(r => r.guest === "Demo Ziyaretçi")));
    } else { await p.click("#next"); await bekle(500); }
  }
  kontrol(on + "demoda rezervasyon kaydedilebiliyor (bellekte), bildirim kartı / izni yok", kayit && !(await p.$(".pushKart")) && (await p.evaluate(() => window.__izin)) === 0);
  // 5) Takvim ve Hesap sekmeleri
  for (const [i, s] of [[1, "takvim"], [2, "hesap"]]) {
    await p.evaluate(i => document.querySelectorAll("#sekmeler button")[i].click(), i); await bekle(1300);
    if (ad === "webkit") await p.screenshot({ path: KLAS + "/demo-5-" + s + "-" + cihaz + ".png" });
  }
  kontrol(on + "Takvim ve Hesap sekmeleri açılıyor, sayfa hatası yok", !hatalar.length, hatalar.join(" | "));
  kontrol(on + "bildirim izni hiç istenmedi; Notification.requestPermission demoda pencere açmıyor ('default')",
    (await p.evaluate(() => window.__izin)) === 0 && (await p.evaluate(() => window.Notification ? Notification.requestPermission() : "default")) === "default" &&
    (await p.evaluate(() => window.__izin)) === 0);
  // 6) ağ: yalnız bu site (65.1: fotoğraflar da uygulamanın içinden); Supabase'e ve başka yere istek yok
  const dis = istek.filter(x => !x.u.startsWith(ADRES.replace(/\/$/, "")) && !x.u.startsWith("data:") && !x.u.startsWith("blob:"));
  const supa = istek.filter(x => /supabase/.test(x.u));
  kontrol(on + "sunucuya (Supabase) ve dışarıya hiç istek yok (fotoğraflar uygulamanın içinden)", !supa.length && !dis.length,
    supa.length + " supabase · dış: " + [...new Set(dis.map(x => x.t + " " + x.u.slice(0, 60)))].join(", "));
  const fetchKapali = await p.evaluate(() => fetch("https://qmfyqixilkvcvidigngt.supabase.co/rest/v1/villalar").then(() => "gitti", e => String(e.message)));
  kontrol(on + "elle denense de sunucuya fetch gitmiyor", /Demo/.test(fetchKapali), fetchKapali);
  // 7) yenileyince demo baştan
  await p.reload(); await bekle(3000);
  const yeni = await p.evaluate(() => JSON.parse(localStorage.getItem("villa-takvim-v2")).villalar.some(v => v.rez.some(r => r.guest === "Demo Ziyaretçi")));
  kontrol(on + "sayfa yenilenince demo baştan (eklenen rezervasyon yok)", !yeni);
  // 8) gerçek localStorage aynen duruyor
  await p.goto(DUZ);
  const sonra = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
  kontrol(on + "gerçek localStorage demodan önceki hâliyle birebir aynı", once === sonra, once === sonra ? "" : sonra.slice(0, 200));
  await ctx.close();
}

(async () => {
  for (const [ad, t] of [["webkit", webkit], ["chromium", chromium]]) {
    // chromium kurulu değilse bilgisayardaki Edge (Chromium tabanlı) kullanılır
    const b = await t.launch().catch(e => ad === "chromium" ? t.launch({ channel: "msedge" }) : Promise.reject(e));
    for (const c of ["telefon", "bilgisayar"]) await senaryo(b, ad, c);
    await b.close();
  }
  // uygulama içinde (sahte Capacitor) ?demo=1: bildirim izni istenmez (65.1: kart çıkarsa "Evet" → "Demo'da kullanılamaz")
  {
    const b = await webkit.launch();
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await ctx.addInitScript(() => {
      window.__push = 0;
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
        Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() },
        PushNotifications: { addListener: () => Promise.resolve({ remove() {} }), checkPermissions: () => Promise.resolve({ receive: "prompt" }),
          requestPermissions: () => { window.__push++; return Promise.resolve({ receive: "granted" }); }, register: () => Promise.resolve() } } };
    });
    const p = await ctx.newPage();
    await p.goto(DEMO); await bekle(3000);
    await p.click("#villalar button.kart >> nth=0"); await p.waitForSelector("#grid .cell"); await bekle(800);
    for (let i = 0; i < 6; i++) {
      const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
        const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel|gir|cik/.test(x.className) && !/gradient/.test(x.getAttribute("style") || "")).map(x => x.dataset.k);
        for (let j = 0; j + 1 < c.length; j++) if (new Date(c[j + 1]) - new Date(c[j]) === 864e5) return [c[j], c[j + 1]]; return null; });
      if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(350); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(600);
        await p.click("#spRez"); await bekle(900); await p.fill("#f-guest", "Demo"); await p.click("#f-kaydet"); await bekle(1200); break; }
      await p.click("#next"); await bekle(500);
    }
    if (await p.$(".pushKart")) { await p.click("#push-ac"); await bekle(900); }
    const dy = await p.evaluate(() => { const o = document.querySelector(".overlay.demoYok:not(.kapaniyor)"); return o ? o.innerText.replace(/\s+/g, " ") : ""; });
    kontrol("uygulama içinde ?demo=1: rezervasyondan sonra izin penceresi yok; bildirim kartında 'Evet' → 'Demo'da kullanılamaz'",
      (await p.evaluate(() => window.__push)) === 0 && (!dy || /Demo'da kullanılamaz/.test(dy)), dy.slice(0, 80));
    await b.close();
  }
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
