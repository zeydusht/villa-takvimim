// Görev 49.4 — "Belgeden doldur" istemci testi (webkit). Sunucu (rezervasyon-oku) sahte: cevap testte verilir, ağ / model yok.
// Veri "Geri yükle" ile (docs/appstore/demo-yedek.json); oturum sahte (VT.oturum), veritabanına dokunulmaz.
// Kullanım: node docs/qa/gorev49/belge-test.js <adres> <demo.json> <ekran klasörü>
const { webkit } = require("playwright-core");
const path = require("path");
const [ADRES, DEMO, KLAS] = process.argv.slice(2);
const ORN = path.join(__dirname, "ornekler");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// sahte model cevapları (sunucunun temizlediği biçimde)
const bos = { misafir_adi: null, telefon: null, yetiskin: null, cocuk: null, bebek: null, evcil: null, giris_tarihi: null, cikis_tarihi: null,
  giris_saati: null, toplam_tutar: null, para_birimi: null, alinan_odeme: null, kalan_odeme: null, kaynak: null, rezervasyon_kodu: null, not: null, emin_olunmayanlar: [] };
const CEVAP = {
  whatsapp: { ...bos, misafir_adi: "Selin Arslan", telefon: "+905321112233", yetiskin: 2, cocuk: 2, evcil: 1, giris_tarihi: "2027-08-12",
    cikis_tarihi: "2027-08-15", alinan_odeme: 3000, para_birimi: "TRY", kaynak: "direkt", not: "Köpek getirmek istiyor", emin_olunmayanlar: ["giris_tarihi", "cikis_tarihi"] },
  airbnb: { ...bos, misafir_adi: "Deniz Kaya", telefon: "+905321112233", yetiskin: 4, cocuk: 1, giris_tarihi: "2027-08-12", cikis_tarihi: "2027-08-15",
    giris_saati: "16:00", toplam_tutar: 12354, para_birimi: "TRY", kaynak: "airbnb", rezervasyon_kodu: "HMTEST1234",
    not: "Misafir 14.200 TL ödedi, ev sahibi kazancı 12.354 TL", emin_olunmayanlar: ["toplam_tutar"] },
  booking: { ...bos, misafir_adi: "Emma Clarke", telefon: "+447700900123", yetiskin: 2, giris_tarihi: "2027-09-03", cikis_tarihi: "2027-09-10",
    toplam_tutar: 1250, para_birimi: "EUR", alinan_odeme: 250, kaynak: "booking", rezervasyon_kodu: "4021557913", not: "Bebek yatağı istiyor" },
};

