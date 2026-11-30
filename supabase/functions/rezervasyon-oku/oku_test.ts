// deno test supabase/functions/rezervasyon-oku/oku_test.ts
// (Deno yoksa: node --no-warnings docs/qa/gorev32/deno-testleri.mjs)
// Ağ kullanmaz: Anthropic cevabı ve veritabanı sahte.
import { isle, alanlariTemizle, telefonDuzelt, pdfSayfa, MODEL, type Ortam } from "./oku.ts";
import { esit, dogru } from "../_shared/test_yardim.ts";

const pdf = (sayfa: number) => btoa("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[" +
  Array.from({ length: sayfa }, (_, i) => (3 + i) + " 0 R").join(" ") + "]/Count " + sayfa + ">>endobj\n" +
  Array.from({ length: sayfa }, (_, i) => (3 + i) + " 0 obj<</Type/Page/Parent 2 0 R>>endobj\n").join("") + "%%EOF");

const ARAC_CEVABI = {
  stop_reason: "tool_use",
  content: [{ type: "tool_use", name: "rezervasyon_bilgisi", input: {
    misafir_adi: "Selin Arslan", telefon: "0532 111 22 33", yetiskin: 3, cocuk: 1, bebek: null, evcil: null,
    giris_tarihi: "2027-08-12", cikis_tarihi: "2027-08-15", giris_saati: "16.00",
    toplam_tutar: "12.500,00", para_birimi: "TRY", alinan_odeme: 3000, kalan_odeme: null,
    kaynak: "airbnb", rezervasyon_kodu: "HMABC123", not: "Geç giriş", emin_olunmayanlar: ["toplam_tutar", "uydurma_alan", "bebek"],
  } }],
};

function ortam(o: Partial<Ortam> & { cevap?: unknown; durum?: number; say?: number } = {}) {
  const k = { istekler: [] as Array<{ url: string; init: RequestInit }>, olay: 0, gunluk: [] as string[] };
  const e: Ortam = {
    anahtar: "test-anahtar",
    fetch: (async (url: string, init: RequestInit) => {
      k.istekler.push({ url, init });
      return new Response(JSON.stringify(o.cevap ?? ARAC_CEVABI), { status: o.durum ?? 200 });
    }) as unknown as typeof fetch,
    kullanici: async (jwt) => (jwt === "iyi" ? "u1" : null),
    profil: async () => ({ onay: true, askida: false }),
    sonGunSayisi: async () => o.say ?? 0,
    olayYaz: async () => { k.olay++; },
    simdi: () => new Date("2027-07-01T09:00:00Z"),
    gunluk: (t) => k.gunluk.push(t),
    ...o,
  };
  return { e, k };
}
const istek = (govde: unknown, jwt = "iyi") => new Request("https://x/functions/v1/rezervasyon-oku", {
  method: "POST", headers: { Authorization: "Bearer " + jwt, "Content-Type": "application/json" }, body: JSON.stringify(govde),
});

Deno.test("PDF: doğru istek (Haiku 5.5, zorunlu araç, document bloğu, 600 token) ve temizlenmiş alanlar", async () => {
  const { e, k } = ortam();
  const r = await isle(istek({ tur: "pdf", veri: pdf(2), mime: "application/pdf", ipucu: { giris: "2027-08-12", cikis: "2027-08-16" } }), e);
  esit(r.status, 200);
  const d = await r.json();
  esit(d.model, MODEL);
  esit([d.alanlar.misafir_adi, d.alanlar.telefon, d.alanlar.toplam_tutar, d.alanlar.giris_saati, d.alanlar.kaynak],
    ["Selin Arslan", "+905321112233", 12500, "16:00", "airbnb"]);
  esit(d.alanlar.emin_olunmayanlar, ["toplam_tutar"], "bilinmeyen ve boş alanlar düşer");
  esit(k.istekler.length, 1); esit(k.olay, 1);
  const g = JSON.parse(String(k.istekler[0].init.body));
  const h = k.istekler[0].init.headers as Record<string, string>;
  esit([k.istekler[0].url, h["anthropic-version"], h["x-api-key"]], ["https://api.anthropic.com/v1/messages", "2023-06-01", "test-anahtar"]);
  esit([g.model, g.max_tokens, g.tool_choice], ["claude-haiku-5-5", 600, { type: "tool", name: "rezervasyon_bilgisi" }]);
  esit([g.messages[0].content[0].type, g.messages[0].content[0].source.media_type], ["document", "application/pdf"]);
  dogru(/2027-08-12/.test(g.messages[0].content[1].text), "ipucu tarihleri iletilir");
  dogru(/asla tahmin etme/i.test(g.system) && /ev sahibi kazancı/.test(g.system), "sistem talimatı");
});

