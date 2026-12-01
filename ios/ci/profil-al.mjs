// Görev 57.1: Arşiv dağıtım imzasıyla alınsın diye App Store dağıtım profilini CI'da hazırlar.
// Xcode'un otomatik imzası her yeni Mac'te yeni bir "Apple Development" sertifikası üretiyordu (sınır doldu); bu betik hiç sertifika
// üretmez. Yaptığı:
//   1) Secrets'taki .p12'den gelen dağıtım sertifikasını Apple hesabında bulur (parmak iziyle),
//   2) bundle id için "VT AppStore CI" adlı App Store profilini arar: etkin, bu sertifikayı içeren, Push (aps-environment) yetkili,
//      en az 7 gün daha geçerli. Yoksa (ya da bozuksa) aynı adlı eskisini siler, yenisini oluşturur,
//   3) profili ~/Library/MobileDevice/Provisioning Profiles/ (ve Xcode 16+ yeri) altına koyar.
// Kullanım (Mac, CI): node ios/ci/profil-al.mjs <dagitim-sertifikasi.pem>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { asc, hepsi, hata, q, parmakIzi } from "./asc.mjs";

export const PROFIL_ADI = "VT AppStore CI";             // project.pbxproj (Release) ve ExportOptions.plist ile aynı olmalı
export const BUNDLE = "com.zeydtekin.villatakvim";
const GUN = 24 * 3600 * 1000;

export function pushVar(profileContent) {
  return Buffer.from(profileContent || "", "base64").toString("latin1").includes("<key>aps-environment</key>");
}

// Profil kullanılabilir mi? (sertIdleri: profildeki sertifika id'leri)
export function uygunMu(p, sertId, sertIdleri, simdi = Date.now()) {
  const a = p.attributes || {};
  if (a.name !== PROFIL_ADI) return "ad farklı";
  if (a.profileType !== "IOS_APP_STORE") return "tür App Store değil";
  if (a.profileState !== "ACTIVE") return "etkin değil (" + a.profileState + ")";
  if (!a.expirationDate || Date.parse(a.expirationDate) < simdi + 7 * GUN) return "süresi doluyor";
  if (!sertIdleri.includes(sertId)) return "dağıtım sertifikası profilde yok";
  if (!pushVar(a.profileContent)) return "Push (aps-environment) yok";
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

  // 2) Bundle id
  const bid = (await hepsi("/v1/bundleIds?" + q({ "filter[identifier]": BUNDLE, limit: 200 }))).data
    .find(b => b.attributes.identifier === BUNDLE && b.attributes.platform !== "MAC_OS");
  if (!bid) hata("Apple hesabında " + BUNDLE + " uygulama kimliği bulunamadı.");

  // 3) Var olan profil
  const profiller = (await hepsi("/v1/bundleIds/" + bid.id + "/profiles?" + q({ limit: 200 }))).data;
  let secilen = null;
  for (const p of profiller.filter(p => p.attributes.name === PROFIL_ADI)) {
    const sertIdleri = (await hepsi("/v1/profiles/" + p.id + "/certificates?" + q({ limit: 200 }))).data.map(c => c.id);
    const neden = uygunMu(p, sert.id, sertIdleri);
    if (!neden && !secilen) { secilen = p; continue; }
    console.log("Eski profil kullanılmadı (" + (neden || "fazlalık") + "), siliniyor.");
    await asc("/v1/profiles/" + p.id, { method: "DELETE" });
  }

  // 4) Yoksa oluştur
  if (!secilen) {
    const j = await asc("/v1/profiles", { method: "POST", govde: { data: {
      type: "profiles",
      attributes: { name: PROFIL_ADI, profileType: "IOS_APP_STORE" },
      relationships: {
        bundleId: { data: { type: "bundleIds", id: bid.id } },
        certificates: { data: [{ type: "certificates", id: sert.id }] },
      },
    } } }).catch(e => hata("Profil oluşturulamadı: " + e.message));
    secilen = j.data;
    console.log("Yeni App Store profili oluşturuldu: " + PROFIL_ADI + ".");
    if (!pushVar(secilen.attributes.profileContent))
      hata("Profilde Push yetkisi (aps-environment) yok: Apple'da " + BUNDLE + " için Push Notifications yeteneği açık değil.");
  } else {
    console.log("Var olan profil kullanılıyor: " + PROFIL_ADI + ", bitiş " + String(secilen.attributes.expirationDate).slice(0, 10) + ".");
  }

  // 5) Diske koy
  const icerik = Buffer.from(secilen.attributes.profileContent, "base64");
  const uuid = secilen.attributes.uuid;
  for (const d of [path.join(os.homedir(), "Library/MobileDevice/Provisioning Profiles"),
                   path.join(os.homedir(), "Library/Developer/Xcode/UserData/Provisioning Profiles")]) {
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, uuid + ".mobileprovision"), icerik);
  }
  if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, "PROFIL_UUID=" + uuid + "\n");
  console.log("Profil hazır (Push yetkili, dağıtım sertifikalı).");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href)
  ana().catch(e => hata("Profil alınamadı: " + e.message));
