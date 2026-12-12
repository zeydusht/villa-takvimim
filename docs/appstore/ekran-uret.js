// Görev 66.1 — App Store ekran görüntüleri (6,9" iPhone, 1320 × 2868), TR ve EN, 6 ekran.
// Veri: giriş ekranındaki "Demo'yu gez" demosu (uygulamaya gömülü villa fotoğrafları, uydurma kişiler). Sunucuya hiçbir istek gitmez:
// www klasörü bu betiğin içindeki küçük sunucuyla 127.0.0.1'de sunulur, başka her adres kesilir.
// Demo şeridi ("Demo · örnek veriler") görüntüde gizlenir; uygulamanın geri kalanı olduğu gibi.
// Kullanım: NODE_PATH=<playwright-core'un kurulu olduğu node_modules> node docs/appstore/ekran-uret.js [çıktı klasörü]
const { chromium } = require("playwright-core");
const http = require("http"), fs = require("fs"), path = require("path");

const KOK = path.join(__dirname, "../../www");
const CIKTI = process.argv[2] || path.join(__dirname, "../appstore-ekranlar");
const bekle = ms => new Promise(r => setTimeout(r, ms));
// ekrandaki fotoğraflar yüklenene kadar (en çok 5 sn; tembel yüklenen, ekran dışındakiler beklenmez)
const fotoBekle = x => x.evaluate(() => Promise.race([new Promise(r => setTimeout(r, 5000)),
  Promise.all([...document.images].filter(i => { const b = i.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; })
    .map(i => i.complete ? 0 : new Promise(r => i.addEventListener("load", r) || i.addEventListener("error", r))))]));

const BASLIK = {
  tr: ["Bütün villalarınız tek ekranda", "Dolu ve boş günleri bir bakışta görün", "Hangi villanız boş, saniyeler içinde bulun",
    "Kapora, kalan ödeme ve depozito tek yerde", "Misafirlerinize şık bir villa sayfası gönderin", "Gelir ve giderleriniz her ay önünüzde"],
  en: ["All your villas on one screen", "See booked and free days at a glance", "Find which villa is free in seconds",
    "Deposits, balances and damage deposits in one place", "Send guests a beautiful villa page", "Your income and expenses, month by month"],
};

const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mjs": "text/javascript", ".wasm": "application/wasm" };
function sunucu() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(KOK, p);
      if (!f.startsWith(KOK) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "Content-Type": TUR[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(0, "127.0.0.1", () => ok(s));
  });
}

const GIZLE = "#demoSerit{display:none !important} html.demo{--demoH:0px !important}";

async function demoAc(b, adres, dil) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true,
    locale: dil === "en" ? "en-US" : "tr-TR", timezoneId: "Europe/Istanbul" });
  await ctx.route(u => !String(u).startsWith(adres) && !/^(data|blob):/.test(String(u)), r => r.abort("blockedbyclient").catch(() => {}));
  await ctx.addInitScript(a => {
    try {
      sessionStorage.setItem("vt-demo", "1"); sessionStorage.setItem("vt-acilis", "1"); sessionStorage.setItem("vt-demo-dil", a.dil);
      localStorage.setItem("villa-takvim-dil", a.dil);
      localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));   // yardımlı mod rehberi araya girmesin
    } catch (e) {}
    document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = a.css; document.head.appendChild(s); });
  }, { dil, css: GIZLE });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => p.hatalar.push(e.message));
  await p.goto(adres, { waitUntil: "load" });
  await p.waitForFunction(() => window.VILLA_DEMO && !document.getElementById("acilis") && document.querySelector("#villalar button.kart"), null, { timeout: 20000 });
  await bekle(1500);
  // fotoğraflar yüklensin
  await fotoBekle(p);
  return p;
}

const sekme = async (p, i) => { await p.evaluate(i => document.querySelectorAll("#sekmeler button")[i].click(), i); await bekle(900); };
const kapatHepsi = async p => { for (let i = 0; i < 6; i++) { const v = await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop();
  if (!o) return false; const x = o.querySelector(".x"); if (x) x.click(); else o.click(); return true; }); if (!v) break; await bekle(600); } };
const villaSec = async (p, ad) => { await sekme(p, 0); await p.evaluate(ad => [...document.querySelectorAll("#villalar button.kart")].find(b => b.textContent.includes(ad)).click(), ad); await bekle(1300); };
const ust = async p => { await p.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll(".overlay").forEach(o => o.scrollTop = 0); }); await bekle(400); };
const resim = p => p.screenshot({ type: "png" });

