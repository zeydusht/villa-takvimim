// Görev 64.2 — QA ortamı: uygulama bulut modunda (giriş yapmış kullanıcı), Supabase tamamen sahte ve bellekte.
// Gerçek veritabanına hiçbir istek gitmez (config.js sahte adrese çevrilir; sahte adres dışında yalnız yerel sunucu).
// Sahte sunucu: tablolar (okuma süzgeçleri eq / in / gte / lte / is / not.is), ekleme (merge-duplicates), güncelleme, silme,
// RPC'ler, giriş / kayıt / çıkış, Edge Function'lar. Seçenekler: yavas (ms gecikme), cevrimdisi, hataliTablo.
// Kullanım: const Q = require("./qa-ortam"); const p = await Q.ac(tarayici, { veri: Q.veriSeti("onbes"), boyut: "390", yazi: "cokbuyuk" });
const fs = require("fs"), path = require("path");
const SB = "https://qa-sahte.supabase.co";
const bekle = ms => new Promise(r => setTimeout(r, ms));
const b64 = s => Buffer.from(s).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const jwt = (id, eposta) => "x." + b64(JSON.stringify({ sub: id, email: eposta, exp: Math.floor(Date.now() / 1000) + 3600 * 24 })) + ".y";
const oturum = (id, eposta) => ({ access_token: jwt(id, eposta), refresh_token: "r-" + id, token_type: "bearer", expires_in: 86400, user: { id, email: eposta } });
const BOYUT = { "390": { width: 390, height: 844 }, "375": { width: 375, height: 667 }, "320": { width: 320, height: 640 } };

