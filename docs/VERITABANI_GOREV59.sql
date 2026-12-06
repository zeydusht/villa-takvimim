-- =====================================================================================================
-- Görev 59 — Belgeden doldurma: platform rezervasyon numarası ve ek ücretin adı
-- UYGULANMADI. PM, Zeyd'in onayıyla Supabase SQL Editor'da uygular. Claude Code veritabanına dokunmadı.
--
-- Kapsam (yalnız iki boş bırakılabilir sütun; var olan satırlar, RLS politikaları, tetikleyiciler değişmez):
--   1) rezervasyonlar.platform_kodu  — platformun rezervasyon numarası (ör. Villasepeti "VS6XHESF", Airbnb "HMABC123").
--      Belgeden okunan rezervasyon_kodu buraya yazılır; formda "Platform rezervasyon no." alanı. Rezervasyon kartında ve
--      ayrıntıda rozet ("Villasepeti · VS6XHESF", dokununca kopyalanır).
--      Bizim kendi kodumuz (rezervasyonlar.kod) AYRI kalır; iCal UID'lerine (…@villatakvim) dokunulmaz.
--   2) rezervasyon_mali.ek_ucret_ad  — ek ücretin adı ("Temizlik", birden çoksa "Temizlik + Havlu").
--      Formda satır adı "Ek ücret (Temizlik)". Tutar yine rezervasyon_mali.ek_ucret.
--
-- Uygulama bu SQL uygulanmadan da çalışır (www/veri.js → KOLON): sütun yoksa o sütun gönderilmez, değer yalnız cihazda kalır
-- (uygulama yeniden yüklenince kaybolur). SQL uygulanınca kendiliğinden yazılmaya başlar; uygulamada ayrıca bir şey gerekmez.
-- Sütunlar mevcut tablolarda olduğu için okuma / yazma izinleri tablonun RLS politikalarından gelir (sahip / yönetici yazar;
-- bakıcı rezervasyonlar satırını görür, rezervasyon_mali'yi görmez — değişmedi).
-- =====================================================================================================

begin;

alter table public.rezervasyonlar
  add column if not exists platform_kodu text;
alter table public.rezervasyon_mali
  add column if not exists ek_ucret_ad text;

-- uzunluk sınırları (uygulama da 60 karakterde keser); "not valid": var olan satırlar denetlenmez (hepsi boş)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'rezervasyonlar_platform_kodu_uzunluk') then
    alter table public.rezervasyonlar
      add constraint rezervasyonlar_platform_kodu_uzunluk check (platform_kodu is null or char_length(platform_kodu) <= 60) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rezervasyon_mali_ek_ucret_ad_uzunluk') then
    alter table public.rezervasyon_mali
      add constraint rezervasyon_mali_ek_ucret_ad_uzunluk check (ek_ucret_ad is null or char_length(ek_ucret_ad) <= 80) not valid;
  end if;
end $$;

comment on column public.rezervasyonlar.platform_kodu is 'Görev 59: platformun rezervasyon numarası (belgeden; ör. VS6XHESF). Bizim kod sütunu ayrı.';
comment on column public.rezervasyon_mali.ek_ucret_ad is 'Görev 59: ek ücretin adı (Temizlik / Temizlik + Havlu); tutar ek_ucret.';

-- PostgREST şema önbelleği yeni sütunları hemen görsün
notify pgrst, 'reload schema';

commit;

-- ---------- Kontrol (uyguladıktan sonra; salt okuma) ----------
-- select column_name, data_type, is_nullable from information_schema.columns
--  where table_schema='public' and ((table_name='rezervasyonlar' and column_name='platform_kodu')
--     or (table_name='rezervasyon_mali' and column_name='ek_ucret_ad'));
-- Beklenen: 2 satır, text, YES.

-- ---------- Geri alma (gerekirse) ----------
-- alter table public.rezervasyonlar   drop constraint if exists rezervasyonlar_platform_kodu_uzunluk, drop column if exists platform_kodu;
-- alter table public.rezervasyon_mali drop constraint if exists rezervasyon_mali_ek_ucret_ad_uzunluk, drop column if exists ek_ucret_ad;
-- notify pgrst, 'reload schema';
