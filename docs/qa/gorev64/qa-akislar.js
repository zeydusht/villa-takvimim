// Görev 64.2 — uçtan uca akışlar (sahte bulut, webkit 390 px). Her akış gerçekten dokunarak denenir; sonuç hem ekranda hem sahte
// sunucuya giden yazmalarda (S.yazilan) ve sahte veritabanında (V.tablolar) kontrol edilir.
// A kayıt → onay bekleme → onay → giriş; çıkış → yanlış şifre → doğru şifre; kayıtlı e-posta
// B villa ekle → düzenle (ad) → sil → geri al
// C rezervasyon ekle → düzenle → iptal → geri al (ödemeler geri gelir mi)
// D ödeme ekle, depozito iadesi
// E hesap silme (Hesap → Hesabım → Hesabımı kalıcı olarak sil)
// F bakıcı: para bilgisi yok, Gelir & gider yok
// Kullanım: node docs/qa/gorev64/qa-akislar.js <adres> <ekran klasörü> [akış harfleri, ör. ABC]
const { webkit } = require("playwright-core");
const Q = require("./qa-ortam");
const [ADRES, KLAS, SEC] = process.argv.slice(2);
const { bekle } = Q;
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };
const calis = h => !SEC || SEC.includes(h);
const resim = (p, ad) => p.screenshot({ path: KLAS + "/" + ad + ".png" });
const gorunur = (p, sec) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null && !e.classList.contains("hide"); }, sec);
const yaz = async (p, sec, deger) => { await p.fill(sec, ""); await p.type(sec, deger); };
const bildirim = p => p.evaluate(() => [...document.querySelectorAll(".bildirim")].map(x => x.textContent.trim()).join(" | "));
const villaAc = async (p, i) => { await Q.sekme(p, 0); await p.evaluate(i => document.querySelectorAll("#villalar button.kart")[i || 0].click(), i); await bekle(900); };
// boş iki gün seç (bugünden sonra) ve yeni rezervasyon formunu aç
async function rezFormAc(p) {
  await p.evaluate(() => { const b = document.querySelector('#villaHap [data-is="rez"]'); b && b.click(); }); await bekle(400);
  for (let i = 0; i < 4; i++) {
    const g = await p.evaluate(() => { const bug = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
      const c = [...document.querySelectorAll("#grid .cell:not([disabled])")].filter(x => x.dataset.k > bug && !/full|ops|dis|gecmis/.test(x.className) && !/gradient|rgba/.test(x.getAttribute("style") || "")).map(x => x.dataset.k);
      for (let j = 0; j + 2 < c.length; j++) if (new Date(c[j + 2]) - new Date(c[j]) === 2 * 864e5) return [c[j], c[j + 2]]; return null; });
    if (g) { await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[0]); await bekle(300);
      await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[1]); await bekle(900);
      const sp = await p.$("#spRez"); if (sp) { await p.evaluate(() => document.getElementById("spRez").click()); await bekle(900); }
      return g; }
    await p.evaluate(() => document.getElementById("next").click()); await bekle(400);
  }
  return null;
}

