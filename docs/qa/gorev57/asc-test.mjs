// Görev 57 — CI betiklerinin ağsız denetimi: JWT (ES256) biçimi ve imzası, profil seçme kuralları, sertifika iptal süzgeci.
// Gerçek Apple anahtarı kullanılmaz: deneme için geçici bir P-256 anahtarı üretilir.
// Çalıştır: node docs/qa/gorev57/asc-test.mjs
import crypto from "node:crypto";
import { jeton } from "../../../ios/ci/asc.mjs";
import { uygunMu, pushVar, PROFIL_ADI } from "../../../ios/ci/profil-al.mjs";
import { silinebilirMi } from "../../../ios/ci/sertifika-temizle.mjs";

let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// 1) JWT
const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
const p8 = privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\r\n"); // Windows satır sonu da çalışmalı
const t = jeton({ ASC_KEY_ID: "ABC123", ASC_ISSUER_ID: "iss-1", ASC_KEY_P8: p8 });
const [h, g, s] = t.split(".");
const bas = JSON.parse(Buffer.from(h, "base64url")), yuk = JSON.parse(Buffer.from(g, "base64url"));
kontrol("JWT üst bilgi: ES256, kid, JWT", bas.alg === "ES256" && bas.kid === "ABC123" && bas.typ === "JWT");
kontrol("JWT yük: iss, aud, en çok 20 dakika", yuk.iss === "iss-1" && yuk.aud === "appstoreconnect-v1" && yuk.exp - yuk.iat <= 1200 && yuk.exp > Date.now() / 1000);
kontrol("JWT imzası 64 bayt (r||s) ve doğrulanıyor", Buffer.from(s, "base64url").length === 64 &&
  crypto.verify("sha256", Buffer.from(h + "." + g), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")));

// 2) Profil seçimi
const icerik = (push) => Buffer.from("<plist><dict><key>Entitlements</key><dict>" +
  (push ? "<key>aps-environment</key><string>production</string>" : "") + "</dict></dict></plist>").toString("base64");
const ileri = new Date(Date.now() + 200 * 864e5).toISOString();
const p = (o = {}) => ({ attributes: Object.assign({ name: PROFIL_ADI, profileType: "IOS_APP_STORE", profileState: "ACTIVE",
  expirationDate: ileri, profileContent: icerik(true) }, o) });
kontrol("pushVar: aps-environment olan / olmayan", pushVar(icerik(true)) && !pushVar(icerik(false)) && !pushVar(undefined));
kontrol("Uygun profil seçiliyor", uygunMu(p(), "S1", ["S1"]) === "");
kontrol("Push'suz profil kullanılmıyor", uygunMu(p({ profileContent: icerik(false) }), "S1", ["S1"]) !== "");
kontrol("Dağıtım sertifikası olmayan profil kullanılmıyor", uygunMu(p(), "S1", ["S2"]) !== "");
kontrol("Geçersiz (INVALID) profil kullanılmıyor", uygunMu(p({ profileState: "INVALID" }), "S1", ["S1"]) !== "");
kontrol("7 günden az kalan profil kullanılmıyor", uygunMu(p({ expirationDate: new Date(Date.now() + 3 * 864e5).toISOString() }), "S1", ["S1"]) !== "");
kontrol("Xcode'un yönettiği (başka adlı) profil kullanılmıyor", uygunMu(p({ name: "iOS Team Store Provisioning Profile: x" }), "S1", ["S1"]) !== "");
kontrol("Geliştirme türü profil kullanılmıyor", uygunMu(p({ profileType: "IOS_APP_DEVELOPMENT" }), "S1", ["S1"]) !== "");

// 3) Sertifika iptal süzgeci: yalnız Apple Development
const c = (tur, ad = "Created via API") => ({ attributes: { certificateType: tur, displayName: ad, name: "x: " + ad } });
kontrol("CI'ın ürettiği DEVELOPMENT ve IOS_DEVELOPMENT iptal edilebilir", silinebilirMi(c("DEVELOPMENT")) && silinebilirMi(c("IOS_DEVELOPMENT")));
kontrol("Zeyd'in kendi adıyla oluşturduğu geliştirme sertifikası asla", !silinebilirMi(c("DEVELOPMENT", "Zeyd TEKİN")));
kontrol("DISTRIBUTION / IOS_DISTRIBUTION ve diğerleri asla (API ile üretilmiş olsa da)", ["DISTRIBUTION", "IOS_DISTRIBUTION",
  "MAC_APP_DISTRIBUTION", "DEVELOPER_ID_APPLICATION", "MAC_APP_DEVELOPMENT", "", undefined].every(x => !silinebilirMi(c(x))));

console.log(hata ? "\n" + hata + " hata" : "\nHepsi geçti");
process.exit(hata ? 1 : 0);
