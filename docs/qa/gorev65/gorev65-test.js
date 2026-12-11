// Görev 65 — "Demo'yu gez" (65.1), bakıcı iptal edemez (65.2), kalandan fazla ödeme sorusu (65.3), belge onayını geri alma (65.4).
// Gerçek veritabanına hiçbir istek gitmez: bulut gereken akışlar Görev 64'ün sahte Supabase'iyle (docs/qa/gorev64/qa-ortam.js),
// demo akışları sahte sunucusuz (demo zaten hiçbir yere istek göndermez; test de dış adreslerin hepsini keser ve sayar).
// Kullanım: node docs/qa/gorev65/gorev65-test.js <adres> <ekran klasörü> [bölümler, ör. ABCD]
//   A demo (TR + EN, telefon / bilgisayar, internetsiz, iPhone sahte ortamı, demodan çıkış)   B bakıcı iptal   C fazla ödeme   D onayı geri al
const { webkit } = require("playwright-core");
const Q = require("../gorev64/qa-ortam");
const [ADRES, KLAS, SEC] = process.argv.slice(2);
const { bekle } = Q;
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const calis = h => !SEC || SEC.includes(h);
const resim = (p, ad) => p.screenshot({ path: KLAS + "/" + ad + ".png" });
const gorunur = (p, sec) => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.classList.contains("hide")) return false;
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }, sec);
const villaAc = async (p, i) => { await Q.sekme(p, 0); await p.evaluate(i => document.querySelectorAll("#villalar button.kart")[i || 0].click(), i); await bekle(900); };
const ustBas = async (p, sec, ms) => { await p.evaluate(s => { const l = [...document.querySelectorAll(".overlay:not(.kapaniyor)")]; const o = l[l.length - 1];
  const e = (o || document).querySelector(s); if (!e) throw new Error("yok: " + s); e.click(); }, sec); await bekle(ms || 600); };
const rezAc = async (p, misafir) => {
  await p.evaluate(ad => { const x = [...document.querySelectorAll("#liste .row, #siradaki [data-id]")].find(e => e.textContent.includes(ad)); if (x) x.click(); }, misafir);
  await bekle(900);
};

// 10.200 ₺ kalanlı rezervasyon (8.000 konaklama + 5.000 depozito − 2.800 kapora); bugün giriş
function veriOdeme() {
  const V = Q.bosVeri();
  const v = Q.villaEkle(V, "Villa Zeytin");
  Q.rezEkle(V, v, 0, 4, { misafir: "Ayşe Yılmaz", tutar: 8000, depozito: 5000, odenen: 2800 });
  Q.rezEkle(V, v, 9, 3, { misafir: "Mehmet Kaya", tutar: 8000, depozito: 5000, odenen: 2800 });
  return V;
}
const KANCA = [
  ["  function yerlestirPencere(v,r){", "  window.__yp=function(ad){ var v=S.villalar[0]; return yerlestirPencere(v,v.rez.filter(function(x){ return x.guest===ad; })[0]); };\n  function yerlestirPencere(v,r){"],
  ["  function odemeAlPanel(v,r,sor){", "  window.__oap=function(ad){ var v=S.villalar[0]; return odemeAlPanel(v,v.rez.filter(function(x){ return x.guest===ad; })[0],true); };\n  function odemeAlPanel(v,r,sor){"]
];
const soru = p => p.evaluate(() => { const o = document.querySelector(".overlay.fazlaSoru"); return o ? o.innerText.replace(/\s+/g, " ").trim() : null; });
const odemeYazilan = (p, tutar) => p.S.yazilan.some(x => /^odemeler/.test(x.yol) && [].concat(x.govde || []).some(g => g && +g.tutar === tutar));

