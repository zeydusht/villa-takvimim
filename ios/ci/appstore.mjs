// Görev 66.2 — App Store yönetimi (1.0.0): durum / hazirla — App Store Connect API ile, tarayıcısız. İncelemeye GÖNDERMEZ.
// Anahtar yalnız GitHub Secrets'tan (asc.mjs). Repo herkese açık: günlüğe kişisel bilgi (telefon, e-posta, şifre) YAZILMAZ;
// alanlar için yalnız "dolu / BOŞ" yazılır.
//   durum   : 1.0.0 sürümü ve durumu, mağaza alanları dolu mu, bağlı build, incelemeye göndermeye engel kalanlar,
//             API'nin yazamadığı (elle yapılacak) alanlar
//   hazirla : sürüm + telif, TR / en-US metinleri (docs/APPSTORE.md'den aynen), kategori, yaş derecelendirmesi, içerik hakları,
//             ücretsiz fiyat, bütün ülkeler (+ yeni bölgeler), inceleme bilgileri, ekran görüntüleri (6,9"), build
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { asc, hepsi, q, hata } from "./asc.mjs";

const MOD = (process.env.MOD || "durum").trim();
const BUNDLE = "com.zeydtekin.villatakvim";
const SURUM = "1.0.0";
const ISTENEN = (process.env.BUILD || "").trim();     // boşsa 1.0.0'ın en yeni geçerli build'i
const TELIF = "2026 Zeyd Tekin";
const URL_GIZLILIK = "https://villatakvimim.com/gizlilik";
const URL_DESTEK = "https://villatakvimim.com/kosullar";
const URL_SITE = "https://villatakvimim.com";
const EPOSTA = "destek@villatakvimim.com";
const KATEGORI = { primaryCategory: "BUSINESS", secondaryCategory: "PRODUCTIVITY" };
const EKRAN_TURU = "APP_IPHONE_67";     // App Store Connect'teki 6,9" iPhone seti (1320 × 2868) API'de bu adla geçer
const DILLER = { tr: "tr", "en-US": "en" };   // App Store dili → ekran dosyası öneki

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EKRAN_KLASOR = path.join(KOK, "docs/appstore-ekranlar");

// İnceleme notu: testflight.mjs'deki NOT ile aynı metin (oradan okunur, iki yerde ayrı ayrı tutulmasın)
function incelemeNotu() {
  const t = fs.readFileSync(path.join(KOK, "ios/ci/testflight.mjs"), "utf8");
  const m = /const NOT = \[([\s\S]*?)\]\.join\("\\n\\n"\);/.exec(t);
  if (!m) hata("testflight.mjs içinde NOT metni bulunamadı.");
  // dizi elemanları düz JS dizgileri (yalnız \" kaçışı); JSON olarak çözülür
  const parca = [...m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x => JSON.parse('"' + x[1] + '"'));
  if (!parca.length) hata("NOT metni boş.");
  return parca.join("\n\n");
}

// ---------- docs/APPSTORE.md'den metinler (aynen) ----------
function metinler() {
  const md = fs.readFileSync(path.join(KOK, "docs/APPSTORE.md"), "utf8").replace(/\r\n/g, "\n");
  const bolum = (bas, son) => { const a = md.indexOf(bas), b = md.indexOf(son, a + 1); if (a < 0 || b < 0) hata("APPSTORE.md bölümü yok: " + bas); return md.slice(a, b); };
  const alan = (b, etiket) => {
    const satirlar = b.split("\n");
    const i = satirlar.findIndex(s => s.startsWith("**" + etiket + "**"));
    if (i < 0) hata("APPSTORE.md alanı yok: " + etiket);
    let j = i + 1; while (j < satirlar.length && !satirlar[j].trim()) j++;
    if (satirlar[j].startsWith("```")) {
      const k = satirlar.indexOf("```", j + 1);
      return satirlar.slice(j + 1, k).join("\n").trim();
    }
    return satirlar[j].trim().replace(/^`|`$/g, "");
  };
  const tr = bolum("## Türkçe", "## English"), en = bolum("## English", "## Adresler");
  const m = {
    tr: { ad: alan(tr, "Uygulama adı"), alt: alan(tr, "Alt başlık"), tanitim: alan(tr, "Tanıtım metni"), aciklama: alan(tr, "Açıklama"), anahtar: alan(tr, "Anahtar kelimeler") },
    "en-US": { ad: alan(en, "App name"), alt: alan(en, "Subtitle"), tanitim: alan(en, "Promotional text"), aciklama: alan(en, "Description"), anahtar: alan(en, "Keywords") },
  };
  for (const [d, x] of Object.entries(m)) {
    const sinir = { ad: 30, alt: 30, tanitim: 170, aciklama: 4000, anahtar: 100 };
    for (const [k, s] of Object.entries(sinir)) if (!x[k] || [...x[k]].length > s) hata(`APPSTORE.md ${d} ${k}: boş ya da ${s} karakterden uzun`);
  }
  return m;
}

