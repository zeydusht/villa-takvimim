-- =====================================================================================================
-- Görev 60 — Bildirimler: soru sor, tek dokunuşla onaylat, sahibe yalnız önemlisi gitsin
-- UYGULANMADI. PM, Zeyd'in onayıyla Supabase SQL Editor'da uygular. Claude Code veritabanına dokunmadı
-- (yalnız tablo / sütun adlarını okudu).
--
-- Temel: yayındaki Görev 40 kuyruğu (docs/VERITABANI_GOREV40.sql, 25 Kasım'da uygulandı) + Görev 55 (bildirim_kuyrugu_tum,
-- 1 Aralık'ta uygulandı). Uygulamadan önce yayındaki bildirim_kuyrugu()'nun hâlâ Görev 40'taki gibi olduğuna bakın
-- (select pg_get_functiondef('public.bildirim_kuyrugu()'::regprocedure);).
--
-- Kapsam:
--   0) Yardımcılar: bildirim_tl ("10.200 ₺"), bildirim_kisa (≤ 90 karakter), bildirim_ad (uzun misafir adı "Ayşe Y."),
--      bildirim_gun ("9 Aralık"), bildirim_rez_para (uygulamadaki kalemler() ile aynı kalan / depozito hesabı)
--   1) 60.4 profiller.bildirim_duzeyi ('hepsi' | 'onemli') + bildirim_duzeyi_oku / _yaz RPC'leri (yalnız kendi satırı)
--   2) 60.3 bakici_depozito_yaz RPC: bakıcı (villaya erişimi olan herkes) çıkıştaki depozito kararını yazar
--      (bakıcı rezervasyon_mali'ye doğrudan yazamıyor; RLS değişmiyor)
--   3) bildirim_anlik'e eylem / villa_id / rezervasyon_id / tur sütunları
--   4) 60.2 yerlesme_bildir: sahibe "X yerleştirildi · 10.200 ₺ alındı (onaylayan: Ahmet)" / "… 8.000 ₺ alındı · 2.200 ₺ eksik"
--   5) 60.3 cikis_bildir + tr_cikis_bildir: sahibe "X çıktı · 5.000 ₺ depozito iade edildi" / "… depozitodan 3.000 ₺ kesildi";
--      bakıcıya "Villa Salta boşaldı · Bir sonraki giriş 9 Aralık 16:00"
--   6) bildirim_kuyrugu_hazirla(p_simdi): saatlik kuyruk (denenebilsin diye saat dışarıdan verilir) — 09:00, 10:30, 15:00, 18:00,
--      ayın 1'i 10:00 rapor özeti, kayıt onayı, anlık bildirimler, "yalnız önemli olanlar" süzgeci
--   7) bildirim_kuyrugu(): hazirla(şimdi) + gönderildi işareti + günde bir kez (bildirim_gonderim). Dönüş tipi aynı (Web Push).
--   8) bildirim_kuyrugu_tum(): dönüşe eylem ve ay eklendi (DROP + CREATE; bildirim function'ı bu sütunları APNs'e koyar)
--   9) (İSTEĞE BAĞLI, aşağıda yorum) cron'u yarım saatte bir çalıştırmak: 10:30 bildirimi için. Yapılmazsa aynı bildirim 11:00'de gider.
--
-- Sıra / uyum:
--   - SQL önce uygulanırsa: yayındaki eski "bildirim" function'ı (Görev 55) eylem / ay sütunlarını görmez, bildirimler eskisi gibi gider
--     (yalnız metinler yeni). Function önce deploy edilirse: eylem yok, uygulama dokununca eskisi gibi rezervasyonu açar.
--   - Uygulama: bildirim_duzeyi_oku yoksa Hesap → Bildirimler'de seçenek görünmez; bakici_depozito_yaz yoksa bakıcının çıkış onayı
--     kaydedilir, depozito kararı için "villa sahibine haber verin" yazar.
--
-- 60.6: başlık villa adı (rapor ve kayıt onayı hariç: kullanıcı başına bir tane), metin ≤ 90 karakter (bildirim_kisa), aynı
-- rezervasyon için aynı gün aynı tür bir kez (anahtar + bildirim_gonderim, Görev 40'taki gibi).
--
-- ---------- Beklenen kuyruk satırları (Türkiye saati) ----------
-- Örnek: Villa Salta; sahip Zeyd ("hepsi"), bakıcı Ahmet. Bugün giriş: Ayşe Kaya (4 kişi; konaklama 8.000 + depozito 5.000,
-- kapora 2.800 alındı → girişte 10.200 alınacak, 5.000 depozito dahil). Bugün çıkış: Can Demir (11.000 ödedi; konaklama 6.000 →
-- elde 5.000 depozito). Yarın giriş: Elif Su (2 kişi). Kasım'da 9 rezervasyon.
--   09:00  Zeyd + Ahmet, villa başına:
--            "Bugün 16:00 giriş · Ayşe Kaya (4 kişi)"                         eylem=rezervasyon  anahtar rez-<id>-g0
--            "Yarın 16:00 giriş · Elif Su (2 kişi)"                           eylem=rezervasyon  anahtar rez-<id>-g1
--            "Can Demir 10:00'da çıkacak · 5.000 ₺ depozito iade edilecek"   eylem=cikis        anahtar cikis1-<id>
--            (eski "Bugün 10:00 çıkış · X" satırı kalktı: aynı çıkış için ikinci bildirimdi)
--   10:30  (çıkış onayı yoksa) Zeyd + Ahmet: "Can Demir çıktı mı? Depozitoyu iade ettiniz mi?"  eylem=cikis  anahtar cikis2-<id>
--            depozito yoksa / kararı girildiyse: "Can Demir çıktı mı? Dokunup onaylayın."
--            cron yarım saatte bir değilse 11:00'de gider (aynı anahtar: iki kez gitmez). Eski 11:00 "çıkış yaptı · villa hazırlığı" KALKTI.
--   15:00  (giriş onayı yoksa) Zeyd + Ahmet: "Ayşe Kaya 1 saat içinde gelecek · Girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)"
--            eylem=yerlestir  anahtar giris1-<id>   (ödeme tamamsa "· Ödeme tamam"; tutar girilmemişse yalnız ilk kısım)
--   18:00  (giriş onayı yoksa) Zeyd + Ahmet: "Ayşe Kaya yerleştirildi mi? Dokunup onaylayın."  eylem=yerlestir  anahtar giris3-<id>
--   Ayın 1'i 10:00  sahiplere, kullanıcı başına bir tane (villa başına değil), başlık "Kasım raporu hazır":
--            "9 rezervasyon · 125.400 ₺ gelir · 18.000 ₺ gider · Kaynak: Airbnb 4, Villasepeti 3, sizin girdiğiniz 2"
--            (90 karakteri geçerse "Kaynak:" yazısı düşer, sonra en az kullanılan kaynaklar "diğer N" olur)
--            rezervasyon yoksa: "Kasım'da rezervasyon yoktu · gider 3.000 ₺"   eylem=rapor  ay=2026-11  anahtar rapor-2026-11
--   Anlık (onaylanınca, onaylayana gitmez):
--            giriş (Ahmet onayladı) → Zeyd: "Ayşe Kaya yerleştirildi · 10.200 ₺ alındı (onaylayan: Ahmet)"
--                                       eksikse "Ayşe Kaya yerleştirildi · 8.000 ₺ alındı · 2.200 ₺ eksik (onaylayan: Ahmet)"
--            giriş (Zeyd onayladı)  → Ahmet: "Ayşe Kaya yerleştirildi"
--            çıkış (Ahmet onayladı) → Zeyd: "Can Demir çıktı · 5.000 ₺ depozito iade edildi (onaylayan: Ahmet)"
--                                       ya da "… · depozitodan 3.000 ₺ kesildi …" / "… · depozito iade edilmedi …"
--            çıkış (Zeyd onayladı)  → Ahmet: "Villa Salta boşaldı · Bir sonraki giriş 9 Aralık 16:00"
--   "Yalnız önemli olanlar" (Zeyd = 'onemli'): sahibi olduğu villalar için yalnız anlık yerleşti / çıktı, aylık rapor ve (yönetici /
--   onaycıysa) kayıt onayı. Ahmet (bakıcı) her zaman hepsini alır; bakıcı olduğu villalarda süzgeç uygulanmaz.
--
-- Uygulamadaki Gelir & gider ile fark (rapor özeti): aynı kurallar (ödemenin önce konaklamaya sayılan kısmı gelir, depozitodan
-- kesilen gelir, gelirler tablosu; giderler; rezervasyon = giriş tarihi o ayda). Farklar: (1) rapor sahibi olunan BÜTÜN villaların
-- toplamı (uygulama villa başına gösterir); (2) rezervasyon_mali satırı olmayan rezervasyonda uygulama kısa konaklama ücretini villa
-- ayarından hesaplar, SQL 0 sayar; (3) aynı gün birden çok ödemede sıra: uygulama listedeki sıra, SQL olusturma zamanı.
-- Kaynak: rezervasyonlar.kaynak; boşsa bağlı dış takvim bloğunun sitesi; ikisi de yoksa ya da "direkt" ise "sizin girdiğiniz".
-- =====================================================================================================

begin;

-- ---------- 0) yardımcılar ----------
create or replace function public.bildirim_tl(x numeric) returns text
language sql immutable as $$ select replace(to_char(round(coalesce(x,0)),'FM999G999G999G999'), ',', '.') || ' ₺' $$;

