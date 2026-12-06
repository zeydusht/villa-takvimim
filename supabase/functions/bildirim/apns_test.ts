// deno test supabase/functions/bildirim/apns_test.ts
// (Deno yoksa: node --no-warnings docs/qa/gorev32/deno-testleri.mjs)
// Ağ kullanmaz: test kendi P-256 anahtarını üretir (gerçek Apple anahtarı yok), fetch sahte.
import { apnsAyar, apnsGonder, apnsGovde, apnsAdres, jwtUret, jwtAl, jwtOnbellekSifirla, type ApnsAyar } from "./apns.ts";
import { esit, dogru } from "../_shared/test_yardim.ts";

async function ornekAnahtar() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", k.privateKey));
  const b64 = btoa(String.fromCharCode(...pkcs8)).replace(/(.{64})/g, "$1\n");
  // secrets'a yapıştırırken satır sonları "\n" yazısına dönüşmüş olabilir: ikisi de okunmalı
  return { pem: "-----BEGIN PRIVATE KEY-----\\n" + b64.replace(/\n/g, "\\n") + "\\n-----END PRIVATE KEY-----", genel: k.publicKey };
}
const b64urlCoz = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

Deno.test("55.3 JWT: ES256 başlığı (kid), iss = takım, iat; imza anahtarın açık yarısıyla doğrulanıyor; 50 dk önbellek", async () => {
  const { pem, genel } = await ornekAnahtar();
  const a: ApnsAyar = { p8: pem, keyId: "ABC123DEFG", teamId: "TEAM123456", bundleId: "com.zeydtekin.villatakvim" };
  const t0 = Date.UTC(2027, 0, 1, 12, 0, 0);
  const jwt = await jwtUret(a, t0);
  const [b, g, i] = jwt.split(".");
  esit(JSON.parse(new TextDecoder().decode(b64urlCoz(b))), { alg: "ES256", kid: "ABC123DEFG" });
  esit(JSON.parse(new TextDecoder().decode(b64urlCoz(g))), { iss: "TEAM123456", iat: t0 / 1000 });
  esit(b64urlCoz(i).length, 64, "ham r||s imza");
  dogru(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, genel, b64urlCoz(i), new TextEncoder().encode(b + "." + g)), "imza doğru");
  jwtOnbellekSifirla();
  const j1 = await jwtAl(a, t0), j2 = await jwtAl(a, t0 + 49 * 60000), j3 = await jwtAl(a, t0 + 51 * 60000);
  dogru(j1 === j2 && j1 !== j3, "49. dakikada aynı, 51. dakikada yeni");
});

Deno.test("55.3 gövde ve adres: alert, ses, thread-id (villa), villa_id / rezervasyon_id; sandbox ayrı sunucu", () => {
  const s = { token: "a1b2", baslik: "Villa Zeytin", metin: "16:00'da Ayşe Demir gelecek · 1 saat kaldı", anahtar: "giris1-r1", villa_id: "v1", rezervasyon_id: "r1" };
  esit(apnsGovde(s), { aps: { alert: { title: "Villa Zeytin", body: "16:00'da Ayşe Demir gelecek · 1 saat kaldı" }, sound: "default", "thread-id": "v1" },
    villa_id: "v1", rezervasyon_id: "r1" });
  esit(apnsGovde({ token: "x", baslik: "Villa Takvimim", metin: "Yeni kayıt" }), { aps: { alert: { title: "Villa Takvimim", body: "Yeni kayıt" }, sound: "default" } });
  esit([apnsAdres(s), apnsAdres({ ...s, ortam: "sandbox" })], ["https://api.push.apple.com/3/device/a1b2", "https://api.sandbox.push.apple.com/3/device/a1b2"]);
});

