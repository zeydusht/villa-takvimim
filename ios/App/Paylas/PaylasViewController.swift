// Görev 62.1: Paylaşım uzantısı (Share Extension). WhatsApp / Dosyalar / Fotoğraflar → Paylaş → Villa Takvimim.
// Tam ekran sistem formu (SLComposeServiceViewController) yok: küçük, uygulamanın renklerinde bir kart.
// Akış: "Villa Takvimim'e gönderiliyor…" → belge App Group kabına kopyalanır (belge-gelen/<tür>-<zaman>-<kısa id>.<uzantı>)
// → ana uygulama villatakvim://belge?id=<ad> ile açılır → uzantı kapanır. Açılamazsa kartta "Villa Takvimim'i açın, belge sizi
// bekliyor" yazar; ana uygulama açılınca bekleyen belgeyi kendisi bulur (www/native.js → VTPaylasim.bekleyenler).
// Belge saklanmaz: ana uygulama okuyunca siler; 24 saatten eskiler (uzantı ya da uygulama) sessizce silinir.
// Kabul: PDF (1), resim (1, JPEG'e çevrilir, en uzun kenar 2000 px), düz metin (WhatsApp mesajı). En çok 5 MB (uygulamadaki gibi).
import UIKit
import ImageIO
import UniformTypeIdentifiers

@objc(PaylasViewController)
final class PaylasViewController: UIViewController {
    private let grup = "group.com.zeydtekin.villatakvim"
    private let enBuyuk = 5 * 1024 * 1024
    private let eskiSinir: TimeInterval = 24 * 3600
    private let yesil = UIColor(red: 11 / 255, green: 91 / 255, blue: 87 / 255, alpha: 1)   // #0B5B57

    private let kart = UIView()
    private let simge = UIView()
    private let donen = UIActivityIndicatorView(style: .medium)
    private let baslik = UILabel()
    private let yazi = UILabel()
    private let dugme = UIButton(type: .system)
    private var kapandi = false
    private var acmaSonuc: ((Bool) -> Void)?

    private var turkce: Bool { (Locale.preferredLanguages.first ?? "tr").lowercased().hasPrefix("tr") }
    private func m(_ tr: String, _ en: String) -> String { turkce ? tr : en }

    override init(nibName: String?, bundle: Bundle?) {
        super.init(nibName: nibName, bundle: bundle)
        modalPresentationStyle = .overFullScreen
    }
    required init?(coder: NSCoder) {
        super.init(coder: coder)
        modalPresentationStyle = .overFullScreen
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor.black.withAlphaComponent(0.32)
        arayuzKur()
        durum(m("Villa Takvimim'e gönderiliyor…", "Sending to Villa Takvimim…"), alt: nil, bekle: true)
        eskileriSil()
        isle()
    }

