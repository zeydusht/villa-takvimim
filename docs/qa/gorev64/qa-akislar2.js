// Görev 64.2 — uçtan uca akışlar, ikinci bölüm (sahte bulut, webkit 390 px). Gerçek veritabanına hiçbir istek gitmez.
// G teklif → WhatsApp/kopyala → misafir sayfası (g.html) teklif şeridi; süresi dolan / iptal teklif
// H opsiyon: ekle, süre etiketleri, süresi dolan takvimden düşer, 7 gün sonra listeden silinir; misafir sayfasına yalnız etkin olanlar
// I depozito: çıkıştan sonra "İade ettim" / "Bir kısmını kestim" sunucuya yazılır
// J iCal: 5 takvim (biri hatalı), hata görünür; link ekle (hatalı link → hata, doğru link → bağlandı); dışa aktarma linki + yenile
// K Gelir & gider: PDF (iPhone yolu, VTNative.dosyaPaylas) — %PDF, Türkçe dosya adı
// Kullanım: node docs/qa/gorev64/qa-akislar2.js <adres> <ekran klasörü> [akış harfleri, ör. GHI]
const { webkit } = require("playwright-core");
const Q = require("./qa-ortam");
const [ADRES, KLAS, SEC] = process.argv.slice(2);
const { bekle, gun } = Q;
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const calis = h => !SEC || SEC.includes(h);
const resim = (p, ad) => p.screenshot({ path: KLAS + "/" + ad + ".png" });
const gorunur = (p, sec) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null && !e.classList.contains("hide"); }, sec);
const yaz = async (p, sec, deger) => { await p.fill(sec, ""); await p.type(sec, deger); };
const bildirim = p => p.evaluate(() => [...document.querySelectorAll(".bildirim")].map(x => x.textContent.trim()).join(" | "));
const villaAc = async (p, i) => { await Q.sekme(p, 0); await p.evaluate(i => document.querySelectorAll("#villalar button.kart")[i || 0].click(), i); await bekle(900); };
const tarihSec = (p, sec, k) => p.evaluate(([s, k]) => { const e = document.querySelector(s); e.value = k; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }, [sec, k]);
// villa hap'ından (rez / teklif / ops) iki boş gün seç
async function secimAc(p, is) {
  await p.evaluate(is => { const b = document.querySelector('#villaHap [data-is="' + is + '"]'); b && b.click(); }, is); await bekle(400);
  for (let i = 0; i < 4; i++) {
    const g = await p.evaluate(() => { const bug = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not([disabled])")].filter(x => x.dataset.k > bug && !/full|ops|dis|gecmis/.test(x.className) && !/gradient|rgba/.test(x.getAttribute("style") || "")).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[0]); await bekle(300);
      await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[1]); await bekle(900);
      return g; }
    await p.evaluate(() => document.getElementById("next").click()); await bekle(400);
  }
  return null;
}

