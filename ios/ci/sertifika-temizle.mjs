// Görev 57.2: Hesaptaki sertifikaları listeler; SIL=evet ise YALNIZ CI'ın (Xcode otomatik imzasının) API ile ürettiği Apple Development
// sertifikalarını ("Created via API"; tür DEVELOPMENT / IOS_DEVELOPMENT) iptal eder. Apple Distribution (Secrets'taki .p12),
// Zeyd'in kendi adıyla oluşturduğu geliştirme sertifikası ve diğer türlere hiçbir durumda dokunmaz.
// Varsayılan kuru çalıştırma: yalnız listeler (tür, son kullanma tarihi, ad).
// Kullanım: SIL=hayir node ios/ci/sertifika-temizle.mjs
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { asc, hepsi, hata, q } from "./asc.mjs";

export const SILINEBILIR = ["DEVELOPMENT", "IOS_DEVELOPMENT"];
export function silinebilirMi(c) {
  const a = c.attributes || {};
  const t = String(a.certificateType || "");
  const ciUretti = /Created via API/i.test(String(a.displayName || "") + " " + String(a.name || ""));
  return SILINEBILIR.includes(t) && !t.includes("DISTRIBUTION") && ciUretti;
}

async function ana() {
  const sil = String(process.env.SIL || "").trim().toLowerCase() === "evet";
  const sertler = (await hepsi("/v1/certificates?" + q({ limit: 200 }))).data
    .sort((a, b) => String(a.attributes.certificateType).localeCompare(String(b.attributes.certificateType)));
  const satir = c => {
    const a = c.attributes;
    return (silinebilirMi(c) ? "[iptal edilebilir] " : "[dokunulmaz] ") + a.certificateType + " · bitiş " +
      String(a.expirationDate || "").slice(0, 10) + " · " + (a.displayName || "") + " · " + (a.name || "");
  };
  const liste = sertler.map(satir);
  const adet = sertler.filter(silinebilirMi).length;
  const ozet = "Toplam " + sertler.length + " sertifika; CI'ın ürettiği Apple Development (iptal edilebilir): " + adet + ".";
  console.log(ozet);
  liste.forEach(s => console.log("  " + s));
  // Günlüğe ek olarak tek bir not (annotation): giriş yapmadan da okunabilsin
  console.log("::notice title=Sertifikalar (" + (sil ? "iptal" : "kuru çalıştırma") + ")::" +
    [ozet, ...liste].join("%0A"));
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "### Sertifikalar\n\n" + ozet + "\n\n" + liste.map(s => "- " + s).join("\n") + "\n");

  if (!sil) { console.log("Kuru çalıştırma: hiçbir sertifika iptal edilmedi. İptal için iş akışını sil=evet ile çalıştır."); return; }

  let iptal = 0;
  for (const c of sertler.filter(silinebilirMi)) {
    await asc("/v1/certificates/" + c.id, { method: "DELETE" })
      .then(() => { iptal++; console.log("İptal edildi: " + satir(c)); })
      .catch(e => console.log("::warning::İptal edilemedi: " + satir(c) + " (" + e.message + ")"));
  }
  console.log("::notice title=Sertifika iptali::" + iptal +  " CI Apple Development sertifikası iptal edildi. Apple Distribution'a dokunulmadı.");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href)
  ana().catch(e => hata("Sertifikalar okunamadı: " + e.message));
