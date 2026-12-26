/* Kuralların JavaScript sonuçlarını android/cekirdek testleri için yazar: node test/vakalar.mjs
   Android'deki Kotlin kuralları bu dosyayla karşılaştırılır; böylece iki sürüm ayrışmaz. Saat dilimi: Europe/Istanbul. */
process.env.TZ = "Europe/Istanbul";
import { createRequire } from "node:module"; import { writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const r = createRequire(import.meta.url), K = r("../eklenti/ortak/kurallar.js"), E = r("../eklenti/ortak/esitle.js"), S = r("../eklenti/ortak/surum.js");
export const yol = new URL("../android/cekirdek/src/test/resources/vakalar.json", import.meta.url);

export async function uret() {
  const listeler = ["youtube.com", "youtube.com/shorts", "*\n+khanacademy.org", "~bahis", "a.com/p*z", "# a.com", "youtube.com/watch?v=abc", "*.a.com", "https://www.a.com/", "localhost:8080",
    "x.com # yorum", "+a.com\na.com", "a.com?q=1", "şeker.com", "a*.com", "a.com/x/", "a.com(", "", "~", "WWW.Kick.com", "a.com:8080", "a.com/B", "a b.com", "youtube.com\n+youtube.com/watch"];
  const adresler = ["https://www.youtube.com/watch?v=1", "https://m.youtube.com/", "https://notyoutube.com/", "https://netflix.com/", "https://x.com/home", "https://www.youtube.com/shorts/abc", "https://www.youtube.com/shortsfoo",
    "https://www.youtube.com/shorts?x=1", "https://www.youtube.com/watch?v=abc&t=5", "https://tr.khanacademy.org/x", "https://a.b/", "about:config", "https://a.com/canli-BAHIS", "http://a.com/b", "https://a.com/pqqz", "https://a.com", "https://b.a.com/",
    "https://xn--eker-45a.com/", "https://şeker.com/", "http://localhost:8080/x", "https://a.com:8080/", "https://a.com:443/B", "https://a.com?q=1", "https://a.com/x/y", "https://abc.com/#a", "https://kick.com/", "https://a.com/%E0%A4%A", "chrome://settings", "bozuk", "", "HTTPS://A.COM/b", "https://k:p@a.com/"];
  const saatler = ["09:00-12:30, 1400-1800", "", "22:00-06:00", "9-12", "25:00-26:00", "09:70-10:00", "10:00-10:00", "abc", "20:00-24:00", "9.30-10.45;11:00–12:00", "00:00-24:00", "24:00-01:00"];
  const zamanlar = []; for (let g = 20; g < 28; g++) for (const [s, d] of [[0, 0], [3, 30], [5, 59], [6, 0], [10, 0], [12, 30], [18, 0], [23, 59]]) zamanlar.push(new Date(2026, 11, g, s, d, 7).getTime());
  zamanlar.push(new Date(2027, 0, 1, 2, 0).getTime(), new Date(2028, 1, 29, 12, 0).getTime());

  const t0 = new Date(2026, 11, 21, 10, 0).getTime(), kararlar = [];
  const kullanim = sn => ({ g: Object.fromEntries(["gun", "saat", "hafta"].map(t => [t, [K.donem(t, t0, 0), sn]])) });
  const durumlar = [{}, { kullanim: kullanim(1799) }, { kullanim: kullanim(1800.5) }, { kullanim: kullanim(1800), izin: { g: t0 + 3e5 } }, { izin: { g: t0 + 3e5 }, kilit: { bitis: t0 + 72e5, gruplar: ["g"] } }, { kilit: { bitis: t0 + 72e5, gruplar: ["baska"] } }];
  for (const saat of ["", "09:00-12:00", "22:00-06:00", "bozuk"]) for (const sinirDk of [0, 30]) for (const sinirTur of sinirDk ? ["gun", "saat", "hafta"] : ["gun"])
    for (const birlesim of ["veya", "ve"]) for (const gunler of [[0, 1, 2, 3, 4, 5, 6], [1], []]) for (const acik of [true, false]) durumlar.forEach((d, i) => {
      const grup = { id: "g", acik, siteler: "a.com", gunler, saatler: saat, sinirDk, sinirTur, birlesim }, gunBas = i % 2 ? 4 : 0, tam = { kullanim: {}, izin: {}, kilit: null, ...d };
      const zaman = [t0, t0 + 36e5 * 5, t0 + 36e5 * 14, t0 + 864e5];
      kararlar.push({ grup, durum: d, gunBas, zaman, karar: zaman.map(t => (K.karar(grup, tam, t, gunBas) || { neden: null }).neden), sayar: zaman.map(t => K.sayar(grup, t)), acilis: K.acilis(grup, tam, t0, gunBas) });
    });
  // Eşitleme: ayar birleştirme, kod çözme, şifreleme, ekran süresi kırpma
  const G = (id, ek) => ({ id, ad: id, sinirDk: 5, uygulamalar: [], programlar: [], ...ek }), A = (gruplar, ek) => ({ acik: true, gunBas: 0, siteler: { a: true, b: true }, gruplar, ...ek });
  const taban = A([G("1"), G("2"), G("3")]), hal = [taban, A([G("1", { sinirDk: 9 }), G("2"), G("3")]), A([G("1", { ad: "x", uygulamalar: ["com.a"] }), G("3")], { gunBas: 4 }), A([G("2"), G("3"), G("4")], { siteler: { a: true, c: true } }), A([], { yeniAlan: { k: [1, null] } }), A([G("1", { programlar: ["a.exe"], uygulamalar: ["com.b"] })], { siteler: {} })];
  const birlesim = [null, taban].flatMap(t => hal.flatMap(y => hal.map(u => ({ taban: t, yerel: y, uzak: u, sonuc: E.ayarBirles(t, y, u) }))));
  const anahtar = Uint8Array.from({ length: 32 }, (_, i) => i * 7), kod = E.kodUret("https://Ornek.workers.dev/yol", anahtar), an = await E.anahtarlar(kod), nesne = { ad: "Çalışma", n: 1.5 };
  const buyuk = {}; for (let i = 0; i < 70; i++) buyuk["h" + i] = (i * 37 % 70) + .4; const ekran = { "2026-11-9": { a: 0.2, b: 10.6 }, "2026-11-10": buyuk, ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 30].map(g => ["2026-10-" + g, { x: g }])) };
  // Aralıklar: kesinti, saat geri alma, eski kayıt; aynı anda sayan cihazların ortak toplamı
  const bas = new Date(2026, 11, 21, 9, 50).getTime(), adimlar = [...Array.from({ length: 5 }, (_, i) => ["g", bas + i * 1000, 1]), ["g", bas + 9000, 1.4], ["h", bas + 9500, 0.3], ["g", bas - 36e5, 2], ["g", bas + 9 * 864e5, 1], ["g", bas + 9 * 864e5 + 1012, 1.012]];
  const kap = {}, araliklar = adimlar.map(([ad, t, sn]) => { E.aralikEkle(kap, ad, t, sn); return { ad, t, sn, kap: structuredClone(kap) }; });
  const cihaz = (bolum, ek = {}) => { const d = { kullanim: {}, aralik: {} }; for (const [ad, ilk, son] of bolum) for (let t = bas + ilk * 1000; t < bas + son * 1000; t += 1000) { const k = d.kullanim[ad] = d.kullanim[ad] || {}; for (const tur of ["saat", "gun", "hafta"]) { const x = K.donem(tur, t + 1000); k[tur] = [x, (k[tur] && k[tur][0] === x ? k[tur][1] : 0) + 1]; } E.aralikEkle(d.aralik, ad, t + 1000, 1); } return { ...d, ...ek }; };
  const C = { tek: cihaz([["g", 0, 900]]), ayni: cihaz([["g", 0, 900]]), kismi: cihaz([["g", 300, 400], ["g", 800, 1000], ["h", 0, 50]]), ayri: cihaz([["g", 1000, 1100]]), dun: cihaz([["g", -86400, -86300], ["g", 0, 10]]), eski: cihaz([["g", 0, 100]], { aralik: undefined }), bos: {} };
  const toplamlar = [["tek"], ["tek", "ayni"], ["tek", "kismi"], ["tek", "ayri"], ["tek", "ayni", "kismi", "ayri"], ["dun", "tek"], ["tek", "eski"], ["kismi", "bos"]].map(ad => { const [k, ...d] = ad.map(a => C[a]), t = bas + 1100000; return { cihazlar: [k, ...d], t, sonuc: E.toplam(k.kullanim, d, t, 0, k.aralik) }; });
  return JSON.stringify({
    araliklar, toplamlar, aralikGonder: { giren: C.kismi.aralik, cikan: E.aralikGonder(C.kismi.aralik) }, donemBas: zamanlar.map(t => [t, ...["saat", "gun", "hafta"].flatMap(x => [K.donemBas(x, t), K.donemBas(x, t, 5)])]),
    surumler: [["1.10.0", "1.9.9"], ["1.2.3", "1.2.3"], ["1.2.3", "1.3.0"], ["2.0.0", "1.99.99"], ["1.2.4", "1.2.3"], ["bozuk", "1.0.0"], ["", "1.0.0"], ["1.0", "0.9.0"]].map(([a, b]) => [a, b, S.buyuk(a, b)]),
    birlesim, kod: { kod, sunucu: an.sunucu, jeton: an.jeton, nesne, sifreli: await E.sifrele(an, "ayar", nesne, new Uint8Array(12)) }, ekran, ekranGonder: E.ekranGonder(ekran),
    sunucular: ["a.workers.dev/x", "http://a.com", "http://127.0.0.1:80/", "http://127.0.0.1:8787/", "https://a.com:443", "https://a.com:8443/b", "bozuk", "bozuk adres", "", "ftp://a.com", "HTTPS://A.com", "localhost:1"].map(s => [s, E.sunucuCoz(s)]),
    esleme: listeler.map(liste => ({ liste, uyan: adresler.filter(a => K.eslesir(liste, a)) })), adresler,
    saatler: saatler.map(s => [s, K.saatCoz(s)]),
    donem: zamanlar.map(t => [t, K.donem("saat", t, 5), K.donem("gun", t), K.donem("gun", t, 5), K.donem("hafta", t), K.donem("hafta", t, 5)]),
    sure: [0, 0.4, 59.6, 60, 3599, 3600, 90061, -5].map(s => [s, K.sure(s)]), kararlar
  }) + "\n";
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(yol, await uret());
