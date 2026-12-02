// Görev 58.3 — scripts/kamera-yama.js: @capacitor/camera'nın showPhotos()'u izin istemeden PHPicker'ı açacak şekilde yamalanır.
// Kullanım: node docs/qa/gorev58/kamera-yama-test.js  (npm ci sonrası node_modules'taki dosya zaten yamalı olmalı)
const fs = require("fs"), path = require("path");
const { yamala, ISARET } = require("../../../scripts/kamera-yama.js");
let hata = 0;
const kontrol = (ad, ok, ek) => { if (!ok) hata++; console.log((ok ? "✓ " : "✗ ") + ad + (ek ? "  (" + ek + ")" : "")); };

// @capacitor/camera 8.2.7'deki özgün showPhotos()
const OZGUN = `    func showPhotos() {
        // check for permission
        let authStatus = PHPhotoLibrary.authorizationStatus()
        if authStatus == .restricted || authStatus == .denied {
            call?.reject("User denied access to photos")
            return
        }
        // we either already have permission or can prompt
        if authStatus == .authorized {
            presentSystemAppropriateImagePicker()
        } else {
            PHPhotoLibrary.requestAuthorization({ [weak self] (status) in
                if status == PHAuthorizationStatus.authorized {
                    DispatchQueue.main.async { [weak self] in
                        self?.presentSystemAppropriateImagePicker()
                    }
                } else {
                    self?.call?.reject("User denied access to photos")
                }
            })
        }
    }

    func presentCameraPicker() {
        let picker = UIImagePickerController()
`;
const r = yamala("class X {\n" + OZGUN + "}\n");
const sp = r.metin.slice(r.metin.indexOf("func showPhotos"), r.metin.indexOf("func presentCameraPicker"));
kontrol("özgün showPhotos yamalanıyor: izin sorgusu / isteği yok, seçici doğrudan", r.durum === "yamalandı" && sp.includes(ISARET) &&
  !/authorizationStatus|requestAuthorization|reject/.test(sp) && /presentSystemAppropriateImagePicker\(\)/.test(sp));
kontrol("kamera tarafına dokunulmuyor (presentCameraPicker aynen)", r.metin.includes("    func presentCameraPicker() {\n        let picker = UIImagePickerController()"));
kontrol("ikinci çalıştırma değiştirmiyor", yamala(r.metin).durum === "zaten" && yamala(r.metin).metin === r.metin);
let atti = false; try { yamala("class X { func baska() {} }"); } catch (e) { atti = true; }
kontrol("eklenti değişip kod bulunamazsa hata veriyor (sessizce geçmiyor)", atti);
const D = path.join(__dirname, "..", "..", "..", "node_modules", "@capacitor", "camera", "ios", "Sources", "CameraPlugin", "CameraPlugin.swift");
if (fs.existsSync(D)) {
  const g = fs.readFileSync(D, "utf8"), gs = g.slice(g.indexOf("func showPhotos"), g.indexOf("func presentCameraPicker"));
  kontrol("node_modules'taki eklenti yamalı (npm ci → postinstall)", g.includes(ISARET) && !/requestAuthorization/.test(gs));
}
const pk = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "..", "package.json"), "utf8"));
kontrol("package.json postinstall betiği çalıştırıyor", /kamera-yama\.js/.test(pk.scripts && pk.scripts.postinstall || ""));
const pl = fs.readFileSync(path.join(__dirname, "..", "..", "..", "ios", "App", "App", "Info.plist"), "utf8");
kontrol("Info.plist'te üç izin metni duruyor (eksikse eklentinin getPhoto'su hiç çalışmıyor)",
  ["NSPhotoLibraryUsageDescription", "NSPhotoLibraryAddUsageDescription", "NSCameraUsageDescription"].every(k => pl.includes(k)));
console.log(hata ? "\n" + hata + " HATA" : "\nHepsi geçti");
process.exit(hata ? 1 : 0);
