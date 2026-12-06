// Görev 60 — bildirime dokununca hızlı pencereler (60.1–60.3), aylık rapor → Gelir & gider (60.5), uygulama içi kart (60.6),
// Hesap → Bildirimler düzeyi (60.4), bakıcı akışı (ödeme / depozito RPC). webkit, 390 px.
// iPhone ortamı sahte: html "native" sınıfı + sahte VTNative.push; bildirime dokunma "vt-push-dokundu" olayıyla (native.js'nin
// gönderdiği olay), uygulama kapalıyken açılış bekleyenDokunus + pushRezAc ile. Sunucu istekleri (Supabase) testte yakalanır;
// veritabanına dokunulmaz. Veri "Geri yükle" ile (demo yedeği).
// Kullanım: node docs/qa/gorev60/gorev60-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const RB_A = "00000000-0000-4000-8000-0000000000a1", RB_C = "00000000-0000-4000-8000-0000000000c1", RB_D = "00000000-0000-4000-8000-0000000000d1";
const ZEYTIN = "5dd0d3c6-294a-4741-b83b-0386644a8957", LAVANTA = "6bd5ea51-aaa8-4f4d-8e96-52042b940854", DENIZ = "db1ad48e-fcd9-4294-8e26-bec6ec102483";
const bugun = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
const gunEkle = (k, n) => { const d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const gecenAy = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return { k: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), ad: AYLAR[d.getMonth()] + " " + d.getFullYear() }; })();

async function sayfa(b, ayar) {
  ayar = ayar || {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__DT=function(){ return DT; }; window.__S=function(){ return S; }; var BELGE={ is:null,");
    t = t.replace("  function pushEylem(d){", "  window.__pushRezAc=function(){ pushRezAc(); }; window.__hesapCiz=function(){ hesapEkranCiz(); };\n  function pushEylem(d){");
    t = t.replace("    var d=new Date(Date.now()+3*36e5);", "    var d=new Date((window.__SIMDI||Date.now())+3*36e5);");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
    localStorage.setItem("vt-bildirim-soruldu", JSON.stringify({ n: 2, t: Date.now(), r: 0 }));
  });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istek = [];
  // Supabase: varsayılan boş cevap; testler kendi cevaplarını p.cevaplar'a yazar
  p.cevaplar = {};
  await p.route(/\/(rest|functions|auth)\/v1\//, async r => {
    const u = new URL(r.request().url()), yol = u.pathname.replace(/^.*\/(rest|functions|auth)\/v1\//, "") + decodeURIComponent(u.search);
    const govde = r.request().postData();
    p.istek.push({ yol, yontem: r.request().method(), govde: govde ? (() => { try { return JSON.parse(govde); } catch (e) { return govde; } })() : null });
    const yt = r.request().method(), c = p.cevaplar[yt + " " + yol.split("?")[0]] || p.cevaplar[yol.split("?")[0]];
    if (c) return r.fulfill({ status: c.status || 200, contentType: "application/json", body: typeof c.body === "string" ? c.body : JSON.stringify(c.body) }).catch(() => {});
    r.fulfill({ status: 200, contentType: "application/json", body: "[]" }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => {
    VT.oturum = { access_token: "test" };
    document.documentElement.classList.add("native", "native-ios");
    window.VTNative = window.VTNative || {};
    window.VTNative.push = { token: null, bekleyenDokunus: null, tazele: () => Promise.resolve(), durum: () => Promise.resolve("granted"),
      iste: () => Promise.resolve("granted"), kapat: () => Promise.resolve() };
  });
  if (ayar.simdi) await p.evaluate(t => { window.__SIMDI = t; }, ayar.simdi);
  await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 15000 });   // açılış perdesi kalksın
  await sekme(p, 1); await sekme(p, 0);
  return p;
}
const sekme = async (p, i) => { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); };
const dokun = async (p, d, ms) => { await p.evaluate(d => window.dispatchEvent(new CustomEvent("vt-push-dokundu", { detail: d })), d); await bekle(ms || 1100); };
const pencere = p => p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); const o = l[l.length - 1];
  return o ? { hizli: o.classList.contains("hizliPencere"), t: o.innerText.replace(/\s+/g, " "), s2: !!o.querySelector(".akisIc.ikinci") } : null; });
const gorunur = (p, sel) => p.evaluate(sel => { const e = document.querySelector(".overlay:not(.kapaniyor) " + sel); if (!e) return false;
  const k = e.getBoundingClientRect(); return k.width > 0 && k.height > 0 && k.left >= -1 && k.right <= innerWidth + 1 && getComputedStyle(e).visibility !== "hidden"; }, sel);