Deno.test("yetki: oturum yok 401, onaysız / askıda 403; Anthropic çağrılmaz", async () => {
  const a = ortam();
  esit((await isle(istek({ tur: "metin", veri: "x" }, "kotu"), a.e)).status, 401);
  for (const p of [{ onay: false, askida: false }, { onay: true, askida: true }]) {
    const b = ortam({ profil: async () => p });
    esit((await isle(istek({ tur: "metin", veri: "Merhaba" }), b.e)).status, 403);
    esit(b.k.istekler.length + b.k.olay, 0);
  }
});

Deno.test("sınırlar: günde 30, metin 8.000, PDF 4 sayfa, yanlış tür", async () => {
  const s = ortam({ say: 30 });
  const r = await isle(istek({ tur: "metin", veri: "Merhaba" }), s.e);
  esit(r.status, 429); dogru(/\(30\)/.test((await r.json()).hata)); esit(s.k.istekler.length + s.k.olay, 0);
  esit((await isle(istek({ tur: "metin", veri: "a".repeat(8001) }), ortam().e)).status, 413);
  esit((await isle(istek({ tur: "pdf", veri: pdf(5), mime: "application/pdf" }), ortam().e)).status, 413);
  esit(pdfSayfa(Uint8Array.from(atob(pdf(4)), (c) => c.charCodeAt(0))), 4);
  esit((await isle(istek({ tur: "resim", veri: pdf(1), mime: "image/jpeg" }), ortam().e)).status, 400, "PDF baytları resim diye gönderilemez");
  esit((await isle(istek({ tur: "resim", veri: btoa("x"), mime: "image/gif" }), ortam().e)).status, 400);
});

Deno.test("hatalar: yoğunluk 503, zaman aşımı 504, ret 422; günlüğe yalnız hata türü", async () => {
  const y = ortam({ durum: 529, cevap: { type: "error" } });
  esit((await isle(istek({ tur: "metin", veri: "Selin Arslan 0532 111 22 33" }), y.e)).status, 503);
  const z = ortam({ fetch: (async () => { throw new DOMException("x", "AbortError"); }) as unknown as typeof fetch });
  esit((await isle(istek({ tur: "metin", veri: "Selin Arslan 0532 111 22 33" }), z.e)).status, 504);
  const r = ortam({ cevap: { stop_reason: "refusal", content: [] } });
  const c = await isle(istek({ tur: "metin", veri: "Selin Arslan 0532 111 22 33" }), r.e);
  esit(c.status, 422); esit((await c.json()).hata, "Belge okunamadı, bilgileri elle girebilirsiniz.");
  esit([...y.k.gunluk, ...z.k.gunluk, ...r.k.gunluk], ["anthropic_529", "zaman_asimi", "ret"]);
  const anahtarsiz = ortam({ anahtar: undefined });
  esit((await isle(istek({ tur: "metin", veri: "x" }), anahtarsiz.e)).status, 503);
});

Deno.test("temizleme: telefon, tutar, tarih, kaynak, para birimi", () => {
  esit([telefonDuzelt("0532 111 22 33"), telefonDuzelt("+44 7700 900123"), telefonDuzelt("0090 532 111 2233"), telefonDuzelt("12")],
    ["+905321112233", "+447700900123", "+905321112233", null]);
  const a = alanlariTemizle({ toplam_tutar: "€1,250.50", para_birimi: "eur", kaynak: "instagram", giris_tarihi: "2027-02-30",
    cikis_tarihi: "2027-08-15", yetiskin: 3.5, cocuk: "2", emin_olunmayanlar: "hepsi" });
  esit([a.toplam_tutar, a.para_birimi, a.kaynak, a.giris_tarihi, a.yetiskin, a.cocuk, a.emin_olunmayanlar],
    [1250.5, "EUR", "diger", null, null, 2, []]);
  const b = alanlariTemizle({ giris_tarihi: "2027-08-15", cikis_tarihi: "2027-08-12", toplam_tutar: 100 });
  esit(b.emin_olunmayanlar.sort(), ["cikis_tarihi", "giris_tarihi"]);
});
