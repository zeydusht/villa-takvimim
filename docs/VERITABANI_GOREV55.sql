-- =====================================================================================================
-- Görev 55 — Gerçek iPhone bildirimleri (APNs): cihaz token'ları ve kuyruk
-- UYGULANMADI. PM, Zeyd'in onayıyla Supabase SQL Editor'da uygular. Claude Code veritabanına dokunmadı.
--
-- Kapsam:
--   1) cihaz_token tablosu (kullanıcı yalnız kendi satırını görür / ekler / siler; token tekil)
--   2) cihaz_token_kaydet / cihaz_token_sil RPC'leri (uygulama çağırır; token başka hesaptaysa bu hesaba geçer)
--   3) bildirim_kuyrugu_tum(): hem Web Push aboneliklerini (tur 'web') hem cihaz token'larını (tur 'apns') döndürür.
--      Görev 40'ın kuyruk mantığına (kime ne gider, saatler, bir kez gönderim) DOKUNMAZ: içeride aynen bildirim_kuyrugu()
--      çağrılır; o çağrının aynı işlemde doldurduğu geçici _kuyruk tablosundan cihaz token'larına giden satırlar eklenir.
--      bildirim_kuyrugu() değişmez (eski "bildirim" v5 function'ı da çalışmaya devam eder).
--   En az riskli yol bu: tek tanım değişmiyor, yeni fonksiyon yalnız ekleme yapıyor. Geri almak için en alttaki DROP'lar yeter.
--
-- Uygulamadan önce: yayındaki bildirim_kuyrugu()'nun hâlâ geçici "_kuyruk (kullanici, baslik, metin, anahtar)" tablosunu
-- kullandığını kontrol edin (Görev 40'tan beri böyle; docs/VERITABANI_GOREV40.sql).
-- =====================================================================================================

-- ---------- 1) cihaz_token ----------
create table if not exists public.cihaz_token (
  token        text primary key,                                         -- APNs cihaz token'ı (hex); tekil
  kullanici    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  platform     text not null default 'ios'        check (platform in ('ios','android')),
  ortam        text not null default 'production' check (ortam in ('production','sandbox')),   -- TestFlight / App Store = production
  olusturma    timestamptz not null default now(),
  son_gorulme  timestamptz not null default now()
);
create index if not exists cihaz_token_kullanici on public.cihaz_token (kullanici);

alter table public.cihaz_token enable row level security;
revoke all on public.cihaz_token from anon;
grant select, insert, delete on public.cihaz_token to authenticated;

drop policy if exists cihaz_token_gor on public.cihaz_token;
create policy cihaz_token_gor on public.cihaz_token for select to authenticated using (kullanici = auth.uid());
drop policy if exists cihaz_token_ekle on public.cihaz_token;
create policy cihaz_token_ekle on public.cihaz_token for insert to authenticated with check (kullanici = auth.uid());
drop policy if exists cihaz_token_sil on public.cihaz_token;
create policy cihaz_token_sil on public.cihaz_token for delete to authenticated using (kullanici = auth.uid());
-- güncelleme politikası yok: değişiklik yalnız aşağıdaki RPC'yle (token başka hesaptaysa bu hesaba geçer)

-- ---------- 2) RPC'ler ----------
-- Kaydet / tazele. Aynı telefonda hesap değişince token yeni hesaba geçer (eski hesaba bildirim gitmez).
create or replace function public.cihaz_token_kaydet(p_token text, p_platform text default 'ios', p_ortam text default 'production')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  if p_token is null or length(p_token) < 32 or length(p_token) > 200 or p_token !~ '^[A-Za-z0-9:_-]+$' then
    raise exception 'gecersiz token';
  end if;
  insert into cihaz_token (token, kullanici, platform, ortam)
  values (p_token, auth.uid(), coalesce(nullif(p_platform,''),'ios'), coalesce(nullif(p_ortam,''),'production'))
  on conflict (token) do update
    set kullanici = auth.uid(), platform = excluded.platform, ortam = excluded.ortam, son_gorulme = now();
end $$;
revoke all on function public.cihaz_token_kaydet(text,text,text) from public, anon;
grant execute on function public.cihaz_token_kaydet(text,text,text) to authenticated;

-- Çıkış yaparken / bildirim kapatılınca: yalnız kendi token'ı
create or replace function public.cihaz_token_sil(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from cihaz_token where token = p_token and kullanici = auth.uid();
$$;
revoke all on function public.cihaz_token_sil(text) from public, anon;
grant execute on function public.cihaz_token_sil(text) to authenticated;

-- ---------- 3) kuyruk: web + apns ----------
-- "bildirim" function'ı (Görev 55 sürümü) bunu çağırır; yoksa (SQL uygulanmadıysa) eski bildirim_kuyrugu()'na döner.
create or replace function public.bildirim_kuyrugu_tum()
returns table(tur text, kullanici uuid, baslik text, metin text, anahtar text,
              adres text, p256dh text, auth text, token text, ortam text, villa_id uuid, rezervasyon_id uuid)
language plpgsql security definer set search_path = public as $$
begin
  -- Web Push: Görev 40 kuyruğu aynen (gönderildi işaretlemesi de onun içinde)
  return query
    select 'web'::text, w.kullanici, w.baslik, w.metin, w.anahtar, w.adres, w.p256dh, w.auth,
           null::text, null::text, null::uuid, null::uuid
      from public.bildirim_kuyrugu() w;
  -- APNs: aynı işlemde doldurulan _kuyruk (bu turda gidecekler) × cihaz token'ları. Anahtardaki rezervasyon kimliğinden
  -- villa ve rezervasyon bulunur (bildirime dokununca o rezervasyon açılır). Dinamik SQL: geçici tablo her çağrıda yeniden oluşur.
  return query execute $q$
    select 'apns'::text, k.kullanici, k.baslik, k.metin, k.anahtar, null::text, null::text, null::text,
           c.token, c.ortam, r.villa_id, r.id
      from _kuyruk k
      join cihaz_token c on c.kullanici = k.kullanici
      join profiller p2 on p2.id = k.kullanici and p2.onay = true
      left join rezervasyonlar r
        on r.id = (substring(k.anahtar from '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'))::uuid
  $q$;
end $$;
revoke all on function public.bildirim_kuyrugu_tum() from public, anon, authenticated;   -- yalnız service_role (Edge Function)

-- ---------- geri alma ----------
-- drop function if exists public.bildirim_kuyrugu_tum();
-- drop function if exists public.cihaz_token_sil(text);
-- drop function if exists public.cihaz_token_kaydet(text,text,text);
-- drop table if exists public.cihaz_token;
