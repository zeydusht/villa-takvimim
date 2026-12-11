// TestFlight yönetimi (PM, 11 Aralık 2026): durum / hazirla / gonder — App Store Connect API ile, tarayıcısız.
// Anahtar yalnız GitHub Secrets'tan (asc.mjs). Repo herkese açık: günlüğe kişisel bilgi (telefon, e-posta, ad) YAZILMAZ.
//   durum   : son buildler, işlem / iç / dış durum, gruplar, test bilgileri dolu mu (yalnız evet/hayır)
//   hazirla : test bilgileri (TR/EN), inceleme notu, build "What to Test", "Dış Test" grubu, build'i iç + dış gruplara ekler
//   gonder  : build'i Beta App Review'a gönderir, dış grubun herkese açık linkini açar
import { asc, hepsi, q, hata } from "./asc.mjs";

const MOD = (process.env.MOD || "durum").trim();
const BUNDLE = "com.zeydtekin.villatakvim";
const ISTENEN = (process.env.BUILD || "").trim();     // boşsa en yeni geçerli build
const DIS_GRUP = "Dış Test";

const METIN = {
  tr: {
    aciklama: "Villa Takvimim, villa sahipleri ve yöneticileri için rezervasyon takvimidir. Villalarınızın dolu ve boş günlerini, misafirleri, kapora ve kalan ödemeleri, depozitoyu, gelir ve giderleri tek yerde tutar; misafirinize villa sayfası ve özel teklif gönderir.",
    test: "Hesap açmadan denemek için giriş ekranında \"Demo'yu gez\"e dokunun. Kendi hesabınızla: villa ekleyin, takvimde iki gün seçip rezervasyon kaydedin, ödeme ekleyin. \"Belgeden doldur\" ile bir rezervasyon onayı okutun. Teklif gönderin ve misafir sayfasını açın. Hesap → Face ID kilidi, bildirimler. Sorunları ekran görüntüsüyle TestFlight'tan ya da destek@villatakvimim.com'a gönderin.",
  },
  "en-US": {
    aciklama: "Villa Takvimim is a booking calendar for villa owners and managers. Keep booked and free days, guests, deposits, balances, damage deposits, income and expenses in one place, and send guests a villa page or a special offer.",
    test: "To try it without an account, tap \"Try the demo\" on the sign-in screen. With your own account: add a villa, pick two days on the calendar and save a booking, then add a payment. Try \"Fill from document\" with a booking confirmation. Send an offer and open the guest page. Account → Face ID lock, notifications. Send feedback with a screenshot via TestFlight or to destek@villatakvimim.com.",
  },
};
const NOT = [
  "No account is needed: on the sign-in screen tap \"Try the demo\" (Turkish: \"Demo'yu gez\"). All screens open with sample villas and bookings; nothing is saved, and \"Exit demo\" at the top returns to the sign-in screen.",
  "New accounts are approved manually for security, so the demo is the intended way to review the app.",
  "Reading booking documents (\"Fill from document\"): known formats are read on the phone without AI. A document the phone cannot read is sent to Anthropic (Claude) only after a one-time consent dialog; we do not store it.",
  "There are no in-app purchases. Account deletion: Account → My account → Permanently delete my account.",
].join("\n\n");
const URL_GIZLILIK = "https://villatakvimim.com/gizlilik.html";
const URL_SITE = "https://villatakvimim.com";
const EPOSTA = "destek@villatakvimim.com";

const dolu = x => (x === null || x === undefined || x === "" ? "BOŞ" : "dolu");

async function uygulama() {
  const j = await asc("/v1/apps?" + q({ "filter[bundleId]": BUNDLE, limit: 1 }));
  if (!j.data || !j.data.length) hata("Uygulama bulunamadı: " + BUNDLE);
  return j.data[0];
}

async function buildler(appId) {
  const j = await asc("/v1/builds?" + q({
    "filter[app]": appId, sort: "-uploadedDate", limit: 6,
    include: "buildBetaDetail,preReleaseVersion",
  }));
  const det = Object.fromEntries((j.included || []).filter(x => x.type === "buildBetaDetails").map(x => [x.id, x.attributes]));
  const sur = Object.fromEntries((j.included || []).filter(x => x.type === "preReleaseVersions").map(x => [x.id, x.attributes]));
  return (j.data || []).map(b => {
    const d = det[b.relationships?.buildBetaDetail?.data?.id] || {};
    const v = sur[b.relationships?.preReleaseVersion?.data?.id] || {};
    return { id: b.id, no: b.attributes.version, surum: v.version, islem: b.attributes.processingState,
      eskidi: b.attributes.expired, sifreleme: b.attributes.usesNonExemptEncryption,
      ic: d.internalBuildState, dis: d.externalBuildState, yuklendi: b.attributes.uploadedDate };
  });
}