const dolu = x => (x === null || x === undefined || x === "" ? "BOŞ" : "dolu");
const eh = b => (b ? "evet" : "HAYIR");
let UYARI = 0;
const uyar = m => { UYARI++; console.log("::warning::" + m); };
async function adim(ad, f) { try { await f(); } catch (e) { uyar(ad + ": " + e.message); } }

// ---------- okuma ----------
async function uygulama() {
  const j = await asc("/v1/apps?" + q({ "filter[bundleId]": BUNDLE, limit: 1 }));
  if (!j.data || !j.data.length) hata("Uygulama bulunamadı: " + BUNDLE);
  return j.data[0];
}
const DUZENLENIR = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY", "WAITING_FOR_REVIEW", "IN_REVIEW"];
async function surumler(appId) {
  return (await hepsi("/v1/apps/" + appId + "/appStoreVersions?" + q({ "filter[platform]": "IOS", limit: 50 }))).data;
}
const durumu = v => v.attributes.appVersionState || v.attributes.appStoreState;
async function surumBul(appId) {
  const l = await surumler(appId);
  return l.find(v => v.attributes.versionString === SURUM) || null;
}
async function appInfoBul(appId) {
  const l = (await hepsi("/v1/apps/" + appId + "/appInfos?limit=10")).data;
  const yayinda = ["READY_FOR_SALE", "READY_FOR_DISTRIBUTION", "REPLACED_WITH_NEW_INFO"];
  return l.find(i => !yayinda.includes(i.attributes.state || i.attributes.appStoreState)) || l[0];
}
async function buildBul(appId) {
  const f = { "filter[app]": appId, sort: "-uploadedDate", limit: 20, "filter[preReleaseVersion.version]": SURUM, include: "preReleaseVersion" };
  if (ISTENEN) f["filter[version]"] = ISTENEN;
  const l = (await asc("/v1/builds?" + q(f))).data || [];
  return ISTENEN ? l[0] : l.find(b => b.attributes.processingState === "VALID" && !b.attributes.expired);
}
async function iliski(yol) { try { return (await asc(yol)).data; } catch (e) { if (e.durum === 404) return null; throw e; } }

// yaş derecelendirmesi: hepsi yok / hayır (docs/APPSTORE.md)
const YAS_SECIM = ["alcoholTobaccoOrDrugUseOrReferences", "contests", "gamblingSimulated", "gunsOrOtherWeapons", "horrorOrFearThemes",
  "matureOrSuggestiveThemes", "medicalOrTreatmentInformation", "profanityOrCrudeHumor", "sexualContentGraphicAndNudity", "sexualContentOrNudity",
  "violenceCartoonOrFantasy", "violenceRealistic", "violenceRealisticProlongedGraphicOrSadistic"];
const YAS_EVETHAYIR = ["advertising", "ageAssurance", "gambling", "healthOrWellnessTopics", "lootBox", "messagingAndChat", "parentalControls",
  "unrestrictedWebAccess", "userGeneratedContent"];
const YAS_ESKI = ["alcoholTobaccoOrDrugUseOrReferences", "contests", "gamblingSimulated", "horrorOrFearThemes", "matureOrSuggestiveThemes",
  "medicalOrTreatmentInformation", "profanityOrCrudeHumor", "sexualContentGraphicAndNudity", "sexualContentOrNudity", "violenceCartoonOrFantasy",
  "violenceRealistic", "violenceRealisticProlongedGraphicOrSadistic", "gambling", "unrestrictedWebAccess"];