async function sayfa(b, o = {}) {
  const ctx = await b.newContext({ viewport: { width: o.gen || 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(o => {
    if (sessionStorage.getItem("kuruldu")) return;
    sessionStorage.setItem("kuruldu", "1");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 }));   // rehber testi bölmesin
    if (o.yazi) localStorage.setItem("vt-yazi", o.yazi);
    if (!o.onaysiz) localStorage.setItem("vt-belge-onay", "evet"); localStorage.setItem("vt-belge-bulut", "evet");
  }, o);
  const p = await ctx.newPage();
  // "ResizeObserver loop…" WebKit'in zararsız bildirimi (uygulama hatası değil; ara sıra çıkıyor)
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.istekler = []; p.cevap = { durum: 200, govde: { alanlar: CEVAP.whatsapp, model: "claude-haiku-5-5" }, gecikme: 600 };
  await p.route("**/functions/v1/rezervasyon-oku", async r => {
    p.istekler.push(JSON.parse(r.request().postData() || "{}"));
    const c = p.cevap; await bekle(c.gecikme);
    if (c.kopar) return r.abort("internetdisconnected").catch(() => {});
    r.fulfill({ status: c.durum, contentType: "application/json", body: JSON.stringify(c.govde) }).catch(() => {});
  });
  await p.goto(ADRES); await bekle(1200);
  await p.setInputFiles("#dosya", DEMO); await p.waitForSelector("#villalar button.kart"); await bekle(600);
  await p.evaluate(() => { VT.oturum = { access_token: "test" }; });   // "girişli" görünsün (istek sahte sunucuya gider)
  await p.click("#villalar button.kart >> nth=1"); await p.waitForSelector("#grid .cell"); await bekle(700);
  return p;
}
// boş iki gün seçip "Yeni rezervasyon" formunu aç
async function formAc(p) {
  for (let i = 0; i < 3; i++) {
    const g = await p.evaluate(() => { const bug = new Date().toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not([disabled])")].filter(x => x.dataset.k > bug && !x.querySelector(".bar, .rz") && !/dolu|giris|cikis|full|half|yarim/.test(x.className)).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.click('#grid .cell[data-k="' + g[0] + '"]'); await bekle(400); await p.click('#grid .cell[data-k="' + g[1] + '"]'); await bekle(700);
      const sp = await p.$("#spRez"); if (sp) { await sp.click(); await bekle(1000); } return g; }
    await p.click("#next"); await bekle(500);
  }
}
const dosyaSec = async (p, tur, dosya) => {
  // 56.1: seçenekler hep açık; her biri doğrudan seçiciyi açar
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click('[data-bd="' + tur + '"]')]);
  await fc.setFiles(path.join(ORN, dosya));
};
const metinOku = async (p, metin) => {
  await p.click('[data-bd="metin"]'); await bekle(250); await p.fill("#bd-metin", metin); await p.click("#bd-oku");
};
const durum = p => p.evaluate(() => ({
  ad: document.getElementById("f-guest").value, tel: document.getElementById("f-phone").value, kisi: document.getElementById("f-people").value,
  not: document.getElementById("f-note").value, kaynak: (document.querySelector("#f-kaynak .secili") || {}).dataset?.kanal,
  kapora: document.getElementById("f-odenen").value, ucret: document.getElementById("f-ucret").innerText.replace(/\s+/g, " "),
  sonuc: document.getElementById("bd-sonuc").innerText.replace(/\s+/g, " "), fark: [...document.querySelectorAll(".belgeFark")].map(x => x.textContent),
  once: [...document.querySelectorAll(".belgeOnce .boEski")].map(x => x.textContent), serit: (document.querySelector(".bdSerit") || {}).innerText || "",
  kontrol: [...document.querySelectorAll(".belgeKontrol")].map(x => x.closest(".field, .ucretKart, .anahtar, .kanalAlan")?.id || x.parentNode.textContent),
  sari: document.querySelectorAll(".belgeDoldu").length,
  sariOpak: (() => { const e = document.querySelector(".belgeDoldu"); return e ? +getComputedStyle(e, "::after").opacity : 0; })(),
  yukle: !document.getElementById("bd-yukle").classList.contains("hide"),
}));
const ekran = (p, ad) => KLAS && p.screenshot({ path: path.join(KLAS, ad + ".png") });
const goster = (p, sec) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: "start" }); }, sec);

