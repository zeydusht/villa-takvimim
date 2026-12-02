// Görev Demo2 ek — bilgisayarda açılış perdesi de telefon boyutlu sütunda (ortada 28rem), iki yan beyaz; telefonda tam ekran.
// Kareler: açılışın farklı anlarından ekran görüntüsü. Kullanım: node docs/qa/demo2/acilis-test.js <adres> <ekran klasörü>
const { webkit, chromium } = require("playwright-core");
const [ADRES, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const DEMO = ADRES.replace(/\/?$/, "/") + "?demo=1";

async function senaryo(tarayici, ad, cihaz) {
  const tel = cihaz === "telefon";
  const ctx = await tarayici.newContext(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }
    : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(), on = ad + " · " + cihaz + ": ";
  const hatalar = []; p.on("pageerror", e => hatalar.push(e.message));
  await p.goto(DEMO, { waitUntil: "commit" });
  const olc = () => p.evaluate(() => {
    const a = document.getElementById("acilis"); const w = document.querySelector(".wrap").getBoundingClientRect();
    const yan = getComputedStyle(document.documentElement).backgroundImage;
    if (!a) return { yok: true, wrapL: Math.round(w.left), wrapW: Math.round(w.width) };
    const r = a.getBoundingClientRect(), l = a.querySelector(".acLogo").getBoundingClientRect();
    return { l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), logoX: Math.round(l.left + l.width / 2), logoW: Math.round(l.width),
      wrapL: Math.round(w.left), wrapW: Math.round(w.width), yan };
  });
  let ilk = null, kare = 0;
  for (const t of [250, 900, 1500, 2100, 2600, 3200, 4500]) {
    await bekle(t - (kare ? [250, 900, 1500, 2100, 2600, 3200, 4500][kare - 1] : 0));
    const o = await olc().catch(() => null); if (o && !o.yok && !ilk) ilk = o;
    if (ad === "webkit") await p.screenshot({ path: KLAS + "/acilis-" + cihaz + "-" + (++kare) + ".png", scale: "css" }); else kare++;
  }
  const son = await olc();
  if (tel) kontrol(on + "telefonda perde tam ekran", ilk && ilk.l === 0 && ilk.w === 390, JSON.stringify(ilk));
  else kontrol(on + "bilgisayarda perde ortada, uygulama sütunuyla birebir aynı yer ve genişlikte (28rem); logo sütunun ortasında",
    ilk && ilk.w < 520 && Math.abs(ilk.l + ilk.w / 2 - 640) <= 1 && Math.abs(ilk.logoX - 640) <= 1 && ilk.logoW < 120 && ilk.w === son.wrapW && ilk.l === son.wrapL,
    JSON.stringify(ilk) + " · wrap " + son.wrapL + "/" + son.wrapW);
  kontrol(on + "açılış bitti, uygulama aynı yerde; sayfa hatası yok", son.yok && !hatalar.length, hatalar.join(" | "));
  await ctx.close();
}
(async () => {
  for (const [ad, t] of [["webkit", webkit], ["chromium", chromium]]) {
    const b = await t.launch().catch(e => ad === "chromium" ? t.launch({ channel: "msedge" }) : Promise.reject(e));
    for (const c of ["bilgisayar", "telefon"]) await senaryo(b, ad, c);
    await b.close();
  }
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