create or replace function public.bildirim_kisa(t text, n int default 90) returns text
language sql immutable as $$
  select case when t is null or char_length(t) <= n then t else rtrim(left(t, n - 1)) || '…' end
$$;

-- 20 karakteri geçen misafir adı: ilk ad + soyadın baş harfi ("Ayşe Nur Yılmazoğlu Demir" → "Ayşe D.")
create or replace function public.bildirim_ad(m text) returns text
language sql immutable as $$
  select case
    when nullif(btrim(coalesce(m,'')),'') is null then 'Misafir'
    when char_length(btrim(m)) <= 20 then btrim(m)
    else split_part(btrim(m),' ',1) || ' ' || upper(left(regexp_replace(btrim(m),'^.*\s',''),1)) || '.'
  end
$$;

create or replace function public.bildirim_gun(d date) returns text
language sql immutable as $$
  select extract(day from d)::int || ' ' ||
    (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from d)::int]
$$;

-- Uygulamadaki kalemler() (index.html) ile aynı: ara = konaklama + ek ücret, dep = rezervasyonun depozitosu (yoksa villanınki),
-- od = alınan ödemeler; kalan = ara + dep − od; kalan_dep = kalanın depozito kısmı; elde_dep = alınan − konaklama (tutar girilmediyse 0)
create or replace function public.bildirim_rez_para(p_rez uuid)
returns table(ara bigint, dep bigint, od bigint, kalan bigint, kalan_dep bigint, elde_dep bigint, dep_durum text)
language sql stable security definer set search_path = public as $$
  select x.ara, x.dep, x.od,
         greatest(0, x.ara + x.dep - x.od),
         least(x.dep, greatest(0, greatest(0, x.ara + x.dep - x.od) - greatest(0, x.ara - x.od))),
         case when x.geceler > 0 then greatest(0, x.od - x.ara) else 0 end,
         x.dep_durum
    from (select coalesce(mm.tutar,0) as geceler,
                 coalesce(mm.tutar,0) + coalesce(mm.ek_ucret,0) as ara,
                 coalesce(mm.depozito_tutar,
                   coalesce(nullif(regexp_replace(coalesce(v.bilgi->>'depozito',''),'[^0-9]','','g'),'')::bigint,0)) as dep,
                 (select coalesce(sum(o.tutar),0) from odemeler o where o.rezervasyon_id = r.id)::bigint as od,
                 mm.depozito_durum as dep_durum
            from rezervasyonlar r
            join villalar v on v.id = r.villa_id
            left join rezervasyon_mali mm on mm.rezervasyon_id = r.id
           where r.id = p_rez) x
$$;
revoke all on function public.bildirim_rez_para(uuid) from public, anon, authenticated;

-- ---------- 1) 60.4 bildirim düzeyi ----------
alter table public.profiller add column if not exists bildirim_duzeyi text not null default 'hepsi';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiller_bildirim_duzeyi_check') then
    alter table public.profiller add constraint profiller_bildirim_duzeyi_check check (bildirim_duzeyi in ('hepsi','onemli'));
  end if;
end $$;

create or replace function public.bildirim_duzeyi_oku() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select p.bildirim_duzeyi from profiller p where p.id = auth.uid()), 'hepsi')
$$;
revoke all on function public.bildirim_duzeyi_oku() from public, anon;
grant execute on function public.bildirim_duzeyi_oku() to authenticated;