    // MARK: arayüz (küçük kart)
    private func arayuzKur() {
        kart.translatesAutoresizingMaskIntoConstraints = false
        kart.backgroundColor = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.11, green: 0.14, blue: 0.13, alpha: 1) : .white }
        kart.layer.cornerRadius = 20
        kart.layer.shadowColor = UIColor.black.cgColor
        kart.layer.shadowOpacity = 0.18
        kart.layer.shadowRadius = 18
        kart.layer.shadowOffset = CGSize(width: 0, height: 6)
        view.addSubview(kart)

        simge.translatesAutoresizingMaskIntoConstraints = false
        simge.backgroundColor = yesil
        simge.layer.cornerRadius = 14
        donen.translatesAutoresizingMaskIntoConstraints = false
        donen.color = .white
        simge.addSubview(donen)

        baslik.font = UIFont.preferredFont(forTextStyle: .headline)
        baslik.adjustsFontForContentSizeCategory = true
        baslik.numberOfLines = 0
        baslik.textAlignment = .center
        baslik.textColor = .label

        yazi.font = UIFont.preferredFont(forTextStyle: .subheadline)
        yazi.adjustsFontForContentSizeCategory = true
        yazi.numberOfLines = 0
        yazi.textAlignment = .center
        yazi.textColor = .secondaryLabel

        dugme.setTitle(m("Tamam", "OK"), for: .normal)
        dugme.titleLabel?.font = UIFont.preferredFont(forTextStyle: .headline)
        dugme.setTitleColor(.white, for: .normal)
        dugme.backgroundColor = yesil
        dugme.layer.cornerRadius = 12
        dugme.isHidden = true
        dugme.addTarget(self, action: #selector(bitir), for: .touchUpInside)

        let yigin = UIStackView(arrangedSubviews: [simge, baslik, yazi, dugme])
        yigin.translatesAutoresizingMaskIntoConstraints = false
        yigin.axis = .vertical
        yigin.alignment = .center
        yigin.spacing = 12
        yigin.setCustomSpacing(16, after: simge)
        kart.addSubview(yigin)

        NSLayoutConstraint.activate([
            kart.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            kart.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            kart.widthAnchor.constraint(equalToConstant: 300),
            simge.widthAnchor.constraint(equalToConstant: 52),
            simge.heightAnchor.constraint(equalToConstant: 52),
            donen.centerXAnchor.constraint(equalTo: simge.centerXAnchor),
            donen.centerYAnchor.constraint(equalTo: simge.centerYAnchor),
            yigin.topAnchor.constraint(equalTo: kart.topAnchor, constant: 24),
            yigin.leadingAnchor.constraint(equalTo: kart.leadingAnchor, constant: 20),
            yigin.trailingAnchor.constraint(equalTo: kart.trailingAnchor, constant: -20),
            yigin.bottomAnchor.constraint(equalTo: kart.bottomAnchor, constant: -20),
            dugme.heightAnchor.constraint(greaterThanOrEqualToConstant: 48),
            dugme.widthAnchor.constraint(equalTo: yigin.widthAnchor),
        ])
    }

    private func durum(_ b: String, alt: String?, bekle: Bool) {
        let uygula = {
            self.baslik.text = b
            self.yazi.text = alt
            self.yazi.isHidden = (alt ?? "").isEmpty
            self.dugme.isHidden = bekle
            if bekle { self.donen.startAnimating() } else { self.donen.stopAnimating() }
            UIAccessibility.post(notification: .announcement, argument: [b, alt ?? ""].joined(separator: " "))
        }
        if Thread.isMainThread { uygula() } else { DispatchQueue.main.async(execute: uygula) }
    }

    private func hata(_ b: String, _ alt: String? = nil) {
        DispatchQueue.main.async { self.durum(b, alt: alt, bekle: false) }
    }

    @objc private func bitir() {
        if kapandi { return }
        kapandi = true
        extensionContext?.completeRequest(returningItems: [], completionHandler: nil)
    }

    // MARK: paylaşılanı al
    private func isle() {
        let ogeler = (extensionContext?.inputItems as? [NSExtensionItem]) ?? []
        let ekler = ogeler.flatMap { $0.attachments ?? [] }
        let pdf = UTType.pdf.identifier, resim = UTType.image.identifier, metin = UTType.plainText.identifier
        if let p = ekler.first(where: { $0.hasItemConformingToTypeIdentifier(pdf) }) { return pdfAl(p, pdf) }
        if let p = ekler.first(where: { $0.hasItemConformingToTypeIdentifier(resim) }) { return resimAl(p, resim) }
        if let p = ekler.first(where: { $0.hasItemConformingToTypeIdentifier(metin) }) { return metinAl(p, metin) }
        hata(m("Bu belge okunamıyor.", "This item can't be read."),
             m("PDF, ekran görüntüsü ya da mesaj paylaşın.", "Share a PDF, a screenshot or a message."))
    }

    private func cokBuyuk() {
        hata(m("Belge çok büyük.", "The document is too large."), m("En fazla 5 MB olabilir.", "It can be at most 5 MB."))
    }

    private func acilamadi() {
        hata(m("Belge açılamadı.", "The document couldn't be opened."), m("Yeniden paylaşmayı deneyin.", "Try sharing it again."))
    }

    // URL (dosya) ya da Data olarak gelebilir. sinir'den büyük dosya okunmaz (cokBuyuk = true)
    private func veriOku(_ oge: NSSecureCoding?, sinir: Int, _ cokBuyuk: inout Bool) -> Data? {
        if let d = oge as? Data { cokBuyuk = d.count > sinir; return cokBuyuk ? nil : d }
        if let u = oge as? URL {
            let izin = u.startAccessingSecurityScopedResource()
            defer { if izin { u.stopAccessingSecurityScopedResource() } }
            if let boy = (try? u.resourceValues(forKeys: [.fileSizeKey]))?.fileSize, boy > sinir { cokBuyuk = true; return nil }
            return try? Data(contentsOf: u)
        }
        return nil
    }

    private func pdfAl(_ p: NSItemProvider, _ tip: String) {
        p.loadItem(forTypeIdentifier: tip, options: nil) { oge, _ in
            var buyuk = false
            let d = self.veriOku(oge, sinir: self.enBuyuk, &buyuk)
            if buyuk { return self.cokBuyuk() }
            guard let v = d, !v.isEmpty else { return self.acilamadi() }
            self.kaydet(v, tur: "pdf", uzanti: "pdf")
        }
    }

    private func resimAl(_ p: NSItemProvider, _ tip: String) {
        p.loadItem(forTypeIdentifier: tip, options: nil) { oge, _ in
            var jpeg: Data?
            if let img = oge as? UIImage { jpeg = self.kucult(img) }
            else {
                var buyuk = false   // fotoğraf küçültüleceği için kaynakta 50 MB'a kadar kabul
                if let d = self.veriOku(oge, sinir: 50 * 1024 * 1024, &buyuk) { jpeg = self.kucult(d) }
                if buyuk { return self.cokBuyuk() }
            }
            guard let j = jpeg, !j.isEmpty else { return self.acilamadi() }
            if j.count > self.enBuyuk { return self.cokBuyuk() }
            self.kaydet(j, tur: "resim", uzanti: "jpg")
        }
    }

    private func metinAl(_ p: NSItemProvider, _ tip: String) {
        p.loadItem(forTypeIdentifier: tip, options: nil) { oge, _ in
            var s: String?
            if let x = oge as? String { s = x }
            else if let x = oge as? NSAttributedString { s = x.string }
            else {
                var buyuk = false
                if let d = self.veriOku(oge, sinir: self.enBuyuk, &buyuk) { s = String(data: d, encoding: .utf8) }
            }
            let t = (s ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard !t.isEmpty, let d = String(t.prefix(20000)).data(using: .utf8) else { return self.acilamadi() }
            self.kaydet(d, tur: "metin", uzanti: "txt")
        }
    }

    // en uzun kenar 2000 px, JPEG (HEIC dahil her biçim); ImageIO ile, belleği şişirmeden ve yönü düzelterek
    private func kucult(_ d: Data) -> Data? {
        guard let kaynak = CGImageSourceCreateWithData(d as CFData, nil) else { return nil }
        let ayar: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 2000,
        ]
        guard let cg = CGImageSourceCreateThumbnailAtIndex(kaynak, 0, ayar as CFDictionary) else { return nil }
        return UIImage(cgImage: cg).jpegData(compressionQuality: 0.85)
    }

    private func kucult(_ img: UIImage) -> Data? {
        let olcek = min(1, 2000 / max(img.size.width, img.size.height, 1))
        let boy = CGSize(width: floor(img.size.width * olcek), height: floor(img.size.height * olcek))
        let bicim = UIGraphicsImageRendererFormat.default()
        bicim.scale = 1
        let yeni = UIGraphicsImageRenderer(size: boy, format: bicim).image { _ in img.draw(in: CGRect(origin: .zero, size: boy)) }
        return yeni.jpegData(compressionQuality: 0.85)
    }

    // MARK: App Group kabına yaz, uygulamayı aç
    private func klasor() -> URL? {
        guard let kok = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grup) else { return nil }
        let k = kok.appendingPathComponent("belge-gelen", isDirectory: true)
        try? FileManager.default.createDirectory(at: k, withIntermediateDirectories: true)
        return k
    }

    private func eskileriSil() {
        guard let k = klasor(),
              let l = try? FileManager.default.contentsOfDirectory(at: k, includingPropertiesForKeys: [.contentModificationDateKey]) else { return }
        let sinir = Date().addingTimeInterval(-eskiSinir)
        for u in l {
            let t = (try? u.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? .distantPast
            if t < sinir { try? FileManager.default.removeItem(at: u) }
        }
    }

    private func kaydet(_ d: Data, tur: String, uzanti: String) {
        guard let k = klasor() else { return acilamadi() }
        let zaman = Int(Date().timeIntervalSince1970 * 1000)
        let ad = "\(tur)-\(zaman)-\(UUID().uuidString.prefix(8).lowercased()).\(uzanti)"
        do { try d.write(to: k.appendingPathComponent(ad), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
        catch { return acilamadi() }
        guard let url = URL(string: "villatakvim://belge?id=\(ad)") else { return acilamadi() }
        DispatchQueue.main.async {
            self.uygulamayiAc(url) { acildi in
                if acildi { self.bitir() }
                else { self.durum(self.m("Villa Takvimim'i açın, belge sizi bekliyor.", "Open Villa Takvimim, the document is waiting for you."),
                                  alt: nil, bekle: false) }
            }
        }
    }

    // Uzantılar UIApplication.shared'e erişemez; yanıtlayıcı zincirindeki UIApplication'ın openURL:options:completionHandler:
    // yöntemi çağrılır (iOS 18'de eski openURL: kalktı). Açılamazsa sonuç false: kart "uygulamayı açın" der, belge bekler.
    private func uygulamayiAc(_ url: URL, _ sonuc: @escaping (Bool) -> Void) {
        let sec = NSSelectorFromString("openURL:options:completionHandler:")
        guard let uygulamaSinifi = NSClassFromString("UIApplication") else { return sonuc(false) }
        var r: UIResponder? = self
        while let x = r {
            if x.isKind(of: uygulamaSinifi), x.responds(to: sec) {
                typealias Ac = @convention(c) (AnyObject, Selector, NSURL, NSDictionary, (@convention(block) (Bool) -> Void)?) -> Void
                let f = unsafeBitCast(x.method(for: sec), to: Ac.self)
                acmaSonuc = sonuc   // sonuç bir kez verilir (eşzamanlı kapanışta yerel değişken değiştirilmez)
                let blok: @convention(block) (Bool) -> Void = { [weak self] ok in
                    DispatchQueue.main.async { self?.acmaBitir(ok) }
                }
                f(x, sec, url as NSURL, NSDictionary(), blok)
                // bazı sürümlerde sonuç hiç gelmeyebilir: 3 sn sonra "uygulamayı açın" (belge kapta bekler)
                DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.acmaBitir(false) }
                return
            }
            r = x.next
        }
        sonuc(false)
    }

    private func acmaBitir(_ ok: Bool) {
        guard let f = acmaSonuc else { return }
        acmaSonuc = nil
        f(ok)
    }
}
