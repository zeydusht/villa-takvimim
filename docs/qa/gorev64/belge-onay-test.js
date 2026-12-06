// Görev 64.1 — belge okuma: üç seçenekli ayar kalktı, tek seferlik onay (App Store 5.1.2(i)). webkit 390 px, sahte ortam.
// Belgeler uydurma (docs/qa/gorev63/uret.js); sunucu (rezervasyon-oku) sahte ve her isteği sayar.
// (A) telefonda okunan belge: hiç onay sorulmaz, istek yok
// (B) ilk zor belge: onay (gönderimden ÖNCE, istek yok) → Vazgeç: gönderilmez, elle → yine sorulur → Tamam: 1 istek, "Claude ile okundu"
//     → sonraki zor belge: sorulmaz, doğrudan Claude
// (C) gri alana dokunmak = Vazgeç
// (D) çevrimdışı: onay sorulmaz, "İnternet bağlantısı gerekiyor."
// (E) eski cihaz (49.3 onayı + 63 "Sormadan gönder") → düzeltilmiş metin yine bir kez sorulur, eski ayar silinir
// (F) Hesap → Gizlilik: ayar yok, not 30 günü söylüyor (390 normal, 320 çok büyük)
// (G) İngilizce: onay metni ve OK / Cancel
// Kullanım: node docs/qa/gorev64/belge-onay-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path"), os = require("os");
const { VERI, formHTML, uret, chromiumAc } = require("../gorev63/uret.js");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const ORN = path.join(__dirname, "../gorev63/ornekler");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const DOGRU = path.join(ORN, "villasepeti-uydurma.pdf");
const GECICI = fs.mkdtempSync(path.join(os.tmpdir(), "g64-"));
const BOZUK = path.join(GECICI, "villasepeti-bozuk.pdf");
const SUNUCU = { misafir_adi: "Selin Aksoy", telefon: null, yetiskin: 3, cocuk: 1, bebek: null, evcil: null, giris_tarihi: "2027-08-10",
  cikis_tarihi: "2027-08-16", giris_saati: "16:00", toplam_tutar: 79000, para_birimi: "TRY", alinan_odeme: null, kalan_odeme: 63200,
  kalan_odeme_tarihi: "2027-08-10", kaynak: "villasepeti", rezervasyon_kodu: "VS7TQ3MZ", not: null, villa_adi: "Villa Zeytin", gece: 6,
  gecelik_fiyat: 12500, konaklama_tutari: 75000, ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 4000 }], depozito: 5000,
  platformdan_gelecek: 15800, yil_yazili: true, emin_olunmayanlar: [] };
const ONAY = "Telefonda okunamayan belgeler okunmak için Anthropic'e (Claude) gönderilir. Bizde saklanmaz; Anthropic en geç 30 gün içinde siler ve yapay zekâ eğitiminde kullanmaz.";

async function sayfa(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: { width: o.gen || 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));
    Object.keys(o.ls || {}).forEach(k => localStorage.setItem(k, o.ls[k]));
    if (o.yazi) localStorage.setItem("vt-yazi", o.yazi);
  }, { ls: o.ls || null, yazi: o.yazi || null });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istek = 0;
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    p.istek++; await bekle(300);
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ alanlar: SUNUCU, model: "claude-haiku-5-5" }) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(400);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });
  for (const i of [1, 0]) { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(400); }
  return p;
}
const kart = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bgKart"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
const serit = p => p.evaluate(() => { const e = document.querySelector(".overlay:not(.kapaniyor) .bdSerit"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
const onay = p => p.evaluate(() => { const e = document.querySelector(".belgeIzin"); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; });
const sonuc = p => p.evaluate(() => (document.getElementById("bd-sonuc") || {}).innerText || "");
async function dosyaSec(p, dosya) {
  await p.evaluate(() => document.querySelector("#anaBelgeYer .belgeGiris").click()); await bekle(700);
  const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="dosya"]')]);
  await fc.setFiles(dosya);
}
async function yeniden(p, dosya) {   // açık belge penceresinde yeni dosya
  const [fc] = await Promise.all([p.waitForEvent("filechooser", { timeout: 4000 }), p.click('[data-bd="dosya"]')]); await fc.setFiles(dosya);
}
// çevrimdışı (uygulamadaki gibi): uygulama dosyaları telefonda (yerel sunucu açık), dış ağ kesik, navigator.onLine false
async function cevrimdisi(p, ac) {
  await p.evaluate(ac => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => !ac }); window.dispatchEvent(new Event(ac ? "offline" : "online")); }, ac);
  p.disariKesik = ac;
  if (ac && !p.kesKuruldu) { p.kesKuruldu = true;
    await p.route(u => !String(u).startsWith("http://127.0.0.1"), r => p.disariKesik ? r.abort("internetdisconnected") : r.fallback()); }
}
const onayBekle = p => p.waitForSelector(".belgeIzin", { timeout: 8000 }).catch(() => {});
const kartiBekle = p => p.waitForSelector(".overlay:not(.kapaniyor) .bgKart", { timeout: 15000 }).catch(() => {});
const kapatHepsi = async p => { for (let i = 0; i < 4; i++) { const v = await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); if (!o) return false;
  const x = o.querySelector(".x"); if (x) x.click(); else o.click(); return true; }); if (!v) break; await bekle(650); } };

