// Görev 58.3: "Galeriden seç" iPhone'un fotoğraf seçicisini (PHPicker) İZİN İSTEMEDEN açsın.
// @capacitor/camera 8.x galeri için seçiciyi açmadan önce PHPhotoLibrary izni istiyor (getPhoto da pickImages da showPhotos'tan
// geçiyor). PHPicker uygulamanın dışında çalışır, uygulamaya yalnız seçilen fotoğrafı verir ve izin gerektirmez; eklenti de
// fotoğrafı izinsiz okuyabiliyor (izin yokken yalnız EXIF ek bilgisi boş kalır). Bu betik showPhotos()'u doğrudan seçiciyi açacak
// şekilde değiştirir.
// - npm ci / npm install sonrası kendiliğinden çalışır (package.json → postinstall); iOS derlemesi bundan sonra yapılır.
// - Defalarca çalışabilir (zaten yamalıysa dokunmaz). Eklenti güncellenip beklenen kod bulunamazsa HATA verir (sessizce geçmez).
// - Kamera (showCamera) ve izin metinleri değişmez: NSPhotoLibraryUsageDescription Info.plist'te KALMALI (eklentinin getPhoto'su
//   üç metinden biri eksikse hiç çalışmıyor), ama artık hiçbir yerde izin penceresi açılmadığı için kullanıcıya gösterilmez.
"use strict";
const fs = require("fs");
const path = require("path");

const DOSYA = path.join(__dirname, "..", "node_modules", "@capacitor", "camera", "ios", "Sources", "CameraPlugin", "CameraPlugin.swift");
const ISARET = "VT-YAMA-58.3";

function yamala(metin) {
  if (metin.includes(ISARET)) return { metin, durum: "zaten" };
  const bas = metin.indexOf("    func showPhotos() {");
  const son = metin.indexOf("    func presentCameraPicker() {");
  if (bas < 0 || son < 0 || son < bas) throw new Error("showPhotos() bulunamadı (@capacitor/camera değişmiş olabilir)");
  const eski = metin.slice(bas, son);
  if (!/PHPhotoLibrary\.requestAuthorization/.test(eski) || !/presentSystemAppropriateImagePicker\(\)/.test(eski))
    throw new Error("showPhotos() beklenen biçimde değil (@capacitor/camera değişmiş olabilir)");
  const yeni =
    "    func showPhotos() {\n" +
    "        // " + ISARET + " (scripts/kamera-yama.js): iOS'un fotoğraf seçicisi (PHPicker) uygulamanın dışında çalışır, yalnız\n" +
    "        // seçilen fotoğrafı verir ve izin gerektirmez; galeri için fotoğraf izni istenmez (izin penceresi hiç çıkmaz).\n" +
    "        presentSystemAppropriateImagePicker()\n" +
    "    }\n\n";
  return { metin: metin.slice(0, bas) + yeni + metin.slice(son), durum: "yamalandı" };
}
module.exports = { yamala, ISARET };

if (require.main === module) {
  if (!fs.existsSync(DOSYA)) { console.log("kamera-yama: @capacitor/camera yok, atlandı"); process.exit(0); }
  try {
    const r = yamala(fs.readFileSync(DOSYA, "utf8"));
    if (r.durum === "yamalandı") fs.writeFileSync(DOSYA, r.metin);
    console.log("kamera-yama: galeri izinsiz açılıyor (" + r.durum + ")");
  } catch (e) {
    console.error("kamera-yama HATA: " + e.message);
    process.exit(1);
  }
}
