// Görev 62.1: Paylaşım uzantısının App Group kabına (belge-gelen/) bıraktığı belgeler. www/native.js kullanır
// (Capacitor.Plugins.VTPaylasim). Yalnız dosya adıyla çalışır (klasör dışına çıkılamaz). Belge saklanmaz: okununca silinir,
// 24 saatten eskiler bekleyenler() çağrılınca sessizce silinir. İçerik hiçbir yere yazılmaz, günlüğe düşmez.
import Foundation
import Capacitor

@objc(VTPaylasimPlugin)
public class VTPaylasimPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VTPaylasimPlugin"
    public let jsName = "VTPaylasim"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "bekleyenler", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "oku", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sil", returnType: CAPPluginReturnPromise),
    ]

    static let grup = "group.com.zeydtekin.villatakvim"
    private let eskiSinir: TimeInterval = 24 * 3600

    private func klasor() -> URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: VTPaylasimPlugin.grup)?
            .appendingPathComponent("belge-gelen", isDirectory: true)
    }

    // yalnız uzantının ürettiği biçimdeki adlar: harf, rakam, nokta, tire, alt çizgi
    private func dosya(_ ad: String?) -> URL? {
        guard let ad = ad, !ad.isEmpty, ad.count < 120,
              ad.range(of: "^[A-Za-z0-9._-]+$", options: .regularExpression) != nil, !ad.hasPrefix("."),
              let k = klasor() else { return nil }
        return k.appendingPathComponent(ad)
    }

    // [{ ad, tur: pdf | resim | metin, zaman (ms), boyut }] yeniden eskiye
    @objc func bekleyenler(_ call: CAPPluginCall) {
        guard let k = klasor(),
              let l = try? FileManager.default.contentsOfDirectory(at: k, includingPropertiesForKeys: [.contentModificationDateKey, .fileSizeKey]) else {
            call.resolve(["belgeler": [] as [Any]])
            return
        }
        let sinir = Date().addingTimeInterval(-eskiSinir)
        var sonuc: [[String: Any]] = []
        for u in l {
            let d = try? u.resourceValues(forKeys: [.contentModificationDateKey, .fileSizeKey])
            let t = d?.contentModificationDate ?? .distantPast
            if t < sinir { try? FileManager.default.removeItem(at: u); continue }
            let ad = u.lastPathComponent
            let tur = ad.hasPrefix("pdf-") ? "pdf" : ad.hasPrefix("resim-") ? "resim" : ad.hasPrefix("metin-") ? "metin" : ""
            if tur.isEmpty { continue }
            sonuc.append(["ad": ad, "tur": tur, "zaman": Int(t.timeIntervalSince1970 * 1000), "boyut": d?.fileSize ?? 0])
        }
        sonuc.sort { ($0["zaman"] as? Int ?? 0) > ($1["zaman"] as? Int ?? 0) }
        call.resolve(["belgeler": sonuc])
    }

    // { veri: base64 }
    @objc func oku(_ call: CAPPluginCall) {
        guard let u = dosya(call.getString("ad")) else { return call.reject("ad") }
        guard let d = try? Data(contentsOf: u) else { return call.reject("yok") }
        call.resolve(["veri": d.base64EncodedString()])
    }

    @objc func sil(_ call: CAPPluginCall) {
        if let u = dosya(call.getString("ad")) { try? FileManager.default.removeItem(at: u) }
        call.resolve()
    }
}

// Uygulamanın kendi eklentileri Capacitor'a buradan tanıtılır (SceneDelegate bu denetleyiciyi kullanır).
class VTBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(VTPaylasimPlugin())
        bridge?.registerPluginInstance(VTMetinTaniPlugin())   // Görev 63.1
    }
}