// ---------- tarih ----------
const gun = n => { const d = new Date(Date.now() + 3 * 36e5); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
let sayac = 0;
const uuid = (on) => { sayac++; const h = (sayac.toString(16) + (on || "a").repeat(12)).slice(0, 12); return "64000000-0000-4000-8000-" + h.padStart(12, "0"); };

// ---------- veri setleri ----------
const KANALLAR = ["dogrudan", "airbnb", "booking", "villasepeti", "vrbo", "tatilbudur", "hometogo"];
const ADLAR = ["Ayşe Demir", "Mehmet Kaya", "Zeynep Çelik", "Hasan Öztürk", "Elif Şahin", "Mustafa Yıldız", "Fatma Aydın", "Ali Arslan",
  "Emine Doğan", "Hüseyin Kılıç", "John Smith", "Anna Müller", "Oğuz Güneş", "Gülşah İnce", "Çağrı Ünal"];
const UZUN_VILLA = "Villa Gökyüzü Çiçekli Bahçeli Şömineli Özel Havuzlu Müstakil Ağaçlı Işıklı Konak";   // 79 karakter
const UZUN_MISAFIR = "Şükrü Çağlayan Öğütçüoğlu-Işıkdemir Gümüşhaneli Ağaoğulları Mühendisoğlu";   // 70 karakter

function bosVeri(o) {
  o = o || {};
  return { kullanici: Object.assign({ id: "64000000-0000-4000-8000-00000000u001", eposta: "qa@ornek.com", sifre: "qa-sifre-64" }, o.kullanici || {}),
    profil: Object.assign({ ad: "QA Kullanıcı", telefon: "05320000000", onay: true, askida: false, yonetici: false, onayci: false }, o.profil || {}),
    tablolar: { villalar: [], villa_erisim: [], rezervasyonlar: [], rezervasyon_mali: [], odemeler: [], giderler: [], gelirler: [], fiyatlar: [],
      villa_fotograflar: [], misafir_notlari: [], teklifler: [], dis_takvimler: [], dis_bloklar: [], cakismalar: [], davetler: [],
      baglanti_talepleri: [], push_abonelik: [], plan_ayarlari: [] },
    rpc: {}, fonk: {} };
}
function villaEkle(V, ad, o) {
  o = o || {};
  const id = uuid("b");
  V.tablolar.villalar.push({ id, ad, renk: o.renk || ["#0B5B57", "#3C4E8C", "#9B2C4A", "#7A4E8C", "#B5651D"][V.tablolar.villalar.length % 5],
    bilgi: Object.assign({ konum: "Kalkan", kurulumGizli: true, kapasite: "8", oda: "4", depozito: "5000", girisSaati: "16:00", cikisSaati: "10:00" }, o.bilgi || {}),
    paylasim: o.paylasim === undefined ? { ad: "villa-" + id.slice(-6), yayin: true, imza: "x" } : o.paylasim, silindi_tarih: null });
  V.tablolar.villa_erisim.push({ villa_id: id, kullanici: V.kullanici.id, rol: o.rol || "sahip" });
  if (o.fiyat !== false) for (let i = -40; i < 200; i++) V.tablolar.fiyatlar.push({ villa_id: id, tarih: gun(i), tutar: o.gecelik || (9000 + (i % 7 === 5 ? 2500 : 0)) });
  return id;
}
function rezEkle(V, villa, bas, gece, o) {
  o = o || {};
  const id = uuid("c"), tutar = o.tutar != null ? o.tutar : gece * 10000;
  V.tablolar.rezervasyonlar.push({ id, villa_id: villa, baslangic: gun(bas), bitis: gun(bas + gece), misafir: o.misafir || ADLAR[(sayac) % ADLAR.length],
    telefon: o.telefon === undefined ? "+90 532 " + String(1000000 + sayac).slice(-7).replace(/(\d{3})(\d{2})(\d{2})/, "$1 $2 $3") : o.telefon,
    kisi: o.kisi || 4, aciklama: o.not || "", renk: "#0B5B57", kod: o.kod || null, kaynak: o.kaynak || KANALLAR[sayac % KANALLAR.length],
    platform_kodu: o.pkod || null, giris_onay: o.girisOnay || null, cikis_onay: o.cikisOnay || null, dis_kontrol: null });
  V.tablolar.rezervasyon_mali.push({ rezervasyon_id: id, villa_id: villa, tutar, ek_ucret: o.ek || 0, ek_ucret_ad: o.ekAd || null,
    depozito_tutar: o.depozito != null ? o.depozito : 5000, depozito_tarih: null, depozito_durum: o.depDurum || null, depozito_kesilen: o.depKesilen || 0, depozito_not: null, depozito_islem_tarih: null });
  const odenen = o.odenen != null ? o.odenen : (bas < 0 ? tutar + (o.ek || 0) : Math.round(tutar * 0.3));
  if (odenen > 0) V.tablolar.odemeler.push({ id: uuid("d"), rezervasyon_id: id, villa_id: villa, tarih: gun(Math.min(bas, 0) - 10), tutar: odenen, aciklama: "Kapora" });
  return id;
}
function veriSeti(ad, o) {
  o = o || {};
  sayac = 0;
  const V = bosVeri(o);
  if (ad === "bos") return V;
  if (ad === "tek") { const v = villaEkle(V, "Villa Zeytin"); rezEkle(V, v, -3, 5); rezEkle(V, v, 4, 3); rezEkle(V, v, 12, 7); return V; }
  if (ad === "onbes") {
    const adlar = ["Villa Zeytin", "Villa Lavanta", "Villa Deniz", "Villa Mavi Ev", "Villa Begonvil", "Villa Çınar", "Villa Kekik", "Villa Defne",
      "Villa Nar", "Villa Badem", "Villa Sedir", "Villa Ilgın", "Villa Su", "Villa Gün Işığı", "Villa Ören"];
    adlar.forEach((a, i) => { const v = villaEkle(V, a); rezEkle(V, v, -2 + (i % 4), 3 + (i % 5)); rezEkle(V, v, 6 + i, 4); if (i % 3 === 0) rezEkle(V, v, 0, 2); });
    return V;
  }
  if (ad === "uc300") {   // 1 villada 300 rezervasyon (geçmiş + gelecek), +2 villa
    const v = villaEkle(V, "Villa Zeytin");
    let g = -620;
    for (let i = 0; i < 300; i++) { const gece = 2 + (i % 4); rezEkle(V, v, g, gece, { kaynak: KANALLAR[i % 7] }); g += gece + (i % 3 === 0 ? 1 : 0); }
    villaEkle(V, "Villa Lavanta"); villaEkle(V, "Villa Deniz");
    return V;
  }
  if (ad === "sinir") {   // aynı gün giriş + çıkış, uzun adlar, büyük tutarlar, teklifler, opsiyonlar, dış takvimler
    const opsiyonlar = [];
    for (let i = 0; i < 10; i++) opsiyonlar.push({ id: "ops-" + i, start: gun(30 + i * 4), end: gun(32 + i * 4), son: gun(i - 2), ad: i === 3 ? UZUN_MISAFIR : ADLAR[i], not: "" });
    const v = villaEkle(V, UZUN_VILLA, { bilgi: { opsiyonlar } });
    rezEkle(V, v, -4, 4, { misafir: UZUN_MISAFIR, tutar: 9999999, ek: 999999, depozito: 999999, odenen: 0 });   // bugün çıkış
    rezEkle(V, v, 0, 3, { misafir: "Ayşe Demir", tutar: 9999999, odenen: 4999999 });   // bugün giriş
    rezEkle(V, v, 5, 30, { misafir: "Çok Uzun Konaklama", tutar: 9999999, ek: 450000, ekAd: "Temizlik + Havlu + Şömine odunu + Havuz ısıtma", not: "Gece geç gelecekler, anahtar kasası kodu kapıda. ".repeat(6) });
    const v2 = villaEkle(V, "Villa Lavanta");
    rezEkle(V, v2, -1, 1, {}); rezEkle(V, v2, 0, 1, {}); rezEkle(V, v2, 1, 1, {});   // art arda tek gece
    for (let i = 0; i < 20; i++) V.tablolar.teklifler.push({ kod: "T" + String(100000 + i), villa_id: v, giris: gun(40 + i * 3), cikis: gun(43 + i * 3), konaklama: 30000 + i * 1000,
      normal: 33000 + i * 1000, depozito: 5000, misafir_ad: i === 2 ? UZUN_MISAFIR : (i % 4 === 0 ? null : ADLAR[i % ADLAR.length]), mesaj: "Merhaba", son_gecerlilik: gun(i - 5),
      durum: ["acik", "acik", "kabul", "iptal"][i % 4], olusturma: new Date(Date.now() - i * 36e5).toISOString(), goruntulenme: i % 3 });
    const kaynaklar = ["airbnb", "booking", "vrbo", "villasepeti", "diger"];
    kaynaklar.forEach((k, i) => V.tablolar.dis_takvimler.push({ id: uuid("e"), villa_id: v, kaynak: k, ad: k === "diger" ? "Tatil Sitesi Uzun Adlı Takvim (iCal)" : null,
      adres: "https://ornek-" + k + ".test/takvim-" + i + ".ics", aktif: true, son_basari: i === 4 ? null : new Date(Date.now() - 6e5).toISOString(),
      son_deneme: new Date(Date.now() - 6e5).toISOString(), son_hata: i === 4 ? "Takvime ulaşılamadı (404)" : null, hata_sayisi: i === 4 ? 6 : 0, olusturma: new Date(Date.now() - i * 864e5).toISOString() }));
    V.tablolar.dis_bloklar.push({ id: uuid("f"), takvim_id: V.tablolar.dis_takvimler[0].id, villa_id: v, baslangic: gun(70), bitis: gun(74), tur: "rez", bagli_rezervasyon: null });
    V.rpc.takvim_durumlari = () => V.tablolar.dis_takvimler.map(t => ({ id: t.id, kaynak: t.kaynak, ad: t.ad, aktif: t.aktif, son_basari: t.son_basari, son_deneme: t.son_deneme, son_hata: t.son_hata, hata_sayisi: t.hata_sayisi }));
    return V;
  }
  if (ad === "bakici") {   // bakıcı: 2 villa, para tabloları kapalı
    const v = villaEkle(V, "Villa Zeytin", { rol: "bakici", fiyat: false });
    const v2 = villaEkle(V, "Villa Lavanta", { rol: "bakici", fiyat: false });
    rezEkle(V, v, 0, 3); rezEkle(V, v, -3, 3); rezEkle(V, v2, 2, 5);
    V.tablolar.rezervasyon_mali = []; V.tablolar.odemeler = [];
    V.rpc.bakici_kalanlar = () => V.tablolar.rezervasyonlar.map(r => ({ rezervasyon_id: r.id, kalan: 12000 }));
    return V;
  }
  throw new Error("veri seti yok: " + ad);
}

// ---------- sahte Supabase ----------
const ATLA = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
function suz(satirlar, sp) {
  let l = satirlar.slice();
  for (const [k, v] of sp.entries()) {
    if (ATLA.has(k)) continue;
    const m = /^(not\.)?(eq|neq|in|gte|lte|gt|lt|is|like|ilike)\.(.*)$/.exec(v); if (!m) continue;
    const [, not, op, deger] = m;
    const f = r => { const x = r[k];
      switch (op) {
        case "eq": return String(x) === deger; case "neq": return String(x) !== deger;
        case "in": return deger.replace(/^\(|\)$/g, "").split(",").map(s => s.replace(/^"|"$/g, "")).includes(String(x));
        case "gte": return x != null && String(x) >= deger; case "lte": return x != null && String(x) <= deger;
        case "gt": return x != null && String(x) > deger; case "lt": return x != null && String(x) < deger;
        case "is": return deger === "null" ? x == null : String(x) === deger;
        default: return true; } };
    l = l.filter(r => not ? !f(r) : f(r));
  }
  const ord = sp.get("order"); if (ord) { const [kol, yon] = ord.split(",")[0].split("."); l.sort((a, b) => (a[kol] > b[kol] ? 1 : a[kol] < b[kol] ? -1 : 0) * (yon === "desc" ? -1 : 1)); }
  return l;
}
const ANAHTAR = { rezervasyon_mali: ["rezervasyon_id"], fiyatlar: ["villa_id", "tarih"], misafir_notlari: ["villa_id", "anahtar"], teklifler: ["kod"], villa_erisim: ["villa_id", "kullanici"] };

function sunucuKur(p, V, o) {
  const S = { istek: [], yazilan: [], V, o };
  const cevap = (r, d, st) => r.fulfill({ status: st || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" },
    body: d == null ? "" : (typeof d === "string" ? d : JSON.stringify(d)) }).catch(() => {});
  return p.route(u => String(u).startsWith(SB), async r => {
    const req = r.request(), m = req.method(), u = new URL(req.url());
    if (m === "OPTIONS") return cevap(r, "", 200);
    if (o.cevrimdisi && o.cevrimdisi()) return r.abort("internetdisconnected").catch(() => {});
    const yavas = typeof o.yavas === "function" ? o.yavas(u) : o.yavas; if (yavas) await bekle(yavas);
    let govde = null; try { govde = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) { govde = req.postData(); }
    const yol = u.pathname.replace(/^\/(rest|auth|functions|storage)\/v1\//, ""), tur = (/^\/(rest|auth|functions|storage)\//.exec(u.pathname) || [])[1];
    S.istek.push({ tur, yol, m, arama: decodeURIComponent(u.search), govde });
    if (tur === "auth") {
      const k = V.kullanici;
      if (yol === "token" && u.searchParams.get("grant_type") === "password") {
        if (!govde || govde.email !== k.eposta || govde.password !== k.sifre) return cevap(r, { error: "invalid_grant", error_description: "Invalid login credentials" }, 400);
        return cevap(r, oturum(k.id, k.eposta)); }
      if (yol === "token") return cevap(r, oturum(k.id, k.eposta));
      if (yol === "signup") { if (o.kayitliEposta && govde.email === o.kayitliEposta) return cevap(r, { msg: "User already registered" }, 422);
        k.eposta = govde.email; k.sifre = govde.password; V.profil = Object.assign(V.profil, { ad: (govde.data || {}).ad || "", onay: false });
        S.kayit = govde; return cevap(r, o.epostaOnayi ? { id: k.id, email: k.eposta } : oturum(k.id, k.eposta)); }
      if (yol === "logout") return cevap(r, "", 204);
      if (yol === "recover") return cevap(r, {});
      if (yol === "user") return cevap(r, { id: k.id, email: k.eposta });
      return cevap(r, {});
    }
    if (tur === "storage") {   // yüklenen dosyalar saklanır; misafir sayfası (g.html) public/... ile okur
      S.depo = S.depo || {};
      const dy = yol.replace(/^object\/(public\/)?/, "");
      if (m === "GET") return dy in S.depo ? cevap(r, S.depo[dy]) : cevap(r, { error: "not_found" }, 404);
      if (m === "DELETE") { delete S.depo[dy]; return cevap(r, {}); }
      S.depo[dy] = req.postData() || ""; return cevap(r, { Key: dy });
    }
    if (tur === "functions") {
      const ad = yol.split("/")[0], f = V.fonk[ad];
      if (f) { const x = await f(govde, u); return cevap(r, x.govde, x.durum); }
      if (ad === "takvim-esitle") return cevap(r, { tamam: true, yeni: 0 });
      return cevap(r, { hata: "Bu işlem şu an yapılamıyor." }, 404);
    }
    // rest
    if (m !== "GET") S.yazilan.push({ m, yol, arama: decodeURIComponent(u.search), govde });
    if (yol.startsWith("rpc/")) {
      const ad = yol.slice(4), f = V.rpc[ad];
      if (o.hataliRpc && o.hataliRpc[ad]) return cevap(r, { message: o.hataliRpc[ad] }, 400);
      if (f) return cevap(r, JSON.stringify(f(govde || {}) ?? null));
      if (ad === "teklif_getir") {   // sunucudaki fonksiyon gibi: kod → teklif + villanın paylaşım adı; iptal görünmez, misafire yalnız ilk ad
        const t = V.tablolar.teklifler.find(x => x.kod === String((govde || {}).p_kod || "").trim().toUpperCase() && x.durum !== "iptal"); if (!t) return cevap(r, []);
        const vv = V.tablolar.villalar.find(x => x.id === t.villa_id) || {};
        return cevap(r, [Object.assign({}, t, { misafir_ad: (t.misafir_ad || "").split(" ")[0], paylasim_ad: vv.paylasim && vv.paylasim.ad })]); }
      const varsayilan = { kilit_al: true, kilit_birak: true, villa_erisimleri: [], bakici_kalanlar: [], bildirim_duzeyi_oku: "hepsi", bildirim_duzeyi_yaz: null,
        abonelik_durumum: [{ durum: "deneme", bitis: gun(20), kaynak: "deneme" }], hesabimi_sil: null, profil_guncelle: null, cihaz_token_kaydet: null, cihaz_token_sil: null,
        son_gorulmeler: [], ical_anahtarim: "qa-anahtar-64", tutma_al: uuid("t"), tutma_birak: null, takvim_durumlari: [], istatistik_ozet: [] };
      return cevap(r, JSON.stringify(ad in varsayilan ? varsayilan[ad] : null));   // metin dönen RPC de JSON (tırnaklı) gelir
    }
    const tablo = yol.split("?")[0];
    if (o.hataliTablo && o.hataliTablo[tablo]) return cevap(r, { message: o.hataliTablo[tablo] }, o.hataliTabloDurum || 500);
    if (tablo === "profiller") {
      if (m === "GET") return cevap(r, [Object.assign({ id: V.kullanici.id, eposta: V.kullanici.eposta }, V.profil)]);
      Object.assign(V.profil, govde || {}); return cevap(r, [V.profil]);
    }
    const T = V.tablolar[tablo];
    if (!T) return cevap(r, { code: "PGRST205", message: "Could not find the table 'public." + tablo + "' in the schema cache" }, 404);
    const sp = u.searchParams, temsil = /return=representation/.test(req.headers()["prefer"] || "");
    if (m === "GET") {
      let l = suz(T, sp);
      if (tablo === "villa_erisim") l = l.filter(x => x.kullanici === V.kullanici.id);
      return cevap(r, l);
    }
    if (m === "POST") {
      const satirlar = Array.isArray(govde) ? govde : [govde], anah = (sp.get("on_conflict") || "").split(",").filter(Boolean);
      const kol = anah.length ? anah : (ANAHTAR[tablo] || ["id"]);
      satirlar.forEach(s => { const i = T.findIndex(x => kol.every(k => x[k] != null && x[k] === s[k]));
        if (i >= 0) T[i] = Object.assign({}, T[i], s); else T.push(Object.assign(tablo === "teklifler" ? { durum: "acik", olusturma: new Date().toISOString() } : {}, s));
        // sunucudaki tetikleyici gibi: yeni villayı ekleyen sahibi olur
        if (tablo === "villalar" && s.id && !V.tablolar.villa_erisim.some(e => e.villa_id === s.id)) V.tablolar.villa_erisim.push({ villa_id: s.id, kullanici: V.kullanici.id, rol: "sahip" }); });
      return cevap(r, temsil ? satirlar : "", temsil ? 201 : 201);
    }
    if (m === "PATCH") { const l = suz(T, sp); l.forEach(x => Object.assign(x, govde)); return cevap(r, temsil ? l : "", temsil ? 200 : 204); }
    if (m === "DELETE") { const l = new Set(suz(T, sp)); V.tablolar[tablo] = T.filter(x => !l.has(x)); return cevap(r, "", 204); }
    return cevap(r, []);
  }).then(() => S);
}

// ---------- sayfa ----------
// o: veri (veriSeti), boyut ("390" | "375" | "320"), yazi (null | "buyuk" | "cokbuyuk"), dil ("en"), oturumsuz, yavas (ms), ios (native sahte),
//    ls (ek localStorage), adres (yol), koyu
async function ac(b, o) {
  o = o || {};
  const V = o.veri || veriSeti("tek");
  const ctx = await b.newContext({ viewport: BOYUT[o.boyut || "390"], deviceScaleFactor: 2, hasTouch: true, isMobile: o.motor !== "webkit" ? undefined : undefined,
    colorScheme: o.koyu ? "dark" : "light", locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  // dış ağ: yalnız yerel sunucu ve sahte Supabase (gerçek veritabanına hiçbir şey gitmez)
  await ctx.route(u => { const s = String(u); return !s.startsWith("http://127.0.0.1") && !s.startsWith(SB) && !s.startsWith("data:") && !s.startsWith("blob:"); }, r => r.abort("blockedbyclient").catch(() => {}));
  await ctx.route(u => /\/config\.js(\?|$)/.test(String(u)), r => r.fulfill({ status: 200, contentType: "text/javascript",
    body: 'window.VILLA_CONFIG={supabaseUrl:"' + SB + '",supabaseKey:"pk-qa",siteUrl:"https://villatakvimim.com",surum:"1.0.0"};' }));
  // kanca: sayfa koduna test kancası (window.__S); degistir (Görev 65): [[aranan, yerine], …] ek kancalar
  if (o.kanca || o.degistir) await ctx.route(u => { const x = new URL(u); return x.hostname === "127.0.0.1" && (x.pathname === "/" || x.pathname.endsWith("/index.html")); }, async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace("  var BELGE={ is:null,", "  window.__S=function(){ return S; }; var BELGE={ is:null,");
    (o.degistir || []).forEach(d => { if (t.indexOf(d[0]) < 0) throw new Error("kanca yeri yok: " + d[0]); t = t.replace(d[0], d[1]); });
    r.fulfill({ response: res, body: t });
  });
  const ses = o.oturumsuz ? null : oturum(V.kullanici.id, V.kullanici.eposta);
  await ctx.addInitScript(a => {
    if (sessionStorage.getItem("qa-kuruldu")) return;
    sessionStorage.setItem("qa-kuruldu", "1");
    try { sessionStorage.setItem("vt-acilis", "1"); } catch (e) {}
    if (a.ses) { localStorage.setItem("villa-takvim-oturum", JSON.stringify(a.ses)); localStorage.setItem("vt-giris-yapildi", "1"); }
    localStorage.setItem("villa-takvim-kurulum", "kuruldu");
    localStorage.setItem("vt-tur", "1"); localStorage.setItem("vt-yazi-soruldu", "1"); localStorage.setItem("vt-hap-ipucu", "1"); localStorage.setItem("vt-sira-ipucu", "1");
    localStorage.setItem("vt-yardim", JSON.stringify({ acik: false, s: 22 })); localStorage.setItem("vt-bildirim-soruldu", JSON.stringify({ n: 2, t: Date.now(), r: 0 }));
    if (a.yazi) localStorage.setItem("vt-yazi", a.yazi);
    if (a.dil) localStorage.setItem("villa-takvim-dil", a.dil);
    Object.keys(a.ls || {}).forEach(k => localStorage.setItem(k, a.ls[k]));
  }, { ses, yazi: o.yazi || null, dil: o.dil || null, ls: o.ls || null });
  if (o.ios) await ctx.addInitScript(() => {
    window.__T = []; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {
      Haptics: { impact: x => { window.__T.push("i:" + x.style); return Promise.resolve(); }, notification: x => { window.__T.push("n:" + x.type); return Promise.resolve(); }, selectionStart: () => Promise.resolve(), selectionChanged: () => Promise.resolve(), selectionEnd: () => Promise.resolve() },
      App: { addListener: () => Promise.resolve({ remove() {} }), getLaunchUrl: () => Promise.resolve(undefined) } } };
  });
  const p = await ctx.newPage();
  p.hatalar = []; p.on("pageerror", e => { if (!/ResizeObserver loop/.test(e.message)) p.hatalar.push(e.message); });
  p.konsol = []; p.on("console", m => { if (m.type() === "error") p.konsol.push(m.text().slice(0, 200)); });
  p.cevrimdisi = false;
  p.S = await sunucuKur(p, V, { yavas: o.yavas, cevrimdisi: () => p.cevrimdisi, hataliTablo: o.hataliTablo, hataliRpc: o.hataliRpc, epostaOnayi: o.epostaOnayi, kayitliEposta: o.kayitliEposta });
  p.V = V;
  await p.goto((o.adres || "http://127.0.0.1:8765/") + (o.yol || ""), { waitUntil: "load" });
  if (o.bekleme !== false) {
    await p.waitForFunction(() => !document.getElementById("acilis"), null, { timeout: 20000 }).catch(() => {});
    await bekle(o.yavas ? 600 : 900);
  }
  return p;
}
async function cevrimdisiYap(p, ac) {
  p.cevrimdisi = ac;
  await p.evaluate(ac => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => !ac }); window.dispatchEvent(new Event(ac ? "offline" : "online")); }, ac);
}