(async () => {
  const b = await webkit.launch();

  // ================= A: 65.1 "Demo'yu gez" =================
  if (calis("A")) {
    const path = require("path"), fs = require("fs"), os = require("os");
    const { VERI, formHTML, uret, chromiumAc } = require("../gorev63/uret.js");
    const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "g65a-"));
    const BOZUK = path.join(GECICI, "villasepeti-bozuk.pdf"), DOGRU = path.join(__dirname, "../gorev63/ornekler/villasepeti-uydurma.pdf");
    const ch = await chromiumAc();
    fs.writeFileSync(BOZUK, (await uret(ch, formHTML(Object.assign(JSON.parse(JSON.stringify(VERI)), { odeme: VERI.odeme.map((x, i) => i === 2 ? ["Toplam Ücret", "79.010 ₺", true] : x) })), "bozuk", null, false)).pdf);
    await ch.close();
    // dışarı giden her istek sayılır (sahte Supabase dahil); demo fotoğrafları uygulamanın içinden mi geliyor
    const izle = p => { p.disari = []; p.foto = []; p.on("request", r => { const u = r.url(); if (!u.startsWith("http://127.0.0.1")) p.disari.push(u); });
      p.on("response", r => { if (/\/img\/demo\//.test(r.url())) p.foto.push(r.status()); }); };
    const gercekKayit = p => p.evaluate(() => { const S = window.VILLA_DEMO ? null : localStorage; if (!S) return null; const o = {}; for (let i = 0; i < S.length; i++) { const k = S.key(i); o[k] = S.getItem(k); } return o; });
    const demoAc = async p => {
      await Promise.all([p.waitForEvent("load"), p.evaluate(() => document.getElementById("g-demo").click())]);
      await p.waitForFunction(() => window.VILLA_DEMO && !document.getElementById("acilis") && document.querySelector("#villalar button.kart"), null, { timeout: 15000 }).catch(() => {});
      await bekle(900);
    };
    const villaSec = async (p, ad) => { await Q.sekme(p, 0); await p.evaluate(ad => [...document.querySelectorAll("#villalar button.kart")].find(b => b.textContent.includes(ad)).click(), ad); await bekle(1000); };
    const demoYokMetin = p => p.evaluate(() => { const o = [...document.querySelectorAll(".overlay.demoYok:not(.kapaniyor)")].pop(); return o ? o.innerText.replace(/\s+/g, " ").trim() : null; });
    const demoYokKapat = async p => { await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay.demoYok:not(.kapaniyor)")].pop(); o && o.querySelector("#dy-tamam").click(); }); await bekle(600); };
    const onizCerceve = async p => {
      for (let i = 0; i < 40; i++) { const f = p.frames().find(x => /g\.html\?onizleme=1/.test(x.url())); if (f && await f.evaluate(() => !!document.querySelector("h1")).catch(() => false)) return f; await bekle(250); }
      return null;
    };
    const gunK = n => Q.gun(n);

    // ---------- A1–A9: TR, 390 px, girişsiz ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true, kanca: true });
      izle(p);
      const g = await p.evaluate(() => ({ dugme: (document.getElementById("g-demo") || {}).innerText, alt: (document.getElementById("g-demoAlt") || {}).innerText,
        gor: !!document.getElementById("g-demo") && document.getElementById("g-demo").offsetParent !== null,
        sira: (() => { const l = [...document.querySelectorAll("#giris button")].filter(x => x.offsetParent !== null).map(x => x.id); return l.indexOf("g-demo") > l.indexOf("g-gonder"); })(),
        ghost: document.getElementById("g-demo").classList.contains("ghost") }));
      kontrol("65.1 giriş ekranında 'Demo'yu gez' (çerçeveli) + 'Hesap açmadan örnek villalarla deneyin', ana düğmenin altında",
        g.gor && /Demo'yu gez/.test(g.dugme) && g.alt === "Hesap açmadan örnek villalarla deneyin" && g.sira && g.ghost, JSON.stringify(g));
      await p.evaluate(() => document.getElementById("g-demo").scrollIntoView({ block: "center" })); await bekle(300);
      await resim(p, "651-giris-demoyu-gez-390");
      const once = await gercekKayit(p);
      p.disari = [];
      await demoAc(p);
      const s = await p.evaluate(() => { const e = document.getElementById("demoSerit"); if (!e) return null; const r = e.getBoundingClientRect();
        return { t: e.innerText.replace(/\s+/g, " ").trim(), ust: r.top, pos: getComputedStyle(e).position, h: Math.round(r.height) }; });
      kontrol("65.1 demo açıldı: üstte sabit şerit 'Demo · örnek veriler, kaydedilmez' + 'Demodan çık'",
        !!s && s.t === "Demo · örnek veriler, kaydedilmez Demodan çık" && s.ust === 0 && s.pos === "fixed", JSON.stringify(s));
      kontrol("65.1 demo: oturum açılmadı, 4 örnek villa", await p.evaluate(() => !document.getElementById("giris").offsetParent && document.querySelectorAll("#villalar button.kart").length === 4 && !(window.VT && VT.girisli && VT.girisli())));
      await resim(p, "651-demo-villalar-390");
      await villaSec(p, "Villa Lavanta");
      kontrol("65.1 villa ekranı açıldı (Villa Lavanta)", /Villa Lavanta/.test(await p.evaluate(() => document.body.innerText)));
      await resim(p, "651-demo-villa-390");
      // rezervasyon
      const r0 = await p.evaluate(b => { const v = window.__S().villalar.find(x => x.ad === "Villa Lavanta"); const l = v.rez.filter(r => r.start > b).sort((a, c) => a.start < c.start ? -1 : 1); return l[0]; }, gunK(0));
      await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, r0.start); await bekle(900);
      if (/Hangisini açmak/.test(await Q.ustMetin(p))) { await p.evaluate(ad => { const x = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(e => e.textContent.includes(ad)); x && x.click(); }, r0.guest); await bekle(900); }
      kontrol("65.1 rezervasyon detayı açıldı (" + r0.guest + ")", (await Q.ustMetin(p)).includes(r0.guest));
      await resim(p, "651-demo-rezervasyon-390");
      await Q.kapatHepsi(p);
      // teklif → önizleme
      await p.evaluate(() => document.getElementById("teklifBtn").click()); await bekle(900);
      const tkS = await Q.ustMetin(p);
      kontrol("65.1 Teklifler → yeni teklif, 'Demo'da gerçek bağlantı oluşturulmaz' + 'Teklifi önizle'", /Demo'da gerçek bağlantı oluşturulmaz/.test(tkS) && /Teklifi önizle/.test(tkS) && !/WhatsApp'ta gönder/.test(tkS), tkS.slice(0, 160));
      await p.evaluate(a => { const s = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); };
        s("tk-giris", a[0]); s("tk-cikis", a[1]); }, [gunK(21), gunK(24)]); await bekle(500);
      await p.evaluate(() => document.getElementById("tk-wa").click());
      let f = await onizCerceve(p); await bekle(1200);
      const tk = f ? await f.evaluate(() => ({ h1: document.querySelector("h1").innerText, serit: (document.querySelector(".tSerit") || {}).innerText || "",
        foto: [...document.querySelectorAll(".galeri img")].map(i => i.getAttribute("src")), yuklu: [...document.querySelectorAll(".galeri img")].slice(0, 1).every(i => i.complete && i.naturalWidth > 0) })) : null;
      kontrol("65.1 teklif önizlemesi: misafir sayfası çerçevede, 'Size özel teklif', paketli fotoğraflar", !!tk && tk.h1 === "Villa Lavanta" && /Size özel teklif/.test(tk.serit) &&
        tk.foto.length === 3 && tk.foto.every(u => /\/img\/demo\/lavanta-\d\.webp$/.test(u)) && tk.yuklu, JSON.stringify(tk));
      kontrol("65.1 önizleme başlığı: 'Önizleme · Misafirin göreceği teklif · bağlantı oluşturulmaz' + Kapat",
        /^Önizleme Misafirin göreceği teklif · bağlantı oluşturulmaz Kapat$/.test(await p.evaluate(() => document.querySelector(".onizPerde .onizUst").innerText.replace(/\s+/g, " ").trim())));
      await resim(p, "651-demo-teklif-onizleme-390");
      await p.evaluate(() => document.querySelector(".onizPerde .onizX").click()); await bekle(500);
      kontrol("65.1 önizleme kapandı, teklif penceresi yerinde", !(await p.$(".onizPerde")) && /Teklifi önizle/.test(await Q.ustMetin(p)));
      await Q.kapatHepsi(p);
      // villa sayfası → önizleme
      await p.evaluate(() => document.getElementById("paylasBtn").click()); await bekle(900);
      const yo = await Q.ustMetin(p);
      kontrol("65.1 Villa sayfası: 'Demo'da bağlantı oluşturulmaz' + 'Sayfayı önizle' (Yayınla yok)", /Demo'da bağlantı oluşturulmaz/.test(yo) && /Sayfayı önizle/.test(yo) && !/Yayınla/.test(yo), yo.slice(0, 200));
      await p.evaluate(() => document.getElementById("yo-yayinla").click());
      f = await onizCerceve(p); await bekle(1000);
      kontrol("65.1 villa sayfası önizlemesi açıldı (Villa Lavanta, takvim)", !!f && await f.evaluate(() => document.querySelector("h1").innerText === "Villa Lavanta" && !!document.querySelector("#takvim .gun, #takvim button, #takvim td")));
      await resim(p, "651-demo-villa-sayfasi-onizleme-390");
      const url0 = f.url();
      await f.evaluate(() => { const a = document.querySelector("a.dipTel"); a.scrollIntoView(); a.click(); }); await bekle(600);
      const not = await f.evaluate(() => { const n = document.getElementById("onizNot"); return n && n.classList.contains("acik") ? n.innerText : null; });
      kontrol("65.1 önizlemede WhatsApp bağlantısı açılmaz, not: 'Önizleme: misafir bu düğmeye dokununca size WhatsApp'tan yazar.'",
        not === "Önizleme: misafir bu düğmeye dokununca size WhatsApp'tan yazar." && f.url() === url0 && p.context().pages().length === 1, not);
      await resim(p, "651-demo-onizleme-whatsapp-notu-390");
      await p.evaluate(() => document.querySelector(".onizPerde .onizX").click()); await bekle(400);
      await Q.kapatHepsi(p);
      // Gelir & gider
      await p.evaluate(() => document.getElementById("kasaBtn").click()); await bekle(1200);
      kontrol("65.1 Gelir & gider açıldı", /Gelir/.test(await p.evaluate(() => document.body.innerText.slice(0, 4000))));
      await resim(p, "651-demo-gelir-gider-390");
      await Q.kapatHepsi(p); await p.evaluate(() => { const b = document.querySelector(".appBar .geri, #geriBtn, .appBar button"); }); 
      // sunucu isteyen yerler: iCal, bakıcılar
      await villaSec(p, "Villa Zeytin");
      for (const [id, bas] of [["dtBtn", "Airbnb, Booking ve diğer siteler"], ["bakiciBtn", "Bakıcılar"]]) {
        await p.evaluate(id => document.getElementById(id).click(), id); await bekle(800);
        const m = await demoYokMetin(p);
        kontrol("65.1 " + bas + " → 'Demo'da kullanılamaz' (kibar açıklama, Anladım / Demodan çık)", !!m && m.startsWith(bas) && /Demo'da kullanılamaz\. Bu özellik gerçek hesapla çalışır/.test(m) && /Anladım/.test(m) && /Demodan çık/.test(m), m);
        if (id === "dtBtn") await resim(p, "651-demo-ical-kullanilamaz-390");
        await demoYokKapat(p);
      }
      // takvim sekmesi
      await Q.sekme(p, 1); await bekle(600);
      kontrol("65.1 Takvim sekmesi açıldı", await gorunur(p, "#ajanda"));
      await resim(p, "651-demo-takvim-390");
      // Hesap: Hesabım → hesap silme, Bildirimler
      await Q.sekme(p, 2);
      kontrol("65.1 Hesap'ta 'Hesabım' görünür (Demo · örnek hesap)", /Hesabım Demo · örnek hesap/.test(await p.evaluate(() => document.getElementById("hesapBtn").offsetParent ? document.getElementById("hesapBtn").innerText.replace(/\s+/g, " ") : "")));
      await p.evaluate(() => document.getElementById("hesapBtn").click()); await bekle(800);
      await p.evaluate(() => document.getElementById("h-sil").click()); await bekle(800);
      let m = await demoYokMetin(p);
      kontrol("65.1 Hesabımı kalıcı olarak sil → 'Demo'da kullanılamaz'", !!m && m.startsWith("Hesabımı kalıcı olarak sil") && /Demo'da kullanılamaz/.test(m), m);
      await resim(p, "651-demo-hesap-silme-kullanilamaz-390");
      await demoYokKapat(p); await Q.kapatHepsi(p);
      await p.evaluate(() => document.getElementById("hs-bildirim").scrollIntoView({ block: "center" })); await bekle(300);
      kontrol("65.1 Hesap → Bildirimler: 'Demo'da kullanılamaz.'", (await p.evaluate(() => document.getElementById("hs-bildirimNot").innerText)) === "Demo'da kullanılamaz.");
      await p.evaluate(() => document.getElementById("hs-bildirim").click()); await bekle(700);
      m = await demoYokMetin(p);
      kontrol("65.1 bildirim anahtarı → 'Demo'da kullanılamaz' (izin istenmez)", !!m && m.startsWith("Bildirimler"), m);
      await demoYokKapat(p);
      // belge: telefonda okunan / okunamayan / örnek belge
      await Q.sekme(p, 0);
      const belgeAc = async (dosya) => {
        await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(700);
        const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="dosya"]')]); await fc.setFiles(dosya);
      };
      await belgeAc(DOGRU); await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
      kontrol("65.1 belge (Villasepeti şablonu) demoda telefonda okundu", /Villa Zeytin/.test(await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText : ""; })));
      await Q.kapatHepsi(p);
      await belgeAc(BOZUK); await bekle(4000);
      const bs = await p.evaluate(() => (document.getElementById("bd-sonuc") || {}).innerText || "");
      kontrol("65.1 telefonda okunamayan belge: 'Demo'da yalnız telefonda okuma çalışır.' (onay sorulmaz, gönderilmez)", /^Demo'da yalnız telefonda okuma çalışır\./.test(bs) && !(await p.$(".belgeIzin")), bs);
      await resim(p, "651-demo-belge-yalniz-telefonda-390");
      await p.evaluate(() => { const b = document.getElementById("bd-demoOku"); b && b.click(); }); await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
      kontrol("65.1 örnek belge ('Bu belgeyi oku') demoda okunuyor", /Villa Lavanta/.test(await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText : ""; })));
      await Q.kapatHepsi(p);
      kontrol("65.1 demo boyunca dışarı (sunucu, fotoğraf sitesi) HİÇ istek yok", p.disari.length === 0, p.disari.slice(0, 3).join(" | "));
      kontrol("65.1 fotoğraflar uygulamanın içinden (img/demo) yüklendi", p.foto.length >= 4 && p.foto.every(x => x === 200 || x === 304), p.foto.length + " dosya");
      // Demodan çık
      await Promise.all([p.waitForEvent("load"), p.evaluate(() => document.getElementById("demoCik").click())]);
      await bekle(1500);
      const son = await gercekKayit(p);
      kontrol("65.1 'Demodan çık' → giriş ekranı, demo bayrağı silindi", await p.evaluate(() => !window.VILLA_DEMO && !document.getElementById("demoSerit") && !!document.getElementById("giris").offsetParent && !sessionStorage.getItem("vt-demo")));
      kontrol("65.1 cihazdaki gerçek kayıtlar demodan önceki gibi (kalıcı hiçbir şey yazılmadı)", JSON.stringify(once) === JSON.stringify(son), Object.keys(son || {}).filter(k => (once || {})[k] !== son[k]).join(","));
      await resim(p, "651-demodan-cikis-giris-390");
      kontrol("65.1 sayfa hatası yok (A TR)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A10: rehber (yardımlı mod) demoda çalışır ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true, ls: { "vt-yardim": JSON.stringify({ acik: true, s: 22 }) } });
      await demoAc(p);
      await villaSec(p, "Villa Zeytin");
      await p.evaluate(() => document.getElementById("fiyatBtn").click()); await bekle(1800);
      const rh = await p.evaluate(() => { const e = document.querySelector(".rh .rhBalon"); return e && getComputedStyle(e).opacity !== "0" ? e.innerText.replace(/\s+/g, " ").trim() : null; });
      kontrol("65.1 rehber (yardımlı mod açık) demoda çalışıyor: Fiyatlar'da adım adım balon", !!rh, rh && rh.slice(0, 80));
      await resim(p, "651-demo-rehber-390");
      kontrol("65.1 sayfa hatası yok (rehber)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A11: internet yokken demo açılır ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true });
      izle(p);
      p.cevrimdisi = true;
      await p.context().addInitScript(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); });
      await demoAc(p);
      const d = await p.evaluate(() => ({ demo: !!window.VILLA_DEMO, onLine: navigator.onLine, kart: document.querySelectorAll("#villalar button.kart").length,
        serit: !!document.querySelector(".cevrimSerit.acik") }));
      kontrol("65.1 internetsiz: demo açıldı, 4 villa, 'çevrimdışı' şeridi yok", d.demo && d.onLine === false && d.kart === 4 && !d.serit, JSON.stringify(d));
      await villaSec(p, "Villa Deniz"); await bekle(800);
      kontrol("65.1 internetsiz: fotoğraflar yüklendi (uygulamanın içinden), dışarı istek yok", p.foto.length >= 3 && p.foto.every(x => x === 200 || x === 304) && p.disari.length === 0, p.foto.length + " / " + p.disari.length);
      await Q.sekme(p, 0); await resim(p, "651-demo-internetsiz-390");
      kontrol("65.1 sayfa hatası yok (internetsiz)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A12: gerçek oturum: düğme görünmez; demodan çıkınca oturum bozulmaz ----------
    {
      const V = Q.veriSeti("tek");
      const p = await Q.ac(b, { veri: V, adres: ADRES });
      kontrol("65.1 girişli kullanıcıda giriş ekranı ve 'Demo'yu gez' görünmez", await p.evaluate(() => !document.getElementById("giris").offsetParent && !document.getElementById("g-demo").offsetParent && document.querySelectorAll("#villalar button.kart").length === 1));
      const once = await gercekKayit(p);
      await Promise.all([p.waitForEvent("load"), p.evaluate(() => { sessionStorage.setItem("vt-demo", "1"); location.reload(); })]);
      await p.waitForFunction(() => window.VILLA_DEMO && document.querySelectorAll("#villalar button.kart").length === 4, null, { timeout: 15000 }).catch(() => {});
      kontrol("65.1 (oturum varken bayrakla) demo bellekte açıldı: 4 örnek villa", await p.evaluate(() => !!window.VILLA_DEMO && document.querySelectorAll("#villalar button.kart").length === 4));
      await Promise.all([p.waitForEvent("load"), p.evaluate(() => document.getElementById("demoCik").click())]);
      await p.waitForFunction(() => !document.getElementById("acilis") && document.querySelectorAll("#villalar button.kart").length >= 1, null, { timeout: 15000 }).catch(() => {}); await bekle(1200);
      const son = await gercekKayit(p);
      const d = await p.evaluate(() => ({ kart: [...document.querySelectorAll("#villalar button.kart")].map(b => b.innerText.replace(/\s+/g, " ").slice(0, 40)), girisli: !!(window.VT && VT.girisli && VT.girisli()) }));
      kontrol("65.1 demodan çıkınca gerçek oturum yerinde: girişli, bulut villası (Villa Zeytin)", d.girisli && d.kart.length === 1 && /Villa Zeytin/.test(d.kart[0]), JSON.stringify(d));
      // uygulama her açılışta erişim jetonunu yeniler (normal); aynı kullanıcı ve aynı yenileme anahtarı = oturum bozulmamış
      const os0 = JSON.parse(once["villa-takvim-oturum"] || "{}"), os1 = JSON.parse(son["villa-takvim-oturum"] || "{}");
      kontrol("65.1 oturum aynı kullanıcıda (yenileme anahtarı aynı), diğer kayıtlar değişmedi", !!os0.user && os0.user.id === os1.user.id && os0.refresh_token === os1.refresh_token &&
        Object.keys(once).every(k => k === "villa-takvim-oturum" || k === "villa-takvim-v2" || /isk/i.test(k) || once[k] === son[k]),
        Object.keys(once).filter(k => once[k] !== son[k]).join(","));
      kontrol("65.1 sayfa hatası yok (oturum)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A13: İngilizce ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true, dil: "en", kanca: true });
      const g = await p.evaluate(() => [document.getElementById("g-demo").innerText.trim(), document.getElementById("g-demoAlt").innerText.trim()]);
      kontrol("65.1 EN giriş: 'Try the demo' / 'Explore with sample villas, no account needed'", g[0] === "Try the demo" && g[1] === "Explore with sample villas, no account needed", g.join(" | "));
      await p.evaluate(() => document.getElementById("g-demo").scrollIntoView({ block: "center" })); await bekle(300);
      await resim(p, "651-giris-demoyu-gez-390-en");
      await demoAc(p);
      const s = await p.evaluate(() => document.getElementById("demoSerit").innerText.replace(/\s+/g, " ").trim());
      kontrol("65.1 EN şerit: 'Demo · sample data, not saved' + 'Exit demo'", s === "Demo · sample data, not saved Exit demo", s);
      await resim(p, "651-demo-villalar-390-en");
      await villaSec(p, "Villa Lavanta");
      await p.evaluate(() => document.getElementById("paylasBtn").click()); await bekle(800);
      await p.evaluate(() => document.getElementById("yo-yayinla").click());
      const f = await onizCerceve(p); await bekle(1000);
      const ust = await p.evaluate(() => document.querySelector(".onizPerde .onizUst").innerText.replace(/\s+/g, " ").trim());
      kontrol("65.1 EN önizleme: 'Preview · What the guest sees · no link is created', sayfa İngilizce", ust === "Preview What the guest sees · no link is created Close" && !!f && await f.evaluate(() => document.documentElement.lang === "en"), ust);
      await resim(p, "651-demo-villa-sayfasi-onizleme-390-en");
      await p.evaluate(() => document.querySelector(".onizPerde .onizX").click()); await Q.kapatHepsi(p);
      await p.evaluate(() => document.getElementById("dtBtn").click()); await bekle(800);
      const m = await demoYokMetin(p);
      kontrol("65.1 EN 'Not available in the demo. This feature works with a real account…'", /Not available in the demo\. This feature works with a real account/.test(m || "") && /Exit demo/.test(m || ""), m);
      await resim(p, "651-demo-ical-kullanilamaz-390-en");
      await demoYokKapat(p);
      // demoda dil değişince demo sürer, seçim kalır
      await Q.sekme(p, 2);
      await Promise.all([p.waitForEvent("load"), p.evaluate(() => [...document.querySelectorAll("#hs-dil button")].find(b => b.dataset.d === "tr").click())]);
      await p.waitForFunction(() => window.VILLA_DEMO && document.querySelector("#villalar button.kart"), null, { timeout: 15000 }).catch(() => {}); await bekle(800);
      kontrol("65.1 demoda dil değişti (Türkçe), demo sürüyor", await p.evaluate(() => !!window.VILLA_DEMO && document.getElementById("demoSerit").innerText.includes("örnek veriler") && window.DIL.dil === "tr"));
      kontrol("65.1 sayfa hatası yok (EN)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A14: iPhone (sahte uygulama ortamı): izin istenmez; bildirim kartı "Demo'da kullanılamaz" ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true, ios: true, degistir: [["  function demoPushSor(){", "  window.__dps=function(){ return demoPushSor(); };\n  function demoPushSor(){"]] });
      await p.context().addInitScript(() => {
        window.__izin = []; window.__stil = [];
        const iz = ad => function () { window.__izin.push(ad); return Promise.resolve({ receive: "granted", camera: "granted", photos: "granted" }); };
        const P = window.Capacitor.Plugins;
        P.PushNotifications = { checkPermissions: () => Promise.resolve({ receive: "prompt" }), requestPermissions: iz("bildirim"), register: iz("bildirim-kayit"), addListener: () => Promise.resolve({ remove() {} }) };
        P.Camera = { checkPermissions: () => Promise.resolve({ camera: "prompt", photos: "prompt" }), requestPermissions: iz("kamera"), getPhoto: iz("kamera-ac") };
        P.BiometricAuthNative = { checkBiometry: () => Promise.resolve({ isAvailable: true, biometryType: 2 }), internalAuthenticate: iz("faceid"), authenticate: iz("faceid") };
        P.StatusBar = { setStyle: x => { window.__stil.push(x.style); return Promise.resolve(); } };
        try { navigator.mediaDevices && (navigator.mediaDevices.getUserMedia = iz("kamera-web")); } catch (e) {}
      });
      await demoAc(p);
      await bekle(2500);
      const d = await p.evaluate(() => ({ demo: !!window.VILLA_DEMO, native: document.documentElement.classList.contains("native"), izin: window.__izin, stil: window.__stil.slice(-1)[0] }));
      kontrol("65.1 iPhone: demo açılırken hiçbir izin istenmedi (bildirim, Face ID, kamera)", d.demo && d.native && d.izin.length === 0, JSON.stringify(d));
      kontrol("65.1 iPhone: durum çubuğu yazısı koyu (açık sarı şeridin üstünde)", d.stil === "LIGHT", d.stil);
      await p.evaluate(() => window.__dps()); await bekle(900);
      kontrol("65.1 iPhone: bildirim kartı demoda görünüyor ('Rezervasyon yaklaşınca haber verelim mi?')", /Rezervasyon yaklaşınca haber verelim mi\?/.test(await Q.ustMetin(p)));
      await p.evaluate(() => document.getElementById("push-ac").click()); await bekle(900);
      const m = await demoYokMetin(p);
      kontrol("65.1 iPhone: 'Evet, haber ver' → 'Demo'da kullanılamaz', izin istenmedi", !!m && m.startsWith("Bildirimler") && (await p.evaluate(() => window.__izin.length)) === 0, m);
      await resim(p, "651-demo-iphone-bildirim-kullanilamaz-390");
      kontrol("65.1 sayfa hatası yok (iPhone)", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // ---------- A15: bilgisayar (geniş ekran) ----------
    {
      const p = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, oturumsuz: true });
      await p.setViewportSize({ width: 1280, height: 800 }); await bekle(400);
      await demoAc(p);
      const d = await p.evaluate(() => { const s = document.getElementById("demoSerit").getBoundingClientRect(), ic = document.querySelector("#demoSerit .dsIc").getBoundingClientRect(),
        w = document.querySelector(".wrap").getBoundingClientRect(); return { sw: Math.round(s.width), icSol: Math.round(ic.left), wSol: Math.round(w.left), tas: document.documentElement.scrollWidth > innerWidth }; });
      kontrol("65.1 geniş ekran: şerit boydan boya, yazı uygulama sütunuyla hizalı", d.sw === 1280 && Math.abs(d.icSol - d.wSol) < 4 && !d.tas, JSON.stringify(d));
      await resim(p, "651-demo-bilgisayar-1280");
      await p.context().close();
    }
    fs.rmSync(GECICI, { recursive: true, force: true });
  }


  // ================= B: 65.2 bakıcı rezervasyonu iptal edemez =================
  if (calis("B")) {
    const V = Q.veriSeti("bakici");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0);
    const hedef = V.tablolar.rezervasyonlar.find(x => x.baslangic > Q.gun(-4) && x.villa_id === V.tablolar.villalar[0].id);
    await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, hedef.baslangic); await bekle(900);
    if (/Hangisini açmak/.test(await Q.ustMetin(p))) { await p.evaluate(ad => { const x = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(e => e.textContent.includes(ad)); x && x.click(); }, hedef.misafir); await bekle(900); }
    const d = await Q.ustMetin(p);
    kontrol("65.2 bakıcı: rezervasyon detayı açıldı (" + hedef.misafir + ")", d.includes(hedef.misafir), d.slice(0, 80));
    kontrol("65.2 bakıcı: 'Rezervasyonu iptal et' düğmesi yok", !(await p.$("#d-iptal")) && !/Rezervasyonu iptal et/.test(d));
    await p.evaluate(() => { const s = [...document.querySelectorAll(".overlay:not(.kapaniyor) .sheet")].pop(); if (s) s.scrollTop = s.scrollHeight; }); await bekle(300);
    await resim(p, "652-bakici-iptal-yok-390");
    kontrol("65.2 bakıcı: sunucuya silme isteği yok", !p.S.yazilan.some(x => x.m === "DELETE" && /^rezervasyonlar/.test(x.yol)));
    kontrol("65.2 sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
    // sahip: düğme yerinde
    const V2 = Q.veriSeti("tek");
    const p2 = await Q.ac(b, { veri: V2, adres: ADRES });
    await villaAc(p2, 0);
    const h2 = V2.tablolar.rezervasyonlar.find(x => x.baslangic > Q.gun(0));
    await p2.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, h2.baslangic); await bekle(900);
    kontrol("65.2 villa sahibi: 'Rezervasyonu iptal et' yerinde", !!(await p2.$(".overlay:not(.kapaniyor) #d-iptal")));
    await p2.context().close();
  }

  // ================= C: 65.3 kalandan fazla ödeme =================
  if (calis("C")) {
    for (const dil of ["tr", "en"]) {
      const V = veriOdeme();
      const p = await Q.ac(b, { veri: V, adres: ADRES, degistir: KANCA, dil: dil === "en" ? "en" : null });
      await villaAc(p, 0);
      const ek = dil === "en" ? "-en" : "";
      // 1) Ödemeler penceresi → Yeni ödeme
      const hedef = V.tablolar.rezervasyonlar.find(x => x.misafir === "Mehmet Kaya");
      await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, hedef.baslangic); await bekle(900);
      await ustBas(p, "#d-odeme", 900);
      await p.fill(".overlay:not(.kapaniyor) #o-tutar", "1234567"); await bekle(150);
      await ustBas(p, "#o-ekle", 700);
      let s = await soru(p);
      if (dil === "tr") {
        kontrol("65.3 Ödemeler: 'Kalan 10.200 ₺, siz 1.234.567 ₺ yazdınız. Doğru mu?'", /^Kalan 10\.200 ₺, siz 1\.234\.567 ₺ yazdınız\. Doğru mu\?/.test(s || ""), s);
        kontrol("65.3 düğmeler [Evet, kaydet] [Düzelt]", /Evet, kaydet/.test(s || "") && /Düzelt/.test(s || ""));
      } else kontrol("65.3 EN: 'The balance is 10,200 ₺ and you entered 1,234,567 ₺. Is that right?' [Yes, save] [Fix it]",
        /The balance is 10,200 ₺ and you entered 1,234,567 ₺\. Is that right\?/.test(s || "") && /Yes, save/.test(s || "") && /Fix it/.test(s || ""), s);
      kontrol("65.3 soru açıkken hiçbir şey yazılmadı", !odemeYazilan(p, 1234567));
      await resim(p, "653-fazla-odeme-soru-390" + ek);
      if (dil === "tr") {
        await p.evaluate(() => document.querySelector(".fazlaSoru #fz-duzelt").click()); await bekle(500);
        const odak = await p.evaluate(() => document.activeElement && document.activeElement.id);
        kontrol("65.3 [Düzelt] → soru kapanır, Ödemeler açık kalır, tutar alanı seçili", !(await soru(p)) && odak === "o-tutar" && !odemeYazilan(p, 1234567), odak);
        await p.fill(".overlay:not(.kapaniyor) #o-tutar", "1234567");
        await ustBas(p, "#o-ekle", 700);
        await p.evaluate(() => document.querySelector(".fazlaSoru #fz-evet").click()); await bekle(2500);
        kontrol("65.3 [Evet, kaydet] → 1.234.567 ₺ ödeme kaydedildi", odemeYazilan(p, 1234567));
        // kalan kadar ya da az: soru yok
        await Q.kapatHepsi(p);
        const h3 = V.tablolar.rezervasyonlar.find(x => x.misafir === "Ayşe Yılmaz");
        await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, h3.baslangic); await bekle(900);
        if (/Hangisini açmak/.test(await Q.ustMetin(p))) { await p.evaluate(() => { const x = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(e => e.textContent.includes("Ayşe")); x && x.click(); }); await bekle(900); }
        await ustBas(p, "#d-odeme", 900);
        await p.fill(".overlay:not(.kapaniyor) #o-tutar", "10200"); await ustBas(p, "#o-ekle", 2500);
        kontrol("65.3 kalan kadar (10.200 ₺) → soru sorulmadan kaydedildi", !(await soru(p)) && odemeYazilan(p, 10200));
      }
      await Q.kapatHepsi(p);
      // 2) Görev 60 hızlı pencere → Başka tutar aldım
      const V2 = veriOdeme();
      const p2 = dil === "tr" ? await Q.ac(b, { veri: V2, adres: ADRES, degistir: KANCA }) : null;
      if (p2) {
        await villaAc(p2, 0);
        await p2.evaluate(() => window.__yp("Ayşe Yılmaz")); await bekle(900);
        await ustBas(p2, "#hz-baska", 400);
        await p2.fill(".hizliPencere #hz-tutar", "120000");
        await ustBas(p2, "#hz-baskaTamam", 700);
        s = await soru(p2);
        kontrol("65.3 hızlı pencere 'Başka tutar aldım' 120.000 → 'Kalan 10.200 ₺, siz 120.000 ₺ yazdınız. Doğru mu?'", /^Kalan 10\.200 ₺, siz 120\.000 ₺ yazdınız\. Doğru mu\?/.test(s || ""), s);
        await resim(p2, "653-hizli-pencere-baska-tutar-390");
        await p2.evaluate(() => document.querySelector(".fazlaSoru #fz-duzelt").click()); await bekle(500);
        kontrol("65.3 hızlı pencere [Düzelt] → adım 1'de kalır, tutar alanı seçili", await p2.evaluate(() => !document.querySelector(".hizliPencere .akisIc.ikinci") && document.activeElement && document.activeElement.id === "hz-tutar"));
        await ustBas(p2, "#hz-baskaTamam", 700);
        await p2.evaluate(() => document.querySelector(".fazlaSoru #fz-evet").click()); await bekle(800);
        const ikinci = await p2.evaluate(() => { const o = document.querySelector(".hizliPencere"); return o && o.querySelector(".akisIc.ikinci") ? o.innerText.replace(/\s+/g, " ") : null; });
        kontrol("65.3 hızlı pencere [Evet, kaydet] → adım 2 '120.000 ₺ alındı'", /120\.000\s₺ alındı/.test(ikinci || ""), (ikinci || "").slice(0, 120));
        await Q.kapatHepsi(p2);
        // 3) Ödemeyi al paneli (rezervasyon detayındaki "Ödemeyi al")
        await p2.evaluate(() => window.__oap("Mehmet Kaya")); await bekle(900);
        await p2.fill(".overlay:not(.kapaniyor) #ak-tutar", "50000"); await ustBas(p2, "#ak-kaydet", 700);
        s = await soru(p2);
        kontrol("65.3 'Ödemeyi al' paneli 50.000 → soru", /^Kalan 10\.200 ₺, siz 50\.000 ₺ yazdınız\. Doğru mu\?/.test(s || ""), s);
        await p2.evaluate(() => document.querySelector(".fazlaSoru #fz-evet").click()); await bekle(2500);
        kontrol("65.3 'Ödemeyi al' [Evet, kaydet] → 50.000 ₺ kaydedildi", odemeYazilan(p2, 50000));
        kontrol("65.3 sayfa hatası yok (hızlı pencere / Ödemeyi al)", !p2.hatalar.length, p2.hatalar.join(" | "));
        await p2.context().close();
      }
      kontrol("65.3 sayfa hatası yok (" + dil + ")", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
  }

  // ================= D: 65.4 Hesap → Gizlilik → belge onayını geri al =================
  if (calis("D")) {
    const path = require("path"), fs = require("fs"), os = require("os");
    const { VERI, formHTML, uret, chromiumAc } = require("../gorev63/uret.js");
    const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "g65-"));
    const BOZUK = path.join(GECICI, "villasepeti-bozuk.pdf");   // telefonda okunamayan (toplam tutmuyor) uydurma Villasepeti formu
    const ch = await chromiumAc();
    fs.writeFileSync(BOZUK, (await uret(ch, formHTML(Object.assign(JSON.parse(JSON.stringify(VERI)), { odeme: VERI.odeme.map((x, i) => i === 2 ? ["Toplam Ücret", "79.010 ₺", true] : x) })), "bozuk", null, false)).pdf);
    await ch.close();
    const SUNUCU = { misafir_adi: "Selin Aksoy", yetiskin: 3, giris_tarihi: "2027-08-10", cikis_tarihi: "2027-08-16", toplam_tutar: 79000, para_birimi: "TRY",
      kaynak: "villasepeti", villa_adi: "Villa Zeytin", gece: 6, emin_olunmayanlar: [] };
    const gizlilikAc = async p => { await Q.sekme(p, 2); await p.evaluate(() => document.getElementById("olcumSatir").scrollIntoView({ block: "center" })); await bekle(400); };
    const satir = p => p.evaluate(() => { const e = document.getElementById("belgeOnaySatir"); return e && !e.classList.contains("hide") && e.offsetParent !== null ? e.innerText.replace(/\s+/g, " ").trim() : null; });
    const onayDeger = p => p.evaluate(() => localStorage.getItem("vt-belge-bulut"));
    for (const dil of ["tr", "en"]) {
      const V = Q.veriSeti("tek");
      let istek = 0;
      V.fonk["rezervasyon-oku"] = async () => { istek++; return { govde: { alanlar: SUNUCU, model: "qa" }, durum: 200 }; };
      const p = await Q.ac(b, { veri: V, adres: ADRES, ls: { "vt-belge-bulut": "evet" }, dil: dil === "en" ? "en" : null });
      await gizlilikAc(p);
      const s1 = await satir(p);
      if (dil === "tr") kontrol("65.4 onay verilmiş: Gizlilik'te 'Telefonda okunamayan belgeler Claude'a gönderilir · Onayı geri al'", s1 === "Telefonda okunamayan belgeler Claude'a gönderilir Onayı geri al", s1);
      else kontrol("65.4 EN: 'Documents the phone can't read are sent to Claude · Withdraw consent'", s1 === "Documents the phone can't read are sent to Claude Withdraw consent", s1);
      await resim(p, "654-gizlilik-onay-satiri-390" + (dil === "en" ? "-en" : ""));
      if (dil === "en") { kontrol("65.4 EN sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | ")); await p.context().close(); continue; }
      await p.evaluate(() => document.getElementById("belgeOnaySatir").click()); await bekle(700);
      const bil = await p.evaluate(() => { const e = document.getElementById("geriAlKutu"); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; });
      kontrol("65.4 'Onayı geri al' → onay silindi, satır gizlendi, bildirim 'Onay geri alındı … yeniden sorulur.' + Geri al",
        (await onayDeger(p)) === null && (await satir(p)) === null && /^Onay geri alındı\. Telefonda okunamayan bir sonraki belgede yeniden sorulur\. Geri al$/.test(bil || ""), bil);
      await resim(p, "654-onay-geri-alindi-390");
      await p.evaluate(() => document.querySelector("#geriAlKutu .bkGeriBtn").click()); await bekle(600);
      kontrol("65.4 bildirimdeki 'Geri al' → onay geri geldi, satır yeniden görünür", (await onayDeger(p)) === "evet" && !!(await satir(p)));
      await p.evaluate(() => document.getElementById("belgeOnaySatir").click()); await bekle(700);
      kontrol("65.4 yeniden 'Onayı geri al' → onay yok", (await onayDeger(p)) === null);
      // takvimde zor belge → onay yeniden sorulur, sunucuya istek gitmeden
      await Q.sekme(p, 1); await Q.sekme(p, 0);
      await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(700);
      const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="dosya"]')]);
      await fc.setFiles(BOZUK);
      await p.waitForSelector(".belgeIzin", { timeout: 10000 }).catch(() => {}); await bekle(300);
      const o = await p.evaluate(() => { const e = document.querySelector(".belgeIzin"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
      kontrol("65.4 onay geri alındıktan sonra zor belge: onay yeniden soruldu, Claude'a istek gitmedi", /^Telefonda okunamadı/.test(o) && istek === 0, "istek " + istek);
      await resim(p, "654-sonraki-belgede-yeniden-soruldu-390");
      await p.click("#bo-tamam"); await p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
      kontrol("65.4 [Tamam] → onay yeniden saklandı, belge Claude ile okundu (1 istek)", (await onayDeger(p)) === "evet" && istek === 1, "istek " + istek);
      await Q.kapatHepsi(p);
      await gizlilikAc(p);
      kontrol("65.4 yeniden onay verilince satır yine Gizlilik'te", !!(await satir(p)));
      kontrol("65.4 sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
      await p.context().close();
    }
    // onay hiç verilmemiş: satır yok
    const p0 = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, yazi: "cokbuyuk", boyut: "320" });
    await gizlilikAc(p0);
    kontrol("65.4 onay verilmemiş: Gizlilik'te satır yok", (await satir(p0)) === null);
    await p0.context().close();
    // çok büyük yazı, 320 px: satır taşmıyor
    const p1 = await Q.ac(b, { veri: Q.veriSeti("tek"), adres: ADRES, yazi: "cokbuyuk", boyut: "320", ls: { "vt-belge-bulut": "evet" } });
    await gizlilikAc(p1);
    const ol = await p1.evaluate(() => { const e = document.getElementById("belgeOnaySatir"); const r = e.getBoundingClientRect(); return { tas: document.documentElement.scrollWidth > innerWidth + .5 || r.right > innerWidth + .5, h: Math.round(r.height) }; });
    kontrol("65.4 çok büyük yazı 320 px: satır sığıyor (" + ol.h + " px)", !ol.tas, JSON.stringify(ol));
    await resim(p1, "654-gizlilik-onay-satiri-cokbuyuk-320");
    await p1.context().close();
    fs.rmSync(GECICI, { recursive: true, force: true });
  }

  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