// ---------- durum ----------
async function durum() {
  const engel = [];
  const app = await uygulama();
  console.log("Uygulama:", app.attributes.name, "·", app.id, "· ana dil", app.attributes.primaryLocale);
  console.log("\nApp Store sürümleri (iOS):");
  const tum = await surumler(app.id);
  for (const v of tum) console.log(`  ${v.attributes.versionString} · ${durumu(v)} · telif ${dolu(v.attributes.copyright)}`);
  if (!tum.length) console.log("  yok");
  const v = tum.find(x => x.attributes.versionString === SURUM);
  if (!v) { engel.push(SURUM + " sürümü yok (hazirla oluşturur)"); }

  // uygulama bilgileri (ad, alt başlık, gizlilik, kategori, yaş)
  const info = await appInfoBul(app.id);
  console.log("\nUygulama bilgileri (dil · ad · alt başlık · gizlilik adresi):");
  const iloc = (await hepsi("/v1/appInfos/" + info.id + "/appInfoLocalizations?limit=50")).data;
  for (const d of Object.keys(DILLER)) {
    const l = iloc.find(x => x.attributes.locale === d);
    if (!l) { console.log(`  ${d} · YOK`); engel.push(d + " uygulama bilgisi (ad / alt başlık / gizlilik) yok"); continue; }
    const a = l.attributes;
    console.log(`  ${d} · ${dolu(a.name)} · ${dolu(a.subtitle)} · ${dolu(a.privacyPolicyUrl)}`);
    if (!a.name) engel.push(d + " ad boş");
    if (!a.privacyPolicyUrl) engel.push(d + " gizlilik adresi boş");
  }
  const birincil = await iliski("/v1/appInfos/" + info.id + "/primaryCategory");
  const ikincil = await iliski("/v1/appInfos/" + info.id + "/secondaryCategory");
  console.log(`\nKategori: birincil ${birincil ? birincil.id : "BOŞ"} · ikincil ${ikincil ? ikincil.id : "BOŞ"}`);
  if (!birincil) engel.push("birincil kategori boş");

  const yas = await iliski("/v1/appInfos/" + info.id + "/ageRatingDeclaration");
  const ya = (yas && yas.attributes) || {};
  const yasBos = [...YAS_SECIM, ...YAS_EVETHAYIR].filter(k => k in ya && (ya[k] === null || ya[k] === undefined));
  console.log(`Yaş derecelendirmesi: ${yas ? (yasBos.length ? "eksik (" + yasBos.length + " soru boş)" : "dolu") : "BOŞ"} · mağaza yaşı ${info.attributes.appStoreAgeRating || "?"}`);
  if (!yas || yasBos.length) engel.push("yaş derecelendirmesi eksik");

  console.log(`İçerik hakları: ${app.attributes.contentRightsDeclaration || "BOŞ"}`);
  if (!app.attributes.contentRightsDeclaration) engel.push("içerik hakları beyanı boş");

  // fiyat
  let fiyat = "BOŞ";
  const ps = await iliski("/v1/apps/" + app.id + "/appPriceSchedule");
  if (ps) {
    const mp = await asc("/v1/appPriceSchedules/" + ps.id + "/manualPrices?" + q({ include: "appPricePoint", limit: 50 }));
    const nokta = (mp.included || []).filter(x => x.type === "appPricePoints");
    if (nokta.length) fiyat = nokta.every(x => +x.attributes.customerPrice === 0) ? "ücretsiz" : "ücretli";
  }
  console.log("Fiyat:", fiyat);
  if (fiyat === "BOŞ") engel.push("fiyat seçilmemiş");

  // satış bölgeleri
  const av = await iliski("/v1/apps/" + app.id + "/appAvailabilityV2");
  if (av) {
    const ta = (await hepsi("/v2/appAvailabilities/" + av.id + "/territoryAvailabilities?limit=200")).data;
    const acik = ta.filter(t => t.attributes.available).length;
    console.log(`Satış bölgeleri: ${acik} / ${ta.length} açık · yeni bölgeler otomatik ${eh(av.attributes.availableInNewTerritories)}`);
    if (!acik) engel.push("hiçbir ülkede satışa açık değil");
    if (acik < ta.length) engel.push(`bütün ülkeler açık değil (${acik} / ${ta.length})`);
    if (!av.attributes.availableInNewTerritories) engel.push("yeni bölgeler otomatik açık değil");
  } else { console.log("Satış bölgeleri: BOŞ"); engel.push("satış bölgeleri seçilmemiş"); }

  if (v) {
    // sürüm metinleri
    console.log(`\nSürüm ${SURUM} · durum ${durumu(v)} · telif ${dolu(v.attributes.copyright)}`);
    if (!v.attributes.copyright) engel.push("telif boş");
    const vloc = (await hepsi("/v1/appStoreVersions/" + v.id + "/appStoreVersionLocalizations?limit=50")).data;
    console.log("Sürüm metinleri (dil · açıklama · anahtar kelimeler · tanıtım · destek · pazarlama · ekran görüntüsü 6,9\"):");
    for (const d of Object.keys(DILLER)) {
      const l = vloc.find(x => x.attributes.locale === d);
      if (!l) { console.log(`  ${d} · YOK`); engel.push(d + " sürüm metni yok"); continue; }
      const a = l.attributes;
      const setler = (await hepsi("/v1/appStoreVersionLocalizations/" + l.id + "/appScreenshotSets?limit=50")).data;
      let ekran = "0";
      const s = setler.find(x => x.attributes.screenshotDisplayType === EKRAN_TURU);
      if (s) {
        const g = (await hepsi("/v1/appScreenshotSets/" + s.id + "/appScreenshots?limit=50")).data;
        const tamam = g.filter(x => x.attributes.assetDeliveryState && x.attributes.assetDeliveryState.state === "COMPLETE").length;
        ekran = g.length + (tamam < g.length ? " (" + tamam + " işlendi)" : "");
        if (!tamam) engel.push(d + " 6,9\" ekran görüntüsü yok");
      } else engel.push(d + " 6,9\" ekran görüntüsü yok");
      const diger = setler.filter(x => x.attributes.screenshotDisplayType !== EKRAN_TURU).map(x => x.attributes.screenshotDisplayType);
      console.log(`  ${d} · ${dolu(a.description)} · ${dolu(a.keywords)} · ${dolu(a.promotionalText)} · ${dolu(a.supportUrl)} · ${dolu(a.marketingUrl)} · ${ekran}` +
        (diger.length ? " · başka setler: " + diger.join(", ") : ""));
      if (!a.description) engel.push(d + " açıklama boş");
      if (!a.keywords) engel.push(d + " anahtar kelimeler boş");
      if (!a.supportUrl) engel.push(d + " destek adresi boş");
    }
    // build
    const b = await iliski("/v1/appStoreVersions/" + v.id + "/build");
    console.log(`\nBağlı build: ${b ? b.attributes.version + " · " + b.attributes.processingState + " · şifreleme beyanı " + b.attributes.usesNonExemptEncryption : "YOK"}`);
    if (!b) engel.push("sürüme build bağlı değil");
    // inceleme bilgileri
    const rd = await iliski("/v1/appStoreVersions/" + v.id + "/appStoreReviewDetail");
    if (rd) {
      const a = rd.attributes;
      console.log("İnceleme bilgileri: ad", dolu(a.contactFirstName), "· soyad", dolu(a.contactLastName), "· telefon", dolu(a.contactPhone),
        "· e-posta", dolu(a.contactEmail), "· giriş gerekli", a.demoAccountRequired,
        ...(a.demoAccountRequired ? ["· demo e-posta", dolu(a.demoAccountName), "· demo şifre", dolu(a.demoAccountPassword)] : []), "· not", dolu(a.notes));
      for (const [k, ad] of [["contactFirstName", "ad"], ["contactLastName", "soyad"], ["contactPhone", "telefon"], ["contactEmail", "e-posta"]])
        if (!a[k]) engel.push("inceleme iletişim " + ad + " boş");
      if (a.demoAccountRequired && (!a.demoAccountName || !a.demoAccountPassword)) engel.push("giriş gerekli ama demo hesap bilgisi boş");
    } else { console.log("İnceleme bilgileri: BOŞ"); engel.push("inceleme bilgileri boş"); }
  }

  console.log("\nİncelemeye göndermeye engel (API'nin gördüğü):");
  if (engel.length) engel.forEach(e => console.log("  - " + e)); else console.log("  yok");

  console.log("\nAPI'nin yazamadığı / okuyamadığı, App Store Connect'te elle yapılacaklar:");
  console.log("  - Uygulama Gizliliği (App Privacy) etiketleri: docs/APPSTORE.md 'App Privacy' tablosu; sonra 'Yayınla' (Publish). API okuyamıyor.");
  console.log("  - AB Dijital Hizmetler Yasası tacir beyanı: 'tacir değil' (Zeyd verir). API okuyamıyor: verildi / verilmedi bilinmiyor.");
  console.log("  - Gönderim: bu iş akışı incelemeye göndermez (ayrı görev, Zeyd'in onayıyla).");
}

