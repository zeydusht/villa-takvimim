// Görev 61 — Face ID kilidi: checkBiometry durumlarını doğru ayır, doğru metin + yol (61.1, 61.2).
// webkit, 390 px; sahte Capacitor (BiometricAuthNative.checkBiometry / internalAuthenticate, Haptics, App appStateChange).
// Eklentinin v10 iOS kodundaki alanlarla aynı biçimde sahte cevaplar: isAvailable, biometryType (0 yok, 1 Touch ID, 2 Face ID),
// deviceIsSecure, code. Sunucu çağrıları sahte; veritabanı yok. Gerçek iPhone / simülatör değil (Windows'ta yok).
// Kullanım: node docs/qa/gorev61/gorev61-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// checkBiometry cevapları (iOS'ta görülen biçim)
const ORTAK = { strongBiometryIsAvailable: false, reason: "", strongReason: "" };
const B = {
  hazir: Object.assign({}, ORTAK, { isAvailable: true, strongBiometryIsAvailable: true, biometryType: 2, biometryTypes: [2], deviceIsSecure: true, code: "", strongCode: "" }),
  // Zeyd'in durumu: "Face ID kullansın mı?" → İzin Verme. iOS: biometryNotAvailable, tür yine Face ID (2)
  izin: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 2, biometryTypes: [2], deviceIsSecure: true, code: "biometryNotAvailable",
    strongCode: "biometryNotAvailable", reason: "User has denied the use of biometry for this app." }),
  izinTouch: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 1, biometryTypes: [1], deviceIsSecure: true, code: "biometryNotAvailable" }),
  kuruluDegil: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 2, biometryTypes: [2], deviceIsSecure: true, code: "biometryNotEnrolled" }),
  parola: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 0, biometryTypes: [], deviceIsSecure: true, code: "biometryNotAvailable" }),
  kilitlendi: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 2, biometryTypes: [2], deviceIsSecure: true, code: "biometryLockout" }),
  kilitsiz: Object.assign({}, ORTAK, { isAvailable: false, biometryType: 0, biometryTypes: [], deviceIsSecure: false, code: "passcodeNotSet" })
};

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__S=function(){ return S; }; var BELGE={ is:null,");
    t = t.replace("  function kilitTazele(){", "  window.__kilitTazele=function(){ kilitTazele(); };\n  function kilitTazele(){");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(([bio, dil]) => {
    const K = window.__K = { bio, bioSonra: null, auth: [], authSonuc: "ok", titresim: [], ayar: 0, dinle: {}, kontrol: 0 };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      Haptics: { impact: () => Promise.resolve(), notification: x => { K.titresim.push(x.type); return Promise.resolve(); } },
      App: { addListener: (ad, f) => { K.dinle["app:" + ad] = f; return Promise.resolve({ remove() {} }); } },
      BiometricAuthNative: {
        checkBiometry: () => { K.kontrol++; return Promise.resolve(JSON.parse(JSON.stringify(K.bio))); },
        internalAuthenticate: x => {
          K.auth.push(x);
          if (K.authSonuc !== "ok") { const e = new Error("Authentication canceled."); e.code = K.authSonuc; return Promise.reject(e); }
          if (K.bioSonra) { K.bio = K.bioSonra; K.bioSonra = null; }
          return Promise.resolve();
        } } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
    localStorage.setItem("vt-bildirim-soruldu", JSON.stringify({ n: 2, t: Date.now(), r: 0 }));
    if (dil) localStorage.setItem("villa-takvim-dil", dil);
  }, [o.bio || B.izin, o.dil || null]);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  await p.route(/\/(rest|functions|auth)\/v1\//, r => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }).catch(() => {}));
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 15000 });
  await p.evaluate(y => {
    VT.oturum = { access_token: "test" };
    VTNative.ayarlariAc = () => { __K.ayar++; };   // gerçekte location.href = "app-settings:"
    const S = __S(); S.bulut = true; VT.girisli = () => true; VT.kullanici = () => ({ id: "u-test", email: "test@example.com" });
    VT.profil = { id: "u-test", ad: "Deneme Kişi", onay: true };
    VT.yonetici = () => !!y;
  }, !!o.yonetici);
  await sekme(p, 2); await bekle(500);
  await p.evaluate(() => { document.getElementById("hsGuvenlikBolum").scrollIntoView({ block: "start" }); window.scrollBy(0, -110); }); await bekle(300);
  return p;
}
const sekme = async (p, i) => { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); };
const kilitBas = async (p, ms) => { await p.evaluate(() => document.getElementById("hs-kilit").click()); await bekle(ms || 700); };
const K = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__K)));
const durum = p => p.evaluate(() => {
  const y = document.getElementById("hs-kilit-izin"), k = y.querySelector(".bdIzin"), sw = document.getElementById("hs-kilit");
  return { acik: y.classList.contains("acik"), durum: y.dataset.durum || "", metin: k ? k.innerText.replace(/\s+/g, " ").trim() : "",
    kirmizi: !!(k && k.classList.contains("bdRed")), bilgi: !!(k && k.classList.contains("bdOnSoru")), rol: k ? k.getAttribute("role") : "",
    ayar: !!(k && k.querySelector('[data-izin="ayar"]')), on: sw.classList.contains("on"), aria: sw.getAttribute("aria-checked"),
    kilit: localStorage.getItem("vt-kilit"), bekleyen: localStorage.getItem("vt-kilit-bekle"),
    uyariPencere: [...document.querySelectorAll(".overlay .sheet p")].map(x => x.innerText).join(" | "),
    basari: [...document.querySelectorAll(".bildirim.bk-basari")].map(x => x.innerText.replace(/\s+/g, " ")).join(" | ") };
});
const resim = async (p, ad) => { await bekle(350); await p.screenshot({ path: KLAS + "/" + ad }); };
const temizle = p => p.evaluate(() => { document.querySelectorAll(".bildirim").forEach(x => x.remove()); __K.titresim = []; __K.auth = []; });
const oneGel = async (p, ms) => { await p.evaluate(() => __K.dinle["app:appStateChange"]({ isActive: true })); await bekle(ms || 900); };

