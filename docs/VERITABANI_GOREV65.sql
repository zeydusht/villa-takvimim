-- Villa Takvimim — Görev 65.2: rezervasyonu iptal etmek (silmek) yalnız villa sahibinin işi (11 Aralık 2026)
-- Claude Code yazdı, veritabanına UYGULAMADI. PM, Zeyd'in onayıyla uygular.
--
-- Uygulamada (Görev 65.2) bakıcı hesabında "Rezervasyonu iptal et" düğmesi artık yok. Bu dosya aynı kuralı sunucuya koyar:
-- bakıcı REST'ten (DELETE /rest/v1/rezervasyonlar?id=eq.…) doğrudan istek gönderse de satır silinmez.
--
-- Neden "restrictive" kural: rezervasyonlar tablosunun mevcut kuralları repoda yazılı değil (adlarını bilmiyoruz). Restrictive kural
-- mevcut (permissive) kurallarla VE'lenir: silme için hem eski kural hem bu kural geçmeli. Eski kurallara dokunmaz, okuma / ekleme /
-- güncellemeyi değiştirmez (bakıcı giriş / çıkış onayını yazmaya devam eder).
-- sahip_mi(villa_id) ve yonetici_mi() mevcut yardımcılar (Görev 13 teklifler kuralı da bunları kullanıyor).

-- ---------- 1) önce bakın (değiştirmez) ----------
-- Bakıcı şu an silebiliyor mu? rezervasyonlar'daki kurallar:
--   select policyname, permissive, cmd, qual from pg_policies where schemaname = 'public' and tablename = 'rezervasyonlar';
-- cmd = 'DELETE' ya da 'ALL' olan permissive kuralın koşulu erisim_var(villa_id) gibi bakıcıyı da kapsıyorsa bakıcı silebiliyordur
-- → 2. adımı uygulayın. Koşul zaten yalnız sahip_mi(villa_id) / yonetici_mi() ise 2. adım gerekmez (uygulansa da zararsız).

-- ---------- 2) kural ----------
drop policy if exists p_rez_sil_yalniz_sahip on public.rezervasyonlar;
create policy p_rez_sil_yalniz_sahip on public.rezervasyonlar
  as restrictive
  for delete
  to authenticated
  using (sahip_mi(villa_id) or yonetici_mi());

-- Not: rezervasyon_mali ve odemeler satırları rezervasyon silinince (cascade) gider; bakıcı bu tablolara zaten yazamıyor
-- (para tabloları yalnız sahibin; bakıcı ödemesi rpc/bakici_odeme_ekle ile). Onlar için ayrı kural gerekmiyor.

-- ---------- 3) deneme (isteğe bağlı; hiçbir şey kalmaz) ----------
-- Bir bakıcı kullanıcısı (b) ve onun bakıcısı olduğu villadaki bir rezervasyon (r) ile:
/*
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"<bakıcının kullanıcı id>","role":"authenticated"}';
  delete from public.rezervasyonlar where id = '<rezervasyon id>' returning id;   -- 0 satır dönmeli (bakıcı silemez)
  reset role;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"<villa sahibinin kullanıcı id>","role":"authenticated"}';
  delete from public.rezervasyonlar where id = '<rezervasyon id>' returning id;   -- 1 satır dönmeli (sahip siler)
rollback;
*/

-- ---------- geri alma ----------
-- drop policy if exists p_rez_sil_yalniz_sahip on public.rezervasyonlar;