-- yalnız kendi satırı (profiller'in RLS / güncelleme izinleri değişmez)
create or replace function public.bildirim_duzeyi_yaz(p_duzey text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  if p_duzey is null or p_duzey not in ('hepsi','onemli') then raise exception 'gecersiz duzey'; end if;
  update profiller set bildirim_duzeyi = p_duzey where id = auth.uid();
  if not found then raise exception 'profil yok'; end if;
  return p_duzey;
end $$;
revoke all on function public.bildirim_duzeyi_yaz(text) from public, anon;
grant execute on function public.bildirim_duzeyi_yaz(text) to authenticated;

-- ---------- 2) 60.3 çıkışta depozito kararı (bakıcı da yazabilsin) ----------
-- p_durum: 'iade' (tamamı iade) | 'kesildi' (p_kesilen kadar kesildi) | 'tutuldu' (hiç iade edilmedi; kesilen = eldeki depozito)
-- Sahip uygulamada eskisi gibi kendi senkronuyla yazar; bu RPC bakıcı için (villaya erişimi olan herkes çağırabilir).
create or replace function public.bakici_depozito_yaz(p_rez uuid, p_durum text, p_kesilen bigint default 0, p_not text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_villa uuid; kes bigint; para_ record;
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  select r.villa_id into v_villa from rezervasyonlar r where r.id = p_rez;
  if v_villa is null then raise exception 'rezervasyon yok'; end if;
  if not exists (select 1 from villa_erisim e where e.villa_id = v_villa and e.kullanici = auth.uid()) then
    raise exception 'Yetkiniz yok';
  end if;
  if p_durum is null or p_durum not in ('iade','kesildi','tutuldu') then raise exception 'gecersiz durum'; end if;
  select * into para_ from bildirim_rez_para(p_rez);
  kes := case p_durum when 'iade' then 0
                      when 'tutuldu' then greatest(coalesce(para_.elde_dep,0), 0)
                      else greatest(0, coalesce(p_kesilen,0)) end;
  if p_durum = 'kesildi' and (kes <= 0 or (coalesce(para_.elde_dep,0) > 0 and kes > para_.elde_dep)) then
    raise exception 'gecersiz tutar';
  end if;
  insert into rezervasyon_mali (rezervasyon_id, villa_id, depozito_durum, depozito_kesilen, depozito_not, depozito_islem_tarih)
  values (p_rez, v_villa, p_durum, kes, left(nullif(btrim(coalesce(p_not,'')),''),120), (timezone('Europe/Istanbul', now()))::date)
  on conflict (rezervasyon_id) do update
    set depozito_durum = excluded.depozito_durum, depozito_kesilen = excluded.depozito_kesilen,
        depozito_not = excluded.depozito_not, depozito_islem_tarih = excluded.depozito_islem_tarih;
  return kes;
end $$;
revoke all on function public.bakici_depozito_yaz(uuid,text,bigint,text) from public, anon;
grant execute on function public.bakici_depozito_yaz(uuid,text,bigint,text) to authenticated;

-- ---------- 3) anlık bildirim satırına eylem ----------
alter table public.bildirim_anlik
  add column if not exists eylem text,
  add column if not exists villa_id uuid,
  add column if not exists rezervasyon_id uuid,
  add column if not exists tur text;

-- ---------- 4) 60.2 yerleşme bildirimi ----------
create or replace function public.yerlesme_bildir() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_ad text; para_ record; girdi bigint; onaylayan text; m_ad text; m_sahip text; m_diger text; isaretleyen uuid;
begin
  if new.giris_onay is null or old.giris_onay is not null then return new; end if;
  isaretleyen := coalesce(auth.uid(), new.giris_onaylayan);

  select v.ad into v_ad from villalar v where v.id = new.villa_id;
  select * into para_ from bildirim_rez_para(new.id);
  -- girişte alınan: onay günü (Türkiye) kaydedilen ödemeler (uygulama ödemeyi onaydan ÖNCE yazar)
  select coalesce(sum(o.tutar),0) into girdi from odemeler o
   where o.rezervasyon_id = new.id and o.tarih = (timezone('Europe/Istanbul', new.giris_onay))::date;
  select nullif(split_part(btrim(coalesce(pr.ad,'')),' ',1),'') into onaylayan from profiller pr where pr.id = isaretleyen;

  m_ad := bildirim_ad(new.misafir);
  m_diger := m_ad || ' yerleştirildi';
  if para_.ara + para_.dep = 0 then m_sahip := m_diger;
  elsif girdi > 0 and para_.kalan = 0 then m_sahip := m_ad || ' yerleştirildi · ' || bildirim_tl(girdi) || ' alındı';
  elsif girdi > 0 then m_sahip := m_ad || ' yerleştirildi · ' || bildirim_tl(girdi) || ' alındı · ' || bildirim_tl(para_.kalan) || ' eksik';
  elsif para_.kalan = 0 then m_sahip := m_ad || ' yerleştirildi · ödeme önceden tamamdı';
  else m_sahip := m_ad || ' yerleştirildi · ödeme alınmadı · ' || bildirim_tl(para_.kalan) || ' eksik';
  end if;
  if onaylayan is not null and char_length(m_sahip || ' (onaylayan: ' || onaylayan || ')') <= 90 then
    m_sahip := m_sahip || ' (onaylayan: ' || onaylayan || ')';
  end if;

  insert into bildirim_anlik (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
  select e.kullanici, v_ad, bildirim_kisa(case when e.rol = 'sahip' then m_sahip else m_diger end), 'yer-' || new.id,
         'rezervasyon', new.villa_id, new.id, 'yerlesti'
    from villa_erisim e
   where e.villa_id = new.villa_id
     and e.kullanici is distinct from isaretleyen;       -- işaretleyen kişiye gitmez

  if found then perform public.bildirim_tetikle(); end if;   -- pg_net: istek commit sonrası gider
  return new;
end $$;
revoke all on function public.yerlesme_bildir() from public, anon, authenticated;
-- tr_yerlesme_bildir (Görev 40) aynen kalır; fonksiyonun yeni hâlini çağırır.

-- ---------- 5) 60.3 çıkış bildirimi ----------
create or replace function public.cikis_bildir() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_ad text; para_ record; dd text; dk bigint; onaylayan text; m_ad text; m_sahip text; m_bakici text;
  sonraki date; cikis_gun date; elde bigint; isaretleyen uuid;
