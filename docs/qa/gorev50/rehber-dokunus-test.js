// Görev 50 — rehberde hiçbir dokunuş sessizce ölmesin + belge hata metni (webkit, dokunmatik). Veritabanı / ağ yok:
// veri "Geri yükle" ile (docs/appstore/demo-yedek.json), rezervasyon-oku cevabı testte verilir.
// Kullanım: node docs/qa/gorev50/rehber-dokunus-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const CALISMIYOR = "Belge okuma şu an çalışmıyor. Biraz sonra tekrar deneyin ya da bilgileri elle girin.";

async function sayfa(b, o = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    if (o.yardimKapali) localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    if (o.rezGoruldu) localStorage.setItem("vt-ipucu:yerel", JSON.stringify({ g: { rez: 1 }, y: {}, k: 0 }));
    if (o.onayli) localStorage.setItem("vt-belge-onay", "evet");
    if (!o.bulutSor) localStorage.setItem("vt-belge-bulut", "evet");   // 64.1: tek seferlik bulut onayı verilmiş sayılır
  }, o);
  const p = await ctx.newPage();
  // "ResizeObserver loop completed…" WebKit'in zararsız bildirimi (uygulama hatası değil; Görev 49 testinde de ara sıra çıkıyor)
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.cevap = null;
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    const c = p.cevap || { durum: 404, cors: false, govde: "" };
    const h = c.cors ? { "access-control-allow-origin": "*" } : {};
    r.fulfill({ status: c.durum, headers: h, contentType: "text/plain", body: c.govde }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  return p;
}
const rh = p => p.evaluate(() => {
  const o = document.querySelector(".rh:not(.kapaniyor)"); if (!o) return null;
  const d = o.querySelector(".rhDelik").getBoundingClientRect(), b = o.querySelector(".rhBalon").getBoundingClientRect();
  return { metin: o.querySelector(".rhMetin").textContent, delik: o.classList.contains("yok") ? null : [d.left, d.top, d.width, d.height],
    balon: [b.left, b.top, b.right, b.bottom], duraklat: o.classList.contains("duraklat") };
});
const merkez = d => [d[0] + d[2] / 2, d[1] + d[3] / 2];
const icinde = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
const bildirim = p => p.evaluate(() => [...document.querySelectorAll(".bildirim")].map(x => x.textContent).join(" | "));
const dokun = async (p, sec) => { const k = await (await p.$(sec)).boundingBox(); await p.touchscreen.tap(k.x + k.width / 2, k.y + k.height / 2); };
async function formAc(p) {
  await p.click("#villalar button.kart >> nth=1"); await p.waitForSelector("#grid .cell"); await bekle(700);
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not([disabled])")].filter(x => x.dataset.k > bug && !x.querySelector(".bar, .rz") && !/dolu|giris|cikis|full|half|yarim/.test(x.className)).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      const sp = await p.$("#spRez"); if (sp) { await sp.click(); await bekle(1400); } return g; }
    await p.click("#next"); await bekle(500);
  }
}