(async () => {
  const b = await webkit.launch();

  // ================= 61.1 sınıflandırma: her checkBiometry cevabı → doğru durum =================
  {
    const p = await sayfa(b, { bio: B.hazir });
    const s = await p.evaluate(async B => {
      const o = {};
      for (const ad of Object.keys(B)) { __K.bio = B[ad]; o[ad] = (await VTAcilis.kilitDurumu()).durum; }
      return o;
    }, B);
    kontrol("61.1 sınıflandırma: hazir→hazir, izin(Face ID 2 + biometryNotAvailable)→izin, Touch ID izni→izin, notEnrolled→kurulu_degil, " +
      "tür 0 + parola var→parola, biometryLockout→parola, passcodeNotSet→kilitsiz",
      s.hazir === "hazir" && s.izin === "izin" && s.izinTouch === "izin" && s.kuruluDegil === "kurulu_degil" && s.parola === "parola" &&
      s.kilitlendi === "parola" && s.kilitsiz === "kilitsiz", JSON.stringify(s));
    const bio = await p.evaluate(() => { const x = window.Capacitor.Plugins.BiometricAuthNative; return !!x.checkBiometry && !!x.internalAuthenticate; });
    kontrol("61.1 acilis.js yerel eklenti nesnesini (Capacitor.Plugins.BiometricAuthNative) kullanır, checkBiometry ona gider", bio && (await K(p)).kontrol >= 7);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= 61.0 / 61.2 Zeyd'in durumu: izin verilmemiş → kutu + Ayarlar'ı aç → dönünce kendiliğinden aç =================
  {
    const p = await sayfa(b, { bio: B.izin });
    await temizle(p);
    await kilitBas(p);
    let d = await durum(p), k = await K(p);
    kontrol("61.2 izin yok: anahtarın altında amber kutu 'Face ID izni kapalı. Villa Takvimim'in Face ID kullanmasına izin verilmemiş. Ayarlar'dan açabilirsiniz.'",
      d.acik && d.durum === "izin" && d.kirmizi && d.rol === "alert" &&
      d.metin.startsWith("Face ID izni kapalı. Villa Takvimim'in Face ID kullanmasına izin verilmemiş. Ayarlar'dan açabilirsiniz."), d.metin);
    kontrol("61.2 kutuda [Ayarlar'ı aç]; eski 'ayarlı değil' metni / uyarı penceresi yok", d.ayar && /Ayarlar'ı aç/.test(d.metin) && !d.uyariPencere &&
      !/ayarlı değil/.test(await p.evaluate(() => document.body.innerText)), d.uyariPencere);
    kontrol("61.2 anahtar kapalı kalır (aria-checked=false), Face ID sorulmadı, ilk gösterişte uyarı titreşimi",
      !d.on && d.aria === "false" && !d.kilit && !k.auth.length && k.titresim.includes("WARNING"), k.titresim.join());
    await resim(p, "611-izin-kapali-390.png");
    // tekrar bas: sallanma + titreşim
    await p.evaluate(() => { __K.titresim = []; });
    await p.evaluate(() => document.getElementById("hs-kilit").click()); await bekle(120);
    const sal = await p.evaluate(() => { const e = document.querySelector("#hs-kilit-izin .bdRed"); const a = e.getAnimations().find(x => x.animationName === "bdSalla");
      const n = e.querySelector(".bdAyar").getAnimations().find(x => x.animationName === "bdNabiz");
      return { salla: e.classList.contains("salla"), sure: a && a.effect.getTiming().duration, nabiz: !!n }; });
    k = await K(p);
    kontrol("61.2 kutu görünürken tekrar basınca: sallanma (300 ms) + Ayarlar'ı aç'ta nabız + uyarı titreşimi; Face ID yine sorulmaz",
      sal.salla && sal.sure === 300 && sal.nabiz && k.titresim.includes("WARNING") && !k.auth.length, JSON.stringify(sal) + " " + k.titresim.join());
    await p.evaluate(() => { const e = document.querySelector("#hs-kilit-izin .bdRed"), a = e.getAnimations().find(x => x.animationName === "bdSalla"); if (a) { a.pause(); a.currentTime = 50; } });
    await p.screenshot({ path: KLAS + "/612-tekrar-basinca-sallanma-390.png" });
    await bekle(1000);
    // Ayarlar'ı aç
    await p.evaluate(() => document.querySelector('#hs-kilit-izin [data-izin="ayar"]').click()); await bekle(200);
    d = await durum(p); k = await K(p);
    kontrol("61.0 [Ayarlar'ı aç] → uygulamanın ayar sayfası (VTNative.ayarlariAc → app-settings:), gidiş anı saklanır", k.ayar === 1 && Number(d.bekleyen) > Date.now() - 5000);
    // dönüş: izin hâlâ kapalı → kutu yerinde, sallanmaz, Face ID sorulmaz
    await p.evaluate(() => { __K.titresim = []; });
    await oneGel(p);
    d = await durum(p); k = await K(p);
    kontrol("61.0 izin açılmadan dönünce: kutu yerinde (sallanma / titreşim yok), Face ID sorulmaz", d.acik && d.durum === "izin" && !k.auth.length && !k.titresim.length &&
      !(await p.evaluate(() => document.querySelector("#hs-kilit-izin .bdRed").classList.contains("salla"))));
    // izni açıp dön → kendiliğinden doğrula → aç
    await p.evaluate(B => { __K.bio = B.hazir; }, B);
    await oneGel(p, 1200);
    d = await durum(p); k = await K(p);
    kontrol("61.0 izni açıp dönünce kurulum kendiliğinden sürer: Face ID sorulur (allowDeviceCredential: true) → kilit açılır",
      k.auth.length === 1 && k.auth[0].allowDeviceCredential === true && d.on && d.aria === "true" && d.kilit === "1", JSON.stringify(k.auth[0]));
    kontrol("61.0 kutu kapanır, 'Uygulama kilidi açıldı' başarı kartı, bekleyen kayıt silinir", !d.acik && /Uygulama kilidi açıldı/.test(d.basari) && d.bekleyen === "0", d.basari);
    await resim(p, "613-donunce-kilit-acildi-390.png");
    // ikinci öne gelme olayı (visibilitychange + appStateChange ikisi birden gelir): tekrar sormaz
    await p.evaluate(() => { __K.auth = []; }); await oneGel(p);
    kontrol("61.0 ardından gelen ikinci 'öne geldi' olayı Face ID'yi yeniden sormaz", !(await K(p)).auth.length);
    // kapat
    await temizle(p); await kilitBas(p);
    d = await durum(p);
    kontrol("kilit kapatılınca: anahtar kapalı, vt-kilit silinir, 'Uygulama kilidi kapatıldı'", !d.on && !d.kilit && /Uygulama kilidi kapatıldı/.test(d.basari), d.basari);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= kullanılabilir → doğrula, aç; Face ID iptal → sessiz =================
  {
    const p = await sayfa(b, { bio: B.hazir });
    await temizle(p);
    await p.evaluate(() => { __K.authSonuc = "userCancel"; });
    await kilitBas(p);
    let d = await durum(p), k = await K(p);
    kontrol("61.2 kullanılabilir + kullanıcı Face ID'yi kapattı → anahtar kapalı, kutu / uyarı yok", k.auth.length === 1 && !d.on && !d.acik && !d.uyariPencere && !d.kilit);
    await p.evaluate(() => { __K.authSonuc = "ok"; __K.auth = []; });
    await kilitBas(p);
    d = await durum(p); k = await K(p);
    kontrol("61.2 kullanılabilir → Face ID sorulur, kilit açılır, kutu yok, 'Uygulama kilidi açıldı'",
      k.auth.length === 1 && k.auth[0].allowDeviceCredential === true && d.on && d.kilit === "1" && !d.acik && /Uygulama kilidi açıldı/.test(d.basari), d.basari);
    await resim(p, "617-kullanilabilir-acildi-390.png");
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= ilk kez "Face ID kullansın mı?" → İzin Verme, iOS parolaya düştü → kilit parolayla açık =================
  {
    const p = await sayfa(b, { bio: B.hazir });
    await temizle(p);
    await p.evaluate(B => { __K.bioSonra = B.izin; }, B);
    await kilitBas(p, 1000);
    const d = await durum(p);
    kontrol("61.2 ilk soruda İzin Verme + parola: kilit açık, 'telefon parolanızla açılacak' bilgi kutusu + [Ayarlar'ı aç]",
      d.on && d.kilit === "1" && d.acik && d.durum === "parola" && d.bilgi && d.metin.startsWith("Face ID kullanılamıyor; telefon parolanızla açılacak.") && d.ayar, d.metin);
    await resim(p, "618-ilk-soruda-izin-verme-parola-390.png");
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= Face ID kurulu değil =================
  {
    const p = await sayfa(b, { bio: B.kuruluDegil });
    await temizle(p); await kilitBas(p);
    const d = await durum(p), k = await K(p);
    kontrol("61.2 kurulu değil: 'iPhone'da Face ID kurulu değil. Ayarlar → Face ID ve Parola'dan kurabilirsiniz.' (Ayarlar düğmesi yok), anahtar kapalı",
      d.acik && d.durum === "kurulu_degil" && d.kirmizi && d.metin === "iPhone'da Face ID kurulu değil. Ayarlar → Face ID ve Parola'dan kurabilirsiniz." && !d.ayar && !d.on && !k.auth.length, d.metin);
    await resim(p, "614-face-id-kurulu-degil-390.png");
    // Face ID kurulup dönülünce (10 dk içinde) kurulum sürer
    await p.evaluate(B => { __K.bio = B.hazir; }, B);
    await oneGel(p, 1200);
    const d2 = await durum(p);
    kontrol("Face ID kurulup dönünce de kendiliğinden doğrula → aç", (await K(p)).auth.length === 1 && d2.on && !d2.acik);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= biyometri yok, telefon parolası var → parolayla =================
  {
    const p = await sayfa(b, { bio: B.parola });
    await temizle(p); await kilitBas(p, 1000);
    let d = await durum(p); const k = await K(p);
    kontrol("61.2 biyometri yok + parola var → telefon parolası sorulur (allowDeviceCredential: true), kilit açılır",
      k.auth.length === 1 && k.auth[0].allowDeviceCredential === true && d.on && d.kilit === "1", JSON.stringify(k.auth[0]));
    kontrol("61.2 bilgi kutusu 'Face ID kullanılamıyor; telefon parolanızla açılacak.' (sade, Ayarlar düğmesi yok)",
      d.acik && d.durum === "parola" && d.bilgi && d.rol === "status" && d.metin === "Face ID kullanılamıyor; telefon parolanızla açılacak." && !d.ayar, d.metin);
    await resim(p, "615-telefon-parolasiyla-390.png");
    await kilitBas(p);
    d = await durum(p);
    kontrol("kilit kapatılınca bilgi kutusu da kapanır", !d.on && !d.acik && !d.kilit);
    // Face ID kilitlendi (çok deneme) → yine parolayla
    await p.evaluate(B => { __K.bio = B.kilitlendi; __K.auth = []; }, B);
    await kilitBas(p, 1000);
    d = await durum(p);
    kontrol("biometryLockout → parolayla açılır, aynı bilgi kutusu", d.on && d.durum === "parola" && (await K(p)).auth.length === 1);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= ekran kilidi yok =================
  {
    const p = await sayfa(b, { bio: B.kilitsiz });
    await temizle(p); await kilitBas(p);
    const d = await durum(p), k = await K(p);
    kontrol("61.2 ekran kilidi yok: 'Bu cihazda ekran kilidi yok, uygulama kilidi açılamaz.' (Ayarlar düğmesi yok), anahtar kapalı",
      d.acik && d.durum === "kilitsiz" && d.kirmizi && d.metin === "Bu cihazda ekran kilidi yok, uygulama kilidi açılamaz." && !d.ayar && !d.on && !k.auth.length, d.metin);
    await resim(p, "616-ekran-kilidi-yok-390.png");
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= Touch ID'li iPhone: metinde Touch ID =================
  {
    const p = await sayfa(b, { bio: B.izinTouch });
    await temizle(p); await kilitBas(p);
    const d = await durum(p);
    kontrol("Touch ID'li telefonda: 'Touch ID izni kapalı. Villa Takvimim'in Touch ID kullanmasına izin verilmemiş…'", /^Touch ID izni kapalı\. Villa Takvimim'in Touch ID kullanmasına/.test(d.metin), d.metin);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= uygulama yeniden başlatıldıysa: bekleyen kayıt (10 dk) =================
  {
    const p = await sayfa(b, { bio: B.hazir });
    await temizle(p);
    await p.evaluate(() => { localStorage.setItem("vt-kilit-bekle", String(Date.now() - 11 * 60 * 1000)); __kilitTazele(); }); await bekle(800);
    kontrol("Ayarlar'a gidişin üzerinden 10 dk'dan fazla geçtiyse kendiliğinden sormaz", !(await K(p)).auth.length && !(await durum(p)).on);
    await p.evaluate(() => { localStorage.setItem("vt-kilit-bekle", String(Date.now() - 60 * 1000)); __kilitTazele(); }); await bekle(1000);
    const d = await durum(p);
    kontrol("iOS uygulamayı yeniden başlattıysa (kutu yok, bekleyen kayıt taze): açılışta kendiliğinden doğrula → aç", (await K(p)).auth.length === 1 && d.on && d.kilit === "1");
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= 61.1 Hesap → Gelişmiş → Face ID durumu (yalnız yönetici) =================
  {
    const p = await sayfa(b, { bio: B.izin, yonetici: true });
    await p.evaluate(() => document.getElementById("gelismisAc").click()); await bekle(600);
    const r = await p.evaluate(() => { const g = document.getElementById("bioDurumGrup"); return { gorunur: !g.classList.contains("hide"),
      t: document.getElementById("bioDurum").innerText.replace(/\s+/g, " ").trim() }; });
    kontrol("61.1 yönetici: Gelişmiş'te 'Face ID durumu' satırı: Tür: Face ID (2) · Kullanılabilir: hayır · Kod: biometryNotAvailable · Ekran kilidi: evet · Sonuç: izin kapalı · Kilit açık: hayır",
      r.gorunur && r.t === "Face ID durumu Tür: Face ID (2) · Kullanılabilir: hayır · Kod: biometryNotAvailable · Ekran kilidi: evet · Sonuç: izin kapalı · Kilit açık: hayır", r.t);
    kontrol("61.1 satırda kişisel veri ve iOS'un açıklama metni (reason) yok", !/test@example|Deneme Kişi|denied/i.test(r.t));
    await p.evaluate(() => document.getElementById("bioDurumGrup").scrollIntoView({ block: "center" }));
    await resim(p, "619-gelismis-face-id-durumu-390.png");
    // dokununca yeniden okunur
    await p.evaluate(B => { __K.bio = B.hazir; }, B);
    await p.evaluate(() => document.getElementById("bioDurum").click()); await bekle(400);
    const t2 = await p.evaluate(() => document.getElementById("bioDurumAlt").innerText);
    kontrol("satıra dokununca yeniden okunur (Kullanılabilir: evet · Sonuç: kullanılabilir)", /Kullanılabilir: evet/.test(t2) && /Sonuç: kullanılabilir/.test(t2) && /Kod: —/.test(t2), t2);
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  {
    const p = await sayfa(b, { bio: B.izin, yonetici: false });
    await p.evaluate(() => document.getElementById("gelismisAc").click()); await bekle(500);
    kontrol("61.1 yönetici olmayan hesapta 'Face ID durumu' görünmez", await p.evaluate(() => document.getElementById("bioDurumGrup").classList.contains("hide")));
    await p.context().close();
  }

  // ================= İngilizce =================
  {
    const p = await sayfa(b, { bio: B.izin, dil: "en" });
    await temizle(p); await kilitBas(p);
    const d = await durum(p);
    kontrol("İngilizce: 'Face ID access is off. Villa Takvimim isn't allowed to use Face ID. You can turn it on in Settings.' + Open Settings",
      d.metin.startsWith("Face ID access is off. Villa Takvimim isn't allowed to use Face ID. You can turn it on in Settings.") && /Open Settings/.test(d.metin), d.metin);
    await resim(p, "620-ingilizce-izin-kapali-390.png");
    kontrol("hata yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  await b.close();
  console.log(hata ? "\n" + hata + " kontrol BAŞARISIZ" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
