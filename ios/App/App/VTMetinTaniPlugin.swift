// Görev 63.1: cihaz üstü metin tanıma (Apple Vision, VNRecognizeTextRequest). www/index.html → belgeYerel kullanır
// (Capacitor.Plugins.VTMetinTani). Fotoğraf / ekran görüntüsü telefonun içinde okunur; resim de çıkan metin de hiçbir yere
// yazılmaz, günlüğe düşmez, ağa gitmez. Konumlar resmin sol üstünden, 0–1 arası.
import Foundation
import UIKit
import Vision
import Capacitor

@objc(VTMetinTaniPlugin)
public class VTMetinTaniPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VTMetinTaniPlugin"
    public let jsName = "VTMetinTani"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "tani", returnType: CAPPluginReturnPromise),
    ]

    // { veri: base64 (JPEG / PNG) } → { parcalar: [{ s, x, y, w, h, guven }], diller: [String] }
    @objc func tani(_ call: CAPPluginCall) {
        guard let b64 = call.getString("veri"),
              let veri = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
              let resim = UIImage(data: veri), let cg = resim.cgImage else {
            call.reject("resim")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let istek = VNRecognizeTextRequest()
            istek.recognitionLevel = .accurate
            istek.usesLanguageCorrection = false   // kodlar ve tutarlar "düzeltilmesin"
            // desteklenen diller çalışma anında sorulur (Türkçe yoksa İngilizce ile okunur; sayfa adı "kontrol edin" diye işaretler)
            let istenen = ["tr-TR", "en-US"]
            if let destek = try? istek.supportedRecognitionLanguages() {
                let l = istenen.filter { destek.contains($0) }
                if !l.isEmpty { istek.recognitionLanguages = l }
            }
            let isleyici = VNImageRequestHandler(cgImage: cg, orientation: .up, options: [:])
            do {
                try isleyici.perform([istek])
            } catch {
                call.reject("tani")
                return
            }
            var parcalar: [[String: Any]] = []
            for g in istek.results ?? [] {
                guard let aday = g.topCandidates(1).first else { continue }
                let k = g.boundingBox   // Vision: sol alttan, 0–1
                parcalar.append([
                    "s": aday.string,
                    "x": Double(k.minX), "y": Double(1 - k.maxY), "w": Double(k.width), "h": Double(k.height),
                    "guven": Double(aday.confidence),
                ])
            }
            call.resolve(["parcalar": parcalar, "diller": istek.recognitionLanguages])
        }
    }
}