// ---------- hazirla ----------
async function surumHazirla(app) {
  let v = await surumBul(app.id);
  if (!v) {
    const tum = await surumler(app.id);
    const duz = tum.find(x => DUZENLENIR.includes(durumu(x)));
    if (duz) {   // App Store Connect uygulama açılınca boş bir sürüm (ör. 1.0) oluşturur: adını 1.0.0 yap
      v = (await asc("/v1/appStoreVersions/" + duz.id, { method: "PATCH", govde: { data: { type: "appStoreVersions", id: duz.id,
        attributes: { versionString: SURUM, copyright: TELIF } } } })).data;
      console.log(`Sürüm ${duz.attributes.versionString} → ${SURUM} yapıldı.`);
    } else {
      v = (await asc("/v1/appStoreVersions", { method: "POST", govde: { data: { type: "appStoreVersions",
        attributes: { platform: "IOS", versionString: SURUM, copyright: TELIF },
        relationships: { app: { data: { type: "apps", id: app.id } } } } } })).data;
      console.log(`Sürüm ${SURUM} oluşturuldu.`);
    }
  }
  if (v.attributes.copyright !== TELIF)
    await asc("/v1/appStoreVersions/" + v.id, { method: "PATCH", govde: { data: { type: "appStoreVersions", id: v.id, attributes: { copyright: TELIF } } } });
  console.log("Telif yazıldı.");
  return v;
}

