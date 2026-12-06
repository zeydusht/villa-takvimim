// Görev 63 — okuyucu testleri (tarayıcıda; Chromium + WebKit). www/okuyucu/okuyucu.js + sablonlar/villasepeti.js + pdf.js.
// Uydurma Villasepeti formu (uret.js): PDF (metin katmanı), ekran görüntüsünün Vision kutuları, yapıştırılan metin → doğru alanlar, "emin".
// Bozuk çeşitler (bir rakam, eksik satır, gece, kod, çift değer) → "emin değil". Başka platform belgesi → "tanınmadı". Süre ölçülür.
// Kullanım: node docs/qa/gorev63/okuyucu-test.js <adres (www sunucusu)>
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const { VERI, formHTML, uret, chromiumAc } = require("./uret.js");
const [ADRES] = process.argv.slice(2);
const ORN = path.join(__dirname, "ornekler"), ORN49 = path.join(__dirname, "../gorev49/ornekler");
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const BEKLENEN = { rezervasyon_kodu: "VS7TQ3MZ", misafir_adi: "Selin Aksoy", yetiskin: 3, cocuk: 1, bebek: null, giris_tarihi: "2027-08-10",
  giris_saati: "16:00", cikis_tarihi: "2027-08-16", gece: 6, gecelik_fiyat: 12500, konaklama_tutari: 75000,
  ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: 4000 }], toplam_tutar: 79000, platformdan_gelecek: 15800, kalan_odeme: 63200,
  kalan_odeme_tarihi: "2027-08-10", depozito: 5000, villa_adi: "Villa Zeytin", kaynak: "villasepeti", para_birimi: "TRY", yil_yazili: true,
  telefon: null, not: null };
const fark = a => Object.keys(BEKLENEN).filter(k => JSON.stringify(a && a[k]) !== JSON.stringify(BEKLENEN[k]))
  .map(k => k + "=" + JSON.stringify(a && a[k]));
const degistir = d => { const v = JSON.parse(JSON.stringify(VERI)); d(v); return v; };