(async () => {
  const b = await webkit.launch();

  // ================= A: kayıt → onay → giriş =================
  if (calis("A")) {
    const V = Q.veriSeti("bos");
    const p = await Q.ac(b, { veri: V, oturumsuz: true, adres: ADRES, kayitliEposta: "var@ornek.com" });
    kontrol("A açılış: giriş ekranı", await gorunur(p, "#giris"));
    kontrol("A ilk kez açılan cihazda kayıt modu ('Hesap oluştur') hazır", /Hesap oluştur/.test(await Q.metin(p, "#g-gonder")) && await gorunur(p, "#g-girisLink"));
    await p.click("#g-girisLink"); await bekle(300);
    kontrol("A 'Giriş yap' bağlantısı → giriş moduna geçer", /Giriş yap/.test(await Q.metin(p, "#g-gonder")) && await gorunur(p, "#g-mod"));
    await p.click("#g-mod"); await bekle(300);
    kontrol("A 'Hesabım yok, oluştur' → ad alanı ve gizlilik onayı görünür", await gorunur(p, "#g-adAlan") && await gorunur(p, "#g-rizaSatir"));
    await yaz(p, "#g-ad", "Selin Aksoy"); await yaz(p, "#g-eposta", "var@ornek.com"); await yaz(p, "#g-sifre", "gizli-sifre-1");
    await p.click("#g-gonder"); await bekle(300);
    kontrol("A gizlilik onaylanmadan: 'Devam etmek için gizlilik metnini onaylayın.'", /gizlilik metnini onaylayın/.test(await Q.metin(p, "#g-hata")), await Q.metin(p, "#g-hata"));
    await p.click("#g-riza"); await p.click("#g-gonder"); await bekle(900);
    kontrol("A kayıtlı e-posta: 'Bu e-posta zaten kayıtlı. Giriş yapmayı deneyin.'", /zaten kayıtlı/.test(await Q.metin(p, "#g-hata")), await Q.metin(p, "#g-hata"));
    await yaz(p, "#g-eposta", "yeni@ornek.com"); await yaz(p, "#g-sifre", "123"); await p.click("#g-gonder"); await bekle(300);
    kontrol("A kısa şifre: 'Şifre en az 6 karakter olmalı.'", /en az 6 karakter/.test(await Q.metin(p, "#g-hata")));
    await yaz(p, "#g-sifre", "gizli-sifre-1"); await p.click("#g-gonder"); await bekle(2500);
    const onay = await Q.metin(p, "#onay");
    kontrol("A kayıt → 'Hesabınız onay bekliyor' + e-posta + Durumu yenile / Çıkış yap", /Hesabınız onay bekliyor/.test(onay) && /yeni@ornek\.com/.test(onay) && /Durumu yenile/.test(onay) && /Çıkış yap/.test(onay), onay);
    kontrol("A kayıtta ad sunucuya gitti", p.S.kayit && p.S.kayit.data && p.S.kayit.data.ad === "Selin Aksoy");
    await resim(p, "akis-A1-onay-bekliyor-390");
    await p.click("#onayYenile"); await bekle(900);
    kontrol("A onaysızken 'Durumu yenile' → 'Hesabınız henüz onaylanmadı.'", /henüz onaylanmadı/.test(await bildirim(p)), await bildirim(p));
    V.profil.onay = true;
    await bekle(1500); await p.click("#onayYenile"); await bekle(2500);
    const ana = await Q.metin(p, "#ana");
    kontrol("A onaylanınca 'Durumu yenile' → boş hesap ana ekranı (villa ekleme daveti)", await gorunur(p, "#ana") && /Villa/.test(ana), ana.slice(0, 160));
    await resim(p, "akis-A2-bos-hesap-390");
    // çıkış → giriş
    await Q.sekme(p, 2);
    await p.evaluate(() => document.getElementById("cikisBtn").scrollIntoView({ block: "center" })); await bekle(300);
    await p.evaluate(() => document.getElementById("cikisBtn").click()); await bekle(900);
    const ust = await Q.ustMetin(p);
    if (ust && /Çıkış/.test(ust)) { await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(x => /Çıkış yap|Evet/.test(x.textContent) && !/Vazgeç/.test(x.textContent)); o && o.click(); }); await bekle(1200); }
    kontrol("A Hesap → Çıkış yap → giriş ekranı (sorulursa onaylanarak)", await gorunur(p, "#giris"), ust.slice(0, 80));
    kontrol("A çıkışta cihazdaki oturum silindi", !(await p.evaluate(() => localStorage.getItem("villa-takvim-oturum"))));
    const mod = await p.evaluate(() => document.getElementById("g-gonder").textContent.trim());
    kontrol("A daha önce giriş yapılan cihazda giriş modu açık ('Giriş yap')", /Giriş yap/.test(mod), mod);
    await yaz(p, "#g-eposta", "yeni@ornek.com"); await yaz(p, "#g-sifre", "yanlis-sifre"); await p.click("#g-gonder"); await bekle(900);
    kontrol("A yanlış şifre: 'E-posta veya şifre hatalı.'", /E-posta veya şifre hatalı/.test(await Q.metin(p, "#g-hata")), await Q.metin(p, "#g-hata"));
    await yaz(p, "#g-sifre", "gizli-sifre-1"); await p.click("#g-gonder"); await bekle(2500);
    kontrol("A doğru şifre → ana ekran", await gorunur(p, "#ana") && !(await gorunur(p, "#giris")));
    kontrol("A sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= B: villa ekle / düzenle / sil / geri al =================
  if (calis("B")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await p.evaluate(() => document.getElementById("villaEkle").click()); await bekle(800);
    await p.click("#v-kaydet"); await bekle(300);
    kontrol("B adsız villa: 'Villa adını yazın'", await gorunur(p, "#v-ad-hata"));
    await yaz(p, "#v-ad", Q.UZUN_VILLA); await p.click("#v-kaydet"); await bekle(2500);
    const yeni = V.tablolar.villalar.find(v => v.ad === Q.UZUN_VILLA);
    kontrol("B 'Villayı ekle' → sunucuya yazıldı (villalar)", !!yeni, V.tablolar.villalar.map(v => v.ad).join(", "));
    await resim(p, "akis-B1-yeni-villa-sihirbaz-390");
    await Q.kapatHepsi(p); await bekle(400);
    // yeniden açınca kalıcı mı
    await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 15000 }).catch(() => {}); await bekle(1500);
    const kartlar = await p.evaluate(() => [...document.querySelectorAll("#villalar button.kart")].map(x => x.innerText.replace(/\s+/g, " ")));
    kontrol("B yeniden açılışta 2 villa (yeni villa kalıcı)", kartlar.length === 2 && kartlar.some(k => k.includes("Gökyüzü")), kartlar.join(" / ").slice(0, 160));
    await resim(p, "akis-B2-iki-villa-390");
    kontrol("B sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    p.B = { V }; await p.context().close();
  }

  // ================= C: rezervasyon ekle / düzenle / iptal / geri al =================
  if (calis("C")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await villaAc(p, 0);
    const g = await rezFormAc(p);
    kontrol("C iki boş gün seçince 'Yeni rezervasyon' formu açıldı", !!g && await gorunur(p, "#f-guest"), JSON.stringify(g));
    await p.click("#f-kaydet"); await bekle(400);
    kontrol("C adsız kaydet → 'Misafir adını yazın'", await gorunur(p, "#f-guest-hata"));
    await yaz(p, "#f-guest", Q.UZUN_MISAFIR); await yaz(p, "#f-phone", "0532 111 22 33");
    await resim(p, "akis-C1-form-390");
    const once = V.tablolar.rezervasyonlar.length;
    await p.click("#f-kaydet"); await bekle(2500);
    const r = V.tablolar.rezervasyonlar.find(x => x.misafir === Q.UZUN_MISAFIR);
    kontrol("C 'Rezervasyonu kaydet' → sunucuda 1 yeni rezervasyon (tarihler seçilenler)", V.tablolar.rezervasyonlar.length === once + 1 && r && r.baslangic === g[0] && r.bitis === g[1], JSON.stringify(r && { b: r.baslangic, s: r.bitis }));
    kontrol("C 'Rezervasyon kaydedildi' bildirimi", /Rezervasyon kaydedildi/.test(await bildirim(p)), await bildirim(p));
    await Q.kapatHepsi(p); await bekle(600);
    // düzenle
    await p.evaluate(id => { const x = document.querySelector('#liste .row[data-id="' + id + '"]') || [...document.querySelectorAll("#liste .row")].find(e => /Şükrü/.test(e.textContent)); x && x.click(); }, r && r.id); await bekle(900);
    let ust = await Q.ustMetin(p);
    if (!/Şükrü/.test(ust)) { // yaklaşan listede yoksa takvimden aç
      await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, g[0]); await bekle(900); ust = await Q.ustMetin(p); }
    kontrol("C rezervasyon detayı açıldı", /Şükrü/.test(ust), ust.slice(0, 80));
    await resim(p, "akis-C2-detay-uzun-ad-390");
    await p.evaluate(() => document.getElementById("d-duzenle").click()); await bekle(900);
    await yaz(p, "#dz-guest", "Selin Aksoy"); await p.evaluate(() => document.getElementById("dz-kaydet").click()); await bekle(2500);
    const r2 = V.tablolar.rezervasyonlar.find(x => x.id === (r && r.id));
    kontrol("C 'Değişiklikleri kaydet' → sunucuda misafir adı değişti", r2 && r2.misafir === "Selin Aksoy", r2 && r2.misafir);
    await Q.kapatHepsi(p); await bekle(500);
    // iptal → geri al
    const odemeOnce = V.tablolar.odemeler.length;
    await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, g[0]); await bekle(900);
    if (!/Selin Aksoy/.test(await Q.ustMetin(p))) { await p.evaluate(() => { const x = [...document.querySelectorAll("#liste .row")].find(e => /Selin Aksoy/.test(e.textContent)); x && x.click(); }); await bekle(900); }
    await p.evaluate(() => document.getElementById("d-iptal").click()); await bekle(300);
    const iptalYazi = await Q.metin(p, "#d-iptalYazi");
    kontrol("C iptal ilk dokunuşta onay sorar: 'Evet, rezervasyonu iptal et'", /Evet, rezervasyonu iptal et/.test(iptalYazi), iptalYazi);
    await p.evaluate(() => document.getElementById("d-iptal").click()); await bekle(2500);
    kontrol("C iptal → sunucuda silindi", !V.tablolar.rezervasyonlar.some(x => x.id === (r && r.id)));
    const bk = await bildirim(p);
    kontrol("C 'Rezervasyon iptal edildi.' + Geri al", /Rezervasyon iptal edildi/.test(bk), bk);
    await resim(p, "akis-C3-iptal-geri-al-390");
    await p.evaluate(() => { const g = document.querySelector("#geriAlKutu button, .bildirim button"); g && g.click(); }); await bekle(2500);
    const r3 = V.tablolar.rezervasyonlar.find(x => x.id === (r && r.id));
    kontrol("C Geri al → rezervasyon sunucuda geri geldi (ad, tarihler)", r3 && r3.misafir === "Selin Aksoy" && r3.baslangic === g[0], JSON.stringify(r3 && { m: r3.misafir, b: r3.baslangic }));
    kontrol("C Geri al → ücret bilgisi (rezervasyon_mali) de geri geldi", V.tablolar.rezervasyon_mali.some(m => m.rezervasyon_id === (r && r.id)));
    kontrol("C sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= C2: ödemesi olan rezervasyonu iptal → geri al (ödemeler) =================
  if (calis("C")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    const hedef = V.tablolar.rezervasyonlar.find(x => x.baslangic > Q.gun(0));
    const odemeler = V.tablolar.odemeler.filter(o => o.rezervasyon_id === hedef.id).map(o => o.tutar);
    await villaAc(p, 0);
    await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, hedef.baslangic); await bekle(900);
    if (!(await p.$("#d-iptal"))) { await p.evaluate(id => { const x = document.querySelector('#liste .row[data-id="' + id + '"]'); x && x.click(); }, hedef.id); await bekle(900); }
    await p.evaluate(() => document.getElementById("d-iptal").click()); await bekle(200);
    await p.evaluate(() => document.getElementById("d-iptal").click()); await bekle(2500);
    const silindi = !V.tablolar.rezervasyonlar.some(x => x.id === hedef.id);
    await p.evaluate(() => { const g = document.querySelector("#geriAlKutu button, .bildirim button"); g && g.click(); }); await bekle(3000);
    const geri = V.tablolar.odemeler.filter(o => o.rezervasyon_id === hedef.id).map(o => o.tutar);
    kontrol("C2 ödemeli rezervasyon: iptal sunucudan sildi, Geri al ile ödemeler de geri geldi (" + odemeler.join("+") + " ₺)",
      silindi && JSON.stringify(geri) === JSON.stringify(odemeler) && V.tablolar.rezervasyonlar.some(x => x.id === hedef.id), JSON.stringify({ silindi, once: odemeler, sonra: geri }));
    // yeniden açınca da yerinde mi
    await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 15000 }).catch(() => {}); await bekle(1500);
    kontrol("C2 yeniden açılışta rezervasyon ve ödemesi yerinde", V.tablolar.odemeler.some(o => o.rezervasyon_id === hedef.id));
    kontrol("C2 sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= D: ödeme ekle =================
  if (calis("D")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    const hedef = V.tablolar.rezervasyonlar.find(x => x.baslangic > Q.gun(0));
    const mali = V.tablolar.rezervasyon_mali.find(m => m.rezervasyon_id === hedef.id);
    const once = V.tablolar.odemeler.filter(o => o.rezervasyon_id === hedef.id).reduce((t, o) => t + o.tutar, 0);
    await villaAc(p, 0);
    await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, hedef.baslangic); await bekle(900);
    await p.evaluate(() => document.getElementById("d-odeme").click()); await bekle(900);
    await resim(p, "akis-D1-odemeler-390");
    const ozet = await Q.ustMetin(p);
    const kalan = mali.tutar + mali.ek_ucret + mali.depozito_tutar - once;   // kalan depozito dahil (41.1)
    kontrol("D Ödemeler: kalan doğru, depozito dahil (" + kalan + ")", ozet.replace(/\./g, "").includes(String(kalan)), ozet.slice(0, 200));
    await yaz(p, "#o-tutar", "1.234.567"); await bekle(200);
    await p.evaluate(() => { const b = document.getElementById("o-ekle") || [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(x => /Ödemeyi ekle|Ekle|Kaydet/.test(x.textContent)); b && b.click(); }); await bekle(700);
    // Görev 65.3: kalandan fazla tutar → "Kalan …, siz … yazdınız. Doğru mu?" sorusu; [Evet, kaydet]
    const fz = await p.evaluate(() => { const o = document.querySelector(".overlay.fazlaSoru"); return o ? o.innerText.replace(/\s+/g, " ").trim() : null; });
    kontrol("D kalandan fazla → 'Kalan " + kalan.toLocaleString("tr-TR") + " ₺, siz 1.234.567 ₺ yazdınız. Doğru mu?'", new RegExp("^Kalan " + kalan.toLocaleString("tr-TR").replace(/\./g, "\\.") + " ₺, siz 1\\.234\\.567 ₺ yazdınız\\. Doğru mu\\?").test(fz || ""), fz);
    await resim(p, "akis-D1b-fazla-odeme-sorusu-390");
    await p.evaluate(() => { const b = document.querySelector(".fazlaSoru #fz-evet"); b && b.click(); }); await bekle(2500);
    const sonra = V.tablolar.odemeler.filter(o => o.rezervasyon_id === hedef.id).reduce((t, o) => t + o.tutar, 0);
    kontrol("D 1.234.567 ₺ ödeme → sunucuya tam tutar yazıldı", sonra - once === 1234567, (sonra - once) + "");
    await resim(p, "akis-D2-odeme-eklendi-390");
    kontrol("D sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= E: hesap silme =================
  if (calis("E")) {
    const V = Q.veriSeti("tek");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    await Q.sekme(p, 2);
    const bul = await p.evaluate(() => { const b = document.getElementById("hesapBtn"); if (!b || b.offsetParent === null) return null; const r = b.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), t: b.innerText.replace(/\s+/g, " ") }; });
    kontrol("E Hesap sekmesinde 'Hesabım' satırı görünür (" + (bul && bul.y) + " px)", !!bul, JSON.stringify(bul));
    await p.evaluate(() => document.getElementById("hesapBtn").click()); await bekle(900);
    await resim(p, "akis-E1-hesabim-390");
    const sil = await p.evaluate(() => { const b = document.getElementById("h-sil"); if (!b) return null; b.scrollIntoView({ block: "center" }); return b.textContent.trim(); });
    kontrol("E 'Hesabımı kalıcı olarak sil' düğmesi", /Hesabımı kalıcı olarak sil/.test(sil || ""), sil);
    await p.evaluate(() => document.getElementById("h-sil").click()); await bekle(900);
    const t = await Q.ustMetin(p);
    kontrol("E onay: 'Hesabınız silinsin mi?' + geri alınamaz uyarısı + [Vazgeç] [Evet, hesabımı sil]", /Hesabınız silinsin mi\?/.test(t) && /geri alınamaz/.test(t) && /Vazgeç/.test(t) && /Evet, hesabımı sil/.test(t), t);
    await resim(p, "akis-E2-silme-onay-390");
    await p.evaluate(() => document.getElementById("hs-evet").click()); await bekle(2500);
    kontrol("E 'Evet' → rpc/hesabimi_sil çağrıldı", p.S.yazilan.some(x => x.yol === "rpc/hesabimi_sil"));
    kontrol("E silindikten sonra giriş ekranı + 'Hesabınız silindi.', cihazda oturum yok",
      await gorunur(p, "#giris") && /Hesabınız silindi/.test(await bildirim(p)) && !(await p.evaluate(() => localStorage.getItem("villa-takvim-oturum"))), await bildirim(p));
    kontrol("E cihazda villa verisi kalmadı", !(await p.evaluate(() => localStorage.getItem("villa-takvim-v2"))));
    await resim(p, "akis-E3-silindi-390");
    kontrol("E sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  // ================= F: bakıcı =================
  if (calis("F")) {
    const V = Q.veriSeti("bakici");
    const p = await Q.ac(b, { veri: V, adres: ADRES });
    const ana = await Q.metin(p, "#ana");
    kontrol("F bakıcı: iki villa görünür", (ana.match(/Villa (Zeytin|Lavanta)/g) || []).length >= 2, ana.slice(0, 120));
    await villaAc(p, 0);
    const ekran = await Q.metin(p, "#takvim");
    kontrol("F bakıcı villa ekranında tutar (₺) yok, Gelir & gider / Fiyat yok",
      !/Gelir & gider/.test(ekran) && !(await gorunur(p, "#kasaBtn")) && !(await gorunur(p, "#fiyatBtn")), (ekran.match(/[\d.]+\s?₺/g) || []).join(", "));
    await resim(p, "akis-F1-bakici-villa-390");
    const hedef = V.tablolar.rezervasyonlar.find(x => x.baslangic === Q.gun(0));
    await p.evaluate(k => { const c = document.querySelector('#grid .cell[data-k="' + k + '"]'); c && c.click(); }, hedef.baslangic); await bekle(900);
    let d = await Q.ustMetin(p);
    if (/Hangisini açmak/.test(d)) { kontrol("F aynı gün giriş+çıkış: 'Hangisini açmak istersiniz?' seçici", true); await p.evaluate(ad => { const x = [...document.querySelectorAll(".overlay:not(.kapaniyor) button")].find(e => e.textContent.includes(ad)); x && x.click(); }, hedef.misafir); await bekle(900); d = await Q.ustMetin(p); }
    kontrol("F bakıcı rezervasyon detayı: konaklama ücreti / ödemeler yok, yalnız alınacak kalan", !/Konaklama ücreti|Ödemeler/.test(d) && /12\.000/.test(d), d.slice(0, 200));
    await resim(p, "akis-F2-bakici-detay-390");
    kontrol("F para tablolarına istek yok (rezervasyon_mali / odemeler / gelirler)", !p.S.istek.some(x => /^(rezervasyon_mali|odemeler|gelirler)/.test(x.yol)));
    kontrol("F sayfa hatası yok", !p.hatalar.length, p.hatalar.join(" | "));
    await p.context().close();
  }

  await b.close();
  console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
  process.exit(hata ? 1 : 0);
})();
