// Görev 66.4 — uzun villa ve misafir adları: kartlarda ve listelerde en çok 2 satır, sonu "…"; rezervasyon ve villa
// ayrıntısında tam ad; çok büyük yazıda (320 px) da yatay taşma yok.
// Ölçüm: uzun adın geçtiği her yazının GÖRÜNEN satır sayısı (kırpan üst öğenin içinde kalan satırlar) sayılır.
// Gerçek veritabanına istek gitmez (Görev 64'ün sahte Supabase'i, docs/qa/gorev64/qa-ortam.js).
// Kullanım: node docs/qa/gorev66/gorev66-test.js <adres> <ekran klasörü>   (CHROME=<chrome.exe> isteğe bağlı; NODE_PATH playwright-core)
const { chromium } = require("playwright-core");
const Q = require("../gorev64/qa-ortam");
const { bekle } = Q;
const [ADRES, KLAS] = process.argv.slice(2);
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const UZUN_V = Q.UZUN_VILLA, UZUN_M = Q.UZUN_MISAFIR;

function veri() {
  const V = Q.bosVeri();
  const v = Q.villaEkle(V, UZUN_V);
  Q.rezEkle(V, v, -2, 5, { misafir: UZUN_M, tutar: 30000, odenen: 9000 });   // içeride
  Q.rezEkle(V, v, 4, 3, { misafir: UZUN_M, tutar: 20000, odenen: 5000 });
  Q.rezEkle(V, v, 9, 3, { misafir: UZUN_M, tutar: 20000, odenen: 5000 });
  Q.rezEkle(V, v, 14, 3, { misafir: UZUN_M, tutar: 20000, odenen: 5000 });
  Q.rezEkle(V, v, 19, 3, { misafir: UZUN_M, tutar: 20000, odenen: 5000 });
  const v2 = Q.villaEkle(V, "Villa Lavanta");
  Q.rezEkle(V, v2, 1, 3, { misafir: UZUN_M, tutar: 20000, odenen: 5000 });   // yarın giriş
  Q.rezEkle(V, v2, 8, 3, { misafir: "Ayşe Demir" });
  const v3 = Q.villaEkle(V, "Villa Çok Uzun Adlı Deniz Manzaralı Bahçeli Havuzlu Taş Ev Kalkan Kızıltaş");
  Q.rezEkle(V, v3, 30, 3, { misafir: "Ali Koç" });
  V.tablolar.teklifler.push({ kod: "T100001", villa_id: v, giris: Q.gun(40), cikis: Q.gun(43), konaklama: 30000, normal: 33000, depozito: 5000,
    misafir_ad: UZUN_M, mesaj: "Merhaba", son_gecerlilik: Q.gun(5), durum: "acik", olusturma: new Date().toISOString(), goruntulenme: 0 });
  return V;
}

