// Görev 59 — belgeden doldurma (eşleşen kaydı güncelleme, ücretler, platform no., kaydırma), kaydetmeden çıkma sorusu,
// paylaşım rehberi, Sıradaki görünümü, "Yerleşti" / "Çıktı" yalnız onayla (webkit, 390 px).
// Sunucu (rezervasyon-oku) sahte: model cevabı testte verilir (Villasepeti örneği). Veri "Geri yükle" ile. Veritabanına dokunulmaz.
// Kullanım: node docs/qa/gorev59/gorev59-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const ZEYTIN = "5dd0d3c6-294a-4741-b83b-0386644a8957", LAVANTA = "6bd5ea51-aaa8-4f4d-8e96-52042b940854";
const bugun = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
const gunEkle = (k, n) => { const d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Villasepeti örneği (Zeyd'in 6 Aralık denemesi): konaklama 72.001 + temizlik 5.000 = 77.001, depozito 5.000 ayrı
const VS = ek => ({ misafir_adi: "Onur Çelik", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: "2027-07-16", cikis_tarihi: "2027-07-21", giris_saati: "16:00", toplam_tutar: 77001, para_birimi: "TRY", alinan_odeme: null,
  kalan_odeme: 61913, kalan_odeme_tarihi: "2027-07-16", kaynak: "villasepeti", rezervasyon_kodu: "VS6XHESF", not: null,
  villa_adi: "Villa Mersin Çiçeği", gece: 5, gecelik_fiyat: 14400.2, konaklama_tutari: 72001, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 5000 }],
  depozito: 5000, platformdan_gelecek: 15088, yil_yazili: true, emin_olunmayanlar: [], ...ek });

async function sayfa(b, ayar) {
  ayar = ayar || {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.route(u => { const x = new URL(u); return x.pathname === "/" || x.pathname.endsWith("/index.html"); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__DT=function(){ return DT; }; window.__S=function(){ return S; }; var BELGE={ is:null,");
    t = t.replace("  function rezKod(r){", "  window.__rezKod=function(r){ return rezKod(r); }; window.__formAc=function(g,c){ S.taslak={start:g,end:c,color:\"#0B5B57\"}; form(); };" +
      " window.__tutDoldu=function(){ var l=document.querySelectorAll('.overlay:not(.kapaniyor)'); TUT={id:null,o:l[l.length-1],son:Date.now()-1000,alindi:0}; };" +
      " window.__detay=function(id){ var r=aktif().rez.filter(function(x){ return x.id===id; })[0]; detay(r); }; window.__rezKart=function(id){ return rezKartHTML(aktif(),aktif().rez.filter(function(x){ return x.id===id; })[0]); };" +
      " window.__belgeGelen=function(){ belgeAnaAc({gelen:function(A){ belgeBasla(A,function(){ return {tur:'metin', veri:'paylasilan'}; }); }}); };\n  function rezKod(r){");
    t = t.replace("    var d=new Date(Date.now()+3*36e5);", "    var d=new Date((window.__SIMDI||Date.now())+3*36e5);");
    r.fulfill({ response: res, body: t });
  });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-gonder", "gonder");
  });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.cevap = null;
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    await bekle(300);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: p.cevap, model: "claude-sonnet-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  if (ayar.ios) await p.evaluate(() => document.documentElement.classList.add("native", "native-ios"));
  if (ayar.simdi) await p.evaluate(t => { window.__SIMDI = t; }, ayar.simdi);
  await sekme(p, 1); await sekme(p, 0);
  return p;
}
const sekme = async (p, i) => { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); };
async function okut(p, cevap) {
  p.cevap = cevap;
  await p.evaluate(() => { const b = document.querySelector("#anaBelgeYer .belgeGiris"); if (b) b.click(); });
  await bekle(800);
  await p.click('[data-bd="metin"]'); await bekle(200);
  await p.fill("#bd-metin", "Villasepeti rezervasyon onayı (test metni)");
  await p.click("#bd-oku"); await bekle(1300);
}
const ust = p => p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); return l.length; });
const deger = (p, id) => p.evaluate(id => { const e = document.getElementById(id); return e ? (e.value !== undefined ? e.value : e.textContent) : null; }, id);
const xBas = async p => { await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); l[l.length - 1].querySelector(".x").click(); }); await bekle(500); };
const rezBul = (p, vid, ad) => p.evaluate(([vid, ad]) => { const v = __S().villalar.find(x => x.id === vid); const r = v.rez.find(x => x.guest === ad);
  return r ? JSON.parse(JSON.stringify(r)) : null; }, [vid, ad]);