async function hedefBuild(appId) {
  const l = await buildler(appId);
  const b = ISTENEN ? l.find(x => x.no === ISTENEN) : l.find(x => x.islem === "VALID" && !x.eskidi);
  if (!b) hata("Uygun build yok" + (ISTENEN ? " (" + ISTENEN + ")" : ""));
  return b;
}

async function gruplar(appId) {
  return (await hepsi("/v1/apps/" + appId + "/betaGroups?limit=50")).data;
}

async function durum() {
  const app = await uygulama();
  console.log("Uygulama:", app.attributes.name, "·", app.id);
  console.log("\nSon buildler:");
  for (const b of await buildler(app.id))
    console.log(`  ${b.surum} (${b.no}) · işlem ${b.islem} · iç ${b.ic} · dış ${b.dis} · şifreleme beyanı ${b.sifreleme} · eskidi ${b.eskidi}`);
  console.log("\nGruplar:");
  for (const g of await gruplar(app.id)) {
    const a = g.attributes;
    const bs = await hepsi("/v1/betaGroups/" + g.id + "/builds?limit=50");
    const no = bs.data.map(x => x.attributes.version).sort((x, y) => y - x).slice(0, 3).join(", ");
    console.log(`  ${a.name} · ${a.isInternalGroup ? "iç" : "dış"} · tüm buildler ${a.hasAccessToAllBuilds} · herkese açık link ${a.publicLinkEnabled ? "açık" : "kapalı"} · son buildler: ${no || "yok"}`);
  }
  const loc = (await hepsi("/v1/apps/" + app.id + "/betaAppLocalizations")).data;
  console.log("\nTest bilgileri (dil · açıklama · geri bildirim e-postası · gizlilik):");
  for (const l of loc) console.log(`  ${l.attributes.locale} · ${dolu(l.attributes.description)} · ${dolu(l.attributes.feedbackEmail)} · ${dolu(l.attributes.privacyPolicyUrl)}`);
  if (!loc.length) console.log("  yok");
  const rd = (await asc("/v1/apps/" + app.id + "/betaAppReviewDetail")).data?.attributes || {};
  console.log("\nİnceleme iletişim bilgisi: ad", dolu(rd.contactFirstName), "· soyad", dolu(rd.contactLastName),
    "· telefon", dolu(rd.contactPhone), "· e-posta", dolu(rd.contactEmail), "· giriş gerekli", rd.demoAccountRequired, "· not", dolu(rd.notes));
}

async function locYaz(appId) {
  const var_ = Object.fromEntries((await hepsi("/v1/apps/" + appId + "/betaAppLocalizations")).data.map(l => [l.attributes.locale, l.id]));
  for (const [dil, m] of Object.entries(METIN)) {
    const at = { description: m.aciklama, feedbackEmail: EPOSTA, marketingUrl: URL_SITE, privacyPolicyUrl: URL_GIZLILIK };
    if (var_[dil]) await asc("/v1/betaAppLocalizations/" + var_[dil], { method: "PATCH", govde: { data: { type: "betaAppLocalizations", id: var_[dil], attributes: at } } });
    else await asc("/v1/betaAppLocalizations", { method: "POST", govde: { data: { type: "betaAppLocalizations", attributes: { locale: dil, ...at },
      relationships: { app: { data: { type: "apps", id: appId } } } } } });
    console.log("Test bilgisi yazıldı:", dil);
  }
}