(async () => {
  const b = await webkit.launch();

  // ---------- 1) WhatsApp metni: doldurma, sarı vurgu, yazılan alan ezilmez, tarih uyarısı ----------
  let p = await sayfa(b);
  const secili = await formAc(p);
  kontrol("'Belgeden doldur' formun en üstünde", await p.evaluate(() => { const b = document.getElementById("bd"), u = document.getElementById("f-ucret");
    return !!b && !!u && (b.compareDocumentPosition(u) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; }));
  await ekran(p, "494-dugme-390");
  await p.fill("#f-phone", "0555 000 11 22");   // kullanıcı telefonu kendisi yazdı
  await metinOku(p, require("fs").readFileSync(path.join(ORN, "whatsapp-mesaj.txt"), "utf8"));
  await bekle(200);
  let d = await durum(p);
  kontrol("beklerken 'Belge okunuyor…' ve İptal", d.yukle && /Belge okunuyor/.test(await p.innerText("#bd-yukle")) && /İptal/.test(await p.innerText("#bd-yukle")));
  await ekran(p, "494-yukleniyor-390");
  await bekle(600); d = await durum(p);
  const ist = p.istekler[0] || {};
  kontrol("istek: tür metin, takvimdeki tarihler ipucu olarak gider", ist.tur === "metin" && ist.ipucu && ist.ipucu.giris === secili[0] && ist.ipucu.cikis === secili[1]);
  kontrol("boş alanlar doldu (ad, kişi 4, not, kapora; 59.3: 'Köpek' notta olduğundan '1 evcil hayvan' tekrar yazılmaz)", d.ad === "Selin Arslan" && d.kisi === "4" && /Köpek/.test(d.not) && !/evcil hayvan/.test(d.not) && d.kapora === "3.000",
    JSON.stringify({ ad: d.ad, kisi: d.kisi, not: d.not, kapora: d.kapora }));
  kontrol("sarı vurgu görünüyor", d.sari >= 3 && d.sariOpak > 0.5, d.sari + " alan, saydamlık " + d.sariOpak);
  kontrol("59.1: yazılı telefon belgedekiyle değişti, eskisi 'Önceden: 0555 000 11 22 · Geri al' satırında", d.tel.replace(/\D/g, "").endsWith("5321112233") && d.once.includes("Önceden: 0555 000 11 22"), d.tel + " | " + d.once.join(" | "));
  kontrol("özet şeridi (63.5): 'Belgeden N bilgi dolduruldu · Kontrol edip Kaydet'e basın'", /^Belgeden \d+ bilgi dolduruldu · Kontrol edip Kaydet'e basın/.test(d.serit), d.serit.slice(0, 90));
  kontrol("tarih uyuşmazlığı uyarısı (kendiliğinden değişmez)", /Belgede 12–15 Ağustos 2027, seçili /.test(d.sonuc) && !!(await p.$("#bd-tarihKullan")));
  await goster(p, "#bd"); await bekle(100); await ekran(p, "494-tarih-uyarisi-390");
  await bekle(2600);
  await goster(p, "#f-kaynak-alan"); await ekran(p, "494-dolmus-form-390");
  await p.click("#bd-tarihKullan"); await bekle(300);
  kontrol("'Belgedekini kullan' tarihleri değiştirir", /12 Ağustos .*→ 15 Ağustos .*3 gece/.test(await p.innerText("#f-tarihYazi")), await p.innerText("#f-tarihYazi"));
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  // ---------- 2) Airbnb PDF: tutar (ev sahibi kazancı) + "kontrol edin", kaynak işaretlenir ----------
  p = await sayfa(b); await formAc(p);
  p.cevap.govde = { alanlar: CEVAP.airbnb };
  await dosyaSec(p, "dosya", "airbnb-onay.pdf");
  for (let i = 0; i < 40 && !p.istekler.length; i++) await bekle(200);   // 63: önce telefonda (pdf.js) denenir, tanınmayınca buluta
  await bekle(1100);
  d = await durum(p);
  kontrol("PDF isteği (tür pdf, application/pdf)", p.istekler[0]?.tur === "pdf" && p.istekler[0]?.mime === "application/pdf" && /^JVBERi0/.test(p.istekler[0]?.veri || ""));
  const pkod = await p.inputValue("#f-pkod").catch(() => "");
  kontrol("tutar yazıldı, 'kontrol edin' etiketi, kaynak Airbnb, kod platform no. alanında (59.4)", /12\.354/.test(d.ucret) && /kontrol edin/.test(d.ucret) && d.kaynak === "airbnb" && pkod === "HMTEST1234", d.ucret + " | kaynak " + d.kaynak + " | pkod " + pkod);
  await p.context().close();

  // ---------- 3) Booking ekran görüntüsü (1170×2280): küçültülür; EUR tutar alana yazılmaz, notla gösterilir ----------
  p = await sayfa(b); await formAc(p);
  p.cevap.govde = { alanlar: CEVAP.booking };
  await dosyaSec(p, "dosya", "booking-ekran.png"); await bekle(1300);
  const boy = await p.evaluate(v => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = "data:image/jpeg;base64," + v; }), p.istekler[0]?.veri || "");
  kontrol("resim JPEG'e çevrilip en uzun kenar 1600 px'e küçültüldü", p.istekler[0]?.tur === "resim" && p.istekler[0]?.mime === "image/jpeg" && Math.max(...boy) === 1600, "1170×2280 PNG → " + boy.join("×") + " JPEG");
  d = await durum(p);
  kontrol("EUR çevrilmez: 'Belgede 1.250 EUR yazıyor.', kapora da yazılmaz", d.fark.includes("Belgede 1.250 EUR yazıyor.") && d.kapora === "" && !/1\.250/.test(d.ucret.split("Değiştir")[0] || ""), d.fark.join(" | "));
  await p.context().close();

  // ---------- 4) Hatalar ve İptal: form aynen kalır ----------
  p = await sayfa(b); await formAc(p);
  const hataDene = async (c, beklenen, ad) => {
    p.cevap = { gecikme: 200, ...c }; await metinOku(p, "deneme"); await bekle(700);
    const x = await durum(p);
    kontrol(ad, x.sonuc === beklenen && x.ad === "" && !x.sari, x.sonuc);
  };
  await hataDene({ durum: 429, govde: { hata: "Bugünlük belge okuma sınırına ulaştınız (30). Yarın tekrar deneyebilirsiniz." } },
    "Bugünlük belge okuma sınırına ulaştınız (30). Yarın tekrar deneyebilirsiniz.", "günlük sınır metni");
  await hataDene({ durum: 422, govde: { hata: "Belge okunamadı, bilgileri elle girebilirsiniz." } }, "Belge okunamadı, bilgileri elle girebilirsiniz.", "okunamadı metni");
  // 50.1: cihaz çevrimiçiyken istek cevapsız kalırsa "internet" değil "şu an çalışmıyor" denir
  await hataDene({ kopar: true }, "Belge okuma şu an çalışmıyor. Biraz sonra tekrar deneyin ya da bilgileri elle girin.", "istek cevapsız: şu an çalışmıyor metni");
  p.cevap = { durum: 200, govde: { alanlar: CEVAP.whatsapp }, gecikme: 2500 };
  await metinOku(p, "deneme"); await bekle(300); await p.click("#bd-iptal"); await bekle(2800);
  d = await durum(p);
  kontrol("İptal: bekleme kapanır, sonuç yok sayılır", !d.yukle && d.ad === "" && d.sonuc === "");
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  // ---------- 4b) Düzenleme formu: kayıttaki dolu alanlara yazılmaz, yalnız "Belgede: …" ----------
  p = await sayfa(b);
  await p.evaluate(() => { const b = document.querySelector("#siradaki .sirKart[data-id], #liste .row[data-id]"); if (b) b.click(); }); await bekle(900);
  await p.click("#d-duzenle"); await bekle(900);
  const eskiAd = await p.inputValue("#dz-guest");
  p.cevap = { durum: 200, govde: { alanlar: CEVAP.airbnb }, gecikme: 200 };
  await metinOku(p, "deneme"); await bekle(700);
  const dz = await p.evaluate(() => ({ ad: document.getElementById("dz-guest").value, once: [...document.querySelectorAll(".belgeOnce .boEski")].map(x => x.textContent) }));
  kontrol("59.1 düzenleme: ad belgedekiyle değişti, eskisi 'Önceden: …' satırında (Geri al)", dz.ad === "Deniz Kaya" && dz.once.includes("Önceden: " + eskiAd), dz.ad + " | " + dz.once.join(" | "));
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  // ---------- 5) İlk kullanım onayı: 64.1'de seçenek öncesi soru kalktı; tek seferlik bulut onayı docs/qa/gorev64/belge-onay-test.js'de ----------
  p = await sayfa(b, { onaysiz: true }); await formAc(p);
  await p.click('[data-bd="metin"]'); await bekle(400);
  kontrol("64.1: 'Metin yapıştır' soru sormadan ilk dokunuşta açılır", !(await p.$(".belgeOnayKatman")) &&
    await p.evaluate(() => !document.getElementById("bd-metinAlan").classList.contains("hide")));
  await p.context().close();

  // ---------- 6) 320 + Çok büyük yazı: taşma yok, ekran görüntüleri ----------
  p = await sayfa(b, { gen: 320, yazi: "cokbuyuk" }); await formAc(p);
  const tasan = await p.evaluate(() => { const k = document.getElementById("bd");
    return [k, ...k.querySelectorAll("button:not(.hide)")].filter(x => x.offsetParent && x.scrollWidth > x.clientWidth + 1).map(x => x.id || x.textContent.trim()); });
  kontrol("320 + Çok büyük: düğme ve seçenekler taşmıyor", !tasan.length, tasan.join(", "));
  await goster(p, "#bd"); await ekran(p, "494-dugme-320-cokbuyuk");
  p.cevap.gecikme = 900;
  await p.click('[data-bd="metin"]'); await p.fill("#bd-metin", "Merhaba, 12-15 Ağustos 4 kişi geliyoruz"); await p.click("#bd-oku"); await bekle(250);
  await goster(p, "#bd"); await ekran(p, "494-yukleniyor-320-cokbuyuk");
  await bekle(900); await goster(p, "#bd"); await ekran(p, "494-tarih-uyarisi-320-cokbuyuk");
  await bekle(2600); await goster(p, "#f-guest"); await ekran(p, "494-dolmus-form-320-cokbuyuk");
  kontrol("sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
  await p.context().close();

  await b.close();
  console.log(hata ? hata + " kontrol geçmedi" : "hepsi geçti");
  process.exit(hata ? 1 : 0);
})();
