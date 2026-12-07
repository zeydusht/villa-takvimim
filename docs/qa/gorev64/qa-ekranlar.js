// Görev 64.2 — ekran gezici: her veri seti × ekran boyutu × yazı boyunda bütün ana ekranları açar, ekran görüntüsü alır ve
// denetler (taşma, kesik yazı, harf harf kırılma, üst üste binme, küçük dokunma alanı, etiketsiz düğme, sayfa hatası, liste uzunluğu,
// uzun listede kaydırma akıcılığı). Sonuç JSON'u ve ekran görüntüleri <klasör>'e yazılır.
// Kullanım: node docs/qa/gorev64/qa-ekranlar.js <adres> <klasör> [veri=bos,tek,onbes,uc300,sinir,bakici] [boyut=390,375] [yazi=normal,buyuk,cokbuyuk] [dil=tr|en]
const { webkit } = require("playwright-core");
const fs = require("fs"), path = require("path");
const Q = require("./qa-ortam");
const [ADRES, KLAS, ...ek] = process.argv.slice(2);
const arg = (ad, vars) => { const x = ek.find(a => a.startsWith(ad + "=")); return x ? x.slice(ad.length + 1).split(",") : vars; };
const VERILER = arg("veri", ["bos", "tek", "onbes", "uc300", "sinir", "bakici"]), BOYUTLAR = arg("boyut", ["390", "375"]),
  YAZILAR = arg("yazi", ["normal", "buyuk", "cokbuyuk"]), DIL = (arg("dil", ["tr"]))[0];
const { bekle } = Q;
fs.mkdirSync(KLAS, { recursive: true });

// ekranlar: her biri sayfayı o ekrana getirir; false dönerse o veri setinde yok (atlanır)
const ilkVilla = async p => { await Q.sekme(p, 0); const v = await p.$("#villalar button.kart"); if (!v) return false; await p.evaluate(() => document.querySelector("#villalar button.kart").click()); await bekle(900); return true; };
const kaydir = (p, sec, blok) => p.evaluate(([s, b]) => { const e = document.querySelector(s); if (!e || e.offsetParent === null) return false; e.scrollIntoView({ block: b || "start" }); return true; }, [sec, blok]);
const EKRANLAR = [
  ["villalar", async p => { await Q.sekme(p, 0); await p.evaluate(() => scrollTo(0, 0)); return true; }],
  ["villalar-alt", async p => { await Q.sekme(p, 0); await p.evaluate(() => scrollTo(0, 1e6)); await bekle(300); return (await p.evaluate(() => document.documentElement.scrollHeight > innerHeight * 1.3)); }],
  ["villa-ust", async p => { if (!(await ilkVilla(p))) return false; await p.evaluate(() => scrollTo(0, 0)); return true; }],
  ["villa-takvim", async p => { if (!(await ilkVilla(p))) return false; return kaydir(p, ".monthbar"); }],
  ["villa-liste", async p => { if (!(await ilkVilla(p))) return false; return kaydir(p, "#listeBas", "center") || kaydir(p, "#liste"); }],
  ["villa-teklif-ops", async p => { if (!(await ilkVilla(p))) return false; return (await kaydir(p, "#tkBolum")) || (await kaydir(p, "#opsBolum")); }],
  ["villa-yonetim", async p => { if (!(await ilkVilla(p))) return false; return kaydir(p, "#bilgiBtn", "center"); }],
  ["villa-alt", async p => { if (!(await ilkVilla(p))) return false; await p.evaluate(() => scrollTo(0, 1e6)); await bekle(300); return true; }],
  ["rez-detay", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const r = document.querySelector("#liste .row") || document.querySelector("#siradaki [data-id], #siradaki .row, #siradaki button"); if (!r) return false; r.click(); return true; }); await bekle(900); return ok && !!(await p.$(".overlay:not(.kapaniyor)")); }],
  ["rez-tumu", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.querySelector('#listeBas [data-tumu="rez"]:not(.hide)'); if (!b) return false; b.click(); return true; }); await bekle(900); return ok; }],
  ["rez-yeni", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.querySelector('#villaHap [data-is="rez"]'); if (!b) return false; b.click(); return true; }); if (!ok) return false; await bekle(500);
    const g = await p.evaluate(() => [...document.querySelectorAll("#grid .cell[data-k]")].filter(c => !c.classList.contains("dolu") && !c.classList.contains("gecmis") && !c.classList.contains("bos-ay")).map(c => c.dataset.k));
    if (g.length < 3) return false;
    await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[g.length - 3]); await bekle(250);
    await p.evaluate(k => document.querySelector('#grid .cell[data-k="' + k + '"]').click(), g[g.length - 1]); await bekle(1100);
    return !!(await p.$(".overlay:not(.kapaniyor)")); }],
  ["kasa", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.getElementById("kasaBtn"); if (!b || b.offsetParent === null) return false; b.click(); return true; }); await bekle(1100); return ok; }],
  ["fiyat", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.getElementById("fiyatBtn"); if (!b || b.offsetParent === null) return false; b.click(); return true; }); await bekle(1000); return ok; }],
  ["teklif-liste", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.querySelector('#tkBolum:not(.hide) [data-tumu="teklif"]'); if (!b) return false; b.click(); return true; }); await bekle(1000); return ok; }],
  ["misafir", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.getElementById("misafirBtn"); if (!b || b.offsetParent === null) return false; b.click(); return true; }); await bekle(1000); return ok; }],
  ["dis-takvim", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.getElementById("dtBtn"); if (!b || b.offsetParent === null) return false; b.click(); return true; }); await bekle(1200); return ok; }],
  ["bilgi", async p => { if (!(await ilkVilla(p))) return false; const ok = await p.evaluate(() => { const b = document.getElementById("bilgiBtn"); if (!b || b.offsetParent === null) return false; b.click(); return true; }); await bekle(1000); return ok; }],
  ["takvim-bugun", async p => { await Q.sekme(p, 1); await p.evaluate(() => { const b = document.querySelector('#ajUst [data-u="ajanda"]'); b && b.click(); const g = document.querySelector('#ajSeg [data-m="gun"]'); g && g.click(); scrollTo(0, 0); }); await bekle(500); return true; }],
  ["takvim-30", async p => { await Q.sekme(p, 1); await p.evaluate(() => { const b = document.querySelector('#ajUst [data-u="ajanda"]'); b && b.click(); const g = document.querySelector('#ajSeg [data-m="30"]'); g && g.click(); }); await bekle(500); return kaydir(p, "#ajSeg"); }],
  ["takvim-misafirler", async p => { await Q.sekme(p, 1); await p.evaluate(() => { const b = document.querySelector('#ajUst [data-u="misafir"]'); b && b.click(); scrollTo(0, 0); }); await bekle(600); return true; }],
  ["hesap", async p => { await Q.sekme(p, 2); await p.evaluate(() => scrollTo(0, 0)); return true; }],
  ["hesap-orta", async p => { await Q.sekme(p, 2); return kaydir(p, "#olcumSatir", "center"); }],
  ["hesap-alt", async p => { await Q.sekme(p, 2); await p.evaluate(() => scrollTo(0, 1e6)); await bekle(300); return true; }],
];

