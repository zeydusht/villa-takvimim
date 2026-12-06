// Görev 62 — gerçek paylaşım uzantısı (Share Extension) ile gelen belgenin uygulamadaki yolu + rehberin yeni yeri (webkit).
// Gerçek iOS / simülatör yok (Windows): uzantının App Group kabına bıraktığı belgeler sahte "VTPaylasim" eklentisinde durur
// (bekleyenler / oku / sil), uzantının uygulamayı açtığı adres (villatakvim://belge?id=…) sahte App eklentisinden gelir.
// (1) uygulama kapalıyken (soğuk açılış, giriş sonra) PDF, (2) uygulama açıkken mesaj metni (.txt),
// (3) uzantı uygulamayı açamadıysa: uygulama öne gelince kaptaki belgeyi kendisi bulur, (4) rehber düğme-satırı ve penceresi
// (normal ve büyük yazı, 320 px). Sunucu (rezervasyon-oku) sahte; belgeler uydurma adlarla (docs/qa/gorev49/ornekler).
// Kullanım: node docs/qa/gorev62/gorev62-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const ORN = path.join(__dirname, "../gorev49/ornekler");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const PDF = fs.readFileSync(path.join(ORN, "airbnb-onay.pdf")).toString("base64");
const METIN = "Merhaba, 2-7 Temmuz 2027 için Villa Deniz'i 2 yetişkin ayırtmak istiyoruz. Derya Kılınç (test metni) ğüşıöç";
const TXT = Buffer.from(METIN, "utf-8").toString("base64");
const ALAN = { misafir_adi: "Derya Kılınç", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: "2027-07-02", cikis_tarihi: "2027-07-07", giris_saati: "16:00", toplam_tutar: 77001, para_birimi: "TRY", alinan_odeme: null,
  kalan_odeme: 61913, kalan_odeme_tarihi: "2027-07-02", kaynak: "villasepeti", rezervasyon_kodu: "VS4K7P2Q", not: null,
  villa_adi: "Villa Deniz", gece: 5, gecelik_fiyat: 14400.2, konaklama_tutari: 72001, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 5000 }],
  depozito: 5000, platformdan_gelecek: 15088, yil_yazili: true, emin_olunmayanlar: [] };

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.gen || 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    // sahte App Group kabı: { ad: base64 }
    window.__K = { kap: Object.assign({}, o.kap || {}), okunan: [], silinen: [], tarama: 0, url: null, durum: null };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      App: { addListener: (ad, f) => { if (ad === "appUrlOpen") window.__K.url = f; if (ad === "appStateChange") window.__K.durum = f; return Promise.resolve({ remove() {} }); },
        getLaunchUrl: () => Promise.resolve(o.acilis ? { url: o.acilis } : undefined) },
      VTPaylasim: {
        bekleyenler: () => { window.__K.tarama++; const l = Object.keys(window.__K.kap).sort().reverse();
          return Promise.resolve({ belgeler: l.map(ad => ({ ad, tur: ad.split("-")[0], zaman: 0, boyut: window.__K.kap[ad].length })) }); },
        oku: ({ ad }) => { window.__K.okunan.push(ad); return window.__K.kap[ad] ? Promise.resolve({ veri: window.__K.kap[ad] }) : Promise.reject(new Error("yok")); },
        sil: ({ ad }) => { window.__K.silinen.push(ad); delete window.__K.kap[ad]; return Promise.resolve(); } },
      Haptics: { impact: () => Promise.resolve(), notification: () => Promise.resolve() } } };
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
    if (o.yazi) localStorage.setItem("vt-yazi", o.yazi);
  }, o);
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istekler = [];
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    p.istekler.push(JSON.parse(r.request().postData() || "{}"));
    await bekle(400);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: ALAN, model: "claude-sonnet-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1500);
  return p;
}
const giris = async p => {
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(400);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  for (const i of [1, 0]) { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); }
};
const kart = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
const K = p => p.evaluate(() => window.__K);