async function bilgiYaz(app, M) {
  const info = await appInfoBul(app.id);
  const var_ = Object.fromEntries((await hepsi("/v1/appInfos/" + info.id + "/appInfoLocalizations?limit=50")).data.map(l => [l.attributes.locale, l.id]));
  for (const d of Object.keys(DILLER)) {
    await adim("Uygulama bilgisi " + d, async () => {
      const at = { name: M[d].ad, subtitle: M[d].alt, privacyPolicyUrl: URL_GIZLILIK };
      if (var_[d]) await asc("/v1/appInfoLocalizations/" + var_[d], { method: "PATCH", govde: { data: { type: "appInfoLocalizations", id: var_[d], attributes: at } } });
      else await asc("/v1/appInfoLocalizations", { method: "POST", govde: { data: { type: "appInfoLocalizations", attributes: { locale: d, ...at },
        relationships: { appInfo: { data: { type: "appInfos", id: info.id } } } } } });
      console.log("Ad, alt başlık, gizlilik adresi yazıldı:", d);
    });
  }
  await adim("Kategori", async () => {
    const rel = {};
    for (const [k, id] of Object.entries(KATEGORI)) rel[k] = { data: { type: "appCategories", id } };
    await asc("/v1/appInfos/" + info.id, { method: "PATCH", govde: { data: { type: "appInfos", id: info.id, relationships: rel } } });
    console.log("Kategori: Business / Productivity.");
  });
  await adim("Yaş derecelendirmesi", async () => {
    const yas = await iliski("/v1/appInfos/" + info.id + "/ageRatingDeclaration");
    if (!yas) throw new Error("yaş beyanı kaydı yok");
    const var2 = yas.attributes || {};
    const varMi = k => !Object.keys(var2).length || k in var2;
    const at = {};
    for (const k of YAS_SECIM) if (varMi(k)) at[k] = "NONE";
    for (const k of YAS_EVETHAYIR) if (varMi(k)) at[k] = false;
    for (const k of ["ageRatingOverride", "ageRatingOverrideV2", "koreaAgeRatingOverride"]) if (k in var2) at[k] = "NONE";
    const yaz = a => asc("/v1/ageRatingDeclarations/" + yas.id, { method: "PATCH", govde: { data: { type: "ageRatingDeclarations", id: yas.id, attributes: a } } });
    try { await yaz(at); }
    catch (e) {   // API sürümü bazı yeni soruları tanımıyorsa eski soru setiyle yaz
      const eski = {}; for (const k of YAS_ESKI) eski[k] = YAS_EVETHAYIR.includes(k) ? false : "NONE";
      console.log("  (yeni soru setiyle yazılamadı, eski setle deneniyor: " + e.message.slice(0, 160) + ")");
      await yaz(eski);
    }
    console.log("Yaş derecelendirmesi: hepsi yok / hayır.");
  });
}