async function ekranlar(p) {
  const r = [];
  // 1 Villalarım
  await sekme(p, 0); await ust(p);
  r.push(await resim(p));
  // 2 Villa takvimi: takvim ekranın üstünde
  await villaSec(p, "Villa Zeytin"); await ust(p);
  await p.evaluate(() => { const g = document.querySelector("#grid"), m = g && g.closest("section, .card, div"); const t = document.querySelector(".appBar");
    const y = (document.querySelector("#ay, .monthbar") || g).getBoundingClientRect().top + scrollY - (t ? t.getBoundingClientRect().bottom : 60) - 16; window.scrollTo(0, Math.max(0, y)); });
  await bekle(600);
  r.push(await resim(p));
  // 3 Hangi villam boş? En az 2 villanın boş olduğu ilk 3 gecelik aralık (önümüzdeki 60 gün)
  await sekme(p, 1); await ust(p);
  let bulundu = false;
  for (let g = 3; g < 60 && !bulundu; g++) {
    await p.evaluate(() => document.getElementById("maKart").click()); await bekle(900);
    const ok = await p.evaluate(async g => {
      const k = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      const tikla = async key => { for (let i = 0; i < 4; i++) { const c = document.querySelector('#maGrid [data-k="' + key + '"]'); if (c) { c.click(); await new Promise(r => setTimeout(r, 250)); return true; }
        document.getElementById("maSonra").click(); await new Promise(r => setTimeout(r, 250)); } return false; };
      if (!(await tikla(k(g))) || !(await tikla(k(g + 3)))) return false;
      document.getElementById("maGoster").click(); await new Promise(r => setTimeout(r, 900));
      const l = document.getElementById("maBosListe"); return !!l && l.children.length >= 2;
    }, g);
    if (ok) bulundu = true; else await kapatHepsi(p);
  }
  if (!bulundu) throw new Error("boş villalı aralık bulunamadı");
  await bekle(600); await fotoBekle(p);
  r.push(await resim(p));
  await kapatHepsi(p);
  // 4 Rezervasyon ayrıntısı: yalnız kaporası alınmış, depozitolu yaklaşan bir rezervasyon (kalan ödeme görünsün)
  let rez = false;
  for (const ad of ["Villa Lavanta", "Villa Zeytin", "Villa Deniz", "Villa Defne"]) {
    await villaSec(p, ad);
    const n = await p.evaluate(() => document.querySelectorAll("#liste .row").length);
    for (let i = 0; i < n && !rez; i++) {
      await p.evaluate(i => document.querySelectorAll("#liste .row")[i].click(), i); await bekle(1100);
      rez = await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); const t = o ? o.innerText : "";
        return /Hasar depozitosu|Damage deposit/i.test(t) && !/tamamı alındı|paid in full|fully paid/i.test(t); });
      if (!rez) await kapatHepsi(p);
    }
    if (rez) break;
  }
  if (!rez) throw new Error("kalanı olan rezervasyon bulunamadı");
  // telefon numarası görüntüde açıkça uydurma olsun (demo rastgele numara üretir)
  await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); o.scrollTop = 0;
    const w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (/\+90 5\d\d/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/\+90 5\d\d \d{3} \d\d \d\d/g, "+90 500 000 00 00"); });
  await bekle(400);
  r.push(await resim(p));
  await kapatHepsi(p);
  // 5 Villa sayfası (misafirin gördüğü): önizleme, önizleme başlığı gizli
  await p.evaluate(() => document.getElementById("paylasBtn").click()); await bekle(1000);
  await p.evaluate(() => document.getElementById("yo-yayinla").click());
  let f = null;
  for (let i = 0; i < 40 && !f; i++) { f = p.frames().find(x => /g\.html\?onizleme=1/.test(x.url())); if (f && !(await f.evaluate(() => !!document.querySelector("h1")).catch(() => false))) f = null; if (!f) await bekle(250); }
  if (!f) throw new Error("villa sayfası önizlemesi açılmadı");
  await p.addStyleTag({ content: ".onizPerde .onizUst{display:none !important}" }); await bekle(800);
  await fotoBekle(f);
  await bekle(600);
  r.push(await resim(p));
  await p.evaluate(() => document.querySelector(".onizPerde .onizX").click()); await bekle(500);
  await kapatHepsi(p);
  // 6 Gelir & gider
  await p.evaluate(() => document.getElementById("kasaBtn").click()); await bekle(1500); await ust(p);
  r.push(await resim(p));
  return r;
}

function sayfa(baslik, png) {
  const src = "data:image/png;base64," + png.toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0; width:440px; height:956px; overflow:hidden; background:#0B5B57}
  h1{position:absolute; left:28px; right:28px; top:0; height:226px; margin:0; display:flex; align-items:center; justify-content:center; text-align:center;
     color:#fff; font:400 38px/1.16 Georgia, "Times New Roman", serif; letter-spacing:-.01em; text-wrap:balance}
  .tel{position:absolute; left:22px; top:226px; width:376px; height:900px; border-radius:58px; background:#062b28; padding:10px; box-sizing:border-box;
     box-shadow:0 20px 60px rgba(0,0,0,.35)}
  .ekran{width:356px; height:880px; border-radius:48px; overflow:hidden; background:#fff}
  .ekran img{display:block; width:356px}
  </style></head><body><h1>${baslik}</h1><div class="tel"><div class="ekran"><img src="${src}"></div></div></body></html>`;
}

(async () => {
  const s = await sunucu();
  const adres = "http://127.0.0.1:" + s.address().port + "/";
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  fs.mkdirSync(CIKTI, { recursive: true });
  const kp = await (await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 })).newPage();
  let hata = 0;
  for (const dil of ["tr", "en"]) {
    const p = await demoAc(b, adres, dil);
    const l = await ekranlar(p);
    if (p.hatalar.length) { hata++; console.log("sayfa hatası (" + dil + "):", p.hatalar.slice(0, 3).join(" | ")); }
    for (let i = 0; i < l.length; i++) {
      await kp.setContent(sayfa(BASLIK[dil][i], l[i]), { waitUntil: "load" });
      const dosya = path.join(CIKTI, dil + "-" + (i + 1) + ".png");
      await kp.screenshot({ path: dosya });
      console.log("✓", path.relative(process.cwd(), dosya));
    }
    await p.context().close();
  }
  await b.close(); s.close();
  process.exit(hata ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