(async () => {
  const b = await webkit.launch();
  // ---------- (1) uygulama kapalıyken: WhatsApp → PDF → Paylaş → Villa Takvimim → uygulama açılır ----------
  {
    const AD = "pdf-1796000000000-a1b2c3d4.pdf";
    const p = await sayfa(b, { acilis: "villatakvim://belge?id=" + AD, kap: { [AD]: PDF } });
    await bekle(1200);
    kontrol("(1) giriş yapılmamışken beklenir (pencere yok, belge okunmadı, kapta duruyor)", !(await p.$(".overlay:not(.kapaniyor) .belgeAna")) &&
      (await K(p)).okunan.length === 0 && !!(await K(p)).kap[AD]);
    await giris(p);
    await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
    await bekle(500);
    const k = await kart(p), k1 = await K(p), ist = p.istekler[0] || {};
    kontrol("(1) giriş yapılınca: kaptaki belge okundu ve kaptan silindi", k1.okunan[0] === AD && k1.silinen.includes(AD) && !k1.kap[AD], JSON.stringify({ o: k1.okunan, s: k1.silinen }));
    kontrol("(1) PDF olarak sunucuya gitti", ist.tur === "pdf" && ist.mime === "application/pdf" && /^JVBERi/.test(ist.veri || ""), ist.tur + " " + ist.mime);
    kontrol("(1) onay ekranı kendiliğinden geldi (Villa Deniz · 2–7 Temmuz 2027)", /Villa Deniz/.test(k) && /2–7 Temmuz 2027/.test(k), k.slice(0, 90));
    await p.screenshot({ path: KLAS + "/621-kapaliyken-pdf-onay-390.png" });
    // ilk paylaşımda bir kez ipucu, yeni adımlarla
    const ip = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .paylasIpucu"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
    kontrol("(1) ilk paylaşımda ipucu yeni adımlarla", /^Bir dahaki sefere: WhatsApp'ta PDF'i açın, Paylaş'a dokunup Villa Takvimim'i seçin\./.test(ip), ip);
    // öne gelme olayı aynı belgeyi ikinci kez vermez
    const once = p.istekler.length;
    await p.evaluate(() => window.__K.durum({ isActive: true })); await bekle(1500);
    kontrol("(1) öne gelince aynı belge ikinci kez okunmaz", p.istekler.length === once && (await K(p)).okunan.length === 1);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (2) uygulama açıkken: WhatsApp → mesaj metni → Paylaş → Villa Takvimim ----------
  {
    const p = await sayfa(b, {});
    await giris(p);
    await p.click("#villalar button.kart >> nth=0"); await bekle(800);   // kullanıcı başka bir ekranda
    const AD = "metin-1796000100000-e5f6a7b8.txt";
    await p.evaluate(([ad, v]) => { window.__K.kap[ad] = v; window.__K.url({ url: "villatakvim://belge?id=" + ad }); }, [AD, TXT]);
    await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
    await bekle(500);
    const k = await kart(p), k2 = await K(p), ist = p.istekler[0] || {};
    kontrol("(2) açıkken paylaşılan metin: UTF-8 çözülüp 'metin' olarak gitti (Türkçe harfler bozulmadan)", ist.tur === "metin" && ist.veri === METIN, ist.tur + " · " + String(ist.veri).slice(0, 50));
    kontrol("(2) okununca kaptan silindi, onay ekranı geldi", k2.silinen.includes(AD) && !k2.kap[AD] && /Villa Deniz/.test(k), k.slice(0, 60));
    await p.screenshot({ path: KLAS + "/622-acikken-metin-onay-390.png" });
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (3) uzantı uygulamayı açamadı ("Villa Takvimim'i açın, belge sizi bekliyor"): kullanıcı uygulamayı kendisi açar ----------
  {
    const p = await sayfa(b, {});
    await giris(p); await bekle(600);
    const AD = "resim-1796000200000-c9d0e1f2.jpg";
    kontrol("(3) açılışta kap tarandı (boş)", (await K(p)).tarama >= 1 && !p.istekler.length);
    await p.evaluate(([ad, v]) => { window.__K.kap[ad] = v; window.__K.durum({ isActive: true }); }, [AD, PDF]);   // içerik PDF baytları: tür baytlardan anlaşılır
    await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
    await bekle(400);
    const k3 = await K(p);
    kontrol("(3) uygulama öne gelince kaptaki belgeyi kendisi buldu, okudu, sildi", k3.okunan.includes(AD) && !k3.kap[AD] && /Villa Deniz/.test(await kart(p)));
    // bozuk / boş metin: hata bildirimi, belge yine silinir
    await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor) .x"); l.forEach(x => x.click()); }); await bekle(800);
    const BOS = "metin-1796000300000-00000000.txt";
    await p.evaluate(ad => { window.__K.kap[ad] = btoa("   "); window.__K.url({ url: "villatakvim://belge?id=" + ad }); }, BOS);
    await bekle(2500);
    const bil = await p.evaluate(() => document.body.innerText);
    kontrol("(3) boş metin: 'Paylaşılan metin boş.' ve kaptan silindi", /Paylaşılan metin boş\./.test(bil) && !(await K(p)).kap[BOS]);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (4) rehber: yalnız "Belgeden rezervasyon ekle" penceresinde, seçeneklerin altında düğme-satır ----------
  for (const [yazi, gen, ek] of [[null, 390, "390"], ["buyuk", 390, "buyuk-390"], ["cokbuyuk", 320, "cokbuyuk-320"]]) {
    const p = await sayfa(b, { yazi, gen });
    await giris(p); await bekle(500);
    kontrol(ek + ": Villalar'da rehber bağlantısı yok", !(await p.$("#anaBelgeYer .bgPaylasLink")));
    await p.click("#anaBelgeYer .belgeGiris"); await bekle(800);
    const s = await p.evaluate(() => { const r = document.getElementById("bd-paylas"), sec = document.getElementById("bd-sec");
      if (!r) return null;
      const t = r.getBoundingClientRect(), u = sec.getBoundingClientRect();
      return { t: r.innerText.replace(/\s+/g, " ").trim(), alt: t.top >= u.bottom - 1, svg: !!r.querySelector(".psSimge svg"), h: t.height,
        tasan: [r, ...r.querySelectorAll("span")].filter(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > innerWidth + 0.5).length }; });
    kontrol(ek + ": düğme-satır seçeneklerin altında: paylaş simgesi · 'WhatsApp'tan da gönderebilirsiniz' · 'Nasıl? ›'", s && s.alt && s.svg &&
      s.t === "WhatsApp'tan da gönderebilirsiniz Nasıl? ›" && s.h >= 44 && !s.tasan, JSON.stringify(s));
    await p.evaluate(() => document.getElementById("bd-paylas").scrollIntoView({ block: "center" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/623-pencere-satir-" + ek + ".png" });
    await p.click("#bd-paylas"); await bekle(700);
    const r = await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); const o = l[l.length - 1];
      return { n: l.length, t: o.innerText.replace(/\s+/g, " "), svg: o.querySelectorAll(".prCizim").length, wa: /whatsapp/i.test(o.querySelector(".sheet").innerHTML.replace(/WhatsApp'(ta|tan)/g, "")),
        tasan: [...o.querySelectorAll(".prAdim, .prMetin, .prCizim")].filter(x => x.getBoundingClientRect().right > innerWidth + 0.5).length }; });
    kontrol(ek + ": rehber pencerenin üstünde açılır (pencere kapanmaz), 3 adım 3 çizim, WhatsApp logosu yok, taşma yok", r.n === 2 && r.svg === 3 && !r.wa && !r.tasan, JSON.stringify({ n: r.n, svg: r.svg, tasan: r.tasan }));
    kontrol(ek + ": adımlar: 1) PDF'e dokunup açın 2) sağ alttaki Paylaş 3) Villa Takvimim; yoksa sola kaydır → Diğer (•••) → Düzenle → +",
      /1 WhatsApp'ta PDF'e dokunup açın\./.test(r.t) && /2 Sağ alttaki Paylaş simgesine dokunun\./.test(r.t) &&
      /3 Uygulama sırasında Villa Takvimim'e dokunun\. Görünmüyorsa sırayı sola kaydırıp Diğer \(•••\)'e dokunun, sağ üstte Düzenle → Villa Takvimim'in yanındaki \+ \(Favoriler'e eklenir, hep başta durur\)\./.test(r.t), r.t.slice(0, 120));
    await p.screenshot({ path: KLAS + "/624-rehber-ust-" + ek + ".png" });
    await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); const o = l[l.length - 1]; o.scrollTop = o.scrollHeight; o.querySelector(".sheet") && (o.querySelector(".sheet").scrollTop = 1e5); }); await bekle(300);
    await p.screenshot({ path: KLAS + "/625-rehber-alt-" + ek + ".png" });
    await p.click("#pr-tamam"); await bekle(500);
    kontrol(ek + ": 'Anladım' rehberi kapatır, belge penceresi açık kalır", (await p.evaluate(() => document.querySelectorAll(".overlay:not(.kapaniyor)").length)) === 1 && !!(await p.$("#bd-paylas")));
    kontrol(ek + ": sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (5) web sitesinde (uygulama değil) düğme-satır görünmez ----------
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { if (sessionStorage.getItem("kuruldu")) return; sessionStorage.setItem("kuruldu", "1");
      localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1"); localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); });
    const p = await ctx.newPage(); p.hatalar = []; p.on("pageerror", e => p.hatalar.push(e.message));
    await p.goto(ADRES); await bekle(1200); await giris(p);
    await p.click("#anaBelgeYer .belgeGiris"); await bekle(800);
    kontrol("(5) web sitesinde düğme-satır yok", !!(await p.$("#bd-sec")) && !(await p.$("#bd-paylas")));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await ctx.close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