(async () => {
  const b = await webkit.launch();
  // ---------- 59.1 / 59.2 / 59.3 / 59.4: eşleşen kayıt ("x", konaklama 25.000) belgeyle GERÇEKTEN güncellenir ----------
  {
    const p = await sayfa(b);
    await p.evaluate(id => { const v = __S().villalar.find(x => x.id === id);
      v.rez.push({ id: "rez-x", start: "2027-07-16", end: "2027-07-21", guest: "x", phone: "", people: "", note: "", color: "#0B5B57", kaynak: "villasepeti",
        tutar: 25000, ekUcret: 0, depozito: { tutar: 0 }, odemeler: [], odenen: 0 }); }, LAVANTA);
    await sekme(p, 1); await sekme(p, 0);
    await okut(p, VS());
    const kart = await p.evaluate(() => (document.querySelector(".overlay:not(.kapaniyor) .bgKart") || {}).innerText || "");
    kontrol("eşleşme kartı: Villasepeti'nden gelen kayıtla birebir", /Villa Lavanta/.test(kart) && /birebir uyuyor/.test(kart), kart.replace(/\s+/g, " ").slice(0, 120));
    await p.click("#bg-evet"); await bekle(1600);
    const f = await p.evaluate(() => ({
      baslik: (document.querySelector(".overlay:not(.kapaniyor) .sheet h2") || {}).textContent,
      ad: document.getElementById("dz-guest").value, kisi: document.getElementById("dz-people").value,
      once: [...document.querySelectorAll(".overlay:not(.kapaniyor) .belgeOnce")].map(x => x.innerText.replace(/\s+/g, " ").trim()),
      konak: document.getElementById("dz-tutar").value, ek: document.getElementById("dz-ek").value, ekAd: document.getElementById("dz-ekAd").textContent,
      dep: document.getElementById("dz-dep").value, top: document.getElementById("dz-toplam").textContent,
      topUyari: document.getElementById("dz-toplamSatir").classList.contains("ttUyari"),
      pkod: document.getElementById("dz-pkod").value, not: document.getElementById("dz-note").value,
      serit: (document.querySelector(".overlay:not(.kapaniyor) .sheetBas .bdSeritBas") || {}).textContent || "",
      kayma: document.querySelector(".overlay:not(.kapaniyor)").scrollTop,
      tarihUst: Math.round(document.getElementById("dz-tarihler").getBoundingClientRect().top)
    }));
    kontrol("59.1 'Bilgileri ona ekle' → düzenle formu; ad 'x' → 'Onur Çelik', altında 'Önceden: x · Geri al'", /düzenle/i.test(f.baslik) && f.ad === "Onur Çelik" &&
      f.once.some(x => /^Önceden: x · Geri al$/.test(x)), JSON.stringify(f.once));
    kontrol("59.1 belgede olmayan telefon değişmedi; kişi 2 (eskisi boştu: 'Önceden' yok)", f.kisi === "2" && !f.once.some(x => /kişi/.test(x)));
    kontrol("59.2 konaklama 72.001 (önceden 25.000 ₺ · Geri al), Ek ücret (Temizlik) 5.000, toplam 77.001, depozito 5.000 (toplamın dışında)",
      f.konak === "72.001" && f.ek === "5.000" && f.ekAd === "Ek ücret (Temizlik)" && f.top === "77.001" && f.dep === "5.000" && !f.topUyari &&
      f.once.some(x => /^Önceden: 25\.000\s₺ · Geri al$/.test(x)), JSON.stringify([f.konak, f.ek, f.ekAd, f.top, f.dep]));
    kontrol("59.3 platform no. VS6XHESF kendi alanında; not BOŞ (kod / ücret nota yazılmadı)", f.pkod === "VS6XHESF" && f.not === "", JSON.stringify([f.pkod, f.not]));
    kontrol("59.4 başlıkta yeşil şerit 'Belgeden 9 bilgi dolduruldu · Kontrol edip Kaydet'e basın'", /Belgeden 9 bilgi dolduruldu · Kontrol edip Kaydet'e basın/.test(f.serit), f.serit);
    kontrol("59.4 form tarihlere kaydı (tarih satırı başlığın hemen altında)", f.kayma > 100 && f.tarihUst < 260, "scrollTop " + f.kayma + ", tarih üstü " + f.tarihUst);
    await p.screenshot({ path: KLAS + "/591a-duzenle-belge-ust-390.png" });
    await p.evaluate(() => document.getElementById("dz-pkod").scrollIntoView({ block: "start" })); await bekle(400);
    await p.screenshot({ path: KLAS + "/591b-duzenle-tutarlar-390.png" });
    // Geri al: konaklama eski değerine döner (toplam yeniden hesaplanır)
    await p.evaluate(() => { const l = [...document.querySelectorAll(".overlay:not(.kapaniyor) .belgeOnce")]; const k = l.find(x => /25\.000/.test(x.innerText)); k.querySelector("button").click(); });
    await bekle(300);
    const g = [await deger(p, "dz-tutar"), await deger(p, "dz-toplam")];
    kontrol("59.1 'Geri al' konaklamayı 25.000'e döndürür (toplam 30.000; belgedeki 77.001 ile tutmadığı için amber)", g[0] === "25.000" && g[1] === "30.000" &&
      await p.evaluate(() => document.getElementById("dz-toplamSatir").classList.contains("ttUyari") && /Belgede 77\.001/.test(document.getElementById("dz-belgeTop").textContent)), JSON.stringify(g));
    await p.evaluate(() => document.getElementById("dz-toplamSatir").scrollIntoView({ block: "center" })); await bekle(300);
    await p.screenshot({ path: KLAS + "/592-toplam-tutmuyor-390.png" });
    await p.fill("#dz-tutar", "72001"); await bekle(200);
    // 59.6: kaydetmeden Kapat → soru (üç seçenek)
    await xBas(p);
    const soru = await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); const o = l[l.length - 1];
      return { metin: o.innerText.replace(/\s+/g, " ").trim(), n: l.length, kirmizi: getComputedStyle(o.querySelector("#csCik")).color }; });
    kontrol("59.6 Kapat → 'Değişiklikler kaydedilmedi' [Kaydet] [Kaydetmeden çık] [Düzenlemeye dön]; form arkada açık",
      /^Değişiklikler kaydedilmedi Kaydet Kaydetmeden çık Düzenlemeye dön$/.test(soru.metin) && soru.n === 2, soru.metin + " · " + soru.kirmizi);
    await p.screenshot({ path: KLAS + "/596a-kapat-soru-390.png" });
    await p.click("#csDevam"); await bekle(300);
    kontrol("59.6 'Düzenlemeye dön' → form yerinde, değerler aynı", (await ust(p)) === 1 && (await deger(p, "dz-guest")) === "Onur Çelik");
    // Android geri tuşu da sorar; "Kaydet" kaydeder
    await p.evaluate(() => window.dispatchEvent(new CustomEvent("vt-geri"))); await bekle(400);
    kontrol("59.6 Android geri tuşu ('vt-geri') da sorar", !!(await p.$("#csKaydet")));
    await p.click("#csKaydet"); await bekle(700);
    const r = await rezBul(p, LAVANTA, "Onur Çelik");
    kontrol("59.6 sorudaki 'Kaydet' kaydeder: ad, platform no., konaklama 72.001, ek 5.000 (Temizlik), depozito 5.000, not boş",
      !!r && r.platformKodu === "VS6XHESF" && r.tutar === 72001 && r.ekUcret === 5000 && r.ekUcretAd === "Temizlik" && r.depozito.tutar === 5000 && r.note === "" &&
      (await ust(p)) === 0, r && JSON.stringify([r.guest, r.platformKodu, r.tutar, r.ekUcret, r.ekUcretAd, r.depozito, r.note]));
    // rozet: kartta ve ayrıntıda "Villasepeti · VS6XHESF", dokununca kopyalanır
    const roz = await p.evaluate(() => { const d = document.createElement("div"); d.innerHTML = __rezKart("rez-x"); const e = d.querySelector("[data-pkod]"); return e ? e.innerText.trim() : ""; });
    await p.evaluate(() => __detay("rez-x")); await bekle(800);
    const det = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) #d-pkod"); return e ? e.innerText.trim() : ""; });
    kontrol("59.3 kartta ve ayrıntıda rozet 'Villasepeti · VS6XHESF'", roz === "Villasepeti · VS6XHESF" && det === "Villasepeti · VS6XHESF", roz + " | " + det);
    await p.click(".overlay:not(.kapaniyor) #d-pkod [data-pkod]"); await bekle(300);
    const bil = await p.evaluate(() => [...document.querySelectorAll(".bildirim")].map(x => x.innerText).join(" | "));
    kontrol("59.3 rozete dokununca kopyalanır ('Rezervasyon no. kopyalandı.'); ayrıntı açık kalır", /Rezervasyon no\. kopyalandı/.test(bil) && (await ust(p)) === 1, bil);
    await p.screenshot({ path: KLAS + "/593b-rozet-detay-390.png" });
    await xBas(p);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 59.5 geçmiş tarihli belge: düğme "Yine de doldur" değil "Doldur" ----------
  {
    const p = await sayfa(b);
    await okut(p, VS({ villa_adi: "VİLLA DENİZ", giris_tarihi: gunEkle(bugun, -20), cikis_tarihi: gunEkle(bugun, -17), kalan_odeme_tarihi: null }));
    const dg = await p.evaluate(() => { const e = document.getElementById("bg-evet"); return e ? e.innerText.trim() : ""; });
    kontrol("59.5 geçmiş tarihli belgede düğme 'Doldur'", dg === "Doldur", dg);
    await p.context().close();
  }
  // ---------- yeni rezervasyon formu: belgeyle dolu, platform no., VT kodu; değişiklik yoksa sormadan kapanır ----------
  {
    const p = await sayfa(b);
    await okut(p, VS({ villa_adi: "VİLLA DENİZ", giris_tarihi: "2027-08-02", cikis_tarihi: "2027-08-07", kalan_odeme_tarihi: "2027-08-02", toplam_tutar: 80000 }));
    await p.click("#bg-evet"); await bekle(1700);
    const f = await p.evaluate(() => ({ ad: document.getElementById("f-guest").value, pkod: document.getElementById("f-pkod").value, not: document.getElementById("f-note").value,
      ucret: document.getElementById("f-ucret").innerText.replace(/\s+/g, " "), serit: (document.querySelector(".overlay:not(.kapaniyor) .bdSeritBas") || {}).textContent || "" }));
    kontrol("yeni formda: ad, platform no. VS6XHESF, not boş, ücret dökümü (72.001 + Temizlik 5.000); belge toplamı 80.000 tutmuyor → amber 'Belgede 80.000 ₺'",
      f.ad === "Onur Çelik" && f.pkod === "VS6XHESF" && f.not === "" && /72\.001/.test(f.ucret) && /Temizlik Ücreti 5\.000/.test(f.ucret) && /Belgede 80\.000/.test(f.ucret) &&
      /Belgeden \d+ bilgi dolduruldu/.test(f.serit), JSON.stringify(f));
    await p.screenshot({ path: KLAS + "/593-yeni-form-belge-390.png" });
    await xBas(p);
    kontrol("59.6 belgeyle doldurulmuş (dokunulmamış) yeni form da sorar", !!(await p.$("#csKaydet")));
    // süre dolduysa metne eklenir
    await p.click("#csDevam"); await bekle(300);
    await p.evaluate(() => __tutDoldu()); await xBas(p);
    const sm = await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); return l[l.length - 1].innerText.replace(/\s+/g, " "); });
    kontrol("59.6 10 dk ayırma dolduysa 'Ayırdığınız tarihlerin süresi doldu.'", /Ayırdığınız tarihlerin süresi doldu\./.test(sm), sm);
    await p.screenshot({ path: KLAS + "/596b-sure-doldu-390.png" });
    await p.click("#csKaydet"); await bekle(800);
    const yeni = await p.evaluate(() => { const v = __S().villalar.find(x => x.rez.some(r => r.guest === "Onur Çelik")); const r = v.rez.find(r => r.guest === "Onur Çelik");
      return { kod: __rezKod(r), pk: r.platformKodu, ekAd: r.ekUcretAd, kodlar: __S().villalar.map(v => v.rez.filter(r => r.kod).length).reduce((a, b) => a + b, 0) }; });
    kontrol("59.3 yeni rezervasyon kodu VT + 6 karakter (alfabede O / 0 / I / 1 yok)", /^VT[ABCDEFGHJKLMNPRSTUVYZ2-9]{6}$/.test(yeni.kod) && yeni.pk === "VS6XHESF" && yeni.ekAd === "Temizlik", JSON.stringify(yeni));
    const eski = await p.evaluate(() => { const v = __S().villalar[0]; const r = v.rez[0]; r.kod = "ABCD2345"; return __rezKod(r); });
    kontrol("59.3 var olan kod değişmez", eski === "ABCD2345");
    // değişiklik yoksa sormadan kapanır (yeni form ve düzenle formu)
    await p.evaluate(() => __formAc("2027-09-01", "2027-09-04")); await bekle(700);
    await xBas(p); await bekle(300);
    kontrol("59.6 değişiklik yoksa yeni form sormadan kapanır", (await ust(p)) === 0 && !(await p.$("#csKaydet")));
    await p.evaluate(() => __formAc("2027-09-01", "2027-09-04")); await bekle(700);
    await p.fill("#f-guest", "Deneme"); await xBas(p);
    kontrol("59.6 ad yazılınca Kapat sorar", !!(await p.$("#csCik")));
    await p.click("#csCik"); await bekle(600);
    kontrol("59.6 'Kaydetmeden çık' → kapanır, kayıt yok", (await ust(p)) === 0 && !(await rezBul(p, LAVANTA, "Deneme")) && !(await p.evaluate(() => __S().villalar.some(v => v.rez.some(r => r.guest === "Deneme")))));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 59.7 paylaşım listesinde öne alma (iPhone uygulaması) ----------
  {
    const p = await sayfa(b, { ios: true });
    await sekme(p, 1); await sekme(p, 0);
    // Görev 62.3: Villalar'daki bağlantı kalktı; rehber "Belgeden rezervasyon ekle" penceresindeki düğme-satırdan açılır
    kontrol("59.7/62.3 Villalar'da kartın altında bağlantı yok", !(await p.$("#anaBelgeYer .bgPaylasLink")) && !/tek dokunuşla/.test(await p.evaluate(() => document.getElementById("anaBelgeYer").innerText)));
    await p.click("#anaBelgeYer .belgeGiris"); await bekle(800);
    const sat = await p.evaluate(() => { const e = document.getElementById("bd-paylas"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
    kontrol("59.7/62.3 pencerede düğme-satır: 'WhatsApp'tan da gönderebilirsiniz Nasıl? ›'", sat === "WhatsApp'tan da gönderebilirsiniz Nasıl? ›", sat);
    await p.click("#bd-paylas"); await bekle(700);
    const rh = await p.evaluate(() => { const l = document.querySelectorAll(".overlay:not(.kapaniyor)"); const o = l[l.length - 1]; return { t: o.innerText.replace(/\s+/g, " "), svg: o.querySelectorAll(".prCizim").length }; });
    kontrol("59.7/62.3 3 adım, 3 çizim: PDF'e dokunup açın · sağ alttaki Paylaş · Villa Takvimim / Diğer (•••) → Düzenle → +", rh.svg === 3 && /PDF'e dokunup açın/.test(rh.t) &&
      /Sağ alttaki Paylaş simgesine/.test(rh.t) && /Diğer \(•••\)'e dokunun, sağ üstte Düzenle → Villa Takvimim'in yanındaki \+/.test(rh.t), rh.t.slice(0, 200));
    await p.screenshot({ path: KLAS + "/597b-paylas-rehber-390.png", fullPage: false });
    await p.click("#pr-tamam"); await bekle(500); await xBas(p); await bekle(400);
    // ilk paylaşımla gelen belge: okuma bitince bir kez ipucu
    p.cevap = VS();
    await p.evaluate(() => { const v = __S().villalar.find(x => x.ad === "Villa Lavanta"); v.rez.push({ id: "rez-y", start: "2027-07-16", end: "2027-07-21", guest: "x", phone: "", people: "", note: "", color: "#0B5B57", kaynak: "villasepeti", tutar: 25000, odemeler: [], odenen: 0 }); });
    await p.evaluate(() => __belgeGelen()); await bekle(1600);
    const ip = await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .paylasIpucu"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
    kontrol("59.7/62.3 paylaşımla gelen ilk belgede ipucu: 'Bir dahaki sefere: … PDF'i açın, Paylaş … · Nasıl?'", /^Bir dahaki sefere: WhatsApp'ta PDF'i açın, Paylaş'a dokunup Villa Takvimim'i seçin\. Listede yoksa Diğer'den Favoriler'e ekleyin\. · Nasıl\?$/.test(ip), ip);
    await p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .paylasIpucu"); e.scrollIntoView({ block: "center" }); }); await bekle(300);
    await p.screenshot({ path: KLAS + "/597c-paylas-ipucu-390.png" });
    await p.click(".overlay:not(.kapaniyor) .prNasil"); await bekle(600);
    kontrol("59.7 'Nasıl?' rehberi eşleşme kartının üstünde açar (kart kapanmaz)", (await ust(p)) === 2 && !!(await p.$(".overlay:not(.kapaniyor) .prCizim")));
    await p.click("#pr-tamam"); await bekle(500); await xBas(p);
    await p.evaluate(() => __belgeGelen()); await bekle(1600);
    kontrol("59.7 ipucu yalnız bir kez", !(await p.$(".overlay:not(.kapaniyor) .paylasIpucu")));
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- 59.8 Sıradaki kartı (sonra) ----------
  {
    const p = await sayfa(b);
    await p.evaluate(() => document.querySelector("#villalar .kart[data-id]").click()); await bekle(1200);
    await p.evaluate(() => { const e = document.getElementById("siradaki"); e.scrollIntoView({ block: "center" }); }); await bekle(300);
    const r = await p.evaluate(() => { const e = document.getElementById("siradaki"); const k = e.getBoundingClientRect(); const c = e.querySelector(".sirKart");
      return { y: Math.max(0, k.top - 16), h: k.height + 32, t: e.innerText.replace(/\s+/g, " "), bg: c ? getComputedStyle(c).backgroundColor : "" }; });
    kontrol("59.8 Sıradaki eski görünümde (açık yeşil zemin, aynı yazılar)", /Elif Yıldırım/.test(r.t) && r.h > 80 && r.bg !== "rgb(11, 91, 87)", r.t + " · " + r.bg + " · h=" + r.h);
    await p.screenshot({ path: KLAS + "/598b-siradaki-sonra-390.png", clip: { x: 0, y: r.y, width: 390, height: r.h } });
    await p.context().close();
  }
  // ---------- 59.9 onaysız giriş: saat geçti → amber "Gelmesi bekleniyor · Yerleştir" (Sıradaki, Takvim, Villalar) ----------
  {
    const p = await sayfa(b, { simdi: Date.parse(bugun + "T15:30:00Z") });   // TR 18:30
    await p.evaluate(([id, g, c]) => { const v = __S().villalar.find(x => x.id === id);
      v.rez.push({ id: "rez-k", start: g, end: c, guest: "Kemal Aydın", phone: "", people: "2", note: "", color: "#7A3E9D", kaynak: "direkt", tutar: 20000, odemeler: [], odenen: 0 }); },
      [LAVANTA, bugun, gunEkle(bugun, 3)]);
    await sekme(p, 1); await sekme(p, 0);
    const va = await p.evaluate(id => { const k = document.querySelector('#villalar .kart[data-id="' + id + '"]'); return k ? (k.querySelector(".onayEt") || {}).innerText || "" : ""; }, LAVANTA);
    kontrol("59.9 villa listesi: amber 'Gelmesi bekleniyor · Yerleştir'", /Gelmesi bekleniyor · Yerleştir/.test(va.replace(/\s+/g, " ")), va);
    await p.evaluate(id => document.querySelector('#villalar .kart[data-id="' + id + '"]').scrollIntoView({ block: "center" }), LAVANTA); await bekle(300);
    await p.screenshot({ path: KLAS + "/599c-villalar-bekliyor-390.png" });
    await sekme(p, 1);
    const aj = await p.evaluate(() => { const e = [...document.querySelectorAll(".ajEt.amber")].map(x => x.innerText.replace(/\s+/g, " ")); return e.join(" | "); });
    const yerlesti = await p.evaluate(() => /Yerleşti(?!r)/.test(document.getElementById("ajanda").innerText));
    kontrol("59.9 Takvim (Ajanda): amber 'Gelmesi bekleniyor · Yerleştir'; onaysız 'Yerleşti' YOK", /Gelmesi bekleniyor · Yerleştir/.test(aj) && !yerlesti, aj);
    await p.screenshot({ path: KLAS + "/599b-ajanda-bekliyor-390.png" });
    await sekme(p, 0);
    await p.evaluate(id => document.querySelector('#villalar .kart[data-id="' + id + '"]').click(), LAVANTA); await bekle(1200);
    const sr = await p.evaluate(() => { const e = document.getElementById("siradaki"); return { t: e.innerText.replace(/\s+/g, " "), amber: !!e.querySelector(".sirKart.sirBekliyor"),
      y: Math.max(0, e.getBoundingClientRect().top - 16), h: e.getBoundingClientRect().height + 32 }; });
    kontrol("59.9 Sıradaki: amber kart 'Gelmesi bekleniyor' + [Yerleştir]", sr.amber && /Kemal Aydın/.test(sr.t) && /Gelmesi bekleniyor/.test(sr.t) && /Yerleştir/.test(sr.t), sr.t);
    await p.screenshot({ path: KLAS + "/599a-siradaki-bekliyor-390.png", clip: { x: 0, y: sr.y, width: 390, height: sr.h } });
    await p.click('#siradaki [data-sir-eylem="yerlestir"]'); await bekle(800);
    const ac = await p.evaluate(() => { const o = document.querySelector(".overlay:not(.kapaniyor)"); return o ? o.innerText.replace(/\s+/g, " ").slice(0, 200) : ""; });
    kontrol("59.9 'Yerleştir'e dokununca yerleştirme akışı açılır", /Kemal Aydın/.test(ac), ac.slice(0, 120));
    await xBas(p);
    // onay verilince "Yerleşti · 16:42"
    await p.evaluate(() => { const v = __S().villalar.find(x => x.rez.some(r => r.id === "rez-k")); const r = v.rez.find(r => r.id === "rez-k");
      r.girisOnay = new Date(Date.parse(r.start + "T13:42:00Z")).toISOString(); });
    await sekme(p, 0); await sekme(p, 1);
    const aj2 = await p.evaluate(() => document.getElementById("ajanda").innerText.replace(/\s+/g, " "));
    kontrol("59.9 onaydan sonra Takvim'de 'Yerleşti 16:42' (amber yok)", /Yerleşti 16:42/.test(aj2) && !/Gelmesi bekleniyor/.test(aj2), (aj2.match(/.{0,40}Yerleşti.{0,20}/) || [""])[0]);
    await sekme(p, 0);
    const va2 = await p.evaluate(id => (document.querySelector('#villalar .kart[data-id="' + id + '"] .onayEt') || {}).innerText || "", LAVANTA);
    kontrol("59.9 onaydan sonra villa kartında amber rozet yok", !va2, va2);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  await b.close();
  console.log(hata ? "\n" + hata + " kontrol başarısız" : "\nhepsi geçti");
  process.exit(hata ? 1 : 0);
})();
