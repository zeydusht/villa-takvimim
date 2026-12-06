// "bildirim" Edge Function'ı: yayındaki v5 (PM 30 Kasım'da Supabase'ten aldı) + Görev 55.3 iPhone (APNs) bildirimleri.
// Web Push (VAPID) gönderimi v5 ile aynı. APNs: kuyruk bildirim_kuyrugu_tum() (docs/VERITABANI_GOREV55.sql) — SQL henüz
// uygulanmadıysa eski bildirim_kuyrugu()'na döner (yalnız Web Push). APNS_* sırları yoksa APNs adımı atlanır.
// Görev 60.1: bildirim_kuyrugu_tum() satırlarında eylem / ay da var (docs/VERITABANI_GOREV60.sql); apnsGovde bunları APNs gövdesine
// koyar (uygulama dokununca ilgili pencereyi açar). SQL uygulanmadıysa sütunlar yok: bildirim eskisi gibi rezervasyonu açar.
// Deploy yalnız PM.
import { createClient } from "npm:@supabase/supabase-js@2";
import { apnsAyar, apnsGonder, type ApnsSatir } from "./apns.ts";

Deno.serve(async (istek) => {
  const yanit = (o: unknown, kod = 200) =>
    new Response(JSON.stringify(o, null, 2), {
      status: kod,
      headers: { "Content-Type": "application/json" }
    });

  try {
    // 1) Ayarlar duruyor mu?
    const URL_ = Deno.env.get("SUPABASE_URL");
    const SERVIS = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    // anahtarlarda kopyala-yapistir sirasinda bosluk/= kalabiliyor, temizle
    const temiz = (x: string | undefined) =>
      (x ?? "").replace(/\s/g, "").replace(/^"|"$/g, "").replace(/=+$/, "");
    const ACIK = temiz(Deno.env.get("VAPID_ACIK"));
    const GIZLI = temiz(Deno.env.get("VAPID_GIZLI"));
    const POSTA = (Deno.env.get("VAPID_POSTA") ?? "mailto:bilgi@villatakvim.app").trim();

    const eksik: string[] = [];
    if (!URL_) eksik.push("SUPABASE_URL");
    if (!SERVIS) eksik.push("SUPABASE_SERVICE_ROLE_KEY");
    if (!ACIK) eksik.push("VAPID_ACIK");
    if (!GIZLI) eksik.push("VAPID_GIZLI");
    if (eksik.length) {
      return yanit({ adim: "ayarlar", durum: "eksik", eksik_anahtarlar: eksik });
    }

    // 2) Bildirim kütüphanesi yüklenebiliyor mu?
    let webpush: any;
    try {
      const mod: any = await import("npm:web-push@3.6.7");
      webpush = mod.default ?? mod;
      webpush.setVapidDetails(POSTA, ACIK, GIZLI);
    } catch (e) {
      return yanit({
        adim: "kutuphane", durum: "hata", mesaj: String(e),
        acik_uzunluk: ACIK.length, gizli_uzunluk: GIZLI.length,
        acik_ilk10: ACIK.slice(0, 10), posta: POSTA,
        beklenen: "acik 87, gizli 43 karakter olmali"
      });
    }

    // 3) Veritabanından kuyruk alınabiliyor mu?
    const db = createClient(URL_, SERVIS, { auth: { persistSession: false } });
    // 55.2: web + apns satırları; fonksiyon yoksa (SQL uygulanmadı) eski kuyruk. İkisi birlikte ÇAĞRILMAZ (kuyruk bir kez işaretlenir).
    let sonuc = await db.rpc("bildirim_kuyrugu_tum");
    let tumVar = !sonuc.error;
    if (sonuc.error && /bildirim_kuyrugu_tum|function|schema cache|does not exist/i.test(sonuc.error.message || "")) {
      sonuc = await db.rpc("bildirim_kuyrugu");
      tumVar = false;
    }
    if (sonuc.error) {
      return yanit({ adim: "veritabani", durum: "hata", mesaj: sonuc.error.message });
    }
    const hepsi: any[] = sonuc.data ?? [];
    const liste: any[] = hepsi.filter((s) => !s.tur || s.tur === "web");
    const apnsListe: ApnsSatir[] = hepsi.filter((s) => s.tur === "apns" && s.token);
    if (!hepsi.length) {
      return yanit({
        adim: "kuyruk", durum: "bos",
        aciklama: "Gonderilecek bildirim yok. Bugun/yarin tarihli rezervasyon ve kayitli cihaz gerekli."
      });
    }

    // 4) Gönder (Web Push)
    let gonderilen = 0, temizlenen = 0;
    const hatalar: string[] = [];

    for (const s of liste) {
      try {
        await webpush.sendNotification(
          { endpoint: s.adres, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ baslik: s.baslik, metin: s.metin, etiket: s.anahtar, yol: "/" })
        );
        gonderilen++;
      } catch (e: any) {
        const kod = e?.statusCode;
        if (kod === 404 || kod === 410) {
          await db.from("push_abonelik").delete().eq("adres", s.adres);
          temizlenen++;
        } else {
          hatalar.push(String(kod ?? "") + " " + String(e).slice(0, 200));
        }
      }
    }

    // 5) 55.3 APNs (iPhone uygulaması). Sırlar yoksa atlanır; Web Push sonucu değişmez.
    const apns = { kuyruk: tumVar, ayar: false, toplam: apnsListe.length, gonderilen: 0, temizlenen: 0 };
    const ayar = apnsAyar((ad) => Deno.env.get(ad));
    if (ayar && apnsListe.length) {
      apns.ayar = true;
      const a = await apnsGonder(apnsListe, ayar, fetch);
      apns.gonderilen = a.gonderilen;
      for (const t of a.silinecek) { await db.from("cihaz_token").delete().eq("token", t); apns.temizlenen++; }
      hatalar.push(...a.hatalar);   // yalnız durum kodu ve Apple'ın nedeni (token yok)
    } else if (ayar) apns.ayar = true;

    return yanit({ adim: "bitti", toplam: liste.length, gonderilen, temizlenen, apns, hatalar });
  } catch (e: any) {
    return yanit({ adim: "beklenmeyen", mesaj: String(e), yigin: e?.stack ?? null });
  }
});
