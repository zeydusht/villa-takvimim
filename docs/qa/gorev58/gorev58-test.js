// Görev 58 — (58.1) kamera / galeri izni: önce bizim kısa sorumuz, reddedildiyse belge kartında yol gösteren kutu;
// (58.2) bildirim izni kaydetle aynı anda, yeni metin, reddedilince kart içinde kutu, "Şimdi değil" kuralı.
// webkit; sahte Capacitor (Camera izin durumları prompt / granted / denied / limited, PushNotifications, Haptics, App).
// Sunucu çağrıları sahte; veritabanı yok.
// Kullanım: node docs/qa/gorev58/gorev58-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const ZEYTIN = "5dd0d3c6-294a-4741-b83b-0386644a8957";
const TOKEN = "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true,
    reducedMotion: o.azHareket ? "reduce" : "no-preference" });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace(/  var APNS_ACIK=(true|false);/, "  var APNS_ACIK=true; window.__S=function(){ return S; };");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(([native, kamera, foto, push, pushCevap, saklama]) => {
    const K = window.__K = { foto: [], istek: [], titresim: [], ayar: 0, kamera, photos: foto, cevap: {},
      push, pushCevap, pushIstek: 0, kayit: 0, dinle: {} };
    if (native) {
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
        Haptics: { impact: () => Promise.resolve(), notification: x => { K.titresim.push(x.type); return Promise.resolve(); } },
        App: { addListener: (ad, f) => { K.dinle["app:" + ad] = f; return Promise.resolve({ remove() {} }); } },
        Camera: {
          getPhoto: x => { K.foto.push(x.source); return Promise.reject(new Error("User cancelled photos app")); },
          checkPermissions: () => Promise.resolve({ camera: K.kamera, photos: K.photos }),
          requestPermissions: x => { const ad = x.permissions[0]; K.istek.push(ad);
            const c = K.cevap[ad] || "granted"; if (ad === "camera") K.kamera = c; else K.photos = c;
            return Promise.resolve({ camera: K.kamera, photos: K.photos }); } },
        PushNotifications: {
          addListener: (ad, f) => { K.dinle[ad] = f; return Promise.resolve({ remove() {} }); },
          checkPermissions: () => Promise.resolve({ receive: K.push }),
          requestPermissions: () => { K.pushIstek++; K.push = K.pushCevap; return Promise.resolve({ receive: K.push }); },
          register: () => { K.kayit++; setTimeout(() => K.dinle.registration && K.dinle.registration({ value: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90" }), 50); return Promise.resolve(); },
          unregister: () => Promise.resolve() } } };
    }
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
    if (saklama) localStorage.setItem("vt-bildirim-soruldu", saklama);
  }, [o.native !== false, o.kamera || "prompt", o.foto || "prompt", o.push || "granted", o.pushCevap || "granted", o.saklama || null]);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.secici = 0; p.on("filechooser", () => { p.secici++; });
  p.rpc = [];
  await p.route("**/rest/v1/**", async r => {
    const u = r.request().url();
    if (/rpc\/cihaz_token/.test(u)) p.rpc.push({ ad: u.split("rpc/")[1], govde: JSON.parse(r.request().postData() || "{}") });
    r.fulfill({ status: 200, contentType: "application/json", body: "[]" }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(700);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; if (window.VTNative) VTNative.ayarlariAc = () => { __K.ayar++; }; });
  await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[1].click(); }); await bekle(400);
  await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[0].click(); }); await bekle(500);
  return p;
}
async function formAc(p) {
  if (!(await p.$("#grid .cell"))) { await p.click('#villalar button.kart[data-id="' + ZEYTIN + '"]'); await p.waitForSelector("#grid .cell"); await bekle(700); }
  for (let i = 0; i < 4; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not(.disAy)")].filter(x => x.dataset.k > bug && !/full|ops|dis|sec|sel/.test(x.className) && !/gradient/.test(x.getAttribute("style"))).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      await p.click("#spRez"); await bekle(1000); return; }
    await p.click("#next"); await bekle(500);
  }
}
// kaydet: tıklamadan bildirim kartının görünmesine kadar geçen süre (yoksa -1) ve o anda görünen bildirimler
async function kaydet(p, ad) {
  await p.fill("#f-guest", ad || "Test Misafir");
  return p.evaluate(() => new Promise(ok => {
    const t0 = performance.now(); document.getElementById("f-kaydet").click();
    const bak = () => {
      const k = document.querySelector(".overlay:not(.kapaniyor) .pushKart");
      const bk = [...document.querySelectorAll(".bildirim.bkart")].map(x => x.textContent).join(" | ");
      if (k) return ok({ ms: Math.round(performance.now() - t0), bk });
      if (performance.now() - t0 > 2500) return ok({ ms: -1, bk });
      requestAnimationFrame(bak);
    };
    bak();
  }));
}
const izinYer = p => p.evaluate(() => { const y = document.getElementById("bd-izin");
  return y ? { acik: y.classList.contains("acik"), durum: y.dataset.durum, tur: y.dataset.tur, metin: y.innerText.replace(/\s+/g, " ").trim() } : null; });