async function icerikHaklari(app) {
  await asc("/v1/apps/" + app.id, { method: "PATCH", govde: { data: { type: "apps", id: app.id, attributes: { contentRightsDeclaration: "DOES_NOT_USE_THIRD_PARTY_CONTENT" } } } });
  console.log("İçerik hakları: üçüncü taraf içerik yok.");
}

async function fiyatYaz(app) {
  const pp = await asc("/v1/apps/" + app.id + "/appPricePoints?" + q({ "filter[territory]": "USA", limit: 200 }));
  const bedava = (pp.data || []).find(x => +x.attributes.customerPrice === 0);
  if (!bedava) throw new Error("ücretsiz fiyat noktası bulunamadı");
  await asc("/v1/appPriceSchedules", { method: "POST", govde: {
    data: { type: "appPriceSchedules", relationships: {
      app: { data: { type: "apps", id: app.id } },
      baseTerritory: { data: { type: "territories", id: "USA" } },
      manualPrices: { data: [{ type: "appPrices", id: "${fiyat-0}" }] } } },
    included: [{ type: "appPrices", id: "${fiyat-0}", attributes: { startDate: null },
      relationships: { appPricePoint: { data: { type: "appPricePoints", id: bedava.id } } } }] } });
  console.log("Fiyat: ücretsiz.");
}

async function bolgeYaz(app) {
  const av = await iliski("/v1/apps/" + app.id + "/appAvailabilityV2");
  if (!av) {
    const ulkeler = (await hepsi("/v1/territories?limit=200")).data;
    await asc("/v2/appAvailabilities", { method: "POST", govde: {
      data: { type: "appAvailabilities", attributes: { availableInNewTerritories: true }, relationships: {
        app: { data: { type: "apps", id: app.id } },
        territoryAvailabilities: { data: ulkeler.map(u => ({ type: "territoryAvailabilities", id: "${ta-" + u.id + "}" })) } } },
      included: ulkeler.map(u => ({ type: "territoryAvailabilities", id: "${ta-" + u.id + "}", attributes: { available: true, releaseDate: null, preOrderEnabled: false },
        relationships: { territory: { data: { type: "territories", id: u.id } } } })) } });
    console.log(`Satış bölgeleri: ${ulkeler.length} ülke ve bölge açık, yeni bölgeler otomatik.`);
    return;
  }
  const ta = (await hepsi("/v2/appAvailabilities/" + av.id + "/territoryAvailabilities?limit=200")).data;
  let n = 0;
  for (const t of ta.filter(t => !t.attributes.available)) {
    await asc("/v1/territoryAvailabilities/" + t.id, { method: "PATCH", govde: { data: { type: "territoryAvailabilities", id: t.id, attributes: { available: true } } } });
    n++;
  }
  console.log(`Satış bölgeleri: ${ta.length} bölge, ${n} tanesi yeni açıldı.`);
  if (!av.attributes.availableInNewTerritories)
    uyar("'Yeni bölgeler otomatik açık' API ile sonradan değiştirilemedi: App Store Connect → Fiyatlandırma ve Bulunurluk → Uygulama Bulunurluğu'ndan işaretlenmeli.");
}

