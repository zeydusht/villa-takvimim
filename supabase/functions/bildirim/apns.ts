// Görev 55.3 — iPhone bildirimi (APNs HTTP/2). Dış bağımlılık yok (WebCrypto), ağ çağrısı dışarıdan verilen fetch ile:
// Deno testi ağ kullanmadan çalışır. Apple anahtarı (.p8) yalnız Supabase secrets'tan okunur, hiçbir yere yazılmaz / günlüğe düşmez.
//
// Sırlar: APNS_KEY_P8 (.p8 dosyasının içeriği), APNS_KEY_ID, APNS_TEAM_ID (= APPLE_TEAM_ID), APNS_BUNDLE_ID.
// Biri eksikse APNs adımı atlanır; Web Push etkilenmez.

export interface ApnsAyar { p8: string; keyId: string; teamId: string; bundleId: string }
export interface ApnsSatir {
  token: string; ortam?: string | null; baslik: string; metin: string; anahtar?: string | null;
  villa_id?: string | null; rezervasyon_id?: string | null;
  eylem?: string | null; ay?: string | null;   // 60.1: dokununca ne açılsın (bildirim_kuyrugu_tum)
}
export interface ApnsSonuc { gonderilen: number; silinecek: string[]; hatalar: string[] }

export function apnsAyar(env: (ad: string) => string | undefined): ApnsAyar | null {
  const t = (x: string | undefined) => (x ?? "").trim();
  const a = { p8: t(env("APNS_KEY_P8")), keyId: t(env("APNS_KEY_ID")), teamId: t(env("APNS_TEAM_ID")), bundleId: t(env("APNS_BUNDLE_ID")) };
  return a.p8 && a.keyId && a.teamId && a.bundleId ? a : null;
}

function b64url(b: Uint8Array | string): string {
  const s = typeof b === "string" ? b : String.fromCharCode(...b);
  return btoa(s).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function utf8(s: string): Uint8Array { return new TextEncoder().encode(s); }
function b64url8(s: string): string { return b64url(utf8(s)); }

// .p8 (PKCS#8 PEM) → imzalama anahtarı. Secrets'a yapıştırırken satır sonları "\n" yazısı olarak kalmış olabilir.
export async function p8Anahtar(p8: string): Promise<CryptoKey> {
  const govde = p8.replace(/\\n/g, "\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const ham = Uint8Array.from(atob(govde), (c) => c.charCodeAt(0));
  return await crypto.subtle.importKey("pkcs8", ham, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

// ES256 JWT (başlık {alg, kid}, gövde {iss: team, iat}). WebCrypto ECDSA imzası zaten JWT'nin istediği ham r||s (64 bayt).
export async function jwtUret(a: ApnsAyar, simdiMs: number): Promise<string> {
  const bas = b64url8(JSON.stringify({ alg: "ES256", kid: a.keyId }));
  const gov = b64url8(JSON.stringify({ iss: a.teamId, iat: Math.floor(simdiMs / 1000) }));
  const imza = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await p8Anahtar(a.p8), utf8(bas + "." + gov)));
  return bas + "." + gov + "." + b64url(imza);
}

// Apple: JWT en az 20 dk, en fazla 60 dk kullanılmalı. 50 dakikada bir yenilenir (function sıcak kaldıkça bellekte).
const JWT_OMUR = 50 * 60 * 1000;
let onbellek: { jwt: string; zaman: number; keyId: string } | null = null;
export async function jwtAl(a: ApnsAyar, simdiMs: number): Promise<string> {
  if (onbellek && onbellek.keyId === a.keyId && simdiMs - onbellek.zaman < JWT_OMUR) return onbellek.jwt;
  onbellek = { jwt: await jwtUret(a, simdiMs), zaman: simdiMs, keyId: a.keyId };
  return onbellek.jwt;
}
export function jwtOnbellekSifirla() { onbellek = null; }

// 60.1: uygulama bildirime dokununca: yerlestir → giriş hızlı penceresi, cikis → çıkış hızlı penceresi,
// rapor → Gelir & gider (ay: "2026-11"), rezervasyon → rezervasyon ayrıntısı. Bilinmeyen değer gönderilmez.
export const EYLEMLER = ["yerlestir", "cikis", "rapor", "rezervasyon"];

// Bildirim gövdesi: başlık / metin, ses, villa başına grup (thread-id); dokununca açılacak villa / rezervasyon / eylem
export function apnsGovde(s: ApnsSatir) {
  const g: Record<string, unknown> = {
    aps: { alert: { title: s.baslik, body: s.metin }, sound: "default", ...(s.villa_id ? { "thread-id": s.villa_id } : {}) },
  };
  if (s.villa_id) g.villa_id = s.villa_id;
  if (s.rezervasyon_id) g.rezervasyon_id = s.rezervasyon_id;
  if (s.eylem && EYLEMLER.includes(s.eylem)) g.eylem = s.eylem;
  if (s.ay && /^\d{4}-\d{2}$/.test(s.ay)) g.ay = s.ay;
  return g;
}
export function apnsAdres(s: ApnsSatir): string {
  return (s.ortam === "sandbox" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com") + "/3/device/" + encodeURIComponent(s.token);
}

// Gönder. 410, BadDeviceToken, Unregistered, DeviceTokenNotForTopic → token silinmeli (silinecek listesi). Diğer hatalar
// yalnız durum kodu + Apple'ın nedeni olarak (token yazılmaz).
export async function apnsGonder(satirlar: ApnsSatir[], a: ApnsAyar, f: typeof fetch, simdiMs = Date.now()): Promise<ApnsSonuc> {
  const sonuc: ApnsSonuc = { gonderilen: 0, silinecek: [], hatalar: [] };
  if (!satirlar.length) return sonuc;
  let jwt: string;
  try { jwt = await jwtAl(a, simdiMs); } catch (_e) { sonuc.hatalar.push("apns jwt: anahtar okunamadı"); return sonuc; }
  for (const s of satirlar) {
    try {
      const r = await f(apnsAdres(s), {
        method: "POST",
        headers: {
          "authorization": "bearer " + jwt, "apns-topic": a.bundleId, "apns-push-type": "alert", "apns-priority": "10",
          ...(s.anahtar ? { "apns-collapse-id": String(s.anahtar).slice(0, 64) } : {}),
          "content-type": "application/json",
        },
        body: JSON.stringify(apnsGovde(s)),
      });
      if (r.ok) { sonuc.gonderilen++; continue; }
      let neden = "";
      try { neden = String(((await r.json()) as { reason?: string }).reason || ""); } catch (_e) { /* gövdesiz */ }
      if (r.status === 410 || /^(BadDeviceToken|Unregistered|DeviceTokenNotForTopic)$/.test(neden)) sonuc.silinecek.push(s.token);
      else {
        if (r.status === 403 && /ExpiredProviderToken|InvalidProviderToken/.test(neden)) jwtOnbellekSifirla();
        sonuc.hatalar.push("apns " + r.status + (neden ? " " + neden : ""));
      }
    } catch (_e) {
      sonuc.hatalar.push("apns baglanti");
    }
  }
  return sonuc;
}