// Uzun adı taşıyan her yazının görünen satır sayısı. muaf: tam adın görünmesi gereken yerler (ayrıntı başlıkları, form alanları).
const olc = (p, yer) => p.evaluate(([a, b, yer]) => {
  const parca = [a.slice(0, 14), b.slice(0, 14)];
  const sonuc = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let t;
  while ((t = w.nextNode())) {
    if (!parca.some(x => t.nodeValue.includes(x))) continue;
    const el = t.parentElement;
    if (!el || el.closest("script,style,textarea,input,select,option,.hide,[hidden],.sr,.srOnly")) continue;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
    const r0 = el.getBoundingClientRect(); if (!r0.width || !r0.height) continue;
    // görünmeyen katmanları (kapanmış / alttaki perdeler) atla: en üst perdedeyse ya da perde yoksa
    const ov = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop();
    if (ov && !ov.contains(el)) continue;
    // kırpan üst öğe (overflow hidden / clip): görünen satırlar onun içinde kalanlar
    let kirp = null;
    for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (/(hidden|clip)/.test(c.overflowY) || /(hidden|clip)/.test(c.overflow)) { kirp = e.getBoundingClientRect(); break; } }
    // yalnız adın kendisi ölçülür (ad bir cümlenin içindeyse cümlenin geri kalanı sayılmaz)
    const v = t.nodeValue, on = parca.find(x => v.includes(x)), i0 = v.indexOf(on);
    const tamAd = [a, b].find(x => v.includes(x));
    const i1 = tamAd ? v.indexOf(tamAd) + tamAd.length : (v.indexOf("…", i0) >= 0 ? v.indexOf("…", i0) + 1 : v.length);
    const rg = document.createRange(); rg.setStart(t, i0); rg.setEnd(t, i1);
    const tops = new Set();
    for (const r of rg.getClientRects()) {
      if (r.width < 1 || r.height < 1) continue;
      if (kirp && (r.top >= kirp.bottom - 2 || r.bottom <= kirp.top + 2)) continue;
      tops.add(Math.round(r.top / 4));
    }
    // aynı satıra düşen yakın değerleri birleştir
    const l = [...tops].sort((x, y) => x - y).filter((x, i, d) => i === 0 || x - d[i - 1] > 2);
    const yol = []; for (let e = el; e && e !== document.body && yol.length < 4; e = e.parentElement) yol.push(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""));
    const tam = t.nodeValue.includes(a) || t.nodeValue.includes(b);
    const muaf = !!el.closest(".overlay .head h2, .rezBas, .dtAd, #vBaslik, .vBaslik, .villaBas, .detayBas, h1");
    sonuc.push({ yer, satir: l.length, tam, muaf, yol: yol.join(" < "), metin: t.nodeValue.trim().slice(0, 40), sonNokta: null });
  }
  return sonuc;
}, [UZUN_V, UZUN_M, yer]);

const yatayTasma = p => p.evaluate(() => {
  const g = document.documentElement.clientWidth, kotu = [];
  for (const e of document.querySelectorAll("body *")) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.position === "fixed" && r.right > g + 1 && cs.transform !== "none") continue;
    if (r.right > g + 1 || r.left < -1) {
      // kaydırılabilir yatay şeritlerin içi taşabilir (haplar)
      let k = false; for (let x = e.parentElement; x; x = x.parentElement) { const c = getComputedStyle(x); if (/(auto|scroll|hidden|clip)/.test(c.overflowX)) { k = true; break; } }
      if (!k) kotu.push(e.tagName.toLowerCase() + "." + String(e.className).split(" ")[0]);
    }
  }
  return { genis: document.documentElement.scrollWidth > g + 1, kotu: kotu.slice(0, 5) };
});