begin
  if new.cikis_onay is null or old.cikis_onay is not null then return new; end if;
  isaretleyen := coalesce(auth.uid(), new.cikis_onaylayan);
  cikis_gun := (timezone('Europe/Istanbul', new.cikis_onay))::date;

  select v.ad into v_ad from villalar v where v.id = new.villa_id;
  select * into para_ from bildirim_rez_para(new.id);
  select mm.depozito_durum, coalesce(mm.depozito_kesilen,0) into dd, dk from rezervasyon_mali mm where mm.rezervasyon_id = new.id;
  select nullif(split_part(btrim(coalesce(pr.ad,'')),' ',1),'') into onaylayan from profiller pr where pr.id = isaretleyen;
  elde := case when para_.elde_dep > 0 then para_.elde_dep else para_.dep end;

  m_ad := bildirim_ad(new.misafir);
  m_sahip := m_ad || ' çıktı' || case
    when dd = 'iade'    then ' · ' || case when elde > 0 then bildirim_tl(elde) || ' ' else '' end || 'depozito iade edildi'
    when dd = 'kesildi' then ' · depozitodan ' || bildirim_tl(dk) || ' kesildi'
    when dd = 'tutuldu' then ' · depozito iade edilmedi'
    when para_.elde_dep > 0 then ' · depozito iadesi girilmedi'
    else '' end;
  if onaylayan is not null and char_length(m_sahip || ' (onaylayan: ' || onaylayan || ')') <= 90 then
    m_sahip := m_sahip || ' (onaylayan: ' || onaylayan || ')';
  end if;

  select min(r2.baslangic) into sonraki from rezervasyonlar r2
   where r2.villa_id = new.villa_id and r2.id <> new.id and r2.baslangic >= cikis_gun;
  m_bakici := v_ad || ' boşaldı · ' || case
    when sonraki is null then 'Yaklaşan giriş yok'
    when sonraki = cikis_gun then 'Bir sonraki giriş bugün 16:00'
    when sonraki = cikis_gun + 1 then 'Bir sonraki giriş yarın 16:00'
    else 'Bir sonraki giriş ' || bildirim_gun(sonraki) || ' 16:00' end;

  insert into bildirim_anlik (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
  select e.kullanici, v_ad, bildirim_kisa(case when e.rol = 'sahip' then m_sahip else m_bakici end), 'cik-' || new.id,
         'rezervasyon', new.villa_id, new.id, case when e.rol = 'sahip' then 'cikti' else 'hazirlik' end
    from villa_erisim e
   where e.villa_id = new.villa_id
     and e.kullanici is distinct from isaretleyen;       -- işaretleyen kişiye gitmez

  if found then perform public.bildirim_tetikle(); end if;
  return new;
end $$;
revoke all on function public.cikis_bildir() from public, anon, authenticated;

drop trigger if exists tr_cikis_bildir on public.rezervasyonlar;
create trigger tr_cikis_bildir after update of cikis_onay on public.rezervasyonlar
  for each row execute function public.cikis_bildir();

-- ---------- 60.5 aylık rapor özeti (Gelir & gider ile aynı kurallar; farklar dosyanın başında) ----------
create or replace function public.bildirim_rapor_ozet(p_kullanici uuid, p_bas date, p_bit date)
returns table(o_rez_say int, o_gelir bigint, o_gider bigint, o_villa uuid, o_metin text)
language plpgsql stable security definer set search_path = public as $$
declare
  k_ad text[]; k_say int[]; kn int; i int; temel text; liste text; aday text; ay_ad text; ay_ek text;
begin
  ay_ad := (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from p_bas)::int];
  ay_ek := (array['''ta','''ta','''ta','''da','''ta','''da','''da','''ta','''de','''de','''da','''ta'])[extract(month from p_bas)::int];

  select x.a, x.b, x.c, x.d into o_rez_say, o_gelir, o_gider, o_villa from (
  with vl as (
    select v.id, v.olusturma from villalar v join villa_erisim e on e.villa_id = v.id
     where e.kullanici = p_kullanici and e.rol = 'sahip' and v.silindi_tarih is null
  ), rz as (
    select r.id, r.villa_id, r.baslangic, r.bitis,
           coalesce(mm.tutar,0) as geceler, coalesce(mm.tutar,0) + coalesce(mm.ek_ucret,0) as konaklama,
           mm.depozito_durum, coalesce(mm.depozito_kesilen,0) as kesilen, mm.depozito_islem_tarih
      from rezervasyonlar r join vl on vl.id = r.villa_id
      left join rezervasyon_mali mm on mm.rezervasyon_id = r.id
  ), od as (
    select o.tarih, o.tutar, z.geceler, z.konaklama,
           coalesce(sum(o.tutar) over (partition by o.rezervasyon_id order by o.tarih, o.olusturma, o.id
                                       rows between unbounded preceding and 1 preceding), 0) as onceki
      from odemeler o join rz z on z.id = o.rezervasyon_id
  )
  select (select count(*) from rz where rz.baslangic between p_bas and p_bit)::int as a,
         ( (select coalesce(sum(case when od.geceler > 0 then greatest(0, least(od.tutar, od.konaklama - od.onceki)) else od.tutar end),0)
              from od where od.tarih between p_bas and p_bit)
         + (select coalesce(sum(rz.kesilen),0) from rz
             where rz.kesilen > 0 and rz.depozito_durum is not null and coalesce(rz.depozito_islem_tarih, rz.bitis) between p_bas and p_bit)
         + (select coalesce(sum(g.tutar),0) from gelirler g join vl on vl.id = g.villa_id where g.tarih between p_bas and p_bit) )::bigint as b,
         (select coalesce(sum(g.tutar),0) from giderler g join vl on vl.id = g.villa_id where g.tarih between p_bas and p_bit)::bigint as c,
         (select vl.id from vl order by (select count(*) from rz where rz.villa_id = vl.id and rz.baslangic between p_bas and p_bit) desc,
                 vl.olusturma nulls last, vl.id limit 1) as d
  ) x;

  if o_rez_say = 0 then
    o_metin := ay_ad || ay_ek || ' rezervasyon yoktu' || case when o_gider > 0 then ' · gider ' || bildirim_tl(o_gider) else '' end;
    return next; return;
  end if;

  -- kaynaklar: çoktan aza, "sizin girdiğiniz" en sonda
  select array_agg(t.ad order by (t.ad = 'sizin girdiğiniz'), t.n desc, t.ad), array_agg(t.n order by (t.ad = 'sizin girdiğiniz'), t.n desc, t.ad)
    into k_ad, k_say
    from (select case coalesce(r.kaynak, (select dt.kaynak from dis_bloklar b join dis_takvimler dt on dt.id = b.takvim_id
                                            where b.bagli_rezervasyon = r.id order by b.id limit 1))
                   when 'airbnb' then 'Airbnb' when 'booking' then 'Booking' when 'vrbo' then 'Vrbo'
                   when 'villasepeti' then 'Villasepeti' when 'tatilsepeti' then 'Tatilsepeti' when 'kalkanvilla' then 'Kalkan Villa'
                   when 'villapaketi' then 'Villa Paketi' when 'tatilkentim' then 'Tatilkentim' when 'tavsiye' then 'Tavsiye'
                   when 'diger' then 'Diğer' else 'sizin girdiğiniz' end as ad,
                 count(*)::int as n
            from rezervasyonlar r
            join villa_erisim e on e.villa_id = r.villa_id and e.kullanici = p_kullanici and e.rol = 'sahip'
            join villalar v on v.id = r.villa_id and v.silindi_tarih is null
           where r.baslangic between p_bas and p_bit
           group by 1) t;

  temel := o_rez_say || ' rezervasyon · ' || bildirim_tl(o_gelir) || ' gelir · ' || bildirim_tl(o_gider) || ' gider';
  kn := coalesce(array_length(k_ad,1),0);
  o_metin := temel;
  -- en uzun sığan biçim: "· Kaynak: hepsi" → "· hepsi" → ilk i tanesi + "diğer N"
  for i in reverse kn..1 loop
    liste := array_to_string((select array_agg(k_ad[j] || ' ' || k_say[j] order by j) from generate_series(1,i) j), ', ');
    if i < kn then
      liste := liste || ', diğer ' || (select sum(k_say[j]) from generate_series(i+1,kn) j);
    end if;
    aday := temel || ' · Kaynak: ' || liste;
    if char_length(aday) <= 90 then o_metin := aday; exit; end if;
    aday := temel || ' · ' || liste;
    if char_length(aday) <= 90 then o_metin := aday; exit; end if;
  end loop;
  return next;
end $$;
revoke all on function public.bildirim_rapor_ozet(uuid,date,date) from public, anon, authenticated;

-- ---------- 6) kuyruk (saat dışarıdan: denenebilsin) ----------
-- _kuyruk: bu turda gidecekler. tur: hatirlatma | cikis_hatirlatma | cikis_soru | giris_soru | rapor | onay | yerlesti | cikti | hazirlik
create or replace function public.bildirim_kuyrugu_hazirla(p_simdi timestamp)
returns void
language plpgsql security definer set search_path = public as $$
declare
  bugun date := p_simdi::date;
  saat int := extract(hour from p_simdi)::int;
  dakika int := extract(minute from p_simdi)::int;
  gun_no int := extract(day from p_simdi)::int;
  ay_bas date; ay_bit date;
begin
  create temporary table if not exists _kuyruk (
    kullanici uuid, baslik text, metin text, anahtar text,
    eylem text, villa_id uuid, rezervasyon_id uuid, ay text, tur text, anlik_id bigint) on commit drop;
  delete from _kuyruk where true;

  -- 09:00 hatırlatmalar: bugün / yarın giriş, yarın çıkış (dokununca rezervasyon) + bugün çıkış (dokununca çıkış penceresi)
  if saat = 9 then
    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
    select e.kullanici, v.ad,
      bildirim_kisa(case
        when r.baslangic = bugun     then 'Bugün 16:00 giriş · '  || bildirim_ad(r.misafir) || coalesce(' (' || r.kisi || ' kişi)','')
        when r.baslangic = bugun + 1 then 'Yarın 16:00 giriş · '  || bildirim_ad(r.misafir) || coalesce(' (' || r.kisi || ' kişi)','')
        else 'Yarın 10:00 çıkış · ' || bildirim_ad(r.misafir) end),
      'rez-' || r.id || '-' || case when r.baslangic = bugun then 'g0' when r.baslangic = bugun + 1 then 'g1' else 'c1' end,
      'rezervasyon', r.villa_id, r.id, 'hatirlatma'
    from rezervasyonlar r
    join villalar v on v.id = r.villa_id and v.silindi_tarih is null
    join villa_erisim e on e.villa_id = r.villa_id
    where r.baslangic in (bugun, bugun + 1) or r.bitis = bugun + 1;

    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
    select e.kullanici, v.ad,
      bildirim_kisa(bildirim_ad(r.misafir) || ' 10:00''da çıkacak' ||
        case when pp.elde_dep > 0 then ' · ' || bildirim_tl(pp.elde_dep) || ' depozito iade edilecek' else '' end),
      'cikis1-' || r.id, 'cikis', r.villa_id, r.id, 'cikis_hatirlatma'
    from rezervasyonlar r
    join villalar v on v.id = r.villa_id and v.silindi_tarih is null
    join villa_erisim e on e.villa_id = r.villa_id
    cross join lateral bildirim_rez_para(r.id) pp
    where r.bitis = bugun and r.baslangic < bugun and r.cikis_onay is null;
  end if;

  -- 10:30 (cron yarım saatte bir değilse 11:00): çıkış onayı yoksa sor. Eski 11:00 "çıkış yaptı · villa hazırlığı" kalktı.
  if (saat = 10 and dakika >= 30) or saat = 11 then
    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
    select e.kullanici, v.ad,
      bildirim_kisa(bildirim_ad(r.misafir) || ' çıktı mı? ' ||
        case when pp.elde_dep > 0 and pp.dep_durum is null then 'Depozitoyu iade ettiniz mi?' else 'Dokunup onaylayın.' end),
      'cikis2-' || r.id, 'cikis', r.villa_id, r.id, 'cikis_soru'
    from rezervasyonlar r
    join villalar v on v.id = r.villa_id and v.silindi_tarih is null
    join villa_erisim e on e.villa_id = r.villa_id
    cross join lateral bildirim_rez_para(r.id) pp
    where r.bitis = bugun and r.baslangic < bugun and r.cikis_onay is null;
  end if;

  -- 15:00: 1 saat kala; girişte alınacak tutar (depozito dahil). Yerleştirildiyse gitmez.
  if saat = 15 then
    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
    select e.kullanici, v.ad,
      bildirim_kisa(bildirim_ad(r.misafir) || ' 1 saat içinde gelecek' || case
        when pp.ara + pp.dep = 0 then ''
        when pp.kalan = 0 then ' · Ödeme tamam'
        else ' · Girişte alınacak ' || bildirim_tl(pp.kalan) ||
             case when pp.kalan_dep > 0 then ' (' || bildirim_tl(pp.kalan_dep) || ' depozito dahil)' else '' end
        end),
      'giris1-' || r.id, 'yerlestir', r.villa_id, r.id, 'giris_soru'
    from rezervasyonlar r
    join villalar v on v.id = r.villa_id and v.silindi_tarih is null
    join villa_erisim e on e.villa_id = r.villa_id
    cross join lateral bildirim_rez_para(r.id) pp
    where r.baslangic = bugun and r.giris_onay is null;
  end if;

  -- 18:00: hâlâ yerleştirilmediyse
  if saat = 18 then
    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur)
    select e.kullanici, v.ad, bildirim_kisa(bildirim_ad(r.misafir) || ' yerleştirildi mi? Dokunup onaylayın.'),
      'giris3-' || r.id, 'yerlestir', r.villa_id, r.id, 'giris_soru'
    from rezervasyonlar r
    join villalar v on v.id = r.villa_id and v.silindi_tarih is null
    join villa_erisim e on e.villa_id = r.villa_id
    where r.baslangic = bugun and r.giris_onay is null;
  end if;

  -- ayın 1'i 10:00: geçen ayın özeti, sahip olan her kullanıcıya bir tane
  if gun_no = 1 and saat = 10 then
    ay_bit := bugun - 1;
    ay_bas := date_trunc('month', ay_bit)::date;
    insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, ay, tur)
    select u.kullanici,
      (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from ay_bas)::int]
        || ' raporu hazır',
      bildirim_kisa(o.o_metin), 'rapor-' || to_char(ay_bas,'YYYY-MM'), 'rapor', o.o_villa, null, to_char(ay_bas,'YYYY-MM'), 'rapor'
    from (select distinct e.kullanici from villa_erisim e
            join villalar v on v.id = e.villa_id and v.silindi_tarih is null
           where e.rol = 'sahip') u
    cross join lateral bildirim_rapor_ozet(u.kullanici, ay_bas, ay_bit) o;
  end if;

  -- kayıt onayı (Görev 40'taki gibi)
  insert into _kuyruk (kullanici, baslik, metin, anahtar, tur)
  select y.id, 'Villa Takvimim',
    bildirim_kisa('Yeni kayıt onay bekliyor: ' || coalesce(p.eposta,'(e-posta yok)')),
    'onay-' || p.id, 'onay'
  from profiller p
  cross join profiller y
  where p.onay = false and p.askida = false
    and (y.yonetici = true or y.onayci = true)
    and y.onay = true and y.askida = false;

  -- anlık bildirimler (yerleşti / çıktı / villa boşaldı)
  insert into _kuyruk (kullanici, baslik, metin, anahtar, eylem, villa_id, rezervasyon_id, tur, anlik_id)
  select b.kullanici, b.baslik, b.metin, b.anahtar, b.eylem, b.villa_id, b.rezervasyon_id, coalesce(b.tur,'yerlesti'), b.id
    from bildirim_anlik b
   where b.gonderildi is null and b.olusturma > now() - interval '1 day';

  -- 60.4 "Yalnız önemli olanlar": SAHİBİ olduğu villalar için yalnız yerleşti / çıktı / rapor / kayıt onayı
  delete from _kuyruk k
   using profiller p, villa_erisim e
   where p.id = k.kullanici and p.bildirim_duzeyi = 'onemli'
     and coalesce(k.tur,'') not in ('yerlesti','cikti','rapor','onay')
     and e.kullanici = k.kullanici and e.villa_id = k.villa_id and e.rol = 'sahip';
end $$;
revoke all on function public.bildirim_kuyrugu_hazirla(timestamp) from public, anon, authenticated;

-- ---------- 7) kuyruk (Web Push dönüşü Görev 40'takiyle aynı) ----------
create or replace function public.bildirim_kuyrugu()
returns table(kullanici uuid, baslik text, metin text, anahtar text, adres text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
declare
  bugun date := (timezone('Europe/Istanbul', now()))::date;
begin
  perform public.bildirim_kuyrugu_hazirla(timezone('Europe/Istanbul', now()));

  -- bu turda okunan anlık satırlar (ve 1 günden eskiler) gönderildi sayılır
  update bildirim_anlik set gonderildi = now()
   where gonderildi is null
     and (id in (select k.anlik_id from _kuyruk k where k.anlik_id is not null) or olusturma <= now() - interval '1 day');

  delete from _kuyruk k using bildirim_gonderim b
   where b.kullanici = k.kullanici and b.anahtar = k.anahtar and b.gun = bugun;

  insert into bildirim_gonderim (kullanici, anahtar, gun)
  select distinct k.kullanici, k.anahtar, bugun from _kuyruk k
  on conflict do nothing;

  return query
    select k.kullanici, k.baslik, k.metin, k.anahtar, a.adres, a.p256dh, a.auth
    from _kuyruk k
    join push_abonelik a on a.kullanici = k.kullanici
    join profiller p2 on p2.id = k.kullanici and p2.onay = true;
end $$;
revoke all on function public.bildirim_kuyrugu() from public, anon, authenticated;

-- ---------- 8) web + apns (eylem ve ay eklendi) ----------
drop function if exists public.bildirim_kuyrugu_tum();
create function public.bildirim_kuyrugu_tum()
returns table(tur text, kullanici uuid, baslik text, metin text, anahtar text,
              adres text, p256dh text, auth text, token text, ortam text, villa_id uuid, rezervasyon_id uuid,
              eylem text, ay text)
language plpgsql security definer set search_path = public as $$
begin
  return query
    select 'web'::text, w.kullanici, w.baslik, w.metin, w.anahtar, w.adres, w.p256dh, w.auth,
           null::text, null::text, null::uuid, null::uuid, null::text, null::text
      from public.bildirim_kuyrugu() w;
  -- APNs: aynı işlemde doldurulan _kuyruk × cihaz token'ları (dinamik SQL: geçici tablo her çağrıda yeniden oluşur)
  return query execute $q$
    select 'apns'::text, k.kullanici, k.baslik, k.metin, k.anahtar, null::text, null::text, null::text,
           c.token, c.ortam, coalesce(k.villa_id, r.villa_id), coalesce(k.rezervasyon_id, r.id), k.eylem, k.ay
      from _kuyruk k
      join cihaz_token c on c.kullanici = k.kullanici
      join profiller p2 on p2.id = k.kullanici and p2.onay = true
      left join rezervasyonlar r
        on k.rezervasyon_id is null
       and r.id = (substring(k.anahtar from '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'))::uuid
  $q$;
end $$;
revoke all on function public.bildirim_kuyrugu_tum() from public, anon, authenticated;   -- yalnız service_role (Edge Function)

notify pgrst, 'reload schema';
commit;

-- ---------- 9) İSTEĞE BAĞLI: 10:30 için cron'u yarım saatte bir çalıştır ----------
-- Önce bakın: select jobid, jobname, schedule, command from cron.job where command ilike '%functions/v1/bildirim%';
-- Saatlik ise (örn. '0 * * * *'):
--   select cron.alter_job(jobid, schedule => '0,30 * * * *') from cron.job where command ilike '%functions/v1/bildirim%';
-- Yarım saatte de çalışınca saatlik bildirimler (09, 15, 18, rapor) aynı anahtarla bir kez gider (bildirim_gonderim); yalnız
-- 10:30 sorusu ve anlık bildirimler bundan yararlanır. Yapılmazsa 10:30 sorusu 11:00'de gider.

