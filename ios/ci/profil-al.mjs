// Görev 57.1: Arşiv dağıtım imzasıyla alınsın diye App Store dağıtım profilini CI'da hazırlar.
// Xcode'un otomatik imzası her yeni Mac'te yeni bir "Apple Development" sertifikası üretiyordu (sınır doldu); bu betik hiç sertifika
// üretmez. Yaptığı:
//   1) Secrets'taki .p12'den gelen dağıtım sertifikasını Apple hesabında bulur (parmak iziyle),
//   2) her hedef için (Görev 62.2: uygulama + paylaşım uzantısı) adlı App Store profilini arar: etkin, bu sertifikayı içeren,
//      gereken yetkileri taşıyan (uygulama: Push + App Group; uzantı: App Group), en az 7 gün daha geçerli. Yoksa (ya da bozuksa)
//      aynı adlı eskisini siler, yenisini oluşturur (App ID'ye sonradan yetenek eklenince eski profil yetkisiz kalır, yenilenir),
//   3) profilleri ~/Library/MobileDevice/Provisioning Profiles/ (ve Xcode 16+ yeri) altına koyar.
// Kullanım (Mac, CI): node ios/ci/profil-al.mjs <dagitim-sertifikasi.pem>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { asc, hepsi, hata, q, parmakIzi } from "./asc.mjs";

export const PROFIL_ADI = "VT AppStore CI";             // project.pbxproj (Release) ve ExportOptions.plist ile aynı olmalı
export const BUNDLE = "com.zeydtekin.villatakvim";
export const GRUP = "group.com.zeydtekin.villatakvim";  // App.entitlements ve Paylas.entitlements ile aynı
// Görev 62.2: iki hedef. Adlar project.pbxproj (Release) ve ExportOptions.plist ile aynı olmalı.
export const HEDEFLER = [
  { bundle: BUNDLE, ad: PROFIL_ADI, push: true, grup: true },
  { bundle: BUNDLE + ".paylas", ad: "VT AppStore CI Paylas", push: false, grup: true },
];
const GUN = 24 * 3600 * 1000;

const metin = c => Buffer.from(c || "", "base64").toString("latin1");
export function pushVar(profileContent) {
  return metin(profileContent).includes("<key>aps-environment</key>");
}
// profilin yetkilerinde App Group (com.apple.security.application-groups) ve bizim grup var mı
export function grupVar(profileContent) {
  const t = metin(profileContent);
  const i = t.indexOf("<key>com.apple.security.application-groups</key>");
  if (i < 0) return false;
  const dizi = t.slice(i, t.indexOf("</array>", i) + 8);
  return dizi.includes("<string>" + GRUP + "</string>");
}

// Profil kullanılabilir mi? (sertIdleri: profildeki sertifika id'leri; hedef: HEDEFLER'den biri, verilmezse uygulama)
export function uygunMu(p, sertId, sertIdleri, simdi = Date.now(), hedef = HEDEFLER[0]) {
  const a = p.attributes || {};
  if (a.name !== hedef.ad) return "ad farklı";
  if (a.profileType !== "IOS_APP_STORE") return "tür App Store değil";
  if (a.profileState !== "ACTIVE") return "etkin değil (" + a.profileState + ")";
  if (!a.expirationDate || Date.parse(a.expirationDate) < simdi + 7 * GUN) return "süresi doluyor";
  if (!sertIdleri.includes(sertId)) return "dağıtım sertifikası profilde yok";
  if (hedef.push && !pushVar(a.profileContent)) return "Push (aps-environment) yok";
  if (hedef.grup && !grupVar(a.profileContent)) return "App Group (" + GRUP + ") yok";
  return "";
}