async function incelemeYaz(v) {
  const tel = (process.env.ILETISIM_TEL || "").trim();
  const ep = (process.env.INCELEME_EPOSTA || "").trim(), sf = (process.env.INCELEME_SIFRE || "").trim();
  const giris = !!(ep && sf);
  const at = { contactFirstName: "Zeyd", contactLastName: "Tekin", contactEmail: EPOSTA, notes: incelemeNotu(), demoAccountRequired: giris };
  if (tel) at.contactPhone = tel; else uyar("ILETISIM_TEL gizli anahtarı boş: inceleme telefonu yazılmadı.");
  if (giris) { at.demoAccountName = ep; at.demoAccountPassword = sf; }
  else { at.demoAccountName = ""; at.demoAccountPassword = ""; }
  const rd = await iliski("/v1/appStoreVersions/" + v.id + "/appStoreReviewDetail");
  if (rd) await asc("/v1/appStoreReviewDetails/" + rd.id, { method: "PATCH", govde: { data: { type: "appStoreReviewDetails", id: rd.id, attributes: at } } });
  else await asc("/v1/appStoreReviewDetails", { method: "POST", govde: { data: { type: "appStoreReviewDetails", attributes: at,
    relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: v.id } } } } } });
  console.log("İnceleme bilgileri yazıldı (" + (giris ? "giriş gerekli, demo hesap" : "giriş gerekmez") + ").");
}

async function ekranYukle(locId, d) {
  const onek = DILLER[d];
  const dosyalar = [1, 2, 3, 4, 5, 6].map(i => path.join(EKRAN_KLASOR, onek + "-" + i + ".png"));
  for (const f of dosyalar) if (!fs.existsSync(f)) throw new Error("dosya yok: " + path.basename(f));
  const setler = (await hepsi("/v1/appStoreVersionLocalizations/" + locId + "/appScreenshotSets?limit=50")).data;
  let set = setler.find(x => x.attributes.screenshotDisplayType === EKRAN_TURU);
  if (!set) set = (await asc("/v1/appScreenshotSets", { method: "POST", govde: { data: { type: "appScreenshotSets", attributes: { screenshotDisplayType: EKRAN_TURU },
    relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: locId } } } } } })).data;
  const eski = (await hepsi("/v1/appScreenshotSets/" + set.id + "/appScreenshots?limit=50")).data;
  for (const e of eski) await asc("/v1/appScreenshots/" + e.id, { method: "DELETE" });
  const idler = [];
  for (const f of dosyalar) {
    const veri = fs.readFileSync(f);
    const s = (await asc("/v1/appScreenshots", { method: "POST", govde: { data: { type: "appScreenshots",
      attributes: { fileName: path.basename(f), fileSize: veri.length },
      relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: set.id } } } } } })).data;
    for (const op of s.attributes.uploadOperations || []) {
      const h = Object.fromEntries((op.requestHeaders || []).map(x => [x.name, x.value]));
      const r = await fetch(op.url, { method: op.method, headers: h, body: veri.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(path.basename(f) + " yüklenemedi: " + r.status);
    }
    await asc("/v1/appScreenshots/" + s.id, { method: "PATCH", govde: { data: { type: "appScreenshots", id: s.id,
      attributes: { uploaded: true, sourceFileChecksum: crypto.createHash("md5").update(veri).digest("hex") } } } });
    idler.push(s.id);
  }
  await asc("/v1/appScreenshotSets/" + set.id + "/relationships/appScreenshots", { method: "PATCH",
    govde: { data: idler.map(id => ({ type: "appScreenshots", id })) } });
  // Apple işlesin (en çok ~2 dakika bekle)
  let son = [];
  for (let i = 0; i < 24; i++) {
    son = (await hepsi("/v1/appScreenshotSets/" + set.id + "/appScreenshots?limit=50")).data;
    if (son.every(x => ["COMPLETE", "FAILED"].includes(x.attributes.assetDeliveryState && x.attributes.assetDeliveryState.state))) break;
    await new Promise(r => setTimeout(r, 5000));
  }
  const tamam = son.filter(x => x.attributes.assetDeliveryState && x.attributes.assetDeliveryState.state === "COMPLETE").length;
  const kotu = son.filter(x => x.attributes.assetDeliveryState && x.attributes.assetDeliveryState.state === "FAILED");
  console.log(`Ekran görüntüleri ${d}: ${eski.length} eski silindi, ${idler.length} yeni yüklendi, ${tamam} işlendi.`);
  for (const k of kotu) uyar(`${d} ${k.attributes.fileName}: Apple işleyemedi (${(k.attributes.assetDeliveryState.errors || []).map(e => e.description || e.code).join(", ")})`);
}

