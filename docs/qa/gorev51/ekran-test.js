// Görev 51 — videodaki ekran / dokunuş sorunları (webkit, dokunmatik). Veritabanı / ağ yok: veri "Geri yükle" ile.
// Güvenli alan (env(safe-area-inset-top)) tarayıcıda 0'dır: test sunulan sayfada onu verilen değerle değiştirir (iPhone 15: 47 px).
// Kullanım: node docs/qa/gorev51/ekran-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path"), os = require("os");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// fiyatlı demo (seçim çubuğu ve ücret kartı için): her gün 5.000 ₺, depozito 5.000 ₺
const demo = JSON.parse(fs.readFileSync(DEMO, "utf8"));
const bug = new Date(); bug.setHours(12);
demo.villalar.forEach(v => { v.fiyatlar = {}; for (let i = -40; i < 160; i++) { const d = new Date(bug); d.setDate(d.getDate() + i);
  v.fiyatlar[d.toISOString().slice(0, 10)] = 5000; } v.bilgi = v.bilgi || {}; v.bilgi.depozito = 5000; });
const FIYATLI = path.join(os.tmpdir(), "vt-g51-demo.json"); fs.writeFileSync(FIYATLI, JSON.stringify(demo));

async function sayfa(b, o = {}) {
  const W = o.w || 390, H = o.h || 844, SAT = o.sat == null ? 47 : o.sat;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace(/env\(safe-area-inset-top\)/g, SAT + "px").replace(/env\(safe-area-inset-bottom\)/g, (o.sab == null ? 34 : o.sab) + "px")
      .replace("  function bildir(msg,sure,tur,secenek){", "  window.__bildir=bildir; function bildir(msg,sure,tur,secenek){");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(o => {
    window.__T = [];
    const kayit = ad => x => { window.__T.push(ad + (x && (x.style || x.type) ? " " + (x.style || x.type) : "")); return Promise.resolve(); };
    if (o.native) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios",
      Plugins: { Haptics: { impact: kayit("impact"), notification: kayit("notification"), selectionStart: () => Promise.resolve(),
        selectionChanged: kayit("selection"), selectionEnd: () => Promise.resolve() } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    if (o.yazi) localStorage.setItem("vt-yazi", o.yazi);
  }, o);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", o.demo || DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  p.SAT = SAT; return p;
}
const enAlta = p => p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); l[l.length - 1].scrollTop = 1e6; });
const pencere = p => p.evaluate(() => {
  const l = document.querySelectorAll(".overlay:not(.kapaniyor)"), o = l[l.length - 1], b = o.querySelector(".sheetBas"), x = o.querySelector(".x");
  const r = e => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; };
  return { bas: b && r(b), x: x && r(x), sheet: r(o.querySelector(".sheet")), kaydi: !!(b && b.classList.contains("kaydi")),
    baslik: b ? b.textContent.replace(/\s+/g, " ").trim().slice(0, 60) : "" };
});
// takvimde boş tarih çifti (bugünden sonra, 2 gece)
async function formAc(p) {
  await p.waitForSelector("#grid .cell"); await bekle(300);
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sel|sec/.test(x.className) && !/gradient/.test(x.getAttribute("style"))).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      await p.click("#spRez"); await bekle(1400); return g; }
    await p.click("#next"); await bekle(500);
  }
}