(async () => {
  const b = await webkit.launch();
  // ---------- 1) İlk açılış tanıtımı: deliğe 1 dokunuş ilerletir; gri alana 1 dokunuş rehberi kapatır ----------
  let p = await sayfa(b);
  await p.evaluate(() => document.getElementById("turTekrarBtn").click()); await bekle(1500);
  const sonuc = [];
  for (let i = 0; i < 6; i++) {
    const s = await rh(p); if (!s) break;
    if (!s.delik) { await dokun(p, ".rh:not(.kapaniyor) .rhIleri"); await bekle(900); sonuc.push("deliksiz adım: İleri"); continue; }
    const [x, y] = merkez(s.delik); await p.touchscreen.tap(x, y); await bekle(900);
    const s2 = await rh(p);
    sonuc.push(!s2 ? "bitti" : s2.metin !== s.metin ? "ilerledi" : "OLMADI");
  }
  kontrol("tanıtım: her adımda deliğe ilk dokunuşta ilerliyor", sonuc.length >= 3 && !sonuc.includes("OLMADI") && !(await rh(p)), sonuc.join(", "));
  // yeniden aç, gri alana dokun: rehber kapanır, bildirim çıkar, dokunuş arkadaki öğeye GEÇMEZ
  await p.evaluate(() => document.getElementById("turTekrarBtn").click()); await bekle(1500);
  let s = await rh(p);
  const nokta = [[195, 200], [40, 300], [350, 300], [195, 120]].find(([x, y]) => !icinde(s.balon, x, y) &&
    !(s.delik && icinde([s.delik[0], s.delik[1], s.delik[0] + s.delik[2], s.delik[1] + s.delik[3]], x, y)));
  const arkada = await p.evaluate(([x, y]) => { window.__tik = 0; document.addEventListener("click", () => window.__tik++);
    const e = document.elementFromPoint(x, y); return e ? e.tagName + "." + e.className : "-"; }, nokta);
  await p.screenshot({ path: KLAS + "/502-gri-once-390.png" });
  await p.touchscreen.tap(nokta[0], nokta[1]); await bekle(500);
  const bl = await bildirim(p);
  await p.screenshot({ path: KLAS + "/502-gri-sonra-390.png" });
  kontrol("gri alana 1 dokunuş: rehber kapandı + bildirim", !(await rh(p)) && /Rehber kapandı\. Devam etmek için \? düğmesine dokunun\./.test(bl), bl);
  kontrol("gri alana dokunuş arkaya geçmedi", (await p.evaluate(() => window.__tik)) === 0, "arkadaki: " + arkada);
  kontrol("Yardımlı mod değişmedi", await p.evaluate(() => Rehber.modAcik()));
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  // ---------- 2) Rehber açıkken tek seferlik bulut onayı (64.1): telefonda okunamayan belgede "Oku" → onay penceresi ----------
  // Seçenekler artık soru sormadan ilk dokunuşta açılır; onay yalnız belge buluta gidecekse çıkar. Rehber pencere açıkken durur,
  // Tamam / Vazgeç ilk dokunuşta çalışır.
  p = await sayfa(b, { bulutSor: true });
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  await formAc(p);
  s = await rh(p);
  kontrol("rezervasyon rehberi açık", !!s, s && s.metin);
  await p.evaluate(() => document.querySelector('[data-bd="metin"]').click()); await bekle(500);
  kontrol("'Metin yapıştır' soru sormadan açıldı", !(await p.$(".belgeOnayKatman")) && await p.evaluate(() => !document.getElementById("bd-metinAlan").classList.contains("hide")));
  const okut = async () => { if (await p.evaluate(() => document.getElementById("bd-metinAlan").classList.contains("hide"))) { await p.evaluate(() => document.querySelector('[data-bd="metin"]').click()); await bekle(400); }
    await p.fill("#bd-metin", "Merhaba, 3 gece için yer var mı? Ahmet"); await p.evaluate(() => document.getElementById("bd-oku").click()); await bekle(700); };
  await okut();
  s = await rh(p);
  await p.screenshot({ path: KLAS + "/502-onay-rehber-390.png" });
  kontrol("telefonda okunamayan metin → onay penceresi; rehber duraklıyor", !!(await p.$(".belgeOnayKatman")) && (!s || s.duraklat), s ? "duraklat " + s.duraklat : "rehber yok");
  await dokun(p, "#bo-vaz"); await bekle(500);
  s = await rh(p);
  kontrol("Vazgeç ilk dokunuşta kapatıyor; belge gönderilmedi, onay kaydedilmedi", !(await p.$(".belgeOnayKatman")) && await p.evaluate(() => localStorage.getItem("vt-belge-bulut") !== "evet"));
  kontrol("rehber kaldığı yerden sürüyor (duraklama kalktı)", !s || !s.duraklat, s ? s.metin : "rehber yok");
  await okut();
  kontrol("sonraki okumada onay yine soruluyor", !!(await p.$(".belgeOnayKatman")));
  await dokun(p, "#bo-tamam"); await bekle(500);
  kontrol("Tamam ilk dokunuşta çalışıyor (pencere kapandı, cihazda hatırlandı)", !(await p.$(".belgeOnayKatman")) && await p.evaluate(() => localStorage.getItem("vt-belge-bulut") === "evet"));
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();
  // "Belgeden doldur" ipucu: düğmeye dokunmak ipucunu bitirir VE seçeneği ilk dokunuşta açar
  p = await sayfa(b, { rezGoruldu: true, bulutSor: true });
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  await formAc(p);
  s = await rh(p);
  kontrol("belge ipucu açık", !!s && /Airbnb/.test(s.metin), s && s.metin);
  await dokun(p, '[data-bd="metin"]'); await bekle(600);
  kontrol("ipucundayken seçeneğe 1 dokunuş: metin alanı açıldı, ipucu bitti, soru yok", !(await p.$(".belgeOnayKatman")) && !(await rh(p)) &&
    await p.evaluate(() => !document.getElementById("bd-metinAlan").classList.contains("hide")));
  await p.context().close();

  // ---------- 3) Belge hata metni ----------
  p = await sayfa(b, { yardimKapali: true, onayli: true });
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  await formAc(p);
  const gor = sec => p.evaluate(sec => { const e = document.querySelector(sec); return !!e && e.offsetParent !== null; }, sec);
  const oku = async () => {
    if (!(await gor("#bd-metin"))) await p.click('[data-bd="metin"]');
    await p.fill("#bd-metin", "deneme"); await p.click("#bd-oku"); await bekle(1200);
    return p.evaluate(() => document.getElementById("bd-sonuc").innerText.trim()); };
  await p.context().setOffline(true);
  let m = await oku();
  kontrol("çevrimdışı → internet metni", m === "İnternet bağlantısı gerekiyor.", m);
  await p.context().setOffline(false); await bekle(300);
  p.cevap = { durum: 404, cors: false, govde: "" };
  m = await oku();
  kontrol("çevrimiçi + CORS'suz 404 → 'şu an çalışmıyor'", m === CALISMIYOR, m);
  await p.screenshot({ path: KLAS + "/501-calismiyor-390.png" });
  p.cevap = { durum: 503, cors: true, govde: "" };
  m = await oku();
  kontrol("çevrimiçi + gövdesiz 503 → 'şu an çalışmıyor'", m === CALISMIYOR, m);
  p.cevap = { durum: 429, cors: true, govde: JSON.stringify({ hata: "Bugünlük belge okuma sınırına ulaştınız (30). Yarın tekrar deneyebilirsiniz." }) };
  m = await oku();
  kontrol("sunucunun {hata} metni aynen", /sınırına ulaştınız/.test(m), m);
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
