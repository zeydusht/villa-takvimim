// Görev 49.1 — rezervasyon-oku: "Belgeden doldur" (PDF / resim / metin → rezervasyon alanları, Claude Haiku 5.5)
//
// POST, girişli kullanıcının oturum anahtarıyla (verify_jwt: true). Gövde:
//   { tur: "pdf" | "resim" | "metin", veri: "<base64 ya da düz metin>", mime: "application/pdf|image/jpeg|image/png|image/webp",
//     ipucu?: { giris: "YYYY-MM-DD", cikis: "YYYY-MM-DD" } }
// Cevap: { alanlar: {...}, model: "claude-haiku-5-5" }  ya da  { hata: "<kısa Türkçe metin>" }
//
// Kurallar (ayrıntı oku.ts):
//   · yalnız profiller.onay = true ve askida = false olan kullanıcı (değilse 403)
//   · dosya ≤ 5 MB, PDF ≤ 4 sayfa, metin ≤ 8.000 karakter
//   · kullanıcı başına son 24 saatte 30 okuma (olaylar tablosu, ad = 'belge_okuma'; yalnız kullanıcı + olay adı yazılır)
//   · belge ve sonuç saklanmaz, günlüğe yazılmaz; günlüğe yalnız hata türü
//
// Gizli değişken: ANTHROPIC_API_KEY (Supabase → Edge Functions → Secrets). Asla istemciye gönderilmez.
// Kurulum (PM): supabase functions deploy rezervasyon-oku   (verify_jwt açık kalır)

import { createClient } from "jsr:@supabase/supabase-js@2";
import { isle, OLAY_ADI } from "./oku.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

class VeritabaniHatasi extends Error {}
const vt = <T>(r: { data: T; error: unknown }): T => { if (r.error) throw new VeritabaniHatasi("veritabani"); return r.data; };

Deno.serve((req) =>
  isle(req, {
    anahtar: Deno.env.get("ANTHROPIC_API_KEY"),
    fetch: (u, o) => fetch(u, o),
    kullanici: async (jwt) => {
      const { data, error } = await sb.auth.getUser(jwt);
      return error || !data?.user ? null : data.user.id;
    },
    profil: async (id) => vt(await sb.from("profiller").select("onay,askida").eq("id", id).maybeSingle()),
    sonGunSayisi: async (id, son) => {
      const r = await sb.from("olaylar").select("id", { count: "exact", head: true })
        .eq("kullanici", id).eq("ad", OLAY_ADI).gte("zaman", son.toISOString());
      if (r.error) throw new VeritabaniHatasi("veritabani");
      return r.count || 0;
    },
    olayYaz: async (id) => { vt(await sb.from("olaylar").insert({ kullanici: id, ad: OLAY_ADI })); },
  })
);