(async () => {
  // bozuk çeşitlerin PDF'leri (Chromium ile üretilir)
  const ch = await chromiumAc();
  const cesit = {
    rakam: degistir(v => { v.odeme[2][1] = "79.010 ₺"; }),                               // Toplam'da bir rakam bozuk
    satir: degistir(v => { v.odeme.splice(1, 1); }),                                     // Temizlik satırı yok
    gece: degistir(v => { v.gece = "7 gece"; }),                                         // yazan gece tarihlere uymuyor
    kod: degistir(v => { v.kod = "AB12"; }),                                             // kod biçimi Villasepeti değil
    vs: degistir(v => { v.odeme[3][1] = "15.900 ₺"; }),                                  // VS + misafir ≠ toplam
  };
  const pdfler = { dogru: fs.readFileSync(path.join(ORN, "villasepeti-uydurma.pdf")).toString("base64") };
  for (const k of Object.keys(cesit)) pdfler[k] = (await uret(ch, formHTML(cesit[k]), k, null, false)).pdf.toString("base64");
  pdfler.airbnb = fs.readFileSync(path.join(ORN49, "airbnb-onay.pdf")).toString("base64");
  const vision = JSON.parse(fs.readFileSync(path.join(ORN, "villasepeti-uydurma-vision.json"), "utf8"));
  const metin = fs.readFileSync(path.join(ORN49, "villasepeti-form.txt"), "utf8");
  const wa = fs.readFileSync(path.join(ORN49, "whatsapp-mesaj.txt"), "utf8");

  for (const [ad, tur] of [["chromium", null], ["webkit", webkit]]) {
    const b = tur ? await tur.launch() : ch;
    const p = await (await b.newContext()).newPage();
    const hatalar = []; p.on("pageerror", e => hatalar.push(e.message));
    await p.goto(ADRES.replace(/\/?$/, "/") + "gizlilik.html");
    await p.addScriptTag({ url: ADRES.replace(/\/?$/, "/") + "okuyucu/okuyucu.js" });
    const r = await p.evaluate(async ({ pdfler, vision, metin, wa }) => {
      const O = window.VTOkuyucu; await O.yukle();
      const sonuc = {};
      let t = performance.now();
      sonuc.dogru = O.oku(await O.pdfSatirlari(pdfler.dogru)); sonuc.dogru.sure = Math.round(performance.now() - t);
      t = performance.now();
      sonuc.dogru2 = O.oku(await O.pdfSatirlari(pdfler.dogru)); sonuc.dogru2.sure = Math.round(performance.now() - t);
      for (const k of ["rakam", "satir", "gece", "kod", "vs", "airbnb"]) sonuc[k] = O.oku(await O.pdfSatirlari(pdfler[k]));
      t = performance.now();
      sonuc.vision = O.oku(O.satirlarYap(vision.parcalar)); sonuc.vision.sure = Math.round(performance.now() - t);
      // OCR kutuları biraz kaymış olsa da (±0,3 % yükseklik / genişlik)
      let tohum = 7; const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647 - 0.5);
      sonuc.titrek = O.oku(O.satirlarYap(vision.parcalar.map(o => Object.assign({}, o, { x: o.x + rnd() * 0.006, y: o.y + rnd() * 0.003 }))));
      // OCR bir tutarı yanlış okudu (79.000 → 78.000)
      sonuc.ocrHata = O.oku(O.satirlarYap(vision.parcalar.map(o => o.s === "79.000 ₺" ? Object.assign({}, o, { s: "78.000 ₺" }) : o)));
      // aynı alan iki farklı değerle (ikinci bir "Misafir adı soyadı" satırı)
      sonuc.cift = O.oku(O.metinSatirlari(metin + "\nMisafir adı soyadı: Başka Biri"));
      sonuc.metin = O.oku(O.metinSatirlari(metin));
      sonuc.wa = O.oku(O.metinSatirlari(wa));
      sonuc.yerel = { kat: O.kat("VİLLA SEPETİ Iğdır"), sayi: [O.sayi("14.400,2"), O.sayi("72.001"), O.sayi("1,5"), O.sayi("1,234.50")],
        para: [O.para("(16.08.2026)  61.913 ₺"), O.para("Ödeme(undefined)  15.088 ₺"), O.para("Toplam Ücret  77.001 ₺")],
        tarih: [O.tarih("16 Ağustos 2026, Pazar, 16:00"), O.tarih("16.08.2026"), O.tarih("31 Şubat 2027")] };
      return sonuc;
    }, { pdfler, vision, metin, wa });
    kontrol(ad + ": PDF (uydurma Villasepeti) → emin, bütün alanlar doğru", r.dogru.durum === "emin" && !fark(r.dogru.alanlar).length,
      r.dogru.durum + " " + fark(r.dogru.alanlar).join(", ") + " " + r.dogru.sorunlar.join(","));
    kontrol(ad + ": PDF süresi ≤ 1 sn (pdf.js ilk yükleme dahil: " + r.dogru.sure + " ms; ikinci: " + r.dogru2.sure + " ms)", r.dogru.sure <= 1000 && r.dogru2.sure <= 1000);
    kontrol(ad + ": ekran görüntüsü (Vision kutuları) → emin, bütün alanlar doğru (" + r.vision.sure + " ms)", r.vision.durum === "emin" && !fark(r.vision.alanlar).length,
      r.vision.durum + " " + fark(r.vision.alanlar).join(", ") + " " + r.vision.sorunlar.join(","));
    kontrol(ad + ": kutular biraz kaymış → yine emin ve doğru", r.titrek.durum === "emin" && !fark(r.titrek.alanlar).length, r.titrek.sorunlar.join(","));
    kontrol(ad + ": yapıştırılan metin (Görev 49 örneği) → emin", r.metin.durum === "emin" && r.metin.alanlar.toplam_tutar === 77001 && r.metin.alanlar.rezervasyon_kodu === "VS4K7P2Q");
    kontrol(ad + ": Toplam'da bir rakam bozuk → emin değil (toplam)", r.rakam.durum === "emin_degil" && r.rakam.sorunlar.some(s => /^toplam|vs\+misafir/.test(s.replace("villasepeti:", ""))), r.rakam.sorunlar.join(","));
    kontrol(ad + ": Temizlik satırı silinmiş → emin değil", r.satir.durum === "emin_degil", r.satir.sorunlar.join(","));
    kontrol(ad + ": yazan gece tarihlere uymuyor → emin değil", r.gece.durum === "emin_degil" && r.gece.sorunlar.some(s => /^(gece|cakisma:gece)/.test(s)), r.gece.sorunlar.join(","));
    kontrol(ad + ": kod biçimi Villasepeti değil → emin değil", r.kod.durum === "emin_degil", r.kod.sorunlar.join(","));
    kontrol(ad + ": VS + misafir ödemesi toplamı tutmuyor → emin değil", r.vs.durum === "emin_degil" && r.vs.sorunlar.includes("villasepeti:vs+misafir≠toplam"), r.vs.sorunlar.join(","));
    kontrol(ad + ": OCR bir tutarı yanlış okudu → emin değil", r.ocrHata.durum === "emin_degil", r.ocrHata.sorunlar.join(","));
    kontrol(ad + ": aynı alan iki farklı değerle → emin değil (cakisma:misafir_adi)", r.cift.durum === "emin_degil" && r.cift.sorunlar.includes("cakisma:misafir_adi"), r.cift.sorunlar.join(","));
    kontrol(ad + ": başka platform (Airbnb PDF) → tanınmadı", r.airbnb.durum === "taninmadi");
    kontrol(ad + ": WhatsApp mesajı → tanınmadı", r.wa.durum === "taninmadi");
    const y = r.yerel;
    kontrol(ad + ": ayrıştırıcılar (Türkçe sayı / para / tarih, 'undefined' yok sayılır, 31 Şubat geçersiz)", y.kat === "villa sepeti igdir" &&
      JSON.stringify(y.sayi) === "[14400.2,72001,1.5,1234.5]" && JSON.stringify(y.para) === "[61913,15088,77001]" &&
      y.tarih[0].tarih === "2026-08-16" && y.tarih[0].saat === "16:00" && y.tarih[1].tarih === "2026-08-16" && y.tarih[2] === null, JSON.stringify(y));
    kontrol(ad + ": sayfa hatası yok", !hatalar.length, hatalar.join(" | "));
    if (tur) await b.close();
  }
  await ch.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