(async () => {
  const ch = await chromiumAc();
  fs.writeFileSync(BOZUK, (await uret(ch, formHTML(Object.assign(JSON.parse(JSON.stringify(VERI)), { odeme: VERI.odeme.map((x, i) => i === 2 ? ["Toplam Ücret", "79.010 ₺", true] : x) })), "bozuk", null, false)).pdf);
  await ch.close();
  const b = await webkit.launch();

  // ---------- (A) + (B) ----------
  {
    const p = await sayfa(b, {});
    await dosyaSec(p, DOGRU); await kartiBekle(p); await bekle(300);
    kontrol("(A) telefonda okunan belge: onay sorulmadı, istek yok, onay kartı geldi", !(await p.$(".belgeIzin")) && p.istek === 0 && /Villa Zeytin/.test(await kart(p)), "istek " + p.istek);
    await kapatHepsi(p);
    await dosyaSec(p, BOZUK); await onayBekle(p); await bekle(400);
    const t = await onay(p);
    kontrol("(B) ilk zor belge: gönderimden ÖNCE onay (istek yok): 'Telefonda okunamadı' + metin + Gizlilik bağlantısı + [Tamam] [Vazgeç]",
      t.startsWith("Telefonda okunamadı " + ONAY) && /Gizlilik metnini açın Tamam Vazgeç$/.test(t) && p.istek === 0, t);
    kontrol("(B) eski 'Gönder ve oku / Elle doldururum' düğmeleri yok", !(await p.$("#bo-gonder")) && !(await p.$("#bo-elle")));
    await p.screenshot({ path: KLAS + "/641-belge-onay-390.png" });
    await p.click("#bo-vaz"); await bekle(600);
    kontrol("(B) Vazgeç: istek YOK, 'Belge gönderilmedi. Bilgileri elle girebilirsiniz.', onay saklanmadı",
      p.istek === 0 && /Belge gönderilmedi\. Bilgileri elle girebilirsiniz\./.test(await sonuc(p)) && !(await p.evaluate(() => localStorage.getItem("vt-belge-bulut"))), await sonuc(p));
    await p.screenshot({ path: KLAS + "/642-vazgec-390.png" });
    await yeniden(p, BOZUK); await onayBekle(p); await bekle(300);
    kontrol("(B) Vazgeç'ten sonra bir sonraki zor belgede yine sorulur", !!(await p.$(".belgeIzin")) && p.istek === 0);
    await p.click("#bo-tamam"); await kartiBekle(p); await bekle(300);
    kontrol("(B) Tamam: rezervasyon-oku'ya 1 istek, onay kartı geldi, cihazda saklandı",
      p.istek === 1 && /Villa Zeytin/.test(await kart(p)) && (await p.evaluate(() => localStorage.getItem("vt-belge-bulut"))) === "evet", "istek " + p.istek);
    await p.click("#bg-evet"); await bekle(1600);
    const s = await serit(p);
    kontrol("(B) şeritte 'Claude ile okundu'", /Kontrol edip Kaydet'e basın Claude ile okundu$/.test(s), s);
    await p.screenshot({ path: KLAS + "/643-claude-ile-okundu-390.png" });
    await kapatHepsi(p);
    await dosyaSec(p, BOZUK); await kartiBekle(p); await bekle(300);
    kontrol("(B) sonraki zor belge: onay YOK, doğrudan Claude (2. istek)", !(await p.$(".belgeIzin")) && p.istek === 2 && /Villa Zeytin/.test(await kart(p)), "istek " + p.istek);
    await kapatHepsi(p);
    await dosyaSec(p, path.join(__dirname, "../gorev49/ornekler/airbnb-onay.pdf")); await kartiBekle(p);
    kontrol("(B) tanınmayan platform (Airbnb PDF): onay yok, Claude (3. istek)", !(await p.$(".belgeIzin")) && p.istek === 3, "istek " + p.istek);
    kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (C) gri alan ----------
  {
    const p = await sayfa(b, {});
    await dosyaSec(p, BOZUK); await onayBekle(p); await bekle(400);
    await p.mouse.click(195, 60); await bekle(600);
    kontrol("(C) gri alana dokunmak = Vazgeç: onay kapandı, istek yok, 'Belge gönderilmedi'", !(await p.$(".belgeIzin")) && p.istek === 0 && /Belge gönderilmedi/.test(await sonuc(p)));
    await p.context().close();
  }
  // ---------- (D) çevrimdışı ----------
  {
    const p = await sayfa(b, {});
    await cevrimdisi(p, true); await bekle(300);
    await dosyaSec(p, BOZUK); await bekle(2500);
    const s = await sonuc(p);
    kontrol("(D) çevrimdışı: onay sorulmadı, istek yok, 'İnternet bağlantısı gerekiyor.'", !(await p.$(".belgeIzin")) && p.istek === 0 && /İnternet bağlantısı gerekiyor\./.test(s), s);
    await cevrimdisi(p, false); await bekle(300);
    await dosyaSec(p, DOGRU).catch(async () => { await yeniden(p, DOGRU); }); await kartiBekle(p);
    kontrol("(D) çevrimdışıyken de telefonda okunan belge okunur (ağ geri geldikten sonra da)", /Villa Zeytin/.test(await kart(p)) && p.istek === 0);
    await p.context().close();
  }
  {
    const p = await sayfa(b, {});
    await cevrimdisi(p, true); await bekle(300);
    await dosyaSec(p, DOGRU); await kartiBekle(p);
    kontrol("(D) çevrimdışı + bilinen belge: telefonda okundu (internet gerekmez)", /Villa Zeytin/.test(await kart(p)) && p.istek === 0);
    await p.context().close();
  }
  // ---------- (E) eski cihaz ----------
  {
    const p = await sayfa(b, { ls: { "vt-belge-onay": "evet", "vt-belge-gonder": "gonder" } });
    kontrol("(E) eski 63 ayarı (vt-belge-gonder) açılışta silindi", (await p.evaluate(() => localStorage.getItem("vt-belge-gonder"))) === null);
    await dosyaSec(p, BOZUK); await onayBekle(p);
    kontrol("(E) eski onayı olan cihazda da düzeltilmiş metinle bir kez sorulur", (await onay(p)).includes(ONAY) && p.istek === 0);
    await p.context().close();
  }
  // ---------- (F) Hesap → Gizlilik ----------
  for (const [yazi, gen, ek] of [[null, 390, "390"], ["cokbuyuk", 320, "cokbuyuk-320"]]) {
    const p = await sayfa(b, { yazi, gen });
    await p.evaluate(() => { const t = [...document.querySelectorAll("#sekmeler button")]; t[2].click(); }); await bekle(700);
    await p.evaluate(() => document.getElementById("olcumSatir").scrollIntoView({ block: "start" })); await bekle(400);
    const d = await p.evaluate(() => ({ ayar: !!document.getElementById("hsBelgeGonder") || /Telefonda okunamayan belgeler\n/.test(document.body.innerText) || /Her seferinde sor|Sormadan gönder|Hiç gönderme/.test(document.body.innerText),
      not: document.getElementById("belgeGizlilik").innerText, tas: document.documentElement.scrollWidth > innerWidth + 0.5 }));
    kontrol(ek + ": Gizlilik'te üç seçenekli ayar yok", !d.ayar);
    kontrol(ek + ": gizlilik notu: telefonda okuma, ilk seferde onay, bizde saklanmaz, Anthropic 30 gün içinde siler, eğitimde kullanmaz",
      /telefonunuzun içinde okunur/.test(d.not) && /ilk seferde onayınız sorulur/.test(d.not) && /bizde saklanmaz/.test(d.not) && /30 gün içinde siler/.test(d.not) && /eğitiminde kullanmaz/.test(d.not) && !d.tas, d.not);
    await p.screenshot({ path: KLAS + "/644-gizlilik-" + ek + ".png" });
    kontrol(ek + ": sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }
  // ---------- (G) İngilizce ----------
  {
    const p = await sayfa(b, { ls: { "villa-takvim-dil": "en" } });
    await dosyaSec(p, BOZUK); await onayBekle(p); await bekle(300);
    const t = await onay(p);
    kontrol("(G) İngilizce onay: 'Couldn't read it on the phone' + 30 days + [OK] [Cancel]",
      /^Couldn't read it on the phone Documents the phone can't read are sent to Anthropic \(Claude\) to be read\. We don't store them; Anthropic deletes them within 30 days and does not use them to train AI\. Open the privacy notice OK Cancel$/.test(t), t);
    await p.screenshot({ path: KLAS + "/645-belge-onay-en-390.png" });
    await p.click("#bo-vaz"); await bekle(500);
    kontrol("(G) İngilizce Vazgeç metni", /The document was not sent\. You can enter the details yourself\./.test(await sonuc(p)), await sonuc(p));
    await p.context().close();
  }
  await b.close();
  fs.rmSync(GECICI, { recursive: true, force: true });
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
