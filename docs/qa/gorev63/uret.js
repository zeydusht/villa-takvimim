// Görev 63 — test belgeleri: Villasepeti "Rezervasyon Formu" (Görev 52'deki düzen) UYDURMA adlarla, Chromium'da üretilir.
// Gerçek misafir bilgisi YOK. Çıktılar (ornekler/):
//   villasepeti-uydurma.pdf          metin katmanlı PDF (platform PDF'leri gibi dijital)
//   villasepeti-uydurma.png          aynı formun telefon ekran görüntüsü (390 px, 3x)
//   villasepeti-uydurma-vision.json  ekran görüntüsünde Apple Vision'ın vereceği gibi satır kutuları (0–1, sol üstten);
//                                    Windows'ta Vision yok: uygulama testinde sahte VTMetinTani eklentisi bunu döndürür
// Kullanım: node docs/qa/gorev63/uret.js            (playwright-core + Chromium)
// Testler aynı HTML'i değiştirerek "bozuk" çeşitleri de üretir (formHTML(veri, degisiklik)).
const { chromium } = require("playwright-core");
const fs = require("fs"), path = require("path");

const VERI = {
  villa: "Villa Zeytin", konum: "Kalkan", ozellik: "6 kişi, 3 yatak odası, özel havuz", evSahibi: "Mert Yalçın",
  kod: "VS7TQ3MZ", misafir: "Selin Aksoy", kisi: "3 yetişkin, 1 çocuk",
  giris: ["10 Ağustos 2027,", "Salı, 16:00"], cikis: ["16 Ağustos 2027,", "Pazartesi, 10:00"], gece: "6 gece",
  odeme: [["12.500 ₺ x 6 gece", "75.000 ₺"], ["Temizlik Ücreti", "4.000 ₺"], ["Toplam Ücret", "79.000 ₺", true],
    ["VS > ES Kalan Ödeme(undefined)", "15.800 ₺"], ["Mis > ES Ödeme (10.08.2027)", "63.200 ₺"], ["Hasar depozitosu", "5.000 ₺"]],
};
const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function formHTML(v) {
  v = v || VERI;
  const sat = (a, b, kalin) => `<div class="sat"><div class="et">${esc(a)}</div><div class="dg${kalin ? " kalin" : ""}">${Array.isArray(b) ? b.map(esc).join("<br>") : esc(b)}</div></div>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>
    @page{size:390px 1500px; margin:0} *{box-sizing:border-box} body{margin:0; font-family:Arial, Helvetica, sans-serif; color:#222; width:390px}
    .bas{background:#F47C20; color:#fff; padding:52px 20px 18px; position:relative}
    .bas h1{margin:0; font-size:28px; letter-spacing:3px; font-weight:900} .bas p{margin:4px 0 0; font-size:15px; font-weight:700}
    .damga{position:absolute; right:14px; top:10px; border:2px solid #B0122C; color:#B0122C; border-radius:6px; padding:2px 8px; font-size:11px;
      font-weight:800; transform:rotate(2deg); background:#F47C20}
    .ic{padding:6px 20px 24px} h2{font-size:17px; margin:20px 0 8px} .ev{font-size:15px; line-height:1.45; margin:0}
    .sat{display:flex; justify-content:space-between; align-items:center; gap:12px; padding:7px 0; font-size:15px}
    .et{color:#555; max-width:52%} .dg{text-align:right; max-width:46%} .kalin{font-weight:800} .not{font-size:11px; color:#777; margin-top:6px}
  </style></head><body><div class="bas"><span class="damga">ÖRNEK · TEST BELGESİ</span><h1>VİLLA SEPETİ</h1><p>Rezervasyon Formu</p></div>
  <div class="ic"><h2>Ev Bilgileri</h2><p class="ev">${esc(v.konum)} · ${esc(v.villa)} · ${esc(v.ozellik)}</p><p class="ev">Ev sahibi adı soyadı: ${esc(v.evSahibi)}</p>
  <h2>Rezervasyon Bilgileri</h2>${sat("Rezervasyon kodu", v.kod)}${sat("Misafir adı soyadı", v.misafir)}${sat("Konaklayacak kişi sayısı", v.kisi)}
  ${sat("Eve giriş tarihi", v.giris)}${sat("Evden çıkış tarihi", v.cikis)}${sat("Konaklama", v.gece)}
  <h2>Ödeme Bilgileri</h2>${v.odeme.map(x => sat(x[0], x[1], x[2])).join("")}
  <p class="not">Eve girişte alınan ve hasar yok ise çıkışta iade edilen bedeldir.</p></div></body></html>`;
}
// sayfadaki metin: kelime kelime ölçülür, aynı satırdaki yakın kelimeler bir "gözlem" olur (Vision gibi), 0–1 sol üstten
async function visionKutulari(p) {
  return p.evaluate(() => {
    const G = document.documentElement.scrollWidth, Y = document.documentElement.scrollHeight, l = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.textContent; const re = /\S+/g; let m, kel = [];
      while ((m = re.exec(t))) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const k = r.getBoundingClientRect(); if (k.width) kel.push({ s: m[0], x: k.left + scrollX, y: k.top + scrollY, w: k.width, h: k.height });
      }
      kel.forEach(k => {
        const s = l[l.length - 1];
        if (s && s.dugum === n && Math.abs(s.y - k.y) < 2 && k.x - (s.x + s.w) < k.h) { s.s += " " + k.s; s.w = k.x + k.w - s.x; s.h = Math.max(s.h, k.h); }
        else l.push({ dugum: n, s: k.s, x: k.x, y: k.y, w: k.w, h: k.h });
      });
    }
    return l.map(o => ({ s: o.s, x: +(o.x / G).toFixed(5), y: +(o.y / Y).toFixed(5), w: +(o.w / G).toFixed(5), h: +(o.h / Y).toFixed(5), guven: 1 }));
  });
}
async function uret(b, html, ad, klas, gorsel) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.setContent(html); await p.waitForTimeout(100);
  const pdf = await p.pdf({ width: "390px", height: "1500px", printBackground: true });
  if (klas) fs.writeFileSync(path.join(klas, ad + ".pdf"), pdf);
  let kutu = null;
  if (gorsel) {
    await p.screenshot({ path: path.join(klas, ad + ".png"), fullPage: true });
    kutu = await visionKutulari(p);
    fs.writeFileSync(path.join(klas, ad + "-vision.json"), JSON.stringify({ parcalar: kutu, diller: ["tr-TR", "en-US"] }, null, 0) + "\n");
  }
  await ctx.close();
  return { pdf, kutu };
}
// Playwright'ın beklediği Chromium yoksa kurulu olanlardan biri (ms-playwright/chromium-*) kullanılır
function chromiumAc() {
  return chromium.launch().catch(e => {
    const kok = path.join(process.env.LOCALAPPDATA || path.join(require("os").homedir(), ".cache"), "ms-playwright");
    const adaylar = fs.existsSync(kok) ? fs.readdirSync(kok).filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : [];
    for (const d of adaylar) for (const alt of ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-linux/chrome", "chrome-linux64/chrome"]) {
      const y = path.join(kok, d, alt); if (fs.existsSync(y)) return chromium.launch({ executablePath: y });
    }
    throw e;
  });
}
module.exports = { VERI, formHTML, uret, visionKutulari, chromiumAc };

if (require.main === module) (async () => {
  const klas = path.join(__dirname, "ornekler");
  fs.mkdirSync(klas, { recursive: true });
  const b = await chromiumAc();
  await uret(b, formHTML(), "villasepeti-uydurma", klas, true);
  await b.close();
  console.log("üretildi: " + klas);
})();