async function incelemeYaz(appId) {
  const rd = (await asc("/v1/apps/" + appId + "/betaAppReviewDetail")).data;
  const at = { demoAccountRequired: false, notes: NOT };
  const ad = (process.env.ILETISIM_AD || "Zeyd").trim(), soyad = (process.env.ILETISIM_SOYAD || "Tekin").trim(), tel = (process.env.ILETISIM_TEL || "").trim();
  if (!rd.attributes.contactEmail) at.contactEmail = EPOSTA;
  if (ad && !rd.attributes.contactFirstName) at.contactFirstName = ad;
  if (soyad && !rd.attributes.contactLastName) at.contactLastName = soyad;
  if (tel && !rd.attributes.contactPhone) at.contactPhone = tel;
  try {
    await asc("/v1/betaAppReviewDetails/" + rd.id, { method: "PATCH", govde: { data: { type: "betaAppReviewDetails", id: rd.id, attributes: at } } });
    console.log("İnceleme notu yazıldı (giriş gerekmez).");
  } catch (e) {
    console.log("::warning::İnceleme bilgisi yazılamadı: iletişim adı / soyadı / telefonu eksik. App Store Connect → TestFlight → Test Bilgileri'nden girilmeli.");
  }
}

async function buildNotu(b) {
  const var_ = Object.fromEntries((await hepsi("/v1/builds/" + b.id + "/betaBuildLocalizations")).data.map(l => [l.attributes.locale, l.id]));
  for (const [dil, m] of Object.entries(METIN)) {
    if (var_[dil]) await asc("/v1/betaBuildLocalizations/" + var_[dil], { method: "PATCH", govde: { data: { type: "betaBuildLocalizations", id: var_[dil], attributes: { whatsNew: m.test } } } });
    else await asc("/v1/betaBuildLocalizations", { method: "POST", govde: { data: { type: "betaBuildLocalizations", attributes: { locale: dil, whatsNew: m.test },
      relationships: { build: { data: { type: "builds", id: b.id } } } } } });
  }
  console.log("Build", b.no, "için 'Ne test edilmeli' yazıldı.");
}

async function grubaEkle(g, b) {
  try {
    await asc("/v1/betaGroups/" + g.id + "/relationships/builds", { method: "POST", govde: { data: [{ type: "builds", id: b.id }] } });
    console.log("Build", b.no, "→", g.attributes.name);
  } catch (e) { console.log("  (", g.attributes.name, ":", e.message, ")"); }
}

async function hazirla() {
  const app = await uygulama();
  const b = await hedefBuild(app.id);
  if (b.sifreleme === null || b.sifreleme === undefined)
    await asc("/v1/builds/" + b.id, { method: "PATCH", govde: { data: { type: "builds", id: b.id, attributes: { usesNonExemptEncryption: false } } } });
  await locYaz(app.id);
  await incelemeYaz(app.id);
  await buildNotu(b);
  let gs = await gruplar(app.id);
  for (const g of gs.filter(g => g.attributes.isInternalGroup && !g.attributes.hasAccessToAllBuilds)) await grubaEkle(g, b);
  let dis = gs.find(g => !g.attributes.isInternalGroup && g.attributes.name === DIS_GRUP);
  if (!dis) {
    dis = (await asc("/v1/betaGroups", { method: "POST", govde: { data: { type: "betaGroups", attributes: { name: DIS_GRUP },
      relationships: { app: { data: { type: "apps", id: app.id } } } } } })).data;
    console.log("Grup oluşturuldu:", DIS_GRUP);
  }
  await grubaEkle(dis, b);
  await durum();
}

async function gonder() {
  const app = await uygulama();
  const b = await hedefBuild(app.id);
  try {
    await asc("/v1/betaAppReviewSubmissions", { method: "POST", govde: { data: { type: "betaAppReviewSubmissions",
      relationships: { build: { data: { type: "builds", id: b.id } } } } } });
    console.log("Build", b.no, "Beta App Review'a gönderildi.");
  } catch (e) { console.log("Gönderim:", e.message); }
  const dis = (await gruplar(app.id)).find(g => !g.attributes.isInternalGroup && g.attributes.name === DIS_GRUP);
  if (dis) {
    const j = await asc("/v1/betaGroups/" + dis.id, { method: "PATCH", govde: { data: { type: "betaGroups", id: dis.id,
      attributes: { publicLinkEnabled: true, publicLinkLimitEnabled: false } } } });
    console.log("Herkese açık link:", j.data.attributes.publicLink || "(Apple onaylayınca oluşur)");
  }
  await durum();
}

const isler = { durum, hazirla, gonder };
if (!isler[MOD]) hata("Bilinmeyen mod: " + MOD);
await isler[MOD]();
