// Görev 49.4 — sahte örnek belgeleri üretir (gerçek kişi bilgisi yok; hepsinde "ÖRNEK" damgası).
// Kullanım: node docs/qa/gorev49/ornek-uret.js   (playwright-core + Chromium gerekir)
// Çıktı: docs/qa/gorev49/ornekler/{airbnb-onay.pdf, booking-ekran.png, whatsapp-mesaj.txt, el-yazisi-form.jpg}
const { chromium } = require("playwright-core");
const fs = require("fs"), path = require("path");
const KLAS = path.join(__dirname, "ornekler");
fs.mkdirSync(KLAS, { recursive: true });

const DAMGA = '<div style="position:fixed;right:16px;top:12px;font:700 13px system-ui;color:#B00020;border:2px solid #B00020;padding:2px 8px;border-radius:6px;transform:rotate(4deg)">ÖRNEK · TEST BELGESİ</div>';

// 1) Airbnb onayına benzeyen PDF (yalnız "Airbnb" metni; logo / marka görseli yok)
const airbnb = `<html><body style="font:15px/1.55 Arial,sans-serif;color:#222;margin:40px 48px">${DAMGA}
<div style="font:700 22px Arial;margin-bottom:24px">Airbnb</div>
<h1 style="font-size:26px;margin:0 0 6px">Rezervasyon onaylandı</h1>
<p style="margin:0 0 22px;color:#555">Deniz Kaya, 12 Ağu tarihinde geliyor.</p>
<table style="border-collapse:collapse;width:100%">
<tr><td style="padding:8px 0;width:40%;color:#555">Giriş</td><td>Per, 12 Ağu 2027 · 16:00</td></tr>
<tr><td style="padding:8px 0;color:#555">Çıkış</td><td>Paz, 15 Ağu 2027 · 10:00</td></tr>
<tr><td style="padding:8px 0;color:#555">Misafirler</td><td>4 yetişkin, 1 çocuk</td></tr>
<tr><td style="padding:8px 0;color:#555">Onay kodu</td><td>HMTEST1234</td></tr>
<tr><td style="padding:8px 0;color:#555">Misafir telefonu</td><td>+90 532 111 22 33</td></tr>
</table>
<h2 style="font-size:18px;margin:28px 0 8px">Ödeme ayrıntıları</h2>
<table style="border-collapse:collapse;width:100%">
<tr><td style="padding:6px 0;width:60%">3 gece × 4.300,00 ₺</td><td style="text-align:right">12.900,00 ₺</td></tr>
<tr><td style="padding:6px 0">Temizlik ücreti</td><td style="text-align:right">1.300,00 ₺</td></tr>
<tr><td style="padding:6px 0;font-weight:700">Misafirin ödediği toplam (TRY)</td><td style="text-align:right;font-weight:700">14.200,00 ₺</td></tr>
<tr><td style="padding:6px 0">Ev sahibi hizmet bedeli</td><td style="text-align:right">−1.846,00 ₺</td></tr>
<tr><td style="padding:6px 0;font-weight:700">Kazancınız</td><td style="text-align:right;font-weight:700">12.354,00 ₺</td></tr>
</table>
<p style="margin-top:24px;color:#555">Misafirin notu: "Geç saatte varabiliriz, anahtarı kasaya bırakabilir misiniz?"</p>
</body></html>`;