async function ana() {
  const pem = process.argv[2];
  let yerel;
  try { yerel = new crypto.X509Certificate(fs.readFileSync(pem)); }
  catch { hata("Dağıtım sertifikası okunamadı: IOS_DIST_P12 sırrı yok ya da yüklenemedi."); }

  // 1) Sertifika
  const sertler = (await hepsi("/v1/certificates?" + q({ "filter[certificateType]": "DISTRIBUTION,IOS_DISTRIBUTION", limit: 200 }))).data;
  const sert = sertler.find(c => parmakIzi(c.attributes.certificateContent) === yerel.fingerprint256);
  if (!sert) hata("Secrets'taki dağıtım sertifikası Apple hesabında yok (iptal edilmiş olabilir). PM'e haber ver.");
  console.log("Dağıtım sertifikası bulundu: " + sert.attributes.name + ", bitiş " + String(sert.attributes.expirationDate).slice(0, 10) + ".");

  for (const h of HEDEFLER) await profilHazirla(h, sert);
  console.log("Profiller hazır (" + HEDEFLER.map(h => h.ad).join(", ") + ").");
}

async function profilHazirla(h, sert) {
  // 2) Bundle id
  const bid = (await hepsi("/v1/bundleIds?" + q({ "filter[identifier]": h.bundle, limit: 200 }))).data
    .find(b => b.attributes.identifier === h.bundle && b.attributes.platform !== "MAC_OS");
  if (!bid) hata("Apple hesabında " + h.bundle + " uygulama kimliği (App ID) bulunamadı. Zeyd'in Apple'da oluşturması gerekiyor.");

  // 3) Var olan profil
  const profiller = (await hepsi("/v1/bundleIds/" + bid.id + "/profiles?" + q({ limit: 200 }))).data;
  let secilen = null;
  for (const p of profiller.filter(p => p.attributes.name === h.ad)) {
    const sertIdleri = (await hepsi("/v1/profiles/" + p.id + "/certificates?" + q({ limit: 200 }))).data.map(c => c.id);
    const neden = uygunMu(p, sert.id, sertIdleri, Date.now(), h);
    if (!neden && !secilen) { secilen = p; continue; }
    console.log(h.ad + ": eski profil kullanılmadı (" + (neden || "fazlalık") + "), siliniyor.");
    await asc("/v1/profiles/" + p.id, { method: "DELETE" });
  }

  // 4) Yoksa oluştur
  if (!secilen) {
    const j = await asc("/v1/profiles", { method: "POST", govde: { data: {
      type: "profiles",
      attributes: { name: h.ad, profileType: "IOS_APP_STORE" },
      relationships: {
        bundleId: { data: { type: "bundleIds", id: bid.id } },
        certificates: { data: [{ type: "certificates", id: sert.id }] },
      },
    } } }).catch(e => hata(h.ad + " profili oluşturulamadı: " + e.message));
    secilen = j.data;
    console.log("Yeni App Store profili oluşturuldu: " + h.ad + ".");
    if (h.push && !pushVar(secilen.attributes.profileContent))
      hata("Profilde Push yetkisi (aps-environment) yok: Apple'da " + h.bundle + " için Push Notifications yeteneği açık değil.");
    if (h.grup && !grupVar(secilen.attributes.profileContent))
      hata("Profilde App Group yok: Apple'da " + h.bundle + " için App Groups açık ve " + GRUP + " seçili olmalı.");
  } else {
    console.log("Var olan profil kullanılıyor: " + h.ad + ", bitiş " + String(secilen.attributes.expirationDate).slice(0, 10) + ".");
  }

  // 5) Diske koy
  const icerik = Buffer.from(secilen.attributes.profileContent, "base64");
  const uuid = secilen.attributes.uuid;
  for (const d of [path.join(os.homedir(), "Library/MobileDevice/Provisioning Profiles"),
                   path.join(os.homedir(), "Library/Developer/Xcode/UserData/Provisioning Profiles")]) {
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, uuid + ".mobileprovision"), icerik);
  }
  console.log(h.ad + " hazır (" + [h.push ? "Push" : "", h.grup ? "App Group" : "", "dağıtım sertifikalı"].filter(Boolean).join(", ") + ").");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href)
  ana().catch(e => hata("Profil alınamadı: " + e.message));