(async () => {
  const b = await webkit.launch();

  // ================= G: teklif → misafir sayfası =================
  if (calis("G")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await p.evaluate(() => { navigator.clipboard && (navigator.clipboard.writeText = t => { window.__pano = t; return Promise.resolve(); }); });
    await villaAc(p, 0);
    // önce bir kayıt (opsiyon) → yayındaki villa sayfası birkaç saniye içinde kendiliğinden güncellenir (misafir sayfası bu dosyayı okur)
    await secimAc(p, "ops"); await yaz(p, "#op-ad", "Ayşe Demir"); await p.evaluate(() => document.getElementById("op-kaydet").click()); await bekle(1500);
    await Q.kapatHepsi(p); await villaAc(p, 0);
    const g = await secimAc(p, "teklif");
    const ust = await Q.ustMetin(p);
    kontrol("G Teklif → iki gün seçince 'Özel teklif' açıldı, tarihler dolu", !!g && /Özel teklif/.test(ust) && await p.inputValue("#tk-giris") === g[0] && await p.inputValue("#tk-cikis") === g[1], JSON.stringify(g));
    await p.fill("#tk-fiyat", ""); await p.evaluate(() => document.getElementById("tk-kopya").click()); await bekle(500);
    kontrol("G fiyatsız: 'Teklif fiyatını yazın.'", /Teklif fiyatını yazın/.test(await Q.metin(p, "#tk-fiyatHata")), await Q.metin(p, "#tk-fiyatHata"));
    await yaz(p, "#tk-ad", "Selin Aksoy"); await yaz(p, "#tk-fiyat", "17.500");
    const mesaj = await p.inputValue("#tk-mesaj");
    kontrol("G mesaj: hitap + tarih + 17.500 ₺ + bağlantı", /Merhaba Selin/.test(mesaj) && /17\.500/.test(mesaj) && /https:\/\/villatakvimim\.com\/villa-/.test(mesaj), mesaj.replace(/\n/g, " ⏎ ").slice(0, 200));
    await resim(p, "akis-G1-teklif-390");
    await p.evaluate(() => document.getElementById("tk-kopya").click()); await bekle(2000);
    const t = V.tablolar.teklifler.find(x => x.misafir_ad === "Selin Aksoy");
    kontrol("G 'Teklifi kopyala' → sunucuya teklif (kod, tarih, 17500, depozito)", t && t.giris === g[0] && t.cikis === g[1] && t.konaklama === 17500 && t.depozito === 5000 && /^[A-Z0-9]{6,}$/.test(t.kod), JSON.stringify(t && { kod: t.kod, k: t.konaklama, d: t.depozito, son: t.son_gecerlilik }));
    kontrol("G durum: 'Teklif kaydedildi…'", /Teklif kaydedildi/.test(await Q.metin(p, "#tk-durum")), await Q.metin(p, "#tk-durum"));
    const pano = await p.evaluate(() => window.__pano || "");
    kontrol("G panoya mesajın tamamı + ?teklif=KOD gitti", t && pano.includes("?teklif=" + t.kod) && /Merhaba Selin/.test(pano), pano.slice(-80));
    // yayındaki sayfa güncellenir (otomatik, birkaç saniye içinde)
    await Q.kapatHepsi(p); await bekle(6000);
    const ad = V.tablolar.villalar[0].paylasim.ad, dosya = ad + ".json";
    const depo = p.S.depo || {};
    kontrol("G villa sayfası (galeri/" + dosya + ") otomatik yayınlandı", !!depo["galeri/" + dosya], Object.keys(depo).join(", "));
    // misafir sayfası
    await p.goto(ADRES + "g.html?v=" + ad + "&teklif=" + (t && t.kod), { waitUntil: "load" }); await bekle(2500);
    const ser = await p.evaluate(() => { const e = document.querySelector(".tSerit"); return e ? e.className + " | " + e.innerText.replace(/\s+/g, " ") : ""; });
    kontrol("G misafir sayfası: yeşil şerit 'Selin Hanım, size özel teklif' + 17.500 ₺ (normal fiyat üstü çizili)", /yesil/.test(ser) && /Selin( Hanım)?, size özel teklif/.test(ser) && /18\.000 ₺ 17\.500/.test(ser) && /17\.500/.test(ser), ser.slice(0, 160));
    const secili = await p.evaluate(() => [...document.querySelectorAll(".sec, .secili, [aria-selected=true]")].length);
    await resim(p, "akis-G2-misafir-teklif-390");
    kontrol("G misafir sayfasında tarihler seçili geldi", secili > 0, String(secili));
    // uygulamadan çıkarken giden ölçüm isteği (keepalive) sahte sunucuda CORS hatası verir; gerçek Supabase'de yok, yakalanıyor
    p.hatalar = p.hatalar.filter(x => !/olaylar due to access control/.test(x));
    // süresi dolmuş
    t.son_gecerlilik = gun(-1);
    await p.reload({ waitUntil: "load" }); await bekle(2500);
    let s2 = await p.evaluate(() => (document.querySelector(".tSerit") || {}).innerText || "");
    kontrol("G süresi dolan teklif: 'Bu teklifin süresi doldu. Güncel fiyatlar aşağıda.'", /süresi doldu/.test(s2), s2);
    t.son_gecerlilik = null; t.durum = "iptal";
    await p.reload({ waitUntil: "load" }); await bekle(2500);
    s2 = await p.evaluate(() => (document.querySelector(".tSerit") || {}).innerText || "");
    kontrol("G iptal teklif: 'Bu teklif artık geçerli değil.'", /artık geçerli değil/.test(s2), s2);
    await resim(p, "akis-G3-misafir-iptal-390");
    kontrol("G sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= G2: teklif listesi → iptal =================
  if (calis("G")) {
    const V = Q.veriSeti("tek");
    const v = V.tablolar.villalar[0].id;
    V.tablolar.teklifler.push({ kod: "QA64ABCD", villa_id: v, giris: gun(30), cikis: gun(33), konaklama: 27000, normal: 30000, depozito: 5000, misafir_ad: "Selin Aksoy",
      mesaj: "Merhaba", son_gecerlilik: gun(3), durum: "acik", olusturma: new Date().toISOString(), goruntulenme: 2 });
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0); await bekle(1500);
    const tk = await p.evaluate(() => document.getElementById("tkBolum").textContent.replace(/\s+/g, " "));   // ekran dışı bölüm (content-visibility) innerText vermez
    kontrol("G2 villa ekranında 'Teklifler' bölümünde teklif görünür", /Selin/.test(tk), tk.slice(0, 120));
    await p.evaluate(() => { const x = document.querySelector("#tkListe [data-kod], #tkListe button"); x && x.click(); }); await bekle(900);
    let ust = await Q.ustMetin(p);
    kontrol("G2 teklif detayı açıldı (Açık, 27.000 ₺)", /27\.000/.test(ust), ust.slice(0, 120));
    await p.evaluate(() => document.getElementById("td-iptal").click()); await bekle(800);
    ust = await Q.ustMetin(p);
    if (!/Selin/.test(ust) || /iptal edilsin|Evet/.test(ust)) { await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(x => /Evet|İptal et/.test(x.textContent) && !/Vazgeç/.test(x.textContent)); o && o.click(); }); await bekle(1500); }
    const t = V.tablolar.teklifler.find(x => x.kod === "QA64ABCD");
    kontrol("G2 'Teklifi iptal et' → sunucuda durum iptal", t.durum === "iptal", t.durum);
    kontrol("G2 sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= H: opsiyon =================
  if (calis("H")) {
    const V = Q.veriSeti("tek");
    const vil = V.tablolar.villalar[0];
    vil.bilgi.opsiyonlar = [
      { id: "o-etkin", start: gun(20), end: gun(23), son: gun(2), ad: "Ayşe Demir", tel: "", not: "" },
      { id: "o-bugun", start: gun(26), end: gun(28), son: gun(0), ad: "Mehmet Kaya", tel: "", not: "" },
      { id: "o-doldu", start: gun(30), end: gun(33), son: gun(-3), ad: "Zeynep Çelik", tel: "", not: "" },
      { id: "o-eski", start: gun(36), end: gun(38), son: gun(-10), ad: "Hasan Öztürk", tel: "", not: "" }];
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0); await bekle(1500);
    const ops = await p.evaluate(() => [...document.querySelectorAll("#opsListe [data-ops]")].map(x => x.textContent.replace(/\s+/g, " ")));
    kontrol("H opsiyon listesi: 2 gün kaldı / Bugün bitiyor / Süresi doldu; 10 gün önce dolan listede yok",
      ops.length === 3 && /2 gün kaldı/.test(ops.join()) && /Bugün bitiyor/.test(ops.join()) && /Süresi doldu/.test(ops.join()) && !/Hasan/.test(ops.join()), ops.join(" / "));
    const yaz1 = p.S.yazilan.filter(x => x.yol.startsWith("villalar") && x.govde && JSON.stringify(x.govde).includes("opsiyonlar"));
    const sonBilgi = yaz1.length ? JSON.stringify(yaz1[yaz1.length - 1].govde) : "";
    kontrol("H 10 gün önce dolan opsiyon sunucudan da silindi (villalar.bilgi)", yaz1.length && !/o-eski/.test(sonBilgi) && /o-doldu/.test(sonBilgi), yaz1.length + " yazma");
    // takvim: etkin opsiyon günleri işaretli, süresi dolan değil
    const hucre = async k => { for (let i = 0; i < 3; i++) { const c = await p.evaluate(k => { const e = document.querySelector('#grid .cell[data-k="' + k + '"]'); return e ? e.className + "|" + (e.getAttribute("style") || "") + "|" + (e.getAttribute("aria-label") || "") : null; }, k); if (c) return c; await p.evaluate(() => document.getElementById("next").click()); await bekle(300); } return ""; };
    const cE = await hucre(gun(21)), cD = await hucre(gun(31));
    kontrol("H takvimde etkin opsiyon görünür, süresi dolan görünmez", /ops|Opsiyon/i.test(cE) && !/ops|Opsiyon/i.test(cD), cE.slice(0, 90) + " ‖ " + cD.slice(0, 90));
    await p.evaluate(() => document.getElementById("today") ? document.getElementById("today").click() : null); await bekle(300);
    await villaAc(p, 0);
    await resim(p, "akis-H1-opsiyonlar-390");
    // yeni opsiyon
    const g = await secimAc(p, "ops");
    kontrol("H Opsiyon → iki gün seçince opsiyon penceresi", !!g && await gorunur(p, "#op-ad"), JSON.stringify(g));
    await p.evaluate(() => document.getElementById("op-kaydet").click()); await bekle(300);
    kontrol("H adsız: 'Misafir adını yazın'", await gorunur(p, "#op-adHata"));
    await yaz(p, "#op-ad", "Selin Aksoy"); await p.evaluate(() => document.getElementById("op-kaydet").click()); await bekle(2500);
    const yeni = (vil.bilgi.opsiyonlar || []).find(o => o.ad === "Selin Aksoy");
    const sunucu = V.tablolar.villalar[0].bilgi.opsiyonlar.find(o => o.ad === "Selin Aksoy");
    kontrol("H 'Opsiyonu kaydet' → sunucuda opsiyon (tarihler, son gün ileride)", sunucu && sunucu.start === g[0] && sunucu.end === g[1] && sunucu.son > gun(0), JSON.stringify(sunucu || yeni || null));
    // misafir sayfası verisi: yalnız etkin opsiyonlar
    await bekle(5000);
    const js = Object.entries(p.S.depo || {}).find(([k]) => k.endsWith(".json"));
    const gv = js ? JSON.parse(js[1]) : null;
    const gop = gv ? (gv.opsiyon || []) : null;
    kontrol("H misafir sayfası verisinde yalnız etkin opsiyonlar (ad yok)", gop && gop.length === 3 && !JSON.stringify(gop).includes("Ayşe") && !gop.some(o => o.son < gun(0)), JSON.stringify(gop));
    kontrol("H sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= I: depozito iadesi =================
  if (calis("I")) {
    const V = Q.veriSeti("bos");
    const v = Q.villaEkle(V, "Villa Zeytin");
    const r1 = Q.rezEkle(V, v, -6, 4, { misafir: "Ayşe Demir", tutar: 40000, odenen: 45000 });   // 2 gün önce çıktı, depozito 5.000 sizde
    const r2 = Q.rezEkle(V, v, -9, 2, { misafir: "Mehmet Kaya", tutar: 20000, odenen: 25000 });  // 7 gün önce çıktı
    Q.rezEkle(V, v, 5, 3);
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0);
    const kart = await p.evaluate(() => [...document.querySelectorAll("#depBekYer .depBek, .depBek")].map(x => x.innerText.replace(/\s+/g, " ")));
    kontrol("I villa ekranında depozito sorusu: 'Mehmet K. çıktı … Depozito 5.000 ₺ sizde. İade ettiniz mi?'", kart.length >= 1 && /5\.000 ₺ sizde/.test(kart[0]) && /İade ettim/.test(kart[0]), kart.join(" / ").slice(0, 160));
    await resim(p, "akis-I1-depozito-sorusu-390");
    const ilk = await p.evaluate(() => document.querySelector(".depBek").dataset.id);
    await p.evaluate(() => document.querySelector('.depBek [data-db="iade"]').click()); await bekle(2000);
    const m1 = V.tablolar.rezervasyon_mali.find(x => x.rezervasyon_id === ilk);
    kontrol("I 'İade ettim' → sunucuda depozito_durum iade, kesilen 0", m1 && m1.depozito_durum === "iade" && +m1.depozito_kesilen === 0, JSON.stringify(m1 && { d: m1.depozito_durum, k: m1.depozito_kesilen }));
    kontrol("I bildirim 'Depozito iadesi kaydedildi.'", /Depozito iadesi kaydedildi/.test(await bildirim(p)), await bildirim(p));
    await bekle(600);
    const ikinci = await p.evaluate(() => { const k = document.querySelector(".depBek"); return k ? k.dataset.id : null; });
    kontrol("I sıradaki depozito sorusu geldi", ikinci && ikinci !== ilk);
    await p.evaluate(() => document.querySelector('.depBek [data-db="kes"]').click()); await bekle(400);
    await yaz(p, ".depBek .dbTutar", "6000"); await p.evaluate(() => document.querySelector('.depBek [data-db="kaydet"]').click()); await bekle(600);
    kontrol("I sizdekinden fazla kesinti: 'Kesilen tutar sizdeki depozitodan fazla olamaz.'", /fazla olamaz/.test((await bildirim(p)) + (await Q.ustMetin(p))), (await bildirim(p)).slice(0, 100));
    await Q.kapatUst(p).catch(() => {}); await bekle(300);
    await yaz(p, ".depBek .dbTutar", "1500"); await p.fill(".depBek .dbNot", "kırık bardak");
    await p.evaluate(() => document.querySelector('.depBek [data-db="kaydet"]').click()); await bekle(2000);
    const m2 = V.tablolar.rezervasyon_mali.find(x => x.rezervasyon_id === ikinci);
    kontrol("I 'Bir kısmını kestim' 1.500 → sunucuda kesildi / 1500 / not", m2 && m2.depozito_durum === "kesildi" && +m2.depozito_kesilen === 1500 && m2.depozito_not === "kırık bardak", JSON.stringify(m2 && { d: m2.depozito_durum, k: m2.depozito_kesilen, n: m2.depozito_not }));
    kontrol("I iki soru da bitti, kart kalmadı", !(await p.$(".depBek")));
    // yeniden açılışta tekrar sorulmaz
    await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 15000 }).catch(() => {}); await bekle(1500);
    await villaAc(p, 0);
    kontrol("I yeniden açılışta depozito tekrar sorulmadı", !(await p.$(".depBek")));
    kontrol("I sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    void r1; void r2;
    await p.context().close();
  }

  // ================= J: iCal =================
  if (calis("J")) {
    const V = Q.veriSeti("tek");
    const v = V.tablolar.villalar[0].id;
    const simdi = new Date().toISOString();
    [["airbnb", "Airbnb", null], ["booking", "Booking.com", null], ["vrbo", "Vrbo", null], ["etstur", "Etstur", null],
     ["diger", "Tatilsepeti", "HTTP 404: takvim bulunamadı"]].forEach(([k, a, h], i) => V.tablolar.dis_takvimler.push({ id: "dt-" + i, villa_id: v, kaynak: k, ad: a,
      adres: "https://ornek.com/ical/" + i + ".ics", aktif: true, son_basari: h ? new Date(Date.now() - 3 * 864e5).toISOString() : simdi, son_deneme: simdi, son_hata: h, hata_sayisi: h ? 6 : 0, olusturma: simdi }));
    V.rpc.takvim_durumlari = () => V.tablolar.dis_takvimler.map(t => ({ id: t.id, kaynak: t.kaynak, ad: t.ad, aktif: t.aktif, son_basari: t.son_basari, son_deneme: t.son_deneme, son_hata: t.son_hata, hata_sayisi: t.hata_sayisi }));
    V.fonk["takvim-esitle"] = g => (g && g.deneme) ? (/hatali/.test(g.deneme.adres) ? { govde: { deneme: { ok: false, hata: "Takvim okunamadı (HTTP 404)." } } } : { govde: { deneme: { ok: true, sayi: 4 } } }) : { govde: { tamam: true, yeni: 0 } };
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await p.evaluate(() => { navigator.clipboard && (navigator.clipboard.writeText = t => { window.__pano = t; return Promise.resolve(); }); });
    await villaAc(p, 0);
    const vilEkran = await Q.metin(p, "#takvim");
    kontrol("J villa ekranında hatalı takvim uyarısı görünür", /Tatilsepeti|takvim.*(okunamadı|güncellenemedi|hata)/i.test(vilEkran), (vilEkran.match(/[^.]*Tatilsepeti[^.]*/) || [""])[0].slice(0, 120));
    await p.evaluate(() => { const b = document.getElementById("disTakvimBtn") || [...document.querySelectorAll("#takvim button, #takvim .satirBtn")].find(x => /Airbnb, Booking/.test(x.textContent)); b && b.click(); }); await bekle(1500);
    let ust = await Q.ustMetin(p);
    kontrol("J 'Airbnb, Booking ve diğer siteler': 5 takvim listelendi", (await p.$$("#dtListe .dtSatir")).length === 5, ust.slice(0, 160));
    const hataSatir = await p.evaluate(() => { const x = document.querySelector('#dtListe [data-tid="dt-4"]'); return x ? x.innerText.replace(/\s+/g, " ") : ""; });
    kontrol("J hatalı takvim satırında hata durumu yazıyor", /hata|okunamadı|güncellenemedi|ulaşılamıyor|sorun/i.test(hataSatir), hataSatir);
    const link = await Q.metin(p, "#dtLink");
    kontrol("J dışa aktarma linki: …/functions/v1/takvim-ver/<anahtar>.ics", /\/functions\/v1\/takvim-ver\/qa-anahtar-64\.ics$/.test(link), link);
    await p.evaluate(() => document.getElementById("dtKopya").click()); await bekle(500);
    kontrol("J 'Kopyala' → link panoda", (await p.evaluate(() => window.__pano || "")) === link);
    await resim(p, "akis-J1-ical-liste-390");
    await p.evaluate(() => document.getElementById("dtLinkYenile").click()); await bekle(700);
    ust = await Q.ustMetin(p);
    kontrol("J 'Linki yenile' önce sorar: 'Takvim linki yenilensin mi?'", /yenilensin mi/.test(ust), ust.slice(0, 80));
    await p.evaluate(() => document.getElementById("dtYenileVaz").click()); await bekle(800);
    // yeni takvim bağla: hatalı link
    await p.evaluate(() => { const b = document.getElementById("dtEkle"); b && b.click(); }); await bekle(800);
    await p.evaluate(() => { const b = document.querySelector('#dtKaynaklar [data-k="airbnb"]') || document.querySelector("#dtKaynaklar [data-k]"); b && b.click(); }); await bekle(900);
    await p.evaluate(() => document.getElementById("dtKendim").click()); await bekle(800);
    kontrol("J link adımı açıldı (Takvim linki alanı)", await gorunur(p, "#dt-adres"));
    await p.evaluate(() => document.getElementById("dtBaglaBtn").click()); await bekle(400);
    kontrol("J boş link → alan kırmızı (hata)", await p.evaluate(() => document.getElementById("dt-adres").closest(".field").classList.contains("hata")));
    await yaz(p, "#dt-adres", "http://ornek.com/hatali"); await p.evaluate(() => document.getElementById("dtBaglaBtn").click()); await bekle(1500);
    const uy = await Q.metin(p, "#dtUyari"), sn = (await Q.ustMetin(p));
    kontrol("J https olmayan link: kibar uyarı; okunamayınca hata yazısı", /https:\/\/ ile başlamıyor/.test(uy) && /okunamadı/i.test(sn), uy.slice(0, 80));
    const once = V.tablolar.dis_takvimler.length;
    await yaz(p, "#dt-adres", "https://www.airbnb.com/calendar/ical/123.ics?s=abc"); await p.evaluate(() => document.getElementById("dtBaglaBtn").click()); await bekle(2000);
    ust = await Q.ustMetin(p);
    kontrol("J doğru link → sunucuda yeni takvim + 'bağlandı' ekranı", V.tablolar.dis_takvimler.length === once + 1 && /bağlandı|Bağlandı/.test(ust), ust.slice(0, 120));
    await resim(p, "akis-J2-ical-baglandi-390");
    kontrol("J sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= K: Gelir & gider PDF =================
  if (calis("K")) {
    const V = Q.veriSeti("tek");
    V.tablolar.villalar[0].ad = "Villa Gökyüzü Şömineli";
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0);
    await p.evaluate(() => document.getElementById("kasaBtn").click()); await bekle(1200);
    kontrol("K Gelir & gider açıldı", await gorunur(p, "#kasa"));
    await p.evaluate(() => { window.VTNative = window.VTNative || {}; window.VTNative.dosyaPaylas = (bl, ad) => bl.slice(0, 5).text().then(t => { window.__pdf = { ad, boyut: bl.size, bas: t }; }); });
    const etiket = await p.evaluate(() => { const b = document.getElementById("kasaPdf"); b.click(); return b.textContent + (b.disabled ? " (kapalı)" : ""); });
    await bekle(4000);
    const pdf = await p.evaluate(() => window.__pdf || null);
    kontrol("K 'Dönem raporunu indir (PDF)' → PDF hazırlandı (%PDF, > 5 KB), adı 'Villa Gökyüzü Şömineli - <dönem>.pdf'", pdf && pdf.bas === "%PDF-" && pdf.boyut > 5000 && /^Villa Gökyüzü Şömineli - .+\.pdf$/.test(pdf.ad), JSON.stringify(pdf));
    const sonra = await p.evaluate(() => { const b = document.getElementById("kasaPdf"); return b.textContent + (b.disabled ? " (kapalı)" : ""); });
    kontrol("K düğme 'Hazırlanıyor…' gösterdi ve geri döndü", /Hazırlanıyor/.test(etiket) && sonra === "Dönem raporunu indir (PDF)", etiket + " → " + sonra);
    kontrol("K sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= L: kaydetmeden çıkış =================
  if (calis("L")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    const usttekiX = () => p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); const x = o && o.querySelector(".sheet .x"); if (x) x.click(); return !!x; });
    const katman = () => p.evaluate(() => document.querySelectorAll(".overlay:not(.kapaniyor)").length);
    await villaAc(p, 0);
    const rezAc = async () => { const g = await secimAc(p, "rez"); if (await p.$("#spRez")) { await p.evaluate(() => document.getElementById("spRez").click()); await bekle(900); } return g; };
    // boş form: sormadan kapanır
    await rezAc();
    await usttekiX(); await bekle(700);
    kontrol("L boş rezervasyon formu: Kapat sormadan kapatır", (await katman()) === 0, String(await katman()));
    // yazılmış form: üç seçenek
    const once = V.tablolar.rezervasyonlar.length;
    await rezAc(); await yaz(p, "#f-guest", "Selin Aksoy");
    await usttekiX(); await bekle(600);
    let ust = await Q.ustMetin(p);
    kontrol("L yazılmış form + Kapat → 'Değişiklikler kaydedilmedi' [Kaydet] [Kaydetmeden çık] [Düzenlemeye dön]", /Değişiklikler kaydedilmedi/.test(ust) && /Kaydetmeden çık/.test(ust) && /Düzenlemeye dön/.test(ust), ust.slice(0, 120));
    await resim(p, "akis-L1-kaydetmeden-cik-390");
    await p.evaluate(() => document.getElementById("csDevam").click()); await bekle(500);
    kontrol("L 'Düzenlemeye dön' → form açık, yazılan ad duruyor", await p.inputValue("#f-guest").catch(() => "") === "Selin Aksoy");
    await usttekiX(); await bekle(500); await p.evaluate(() => document.getElementById("csCik").click()); await bekle(900);
    kontrol("L 'Kaydetmeden çık' → form kapandı, sunucuya bir şey yazılmadı", (await katman()) === 0 && V.tablolar.rezervasyonlar.length === once);
    await rezAc(); await yaz(p, "#f-guest", "Selin Aksoy");
    await usttekiX(); await bekle(500); await p.evaluate(() => document.getElementById("csKaydet").click()); await bekle(2500);
    kontrol("L soru penceresinden 'Kaydet' → rezervasyon kaydedildi", V.tablolar.rezervasyonlar.length === once + 1 && V.tablolar.rezervasyonlar.some(r => r.misafir === "Selin Aksoy"));
    await Q.kapatHepsi(p); await bekle(400);
    // villa bilgileri: kurulum bitmemişse sihirbaz açılır ve her değişikliği hemen kaydeder (degisti); sorulacak bir şey yok
    kontrol("L sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