(async () => {
  const b = await webkit.launch();
  const sonuc = [];
  for (const veri of VERILER) for (const boyut of BOYUTLAR) for (const yazi of YAZILAR) {
    const ad = veri + "-" + boyut + "-" + yazi + (DIL === "en" ? "-en" : "");
    let p;
    try { p = await Q.ac(b, { veri: Q.veriSeti(veri), boyut, yazi: yazi === "normal" ? null : yazi, dil: DIL === "en" ? "en" : null, adres: ADRES }); }
    catch (e) { sonuc.push({ ad, hata: "açılmadı: " + e.message }); continue; }
    for (const [ekran, git] of EKRANLAR) {
      const kayit = { veri, boyut, yazi, dil: DIL, ekran };
      try {
        await Q.kapatHepsi(p); await bekle(200);
        const var_ = await git(p);
        if (!var_) { kayit.yok = true; sonuc.push(kayit); continue; }
        await bekle(350);
        const dosya = ad + "--" + ekran + ".png";
        await p.screenshot({ path: path.join(KLAS, dosya) });
        kayit.png = dosya;
        kayit.sorun = await Q.denetle(p);
        if (DIL === "en") kayit.turkce = await Q.turkceKalan(p);
        kayit.listeler = await p.evaluate(() => {
          const ovs = [...document.querySelectorAll(".overlay:not(.kapaniyor)")]; const kok = ovs.length ? ovs[ovs.length - 1] : document;
          return [...kok.querySelectorAll("#liste,#ajandaListe,#crmListe,#tkListe,#opsListe,#villalar,.sheet .liste,.sheet [class*=Liste]")].filter(e => e.offsetParent !== null)
            .map(e => ({ id: e.id || e.className.split(" ")[0], oge: e.children.length, yuk: Math.round(e.getBoundingClientRect().height) }));
        });
        kayit.yukseklik = await p.evaluate(() => { const o = [...document.querySelectorAll(".overlay:not(.kapaniyor) .sheet")].pop(); return o ? Math.round(o.scrollHeight) : document.documentElement.scrollHeight; });
      } catch (e) { kayit.hata = String(e.message).slice(0, 200); }
      sonuc.push(kayit);
    }
    // uzun listede kaydırma akıcılığı (yalnız normal yazı)
    if (yazi === "normal") {
      try { await Q.kapatHepsi(p); await Q.sekme(p, 1); await p.evaluate(() => { const g = document.querySelector('#ajSeg [data-m="30"]'); g && g.click(); }); await bekle(400);
        sonuc.push({ veri, boyut, yazi, ekran: "kaydirma-takvim-30", olcum: await Q.kaydirmaOlc(p) });
        await Q.sekme(p, 0); sonuc.push({ veri, boyut, yazi, ekran: "kaydirma-villalar", olcum: await Q.kaydirmaOlc(p) });
      } catch (e) {}
    }
    sonuc.push({ veri, boyut, yazi, ekran: "_sayfa", hatalar: p.hatalar, konsol: p.konsol.slice(0, 10) });
    await p.context().close();
    console.log(ad, "bitti");
    fs.writeFileSync(path.join(KLAS, "sonuc.json"), JSON.stringify(sonuc, null, 1));
  }
  await b.close();
})();
