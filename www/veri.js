/* ============================================================
   VİLLA TAKVİM — kimlik ve bulut katmanı
   Harici kütüphane yok; Supabase'in REST uçlarına doğrudan bağlanır.
   Uygulama bu dosyayı window.VT üzerinden kullanır.
   ============================================================ */
(function () {
  "use strict";

  var C = window.VILLA_CONFIG || {};
  var URL_ = String(C.supabaseUrl || "").replace(/\/+$/, "");
  var KEY = String(C.supabaseKey || "");
  var OTURUM_ANAHTAR = "villa-takvim-oturum";

  var VT = {
    oturum: null,
    profil: null,
    kurulu: function () { return !window.VILLA_DEMO && !!(URL_ && KEY); },   // demo (?demo=1): sunucu hiç kullanılmaz
    girisli: function () { return !!(VT.oturum && VT.oturum.access_token); }
  };

  // ---------------- yardımcılar ----------------
  function yeniId() {
    try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0, v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  VT.yeniId = yeniId;

  // bu cihazda daha önce giriş yapıldı mı (oturum düşünce kayıt yerine giriş ekranı açılsın)
  var GIRIS_YAPILDI = "vt-giris-yapildi";
  VT.dahaOnceGiris = function () { try { return localStorage.getItem(GIRIS_YAPILDI) === "1"; } catch (e) { return false; } };

  function oturumYaz(o) {
    VT.oturum = o;
    try {
      if (o) localStorage.setItem(GIRIS_YAPILDI, "1");
      if (o) localStorage.setItem(OTURUM_ANAHTAR, JSON.stringify(o));
      else localStorage.removeItem(OTURUM_ANAHTAR);
    } catch (e) {}
  }
  function oturumOku() {
    try { return JSON.parse(localStorage.getItem(OTURUM_ANAHTAR) || "null"); }
    catch (e) { return null; }
  }

  function hataMetni(o, varsayilan) {
    var m = (o && (o.msg || o.message || o.error_description || o.error || o.hint)) || "";
    m = String(m);
    if (/invalid login credentials/i.test(m)) return "E-posta veya şifre hatalı.";
    if (/email not confirmed/i.test(m)) return "E-postanızı onaylamanız gerekiyor. Gelen kutunuza bakın.";
    if (/user already registered/i.test(m)) return "Bu e-posta zaten kayıtlı. Giriş yapmayı deneyin.";
    if (/password should be at least/i.test(m)) return "Şifre en az 6 karakter olmalı.";
    if (/rate limit|too many/i.test(m)) return "Çok fazla deneme yapıldı, biraz sonra tekrar deneyin.";
    if (/row-level security/i.test(m)) return "Bu kayıt için yetkiniz görünmüyor. Çıkış yapıp tekrar giriş yapın.";
    if (/oturum bulunamadi/i.test(m)) return "Oturum bulunamadı, tekrar giriş yapın.";
    if (/geçersiz veya süresi/i.test(m)) return m;
    return m || varsayilan || "Bir sorun oluştu, tekrar deneyin.";
  }

  // ---------------- kimlik ----------------
  function authIstek(yol, govde) {
    return fetch(URL_ + "/auth/v1/" + yol, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY },
      body: JSON.stringify(govde)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(hataMetni(d));
        return d;
      });
    });
  }

  VT.kayitOl = function (eposta, sifre, ad) {
    return authIstek("signup", { email: eposta, password: sifre, data: { ad: ad || "" } })
      .then(function (d) {
        if (d.access_token) { oturumYaz(d); return { girisYapildi: true }; }
        return { girisYapildi: false, onayGerekli: true };
      });
  };

  VT.girisYap = function (eposta, sifre) {
    return authIstek("token?grant_type=password", { email: eposta, password: sifre })
      .then(function (d) { oturumYaz(d); return d; });
  };

  VT.sifreSifirla = function (eposta) {
    var don = (C.siteUrl || (location.origin + location.pathname)).replace(/\/+$/, "");
    return authIstek("recover?redirect_to=" + encodeURIComponent(don), { email: eposta });
  };

  // e-postadaki bağlantıdan dönen bilgiyi okur
  VT.adrestenOturum = function () {
    var ham = (location.hash || "").replace(/^#/, "");
    if (!ham) return null;
    var p = {};
    ham.split("&").forEach(function (x) {
      var i = x.indexOf("=");
      if (i > 0) p[decodeURIComponent(x.slice(0, i))] = decodeURIComponent(x.slice(i + 1).replace(/\+/g, " "));
    });
    if (p.error || p.error_description) {
      return { hata: /expired|invalid/i.test(p.error_code || p.error_description || "")
        ? "Bağlantının süresi dolmuş. Yeni bir sıfırlama bağlantısı isteyin."
        : (p.error_description || "Bağlantı geçersiz.") };
    }
    if (p.access_token) {
      oturumYaz({ access_token: p.access_token, refresh_token: p.refresh_token || "" });
      return { tur: p.type || "", oturum: VT.oturum };
    }
    return null;
  };

  VT.adresiTemizle = function () {
    try { history.replaceState(null, "", location.pathname + location.search); }
    catch (e) { location.hash = ""; }
  };

  VT.sifreGuncelle = function (yeni) {
    if (!VT.girisli()) return Promise.reject(new Error("Oturum bulunamadı."));
    return fetch(URL_ + "/auth/v1/user", {
      method: "PUT",
      headers: { "Content-Type": "application/json", apikey: KEY,
                 Authorization: "Bearer " + VT.oturum.access_token },
      body: JSON.stringify({ password: yeni })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(hataMetni(d, "Şifre güncellenemedi."));
        return d;
      });
    });
  };

  VT.cikis = function () {
    var t = VT.oturum && VT.oturum.access_token;
    oturumYaz(null); VT.profil = null;
    if (!t) return Promise.resolve();
    return fetch(URL_ + "/auth/v1/logout", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + t }
    }).catch(function () {});
  };

  // aynı anda birden çok yenileme istenirse tek istek gider (açılışta arka plan yenilemesi ile 401 yenilemesi çakışmasın)
  var yenileniyor = null;
  function tokenYenile() {
    if (yenileniyor) return yenileniyor;
    var o = VT.oturum;
    if (!o || !o.refresh_token) return Promise.reject(new Error("Oturum yok"));
    var bitir = function () { yenileniyor = null; };
    yenileniyor = authIstek("token?grant_type=refresh_token", { refresh_token: o.refresh_token })
      .then(function (d) { oturumYaz(d); return d; });
    yenileniyor.then(bitir, bitir);
    return yenileniyor;
  }

  // Uygulama, sunucu fonksiyonlarına (ör. drive-aktar) giderken süresi dolan oturumu yenileyebilsin
  VT.jetonYenile = tokenYenile;

  function jetonGecerliMi(t, pay) {
    try {
      var g = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return g.exp ? (g.exp * 1000 > Date.now() + (pay || 30000)) : true;
    } catch (e) { return false; }
  }

  // cihazda kayıtlı oturum var mı (ağa gitmeden; açılışta ilk ekranı seçmek için)
  VT.oturumKayitli = function () { var o = oturumOku(); return !!(o && o.access_token); };

  VT.oturumuGeriYukle = function () {
    var o = oturumOku();
    if (!o) return Promise.resolve(null);
    VT.oturum = o;
    var reddedildi = function (e) {
      var m = String((e && e.message) || "");
      return /refresh|invalid|geçersiz|expired|not found/i.test(m) && !/ulaşılamadı|network|failed to fetch/i.test(m);
    };
    // Jeton en az 5 dk daha geçerliyse yenilemeyi beklemeden devam: veri açılışta hemen yüklenmeye başlar,
    // yenileme arka planda yapılır. Sunucu oturumu reddederse çıkış yapılır ve uygulamaya haber verilir.
    if (o.access_token && jetonGecerliMi(o.access_token, 5 * 60000)) {
      tokenYenile().catch(function (e) {
        if (!reddedildi(e)) return;
        oturumYaz(null);
        try { window.dispatchEvent(new Event("vt-oturum-bitti")); } catch (x) {}
      });
      return Promise.resolve(VT.oturum);
    }
    return tokenYenile().then(function () { return VT.oturum; })
      .catch(function (e) {
        // Sunucu oturumu açıkça reddettiyse çıkış yap
        if (reddedildi(e)) {
          oturumYaz(null);
          return null;
        }
        // İnternet koptuysa veya sunucuya ulaşılamadıysa oturumu koru
        if (o.access_token && jetonGecerliMi(o.access_token)) return VT.oturum;
        return VT.oturum;   // yine de koru; ilk istek 401 verirse orada yenilenir
      });
  };

  VT.kullanici = function () {
    var o = VT.oturum;
    if (!o) return null;
    if (o.user) return o.user;
    try {
      var g = JSON.parse(atob(o.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return { id: g.sub, email: g.email };
    } catch (e) { return null; }
  };

  // ---------------- veri ----------------
  function api(yol, secenek, tekrar) {
    var o = secenek || {};
    var b = {
      apikey: KEY,
      Authorization: "Bearer " + (VT.oturum ? VT.oturum.access_token : KEY),
      "Content-Type": "application/json"
    };
    if (o.donus) b.Prefer = o.donus;
    return fetch(URL_ + "/rest/v1/" + yol, {
      method: o.method || "GET",
      headers: b,
      body: o.body ? JSON.stringify(o.body) : undefined
    }).then(function (r) {
      if (r.status === 401 && !tekrar) {
        return tokenYenile().then(function () { return api(yol, secenek, true); })
          .catch(function (e) { throw new Error("Oturumunuzun süresi dolmuş. Tekrar giriş yapın."); });
      }
      if (r.status === 204) return null;
      return r.text().then(function (t) {
        var d = null;
        try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
        if (!r.ok) {
          var tablo = String(yol).split("?")[0];
          throw new Error(tablo + ": " + hataMetni(d, "Sunucuya ulaşılamadı (" + r.status + ")"));
        }
        return d;
      });
    });
  }
  VT.api = api;

  VT.rpc = function (ad, arg) {
    return api("rpc/" + ad, { method: "POST", body: arg || {} });
  };

  // ---------------- profil / onay ----------------
  VT.profilYukle = function () {
    var k = VT.kullanici();
    if (!k) return Promise.resolve(null);
    return api("profiller?select=id,ad,telefon,eposta,onay,askida,yonetici,onayci&id=eq." + k.id)
      .then(function (d) {
        VT.profil = (d && d[0]) || { id: k.id, eposta: k.email, onay: false, yonetici: false };
        return VT.profil;
      })
      .catch(function (e) {
        // 64.2: profil okunamadı (internet yok / sunucuya ulaşılamadı). "Onaysız" sayılmaz: hata işaretli döner, uygulama
        // "Hesabınız onay bekliyor" yerine "Bağlantı kurulamadı · Tekrar dene" gösterir.
        VT.profil = { id: k.id, eposta: k.email, onay: false, yonetici: false, hata: e || new Error("profil") };
        return VT.profil;
      });
  };
  VT.onayli = function () { return !!(VT.profil && VT.profil.onay); };
  VT.yonetici = function () { return !!(VT.profil && VT.profil.yonetici); };
  VT.onayci = function () {
    return !!(VT.profil && (VT.profil.onayci || VT.profil.yonetici));
  };
  VT.bekleyenKayitlar = function () { return VT.rpc("bekleyen_kayitlar"); };
  VT.bekleyenler = function () { return VT.rpc("bekleyenler"); };
  VT.profilGuncelle = function (ad, telefon) {
    return VT.rpc("profil_guncelle", { p_ad: ad || "", p_telefon: telefon || "" })
      .then(function () {
        if (VT.profil) { VT.profil.ad = ad || ""; VT.profil.telefon = telefon || ""; }
      });
  };
  VT.tumKullanicilar = function () { return VT.rpc("tum_kullanicilar"); };
  VT.kullaniciAskiyaAl = function (id) { return VT.rpc("kullanici_askiya_al", { p_id: id }); };
  VT.villaErisimleri = function (villaId) { return VT.rpc("villa_erisimleri", { p_villa: villaId }); };
  VT.kullaniciVillalari = function (id) { return VT.rpc("kullanici_villalari", { p_id: id }); };
  VT.villaDetay = function (villaId) { return VT.rpc("villa_detay", { p_villa: villaId }); };
  VT.erisimKaldir = function (villaId, kullaniciId) {
    return VT.rpc("erisim_kaldir", { p_villa: villaId, p_kullanici: kullaniciId });
  };
  VT.kullaniciOnayla = function (id) { return VT.rpc("kullanici_onayla", { p_id: id }); };
  VT.kullaniciReddet = function (id) { return VT.rpc("kullanici_reddet", { p_id: id }); };
  // ---------------- Görev 29.6: iki adımlı doğrulama (Supabase Auth TOTP) ----------------
  // Yalnız yöneticiler için. Oturum seviyesi jetondaki "aal" alanında: aal1 = şifre, aal2 = şifre + kod.
  function jetonAlan(ad) {
    try { var t = VT.oturum && VT.oturum.access_token; return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))[ad]; }
    catch (e) { return undefined; }
  }
  VT.aal = function () { return jetonAlan("aal") || "aal1"; };
  function authYetkili(yol, yontem, govde) {
    if (!VT.girisli()) return Promise.reject(new Error("Oturum bulunamadı."));
    return fetch(URL_ + "/auth/v1/" + yol, {
      method: yontem || "GET",
      headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + VT.oturum.access_token },
      body: govde ? JSON.stringify(govde) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) {
          var m = String((d && (d.msg || d.message || d.error_description || d.error)) || "");
          if (/invalid.*code|code.*invalid|invalid totp|verification failed/i.test(m)) throw new Error("Kod hatalı ya da süresi geçti. Uygulamadaki yeni kodu yazın.");
          if (/aal2/i.test(m)) throw new Error("Bu işlem için önce 6 haneli kodla giriş yapın.");
          throw new Error(hataMetni(d, "İşlem yapılamadı."));
        }
        return d;
      });
    });
  }
  // kayıtlı TOTP faktörleri ({id, factor_type, status: "verified" | "unverified"})
  VT.mfaFaktorler = function () {
    return authYetkili("user").then(function (u) {
      return ((u && u.factors) || []).filter(function (f) { return f.factor_type === "totp"; });
    });
  };
  // kayıt başlat: yarım kalmış (doğrulanmamış) eski kayıtlar önce silinir; QR kodu (SVG data adresi), gizli anahtar
  VT.mfaKayitBaslat = function () {
    return VT.mfaFaktorler().then(function (l) {
      return Promise.all(l.filter(function (f) { return f.status !== "verified"; })
        .map(function (f) { return authYetkili("factors/" + f.id, "DELETE").catch(function () {}); }));
    }).then(function () {
      return authYetkili("factors", "POST", { factor_type: "totp", friendly_name: "Villa Takvimim " + Date.now().toString(36), issuer: "Villa Takvimim" });
    }).then(function (d) {
      return { id: d.id, qr: (d.totp && d.totp.qr_code) || "", gizli: (d.totp && d.totp.secret) || "", uri: (d.totp && d.totp.uri) || "" };
    });
  };
  // challenge + verify: başarılıysa oturum aal2'ye yükselir (yeni jetonlar kaydedilir)
  VT.mfaDogrula = function (faktorId, kod) {
    kod = String(kod || "").replace(/\D/g, "");
    if (kod.length !== 6) return Promise.reject(new Error("6 haneli kodu yazın."));
    return authYetkili("factors/" + faktorId + "/challenge", "POST", {}).then(function (c) {
      return authYetkili("factors/" + faktorId + "/verify", "POST", { challenge_id: c.id, code: kod });
    }).then(function (d) { if (d && d.access_token) oturumYaz(d); return d; });
  };
  VT.mfaKaldir = function (faktorId) { return authYetkili("factors/" + faktorId, "DELETE"); };
  // girişte kod sorulmalı mı: yönetici, doğrulanmış faktörü var ve oturum henüz aal1
  VT.mfaGerekli = function () {
    if (!VT.yonetici() || VT.aal() === "aal2") return Promise.resolve(null);
    return VT.mfaFaktorler().then(function (l) {
      return l.filter(function (f) { return f.status === "verified"; })[0] || null;
    });
  };

  // Görev 29.3 (sunucu: VERITABANI_GOREV29.sql). Yönetici değilse sunucu "Yetkiniz yok" der.
  VT.istatistikOzet = function () { return VT.rpc("istatistik_ozet"); };
  VT.sonGorulmeler = function () { return VT.rpc("son_gorulmeler"); };
  VT.kullaniciEtkinlik = function (id) { return VT.rpc("kullanici_etkinlik_gor", { p_id: id }); };   // bakış destek_kayitlari'na yazılır

  // ---------------- Görev 30: abonelik (sunucu: VERITABANI_GOREV30.sql; yoksa çağıran sessizce gizler) ----------------
  VT.abonelikDurumum = function () { return VT.rpc("abonelik_durumum"); };
  // yönetici (sunucu yetkiyi denetler; her işlem destek_kayitlari'na yazılır). p_gun null = süresiz
  VT.tumAbonelikler = function () { return VT.rpc("tum_abonelikler"); };
  VT.abonelikVer = function (id, gun, not) {
    return VT.rpc("abonelik_ver", { p_id: id, p_gun: gun ? Math.round(gun) : null, p_not: (not && String(not).trim().slice(0, 200)) || null });
  };
  VT.abonelikKaldir = function (id) { return VT.rpc("abonelik_kaldir", { p_id: id }); };
  VT.planAyarlari = function () {
    return api("plan_ayarlari?select=anahtar,deger").then(function (l) {
      var o = {}; (Array.isArray(l) ? l : []).forEach(function (x) { if (x && x.anahtar) o[x.anahtar] = x.deger; }); return o;
    });
  };

  // ---------------- villaları yükle ----------------
  function say(x) { var n = parseInt(x, 10); return isNaN(n) ? 0 : n; }
  // Çıkışta depozito iadesi (rezervasyon_mali.depozito_durum / _kesilen / _not / _islem_tarih)
  function depIadeOku(mm) {
    if (!mm || !mm.depozito_durum) return undefined;
    return { durum: mm.depozito_durum, kesilen: say(mm.depozito_kesilen), not: mm.depozito_not || "",
             tarih: mm.depozito_islem_tarih || undefined };
  }

  VT.villalariYukle = function () {
    var k = VT.kullanici();
    VT.silinenler = [];
    if (!k) return Promise.resolve([]);
    return api("villa_erisim?select=villa_id,rol&kullanici=eq." + k.id).then(function (er) {
      if (!er || !er.length) return [];
      var roller = {}, idler = [];
      er.forEach(function (e) {
        // aynı villa için birden çok satır gelirse sahiplik her zaman önceliklidir
        if (roller[e.villa_id] === "sahip") return;
        if (!roller[e.villa_id]) idler.push(e.villa_id);
        roller[e.villa_id] = e.rol;
      });
      var listesi = "in.(" + idler.join(",") + ")";
      var liste = function (l) { return "in.(" + l.join(",") + ")"; };
      // Para bilgileri (mali, ödemeler) yalnız sahibin villalarında okunur; bakıcı ve destek modunda istenmez.
      // Gecelik fiyatlar bakıcıya kapalı; sahip ve destek modunda okunur.
      var sahipIdler = idler.filter(function (i) { return roller[i] === "sahip"; });
      var fiyatIdler = idler.filter(function (i) { return roller[i] !== "bakici"; });

      var sorgular = [
        api("villalar?select=*&id=" + listesi),
        api("rezervasyonlar?select=*&villa_id=" + listesi),
        api("giderler?select=*&villa_id=" + listesi),
        fiyatIdler.length ? api("fiyatlar?select=*&villa_id=" + liste(fiyatIdler)) : Promise.resolve([]),
        api("villa_fotograflar?select=*&villa_id=" + listesi + "&order=sira"),
        api("misafir_notlari?select=*&villa_id=" + listesi),
        sahipIdler.length ? api("rezervasyon_mali?select=*&villa_id=" + liste(sahipIdler)) : Promise.resolve([]),
        sahipIdler.length ? api("odemeler?select=*&villa_id=" + liste(sahipIdler)) : Promise.resolve([]),
        sahipIdler.length ? api("gelirler?select=*&villa_id=" + liste(sahipIdler)) : Promise.resolve([])
      ];

      return Promise.all(sorgular).then(function (s) {
        // Silinen (çöp kutusundaki) villalar normal listede görünmez; sahibine "Silinen villalar"da gösterilir
        // 30 günü geçen silinmiş villalar: yalnız SAHİBİ açtığında kalıcı silinir (bakıcı için yapılmaz)
        var SINIR = 30 * 864e5, simdi = Date.now();
        var eskiMi = function (v) { return simdi - Date.parse(v.silindi_tarih) >= SINIR; };
        (s[0] || []).forEach(function (v) {
          if (v.silindi_tarih && roller[v.id] === "sahip" && eskiMi(v))
            api("villalar?id=eq." + v.id + "&silindi_tarih=not.is.null", { method: "DELETE" }).catch(function () {});
        });
        VT.silinenler = (s[0] || []).filter(function (v) { return v.silindi_tarih && roller[v.id] === "sahip" && !eskiMi(v); })
          .map(function (v) { return { id: v.id, ad: v.ad, silindi_tarih: v.silindi_tarih }; });
        var villalar = (s[0] || []).filter(function (v) { return !v.silindi_tarih; }), rez = s[1] || [], gider = s[2] || [], fiyat = s[3] || [],
            foto = s[4] || [], notlar = s[5] || [], mali = s[6] || [], odeme = s[7] || [], gelir = s[8] || [];

        kolonGor(rez, "platform_kodu"); kolonGor(mali, "ek_ucret_ad");   // 59.2 / 59.3
        var maliHar = {}; mali.forEach(function (m) { maliHar[m.rezervasyon_id] = m; });
        var odemeHar = {};
        odeme.forEach(function (o) {
          (odemeHar[o.rezervasyon_id] = odemeHar[o.rezervasyon_id] || []).push({
            id: o.id, tarih: o.tarih, tutar: say(o.tutar), not: o.aciklama || ""
          });
        });

        return villalar.map(function (v) {
          var m = {
            id: v.id, ad: v.ad, color: v.renk || "#0B5B57",
            bilgi: v.bilgi || {}, paylasim: v.paylasim && v.paylasim.ad ? v.paylasim : undefined,
            rol: roller[v.id] || "bakici",
            rez: [], fiyatlar: {}, giderler: [], gelirler: [], fotolar: [], misafirNot: {}
          };
          rez.filter(function (r) { return r.villa_id === v.id; }).forEach(function (r) {
            var mm = maliHar[r.id] || {};
            var od = odemeHar[r.id] || [];
            var on = onaylar(r);
            m.rez.push({
              girisOnay: on.girisOnay, cikisOnay: on.cikisOnay,
              id: r.id, start: r.baslangic, end: r.bitis, guest: r.misafir,
              phone: r.telefon || "", people: r.kisi ? String(r.kisi) : "",
              note: r.aciklama || "", color: r.renk || "#0B5B57", kod: r.kod || undefined,
              disKontrol: (r.dis_kontrol === "bekliyor" || r.dis_kontrol === "cakisma") ? r.dis_kontrol : undefined,
              kaynak: r.kaynak || undefined,
              platformKodu: r.platform_kodu || undefined, ekUcretAd: mm.ek_ucret_ad || undefined,
              tutar: say(mm.tutar), ekUcret: say(mm.ek_ucret),
              // depozito_tutar: bu rezervasyonun depozito tutarı (0 da geçerli); tarihli eski kayıtlar uygulamada taşınır
              depozito: (mm.depozito_tutar !== null && mm.depozito_tutar !== undefined) ? { tutar: say(mm.depozito_tutar), tarih: mm.depozito_tarih || undefined } : undefined,
              depIade: depIadeOku(mm),
              odemeler: od, odenen: od.reduce(function (t, x) { return t + x.tutar; }, 0)
            });
          });
          fiyat.filter(function (f) { return f.villa_id === v.id; })
               .forEach(function (f) { m.fiyatlar[f.tarih] = say(f.tutar); });
          gider.filter(function (g) { return g.villa_id === v.id; }).forEach(function (g) {
            m.giderler.push({ id: g.id, aciklama: g.aciklama, tutar: say(g.tutar), tarih: g.tarih, ekleyen: g.ekleyen || undefined,
                              foto: g.fis_yol ? { id: g.id, tam: g.fis_yol, thumb: g.fis_yol } : undefined });
          });
          gelir.filter(function (g) { return g.villa_id === v.id; }).forEach(function (g) {
            m.gelirler.push({ id: g.id, aciklama: g.aciklama, tutar: say(g.tutar), tarih: g.tarih });
          });
          foto.filter(function (f) { return f.villa_id === v.id; }).forEach(function (f) {
            m.fotolar.push({ id: f.id, url: f.yol, tam: f.yol, thumb: f.yol, sira: f.sira });
          });
          notlar.filter(function (n) { return n.villa_id === v.id; }).forEach(function (n) {
            m.misafirNot[n.anahtar] = { not: n.aciklama || "", sonTeklif: n.son_teklif || "" };
          });
          m.__anlik = anlik(m);
          return m;
        });
      }).then(function (l) {
        // Bakıcı villaları: girişte alınacak kalan tutar sunucudan gelir (bakici_kalanlar)
        return Promise.all(l.filter(function (v) { return v.rol === "bakici"; }).map(VT.bakiciKalanlar))
          .then(function () { return l; });
      });
    });
  };

  // 17.4: giriş / çıkış onayı (rezervasyonlar.giris_onay / cikis_onay + _onaylayan). Bakıcı da yazar.
  // tur: "giris" | "cikis"; zaman: ISO zaman damgası ya da null (geri al)
  VT.onayYaz = function (rezId, tur, zaman) {
    var k = VT.kullanici(), b = {};
    b[tur + "_onay"] = zaman || null;
    b[tur + "_onaylayan"] = zaman && k ? k.id : null;
    return api("rezervasyonlar?id=eq." + encodeURIComponent(rezId), {
      method: "PATCH", donus: "return=representation", body: b
    }).then(function (d) {
      if (Array.isArray(d) && !d.length) throw new Error("Yetkiniz yok");
      return d;
    });
  };
  // 17.4: bakıcı ödemeyi para tablolarına dokunmadan kaydeder; fonksiyon yeni kalan tutarı döndürür
  VT.bakiciOdemeEkle = function (rezId, tutar, not) {
    return VT.rpc("bakici_odeme_ekle", { p_rez: rezId, p_tutar: Math.round(tutar), p_not: not || null }).then(function (d) {
      var x = Array.isArray(d) ? d[0] : d;
      if (x && typeof x === "object") { var a = Object.keys(x); x = a.length ? x[a[0]] : null; }
      var n = Number(x);
      return isNaN(n) ? null : Math.max(0, Math.round(n));
    });
  };
  // Görev 60.3: bakıcı çıkışta depozito kararını yazar (rpc/bakici_depozito_yaz; rezervasyon_mali'ye bakıcı doğrudan yazamaz).
  // durum: iade | kesildi | tutuldu. Sunucuda fonksiyon yoksa hata döner; uygulama çıkışı yine kaydeder, sahibe haber verilmesini söyler.
  VT.bakiciDepozitoYaz = function (rezId, durum, kesilen, not) {
    return VT.rpc("bakici_depozito_yaz", { p_rez: rezId, p_durum: durum, p_kesilen: Math.round(kesilen || 0), p_not: not || null });
  };
  // Görev 60.4: bildirim düzeyi (profiller.bildirim_duzeyi: hepsi | onemli). Kendi satırı, rpc ile. Okunamazsa null (ayar gizlenir).
  VT.bildirimDuzeyiOku = function () {
    return VT.rpc("bildirim_duzeyi_oku", {}).then(function (d) {
      var x = Array.isArray(d) ? d[0] : d;
      if (x && typeof x === "object") { var a = Object.keys(x); x = a.length ? x[a[0]] : null; }
      return x === "hepsi" || x === "onemli" ? x : null;
    });
  };
  VT.bildirimDuzeyiYaz = function (duzey) {
    return VT.rpc("bildirim_duzeyi_yaz", { p_duzey: duzey });
  };
  // onay sütunları (yoksa undefined)
  function onaylar(r) {
    return { girisOnay: r.giris_onay || undefined, cikisOnay: r.cikis_onay || undefined };
  }

  // Bakıcının göreceği kalan tutarlar: r.kalanSunucu (depozito dahil), r.depozitoSunucu
  VT.bakiciKalanlar = function (v) {
    return VT.rpc("bakici_kalanlar", { p_villa: v.id }).then(function (satirlar) {
      var m = {};
      (satirlar || []).forEach(function (x) { m[x.rezervasyon_id] = x; });
      (v.rez || []).forEach(function (r) {
        var x = m[r.id];
        r.kalanSunucu = x ? Math.max(0, Math.round(Number(x.kalan) || 0)) : 0;
        r.kalanBilinir = !!x;
        r.depozitoSunucu = x ? Math.max(0, Math.round(Number(x.depozito) || 0)) : 0;
      });
    }).catch(function () {});
  };

  // ---------------- bildirim aboneliği ----------------
  function b64Dizi(s) {
    var d = (s + "=".repeat((4 - s.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    var ham = atob(d), dizi = new Uint8Array(ham.length);
    for (var i = 0; i < ham.length; i++) dizi[i] = ham.charCodeAt(i);
    return dizi;
  }
  function diziB64(buf) {
    var b = new Uint8Array(buf), s = "";
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }

  VT.bildirimDestekli = function () {
    return !!(window.Notification && navigator.serviceWorker &&
              window.PushManager && C.pushAnahtar);
  };
  VT.bildirimDurumu = function () {
    if (!VT.bildirimDestekli()) return "yok";
    return Notification.permission;   // default | granted | denied
  };

  VT.bildirimAc = function () {
    if (!VT.bildirimDestekli()) return Promise.reject(new Error("Bu cihaz bildirimi desteklemiyor."));
    return Notification.requestPermission().then(function (izin) {
      if (izin !== "granted") throw new Error("Bildirim izni verilmedi.");
      return navigator.serviceWorker.register("/sw.js");
    }).then(function () {
      return navigator.serviceWorker.ready;
    }).then(function (kayit) {
      return kayit.pushManager.getSubscription().then(function (mevcut) {
        if (mevcut) return mevcut;
        return kayit.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64Dizi(C.pushAnahtar)
        });
      });
    }).then(function (abone) {
      var j = abone.toJSON ? abone.toJSON() : {};
      var anahtarlar = j.keys || {};
      return api("push_abonelik", {
        method: "POST", donus: "resolution=merge-duplicates",
        body: [{
          kullanici: VT.kullanici().id,
          adres: abone.endpoint,
          p256dh: anahtarlar.p256dh || diziB64(abone.getKey("p256dh")),
          auth: anahtarlar.auth || diziB64(abone.getKey("auth")),
          cihaz: (navigator.userAgent || "").slice(0, 120)
        }]
      });
    });
  };

  VT.bildirimKapat = function () {
    if (!navigator.serviceWorker) return Promise.resolve();
    return navigator.serviceWorker.ready.then(function (k) {
      return k.pushManager.getSubscription();
    }).then(function (a) {
      if (!a) return null;
      var adres = a.endpoint;
      return a.unsubscribe().then(function () {
        return api("push_abonelik?adres=eq." + encodeURIComponent(adres), { method: "DELETE" });
      });
    });
  };

  // 55.1: iPhone bildirim token'ı (cihaz_token; docs/VERITABANI_GOREV55.sql). Token başka hesaptaysa bu hesaba geçer.
  VT.cihazTokenKaydet = function (token) {
    return VT.rpc("cihaz_token_kaydet", { p_token: token, p_platform: "ios", p_ortam: "production" });
  };
  VT.cihazTokenSil = function (token) { return VT.rpc("cihaz_token_sil", { p_token: token }); };

  // ---------------- destek modu: tek villa ----------------
  VT.kilitAl = function (villaId) { return VT.rpc("kilit_al", { p_villa: villaId }); };
  VT.kilitBirak = function (villaId) { return VT.rpc("kilit_birak", { p_villa: villaId }); };
  VT.destekGir = function (villaId) { return VT.rpc("destek_gir", { p_villa: villaId }); };

  VT.villaTekYukle = function (villaId) {
    return Promise.all([
      api("villalar?select=*&id=eq." + villaId),
      api("rezervasyonlar?select=*&villa_id=eq." + villaId),
      api("giderler?select=*&villa_id=eq." + villaId),
      api("fiyatlar?select=*&villa_id=eq." + villaId),
      api("villa_fotograflar?select=*&villa_id=eq." + villaId + "&order=sira"),
      api("misafir_notlari?select=*&villa_id=eq." + villaId),
      // destek modunda yönetici sahip gibi: para bilgileri de okunur (izin yoksa boş gelir)
      api("rezervasyon_mali?select=*&villa_id=eq." + villaId).catch(function () { return []; }),
      api("odemeler?select=*&villa_id=eq." + villaId).catch(function () { return []; }),
      api("gelirler?select=*&villa_id=eq." + villaId).catch(function () { return []; })
    ]).then(function (s) {
      var maliHar = {}; (s[6] || []).forEach(function (x) { maliHar[x.rezervasyon_id] = x; });
      var odemeHar = {};
      (s[7] || []).forEach(function (o) {
        (odemeHar[o.rezervasyon_id] = odemeHar[o.rezervasyon_id] || []).push({
          id: o.id, tarih: o.tarih, tutar: say(o.tutar), not: o.aciklama || "" });
      });
      var v0 = (s[0] || [])[0];
      if (!v0) throw new Error("Villa bulunamadı.");
      var m = {
        id: v0.id, ad: v0.ad, color: v0.renk || "#0B5B57",
        bilgi: v0.bilgi || {},
        paylasim: v0.paylasim && v0.paylasim.ad ? v0.paylasim : undefined,
        rol: "destek",
        rez: [], fiyatlar: {}, giderler: [], gelirler: [], fotolar: [], misafirNot: {}
      };
      (s[1] || []).forEach(function (r) {
        var on = onaylar(r);
        m.rez.push({
          girisOnay: on.girisOnay, cikisOnay: on.cikisOnay,
          id: r.id, start: r.baslangic, end: r.bitis, guest: r.misafir,
          phone: r.telefon || "", people: r.kisi ? String(r.kisi) : "",
          note: r.aciklama || "", color: r.renk || "#0B5B57", kod: r.kod || undefined,
              disKontrol: (r.dis_kontrol === "bekliyor" || r.dis_kontrol === "cakisma") ? r.dis_kontrol : undefined,
              kaynak: r.kaynak || undefined,
              platformKodu: r.platform_kodu || undefined, ekUcretAd: (maliHar[r.id] || {}).ek_ucret_ad || undefined,
          tutar: say((maliHar[r.id] || {}).tutar), ekUcret: say((maliHar[r.id] || {}).ek_ucret),
          depozito: (maliHar[r.id] && maliHar[r.id].depozito_tutar !== null && maliHar[r.id].depozito_tutar !== undefined)
            ? { tutar: say(maliHar[r.id].depozito_tutar), tarih: maliHar[r.id].depozito_tarih || undefined } : undefined,
          depIade: depIadeOku(maliHar[r.id]),
          odemeler: odemeHar[r.id] || [],
          odenen: (odemeHar[r.id] || []).reduce(function (t, x) { return t + x.tutar; }, 0)
        });
      });
      (s[8] || []).forEach(function (g) {
        m.gelirler.push({ id: g.id, aciklama: g.aciklama, tutar: say(g.tutar), tarih: g.tarih });
      });
      (s[3] || []).forEach(function (f) { m.fiyatlar[f.tarih] = say(f.tutar); });
      (s[2] || []).forEach(function (g) {
        m.giderler.push({ id: g.id, aciklama: g.aciklama, tutar: say(g.tutar), tarih: g.tarih,
                          foto: g.fis_yol ? { id: g.id, tam: g.fis_yol, thumb: g.fis_yol } : undefined });
      });
      (s[4] || []).forEach(function (f) {
        m.fotolar.push({ id: f.id, url: f.yol, tam: f.yol, thumb: f.yol, sira: f.sira });
      });
      (s[5] || []).forEach(function (n) {
        m.misafirNot[n.anahtar] = { not: n.aciklama || "", sonTeklif: n.son_teklif || "" };
      });
      m.__anlik = anlik(m);
      return m;
    });
  };

  // ---------------- değişiklik karşılaştırma ----------------
  function anlik(v) {
    var o = { villa: JSON.stringify([v.ad, v.color, v.bilgi || {}, v.paylasim || null]),
              rez: {}, mali: {}, odeme: {}, fiyat: {}, gider: {}, gelir: {}, foto: {}, not: {} };
    (v.rez || []).forEach(function (r) {
      o.rez[r.id] = JSON.stringify([r.start, r.end, r.guest, r.phone, r.people, r.note, r.color, r.kod, r.kaynak || null, r.platformKodu || null]);
      var di = r.depIade || {};
      o.mali[r.id] = JSON.stringify([r.tutar || 0, r.ekUcret || 0, r.ekUcretAd || null,
        r.depozito ? r.depozito.tutar : null, r.depozito ? r.depozito.tarih : null,
        di.durum || null, di.kesilen || 0, di.not || null, di.tarih || null]);
      (r.odemeler || []).forEach(function (x) {
        o.odeme[x.id] = JSON.stringify([r.id, x.tutar, x.tarih, x.not || ""]);
      });
    });
    Object.keys(v.fiyatlar || {}).forEach(function (k) { o.fiyat[k] = String(v.fiyatlar[k]); });
    (v.giderler || []).forEach(function (g) {
      o.gider[g.id] = JSON.stringify([g.aciklama, g.tutar, g.tarih, (g.foto && g.foto.tam) || null]);
    });
    (v.gelirler || []).forEach(function (g) {
      o.gelir[g.id] = JSON.stringify([g.aciklama, g.tutar, g.tarih]);
    });
    (v.fotolar || []).forEach(function (f, i) { if (f.url) o.foto[f.id] = JSON.stringify([f.url, i]); });
    Object.keys(v.misafirNot || {}).forEach(function (k) {
      o.not[k] = JSON.stringify([v.misafirNot[k].not || "", v.misafirNot[k].sonTeklif || ""]);
    });
    return o;
  }

  // 59.2 / 59.3: yeni sütunlar (docs/VERITABANI_GOREV59.sql). SQL uygulanmadan da çalışır: sütun yoksa (okunan satırlarda anahtar yok
  // ya da sunucu "column … not found / PGRST204" der) o sütun gönderilmez, satır onsuz yeniden gönderilir; değer yalnız cihazda kalır.
  var KOLON = { platform_kodu: null, ek_ucret_ad: null };   // null: bilinmiyor · true: var · false: yok
  function kolonGor(satirlar, ad) {
    if (satirlar && satirlar.length) KOLON[ad] = Object.prototype.hasOwnProperty.call(satirlar[0], ad);
  }
  function kolonAyikla(g) {
    var tek = function (x) {
      if (!x || typeof x !== "object") return x;
      var c = {}; Object.keys(x).forEach(function (k) { if (KOLON[k] !== false) c[k] = x[k]; }); return c;
    };
    return Array.isArray(g) ? g.map(tek) : tek(g);
  }
  function kolonYok(er) {
    var m = String((er && er.message) || er || ""), bulundu = false;
    if (!/PGRST204|could not find|column|schema cache|sütun/i.test(m)) return false;
    Object.keys(KOLON).forEach(function (k) { if (m.indexOf(k) >= 0 && KOLON[k] !== false) { KOLON[k] = false; bulundu = true; } });
    return bulundu;
  }
  // yeni sütun içerebilen yazma: önce bilinen eksik sütunlar çıkarılır; sunucu yine sütun hatası verirse bir kez onsuz denenir
  function kolonluApi(yol, secenek) {
    var o = {}; Object.keys(secenek).forEach(function (k) { o[k] = secenek[k]; });
    o.body = kolonAyikla(secenek.body);
    return api(yol, o).catch(function (er) {
      if (!kolonYok(er)) throw er;
      var o2 = {}; Object.keys(secenek).forEach(function (k) { o2[k] = secenek[k]; });
      o2.body = kolonAyikla(secenek.body);
      return api(yol, o2);
    });
  }
  VT.kolon = KOLON;

  // rezervasyonlar tablosu satırı (senkron ve 32.6 tek POST aynı biçimi kullanır)
  function rezSatiri(v, r) {
    return { id: r.id, villa_id: v.id, baslangic: r.start, bitis: r.end, misafir: r.guest,
             telefon: r.phone || null, kisi: parseInt(r.people, 10) || null,
             aciklama: r.note || null, renk: r.color, kod: r.kod || null, kaynak: r.kaynak || null,
             platform_kodu: r.platformKodu || null,   // 59.3
             guncelleme: new Date().toISOString() };
  }

  function fark(eski, yeni) {
    var ekle = [], sil = [];
    Object.keys(yeni).forEach(function (k) { if (eski[k] !== yeni[k]) ekle.push(k); });
    Object.keys(eski).forEach(function (k) { if (!(k in yeni)) sil.push(k); });
    return { ekle: ekle, sil: sil };
  }

  // ---------------- kaydet ----------------
  VT.villaYaz = function (v) {
    // yeni villa: önce ana kaydı oluştur
    var k = VT.kullanici();
    if (!k) return Promise.reject(new Error("Oturum bulunamadı, tekrar giriş yapın."));
    return api("villalar", {
      method: "POST", donus: "return=minimal",
      body: { id: v.id, sahip: k.id, ad: v.ad, renk: v.color,
              bilgi: v.bilgi || {}, paylasim: v.paylasim || {} }
    }).then(function (d) { v.rol = "sahip"; v.__anlik = anlik(v); return d; });
  };

  // İlk paylaşımda: sayfa dosyası yüklenmeden önce paylaşım bilgisi villa kaydına yazılır
  VT.paylasimYaz = function (v) {
    return api("villalar?id=eq." + v.id, {
      method: "PATCH", donus: "return=representation",
      body: { paylasim: v.paylasim || {}, guncelleme: new Date().toISOString() }
    }).then(function (d) {
      if (Array.isArray(d) && !d.length) throw new Error("Paylaşım bilgisi kaydedilemedi.");
      return d;
    });
  };

  VT.senkron = function (v) {
    if (!VT.girisli() || !v) return Promise.resolve();
    var sahip = v.rol === "sahip";
    var y = anlik(v), e = v.__anlik || { villa: "", rez: {}, mali: {}, odeme: {}, fiyat: {}, gider: {}, gelir: {}, foto: {}, not: {} };
    var isler = [];

    var destek = v.rol === "destek";
    if (y.villa !== e.villa && (sahip || destek)) {
      isler.push(api("villalar?id=eq." + v.id, {
        method: "PATCH",
        body: { ad: v.ad, renk: v.color, bilgi: v.bilgi || {}, paylasim: v.paylasim || {},
                guncelleme: new Date().toISOString() }
      }));
    }

    var rz = fark(e.rez, y.rez);
    if (rz.ekle.length) {
      var rzSatir = rz.ekle.map(function (id) { return rezSatiri(v, v.rez.filter(function (x) { return x.id === id; })[0]); });
      // 32.6: sunucu kilidi (gerçek bir dış satışın ya da başkasının 10 dk'lık ayırmasının üstüne yazma) toplu gönderimi
      // düşürürse gönderim takılı kalmaz: satırlar tek tek gönderilir, çakışan kullanıcıya bildirilir ("vt-dis-cakisma"),
      // diğerleri kaydolur. Çakışan satır kaydedilmiş sayılmaz (anlık görüntüden çıkarılır).
      isler.push(kolonluApi("rezervasyonlar", { method: "POST", donus: "resolution=merge-duplicates", body: rzSatir }).catch(function (er) {
        if (!VT.dt.kilitHatasi(er)) throw er;
        var cakisan = [];
        return Promise.all(rzSatir.map(function (s) {
          return kolonluApi("rezervasyonlar", { method: "POST", donus: "resolution=merge-duplicates", body: [s] }).catch(function (e2) {
            var k = VT.dt.kilitHatasi(e2); if (!k) throw e2;
            cakisan.push({ id: s.id, villa: v.id, kilit: k }); delete y.rez[s.id];
          });
        })).then(function () {
          if (cakisan.length) try { window.dispatchEvent(new CustomEvent("vt-dis-cakisma", { detail: cakisan })); } catch (x) {}
        });
      }));
    }
    rz.sil.forEach(function (id) { isler.push(api("rezervasyonlar?id=eq." + id, { method: "DELETE" })); });

    // Para bilgileri (mali, ödemeler) yalnız sahip yazar. Bakıcı hiç göndermez: tutarı sunucu hesaplar.
    // Destek modunda (yönetici) önceden de yazılmıyordu; değişmedi.
    var bakici = v.rol === "bakici";
    var para = sahip || destek;   // destek modunda yönetici de yazar (izni veritabanı verir)
    if (para) {
      var ml = fark(e.mali, y.mali);
      ml.ekle.forEach(function (id) {
        var r = v.rez.filter(function (x) { return x.id === id; })[0];
        if (!r) return;
        isler.push(kolonluApi("rezervasyon_mali", { method: "POST", donus: "resolution=merge-duplicates",
          body: [{ rezervasyon_id: r.id, villa_id: v.id, tutar: r.tutar || 0, ek_ucret: r.ekUcret || 0,
                   ek_ucret_ad: r.ekUcretAd || null,   // 59.2
                   depozito_tutar: r.depozito ? r.depozito.tutar : null,
                   depozito_tarih: r.depozito ? r.depozito.tarih : null,
                   // bakıcı bu satırı hiç göndermez (para yalnız sahip / destek)
                   depozito_durum: r.depIade ? r.depIade.durum : null,
                   depozito_kesilen: r.depIade ? (r.depIade.kesilen || 0) : 0,
                   depozito_not: r.depIade ? (r.depIade.not || null) : null,
                   depozito_islem_tarih: r.depIade ? (r.depIade.tarih || null) : null }] }));
      });

      var od = fark(e.odeme, y.odeme);
      if (od.ekle.length) {
        var satirlar = [];
        v.rez.forEach(function (r) {
          (r.odemeler || []).forEach(function (x) {
            if (od.ekle.indexOf(x.id) >= 0)
              satirlar.push({ id: x.id, villa_id: v.id, rezervasyon_id: r.id,
                              tutar: x.tutar, tarih: x.tarih, aciklama: x.not || null });
          });
        });
        if (satirlar.length) isler.push(api("odemeler", { method: "POST", donus: "resolution=merge-duplicates", body: satirlar }));
      }
      od.sil.forEach(function (id) { isler.push(api("odemeler?id=eq." + id, { method: "DELETE" })); });

    }
    if (sahip || destek) {
      var fy = fark(e.fiyat, y.fiyat);
      if (fy.ekle.length) {
        isler.push(api("fiyatlar", { method: "POST", donus: "resolution=merge-duplicates",
          body: fy.ekle.map(function (t) { return { villa_id: v.id, tarih: t, tutar: v.fiyatlar[t] }; }) }));
      }
      fy.sil.forEach(function (t) {
        isler.push(api("fiyatlar?villa_id=eq." + v.id + "&tarih=eq." + t, { method: "DELETE" }));
      });

      var gl = fark(e.gelir, y.gelir);
      if (gl.ekle.length) {
        isler.push(api("gelirler", { method: "POST", donus: "resolution=merge-duplicates",
          body: gl.ekle.map(function (id) {
            var g = v.gelirler.filter(function (x) { return x.id === id; })[0];
            return { id: g.id, villa_id: v.id, aciklama: g.aciklama, tutar: g.tutar, tarih: g.tarih };
          }) }));
      }
      gl.sil.forEach(function (id) { isler.push(api("gelirler?id=eq." + id, { method: "DELETE" })); });
    }

    var gd = fark(e.gider, y.gider);
    if (gd.ekle.length) {
      isler.push(api("giderler", { method: "POST", donus: "resolution=merge-duplicates",
        body: gd.ekle.map(function (id) {
          var g = v.giderler.filter(function (x) { return x.id === id; })[0];
          return { id: g.id, villa_id: v.id, aciklama: g.aciklama, tutar: g.tutar, tarih: g.tarih,
                   fis_yol: (g.foto && /^https?:/.test(g.foto.tam)) ? g.foto.tam : null,
                   ekleyen: g.ekleyen || VT.kullanici().id };
        }) }));
    }
    gd.sil.forEach(function (id) { isler.push(api("giderler?id=eq." + id, { method: "DELETE" })); });

    var ft = fark(e.foto, y.foto);
    if (ft.ekle.length) {
      isler.push(api("villa_fotograflar", { method: "POST", donus: "resolution=merge-duplicates",
        body: ft.ekle.map(function (id) {
          var f = v.fotolar.filter(function (x) { return x.id === id; })[0];
          return { id: f.id, villa_id: v.id, yol: f.url, sira: v.fotolar.indexOf(f) };
        }) }));
    }
    ft.sil.forEach(function (id) { isler.push(api("villa_fotograflar?id=eq." + id, { method: "DELETE" })); });

    var nt = fark(e.not, y.not);
    if (nt.ekle.length) {
      isler.push(api("misafir_notlari", { method: "POST", donus: "resolution=merge-duplicates",
        body: nt.ekle.map(function (k) {
          var n = v.misafirNot[k];
          return { villa_id: v.id, anahtar: k, aciklama: n.not || null, son_teklif: n.sonTeklif || null };
        }) }));
    }

    if (bakici) {
      isler = isler.map(function (pr) {
        return pr.catch(function (er) {
          if (/row-level security|permission denied|\(403\)/i.test(String((er && er.message) || ""))) return null;
          throw er;
        });
      });
    }
    return Promise.all(isler).then(function () {
      v.__anlik = y;
      // bakıcı rezervasyon ekledi/sildi: kalan tutarları sunucudan tazele
      if (bakici && (rz.ekle.length || rz.sil.length)) {
        VT.bakiciKalanlar(v).then(function () {
          try { window.dispatchEvent(new CustomEvent("vt-kalanlar", { detail: v.id })); } catch (e) {}
        });
      }
    });
  };

  // Kalıcı silme yok: silindi_tarih doldurulur, 30 gün "Silinen villalar"da kalır
  VT.silinenler = [];
  VT.villaSil = function (v) {
    return api("villalar?id=eq." + v.id, { method: "PATCH", donus: "return=representation",
      body: { silindi_tarih: new Date().toISOString() } });
  };
  VT.villaGeriGetir = function (id) {
    return api("villalar?id=eq." + id, { method: "PATCH", donus: "return=representation",
      body: { silindi_tarih: null } }).then(function (d) {
      if (Array.isArray(d) && !d.length) throw new Error("Bu villayı geri getirme yetkiniz yok.");
      return d;
    });
  };

  // ---------------- davet ----------------
  VT.davetOlustur = function (villaId) {
    var harf = "ABCDEFGHJKLMNPRSTUVYZ23456789", kod = "";
    for (var i = 0; i < 6; i++) kod += harf[Math.floor(Math.random() * harf.length)];
    return api("davetler", {
      method: "POST", donus: "return=representation",
      body: { kod: kod, villa_id: villaId, rol: "bakici", olusturan: VT.kullanici().id }
    }).then(function () { return kod; });
  };

  // ---------------- özel teklifler (Görev 13.7) ----------------
  // Kayıt: aynı kodla tekrar gönderilirse günceller (kod + villa sahibi)
  VT.teklifKaydet = function (t) {
    return api("teklifler?on_conflict=kod", {
      method: "POST", donus: "resolution=merge-duplicates,return=representation", body: t
    });
  };
  VT.teklifler = function (villaId) {
    return api("teklifler?villa_id=eq." + encodeURIComponent(villaId) + "&order=olusturma.desc&select=*");
  };
  VT.teklifDurum = function (kod, durum) {
    return api("teklifler?kod=eq." + encodeURIComponent(kod), {
      method: "PATCH", donus: "return=minimal", body: { durum: durum }
    });
  };

  VT.davetiKullan = function (kod) {
    return VT.rpc("daveti_kullan", { p_kod: String(kod || "").toUpperCase().trim() });
  };

  VT.hesabiSil = function () {
    return VT.rpc("hesabimi_sil").then(function () { oturumYaz(null); });
  };

  // ---------------- yerel veriyi taşıma ----------------
  VT.yereliTasi = function (yerelVillalar, ilerle) {
    var sira = Promise.resolve(), toplam = yerelVillalar.length, n = 0;
    yerelVillalar.forEach(function (v) {
      sira = sira.then(function () {
        n++; if (ilerle) ilerle(n, toplam, v.ad);
        var eski = {};
        v.id = yeniId();
        (v.rez || []).forEach(function (r) {
          eski[r.id] = yeniId(); r.id = eski[r.id];
          (r.odemeler || []).forEach(function (o) { o.id = yeniId(); });
        });
        (v.giderler || []).forEach(function (g) { g.id = yeniId(); });
        (v.gelirler || []).forEach(function (g) { g.id = yeniId(); });
        (v.fotolar || []).forEach(function (f) { f.id = yeniId(); });
        v.__anlik = null;
        return VT.villaYaz(v).then(function () {
          v.__anlik = { villa: "", rez: {}, mali: {}, odeme: {}, fiyat: {}, gider: {}, gelir: {}, foto: {}, not: {} };
          return VT.senkron(v);
        });
      });
    });
    return sira.then(function () { return yerelVillalar; });
  };

  // ---------------- Görev 32: dış takvimler (Airbnb, Booking, …) ----------------
  // Sunucu tarafı (VERITABANI_GOREV32.sql) kurulmadıysa tablo / fonksiyon yoktur: hazirDegil(e) true döner, uygulama
  // bu bölümleri gizler ya da "hazırlanıyor" der; çökmez.
  function hazirDegil(e) {
    return /(\(404\)|PGRST20[0-9]|42P01|42883|could not find|does not exist|schema cache|relation .* does not)/i.test(String((e && e.message) || e || ""));
  }
  function bugunGun() { var d = new Date(Date.now() + 3 * 3600 * 1000); return d.toISOString().slice(0, 10); }
  function fonksiyon(ad, govde, tekrar) {
    var jt = (VT.oturum && VT.oturum.access_token) || KEY;
    return fetch(URL_ + "/functions/v1/" + ad, {
      method: "POST", headers: { Authorization: "Bearer " + jt, apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(govde || {})
    }).then(function (r) {
      if (r.status === 401 && !tekrar) return tokenYenile().then(function () { return fonksiyon(ad, govde, true); });
      return r.text().then(function (t) {
        var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
        if (r.status === 404 && !(d && d.hata)) { var e0 = new Error("takvim-esitle (404)"); e0.hazirDegil = true; throw e0; }
        if (!r.ok) throw new Error((d && d.hata) || "Takvimler şu an kontrol edilemedi.");
        return d || {};
      });
    }, function () { throw new Error("Takvimler şu an kontrol edilemedi."); });
  }
  VT.dt = {
    hazirDegil: hazirDegil,
    // bütün erişilen villaların bugünden sonraki dış blokları (bakıcı da okur; adres yok)
    bloklar: function (villaIdler) {
      if (!villaIdler.length) return Promise.resolve([]);
      return api("dis_bloklar?select=id,takvim_id,villa_id,baslangic,bitis,tur,bagli_rezervasyon&villa_id=in.(" + villaIdler.join(",") +
        ")&bitis=gte." + bugunGun() + "&order=baslangic");
    },
    // takvimlerin adı ve durumu (adres OLMADAN; bakıcı da görür)
    durumlar: function (villaId) { return VT.rpc("takvim_durumlari", { p_villa: villaId }); },
    // sahip: adresli tam liste
    takvimler: function (villaId) {
      return api("dis_takvimler?select=id,kaynak,ad,adres,aktif,son_basari,son_deneme,son_hata,hata_sayisi&villa_id=eq." + villaId + "&order=olusturma");
    },
    ekle: function (villaId, kaynak, ad, adres) {
      return api("dis_takvimler", { method: "POST", donus: "return=representation", body: { villa_id: villaId, kaynak: kaynak, ad: ad, adres: adres } })
        .then(function (d) { return (d && d[0]) || null; });
    },
    guncelle: function (id, alan) { return api("dis_takvimler?id=eq." + id, { method: "PATCH", donus: "return=representation", body: alan }); },
    sil: function (id) { return api("dis_takvimler?id=eq." + id, { method: "DELETE" }); },
    cakismalar: function () {
      return api("cakismalar?select=id,villa_id,rezervasyon_id,blok_id,takvim_ad,baslangic,bitis,durum,olusturma&durum=eq.acik&order=olusturma");
    },
    // 33.8 "Bağlamayı bize bırakın": sahip talep açar (yalnız 'bekliyor'), yönetici listeler / günceller
    talepler: function (villaId) {
      return api("baglanti_talepleri?select=id,site,sayfa_linki,notu,durum,yonetici_notu,olusturma,guncelleme&villa_id=eq." + villaId + "&order=olusturma.desc");
    },
    talepEkle: function (villaId, site, link, not) {
      return api("baglanti_talepleri", { method: "POST", donus: "return=representation",
        body: { villa_id: villaId, site: site, sayfa_linki: link || null, notu: not || null } }).then(function (d) { return (d && d[0]) || null; });
    },
    tumTalepler: function () { return VT.rpc("tum_talepler"); },
    talepGuncelle: function (id, durum, not) { return VT.rpc("talep_guncelle", { p_id: id, p_durum: durum, p_not: not == null ? null : not }); },
    cakismaCoz: function (id, durum, not) { return VT.rpc("cakisma_coz", { p_id: id, p_durum: durum, p_not: not || null }); },
    icalAnahtar: function (villaId, yenile) { return VT.rpc("ical_anahtarim", { p_villa: villaId, p_yenile: !!yenile }); },
    icalAdres: function (anahtar) { return URL_ + "/functions/v1/takvim-ver/" + anahtar + ".ics"; },
    tutmaAl: function (villaId, bas, bit) { return VT.rpc("tutma_al", { p_villa: villaId, p_bas: bas, p_bit: bit }); },
    tutmaBirak: function (id) { return VT.rpc("tutma_birak", { p_id: id }); },
    blokRez: function (blokId, misafir) { return VT.rpc("blok_rez_olustur", { p_blok: blokId, p_misafir: misafir || null }); },
    // takvim-esitle: { villa_id[, bas, bit] } ya da { villa_id, deneme: {adres, kaynak} }
    esitle: function (govde) { return fonksiyon("takvim-esitle", govde); },
    // 32.6: yeni rezervasyon VT.senkron'dan ayrı, tek POST ile (sunucu kilidi hatası yakalanabilsin)
    rezGonder: function (v, r, disKontrol) {
      var satir = rezSatiri(v, r);
      if (disKontrol) { satir.dis_kontrol = disKontrol; satir.dis_kontrol_zamani = new Date().toISOString(); }
      return kolonluApi("rezervasyonlar", { method: "POST", donus: "resolution=merge-duplicates", body: [satir] });
    }
  };
  // "DIS_CAKISMA: Airbnb 2026-11-17 - 2026-11-21" / "TUTMA_VAR: …" → { tur, site, bas, bit }
  VT.dt.kilitHatasi = function (e) {
    var m = String((e && e.message) || e || "");
    var a = /DIS_CAKISMA:\s*(.*?)\s+(\d{4}-\d{2}-\d{2})\s*-\s*(\d{4}-\d{2}-\d{2})/.exec(m);
    if (a) return { tur: "dis", site: a[1], bas: a[2], bit: a[3] };
    if (/TUTMA_VAR/.test(m)) return { tur: "tutma" };
    return null;
  };

  window.VT = VT;
})();