(async () => {
  const b = await webkit.launch();
  // ---------- 51.1 pencerenin üstü güvenli alanın altında; yapışkan başlık + Kapat ----------
  for (const [w, h, sat] of [[390, 844, 47], [375, 667, 20]]) {
    let p = await sayfa(b, { w, h, sat });
    await p.click("#villalar button.kart >> nth=0"); await bekle(900);
    await p.click("#siradaki .sirKart"); await bekle(900);
    await enAlta(p); await bekle(500);
    let s = await pencere(p);
    await p.screenshot({ path: `${KLAS}/511-siradaki-alt-${w}.png` });
    kontrol(`${w}×${h}: Sıradaki penceresi en altta — başlık çubuğu güvenli alanın altında (${sat}+12)`, s.bas && s.bas[1] >= sat + 12 - 1 && s.kaydi, JSON.stringify(s));
    kontrol(`${w}×${h}: "Kapat" görünür, ≥44×44, güvenli alanın içinde`, s.x && s.x[1] >= sat && s.x[2] >= 44 && s.x[3] >= 44, JSON.stringify(s.x));
    await p.evaluate(() => document.querySelector(".overlay .x").click()); await bekle(600);
    await p.context().close();

    p = await sayfa(b, { w, h, sat });
    await p.click("#villalar button.kart >> nth=1"); await bekle(900);
    await formAc(p);
    await enAlta(p); await bekle(500);
    s = await pencere(p);
    await p.screenshot({ path: `${KLAS}/511-yeni-rez-alt-${w}.png` });
    kontrol(`${w}×${h}: Yeni rezervasyon en altta — başlık "${s.baslik}" güvenli alanın altında`, s.bas && s.bas[1] >= sat + 12 - 1 && /Yeni rezervasyon/.test(s.baslik), JSON.stringify(s.bas));
    // aşağı çekip kapatma hâlâ çalışıyor (içerik en üstteyken)
    await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); l[l.length - 1].scrollTop = 0; }); await bekle(300);
    const bx = s.bas;
    await p.evaluate(async ([x, y]) => {
      const el = document.elementFromPoint(x, y);
      const ev = (tur, dy) => { const e = new Event(tur, { bubbles: true, cancelable: true }); const t = [{ clientX: x, clientY: y + dy, identifier: 1, target: el }];
        Object.defineProperty(e, "touches", { value: tur === "touchend" ? [] : t }); Object.defineProperty(e, "changedTouches", { value: t }); el.dispatchEvent(e); };
      ev("touchstart", 0); for (let i = 1; i <= 12; i++) { await new Promise(r => requestAnimationFrame(r)); ev("touchmove", 30 * i); } ev("touchend", 360);
    }, [bx[0] + 40, bx[1] + bx[3] + 30]);
    await bekle(700);
    kontrol(`${w}×${h}: aşağı çekince pencere kapanıyor (41.5)`, !(await p.$(".overlay:not(.kapaniyor)")));
    kontrol(`${w}×${h}: sayfa hatası yok`, !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ---------- 51.2 ay sonu: giriş seçiliyken ay değişince seçim kalır; alt satırdaki sonraki ay günleri dokunulabilir ----------
  {
    const p = await sayfa(b, { demo: FIYATLI });
    // ay sonu + sonraki ayın ilk 3 günü boş olan villa / ay
    let bulundu = null;
    {
      await p.click("#villalar button.kart >> nth=0"); await bekle(800);
      for (let ay = 0; ay < 10 && !bulundu; ay++) {
        bulundu = await p.evaluate(() => {
          const g = [...document.querySelectorAll("#grid .cell")], ic = g.filter(x => !x.classList.contains("disAy"));
          const son = ic[ic.length - 1], d = new Date(son.dataset.k), k = n => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
          const bos = kk => { const c = document.querySelector('#grid .cell[data-k="' + kk + '"]'); return !c || (!/full|ops|dis[^A]|gecmis/.test(c.className) && !/gradient/.test(c.getAttribute("style"))); };
          if (son.classList.contains("gecmis")) return null;
          // çıkış günü bu ayın görünümünde (son satırdaki soluk sonraki ay günü) olmalı; sonraki ayın görünümünde de giriş günü görünsün
          if (!document.querySelector('#grid .cell.disAy[data-k="' + k(3) + '"]') || d.getDay() === 0) return null;
          return [0, 1, 2, 3].every(n => bos(k(n))) ? [son.dataset.k, k(3)] : null;
        });
        if (!bulundu) { await p.click("#next"); await bekle(400); }
      }
    }
    kontrol("ay sonu + sonraki ayın ilk günleri boş bir tarih bulundu", !!bulundu, String(bulundu));
    if (bulundu) {
      const [gir, cik] = bulundu;
      // A) ok düğmesiyle sonraki aya geç
      await p.click(`#grid .cell[data-k="${gir}"]`); await bekle(400);
      await p.click("#next"); await bekle(500);
      const alt = await p.evaluate(() => document.querySelector("#secPanel .spBas") && document.querySelector("#secPanel").textContent);
      kontrol("ay değişince alt çubuk kalıyor (\"Çıkış gününü seçin · Giriş: …\")", /Çıkış gününü seçin/.test(alt || ""), (alt || "").slice(0, 60));
      const girOnc = await p.evaluate(k => { const c = document.querySelector(`#grid .cell[data-k="${k}"]`); return c ? c.className : "yok"; }, gir);
      await p.click(`#grid .cell[data-k="${cik}"]:not(.disAy)`); await bekle(600);
      let sp = await p.evaluate(() => document.querySelector("#secPanel .spBas").textContent);
      kontrol("A) giriş → sonraki ay → çıkış: aralık tamamlandı (3 gece)", /3 gece/.test(sp), sp + " · önceki ayın son günü hücresi: " + girOnc);
      const boya = await p.evaluate(([g, c]) => [g, c].map(k => { const e = document.querySelector(`#grid .cell[data-k="${k}"]`); return e ? e.className : "yok"; }), [gir, cik]);
      await (await p.$("#takvim")).screenshot({ path: `${KLAS}/512-iki-ay-sonraki-ay.png` });
      kontrol("seçim iki ayı kapsıyor, bu ayda da doğru boyanıyor", /secBas/.test(boya[0]) && /secSon/.test(boya[1]), boya.join(" | "));
      await p.click("#prev"); await bekle(500);
      const boya2 = await p.evaluate(([g, c]) => [g, c].map(k => { const e = document.querySelector(`#grid .cell[data-k="${k}"]`); return e ? e.className : "yok"; }), [gir, cik]);
      await (await p.$("#takvim")).screenshot({ path: `${KLAS}/512-iki-ay-onceki-ay.png` });
      kontrol("önceki ayda da doğru boyanıyor (giriş + alt satırdaki soluk sonraki ay günleri)", /secBas/.test(boya2[0]) && /secSon/.test(boya2[1]) && /disAy/.test(boya2[1]), boya2.join(" | "));
      await p.click("#spKapat"); await bekle(500);
      // B) ay değiştirmeden: alt satırdaki soluk sonraki ay gününe dokun
      await p.click(`#grid .cell[data-k="${gir}"]`); await bekle(400);
      await p.click(`#grid .cell.disAy[data-k="${cik}"]`); await bekle(600);
      sp = await p.evaluate(() => document.querySelector("#secPanel .spBas").textContent);
      kontrol("B) ay değiştirmeden alt satırdaki gün: aralık tamamlandı (3 gece)", /3 gece/.test(sp), sp);
      await (await p.$("#secPanel")).screenshot({ path: `${KLAS}/515-secim-cubugu-390.png` });
      const sc = await p.evaluate(() => { const t = document.querySelector("#secPanel .spToplam"), d = document.querySelector("#secPanel .spDep");
        return { t: t && t.textContent, bg: t && getComputedStyle(t).backgroundImage, renk: t && getComputedStyle(t).color, kal: t && getComputedStyle(t).fontWeight, dep: d && d.textContent }; });
      kontrol("51.5 seçim çubuğu: tutar vurgulu (dolgu, koyu yeşil, kalın), depozito altta ayrı satırda", /15\.000/.test(sc.t) && /gradient/.test(sc.bg) && +sc.kal >= 600 && /Depozito ayrıca alınır/.test(sc.dep || ""), JSON.stringify(sc));
    }
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ---------- 51.3 / 51.4 ücret kartı tek satır (normal ve çok büyük yazı) ----------
  for (const yazi of ["", "cokbuyuk"]) {
    const p = await sayfa(b, { demo: FIYATLI, yazi });
    await p.click("#villalar button.kart >> nth=1"); await bekle(900);
    await formAc(p);
    const uc = await p.$("#f-ucret"); await uc.scrollIntoViewIfNeeded(); await bekle(300);
    const ol = await p.evaluate(() => {
      const el = document.getElementById("f-ucret"), r = e => e.getBoundingClientRect(), sonuc = [];
      el.querySelectorAll(".ucSatir").forEach(s => { const a = s.querySelector(".ucAd"), d = s.querySelector(".ucDeger"), g = s.querySelector(".ucDegis");
        if (!a || !d) return; sonuc.push({ ad: a.textContent.trim(), tekSatir: Math.abs(r(a).top + r(a).height / 2 - (r(d).top + r(d).height / 2)) < 14,
          binmez: r(a).right <= r(d).left + 1 && (!g || r(d).right <= r(g).left + 1), gH: g ? Math.round(r(g).height) : null }); });
      return { sinif: el.className, satir: sonuc };
    });
    await uc.screenshot({ path: `${KLAS}/513-ucret-kart-${yazi || "normal"}-390.png` });
    kontrol(`51.3 ${yazi || "normal"} yazı: her ücret satırında ad · tutar · Değiştir aynı satırda, üst üste binmiyor`,
      ol.satir.length >= 2 && ol.satir.every(x => x.tekSatir && x.binmez) && ol.satir.every(x => x.gH == null || x.gH >= 44), JSON.stringify(ol));
    // satır içi düzenleme: alan + Tamam tek satırda
    await p.click('[data-ud="geceler"]'); await bekle(400);
    const ac = await p.evaluate(() => { const i = document.getElementById("f-u-geceler"), t = document.querySelector('[data-ut="geceler"]');
      if (!i || !t) return null; const a = i.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.abs(a.top - b.top) < 6 && a.right <= b.left; });
    await uc.screenshot({ path: `${KLAS}/513-ucret-duzenle-${yazi || "normal"}-390.png` });
    kontrol(`51.3 ${yazi || "normal"} yazı: "Değiştir" açılınca alan + Tamam tek satırda`, ac === true);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ---------- 51.6 bildirim kartı + titreşim ----------
  {
    const p = await sayfa(b, { native: true });
    await p.evaluate(() => { window.__T = []; __bildir("Rezervasyon kaydedildi", 6000, "basari"); }); await bekle(700);
    await p.screenshot({ path: `${KLAS}/516-bildirim-basari-390.png`, clip: { x: 0, y: 560, width: 390, height: 284 } });
    let t = await p.evaluate(() => window.__T.splice(0));
    const k = await p.evaluate(() => { const e = document.querySelector(".bildirim.bkart.bk-basari"), c = getComputedStyle(e);
      return { bg: c.backgroundColor, ik: !!e.querySelector(".bkIk svg"), alt: Math.round(innerHeight - e.getBoundingClientRect().bottom) }; });
    kontrol("51.6 başarı: beyaz kart, solda simge, sekme çubuğunun üstünde; titreşim notification SUCCESS", k.bg === "rgb(255, 255, 255)" && k.ik && k.alt > 60 && t.includes("notification SUCCESS"), JSON.stringify(k) + " " + t.join(","));
    await p.evaluate(() => __bildir("Kapak yapmak için tek fotoğraf seçin.", 6000, "uyari")); await bekle(500);
    t = await p.evaluate(() => window.__T.splice(0));
    kontrol("uyarı bildirimi → notification WARNING", t.includes("notification WARNING"), t.join(","));
    await p.evaluate(() => __bildir("Yenilenemedi. İnternetinizi kontrol edin.", 6000, "hata")); await bekle(500);
    await p.screenshot({ path: `${KLAS}/516-bildirim-hata-390.png`, clip: { x: 0, y: 560, width: 390, height: 284 } });
    t = await p.evaluate(() => window.__T.splice(0));
    kontrol("hata bildirimi → notification ERROR", t.includes("notification ERROR"), t.join(","));
    // aşağı itince hemen kapanır
    const r = await p.evaluate(() => { const e = document.querySelector(".bildirim.bk-hata:not(.gidiyor)").getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; });
    await p.mouse.move(r[0], r[1]); await p.mouse.down(); await p.mouse.move(r[0], r[1] + 20, { steps: 4 }); await p.mouse.move(r[0], r[1] + 50, { steps: 4 }); await p.mouse.up();
    await bekle(350);
    kontrol("aşağı itilen bildirim hemen kapanıyor", !(await p.$(".bildirim.bk-hata:not(.gidiyor)")));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ---------- 51.7 rehber: ok yok, kuyruk + bir kez yayılan halka ----------
  {
    const p = await sayfa(b);
    await p.evaluate(() => document.getElementById("turTekrarBtn").click()); await bekle(1600);
    for (let i = 0; i < 4; i++) {   // hedefli ilk adıma kadar ilerle
      const d = await p.evaluate(() => { const o = document.querySelector(".rh:not(.kapaniyor)"); return o && !o.classList.contains("yok"); });
      if (d) break; await p.click(".rh:not(.kapaniyor) .rhIleri"); await bekle(900);
    }
    const r = await p.evaluate(() => { const o = document.querySelector(".rh:not(.kapaniyor)"), ok = o.querySelector(".rhOk");
      return { kuyruk: ok && ok.querySelector("path").getAttribute("fill"), boy: ok && ok.getBoundingClientRect().height, gorunur: ok && getComputedStyle(ok).display !== "none",
        halka: !!o.querySelector(".rhHalka"), anim: o.querySelector(".rhHalka").getAnimations().length }; });
    await p.screenshot({ path: `${KLAS}/517-rehber-kuyruk-390.png` });
    kontrol("51.7 yeşil ok yerine baloncukla aynı renkte küçük kuyruk", r.kuyruk === "#fff" && r.boy <= 12 && r.gorunur, JSON.stringify(r));
    await bekle(1200);
    const an = await p.evaluate(() => document.querySelector(".rh .rhHalka").getAnimations().length);
    kontrol("halka bir kez yayılıp söndü, sürekli yanıp sönmüyor", an === 0);
    // adım geçişi: eski ve yeni yazı aynı anda görünmez
    const gecis = await p.evaluate(async () => {
      const o = document.querySelector(".rh:not(.kapaniyor)"); o.querySelector(".rhIleri").click();
      const l = []; const t0 = performance.now();
      while (performance.now() - t0 < 300) { await new Promise(r => requestAnimationFrame(r));
        const e = o.querySelector(".rhMetinEski"), m = o.querySelector(".rhMetin");
        const oe = e ? +getComputedStyle(e).opacity : 0, om = +getComputedStyle(m).opacity; l.push(Math.min(oe, om)); }
      return Math.max.apply(null, l);
    });
    kontrol("adım geçişinde eski yazı sönmeden yenisi görünmüyor (ikisinin birden en fazla görünürlüğü < 0.15)", gecis < 0.15, gecis.toFixed(2));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
