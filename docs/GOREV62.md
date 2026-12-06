# GÖREV 62 — Gerçek Paylaşım Uzantısı (Share Extension): Villa Takvimim paylaş satırında kendiliğinden çıksın

Zeyd (6 Aralık, build 296): WhatsApp'ta PDF → Paylaş. WhatsApp, Instagram vb. uygulama satırında kendiliğinden görünüyor;
Villa Takvimim yalnız "Diğer (•••) → Düzenle → +" ile ekleniyor. Sebep: onların **Share Extension**'ı var; bizde yalnız belge türü
kaydı (Görev 54.1, CFBundleDocumentTypes) var — bu yalnız "Diğer" listesinde / "…ile aç"ta görünür. Görev 54.2'yi şimdi yapıyoruz.

**Kurallar:** Veritabanına dokunma, deploy etme, canlıya gönderme. Apple anahtarlarını yazma. Görev 61 yerelde bekliyor:
**62 bitince 61 + 62 main'e TEK push** (önce `git pull --rebase`), GitHub Actions'ın (iOS) yeşil olduğunu bekleyip doğrula.

## Zeyd'in Apple'da yaptığı (PM anlattı; bu görevden ÖNCE yapılmış olacak)

- App Group: `group.com.zeydtekin.villatakvim`
- Yeni App ID: `com.zeydtekin.villatakvim.paylas` (App Groups açık, yukarıdaki grup seçili)
- Ana App ID `com.zeydtekin.villatakvim`: App Groups açık, aynı grup seçili (Push zaten açık)
Bunlar yoksa / yanlışsa DUR ve PROJE_DURUMU'na eksik olanı yaz.

## 62.1 — Paylaşım uzantısı

- Xcode projesine Share Extension hedefi: ad "Villa Takvimim", bundle id `com.zeydtekin.villatakvim.paylas`, iOS hedefi ana uygulamayla aynı.
- Kabul ettiği türler (NSExtensionActivationRule): PDF (en çok 1), resim (en çok 1), düz metin (WhatsApp mesajı), — 5 MB sınırı
  uygulamadaki gibi.
- Arayüz: tam ekran sistem formu (SLComposeServiceViewController) DEĞİL; küçük, bizim renklerimizde bir kart: "Villa Takvimim'e
  gönderiliyor…" → dosyayı App Group kabına kopyala (`belge-gelen/` + tür + zaman), ana uygulamayı `villatakvim://belge?id=...` ile aç
  (uzantıdan açma için bilinen güvenli yol; App Store'da sorun çıkarmayan yöntemi kullan), uzantıyı kapat. Uygulama açılamazsa kartta
  "Villa Takvimim'i açın, belge sizi bekliyor" yazsın; uygulama açılınca bekleyen belgeyi kendisi bulsun.
- Ana uygulama: açılışta ve öne gelince App Group'ta bekleyen belge var mı bak → Görev 53 akışı (okuma + eşleştirme + onay).
  İşi bitince dosyayı sil (belge saklanmaz kuralı). 24 saatten eski bekleyenleri sessizce sil.
- Ana uygulama ve uzantı entitlements: `com.apple.security.application-groups` = [group.com.zeydtekin.villatakvim]
  (ana uygulamada aps-environment kalır).
- 54.1'deki belge türü kaydı kalsın ("…ile aç" için de çalışsın).

## 62.2 — CI imzalama

- `ios/ci/profil-al.sh` (ASC API) iki bundle id için App Store profili alsın / oluştursun; ExportOptions.plist `provisioningProfiles`
  iki girdi. Uzantı hedefi de Manual + Apple Distribution ile imzalansın; `imza-duzelt.sh` uzantıya da uygulansın.
- Uzantının Info.plist'inde CFBundleShortVersionString / CFBundleVersion ana uygulamayla aynı (CI'daki build numarası ikisine de).

## 62.3 — Rehber: doğru adımlar ve doğru yer

Zeyd'e göre rehber faydalı ama yeri ve adımları yanlış:
- **Yer:** Villalar ekranındaki "WhatsApp'tan tek dokunuşla göndermek için" bağlantısını KALDIR. Rehber yalnız "Belgeden rezervasyon
  ekle"ye dokununca açılan pencerede, seçeneklerin (Fotoğraf çek / Galeriden seç / Dosya / Metni yapıştır) altında, dokunulabilir
  bir **düğme-satır** olarak: solda paylaş simgesi (kare + yukarı ok, iOS paylaş simgesine benzer ama kendi çizimimiz), metin
  "WhatsApp'tan da gönderebilirsiniz", sağda "Nasıl? ›". (WhatsApp logosu KULLANMA.)
- **Adımlar** (uzantı varken, resimli, 3 adım):
  1. WhatsApp'ta PDF'e **dokunup açın**.
  2. Sağ alttaki **Paylaş** simgesine dokunun (simgeyi çiz).
  3. Uygulama sırasında **Villa Takvimim**'e dokunun. Görünmüyorsa sırayı sola kaydırıp **Diğer (•••)**'e dokunun, sağ üstte
     **Düzenle** → Villa Takvimim'in yanındaki **+** (Favoriler'e eklenir, hep başta durur).
- Uygulamaya ilk kez paylaşım yoluyla belge gelince gösterilen tek seferlik ipucu kalsın, metni bu adımlara uysun.

## Test (kısa)

- CI derlemesi yeşil (iki hedef imzalı). Simülatörde Dosyalar → PDF → Paylaş → Villa Takvimim → uygulama açılıyor → onay ekranı
  (ekran görüntüleri). Uygulama kapalıyken ve açıkken.
- Rehber penceresi ekran görüntüsü (normal ve büyük yazı).

## Bitince

61 + 62 tek push, Actions yeşil, build numarası. PROJE_DURUMU güncelle. En altta çok kısa özet + Zeyd'in iPhone'da nasıl deneyeceği.