-- ---------- kontrol ----------
-- select column_name, data_type, column_default from information_schema.columns
--  where table_schema = 'public' and table_name = 'profiller' and column_name = 'bildirim_duzeyi';
-- select tgname from pg_trigger where tgname in ('tr_yerlesme_bildir','tr_cikis_bildir');

-- =====================================================================================================
-- DENEME (geri alınır): bu bloğu ayrı çalıştırın. İki sahte kullanıcı (sahip, bakıcı) ve iki sahte villa kurar, saatleri
-- bildirim_kuyrugu_hazirla ile dener, tetikleyicileri çalıştırır; beklenenden farklıysa hata verir. Sonunda ROLLBACK: hiçbir şey kalmaz.
-- (pg_net istekleri de işlemle birlikte geri alınır.)
-- =====================================================================================================
/*
begin;
do $$
declare
  s uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  v1 uuid := gen_random_uuid(); v2 uuid := gen_random_uuid();
  ra uuid := gen_random_uuid(); rb uuid := gen_random_uuid(); rc uuid := gen_random_uuid();
  ra2 uuid := gen_random_uuid(); rb2 uuid := gen_random_uuid(); re uuid := gen_random_uuid(); rf uuid := gen_random_uuid();
  bugun date := (timezone('Europe/Istanbul', now()))::date;
  gecen date := date '2020-01-01';   -- rapor dönemi: Ocak 2020 (bugüne yakın deneme rezervasyonlarıyla karışmasın)
  ilk date := date '2020-02-01';     -- rapor günü (ayın 1'i)
  n int; t text;
begin
  -- kullanıcılar (auth.users'a sahte satır; profiller tetikleyiciyle oluşmuşsa güncellenir)
  insert into auth.users (id, instance_id, aud, role, email) values
    (s, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'deneme60-sahip@example.invalid'),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'deneme60-bakici@example.invalid');
  insert into profiller (id, ad, onay, askida) values (s, 'Zeyd Deneme', true, false), (b, 'Ahmet Deneme', true, false)
    on conflict (id) do update set ad = excluded.ad, onay = true, askida = false;

  insert into villalar (id, sahip, ad, bilgi) values (v1, s, 'Villa Deneme60', '{"depozito":"5000"}'), (v2, s, 'Villa Deneme60B', '{}');
  insert into villa_erisim (villa_id, kullanici, rol) values (v1, s, 'sahip'), (v1, b, 'bakici'), (v2, s, 'sahip'), (v2, b, 'bakici')
    on conflict (villa_id, kullanici) do update set rol = excluded.rol;

  -- v1: A bugün giriş (8.000 + 5.000 depozito, kapora 2.800) · B bugün çıkış (6.000, 11.000 ödedi → elde 5.000)
  -- v2: C yarın giriş
  insert into rezervasyonlar (id, villa_id, baslangic, bitis, misafir, kisi) values
    (ra, v1, bugun, bugun + 3, 'Deneme Giriş', 4),
    (rb, v1, bugun - 3, bugun, 'Deneme Çıkış', 2),
    (rc, v2, bugun + 1, bugun + 4, 'Deneme Yarın', 2);
  insert into rezervasyon_mali (rezervasyon_id, villa_id, tutar, ek_ucret, depozito_tutar) values
    (ra, v1, 8000, 0, 5000), (rb, v1, 6000, 0, 5000), (rc, v2, 7000, 0, 0);
  insert into odemeler (villa_id, rezervasyon_id, tutar, tarih, aciklama) values
    (v1, ra, 2800, bugun - 30, 'kapora'), (v1, rb, 11000, bugun - 3, null);

  -- 09:00: kişi başına 3 satır (A g0, C g1, B cikis1), toplam 6
  perform bildirim_kuyrugu_hazirla(bugun + time '09:00');
  select count(*) into n from _kuyruk where kullanici in (s, b) and tur in ('hatirlatma','cikis_hatirlatma');
  if n <> 6 then raise exception '09:00 beklenen 6 satır, gelen %', n; end if;
  select metin into t from _kuyruk where kullanici = s and anahtar = 'cikis1-' || rb;
  if t is distinct from 'Deneme Çıkış 10:00''da çıkacak · 5.000 ₺ depozito iade edilecek' then raise exception '09:00 çıkış metni: %', t; end if;
  select metin into t from _kuyruk where kullanici = b and anahtar = 'rez-' || ra || '-g0';
  if t is distinct from 'Bugün 16:00 giriş · Deneme Giriş (4 kişi)' then raise exception '09:00 giriş metni: %', t; end if;
  select metin into t from _kuyruk where kullanici = s and anahtar = 'rez-' || rc || '-g1';
  if t is distinct from 'Yarın 16:00 giriş · Deneme Yarın (2 kişi)' then raise exception '09:00 yarın metni: %', t; end if;
  if exists (select 1 from _kuyruk where kullanici in (s,b) and metin like 'Bugün 10:00 çıkış%') then raise exception 'eski c0 satırı'; end if;

  -- 10:30 ve 11:00: B için "çıktı mı?"; 11:00'de "çıkış yaptı · villa hazırlığı" YOK
  perform bildirim_kuyrugu_hazirla(bugun + time '10:30');
  select count(*) into n from _kuyruk where kullanici in (s, b) and tur = 'cikis_soru' and eylem = 'cikis';
  if n <> 2 then raise exception '10:30 beklenen 2 satır, gelen %', n; end if;
  select metin into t from _kuyruk where kullanici = b and anahtar = 'cikis2-' || rb;
  if t is distinct from 'Deneme Çıkış çıktı mı? Depozitoyu iade ettiniz mi?' then raise exception '10:30 metni: %', t; end if;
  perform bildirim_kuyrugu_hazirla(bugun + time '10:00');
  if exists (select 1 from _kuyruk where kullanici in (s,b) and tur = 'cikis_soru') then raise exception '10:00 soru erken'; end if;
  perform bildirim_kuyrugu_hazirla(bugun + time '11:00');
  if exists (select 1 from _kuyruk where kullanici in (s,b) and metin like '%villa hazırlığı%') then raise exception 'eski 11:00 satırı'; end if;

  -- 15:00: A için tutarlı soru
  perform bildirim_kuyrugu_hazirla(bugun + time '15:00');
  select count(*) into n from _kuyruk where kullanici in (s, b) and tur = 'giris_soru' and eylem = 'yerlestir';
  if n <> 2 then raise exception '15:00 beklenen 2 satır, gelen %', n; end if;
  select metin into t from _kuyruk where kullanici = s and anahtar = 'giris1-' || ra;
  if t is distinct from 'Deneme Giriş 1 saat içinde gelecek · Girişte alınacak 10.200 ₺ (5.000 ₺ depozito dahil)' then
    raise exception '15:00 metni: %', t; end if;

  -- 18:00
  perform bildirim_kuyrugu_hazirla(bugun + time '18:00');
  select metin into t from _kuyruk where kullanici = b and anahtar = 'giris3-' || ra;
  if t is distinct from 'Deneme Giriş yerleştirildi mi? Dokunup onaylayın.' then raise exception '18:00 metni: %', t; end if;

  -- 60.4: sahip "yalnız önemli" → 09 / 10:30 / 15 / 18'de sahibe hiçbir şey; bakıcıya aynen
  update profiller set bildirim_duzeyi = 'onemli' where id = s;
  perform bildirim_kuyrugu_hazirla(bugun + time '09:00');
  if exists (select 1 from _kuyruk where kullanici = s and tur <> 'onay') then raise exception 'onemli: sahibe 09:00 gitti'; end if;
  select count(*) into n from _kuyruk where kullanici = b and tur in ('hatirlatma','cikis_hatirlatma');
  if n <> 3 then raise exception 'onemli: bakıcıya 3 satır beklenirdi, gelen %', n; end if;
  perform bildirim_kuyrugu_hazirla(bugun + time '15:00');
  if exists (select 1 from _kuyruk where kullanici = s and tur <> 'onay') then raise exception 'onemli: sahibe 15:00 gitti'; end if;

  -- 60.2 anlık: bakıcı ödemeyi alıp yerleştirir (ödeme önce, onay sonra) → sahibe tutar + onaylayan
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  insert into odemeler (villa_id, rezervasyon_id, tutar, tarih, aciklama) values (v1, ra, 10200, bugun, 'Bakıcı aldı');
  update rezervasyonlar set giris_onay = now(), giris_onaylayan = b where id = ra;
  select metin into t from bildirim_anlik where rezervasyon_id = ra and kullanici = s;
  if t is distinct from 'Deneme Giriş yerleştirildi · 10.200 ₺ alındı (onaylayan: Ahmet)' then raise exception 'yerleşti (tam): %', t; end if;
  if exists (select 1 from bildirim_anlik where rezervasyon_id = ra and kullanici = b) then raise exception 'onaylayana gitti'; end if;

  -- eksik ödeme: v2'de bugün giriş, 8.000 alındı, 2.200 eksik
  insert into rezervasyonlar (id, villa_id, baslangic, bitis, misafir, kisi) values (ra2, v2, bugun, bugun + 1, 'Deneme Eksik', 2);
  insert into rezervasyon_mali (rezervasyon_id, villa_id, tutar, ek_ucret, depozito_tutar) values (ra2, v2, 5200, 0, 5000);
  insert into odemeler (villa_id, rezervasyon_id, tutar, tarih) values (v2, ra2, 8000, bugun);
  update rezervasyonlar set giris_onay = now(), giris_onaylayan = b where id = ra2;
  select metin into t from bildirim_anlik where rezervasyon_id = ra2 and kullanici = s;
  if t is distinct from 'Deneme Eksik yerleştirildi · 8.000 ₺ alındı · 2.200 ₺ eksik (onaylayan: Ahmet)' then raise exception 'yerleşti (eksik): %', t; end if;

  -- 60.3 anlık: bakıcı depozitodan 3.000 keser, sonra çıkışı onaylar → sahibe
  insert into rezervasyonlar (id, villa_id, baslangic, bitis, misafir, kisi) values (rb2, v2, bugun - 2, bugun, 'Deneme Çıkış2', 2);
  insert into rezervasyon_mali (rezervasyon_id, villa_id, tutar, ek_ucret, depozito_tutar) values (rb2, v2, 4000, 0, 5000);
  insert into odemeler (villa_id, rezervasyon_id, tutar, tarih) values (v2, rb2, 9000, bugun - 2);
  if public.bakici_depozito_yaz(rb2, 'kesildi', 3000, 'kırık bardak') <> 3000 then raise exception 'bakici_depozito_yaz'; end if;
  update rezervasyonlar set cikis_onay = now(), cikis_onaylayan = b where id = rb2;
  select metin into t from bildirim_anlik where rezervasyon_id = rb2 and kullanici = s;
  if t is distinct from 'Deneme Çıkış2 çıktı · depozitodan 3.000 ₺ kesildi (onaylayan: Ahmet)' then raise exception 'çıktı (kesildi): %', t; end if;

  -- sahip çıkışı onaylar (depozito tamamı iade) → bakıcıya "boşaldı · bir sonraki giriş"
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  if public.bakici_depozito_yaz(rb, 'iade') <> 0 then raise exception 'iade'; end if;
  update rezervasyonlar set cikis_onay = now(), cikis_onaylayan = s where id = rb;
  select metin into t from bildirim_anlik where rezervasyon_id = rb and kullanici = b;
  if t is distinct from 'Villa Deneme60 boşaldı · Bir sonraki giriş bugün 16:00' then raise exception 'boşaldı: %', t; end if;
  if exists (select 1 from bildirim_anlik where rezervasyon_id = rb and kullanici = s) then raise exception 'çıkış onaylayana gitti'; end if;

  -- "yalnız önemli" sahip anlık yerleşti / çıktı bildirimlerini ALIR
  perform bildirim_kuyrugu_hazirla(bugun + time '12:00');
  select count(*) into n from _kuyruk where kullanici = s and tur in ('yerlesti','cikti');
  if n <> 3 then raise exception 'onemli: anlık 3 satır beklenirdi, gelen %', n; end if;

  -- 60.5 rapor: Ocak 2020'de 2 rezervasyon (Airbnb 20.000 ödendi; elle girilen 10.000 + 2.000 depozito), 3.000 gider
  insert into rezervasyonlar (id, villa_id, baslangic, bitis, misafir, kaynak) values
    (re, v1, gecen + 9, gecen + 12, 'Deneme Rapor1', 'airbnb'),
    (rf, v2, gecen + 19, gecen + 22, 'Deneme Rapor2', null);
  insert into rezervasyon_mali (rezervasyon_id, villa_id, tutar, ek_ucret, depozito_tutar) values (re, v1, 20000, 0, 0), (rf, v2, 10000, 0, 2000);
  insert into odemeler (villa_id, rezervasyon_id, tutar, tarih) values (v1, re, 20000, gecen + 9), (v2, rf, 12000, gecen + 19);
  insert into giderler (villa_id, aciklama, tutar, tarih) values (v1, 'Deneme gider', 3000, gecen + 5);
  update profiller set bildirim_duzeyi = 'hepsi' where id = s;
  perform bildirim_kuyrugu_hazirla(ilk + time '10:00');
  select baslik || ' | ' || metin into t from _kuyruk where kullanici = s and tur = 'rapor';
  if t is distinct from 'Ocak raporu hazır | ' || '2 rezervasyon · 30.000 ₺ gelir · 3.000 ₺ gider · Kaynak: Airbnb 1, sizin girdiğiniz 1' then raise exception 'rapor: %', t; end if;
  if exists (select 1 from _kuyruk where kullanici = b and tur = 'rapor') then raise exception 'bakıcıya rapor gitti'; end if;
  select count(*) into n from _kuyruk where kullanici = s and tur = 'rapor' and eylem = 'rapor' and ay = to_char(gecen,'YYYY-MM');
  if n <> 1 then raise exception 'rapor: kullanıcı başına bir satır beklenirdi, gelen %', n; end if;

  raise notice 'Görev 60 denemesi: hepsi beklendiği gibi';
end $$;
rollback;
*/

-- ---------- geri alma ----------
-- Görev 40 / 55 hâline dönmek için: docs/VERITABANI_GOREV40.sql'deki yerlesme_bildir ve bildirim_kuyrugu tanımlarını,
-- docs/VERITABANI_GOREV55.sql'deki bildirim_kuyrugu_tum'u (önce drop function public.bildirim_kuyrugu_tum();) yeniden çalıştırın; sonra:
-- drop trigger if exists tr_cikis_bildir on public.rezervasyonlar;
-- drop function if exists public.cikis_bildir();
-- drop function if exists public.bildirim_kuyrugu_hazirla(timestamp);
-- drop function if exists public.bildirim_rapor_ozet(uuid,date,date);
-- drop function if exists public.bakici_depozito_yaz(uuid,text,bigint,text);
-- drop function if exists public.bildirim_duzeyi_yaz(text);
-- drop function if exists public.bildirim_duzeyi_oku();
-- (bildirim_anlik'teki yeni sütunlar ve profiller.bildirim_duzeyi zararsızdır; isterseniz: alter table ... drop column ...)