const bas = async (p, sel, ms) => { await p.evaluate(sel => document.querySelector(".overlay:not(.kapaniyor) " + sel).click(), sel); await bekle(ms || 650); };
const rez = (p, vid, id) => p.evaluate(([vid, id]) => { const v = __S().villalar.find(x => x.id === vid); const r = v.rez.find(x => x.id === id);
  return r ? JSON.parse(JSON.stringify(r)) : null; }, [vid, id]);
const basari = p => p.evaluate(() => [...document.querySelectorAll(".bildirim.bk-basari")].map(x => x.innerText.replace(/\s+/g, " ")).join(" | "));
const bildirimTemizle = p => p.evaluate(() => document.querySelectorAll(".bildirim").forEach(x => x.remove()));
const kapatHepsi = async p => { await p.evaluate(() => document.querySelectorAll(".overlay").forEach(x => x.remove())); await bekle(200); };
// rezervasyon: tutar 8.000 (konaklama), depozito 5.000, kapora 2.800 → girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)
const yeniRez = (id, ad, g, c, ek) => Object.assign({ id, start: g, end: c, guest: ad, phone: "", people: "2", note: "", color: "#7A3E9D", kaynak: "direkt",
  tutar: 8000, ekUcret: 0, depozito: { tutar: 5000 }, odemeler: [{ id: id.length > 20 ? id.replace(/.$/, "f") : "k-" + id, tutar: 2800, tarih: gunEkle(g, -20), not: "Kapora" }], odenen: 2800 }, ek || {});
const ekle = (p, vid, l) => p.evaluate(([vid, l]) => { const v = __S().villalar.find(x => x.id === vid); l.forEach(r => v.rez.push(r)); }, [vid, l]);

