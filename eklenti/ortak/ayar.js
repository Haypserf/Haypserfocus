"use strict";
/* Ayar şeması, varsayılanlar ve depolama. */
const Ayar = (() => {
  const grupYeni = (ek = {}) => ({
    id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ad: "Yeni grup", acik: true, siteler: "",
    uygulamalar: [],             // Android paket adları; tarayıcıda kullanılmaz, yedekte korunur
    programlar: [],              // Windows program adları (steam.exe); onu Windows uygulaması kullanır
    gunler: [1, 2, 3, 4, 5, 6, 0], saatler: "",
    sinirDk: 0, sinirTur: "gun", birlesim: "veya",
    bicim: "engelle",            // engelle | beklet | yonlendir | kapat
    bekleSn: 15, yonAdres: "", mesaj: "",
    izinSayi: 0, izinDk: 5,      // engel sayfasından alınabilecek günlük izin
    ayarKoru: false, ...ek
  });
  const varsayilan = () => ({
    surum: 1, acik: true,
    siteler: Object.fromEntries(Ozellikler.hepsi().filter(o => o.acik).map(o => [o.id, true])),
    kelimeler: "", ozelCss: "",
    zaman: { acik: false, gunler: [1, 2, 3, 4, 5, 6, 0], saatler: "09:00-22:00", gucIzin: false },
    kilit: { tur: "yok", sn: 10 },
    uyariDk: 1, rozet: true, guncelle: true, gunBas: 0, bostaSn: 60,
    gruplar: [grupYeni({ id: "ornek", ad: "Sosyal medya (örnek)", acik: false, sinirDk: 30, siteler: "instagram.com\ntiktok.com\nx.com\nreddit.com\nkick.com" })]
  });
  const nesne = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const sayi = (x, v, a, b) => Number.isFinite(+x) && x !== "" && x !== null ? Math.min(b, Math.max(a, +x)) : v;
  const secim = (x, l) => l.includes(x) ? x : l[0];
  const gunler = (x, v) => Array.isArray(x) ? [...new Set(x.map(Number).filter(n => n >= 0 && n <= 6))] : v;

  /** Eski/eksik/dışarıdan gelen ayarı güvenli biçime getirir. Site anahtarları sıralanır: Chrome deposu sırayı
      değiştirir, ayar sayfası ise kendi kaydını metin karşılaştırmasıyla tanır. */
  function duzelt(h) {
    const v = varsayilan();
    if (!h || typeof h !== "object") return v;
    const kimlik = new Set(Ozellikler.hepsi().map(o => o.id));
    const z = nesne(h.zaman), k = nesne(h.kilit), gorulen = new Set();
    return {
      surum: 1, acik: h.acik !== false,
      siteler: h.siteler ? Object.fromEntries(Object.entries(nesne(h.siteler)).filter(([i, d]) => kimlik.has(i) && d === true).sort(([x], [y]) => x < y ? -1 : 1)) : v.siteler,
      kelimeler: String(h.kelimeler ?? ""), ozelCss: String(h.ozelCss ?? ""),
      zaman: { acik: z.acik === true, gunler: gunler(z.gunler, v.zaman.gunler), saatler: String(z.saatler ?? v.zaman.saatler), gucIzin: z.gucIzin === true },
      kilit: { tur: secim(k.tur, ["yok", "sayac", "kod"]), sn: sayi(k.sn, 10, 5, 600) },
      uyariDk: sayi(h.uyariDk, 1, 0, 60), rozet: h.rozet !== false, guncelle: h.guncelle !== false, gunBas: sayi(h.gunBas, 0, 0, 12), bostaSn: sayi(h.bostaSn, 60, 15, 3600),
      gruplar: (Array.isArray(h.gruplar) ? h.gruplar : v.gruplar).map(nesne).map(g => {
        const y = grupYeni();
        let id = typeof g.id === "string" && /^[\w-]{1,40}$/.test(g.id) ? g.id : y.id;
        if (gorulen.has(id)) id = y.id;
        gorulen.add(id);
        return {
          id, ad: String(g.ad ?? y.ad).slice(0, 80), acik: g.acik !== false, siteler: String(g.siteler ?? ""),
          uygulamalar: Array.isArray(g.uygulamalar) ? [...new Set(g.uygulamalar.filter(p => typeof p === "string" && /^[A-Za-z][\w.]{0,200}$/.test(p)))] : [],
          programlar: Array.isArray(g.programlar) ? [...new Set(g.programlar.filter(p => typeof p === "string").map(p => p.trim().toLowerCase()).filter(p => /^[^\\/:*?"<>|]{1,100}\.exe$/.test(p)))] : [],
          gunler: gunler(g.gunler, y.gunler), saatler: String(g.saatler ?? ""),
          sinirDk: sayi(g.sinirDk, 0, 0, 10080), sinirTur: secim(g.sinirTur, ["gun", "saat", "hafta"]), birlesim: secim(g.birlesim, ["veya", "ve"]),
          bicim: secim(g.bicim, ["engelle", "beklet", "yonlendir", "kapat"]),
          bekleSn: sayi(g.bekleSn, 15, 1, 3600), yonAdres: String(g.yonAdres ?? ""), mesaj: String(g.mesaj ?? "").slice(0, 500),
          izinSayi: sayi(g.izinSayi, 0, 0, 50), izinDk: sayi(g.izinDk, 5, 1, 240), ayarKoru: g.ayarKoru === true
        };
      })
    };
  }
  const oku = async () => duzelt((await browser.storage.local.get("ayar")).ayar);
  const yaz = ayar => browser.storage.local.set({ ayar });
  /** Depodakini okur, f'in döndürdüğünü yazar (boş dönerse yazmaz). f eşzamanlıdır ve içinde yeniden kilit istenmez. */
  function degistir(f) {
    const is = async () => { const y = f(await oku()); if (y) await yaz(y); return y; };
    // "ayar" kilidi: sayfalar ve arka plan okuyup yazarken araya girip birbirini ezmesin. Uygulamalarda yazan öbür taraf yereldir, kilide uymaz.
    if (!globalThis.navigator?.locks || globalThis.Kopru) return is();
    // Kilit alınamayan ortamda (ör. depolaması kısıtlı pencere) ayar yine kaydolsun.
    let girdi = false;
    return navigator.locks.request("ayar", () => { girdi = true; return is(); }).catch(e => { if (girdi) throw e; return is(); });
  }

  /** Site özellikleri şu an etkin mi? Zamanlama kapalıysa güç düğmesi belirler. */
  function siteEtkin(a, t = Date.now()) {
    const s = Kurallar.saatCoz(a.zaman.saatler);
    const icinde = !a.zaman.acik || !s || !s.length || Kurallar.saatIcinde(s, a.zaman.gunler, t);
    return icinde && (a.acik || gucKilitli(a, t));
  }
  /** Zamanlama sürerken güç düğmesi kapatamaz ("programda güç düğmesine izin ver" açık değilse). */
  function gucKilitli(a, t = Date.now()) {
    if (!a.zaman.acik || a.zaman.gucIzin) return false;
    const s = Kurallar.saatCoz(a.zaman.saatler);
    return !!(s && s.length && Kurallar.saatIcinde(s, a.zaman.gunler, t));
  }
  /** Gizleme durmuşsa kullanıcıya gösterilecek neden; çalışıyorsa boş. */
  function kapaliNeden(a, t = Date.now()) {
    if (siteEtkin(a, t)) return "";
    const s = Kurallar.saatCoz(a.zaman.saatler);
    if (a.zaman.acik && s && s.length && !Kurallar.saatIcinde(s, a.zaman.gunler, t)) return `Gizleme şu an kapalı: zamanlama yalnız seçtiğin günlerde ${a.zaman.saatler} arasında çalıştırıyor.`;
    return "Gizleme kapalı: güç düğmesi kapatılmış.";
  }
  return { kapaliNeden, grupYeni, varsayilan, duzelt, oku, yaz, degistir, siteEtkin, gucKilitli };
})();
if (typeof module !== "undefined") module.exports = Ayar;