Deno.test("60.1 eylem: yerlestir / cikis / rezervasyon / rapor (+ ay) gövdeye girer; bilinmeyen eylem ve bozuk ay girmez", () => {
  const s = { token: "a1", baslik: "Villa Salta", metin: "Ayşe Kaya 1 saat içinde gelecek · Girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)",
    anahtar: "giris1-r1", villa_id: "v1", rezervasyon_id: "r1", eylem: "yerlestir" };
  esit(apnsGovde(s), { aps: { alert: { title: "Villa Salta", body: s.metin }, sound: "default", "thread-id": "v1" },
    villa_id: "v1", rezervasyon_id: "r1", eylem: "yerlestir" });
  esit((apnsGovde({ ...s, eylem: "cikis" }) as Record<string, unknown>).eylem, "cikis");
  esit((apnsGovde({ ...s, eylem: "rezervasyon" }) as Record<string, unknown>).eylem, "rezervasyon");
  const r = apnsGovde({ token: "a1", baslik: "Kasım raporu hazır", metin: "9 rezervasyon · 125.400 ₺ gelir · 18.000 ₺ gider",
    anahtar: "rapor-2026-11", villa_id: "v1", eylem: "rapor", ay: "2026-11" }) as Record<string, unknown>;
  esit([r.eylem, r.ay, r.rezervasyon_id], ["rapor", "2026-11", undefined]);
  const k = apnsGovde({ ...s, eylem: "sil", ay: "kasim" }) as Record<string, unknown>;
  dogru(!("eylem" in k) && !("ay" in k), "bilinmeyen eylem / bozuk ay yok");
  dogru(s.metin.length <= 90, "15:00 metni 90 karakteri geçmiyor");
});

Deno.test("55.3 gönderim: başlıklar; 410 / BadDeviceToken / Unregistered → silinecek; diğer hata yalnız kod (token yazılmaz)", async () => {
  const { pem } = await ornekAnahtar();
  const a: ApnsAyar = { p8: pem, keyId: "K1", teamId: "T1", bundleId: "com.zeydtekin.villatakvim" };
  jwtOnbellekSifirla();
  const istekler: Array<{ url: string; init: RequestInit }> = [];
  const cevap: Record<string, [number, string]> = { tamam: [200, ""], gitti: [410, '{"reason":"Unregistered"}'], bozuk: [400, '{"reason":"BadDeviceToken"}'], yogun: [429, '{"reason":"TooManyRequests"}'] };
  const f = (async (url: string, init: RequestInit) => {
    istekler.push({ url, init });
    const k = Object.keys(cevap).find((x) => url.endsWith("/" + x))!;
    return new Response(cevap[k][1] || null, { status: cevap[k][0] });
  }) as unknown as typeof fetch;
  const sat = (t: string) => ({ token: t, baslik: "Villa", metin: "Metin", villa_id: "v", rezervasyon_id: "r" });
  const s = await apnsGonder(["tamam", "gitti", "bozuk", "yogun"].map(sat), a, f);
  esit([s.gonderilen, s.silinecek, s.hatalar], [1, ["gitti", "bozuk"], ["apns 429 TooManyRequests"]]);
  const h = istekler[0].init.headers as Record<string, string>;
  esit([h["apns-topic"], h["apns-push-type"], h["apns-priority"]], ["com.zeydtekin.villatakvim", "alert", "10"]);
  dogru(/^bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(h.authorization), "bearer JWT");
  dogru(!JSON.stringify(s).includes(pem.slice(40, 60)), "anahtar sonuca düşmez");
});

Deno.test("55.3 sırlar eksikse APNs atlanır (null); hepsi varsa ayar", () => {
  const env = (o: Record<string, string>) => (ad: string) => o[ad];
  esit(apnsAyar(env({ APNS_KEY_P8: "x", APNS_KEY_ID: "k", APNS_TEAM_ID: "t" })), null);
  esit(apnsAyar(env({ APNS_KEY_P8: "x", APNS_KEY_ID: " k ", APNS_TEAM_ID: "t", APNS_BUNDLE_ID: "b" })), { p8: "x", keyId: "k", teamId: "t", bundleId: "b" });
});