(async () => {
  const b = await webkit.launch();
  // ---------- 60.1 + 60.2: 15:00 bildirimine dokununca "Kalan ödemeyi aldınız mı?" → "Misafiri villaya yerleştirdiniz mi?" ----------
  {
    const p = await sayfa(b, { simdi: Date.parse(bugun + "T12:00:00Z") });   // TR 15:00
    const c = gunEkle(bugun, 4);
    await ekle(p, ZEYTIN, [yeniRez("rz-a", "Ayşe Yılmaz", bugun, c), yeniRez("rz-b", "Mehmet Kaya", bugun, c), yeniRez("rz-c", "Zeynep Ak", bugun, c),
      yeniRez("rz-d", "Can Er", bugun, c), yeniRez("rz-e", "Elif Su", bugun, c, { odemeler: [{ id: "k-e", tutar: 13000, tarih: gunEkle(bugun, -20), not: "" }], odenen: 13000 }),
      yeniRez("rz-g", "Gizem Ova", bugun, c)]);
    // tam tutar
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-a" });
    let w = await pencere(p);
    kontrol("60.1 eylem=yerlestir → hızlı pencere açılır (villa sayfası altta)", w && w.hizli && /Ayşe Yılmaz/.test(w.t) && await p.evaluate(() => !document.getElementById("takvim").classList.contains("hide")), w && w.t.slice(0, 90));
    kontrol("60.2 adım 1: 'Kalan ödemeyi aldınız mı?' + büyük '10.200 ₺'", /Kalan ödemeyi aldınız mı\?/.test(w.t) &&
      await p.evaluate(() => document.querySelector(".overlay:not(.kapaniyor) .hzTutar").innerText.replace(/\s/g, " ") === "10.200 ₺"));
    kontrol("60.2 küçük yazı: 'Kapora 2.800 ₺ önceden alındı · 5.000 ₺ depozito dahil'", /Kapora 2\.800\s₺ önceden alındı · 5\.000\s₺ depozito dahil/.test(w.t), (w.t.match(/Kapora.{0,60}/) || [""])[0]);
    kontrol("60.2 düğmeler: [Evet, 10.200 ₺ aldım] · [Başka tutar aldım] · [Henüz almadım]", /Evet, 10\.200\s₺ aldım/.test(w.t) && /Başka tutar aldım/.test(w.t) && /Henüz almadım/.test(w.t));
    kontrol("60.2 başlık: villa adı · Bugün · Giriş 16:00", /Bugün · Giriş 16:00/.test(w.t), (w.t.match(/.{0,30}Bugün.{0,20}/) || [""])[0]);
    await p.screenshot({ path: KLAS + "/601-yerlestir-adim1-390.png" });
    await bas(p, "#hz-tam");
    w = await pencere(p);
    kontrol("60.2 'Evet, aldım' → adım 2 'Misafiri villaya yerleştirdiniz mi?' (✓ 10.200 ₺ alındı)", w.s2 && /Misafiri villaya yerleştirdiniz mi\?/.test(w.t) && /10\.200\s₺ alındı/.test(w.t) && await gorunur(p, "#hz-evet"));
    kontrol("60.2 adım 2'de henüz hiçbir şey yazılmadı", (await rez(p, ZEYTIN, "rz-a")).odemeler.length === 1 && !(await rez(p, ZEYTIN, "rz-a")).girisOnay);
    await p.screenshot({ path: KLAS + "/602-yerlestir-adim2-390.png" });
    await bas(p, "#hz-evet", 900);
    let r = await rez(p, ZEYTIN, "rz-a");
    kontrol("60.2 'Evet, yerleştirdim' → giriş onayı + 10.200 ₺ ödeme (mevcut yere: r.odemeler)", !!r.girisOnay && r.odemeler.length === 2 && r.odemeler[1].tutar === 10200 && r.odenen === 13000,
      "onay=" + !!r.girisOnay + " ödemeler=" + r.odemeler.map(o => o.tutar).join("+"));
    kontrol("60.2 pencere kapanır, başarı kartı 'Ayşe Yılmaz yerleştirildi · 10.200 ₺ alındı'", !(await pencere(p)) && /Ayşe Yılmaz yerleştirildi · 10\.200\s₺ alındı/.test(await basari(p)), await basari(p));
    await p.screenshot({ path: KLAS + "/603-yerlestir-basari-390.png" });
    await bildirimTemizle(p);
    // başka tutar
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-b" });
    await bas(p, "#hz-baska", 400);
    kontrol("60.2 'Başka tutar aldım' → tutar alanı açılır", await gorunur(p, "#hz-tutar"));
    await bas(p, "#hz-baskaTamam", 500);
    kontrol("60.2 boş tutarla 'Devam' → uyarı, adım 1'de kalır", await p.evaluate(() => /Alınan tutarı girin/.test(document.body.innerText)));
    await p.evaluate(() => { const l = [...document.querySelectorAll(".overlay")]; const u = l.find(o => /Alınan tutarı girin/.test(o.innerText) && !o.classList.contains("hizliPencere")); if (u) u.querySelector("button.big").click(); });
    await bekle(400);
    await p.fill(".hizliPencere #hz-tutar", "8000");
    await p.screenshot({ path: KLAS + "/604-yerlestir-baska-tutar-390.png" });
    await bas(p, "#hz-baskaTamam");
    w = await pencere(p);
    kontrol("60.2 başka tutar: adım 2'de '8.000 ₺ alındı · 2.200 ₺ eksik'", w.s2 && /8\.000\s₺ alındı · 2\.200\s₺ eksik/.test(w.t), (w.t.match(/8\.000.{0,30}/) || [""])[0]);
    await p.screenshot({ path: KLAS + "/605-yerlestir-eksik-390.png" });
    await bas(p, "#hz-evet", 900);
    r = await rez(p, ZEYTIN, "rz-b");
    kontrol("60.2 başka tutar kaydı: 8.000 ₺ ödeme + giriş onayı", !!r.girisOnay && r.odemeler.length === 2 && r.odemeler[1].tutar === 8000);
    await bildirimTemizle(p);
    // henüz almadım
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-c" });
    await bas(p, "#hz-almadim");
    w = await pencere(p);
    kontrol("60.2 'Henüz almadım' → adım 2, 'Ödeme alınmadı · 10.200 ₺ alınacak'", w.s2 && /Ödeme alınmadı · 10\.200\s₺ alınacak/.test(w.t));
    await p.screenshot({ path: KLAS + "/606-yerlestir-almadim-390.png" });
    await bas(p, "#hz-evet", 900);
    r = await rez(p, ZEYTIN, "rz-c");
    kontrol("60.2 'Henüz almadım' + 'Evet' → yalnız giriş onayı, ödeme yazılmaz", !!r.girisOnay && r.odemeler.length === 1 && /Zeynep Ak yerleştirildi$/.test((await basari(p)).trim()), await basari(p));
    await bildirimTemizle(p);
    // henüz gelmedi
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-d" });
    await bas(p, "#hz-tam");
    await bas(p, "#hz-gelmedi", 700);
    r = await rez(p, ZEYTIN, "rz-d");
    kontrol("60.2 'Henüz gelmedi' → pencere kapanır, HİÇBİR ŞEY yazılmaz", !(await pencere(p)) && !r.girisOnay && r.odemeler.length === 1);
    // kalan 0 → doğrudan adım 2
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-e" });
    w = await pencere(p);
    kontrol("60.2 kalan ödeme 0 → 1. adım atlanır, doğrudan 'Misafiri villaya yerleştirdiniz mi?'", w.s2 && await gorunur(p, "#hz-evet") && !(await gorunur(p, "#hz-tam")));
    await kapatHepsi(p);
    // zaten onaylı → ayrıntı (hızlı pencere değil)
    await dokun(p, { eylem: "yerlestir", villa_id: ZEYTIN, rezervasyon_id: "rz-a" });
    w = await pencere(p);
    kontrol("60.1 onay zaten verilmişse (başkası yerleştirdi) rezervasyon ayrıntısı açılır", w && !w.hizli && /Ayşe Yılmaz/.test(w.t));
    await kapatHepsi(p);
    // eylemsiz eski bildirim → ayrıntı
    await dokun(p, { villa_id: ZEYTIN, rezervasyon_id: "rz-d" });
    w = await pencere(p);
    kontrol("60.1 eylemsiz (eski) bildirim → rezervasyon ayrıntısı (eskisi gibi)", w && !w.hizli && /Can Er/.test(w.t));
    await kapatHepsi(p);
    // uygulama kapalıyken: bekleyenDokunus, veriler yüklenince
    await p.evaluate(() => { VTNative.push.bekleyenDokunus = { eylem: "yerlestir", villa_id: "5dd0d3c6-294a-4741-b83b-0386644a8957", rezervasyon_id: "rz-g" }; window.__pushRezAc(); });
    await bekle(1000);
    w = await pencere(p);
    kontrol("60.1 soğuk açılış (bekleyenDokunus) → aynı hızlı pencere", w && w.hizli && /Gizem Ova/.test(w.t) && await p.evaluate(() => VTNative.push.bekleyenDokunus === null));
    await kapatHepsi(p);
    // 60.6 uygulama açıkken: kart + dokununca aynı eylem
    await sekme(p, 0);
    await p.evaluate(() => window.dispatchEvent(new CustomEvent("vt-push-geldi", { detail: { baslik: "Villa Zeytin", metin: "Gizem Ova 1 saat içinde gelecek · Girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)",
      veri: { eylem: "yerlestir", villa_id: "5dd0d3c6-294a-4741-b83b-0386644a8957", rezervasyon_id: "rz-g" } } })));
    await bekle(500);
    const kart = await p.evaluate(() => { const e = document.querySelector(".bildirim.bkDokun"); return e ? { t: e.innerText.replace(/\s+/g, " "), ok: !!e.querySelector(".bkOk") } : null; });
    kontrol("60.6 uygulama açıkken bildirim kartı (başlık = villa adı) + sağda ok", kart && /^Villa Zeytin · Gizem Ova 1 saat içinde gelecek/.test(kart.t) && kart.ok, kart && kart.t.slice(0, 80));
    await p.screenshot({ path: KLAS + "/607-uygulama-ici-kart-390.png" });
    await p.evaluate(() => document.querySelector(".bildirim.bkDokun").click()); await bekle(1100);
    w = await pencere(p);
    kontrol("60.6 karta dokununca 60.2 hızlı penceresi açılır", w && w.hizli && /Gizem Ova/.test(w.t));
    await kapatHepsi(p);
    // Sıradaki'deki düğme de aynı pencereyi açar (TR 18:30: gelmesi bekleniyor)
    await p.evaluate(t => { window.__SIMDI = t; }, Date.parse(bugun + "T15:30:00Z"));
    await sekme(p, 1); await sekme(p, 0);
    await p.evaluate(id => document.querySelector('#villalar .kart[data-id="' + id + '"]').click(), ZEYTIN); await bekle(1200);
    const sirVar = await p.evaluate(() => !!document.querySelector('#siradaki [data-sir-eylem="yerlestir"]'));
    if (sirVar) {
      await p.evaluate(() => document.querySelector('#siradaki [data-sir-eylem="yerlestir"]').click()); await bekle(900);
      w = await pencere(p);
      kontrol("60.2 Sıradaki 'Yerleştir' → aynı hızlı pencere", w && w.hizli && /Kalan ödemeyi aldınız mı\?|Misafiri villaya yerleştirdiniz mi\?/.test(w.t), w && w.t.slice(0, 80));
      await kapatHepsi(p);
    } else kontrol("60.2 Sıradaki 'Yerleştir' düğmesi görünür", false);
    kontrol("sayfa hatası yok (60.2)", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 60.3: 10:30 "X çıktı mı? Depozitoyu iade ettiniz mi?" → çıktı → depozito ----------
  {
    const p = await sayfa(b, { simdi: Date.parse(bugun + "T07:30:00Z") });   // TR 10:30
    const g = gunEkle(bugun, -3), od = { odemeler: [{ id: "o1", tutar: 13000, tarih: g, not: "" }], odenen: 13000, girisOnay: new Date(Date.parse(g + "T13:10:00Z")).toISOString() };
    await ekle(p, LAVANTA, [yeniRez("rc-a", "Ali Veli", g, bugun, od), yeniRez("rc-b", "Banu Demir", g, bugun, od), yeniRez("rc-c", "Cem Yurt", g, bugun, od),
      yeniRez("rc-d", "Derya Göl", g, bugun, od), yeniRez("rc-e", "Efe Kar", g, bugun, { depozito: { tutar: 0 }, odemeler: [{ id: "o2", tutar: 8000, tarih: g, not: "" }], odenen: 8000 }),
      yeniRez("rc-f", "Fatih Su", g, bugun, od)]);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-a" });
    let w = await pencere(p);
    kontrol("60.3 eylem=cikis → hızlı pencere 'Ali V. çıktı mı?' + 'Depozito 5.000 ₺ iade edilecek'", w && w.hizli && /Ali V\. çıktı mı\?/.test(w.t) && /Depozito 5\.000\s₺ iade edilecek/.test(w.t), w && w.t.slice(0, 120));
    kontrol("60.3 düğmeler [Çıktı] · [Henüz çıkmadı]; başlık 'Bugün · Çıkış 10:00'", /Çıktı/.test(w.t) && /Henüz çıkmadı/.test(w.t) && /Bugün · Çıkış 10:00/.test(w.t));
    await p.screenshot({ path: KLAS + "/611-cikis-adim1-390.png" });
    await bas(p, "#hc-cikti");
    w = await pencere(p);
    kontrol("60.3 'Çıktı' → 'Depozitoyu iade ettiniz mi?' [Tamamını iade ettim] [Bir kısmını kestim] [Hiç iade etmedim]", w.s2 && /Depozitoyu iade ettiniz mi\?/.test(w.t) &&
      /Tamamını iade ettim/.test(w.t) && /Bir kısmını kestim/.test(w.t) && /Hiç iade etmedim/.test(w.t) && !(await rez(p, LAVANTA, "rc-a")).cikisOnay);
    await p.screenshot({ path: KLAS + "/612-cikis-depozito-390.png" });
    await bas(p, "#hc-kes", 400);
    await p.fill(".hizliPencere #hc-tutar", "2000"); await p.fill(".hizliPencere #hc-not", "Kırık bardak");
    await p.screenshot({ path: KLAS + "/613-cikis-kesinti-390.png" });
    await bas(p, "#hc-kesKaydet", 900);
    let r = await rez(p, LAVANTA, "rc-a");
    kontrol("60.3 'Bir kısmını kestim' 2.000 → depozito kaydı (kesildi, 2.000, not) + çıkış onayı", !!r.cikisOnay && r.depIade && r.depIade.durum === "kesildi" && r.depIade.kesilen === 2000 && r.depIade.not === "Kırık bardak",
      JSON.stringify(r.depIade));
    kontrol("60.3 başarı kartı 'Ali Veli çıktı · depozitodan 2.000 ₺ kesildi'", /Ali Veli çıktı · depozitodan 2\.000\s₺ kesildi/.test(await basari(p)), await basari(p));
    await p.screenshot({ path: KLAS + "/614-cikis-basari-390.png" });
    await bildirimTemizle(p);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-b" });
    await bas(p, "#hc-cikti"); await bas(p, "#hc-iade", 900);
    r = await rez(p, LAVANTA, "rc-b");
    kontrol("60.3 'Tamamını iade ettim' → depozito iade + çıkış onayı", !!r.cikisOnay && r.depIade && r.depIade.durum === "iade" && /Banu Demir çıktı · depozito iade edildi/.test(await basari(p)));
    await bildirimTemizle(p);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-c" });
    await bas(p, "#hc-cikti"); await bas(p, "#hc-yok", 900);
    r = await rez(p, LAVANTA, "rc-c");
    kontrol("60.3 'Hiç iade etmedim' → tutuldu (5.000) + çıkış onayı", !!r.cikisOnay && r.depIade && r.depIade.durum === "tutuldu" && r.depIade.kesilen === 5000);
    await bildirimTemizle(p);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-d" });
    await bas(p, "#hc-henuz", 700);
    r = await rez(p, LAVANTA, "rc-d");
    kontrol("60.3 'Henüz çıkmadı' → kapanır, hiçbir şey yazılmaz", !(await pencere(p)) && !r.cikisOnay && !r.depIade);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-e" });
    w = await pencere(p);
    kontrol("60.3 depozito yoksa küçük yazı yok", w && w.hizli && !/Depozito .* iade edilecek/.test(w.t));
    await bas(p, "#hc-cikti", 900);
    r = await rez(p, LAVANTA, "rc-e");
    kontrol("60.3 depozito yoksa 'Çıktı' doğrudan kaydeder (depozito adımı yok)", !!r.cikisOnay && !r.depIade && /Efe Kar çıktı$/.test((await basari(p)).trim()), await basari(p));
    await bildirimTemizle(p);
    await dokun(p, { eylem: "cikis", villa_id: LAVANTA, rezervasyon_id: "rc-f" });
    await bas(p, "#hc-cikti"); await bas(p, "#hc-kes", 400);
    await p.fill(".hizliPencere #hc-tutar", "6000");
    await bas(p, "#hc-kesKaydet", 600);
    r = await rez(p, LAVANTA, "rc-f");
    kontrol("60.3 kesinti depozitodan fazlaysa uyarı, kayıt yok", await p.evaluate(() => /sizdeki depozitodan fazla olamaz/.test(document.body.innerText)) && !r.cikisOnay && !r.depIade);
    await kapatHepsi(p);
    kontrol("sayfa hatası yok (60.3)", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 60.5: aylık rapor → Gelir & gider, geçen ay seçili, "PDF indir" görünür ----------
  {
    const p = await sayfa(b);
    await dokun(p, { eylem: "rapor", villa_id: LAVANTA, ay: gecenAy.k }, 1300);
    let k = await p.evaluate(() => ({ kasa: !document.getElementById("kasa").classList.contains("hide"), don: document.getElementById("donAd").textContent,
      mod: (document.querySelector("#kasaMod .on") || {}).dataset ? document.querySelector("#kasaMod .on").dataset.m : "",
      kart: (document.getElementById("kRaporKart") || {}).innerText || "", villa: document.getElementById("kasaAlt").textContent,
      pdfY: (document.getElementById("kRaporPdf") || { getBoundingClientRect: () => ({ bottom: 9999 }) }).getBoundingClientRect().bottom }));
    kontrol("60.5 eylem=rapor → Gelir & gider açılır, '" + gecenAy.ad + "' (Ay) seçili", k.kasa && k.don === gecenAy.ad && k.mod === "ay", k.don + " · " + k.mod);
    kontrol("60.5 bildirimdeki villa (Lavanta) açılır", /Lavanta/.test(k.villa), k.villa);
    kontrol("60.5 '" + gecenAy.ad + " raporu' kartı + 'PDF indir' ekranda (kaydırmadan)", new RegExp(gecenAy.ad + " raporu").test(k.kart) && /PDF indir/.test(k.kart) && k.pdfY < 844, k.kart.replace(/\s+/g, " ") + " · y=" + Math.round(k.pdfY));
    await p.screenshot({ path: KLAS + "/621-rapor-gelir-gider-390.png" });
    await p.evaluate(() => document.getElementById("kRaporPdf").click()); await bekle(1500);
    kontrol("60.5 'PDF indir' raporu hazırlar (hata yok)", !p.hatalar.length && !(await p.evaluate(() => /Rapor oluşturulamadı/.test(document.body.innerText))), p.hatalar.join(" | "));
    await p.evaluate(() => document.querySelector('#kasaMod [data-m="yil"]').click()); await bekle(400);
    kontrol("60.5 başka döneme geçince rapor kartı kalkar", await p.evaluate(() => !document.getElementById("kRaporKart")));
    // soğuk açılış, ay ve villa yok → geçen ay, sahibi olunan ilk villa
    await p.evaluate(() => { document.getElementById("kasaGeri").click(); });
    await sekme(p, 0);
    await p.evaluate(() => { VTNative.push.bekleyenDokunus = { eylem: "rapor" }; window.__pushRezAc(); }); await bekle(1200);
    k = await p.evaluate(() => ({ kasa: !document.getElementById("kasa").classList.contains("hide"), don: document.getElementById("donAd").textContent, kart: !!document.getElementById("kRaporKart") }));
    kontrol("60.5 ay yazmayan rapor bildirimi → geçen ay (" + gecenAy.ad + ")", k.kasa && k.don === gecenAy.ad && k.kart, k.don);
    // Gelir & gider düğmesiyle girince kart yok
    await p.evaluate(() => { document.getElementById("kasaGeri").click(); }); await bekle(300);
    await p.evaluate(() => document.getElementById("kasaBtn").click()); await bekle(500);
    kontrol("60.5 Gelir & gider normal açılışta rapor kartı yok", await p.evaluate(() => !document.getElementById("kRaporKart")));
    kontrol("sayfa hatası yok (60.5)", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 60.4 Hesap → Bildirimler + bakıcı akışı (bulut, sunucu sahte) ----------
  {
    const p = await sayfa(b, { simdi: Date.parse(bugun + "T12:00:00Z") });
    await p.evaluate(([z, l, d]) => {
      const S = __S(); S.bulut = true; VT.girisli = () => true; VT.kullanici = () => ({ id: "u-test", email: "test@example.com" });
      VT.profil = { id: "u-test", ad: "Ahmet Deneme", onay: true };
      S.villalar.forEach(v => { v.rol = v.id === d ? "bakici" : "sahip"; });
    }, [ZEYTIN, LAVANTA, DENIZ]);
    p.cevaplar["rpc/bildirim_duzeyi_oku"] = { body: '"hepsi"' };
    p.cevaplar["rpc/bildirim_duzeyi_yaz"] = { body: '"onemli"' };
    await sekme(p, 2); await bekle(600);
    let h = await p.evaluate(() => { const b = document.getElementById("hsDuzeyBolum"); return { gorunur: !b.classList.contains("hide") && !b.closest(".hide"),
      t: b.innerText.replace(/\s+/g, " "), on: (b.querySelector(".secKart.on") || {}).dataset ? b.querySelector(".secKart.on").dataset.duzey : "",
      bakici: !document.getElementById("hsDuzeyBakici").classList.contains("hide") }; });
    kontrol("60.4 Hesap → Bildirimler: 'Tüm bildirimler' (seçili) · 'Yalnız önemli olanlar'", h.gorunur && h.on === "hepsi" && /Tüm bildirimler/.test(h.t) && /Yalnız önemli olanlar/.test(h.t), h.on + " · " + h.t.slice(0, 80));
    kontrol("60.4 açıklama 'Misafir yerleşti, misafir çıktı ve aylık rapor'; bakıcı notu", /Misafir yerleşti, misafir çıktı ve aylık rapor/.test(h.t) && h.bakici);
    await p.evaluate(() => document.getElementById("hsBildirimBolum").scrollIntoView({ block: "start" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/631-hesap-bildirim-duzeyi-390.png" });
    await p.evaluate(() => document.querySelector('#hsDuzeyBolum [data-duzey="onemli"]').click()); await bekle(700);
    const yaz = p.istek.filter(x => x.yol === "rpc/bildirim_duzeyi_yaz").pop();
    h = await p.evaluate(() => (document.querySelector("#hsDuzeyBolum .secKart.on") || {}).dataset.duzey);
    kontrol("60.4 'Yalnız önemli olanlar' → rpc/bildirim_duzeyi_yaz {p_duzey:'onemli'} + seçili", yaz && yaz.govde && yaz.govde.p_duzey === "onemli" && h === "onemli", JSON.stringify(yaz && yaz.govde));
    kontrol("60.4 kaydedildi kartı", /Yalnız önemli bildirimler gelecek/.test(await basari(p)));
    await p.screenshot({ path: KLAS + "/632-hesap-onemli-secildi-390.png" });
    await bildirimTemizle(p);
    p.cevaplar["rpc/bildirim_duzeyi_yaz"] = { status: 500, body: { message: "hata" } };
    await p.evaluate(() => document.querySelector('#hsDuzeyBolum [data-duzey="hepsi"]').click()); await bekle(700);
    h = await p.evaluate(() => (document.querySelector("#hsDuzeyBolum .secKart.on") || {}).dataset.duzey);
    kontrol("60.4 kaydedilemezse seçim eski hâline döner + uyarı", h === "onemli" && await p.evaluate(() => /Kaydedilemedi/.test(document.body.innerText)));
    await kapatHepsi(p);
    // sunucuda fonksiyon yok (SQL uygulanmadı) → bölüm görünmez
    p.cevaplar["rpc/bildirim_duzeyi_oku"] = { status: 404, body: { code: "PGRST202", message: "Could not find the function public.bildirim_duzeyi_oku" } };
    await p.evaluate(() => { VT.kullanici = () => ({ id: "u-baska" }); window.__hesapCiz(); }); await bekle(600);
    kontrol("60.4 sunucuda fonksiyon yoksa (SQL uygulanmadı) seçenek görünmez", await p.evaluate(() => document.getElementById("hsDuzeyBolum").classList.contains("hide")));
    await p.evaluate(() => { VT.kullanici = () => ({ id: "u-test" }); });
    // bakıcı: giriş (ödeme rpc/bakici_odeme_ekle, onay PATCH rezervasyonlar)
    await sekme(p, 0);
    await ekle(p, DENIZ, [Object.assign(yeniRez(RB_A, "Gül Bakıcı", bugun, gunEkle(bugun, 3)), { kalanSunucu: 10200, depozitoSunucu: 5000, kalanBilinir: true }),
      Object.assign(yeniRez(RB_C, "Hale Bakıcı", gunEkle(bugun, -2), bugun), { kalanSunucu: 0, depozitoSunucu: 0, kalanBilinir: true }),
      Object.assign(yeniRez(RB_D, "İpek Bakıcı", gunEkle(bugun, -2), bugun), { kalanSunucu: 0, depozitoSunucu: 0, kalanBilinir: true })]);
    await p.evaluate(d => { const v = __S().villalar.find(x => x.id === d); v.bilgi = Object.assign({}, v.bilgi, { depozito: 5000 }); }, DENIZ);
    p.cevaplar["rpc/bakici_odeme_ekle"] = { body: "0" };
    p.cevaplar["PATCH rezervasyonlar"] = { body: [{ id: "x" }] };
    await dokun(p, { eylem: "yerlestir", villa_id: DENIZ, rezervasyon_id: RB_A });
    let w = await pencere(p);
    kontrol("60.2 bakıcı: '10.200 ₺', küçük yazıda yalnız '5.000 ₺ depozito dahil' (kapora tutarı bakıcıya gösterilmez)", w && w.hizli && /10\.200\s₺/.test(w.t) && /5\.000\s₺ depozito dahil/.test(w.t) && !/Kapora/.test(w.t), w && w.t.slice(0, 160));
    await p.screenshot({ path: KLAS + "/641-bakici-yerlestir-390.png" });
    await bas(p, "#hz-tam"); await bas(p, "#hz-evet", 1200);
    const od = p.istek.filter(x => x.yol === "rpc/bakici_odeme_ekle").pop();
    const onaylar = p.istek.filter(x => x.yol.startsWith("rezervasyonlar?id=eq." + RB_A) && x.yontem === "PATCH");
    const sira = p.istek.findIndex(x => x.yol === "rpc/bakici_odeme_ekle") < p.istek.findIndex(x => x.yol.startsWith("rezervasyonlar?id=eq." + RB_A));
    kontrol("60.2 bakıcı: önce ödeme (rpc/bakici_odeme_ekle 10.200), sonra giriş onayı (PATCH giris_onay)", od && od.govde.p_tutar === 10200 && od.govde.p_rez === RB_A &&
      onaylar.length === 1 && !!onaylar[0].govde.giris_onay && onaylar[0].govde.giris_onaylayan === "u-test" && sira, JSON.stringify(od && od.govde) + (process.env.HATA_AY ? " " + p.istek.map(x => x.yontem + " " + x.yol.slice(0, 70)).join(" ; ") : ""));
    let r = await rez(p, DENIZ, RB_A);
    kontrol("60.2 bakıcı: kalan 0'a iner, başarı kartı", r.kalanSunucu === 0 && !!r.girisOnay && /Gül Bakıcı yerleştirildi · 10\.200\s₺ alındı/.test(await basari(p)));
    await bildirimTemizle(p);
    // bakıcı: çıkış + depozito (sunucuda fonksiyon var)
    p.cevaplar["rpc/bakici_depozito_yaz"] = { body: "2000" };
    await dokun(p, { eylem: "cikis", villa_id: DENIZ, rezervasyon_id: RB_C });
    w = await pencere(p);
    kontrol("60.3 bakıcı: depozito adımı var (villanın depozitosu 5.000)", w && w.hizli && /Depozito 5\.000\s₺ iade edilecek/.test(w.t), w && w.t.slice(0, 100));
    await bas(p, "#hc-cikti"); await bas(p, "#hc-kes", 400);
    await p.fill(".hizliPencere #hc-tutar", "2000");
    await bas(p, "#hc-kesKaydet", 1200);
    const dy = p.istek.filter(x => x.yol === "rpc/bakici_depozito_yaz").pop();
    const sira2 = p.istek.findIndex(x => x.yol === "rpc/bakici_depozito_yaz") < p.istek.findIndex(x => x.yol.startsWith("rezervasyonlar?id=eq." + RB_C));
    r = await rez(p, DENIZ, RB_C);
    kontrol("60.3 bakıcı: önce rpc/bakici_depozito_yaz {kesildi, 2000}, sonra çıkış onayı", dy && dy.govde.p_rez === RB_C && dy.govde.p_durum === "kesildi" && dy.govde.p_kesilen === 2000 && sira2 && !!r.cikisOnay,
      JSON.stringify(dy && dy.govde));
    await bildirimTemizle(p);
    // bakıcı: sunucuda fonksiyon yok → çıkış yine kaydedilir, sahibe haber verin uyarısı
    p.cevaplar["rpc/bakici_depozito_yaz"] = { status: 404, body: { code: "PGRST202", message: "Could not find the function public.bakici_depozito_yaz" } };
    await dokun(p, { eylem: "cikis", villa_id: DENIZ, rezervasyon_id: RB_D });
    await bas(p, "#hc-cikti"); await bas(p, "#hc-iade", 2600);
    r = await rez(p, DENIZ, RB_D);
    const uy = await p.evaluate(() => [...document.querySelectorAll(".bildirim")].map(x => x.innerText).join(" | "));
    kontrol("60.3 bakıcı: depozito fonksiyonu yoksa çıkış kaydedilir + 'Villa sahibine haber verin'", !!r.cikisOnay && /Villa sahibine haber verin/.test(uy), uy.slice(0, 160));
    await p.screenshot({ path: KLAS + "/642-bakici-depozito-yok-390.png" });
    kontrol("sayfa hatası yok (60.4 / bakıcı)", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " kontrol başarısız" : "\nhepsi geçti");
  process.exit(hata ? 1 : 0);
})();