async function metinYaz(v, M) {
  const var_ = Object.fromEntries((await hepsi("/v1/appStoreVersions/" + v.id + "/appStoreVersionLocalizations?limit=50")).data.map(l => [l.attributes.locale, l.id]));
  for (const d of Object.keys(DILLER)) {
    await adim("Sürüm metni " + d, async () => {
      // İlk sürümde "Yenilikler" (whatsNew) yazılmaz
      const at = { description: M[d].aciklama, keywords: M[d].anahtar, promotionalText: M[d].tanitim, supportUrl: URL_DESTEK, marketingUrl: URL_SITE };
      if (var_[d]) await asc("/v1/appStoreVersionLocalizations/" + var_[d], { method: "PATCH", govde: { data: { type: "appStoreVersionLocalizations", id: var_[d], attributes: at } } });
      else var_[d] = (await asc("/v1/appStoreVersionLocalizations", { method: "POST", govde: { data: { type: "appStoreVersionLocalizations", attributes: { locale: d, ...at },
        relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: v.id } } } } } })).data.id;
      console.log("Açıklama, anahtar kelimeler, tanıtım metni, destek ve pazarlama adresi yazıldı:", d);
    });
  }
  return var_;
}

async function buildBagla(app, v) {
  const b = await buildBul(app.id);
  if (!b) throw new Error("bağlanacak geçerli build yok" + (ISTENEN ? " (" + ISTENEN + ")" : ""));
  if (b.attributes.usesNonExemptEncryption === null || b.attributes.usesNonExemptEncryption === undefined)
    await asc("/v1/builds/" + b.id, { method: "PATCH", govde: { data: { type: "builds", id: b.id, attributes: { usesNonExemptEncryption: false } } } });
  await asc("/v1/appStoreVersions/" + v.id + "/relationships/build", { method: "PATCH", govde: { data: { type: "builds", id: b.id } } });
  console.log("Build", b.attributes.version, "sürüme bağlandı.");
}

async function hazirla() {
  const M = metinler();
  incelemeNotu();
  const app = await uygulama();
  const v = await surumHazirla(app);
  await bilgiYaz(app, M);
  await adim("İçerik hakları", () => icerikHaklari(app));
  await adim("Fiyat", async () => {
    const ps = await iliski("/v1/apps/" + app.id + "/appPriceSchedule");
    if (ps) {
      const mp = await asc("/v1/appPriceSchedules/" + ps.id + "/manualPrices?" + q({ include: "appPricePoint", limit: 50 }));
      const nokta = (mp.included || []).filter(x => x.type === "appPricePoints");
      if (nokta.length && nokta.every(x => +x.attributes.customerPrice === 0)) { console.log("Fiyat: zaten ücretsiz."); return; }
    }
    await fiyatYaz(app);
  });
  await adim("Satış bölgeleri", () => bolgeYaz(app));
  const loc = await metinYaz(v, M);
  await adim("İnceleme bilgileri", () => incelemeYaz(v));
  for (const d of Object.keys(DILLER)) if (loc[d]) await adim("Ekran görüntüleri " + d, () => ekranYukle(loc[d], d));
  await adim("Build", () => buildBagla(app, v));
  console.log("\n================ son durum ================");
  await durum();
}

const isler = { durum, hazirla };
if (!isler[MOD]) hata("Bilinmeyen mod: " + MOD + " (durum | hazirla)");
await isler[MOD]();
if (UYARI) { console.log(`\n${UYARI} adım tamamlanamadı (yukarıdaki uyarılar).`); process.exit(1); }
