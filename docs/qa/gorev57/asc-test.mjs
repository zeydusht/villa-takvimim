// Görev 57 — CI betiklerinin ağsız denetimi: JWT (ES256) biçimi ve imzası, profil seçme kuralları, sertifika iptal süzgeci.
// Gerçek Apple anahtarı kullanılmaz: deneme için geçici bir P-256 anahtarı üretilir.
// Çalıştır: node docs/qa/gorev57/asc-test.mjs
import crypto from "node:crypto";
import { jeton } from "../../../ios/ci/asc.mjs";
import { uygunMu, pushVar, grupVar, PROFIL_ADI, HEDEFLER, GRUP } from "../../../ios/ci/profil-al.mjs";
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
// Görev 62.2: profiller App Group'u da taşımalı (grup=false: eski, grupsuz profil)
const icerik = (push, grup = true, grupAd = "group.com.zeydtekin.villatakvim") => Buffer.from("<plist><dict><key>Entitlements</key><dict>" +
  (push ? "<key>aps-environment</key><string>production</string>" : "") +
  (grup ? "<key>com.apple.security.application-groups</key><array><string>" + grupAd + "</string></array>" : "") +
  "<key>keychain-access-groups</key><array><string>X.*</string></array></dict></dict></plist>").toString("base64");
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
// Görev 62.2: App Group ve paylaşım uzantısı
const [UYG, UZ] = HEDEFLER;
kontrol("62.2 iki hedef: uygulama (Push + Grup) ve uzantı com.zeydtekin.villatakvim.paylas (Grup, Push'suz)",
  UYG.bundle === "com.zeydtekin.villatakvim" && UYG.push && UYG.grup && UZ.bundle === "com.zeydtekin.villatakvim.paylas" && !UZ.push && UZ.grup &&
  UZ.ad === "VT AppStore CI Paylas" && GRUP === "group.com.zeydtekin.villatakvim");
kontrol("62.2 grupVar: bizim grup var / yok / başka grup", grupVar(icerik(true)) && !grupVar(icerik(true, false)) && !grupVar(icerik(true, true, "group.baska")));
kontrol("62.2 grupsuz eski uygulama profili kullanılmıyor (yenilenir)", /App Group/.test(uygunMu(p({ profileContent: icerik(true, false) }), "S1", ["S1"])));
const pu = (o = {}) => p(Object.assign({ name: UZ.ad, profileContent: icerik(false) }, o));
kontrol("62.2 uzantı profili: Push'suz ama gruplu olan uygun", uygunMu(pu(), "S1", ["S1"], Date.now(), UZ) === "");
kontrol("62.2 uzantı profili: grupsuzsa kullanılmıyor", uygunMu(pu({ profileContent: icerik(false, false) }), "S1", ["S1"], Date.now(), UZ) !== "");
kontrol("62.2 uygulamanın profil adı uzantıda geçmez (ve tersi)", uygunMu(p(), "S1", ["S1"], Date.now(), UZ) === "ad farklı" && uygunMu(pu(), "S1", ["S1"]) === "ad farklı");

// 3) Sertifika iptal süzgeci: yalnız Apple Development
const c = (tur, ad = "Created via API") => ({ attributes: { certificateType: tur, displayName: ad, name: "x: " + ad } });
kontrol("CI'ın ürettiği DEVELOPMENT ve IOS_DEVELOPMENT iptal edilebilir", silinebilirMi(c("DEVELOPMENT")) && silinebilirMi(c("IOS_DEVELOPMENT")));
kontrol("Zeyd'in kendi adıyla oluşturduğu geliştirme sertifikası asla", !silinebilirMi(c("DEVELOPMENT", "Zeyd TEKİN")));
kontrol("DISTRIBUTION / IOS_DISTRIBUTION ve diğerleri asla (API ile üretilmiş olsa da)", ["DISTRIBUTION", "IOS_DISTRIBUTION",
  "MAC_APP_DISTRIBUTION", "DEVELOPER_ID_APPLICATION", "MAC_APP_DEVELOPMENT", "", undefined].every(x => !silinebilirMi(c(x))));

console.log(hata ? "\n" + hata + " hata" : "\nHepsi geçti");
process.exit(hata ? 1 : 0);
