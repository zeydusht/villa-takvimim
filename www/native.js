/* ============================================================
   VİLLA TAKVİM — app (iOS/Android) uyumluluk katmanı
   Sadece telefon uygulamasının içinde çalışır; web sitesinde
   hiçbir şey yapmaz. Sitenin koduna dokunmadan app'e uyarlar.
   ============================================================ */
(function () {
  "use strict";

  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

  var P = Cap.Plugins || {};
  var SITE = String((window.VILLA_CONFIG || {}).siteUrl || "").replace(/\/+$/, "");
  var platform = Cap.getPlatform ? Cap.getPlatform() : "";

  document.documentElement.classList.add("native", "native-" + platform);

  // ---------- açılış ekranı ----------
  // Görev 16.2: native açılış ekranını acilis.js gizler (web perdesi hazır olunca).
  // Bir şey ters giderse ekran takılı kalmasın diye 3 sn sonra yine de gizlenir.
  setTimeout(function () {
    try { if (P.SplashScreen && P.SplashScreen.hide) P.SplashScreen.hide({ fadeOutDuration: 150 }); } catch (e) {}
  }, 3000);

  // ---------- 19B.4 klavye ----------
  // iOS'ta web görünümü klavyeyle küçülmez (capacitor.config: Keyboard.resize = "none"); klavye yüksekliği uygulamaya
  // bildirilir, panelin alt kenarı klavyenin hemen üstüne oturur (index.html → VTKlavye). Android kendi boyutlandırmasını yapar.
  try {
    if (P.Keyboard && P.Keyboard.addListener && platform === "ios") {
      P.Keyboard.addListener("keyboardWillShow", function (b) { if (window.VTKlavye) window.VTKlavye((b && b.keyboardHeight) || 0); });
      // 24.1: DidShow = "klavye oturdu": alan bundan sonra tek kaydırmayla klavyenin üstüne gelir (klavyeyeHizala).
      // Görünen alan (visualViewport) küçüldüyse karar ona göre; bu yükseklik yalnız yedek.
      P.Keyboard.addListener("keyboardDidShow", function (b) { if (window.VTKlavye && b && b.keyboardHeight) window.VTKlavye(b.keyboardHeight, true); });
      P.Keyboard.addListener("keyboardWillHide", function () { if (window.VTKlavye) window.VTKlavye(0); });
    }
  } catch (e) {}

  // ---------- dış linkler ----------
  // App içinde yeni sekme olmadığı için bu linkler hiçbir şey yapmıyordu.
  // Web linkleri uygulama içi tarayıcıda, WhatsApp / telefon / e-posta ise
  // ilgili uygulamada açılır. Uygulamanın içindeki sayfalar (ör. gizlilik)
  // canlı sitedeki karşılığıyla açılır, böylece geri dönmek kolay olur.
  function tamAdres(href) {
    if (!href) return "";
    if (/^(https?:|tel:|mailto:|sms:|whatsapp:)/i.test(href)) return href;
    if (/^(javascript:|#|blob:|data:)/i.test(href)) return "";
    return SITE ? SITE + "/" + href.replace(/^\.?\/+/, "") : "";
  }

  function disariAc(url) {
    if (!url) return false;
    if (/^https?:/i.test(url) && !/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(url) &&
        P.Browser && P.Browser.open) {
      P.Browser.open({ url: url, presentationStyle: "popover" });
      return true;
    }
    if (P.App && P.App.openUrl) {
      P.App.openUrl({ url: url }).catch(function () { location.href = url; });
      return true;
    }
    location.href = url;
    return true;
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var harici = a.target === "_blank" || /^(https?:|tel:|mailto:|sms:)/i.test(href);
    if (!harici || a.hasAttribute("download")) return;
    var url = tamAdres(href);
    if (!url) return;
    e.preventDefault();
    disariAc(url);
  }, true);

  var eskiAc = window.open;
  window.open = function (url) {
    var tam = tamAdres(String(url || ""));
    if (tam && disariAc(tam)) return null;
    return eskiAc ? eskiAc.apply(window, arguments) : null;
  };

  // ---------- durum çubuğu (saat/pil) rengi ----------
  // Yeşil üst barın olduğu ekranlarda beyaz yazı, beyaz ekranlarda koyu yazı.
  var sonStil = "";
  function stilAyarla() {
    if (!P.StatusBar || !P.StatusBar.setStyle) return;
    var bar = document.querySelector(".appBar");
    // açılış animasyonu (koyu #10180D perde) ekrandayken de beyaz yazı
    var yesil = !!document.getElementById("acilis") || !!(bar && bar.offsetParent !== null);
    // 65.1: demoda saatin altında açık sarı demo şeridi var: her zaman koyu yazı
    if (document.documentElement.classList.contains("demo")) yesil = false;
    var stil = yesil ? "DARK" : "LIGHT"; // DARK = beyaz yazı, LIGHT = koyu yazı
    if (stil === sonStil) return;
    sonStil = stil;
    P.StatusBar.setStyle({ style: stil }).catch(function () {});
  }
  var bekle = 0;
  new MutationObserver(function () {
    clearTimeout(bekle);
    bekle = setTimeout(stilAyarla, 60);
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
  document.addEventListener("DOMContentLoaded", stilAyarla);
  stilAyarla();

  if (platform === "android" && P.StatusBar && P.StatusBar.setOverlaysWebView) {
    P.StatusBar.setOverlaysWebView({ overlay: true }).catch(function () {});
  }

  // ---------- Android geri tuşu ----------
  if (platform === "android" && P.App && P.App.addListener) {
    P.App.addListener("backButton", function (d) {
      // 59.6: açık pencere varsa önce o kapanır (kaydedilmemiş rezervasyon formunda soru sorulur)
      if (document.querySelector(".overlay:not(.kapaniyor)")) { window.dispatchEvent(new CustomEvent("vt-geri")); return; }
      if (d && d.canGoBack) history.back();
      else if (P.App.minimizeApp) P.App.minimizeApp();
    });
  }

  // ---------- dosya indirme / paylaşma ----------
  // App içinde <a download> çalışmıyor. Dosyayı geçici klasöre yazıp
  // telefonun paylaş menüsünü açar (Dosyalar'a kaydet, WhatsApp, Mail…).
  function base64(blob) {
    return new Promise(function (ok, hata) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1] || ""); };
      r.onerror = function () { hata(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function dosyaPaylas(blob, dosyaAdi) {
    var FS = P.Filesystem, SH = P.Share;
    if (!FS || !SH) return Promise.reject(new Error("Paylaşım eklentisi yok"));
    var ad = String(dosyaAdi || "dosya").replace(/[\/:*?"<>|]/g, "-");
    return base64(blob).then(function (veri) {
      return FS.writeFile({ path: ad, data: veri, directory: "CACHE" });
    }).then(function (sonuc) {
      return SH.share({ title: ad, files: [sonuc.uri] });
    }).catch(function (e) {
      // Kullanıcı paylaş menüsünü kapattıysa hata sayma
      if (e && /cancel/i.test(String(e.message || e))) return;
      throw e;
    });
  }
  window.VTNative = window.VTNative || {};
  window.VTNative.dosyaPaylas = dosyaPaylas;

  // Gerçek titreşim (iPhone'da navigator.vibrate çalışmaz). Sadece uygulama içinde; web'de bu dosya hiçbir şey yapmaz.
  //   "basari" → notification success, "uyari" → notification warning, "sil" / "orta" → impact medium, "hafif" → impact light,
  //   "secim" → selectionChanged (31.4). Hangi olayda hangisi: index.html TITRESIM_DILI.
  window.VTNative.titret = function (tur) {
    var H = P.Haptics;
    if (!H) return;
    try {
      if (tur === "basari") H.notification({ type: "SUCCESS" }).catch(function () {});
      else if (tur === "uyari") H.notification({ type: "WARNING" }).catch(function () {});
      else if (tur === "hata") H.notification({ type: "ERROR" }).catch(function () {});   // 51.6: hata bildirimi
      else if (tur === "sil") H.impact({ style: "MEDIUM" }).catch(function () {});
      else if (tur === "hafif") H.impact({ style: "LIGHT" }).catch(function () {});
      else if (tur === "orta") H.impact({ style: "MEDIUM" }).catch(function () {});   // 48.2: pencere çekme eşiği
      else if (tur === "secim") {
        // iOS'ta selectionChanged yalnız selectionStart ile selectionEnd arasında titreşir
        Promise.resolve(H.selectionStart && H.selectionStart()).then(function () { return H.selectionChanged(); })
          .then(function () { return H.selectionEnd && H.selectionEnd(); }).catch(function () {});
      }
    } catch (e) {}
  };

  // 52.6: "Belgeden doldur" → "Galeriden seç" galeriyi, "Fotoğraf çek" kamerayı DOĞRUDAN açar (input type=file iOS'un kendi
  // "Fotoğraf Arşivi / Fotoğraf Çek / Dosya Seç" menüsünü yeniden soruyordu). Sonuç JPEG base64, en uzun kenar 1600 px.
  // İptal: "cancel" içeren hata; izin reddi: "denied" içeren hata (sayfa "Ayarları aç" gösterir).
  if (P.Camera && P.Camera.getPhoto) {
    window.VTNative.fotoAl = function (kaynak) {
      return P.Camera.getPhoto({
        source: kaynak === "kamera" ? "CAMERA" : "PHOTOS", resultType: "base64", quality: 85,
        width: 1600, height: 1600, correctOrientation: true, saveToGallery: false,
      }).then(function (f) {
        var bc = f && f.base64String; if (!bc) throw new Error("bos");
        return { veri: bc, mime: /png/i.test(f.format || "") ? "image/png" : "image/jpeg" };
      });
    };
  }
  // 58.1: izin önce okunur (sayfa iPhone'un penceresinden önce kendi kısa sorusunu gösterir). Sayfa yalnız "kamera" için kullanır:
  // 58.3'ten beri galeri izin istemez (scripts/kamera-yama.js; iPhone'un seçicisi PHPicker izinsiz çalışır).
  // Sonuç "granted" | "limited" (yalnız galeri, sınırlı erişim) | "denied" | "prompt" (Android "prompt-with-rationale" da prompt).
  if (P.Camera && P.Camera.checkPermissions && P.Camera.requestPermissions) {
    var fotoIzinAd = function (tur) { return tur === "kamera" ? "camera" : "photos"; };
    var fotoIzinDurum = function (x) { return x === "granted" || x === "limited" || x === "denied" ? x : "prompt"; };
    window.VTNative.fotoIzin = function (tur) {
      return P.Camera.checkPermissions().then(function (r) { return fotoIzinDurum(r && r[fotoIzinAd(tur)]); });
    };
    window.VTNative.fotoIzinIste = function (tur) {
      return P.Camera.requestPermissions({ permissions: [fotoIzinAd(tur)] })
        .then(function (r) { return fotoIzinDurum(r && r[fotoIzinAd(tur)]); });
    };
  }
  // 58.1: uygulama öne gelince (ör. Ayarlar'dan izin açılıp dönünce) sayfa izinleri yeniden denetler
  if (P.App && P.App.addListener) {
    P.App.addListener("appStateChange", function (s) {
      if (s && s.isActive) {
        try { window.dispatchEvent(new CustomEvent("vt-one-geldi")); } catch (e) {}
        paylasimTara();   // 62.1
      }
    });
  }
  // 54.1: WhatsApp / Dosyalar → "Paylaş" → Villa Takvimim. iOS dosyayı uygulamanın Inbox klasörüne kopyalayıp file:// adresiyle açar
  // (Android: ACTION_VIEW, content://). Uygulama kapalıyken açıldıysa adres getLaunchUrl'den gelir. Sayfa hazır olunca
  // "vt-belge-gelen" olayıyla (ya da VTNative.gelenBelge'den) alır.
  // 62.1: Paylaşım uzantısı (Share Extension) belgeyi App Group kabına (belge-gelen/) koyar ve uygulamayı villatakvim://belge?id=<ad>
  // ile açar. Açamadıysa belge orada bekler: uygulama açılışta ve her öne gelişte kendisi bakar (VTPaylasim.bekleyenler, uygulamanın
  // kendi küçük eklentisi: ios/App/App/VTPaylasimPlugin.swift). Sayfaya "paylasim:<ad>" adresiyle verilir; okunur, sonra silinir.
  // Aynı belge iki kez verilmez (açılış + öne gelme olayları üst üste gelebilir). 24 saatten eskileri eklenti sessizce siler.
  var PAY = P.VTPaylasim || null, payGorulen = {};
  var gelen = function (u) {
    if (!/^(file|content|paylasim):/i.test(u || "")) return;
    window.VTNative.gelenBelge = u;
    try { window.dispatchEvent(new CustomEvent("vt-belge-gelen", { detail: { url: u } })); } catch (e) {}
  };
  function paylasimTara() {
    if (!PAY || !PAY.bekleyenler) return;
    PAY.bekleyenler().then(function (r) {
      var l = (r && r.belgeler) || [];
      for (var i = 0; i < l.length; i++) {
        var u = "paylasim:" + l[i].ad;
        if (payGorulen[u]) continue;
        payGorulen[u] = 1; gelen(u); return;   // birer birer (en yenisi); sıradaki bir sonraki öne gelişte
      }
    }).catch(function () {});
  }
  if (P.App && P.App.addListener) {
    var urlGeldi = function (u) {
      if (/^villatakvim:/i.test(u || "")) return paylasimTara();   // uzantı uygulamayı açtı
      gelen(u);
    };
    P.App.addListener("appUrlOpen", function (d) { urlGeldi(d && d.url); });
    if (P.App.getLaunchUrl) P.App.getLaunchUrl().then(function (d) { urlGeldi(d && d.url); }).catch(function () {});
  }
  paylasimTara();
  var payAd = function (u) { return String(u).slice("paylasim:".length); };
  if (P.Filesystem || PAY) {
    window.VTNative.belgeOku = function (u) {
      if (/^paylasim:/i.test(u || "")) {
        if (!PAY) return Promise.resolve(null);
        return PAY.oku({ ad: payAd(u) }).then(function (r) { return r && typeof r.veri === "string" ? r.veri : null; });
      }
      if (!P.Filesystem) return Promise.resolve(null);
      return P.Filesystem.readFile({ path: u }).then(function (r) { return typeof r.data === "string" ? r.data : null; });
    };
    // belge saklanmaz: okununca Inbox'taki / App Group'taki kopya silinir (content:// adresi başka uygulamanındır, silinmez)
    window.VTNative.belgeSil = function (u) {
      if (/^paylasim:/i.test(u || "")) return PAY ? PAY.sil({ ad: payAd(u) }).catch(function () {}) : Promise.resolve();
      if (!/^file:/i.test(u || "") || !P.Filesystem) return Promise.resolve();
      return P.Filesystem.deleteFile({ path: u }).catch(function () {});
    };
  }
  // 63.1: cihaz üstü metin tanıma (Apple Vision; ios/App/App/VTMetinTaniPlugin.swift). Fotoğraf telefonda okunur, hiçbir yere
  // gitmez. Android'de yok (sayfa resmi telefonda okuyamaz → izin sorusu).
  if (P.VTMetinTani && P.VTMetinTani.tani) {
    window.VTNative.metinTani = function (b64) { return P.VTMetinTani.tani({ veri: b64 }); };
  }
  // 55.1: iPhone bildirimleri (APNs, @capacitor/push-notifications). İzin yalnız istenince (ilk açılışta değil).
  // Token gelince "vt-push-token" olayı; uygulama açıkken gelen bildirim "vt-push-geldi" (iOS banner yok, sayfa kendi kartını
  // gösterir: capacitor.config presentationOptions []); bildirime dokununca "vt-push-dokundu" (kapalıyken açıldıysa bekleyenDokunus).
  if (P.PushNotifications) {
    var PN = P.PushNotifications, kayitBekleyen = null;
    var olay = function (ad, d) { try { window.dispatchEvent(new CustomEvent(ad, { detail: d })); } catch (e) {} };
    var push = window.VTNative.push = { token: null, bekleyenDokunus: null };
    PN.addListener("registration", function (t) {
      push.token = t && t.value;
      if (kayitBekleyen) { kayitBekleyen.ok(push.token); kayitBekleyen = null; }
      olay("vt-push-token", { token: push.token });
    });
    PN.addListener("registrationError", function (e) {
      if (kayitBekleyen) { kayitBekleyen.no(new Error((e && e.error) || "kayit")); kayitBekleyen = null; }
    });
    PN.addListener("pushNotificationReceived", function (n) {
      olay("vt-push-geldi", { baslik: n && n.title, metin: n && n.body, veri: (n && n.data) || {} });
    });
    PN.addListener("pushNotificationActionPerformed", function (a) {
      var d = (a && a.notification && a.notification.data) || {};
      push.bekleyenDokunus = d; olay("vt-push-dokundu", d);
    });
    // "granted" | "denied" | "prompt"
    push.durum = function () {
      return PN.checkPermissions().then(function (r) { var x = r && r.receive; return x === "granted" || x === "denied" ? x : "prompt"; });
    };
    // 58.2: yalnız iPhone'un izin penceresi; sonuç "granted" | "denied" | "prompt" (kayıt ayrı: kaydol)
    push.izinIste = function () {
      return PN.requestPermissions().then(function (r) { var x = r && r.receive; return x === "granted" || x === "denied" ? x : "prompt"; });
    };
    // APNs'e kaydolur, token'ı döndürür (izin verilmiş olmalı)
    push.kaydol = function () {
      return new Promise(function (ok, no) {
        kayitBekleyen = { ok: ok, no: no };
        PN.register().catch(no);
        setTimeout(function () { if (kayitBekleyen) { kayitBekleyen.no(new Error("zaman")); kayitBekleyen = null; } }, 20000);
      });
    };
    // izin ister, kaydolur, token'ı döndürür
    push.ac = function () {
      return push.izinIste().then(function (d) {
        if (d !== "granted") throw new Error("izin");
        return push.kaydol();
      });
    };
    push.kapat = function () { return (PN.unregister ? PN.unregister() : Promise.resolve()).catch(function () {}); };
    // izin zaten verilmişse her açılışta yeniden kaydolur (token değiştiyse güncellenir)
    push.tazele = function () { return push.durum().then(function (d) { if (d === "granted") PN.register().catch(function () {}); return d; }); };
  }
  // 52.6: izin reddedilince "Ayarları aç" (iOS: app-settings: adresini sistem açar; Capacitor dış adresleri UIApplication.open'a verir)
  window.VTNative.ayarlariAc = function () { location.href = "app-settings:"; };

  // Sayfadaki navigator.share({files}) çağrıları da aynı yoldan gitsin.
  if (P.Filesystem && P.Share) {
    var eskiShare = navigator.share ? navigator.share.bind(navigator) : null;
    var eskiCanShare = navigator.canShare ? navigator.canShare.bind(navigator) : null;
    try {
      navigator.canShare = function (d) {
        if (d && d.files && d.files.length) return true;
        return eskiCanShare ? eskiCanShare(d) : !!eskiShare;
      };
      navigator.share = function (d) {
        if (d && d.files && d.files.length) {
          var f = d.files[0];
          return dosyaPaylas(f, f.name || d.title);
        }
        if (eskiShare) return eskiShare(d);
        return P.Share.share({ title: d && d.title, text: d && d.text, url: d && d.url });
      };
    } catch (e) {}
  }
})();