const K = p => p.evaluate(() => JSON.parse(JSON.stringify(__K)));
async function kutuGor(p) { await p.evaluate(() => document.getElementById("bd").scrollIntoView({ block: "start" })); await bekle(450); }
async function kutuResim(p, ad) {
  const r = await p.evaluate(() => { const e = document.getElementById("bd").getBoundingClientRect(); return { x: 0, y: Math.max(0, e.top - 12), width: 390, height: Math.min(844 - Math.max(0, e.top - 12), e.height + 24) }; });
  await p.screenshot({ path: KLAS + "/" + ad, clip: r });
}

(async () => {
  const b = await webkit.launch();
  // ================= 58.1 KAMERA: prompt → bizim sorumuz → Devam → iPhone penceresi → kamera hemen =================
  {
    const p = await sayfa(b, { kamera: "prompt", foto: "prompt" });
    await formAc(p); await kutuGor(p);
    await p.click('[data-bd="kamera"]'); await bekle(450);
    let y = await izinYer(p), k = await K(p);
    kontrol("kamera izni hiç sorulmadı: önce bizim kartımız (belge kartının içinde), iPhone penceresi ve kamera henüz yok",
      y.acik && y.durum === "soru" && y.tur === "kamera" && /Belgenin fotoğrafını çekmek için kameraya izin vermeniz gerekiyor\./.test(y.metin) &&
      /Devam/.test(y.metin) && /Vazgeç/.test(y.metin) && !k.istek.length && !k.foto.length, JSON.stringify(y));
    kontrol("kart alttan açılan pencere değil (form tek pencere)", await p.evaluate(() => document.querySelectorAll(".overlay:not(.kapaniyor)").length === 1 && !!document.querySelector(".overlay .sheet #bd-izin .bdOnSoru")));
    await kutuResim(p, "581-on-soru-kamera-390.png");
    await p.click('#bd-izin [data-izin="devam"]'); await bekle(500);
    y = await izinYer(p); k = await K(p);
    kontrol("Devam → iPhone izni (camera) → izin verildi → kamera HEMEN açıldı (tekrar basmadan), kart kapandı",
      k.istek.join() === "camera" && k.foto.join() === "CAMERA" && !y.acik, JSON.stringify({ istek: k.istek, foto: k.foto, acik: y.acik }));
    // 58.3: galeri izin SORMAZ: izin hiç sorulmamış (prompt) olsa da kart yok, iPhone penceresi yok, seçici doğrudan
    await p.click('[data-bd="galeri"]'); await bekle(450);
    y = await izinYer(p); k = await K(p);
    kontrol("58.3 galeri (izin hiç sorulmamış): ön soru kartı yok, izin istenmedi, iPhone'un seçicisi doğrudan açıldı (PHOTOS)",
      !y.acik && k.istek.join() === "camera" && k.foto.join() === "CAMERA,PHOTOS", JSON.stringify({ istek: k.istek, foto: k.foto }));
    kontrol("Dosya (PDF) izin sormuyor: doğrudan PDF seçici", await (async () => {
      const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 3000 }).catch(() => null), p.click('[data-bd="dosya"]')]);
      const a = fc && await fc.element().evaluate(e => e.accept); return a === "application/pdf" && !(await izinYer(p)).acik; })());
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 58.1 REDDEDİLDİ: amber kutu, Ayarlar'ı aç, tekrar basınca sallanma, dönünce kaybolur =================
  {
    const p = await sayfa(b, { kamera: "denied", foto: "denied" });
    await formAc(p); await kutuGor(p);
    await p.click('[data-bd="kamera"]'); await bekle(500);
    let y = await izinYer(p), k = await K(p);
    kontrol("kamera reddedilmiş: belge kartında amber kutu 'Kamera izni kapalı. Belgenin fotoğrafını çekmek için Ayarlar'dan Kamera'yı açın.' + Ayarlar'ı aç",
      y.acik && y.durum === "red" && /Kamera izni kapalı\. Belgenin fotoğrafını çekmek için Ayarlar'dan Kamera'yı açın\./.test(y.metin) &&
      /Ayarlar'ı aç/.test(y.metin) && !k.foto.length && !k.istek.length, y.metin);
    const stil = await p.evaluate(() => { const e = document.querySelector("#bd-izin .bdRed"), c = getComputedStyle(e), d = e.querySelector(".bdAyar").getBoundingClientRect();
      return { zemin: c.backgroundColor, kenar: c.borderTopColor, ikon: !!e.querySelector(".bdIzinIk svg"), dugmeH: Math.round(d.height), rol: e.getAttribute("role") }; });
    kontrol("kutu amber (zemin + kenar), simgeli, düğme büyük (≥ 44 pt), role=alert", /255, 243, 209/.test(stil.zemin) && /227, 164, 0/.test(stil.kenar) && stil.ikon && stil.dugmeH >= 44 && stil.rol === "alert", JSON.stringify(stil));
    kontrol("ilk gösterişte uyarı titreşimi", k.titresim.includes("WARNING"), k.titresim.join());
    await kutuResim(p, "583-reddedildi-kamera-390.png");
    // tekrar bas: sallanma (iki kare, Web Animations ile belirli anlarda dondurulur) + uyarı titreşimi + düğmede nabız
    await p.evaluate(() => { __K.titresim = []; });
    await p.click('[data-bd="kamera"]'); await bekle(60);
    const sal = await p.evaluate(() => { const e = document.querySelector("#bd-izin .bdRed"), a = e.getAnimations();
      const s = a.find(x => x.animationName === "bdSalla"), n = e.querySelector(".bdAyar").getAnimations().find(x => x.animationName === "bdNabiz");
      return { salla: e.classList.contains("salla"), sure: s && s.effect.getTiming().duration, nabiz: !!n, nabizGecikme: n && n.effect.getTiming().delay }; });
    k = await K(p);
    kontrol("kutu görünürken tekrar basınca: 300 ms sallanma + uyarı titreşimi + Ayarlar'ı aç'ta nabız (sallanmadan sonra)",
      sal.salla && sal.sure === 300 && k.titresim.includes("WARNING") && sal.nabiz && sal.nabizGecikme === 300 && !k.foto.length, JSON.stringify(sal) + " " + k.titresim.join());
    const kay = [];
    for (const [t, ad] of [[50, "584a-sallanma-kare1-390.png"], [100, "584b-sallanma-kare2-390.png"]]) {
      await bekle(950); await p.click('[data-bd="kamera"]');
      kay.push(await p.evaluate(t => { const e = document.querySelector("#bd-izin .bdRed"), a = e.getAnimations().find(x => x.animationName === "bdSalla");
        if (!a) return NaN; a.pause(); a.currentTime = t; return new DOMMatrix(getComputedStyle(e).transform).m41; }, t));
      await kutuResim(p, ad);
    }
    kontrol("iki karede kutu farklı yönlere kaymış (sola / sağa)", kay[0] < -2 && kay[1] > 2, kay.map(x => x.toFixed(1)).join(" / "));
    await bekle(950);
    await p.click('#bd-izin [data-izin="ayar"]'); await bekle(200);
    kontrol("Ayarlar'ı aç → uygulamanın ayar sayfası (VTNative.ayarlariAc)", (await K(p)).ayar === 1);
    // 58.3: Fotoğraflar izni kapalı olsa da galeri kutu göstermeden doğrudan açılır
    await p.click('[data-bd="galeri"]'); await bekle(500);
    y = await izinYer(p); k = await K(p);
    kontrol("58.3 Fotoğraflar izni kapalıyken de galeri doğrudan açılıyor; kamera kutusu kapandı, galeri kutusu yok", !y.acik && k.foto.join() === "PHOTOS", JSON.stringify(k.foto));
    // Ayarlar'dan kamera izni açılıp dönüldü: kutu kendiliğinden kaybolur
    await p.click('[data-bd="kamera"]'); await bekle(500);
    await p.evaluate(() => { __K.foto = []; __K.kamera = "granted"; __K.dinle["app:appStateChange"]({ isActive: true }); }); await bekle(500);
    y = await izinYer(p); k = await K(p);
    kontrol("Ayarlar'dan dönünce (uygulama öne geldi) kamera izni açıksa kutu kendiliğinden kayboldu, kamera kendiliğinden açılmadı", !y.acik && !k.foto.length);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 58.1 hareket azaltma: sallanma yok, kenar rengi bir an koyulaşır + titreşim =================
  {
    const p = await sayfa(b, { kamera: "denied", azHareket: true });
    await formAc(p); await kutuGor(p);
    await p.click('[data-bd="kamera"]'); await bekle(300);
    await p.evaluate(() => { __K.titresim = []; });
    await p.click('[data-bd="kamera"]'); await bekle(60);
    const a = await p.evaluate(() => { const e = document.querySelector("#bd-izin .bdRed");
      return { anim: getComputedStyle(e).animationName, nabiz: getComputedStyle(e.querySelector(".bdAyar")).animationName }; });
    const k = await K(p);
    kontrol("hareket azaltılmış: sallanma ve nabız yok, yalnız kenar rengi (bdKenar) + uyarı titreşimi", a.anim === "bdKenar" && a.nabiz === "none" && k.titresim.includes("WARNING"), JSON.stringify(a));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 58.1 web: kart yok (tarayıcı kendi davranışı) + 58.4 Takvim'de belge kartı yok =================
  {
    const p = await sayfa(b, { native: false });
    await p.evaluate(() => document.querySelectorAll("#sekmeler button")[1].click()); await bekle(600);
    const tk = await p.evaluate(() => ({ aj: !!document.querySelector("#ajBelgeYer, #ajanda .belgeGiris") }));
    await p.evaluate(() => document.querySelectorAll("#sekmeler button")[0].click()); await bekle(600);
    const ana = await p.evaluate(() => !!document.querySelector("#anaBelgeYer .belgeGiris"));
    kontrol("58.4 Takvim sekmesinde 'Belgeden rezervasyon ekle' yok, Villalar'da var", !tk.aj && ana, JSON.stringify({ tk, ana }));
    await formAc(p);
    const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 3000 }).catch(() => null), p.click('[data-bd="kamera"]')]);
    kontrol("web: kart yok, kamera doğrudan tarayıcının seçicisiyle", !!fc && !(await izinYer(p)).acik);
    await p.context().close();
  }
  // ================= 58.2 bildirim: kaydetle aynı anda; Evet → izin → "Bildirimler açık" + titreşim =================
  {
    const p = await sayfa(b, { push: "prompt", pushCevap: "granted" });
    await formAc(p);
    await p.evaluate(() => { __K.titresim = []; }); const r = await kaydet(p, "Ayşe Demir");
    await bekle(350);
    const kart = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .pushKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
    kontrol("bildirim kartı 'Rezervasyonu kaydet'e basınca hemen (≤ 400 ms), 'Rezervasyon kaydedildi' bildirimiyle aynı anda",
      r.ms >= 0 && r.ms <= 400 && /Rezervasyon kaydedildi/.test(r.bk), JSON.stringify(r));
    kontrol("metin: 'Rezervasyon yaklaşınca haber verelim mi?' / 'Misafir gelmeden önce ve çıkış günü telefonunuza bildirim gelir.' [Evet, haber ver] [Şimdi değil]",
      /Rezervasyon yaklaşınca haber verelim mi\?/.test(kart) && /Misafir gelmeden önce ve çıkış günü telefonunuza bildirim gelir\./.test(kart) &&
      /Evet, haber ver/.test(kart) && /Şimdi değil/.test(kart), kart);
    await p.screenshot({ path: KLAS + "/585-bildirim-kaydetle-390.png" });
    // kaydın başarı titreşimi tik çizilince (~450 ms) gelir; 80 ms kuralı Evet titreşimini yutmasın diye onu bekle (Görev 63'te ortaya çıkan zamanlama yarışı)
    await p.waitForFunction(() => __K.titresim.includes("SUCCESS"), null, { timeout: 2000 }).catch(() => {}); await bekle(120);
    await p.evaluate(() => { __K.titresim = []; });
    await p.click("#push-ac"); await bekle(900);
    const k = await K(p);
    const bk = await p.evaluate(() => [...document.querySelectorAll(".bildirim.bkart")].map(x => x.textContent).join(" | "));
    const kay = p.rpc.filter(x => x.ad === "cihaz_token_kaydet")[0];
    kontrol("Evet → iPhone izni o anda → verildi: kart kapandı, 'Bildirimler açık' + başarı titreşimi, token kaydedildi",
      k.pushIstek === 1 && !(await p.$(".overlay:not(.kapaniyor) .pushKart")) && /Bildirimler açık/.test(bk) && k.titresim.includes("SUCCESS") &&
      k.kayit === 1 && kay && kay.govde.p_token === TOKEN, JSON.stringify({ bk, t: k.titresim, kayit: k.kayit }));
    // izin verilmiş: bir daha hiç çıkmaz
    await formAc(p); const r2 = await kaydet(p, "Can Öz");
    kontrol("izin verilmişse kart hiç çıkmıyor", r2.ms === -1);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 58.2 iPhone izni reddedildi: kart içinde kutu; Ayarlar'dan dönünce kart kapanır =================
  {
    const p = await sayfa(b, { push: "prompt", pushCevap: "denied" });
    await formAc(p); await kaydet(p); await bekle(400);
    await p.click("#push-ac"); await bekle(700);
    const d = await p.evaluate(() => { const k = document.querySelector(".overlay:not(.kapaniyor) .pushKart");
      return k ? { metin: k.innerText.replace(/\s+/g, " "), evet: !document.getElementById("push-ac").classList.contains("hide"), kapat: document.getElementById("push-sonra").textContent,
        amber: !!k.querySelector("#push-red.acik .bdRed .bdAyar") } : null; });
    kontrol("reddedildi: kart içinde 'Bildirim izni kapalı. Ayarlar'dan Bildirimler'i açın.' + Ayarlar'ı aç; Evet gizli, 'Kapat'",
      d && d.amber && /Bildirim izni kapalı\. Ayarlar'dan Bildirimler'i açın\./.test(d.metin) && /Ayarlar'ı aç/.test(d.metin) && !d.evet && d.kapat === "Kapat", JSON.stringify(d));
    await bekle(300);
    await p.screenshot({ path: KLAS + "/586-bildirim-reddedildi-390.png" });
    await p.click('#push-red [data-izin="ayar"]'); await bekle(200);
    kontrol("Ayarlar'ı aç → ayar sayfası", (await K(p)).ayar === 1);
    await p.evaluate(() => { __K.push = "granted"; __K.dinle["app:appStateChange"]({ isActive: true }); }); await bekle(800);
    const bk = await p.evaluate(() => [...document.querySelectorAll(".bildirim.bkart")].map(x => x.textContent).join(" | "));
    kontrol("Ayarlar'dan açıp dönünce kart kapandı, 'Bildirimler açık'", !(await p.$(".overlay:not(.kapaniyor) .pushKart")) && /Bildirimler açık/.test(bk), bk);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ================= 58.2 "Şimdi değil": 3 rezervasyon ya da 7 gün sonra bir kez daha; ikinciden sonra yok =================
  {
    const p = await sayfa(b, { push: "prompt" });
    await formAc(p); let r = await kaydet(p, "Bir"); await bekle(300);
    kontrol("1. kayıt: kart çıktı", r.ms >= 0);
    await p.click("#push-sonra"); await bekle(500);
    await formAc(p); r = await kaydet(p, "İki"); await bekle(300);
    const r2 = r.ms;
    await formAc(p); r = await kaydet(p, "Üç"); await bekle(300);
    const r3 = r.ms;
    await formAc(p); r = await kaydet(p, "Dört"); await bekle(300);
    kontrol("Şimdi değil → sonraki 2 kayıtta yok, 3. rezervasyonda bir kez daha", r2 === -1 && r3 === -1 && r.ms >= 0, [r2, r3, r.ms].join(","));
    await p.click("#push-sonra"); await bekle(500);
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem("vt-bildirim-soruldu")); o.t = Date.now() - 30 * 864e5; o.r = 9; localStorage.setItem("vt-bildirim-soruldu", JSON.stringify(o)); });
    await formAc(p); r = await kaydet(p, "Beş");
    kontrol("ikinci 'Şimdi değil'den sonra kart bir daha çıkmıyor (yalnız Hesap → Bildirimler)", r.ms === -1);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  {
    const o = JSON.stringify({ n: 1, t: Date.now() - 8 * 864e5, r: 0 });
    const p = await sayfa(b, { push: "prompt", saklama: o });
    await formAc(p); const r = await kaydet(p, "Yedi Gün");
    kontrol("bir kez 'Şimdi değil' + 7 gün geçti: ilk kayıtta yeniden soruluyor", r.ms >= 0);
    await p.context().close();
    const p2 = await sayfa(b, { push: "prompt", saklama: "1" });
    await formAc(p2); const r2 = await kaydet(p2, "Eski Kayıt");
    kontrol("55.1'in eski kaydı ('1') bir kez sorulmuş sayılıyor (hemen yeniden sorulmuyor)", r2.ms === -1);
    await p2.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
