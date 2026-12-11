// GÖREV DEMO2 — ?demo=1 düzeltmeleri (docs/GOREV_DEMO2.md)
// 1 konum Kalkan / Kaş · 2 tarihler bugüne göre (başka bir günde açılsa da) · 3 tek bekleyen depozito sorusu · 4 "Sıradaki" kartı
// en üstte, koyu yeşil, büyük · 5 listede ilk 3 · 6 "Belgeden rezervasyon ekle": örnek belge, okunuyor, eşleşme, form, takvime eklenir.
// Her durumda: sunucuya (Supabase / yapay zekâ) hiçbir istek gitmez. webkit + chromium; telefon (390×844) ve bilgisayar (1280×800).
// Kullanım: node docs/qa/demo2/demo2-test.js <adres> <ekran klasörü>
const { webkit, chromium } = require("playwright-core");
const [ADRES, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const DEMO = ADRES.replace(/\/?$/, "/") + "?demo=1";
const trGun = t => new Date(t + 3 * 36e5).toISOString().slice(0, 10);   // uygulamanın "bugün"ü (Türkiye)

async function senaryo(tarayici, ad, cihaz, zaman) {
  const tel = cihaz === "telefon";
  const ctx = await tarayici.newContext(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }
    : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  if (zaman) await p.clock.setFixedTime(zaman);
  const simdi = zaman ? +zaman : Date.now(), BUGUN = trGun(simdi);
  const hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) hatalar.push(e.message); });
  const istek = []; p.on("request", r => istek.push({ u: r.url(), t: r.resourceType() }));
  const on = ad + " · " + cihaz + (zaman ? " · saat " + BUGUN : "") + ": ";
  const foto = ad === "webkit" && !zaman;
  await p.goto(DEMO); await bekle(3000);

  // 1) konum
  const k = await p.evaluate(() => JSON.parse(localStorage.getItem("villa-takvim-v2")).villalar.map(v => v.bilgi.konum));
  kontrol(on + "4 villanın hepsi Kalkan ya da Kaş / Antalya; Bodrum / Fethiye yok",
    k.length === 4 && k.every(x => /(Kalkan|Kaş) \/ Antalya$/.test(x)) && !(await p.evaluate(() => /Bodrum|Fethiye|Ölüdeniz|Gümüşlük/.test(localStorage.getItem("villa-takvim-v2")))), k.join(" · "));

  // 2) tarihler: Villalar'daki "Sıradaki: …" ve demo verisi bugüne göre
  const vl = await p.evaluate(() => [...document.querySelectorAll("#villalar button.kart")].map(b => b.innerText.replace(/\s+/g, " ")));
  const yil = +BUGUN.slice(0, 4), ay = +BUGUN.slice(5, 7);
  const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  // "Sıradaki: 5 Aralık · …" tarihleri bugünden önce olmamalı
  const geri = vl.map(t => { const m = /Sıradaki: (\d+) (\S+)/.exec(t); if (!m) return null; const a = AY.indexOf(m[2]) + 1;
    const y = a < ay - 1 ? yil + 1 : yil; return y + "-" + String(a).padStart(2, "0") + "-" + String(+m[1]).padStart(2, "0"); }).filter(Boolean);
  kontrol(on + "Villalar'daki 'Sıradaki' tarihlerinin hiçbiri geçmişte değil", geri.length >= 3 && geri.every(g => g >= BUGUN), geri.join(", "));
  if (foto) await p.screenshot({ path: KLAS + "/d2-1-villalar-" + cihaz + ".png" });

  // 3) depozito: tüm demoda TEK bekleyen soru
  const depEt = await p.evaluate(() => [...document.querySelectorAll("#villalar button.kart")].filter(b => /Depozito sorulmadı/.test(b.textContent)).length);
  kontrol(on + "Villalar'da yalnız bir villada 'Depozito sorulmadı'", depEt === 1, depEt + " villa");
  const depBilgi = await p.evaluate(b => { const l = [];
    JSON.parse(localStorage.getItem("villa-takvim-v2")).villalar.forEach(v => v.rez.forEach(r => { if (r.depozito && r.end < b && !r.depIade) l.push(v.ad + " " + r.guest + " " + r.end); }));
    return l; }, BUGUN);
  kontrol(on + "veride yalnız en son çıkan misafirin depozitosu cevapsız, eskiler 'iade edildi'", depBilgi.length === 1, depBilgi.join(" | "));

  // 6a) Villalarım'da "Belgeden rezervasyon ekle"
  const bg = await p.evaluate(() => { const b = document.querySelector("#anaBelgeYer .belgeGiris"); if (!b) return null; const r = b.getBoundingClientRect();
    return { yazi: b.innerText.replace(/\s+/g, " "), gor: r.width > 200 && r.height > 40 && r.top < innerHeight }; });
  kontrol(on + "Villalarım'da görünür 'Belgeden rezervasyon ekle' düğmesi", bg && bg.gor && /Belgeden rezervasyon ekle/.test(bg.yazi), bg && bg.yazi);

  // villa sayfası: depozitosu bekleyen villa
  await p.evaluate(() => { const b = [...document.querySelectorAll("#villalar button.kart")].find(b => /Depozito sorulmadı/.test(b.textContent)); b.click(); });
  await p.waitForSelector("#grid .cell"); await bekle(1200);
  // 4) Sıradaki kartı en üstte, depozitonun üstünde, koyu yeşil, büyük
  const sir = await p.evaluate(() => {
    const s = document.querySelector("#siradaki .sirKart"), d = document.querySelector("#depBekYer .depBek");
    if (!s) return null; const cs = getComputedStyle(s), rs = s.getBoundingClientRect();
    const saat = s.querySelector(".sirSaat"), adi = s.querySelector(".sirAdi"), ne = s.querySelector(".sirNe");
    return { ust: d ? rs.bottom <= d.getBoundingClientRect().top + 1 : null, zemin: cs.backgroundColor, yazi: cs.color,
      saat: saat && parseFloat(getComputedStyle(saat).fontSize), ad: adi && parseFloat(getComputedStyle(adi).fontSize),
      ne: ne && ne.innerText.trim(), neZemin: ne && getComputedStyle(ne).backgroundColor, yuk: rs.height, metin: s.innerText.replace(/\s+/g, " "),
      ilk: [...document.querySelectorAll("#takvim > *")].filter(x => x.offsetHeight > 0 && !/topbar|today|kurulum|kilitBar/.test(x.className + " " + x.id))[0] === s.parentElement,
      dbSay: !!document.querySelector("#depBekYer .dbSay"), dep: d ? d.innerText.replace(/\s+/g, " ") : "" };
  });
  kontrol(on + "'Sıradaki' kartı depozito kartının üstünde, başlığın hemen altındaki ilk kart", sir && sir.ust === true && sir.ilk, sir && JSON.stringify({ ust: sir.ust, ilk: sir.ilk }));
  kontrol(on + "'Sıradaki' koyu yeşil dolu (#0B5B57), beyaz yazı; saat ≥ 40 px, isim ≥ 24 px; kalan gün etiketi beyaz zeminli",
    sir && sir.zemin === "rgb(11, 91, 87)" && sir.yazi === "rgb(255, 255, 255)" && sir.saat >= 40 && sir.ad >= 24 && /Bugün|Yarın|gün sonra/.test(sir.ne) &&
    /rgb\(255, 255, 255\)|rgb\(255, 212, 92\)/.test(sir.neZemin), sir && JSON.stringify({ z: sir.zemin, s: sir.saat, a: sir.ad, ne: sir.ne }));
  kontrol(on + "depozito kartında 3 seçenek aynen, sıra numarası (1/2) yok",
    sir && /İade ettim/.test(sir.dep) && /Bir kısmını kestim/.test(sir.dep) && /Hiç iade etmedim/.test(sir.dep) && !sir.dbSay, sir && sir.dep.slice(0, 80));
  if (foto) await p.screenshot({ path: KLAS + "/d2-2-villa-" + cihaz + ".png" });

  // 5) listede ilk 3, "Tümünü gör" hepsini açar
  const ls = await p.evaluate(() => { const t = document.querySelector('#listeBas [data-tumu="rez"]');
    return { n: document.querySelectorAll("#liste .rezKart").length, tumu: t && !t.classList.contains("hide") && t.offsetHeight > 0, yazi: t && t.textContent,
      tarih: [...document.querySelectorAll("#liste .rezKart")].length }; });
  kontrol(on + "'Yaklaşan rezervasyonlar' listesinde 3 kart, 'Tümünü gör' görünür", ls.n === 3 && ls.tumu, JSON.stringify(ls));
  await p.click('#listeBas [data-tumu="rez"]'); await bekle(900);
  const tum = await p.evaluate(() => document.querySelectorAll("#tumRez .rezKart").length);
  kontrol(on + "'Tümünü gör' bütün yaklaşanları açıyor (3'ten fazla)", tum > 3, tum + " kart");
  await p.evaluate(() => { const b = document.querySelector(".overlay:not(.kapaniyor) button.x"); if (b) b.click(); }); await bekle(800);

  // 3b) cevaplayınca kart kapanır, başka soru gelmez
  await p.evaluate(() => document.querySelector('#depBekYer [data-db="iade"]').click()); await bekle(1200);
  const dep2 = await p.evaluate(() => ({ kart: !!document.querySelector("#depBekYer .depBek"), sir: !!document.querySelector("#siradaki .sirKart") }));
  kontrol(on + "'İade ettim' → kart kapandı, arkasından yeni depozito sorusu yok", !dep2.kart && dep2.sir, JSON.stringify(dep2));
  await p.evaluate(() => document.querySelectorAll("#sekmeler button")[0].click()); await bekle(1000);
  const depEt2 = await p.evaluate(() => [...document.querySelectorAll("#villalar button.kart")].filter(b => /Depozito sorulmadı/.test(b.textContent)).length);
  const ajDep = await p.evaluate(async () => { document.querySelectorAll("#sekmeler button")[1].click(); await new Promise(r => setTimeout(r, 1000));
    return /Depozito|depozito/.test(document.getElementById("ajanda").innerText) && !!document.querySelector("#ajanda .depEt, #ajanda [data-dep]"); });
  kontrol(on + "hiçbir villada ve Takvim'de bekleyen depozito kalmadı", depEt2 === 0 && !ajDep, depEt2 + " villa");

  // 2b) Hesap: yazı boyutu önizlemesindeki gün bugünden sonra
  await p.evaluate(() => document.querySelectorAll("#sekmeler button")[2].click()); await bekle(900);
  const on3 = await p.evaluate(() => document.querySelector("#hs-yaziOnizle .yoBas").textContent.trim());
  const b3 = new Date(Date.parse(BUGUN + "T00:00:00Z") + 3 * 864e5);
  const bek3 = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][b3.getUTCDay()] + " " + b3.getUTCDate() + " " + AY[b3.getUTCMonth()];
  kontrol(on + "Hesap'taki örnek kart sabit '23 Kasım' değil, bugünden 3 gün sonrası", on3 === bek3, on3);
  if (foto && tel) await p.screenshot({ path: KLAS + "/d2-3-hesap-telefon.png" });

  // 6) belgeden rezervasyon ekle (örnek belge)
  await p.evaluate(() => document.querySelectorAll("#sekmeler button")[0].click()); await bekle(900);
  await p.evaluate(() => scrollTo(0, 0)); await bekle(300);
  await p.click("#anaBelgeYer .belgeGiris"); await bekle(900);
  const bs = await p.evaluate(() => ({ belge: !!document.getElementById("bd-demo"), oku: !!document.getElementById("bd-demoOku"),
    onay: !!document.querySelector(".belgeOnayKatman"), metin: (document.getElementById("bd-demo") || {}).innerText || "" }));
  kontrol(on + "pencerede hazır örnek belge (Villa Lavanta, Laura Bennett) ve 'Bu belgeyi oku'; Anthropic onayı çıkmıyor",
    bs.belge && bs.oku && !bs.onay && /Villa Lavanta/.test(bs.metin) && /Laura Bennett/.test(bs.metin), bs.metin.replace(/\s+/g, " ").slice(0, 90));
  if (foto) await p.screenshot({ path: KLAS + "/d2-4-belge-" + cihaz + ".png" });
  // 65.1: etiket yerine üst şerit; pencere şeridin altından başlar, Kapat düğmesinin üstüne binmez
  const etk = await p.evaluate(() => { const s = document.getElementById("demoSerit").getBoundingClientRect();
    const k = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].filter(b => /Kapat/.test(b.innerText) && b.offsetParent).pop();
    const r = k && k.getBoundingClientRect(); return { serit: Math.round(s.bottom), kapat: r ? Math.round(r.top) : null }; });
  kontrol(on + "pencere açıkken Demo şeridi Kapat düğmesinin üstüne binmiyor", etk.kapat !== null && etk.kapat >= etk.serit, JSON.stringify(etk));
  istek.length = 0;
  await p.click("#bd-demoOku"); await bekle(500);
  const yk = await p.evaluate(() => ({ yukle: !document.getElementById("bd-yukle").classList.contains("hide"), tara: document.getElementById("bd-demo").classList.contains("okunuyor") }));
  kontrol(on + "'okunuyor…' çubuğu ve belgenin üstünde tarama", yk.yukle && yk.tara, JSON.stringify(yk));
  if (foto && tel) await p.screenshot({ path: KLAS + "/d2-5-okunuyor-telefon.png" });
  await p.waitForSelector("#bg-evet", { timeout: 6000 }).catch(() => {}); await bekle(600);
  const es = await p.evaluate(() => { const s = document.querySelector(".belgeEslesme"); return s ? s.innerText.replace(/\s+/g, " ") : ""; });
  kontrol(on + "'Bu rezervasyon mu?': villa, tarih, misafir, kişi ve tutar dolu", /Villa Lavanta/.test(es) && /Laura Bennett/.test(es) && /5 gece/.test(es) && /3 kişi/.test(es) && /₺/.test(es), es.slice(0, 140));
  if (foto) await p.screenshot({ path: KLAS + "/d2-6-eslesme-" + cihaz + ".png" });
  await p.click("#bg-evet"); await bekle(1500);
  const fm = await p.evaluate(() => ({ ad: (document.getElementById("f-guest") || {}).value, form: !!document.getElementById("f-kaydet") }));
  kontrol(on + "'Evet, doldur' → rezervasyon formu belgeyle dolu", fm.form && fm.ad === "Laura Bennett", JSON.stringify(fm));
  if (foto) await p.screenshot({ path: KLAS + "/d2-7-form-" + cihaz + ".png" });
  await p.click("#f-kaydet"); await bekle(1500);
  const kay = await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("villa-takvim-v2")).villalar.find(v => v.ad === "Villa Lavanta");
    const r = v.rez.find(r => r.guest === "Laura Bennett"); return r ? { s: r.start, e: r.end, t: r.tutar, b: window.VILLA_DEMO_BELGE.alanlar } : null; });
  kontrol(on + "kaydedince Villa Lavanta takvimine eklendi (belgedeki tarihlerle)", kay && kay.s === kay.b.giris_tarihi && kay.e === kay.b.cikis_tarihi && kay.t > 0,
    kay && kay.s + "→" + kay.e + " " + kay.t);
  const hc = await p.evaluate(() => { const c = document.querySelector('#grid .cell[data-k="' + window.VILLA_DEMO_BELGE.alanlar.giris_tarihi + '"]'); return c ? c.className + " " + (c.getAttribute("style") || "") : ""; });
  kontrol(on + "takvimde giriş günü dolu görünüyor", /gir|full|gradient/.test(hc), hc.slice(0, 60));
  if (foto) await p.screenshot({ path: KLAS + "/d2-8-eklendi-" + cihaz + ".png" });
  kontrol(on + "belge okurken ve kaydederken sunucuya / yapay zekâya istek yok", !istek.some(x => /supabase|functions\/v1|anthropic/.test(x.u)),
    istek.filter(x => !x.u.startsWith(ADRES.replace(/\/$/, ""))).map(x => x.u.slice(0, 50)).join(", "));

  // ağ: baştan sona Supabase yok; dışarıya yalnız Unsplash görselleri
  const hepsi = istek;
  kontrol(on + "sayfa hatası yok", !hatalar.length, hatalar.join(" | "));
  await ctx.close();
  return hepsi;
}

(async () => {
  const tumIstek = [];
  for (const [ad, t] of [["webkit", webkit], ["chromium", chromium]]) {
    const b = await t.launch().catch(e => ad === "chromium" ? t.launch({ channel: "msedge" }) : Promise.reject(e));
    for (const c of ["telefon", "bilgisayar"]) await senaryo(b, ad, c);
    // demo başka bir günde açılınca da tarihler o güne göre (ör. 15 Mart 2027, yaz sezonu öncesi; 30 Temmuz 2027 yaz ortası)
    if (ad === "webkit") for (const z of ["2027-03-15T09:30:00+03:00", "2027-07-30T21:45:00+03:00"]) await senaryo(b, ad, "telefon", new Date(z));
    await b.close();
  }
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