// ---------- denetimler ----------
// ekran denetimi: yatay taşma, ekrandan taşan / kesik yazı, harf harf kırılma (bölünen kelime), dar sütun, üst üste binen dokunulabilir öğe,
// 44 pt'den küçük dokunma alanı, etiketsiz düğme. Yalnız görünen (ekrandaki) öğeler; açık pencere varsa yalnız onun içi.
async function denetle(p) {
  return p.evaluate(() => {
    const W = innerWidth, H = innerHeight, sorun = [];
    if (document.documentElement.scrollWidth > W + 1) sorun.push("yatay taşma: sayfa " + document.documentElement.scrollWidth + " > " + W);
    const gorunur = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
      for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const st = getComputedStyle(x); if (st.display === "none" || st.visibility === "hidden" || +st.opacity === 0) return false; }
      return r.bottom > 0 && r.top < H; };
    const ad = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "")) +
      " «" + (e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 32) + "»";
    const kaydirmaIcinde = e => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if ((s.overflowX === "auto" || s.overflowX === "scroll") && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
    const ovs = [...document.querySelectorAll(".overlay:not(.kapaniyor)")];
    const kok = ovs.length ? ovs[ovs.length - 1] : document;
    const etkin = [...kok.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab], [role=radio]")].filter(gorunur);
    etkin.forEach(e => {
      const r = e.getBoundingClientRect();
      if (!kaydirmaIcinde(e) && (r.right > W + 1 || r.left < -1)) sorun.push("ekrandan taşıyor: " + ad(e));
      const st = getComputedStyle(e);
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && st.overflow !== "visible" && st.overflowX !== "auto") sorun.push("yazısı kesik: " + ad(e));
      const kucuk = (r.height < 43.5 || r.width < 43.5) && !e.closest(".grid,.fyIzgara,.ftIzgara,.takvimIzgara") && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName);
      if (kucuk) { // yakınında boşluk varsa (görünmez dokunma alanı) sayılmaz: ::after ile büyütülmüş olabilir
        const af = getComputedStyle(e, "::after"); const genis = af && af.content !== "none" && af.position === "absolute";
        if (!genis) sorun.push("dokunma alanı küçük (" + Math.round(r.width) + "×" + Math.round(r.height) + "): " + ad(e)); }
      const metin = (e.innerText || "").trim(), etiket = e.getAttribute("aria-label") || e.getAttribute("title") || (e.labels && e.labels[0] && e.labels[0].innerText) || e.getAttribute("placeholder");
      if (!metin && !etiket && !e.getAttribute("aria-labelledby") && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) sorun.push("etiketsiz düğme (ekran okuyucu ad okuyamaz): " + ad(e));
    });
    for (let i = 0; i < etkin.length; i++) for (let j = i + 1; j < etkin.length; j++) {
      const a = etkin[i], c = etkin[j]; if (a.contains(c) || c.contains(a)) continue;
      const r1 = a.getBoundingClientRect(), r2 = c.getBoundingClientRect();
      const ox = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), oy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
      if (ox > 4 && oy > 4) { const sabit = x => { for (let y = x; y; y = y.parentElement) { const s = getComputedStyle(y).position; if (s === "fixed" || s === "sticky") return true; } return false; };
        if (sabit(a) !== sabit(c)) continue; sorun.push("üst üste: " + ad(a) + " ↔ " + ad(c)); }
    }
    // yazı: bölünen kelime ve dar sütun (Görev 42 kuralları), ekrandan taşan yazı
    const yaziOgeleri = [...kok.querySelectorAll("h1,h2,h3,p,span,div,button,a,label,li,td,th")].filter(e => {
      if (!gorunur(e)) return false; for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim().length > 1) return true; return false; });
    yaziOgeleri.forEach(e => {
      if (e.closest(".dtLink,.lsLink,.tlLink,code,#hesapAd,.grid,.fyIzgara")) return;
      const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(" ").replace(/\s+/g, " ").trim();
      const kelimeler = t.split(" ").filter(Boolean); if (!kelimeler.length) return;
      const rng = document.createRange(); let satirlar = new Map();
      e.childNodes.forEach(n => { if (n.nodeType !== 3) return; rng.selectNodeContents(n); [...rng.getClientRects()].forEach(q => { if (q.width < 1) return; const y = Math.round(q.top); satirlar.set(y, Math.max(satirlar.get(y) || 0, q.width)); }); });
      const s = [...satirlar.keys()].length, fs = parseFloat(getComputedStyle(e).fontSize) || 16;
      const ws = getComputedStyle(e).whiteSpace;
      if (s > kelimeler.length && ws !== "nowrap" && !/@|https?:|\//.test(t)) sorun.push("kelime bölünmüş (" + s + " satır / " + kelimeler.length + " kelime): " + ad(e));
      const enUzun = Math.max(...kelimeler.map(k => k.length));
      if (s >= 3 && enUzun > 5) { const gen = [...satirlar.values()]; if (gen.slice(0, -1).some(g => g < 3 * fs)) sorun.push("dar sütun (harf harf): " + ad(e)); }
      const r = e.getBoundingClientRect(); if (!kaydirmaIcinde(e) && (r.right > W + 1) && getComputedStyle(e).overflow === "visible") sorun.push("yazı ekrandan taşıyor: " + ad(e));
    });
    // kontrast (WCAG AA): yazı rengi ↔ ilk düz zemin rengi; normal yazı 4.5:1, büyük yazı (≥ 24 px ya da ≥ 18.66 px kalın) 3:1.
    // Zemin resim / degrade ise ya da yarı saydam katman varsa ölçülmez (yanlış alarm olmasın). Devre dışı düğmeler sayılmaz.
    const renk = c => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
    const isik = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const zemin = e => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage && s.backgroundImage !== "none") return null;
      const b = renk(s.backgroundColor); if (b && b[3] >= 0.99) return b; if (b && b[3] > 0.05) return null; } return [255, 255, 255, 1]; };
    yaziOgeleri.forEach(e => {
      if (e.closest(".grid,.fyIzgara,[disabled],[aria-disabled=true],.gecmis,.disAy") || e.matches(":disabled")) return;
      const s = getComputedStyle(e), y = renk(s.color); if (!y || y[3] < 0.99 || +s.opacity < 1) return;
      let saydam = false; for (let x = e; x; x = x.parentElement) if (+getComputedStyle(x).opacity < 1) { saydam = true; break; } if (saydam) return;
      const z = zemin(e); if (!z) return;
      const L1 = isik(y), L2 = isik(z), oran = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const px = parseFloat(s.fontSize), buyuk = px >= 24 || (px >= 18.66 && +s.fontWeight >= 600);
      if (oran < (buyuk ? 3 : 4.5)) sorun.push("düşük kontrast " + oran.toFixed(2) + ":1 (" + s.color + " / rgb(" + z.slice(0, 3).join(", ") + "), " + Math.round(px) + " px): " + ad(e));
    });
    return [...new Set(sorun)];
  });
}
// İngilizce: görünen yazılarda Türkçe kalan (çevrilmemiş) metin
async function turkceKalan(p) {
  return p.evaluate(() => {
    const H = innerHeight, l = [];
    const ovs = [...document.querySelectorAll(".overlay:not(.kapaniyor)")]; const kok = ovs.length ? ovs[ovs.length - 1] : document.body;
    const w = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT);
    const TR = /[çğıöşüÇĞİÖŞÜ]|\b(ve|bir|için|ile|gün|gece|misafir|villa(lar)?ı|rezervasyon|kaydet|vazgeç|kapat|ekle|sil|tamam|giriş|çıkış|ödeme|tutar|kalan|bugün|yarın|teklif|fiyat|hesap|ayarlar|yardım|takvim)\b/i;
    const ISTISNA = /^(Villa [A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ ]*|₺|TL|[\d.,\s₺%+−–-]+)$/;
    let n; while ((n = w.nextNode())) {
      const t = n.textContent.replace(/\s+/g, " ").trim(); if (t.length < 2) continue;
      const e = n.parentElement; if (!e || e.closest("script,style,.bkYazi[data-ham],#hesapAd,.vbAd,.kad,.rkAd,.misAd,.bgVillaAd,[data-ceviri=yok],[translate=no]")) continue;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.bottom < 0 || r.top > H * 3) continue;
      let gizli = false; for (let x = e; x && x !== document.body; x = x.parentElement) { const st = getComputedStyle(x); if (st.display === "none" || st.visibility === "hidden") { gizli = true; break; } }
      if (gizli || ISTISNA.test(t)) continue;
      if (TR.test(t)) l.push(t.slice(0, 90));
    }
    return [...new Set(l)];
  });
}
// kaydırma akıcılığı: liste baştan sona kaydırılırken kare süreleri (rAF). Uzun kare (> 34 ms) oranı ve ortalama FPS.
async function kaydirmaOlc(p, sec) {
  return p.evaluate(async sec => {
    const k = sec ? document.querySelector(sec) : document.scrollingElement; if (!k) return null;
    const kareler = []; let son = performance.now(), dur = false;
    const say = t => { kareler.push(t - son); son = t; if (!dur) requestAnimationFrame(say); }; requestAnimationFrame(say);
    const H = k.scrollHeight - k.clientHeight; const adim = Math.max(30, H / 90);
    for (let y = 0; y <= H; y += adim) { k.scrollTop = y; await new Promise(r => requestAnimationFrame(r)); }
    dur = true; await new Promise(r => setTimeout(r, 50)); k.scrollTop = 0;
    const g = kareler.slice(2); const ort = g.reduce((a, b) => a + b, 0) / Math.max(1, g.length);
    return { kare: g.length, fps: Math.round(1000 / ort), uzun: g.filter(x => x > 34).length, yukseklik: Math.round(H) };
  }, sec);
}
const sekme = async (p, i) => { await p.evaluate(i => { const t = [...document.querySelectorAll("#sekmeler button")]; t[i] && t[i].click(); }, i); await bekle(700); };
const kapatUst = async p => p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); if (!o) return false; const x = o.querySelector(".x"); if (x) x.click(); else o.click(); return true; });
const kapatHepsi = async p => { for (let i = 0; i < 6; i++) { if (!(await kapatUst(p))) break; await bekle(500); } };
const metin = (p, sec) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; }, sec);
const tikla = (p, sec) => p.evaluate(s => { const e = typeof s === "string" ? document.querySelector(s) : null; if (!e) throw new Error("yok: " + s); e.click(); }, sec);
const ustMetin = p => p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor)")].pop(); return o ? o.innerText.replace(/\s+/g, " ").trim() : ""; });

module.exports = { SB, ac, veriSeti, bosVeri, villaEkle, rezEkle, gun, uuid, denetle, turkceKalan, kaydirmaOlc, sekme, kapatUst, kapatHepsi, metin, tikla, ustMetin, cevrimdisiYap, bekle,
  UZUN_VILLA, UZUN_MISAFIR, BOYUT };
