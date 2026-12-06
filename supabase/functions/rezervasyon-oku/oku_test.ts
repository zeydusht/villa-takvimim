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

Deno.test("PDF: doğru istek (Sonnet 5.5, zorunlu araç, document bloğu, 1000 token) ve temizlenmiş alanlar", async () => {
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
  esit([g.model, g.max_tokens, g.tool_choice], ["claude-sonnet-5-5", 1000, { type: "auto" }]);
  esit([g.messages[0].content[0].type, g.messages[0].content[0].source.media_type], ["document", "application/pdf"]);
  dogru(/2027-08-12/.test(g.messages[0].content[1].text), "ipucu tarihleri iletilir");
  dogru(/asla tahmin etme/i.test(g.system) && /ev sahibi kazancı/.test(g.system), "sistem talimatı");
  // 59.3: not yalnız gerçek not; kod / ücret / tarih / kişi sayısı nota yazılmaz (Airbnb'nin iki tutarı da nota yazılmaz)
  dogru(/rezervasyon kodu, ücretler, tarihler,/.test(g.system) && /nota yazma/.test(g.system), "59.3 not kuralı");
  dogru(!/not alanına kısaca iki tutarı yaz/.test(g.system), "59.3 tutarlar nota yazılmaz");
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

// ---------------- Görev 52.2: Villasepeti formu (uydurma isimler; docs/qa/gorev49/ornekler/villasepeti-form.*) ----------------
// Modelin bu belge için vermesi beklenen cevap; "undefined" yazısı ve depozitonun toplamın dışında kalışı da sınanır.
const VS_CEVAP = {
  misafir_adi: "Derya Kılınç", telefon: null, yetiskin: 2, cocuk: null, bebek: null, evcil: null,
  giris_tarihi: "2026-08-16", cikis_tarihi: "2026-08-21", giris_saati: "16:00", yil_yazili: true,
  villa_adi: "Villa Mersin Çiçeği", gece: 5, gecelik_fiyat: "14.400,2", konaklama_tutari: "72.001 ₺",
  ek_ucretler: [{ ad: "Temizlik Ücreti", tutar: "5.000 ₺" }, { ad: "Hasar depozitosu", tutar: 5000 }, { ad: "undefined", tutar: 10 }],
  depozito: 5000, toplam_tutar: "77.001 ₺", para_birimi: "TRY",
  platformdan_gelecek: "15.088 ₺", alinan_odeme: null, kalan_odeme: "61.913 ₺", kalan_odeme_tarihi: "2026-08-16",
  kaynak: "villasepeti", rezervasyon_kodu: "VS4K7P2Q", not: "Kalan ödeme (undefined) girişte", emin_olunmayanlar: [],
};
Deno.test("52.2 Villasepeti: yeni alanlar, ok gösterimi ödemeleri, depozito toplam dışı, bozuk 'undefined' yazısı", () => {
  const a = alanlariTemizle(VS_CEVAP);
  esit([a.kaynak, a.villa_adi, a.gece, a.gecelik_fiyat, a.konaklama_tutari, a.toplam_tutar, a.depozito],
    ["villasepeti", "Villa Mersin Çiçeği", 5, 14400.2, 72001, 77001, 5000]);
  esit(a.ek_ucretler, [{ ad: "Temizlik Ücreti", tutar: 5000 }], "depozito ve 'undefined' satırı ek ücret sayılmaz");
  esit([a.platformdan_gelecek, a.alinan_odeme, a.kalan_odeme, a.kalan_odeme_tarihi], [15088, null, 61913, "2026-08-16"]);
  esit([a.giris_tarihi, a.cikis_tarihi, a.yil_yazili], ["2026-08-16", "2026-08-21", true], "yıl yazıyorsa geçmiş olsa da aynen");
  esit(a.not, "Kalan ödeme girişte", "bozuk yazı metinden silinir");
  esit(a.emin_olunmayanlar, [], "konaklama + ek ücret = toplam, gece = tarih farkı: tutarlı");
});
Deno.test("52.2 tutarlılık: toplam tutmuyor, gece tarihlerle tutmuyor, yıl yazmıyor", () => {
  const a = alanlariTemizle({ ...VS_CEVAP, toplam_tutar: 82001, gece: 4, yil_yazili: false });
  esit(a.emin_olunmayanlar.sort(), ["cikis_tarihi", "ek_ucretler", "gece", "giris_tarihi", "konaklama_tutari", "toplam_tutar"]);
  const b = alanlariTemizle({ toplam_tutar: "undefined", kalan_odeme: "NaN", misafir_adi: "null", villa_adi: " - " });
  esit([b.toplam_tutar, b.kalan_odeme, b.misafir_adi, b.villa_adi], [null, null, null, null]);
});
Deno.test("52.2 Villasepeti / Tatilsepeti: VS kodlu belgeye Tatilsepeti denirse kaynak 'kontrol edin'; talimatta ayrım ve ok kuralı var", async () => {
  esit(alanlariTemizle({ ...VS_CEVAP, kaynak: "tatilsepeti" }).emin_olunmayanlar, ["kaynak"]);
  esit(alanlariTemizle({ ...VS_CEVAP, kaynak: "villasepeti" }).emin_olunmayanlar, []);
  const { e, k } = ortam({ cevap: { stop_reason: "tool_use", content: [{ type: "tool_use", name: "rezervasyon_bilgisi", input: VS_CEVAP }] } });
  const r = await isle(istek({ tur: "metin", veri: "VİLLA SEPETİ Rezervasyon Formu …" }), e);
  esit(r.status, 200);
  const d = await r.json();
  esit([d.alanlar.kaynak, d.alanlar.platformdan_gelecek, d.alanlar.kalan_odeme], ["villasepeti", 15088, 61913]);
  const g = JSON.parse(String(k.istekler[0].init.body));
  dogru(/Villasepeti" ile \"Tatilsepeti\" FARKLI/.test(g.system) || /Villasepeti.*Tatilsepeti.*FARKLI/.test(g.system), "Villasepeti / Tatilsepeti ayrımı");
  dogru(/"A > B" ok gösterimi para akışıdır/.test(g.system) && /Misafir > Platform/.test(g.system), "ok gösterimi kuralı");
  dogru(/Depozito .*toplam_tutar'a ve ek_ucretler'e EKLEME/.test(g.system), "depozito kuralı");
  dogru(/undefined/.test(g.system), "bozuk yazı kuralı");
  const ozellik = g.tools[0].input_schema.properties;
  for (const ad of ["villa_adi", "gece", "gecelik_fiyat", "konaklama_tutari", "ek_ucretler", "depozito", "platformdan_gelecek", "kalan_odeme_tarihi", "yil_yazili"])
    dogru(!!ozellik[ad], "araçta alan: " + ad);
});