// 2) Booking onay ekranının ekran görüntüsü (İngilizce, EUR; yalnız metin)
const booking = `<html><body style="margin:0;font:15px/1.45 -apple-system,Segoe UI,Arial,sans-serif;background:#F2F4F7">${DAMGA}
<div style="background:#1B3A6B;color:#fff;padding:52px 18px 14px;font:700 18px Segoe UI">Booking.com · Reservation</div>
<div style="background:#fff;margin:12px;border-radius:10px;padding:16px">
<div style="font:700 19px Segoe UI;margin-bottom:4px">New booking confirmed</div>
<div style="color:#5A6472;margin-bottom:14px">Booking number: 4021 557 913</div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Guest name</span><b>Emma Clarke</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Check-in</span><b>Fri 3 Sep 2027</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Check-out</span><b>Fri 10 Sep 2027</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Guests</span><b>2 adults</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Phone</span><b>+44 7700 900123</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Total price</span><b>€1,250.00</b></div>
<div style="display:flex;justify-content:space-between;border-top:1px solid #E5E8EC;padding:10px 0"><span style="color:#5A6472">Prepayment received</span><b>€250.00</b></div>
<div style="border-top:1px solid #E5E8EC;padding:10px 0;color:#5A6472">Special requests: Baby cot please. Arriving around 18:00.</div>
</div></body></html>`;

// 3) WhatsApp mesajı (düz metin)
const whatsapp = "Merhaba, 12-15 Ağustos 4 kişi geliyoruz, adım Selin Arslan, numaram 0532 111 22 33. " +
  "2 yetişkin 2 çocuk olacağız, köpeğimizi de getirebilir miyiz? Kapora için IBAN atarsanız 3.000 TL gönderirim.\n";

// 4) El yazısıyla doldurulmuş kâğıt form (sentetik fotoğraf)
const el = `<html><body style="margin:0;background:#6B5B4B;display:flex;align-items:center;justify-content:center;height:100vh">
<div style="width:1500px;height:1050px;background:#FBF8EF;transform:rotate(-2.2deg);box-shadow:0 30px 60px rgba(0,0,0,.45);padding:70px 90px;box-sizing:border-box;
  background-image:repeating-linear-gradient(#FBF8EF 0 78px,#C9D6E6 78px 80px);position:relative">
<div style="position:absolute;right:60px;top:40px;font:700 30px Arial;color:#B00020;border:3px solid #B00020;padding:4px 14px;transform:rotate(6deg)">ÖRNEK</div>
<div style="font:700 44px Georgia;color:#333;margin-bottom:30px">VİLLA REZERVASYON FORMU</div>
${[["Ad Soyad", "Mehmet Öztürk"], ["Telefon", "0533 222 44 55"], ["Giriş", "20.07.2027"], ["Çıkış", "27.07.2027"],
   ["Kişi", "3 yetişkin + 1 bebek"], ["Tutar", "45.000 TL"], ["Kapora", "10.000 TL alındı"], ["Not", "Bebek yatağı lazım"]]
  .map(([a, b]) => `<div style="display:flex;align-items:baseline;height:80px"><span style="font:600 30px Arial;color:#444;width:260px">${a}:</span>` +
    `<span style="font:52px 'Segoe Print','Ink Free',cursive;color:#1B2A6B;transform:rotate(${(Math.random() * 2 - 1).toFixed(1)}deg);display:inline-block">${b}</span></div>`).join("")}
</div></body></html>`;

(async () => {
  // Playwright sürümüne uyan Chromium yoksa CHROME ortam değişkeniyle bir Chrome yolu verilebilir
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage();
  await p.setContent(airbnb); await p.pdf({ path: path.join(KLAS, "airbnb-onay.pdf"), format: "A4", printBackground: true });
  const t = await b.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3 });
  await t.setContent(booking); await t.screenshot({ path: path.join(KLAS, "booking-ekran.png") });
  fs.writeFileSync(path.join(KLAS, "whatsapp-mesaj.txt"), whatsapp);
  const f = await b.newPage({ viewport: { width: 1800, height: 1300 }, deviceScaleFactor: 1.5 });
  await f.setContent(el); await f.waitForTimeout(300);
  await f.screenshot({ path: path.join(KLAS, "el-yazisi-form.jpg"), type: "jpeg", quality: 82 });
  await b.close();
  for (const d of fs.readdirSync(KLAS)) console.log(d, fs.statSync(path.join(KLAS, d)).size);
})();