async function gez(b, boyut, yazi, ek) {
  const p = await Q.ac(b, { veri: veri(), boyut, yazi });
  const tum = [], tasma = [];
  const resim = ad => p.screenshot({ path: KLAS + "/664-" + ad + "-" + ek + ".png" });
  const al = async (yer, ad) => { await bekle(300); tum.push(...await olc(p, yer)); const y = await yatayTasma(p); if (y.genis || y.kotu.length) tasma.push(yer + ": " + y.kotu.join(",")); if (ad) await resim(ad); };
  const ust = () => p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); return !!o; });
  const kaydir = async sec => { await p.evaluate(s => { const e = document.querySelector(s); e && e.scrollIntoView({ block: "start" }); }, sec); await bekle(300); };
  // Villalar
  await Q.sekme(p, 0); await al("Villalar", "villalar");
  await kaydir("#villalar"); await al("Villalar (kartlar)", "villalar-kartlar");
  // Villa sayfası (villa ayrıntısı: başlıkta tam ad)
  await p.evaluate(() => document.querySelectorAll("#villalar button.kart")[0].click()); await bekle(1200);
  const baslikTam = await p.evaluate(a => document.body.innerText.includes(a), UZUN_V);
  await al("Villa sayfası", "villa");
  await kaydir("#listeBas"); await al("Villa sayfası (yaklaşan)", "villa-yaklasan");
  // Tümünü gör
  await p.evaluate(() => { const t = document.querySelector('#listeBas [data-tumu="rez"]'); t && !t.classList.contains("hide") && t.click(); }); await bekle(900);
  if (await ust()) { await al("Tümünü gör (rezervasyonlar)", "tumu"); await Q.kapatHepsi(p); }
  // Rezervasyon ayrıntısı (tam ad)
  await p.evaluate(() => { const x = document.querySelector("#liste .row"); x && x.click(); }); await bekle(1000);
  const rezTam = await p.evaluate(a => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); return !!o && o.innerText.replace(/\s+/g, " ").includes(a); }, UZUN_M);
  await al("Rezervasyon ayrıntısı", "rezervasyon");
  await Q.kapatHepsi(p);
  // Teklifler, Misafirler, Gelir & gider
  for (const [id, yer] of [["teklifBtn", "Teklifler"], ["misafirBtn", "Misafirler (villa)"], ["kasaBtn", "Gelir & gider"]]) {
    const var_ = await p.evaluate(id => { const e = document.getElementById(id); if (!e || e.classList.contains("hide")) return false; e.click(); return true; }, id);
    if (!var_) continue;
    await bekle(1200);
    await al(yer, yer.split(" ")[0].toLowerCase().replace(/[^a-z]/g, ""));
    if (yer === "Gelir & gider") { await p.evaluate(() => scrollTo(0, 700)); await al("Gelir & gider (alınacak)", "kasa-alinacak"); }
    await Q.kapatHepsi(p);
    if (yer === "Gelir & gider") await p.evaluate(() => { const b = document.querySelector(".appBar .backbtn, #geri, .backbtn"); b && b.offsetParent && b.click(); });
    await bekle(600);
  }
  // Takvim: ajanda (bugün, 7 gün, 30 gün), Misafirler
  await Q.sekme(p, 1);
  for (const [s, ad] of [["Bugün", "ajanda-bugun"], ["7 gün", "ajanda-7"], ["30 gün", "ajanda-30"]]) {
    await p.evaluate(s => { const b = [...document.querySelectorAll("#ajanda button, .seg button, button")].find(x => x.offsetParent && x.textContent.trim() === s); b && b.click(); }, s); await bekle(700);
    await p.evaluate(() => scrollTo(0, 450)); await al("Takvim " + s, ad);
  }
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.offsetParent && x.textContent.trim() === "Misafirler"); b && b.click(); }); await bekle(900);
  await al("Takvim → Misafirler", "misafirler");
  // Hangi villam boş? (önümüzdeki günlerde boş villa: Villa Çok Uzun… her gün boş)
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.offsetParent && x.textContent.trim() === "Ajanda"); b && b.click(); }); await bekle(600);
  await p.evaluate(() => document.getElementById("maKart").click()); await bekle(1000);
  await p.evaluate(() => document.querySelector('#maHaplar [data-h="yedi"]').click()); await bekle(500);
  await p.evaluate(() => document.getElementById("maGoster").click()); await bekle(1200);
  await al("Hangi villam boş? sonuç", "musait");
  await Q.kapatHepsi(p);
  await p.context().close();
  return { tum, tasma, baslikTam, rezTam, hatalar: p.hatalar };
}

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [boyut, yazi, ek] of [["390", null, "390"], ["320", "cokbuyuk", "320-cokbuyuk"]]) {
    console.log("\n=== " + ek + " ===");
    const s = await gez(b, boyut, yazi, ek);
    const fazla = s.tum.filter(x => !x.muaf && x.satir > 2);
    for (const x of fazla) console.log("   " + x.yer + " · " + x.satir + " satır · " + x.yol + " · " + x.metin);
    const yerler = [...new Set(s.tum.filter(x => !x.muaf).map(x => x.yer))];
    kontrol(ek + ": kartlarda ve listelerde uzun ad en çok 2 satır (" + s.tum.filter(x => !x.muaf).length + " yazı, " + yerler.length + " ekran)", fazla.length === 0, fazla.length + " fazla");
    kontrol(ek + ": villa sayfasında villanın tam adı", s.baslikTam);
    kontrol(ek + ": rezervasyon ayrıntısında misafirin tam adı", s.rezTam);
    kontrol(ek + ": yatay taşma yok", s.tasma.length === 0, s.tasma.join(" | "));
    kontrol(ek + ": sayfa hatası yok", s.hatalar.length === 0, s.hatalar.slice(0, 2).join(" | "));
  }
  await b.close();
  console.log(hata ? "\n" + hata + " kontrol geçmedi" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
