// Görev 57: App Store Connect API için küçük yardımcı (fastlane yok).
// Anahtar yalnız ortam değişkenlerinden okunur (ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 = GitHub Secrets); hiçbir yere yazılmaz.
import crypto from "node:crypto";

const API = "https://api.appstoreconnect.apple.com";

export function hata(m) { console.log("::error::" + m); process.exit(1); }

// ES256 JWT (en çok 20 dakika geçerli olabilir; 18 dakika veriyoruz)
export function jeton(ortam = process.env) {
  const kid = ortam.ASC_KEY_ID, iss = ortam.ASC_ISSUER_ID, p8 = ortam.ASC_KEY_P8;
  if (!kid || !iss || !p8) hata("App Store Connect anahtarı (ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_P8) eksik.");
  const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
  const simdi = Math.floor(Date.now() / 1000);
  const govde = b64({ alg: "ES256", kid, typ: "JWT" }) + "." +
    b64({ iss, iat: simdi - 30, exp: simdi + 1080, aud: "appstoreconnect-v1" });
  const anahtar = crypto.createPrivateKey(String(p8).replace(/\r/g, ""));
  const imza = crypto.sign("sha256", Buffer.from(govde), { key: anahtar, dsaEncoding: "ieee-p1363" });
  return govde + "." + imza.toString("base64url");
}

export const q = o => new URLSearchParams(o).toString();

function hataMetni(metin) {
  try { const j = JSON.parse(metin); return (j.errors || []).map(e => e.detail || e.title || e.code).join(" | ").slice(0, 400); }
  catch { return String(metin).slice(0, 200); }
}

let JWT = null;
export async function asc(yol, { method = "GET", govde } = {}) {
  JWT = JWT || jeton();
  const r = await fetch(yol.startsWith("http") ? yol : API + yol, {
    method,
    headers: { Authorization: "Bearer " + JWT, "Content-Type": "application/json" },
    body: govde ? JSON.stringify(govde) : undefined,
  });
  const metin = await r.text();
  if (!r.ok) {
    const e = new Error(method + " " + yol.split("?")[0] + " → " + r.status + ": " + hataMetni(metin));
    e.durum = r.status;
    throw e;
  }
  return metin ? JSON.parse(metin) : {};
}

// Sayfalı listeleri sonuna kadar okur
export async function hepsi(yol) {
  const data = [], included = [];
  let u = yol;
  while (u) {
    const j = await asc(u);
    data.push(...(j.data || []));
    included.push(...(j.included || []));
    u = j.links && j.links.next;
  }
  return { data, included };
}

// Base64 DER sertifikanın SHA-256 parmak izi (karşılaştırma için)
export function parmakIzi(derBase64) {
  try { return new crypto.X509Certificate(Buffer.from(derBase64, "base64")).fingerprint256; }
  catch { return null; }
}
