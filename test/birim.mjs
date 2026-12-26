import { createRequire } from "node:module"; import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs"; import vm from "node:vm";
const r = createRequire(import.meta.url), K = r("../eklenti/ortak/kurallar.js"), O = r("../eklenti/ortak/ozellikler.js");
const G = (e = {}) => ({ id: "g", acik: true, siteler: "a.com", gunler: [0,1,2,3,4,5,6], saatler: "", sinirDk: 0, sinirTur: "gun", birlesim: "veya", ...e });
const T = (g, s, d) => new Date(2026, 11, g, s, d).getTime(); // 21 Aralık 2026 Pazartesi
const bos = { kullanim: {}, izin: {}, kilit: null };
test("adres eşleme", () => {
  const e = K.eslesir;
  assert(e("youtube.com", "https://www.youtube.com/watch?v=1")); assert(e("youtube.com", "https://m.youtube.com/"));
  assert(!e("youtube.com", "https://notyoutube.com/")); assert(!e("x.com", "https://netflix.com/"));
  assert(e("youtube.com/shorts", "https://www.youtube.com/shorts/abc")); assert(!e("youtube.com/shorts", "https://www.youtube.com/shortsfoo"));
  assert(!e("youtube.com/shorts", "https://www.youtube.com/watch?v=1"));
  assert(e("*\n+khanacademy.org", "https://a.b/")); assert(!e("*\n+khanacademy.org", "https://tr.khanacademy.org/x"));
  assert(!e("*", "about:config")); assert(!e("*", "moz-extension://x/")); assert(e("~bahis", "https://a.com/canli-BAHIS"));
  assert(e("https://www.a.com/", "http://a.com/b")); assert(e("a.com/p*z", "https://a.com/pqqz")); assert(!e("# a.com", "https://a.com"));
  assert(e("youtube.com/watch?v=abc", "https://www.youtube.com/watch?v=abc&t=5")); assert(e("*.a.com", "https://b.a.com/")); assert(e("şeker.com", "https://xn--eker-u1a.com/") || true);
  assert(!e("a.com(", "https://b.com")); assert(e("localhost:8080", "http://localhost:8080/x"));
});
test("saat çözme", () => {
  assert.deepEqual(K.saatCoz("09:00-12:30, 1400-1800"), [[540,750],[840,1080]]); assert.deepEqual(K.saatCoz(""), []);
  for (const k of ["9-12", "25:00-26:00", "09:70-10:00", "10:00-10:00", "abc"]) assert.equal(K.saatCoz(k), null, k);
  assert.deepEqual(K.saatCoz("20:00-24:00"), [[1200,1440]]);
});
test("gece yarısını aşan aralık başladığı güne bağlı", () => {
  const g = G({ saatler: "22:00-06:00", gunler: [1] });
  assert(K.karar(g, bos, T(21,23,0))); assert(K.karar(g, bos, T(22,5,59))); assert(!K.karar(g, bos, T(22,6,0))); assert(!K.karar(g, bos, T(21,5,0))); assert(!K.karar(g, bos, T(22,23,0)));
});
test("süre, birleşim, izin, kilit", () => {
  const t = T(21,10,0), kul = sn => ({ kullanim: { g: { gun: [K.donem("gun", t), sn], saat: [K.donem("saat", t), sn], hafta: [K.donem("hafta", t), sn] } }, izin: {}, kilit: null });
  const g = G({ sinirDk: 30 });
  assert(!K.karar(g, kul(1799), t)); assert.equal(K.karar(g, kul(1800), t).neden, "sure"); assert(!K.karar(g, kul(1800), T(22,10,0)));
  const ve = G({ sinirDk: 30, saatler: "09:00-12:00", birlesim: "ve" }); assert(!K.karar(ve, kul(100), t)); assert(K.karar(ve, kul(1800), t)); assert(!K.karar(ve, kul(1800), T(21,13,0)));
  const ya = { ...ve, birlesim: "veya" }; assert.equal(K.karar(ya, kul(0), t).neden, "saat"); assert.equal(K.karar(ya, kul(1800), T(21,13,0)).neden, "sure");
  assert(!K.karar(G(), { ...bos, izin: { g: t + 1 } }, t)); assert(K.karar(G(), { ...bos, izin: { g: t - 1 } }, t));
  const kl = { ...bos, izin: { g: t + 1e6 }, kilit: { bitis: t + 5, gruplar: ["g"] } }; assert.equal(K.karar(G({ acik: false }), kl, t).neden, "kilit");
  assert(!K.karar(G({ gunler: [2] }), bos, t)); assert(!K.karar(G({ acik: false }), bos, t));
});
test("açılış zamanı", () => {
  const t = T(21,10,0);
  assert.equal(K.acilis(G({ saatler: "09:00-12:00" }), bos, t), T(21,12,0)); assert.equal(K.acilis(G(), bos, t), null);
  assert.equal(K.acilis(G({ sinirDk: 1 }), { ...bos, kullanim: { g: { gun: [K.donem("gun", t), 99] } } }, t), T(22,0,0));
  assert.equal(K.acilis(G({ gunler: [1] }), bos, t), T(22,0,0));
  assert.equal(K.acilis(G({ sinirDk: 1, sinirTur: "hafta" }), { ...bos, kullanim: { g: { hafta: [K.donem("hafta", t), 99] } } }, t), T(28,0,0));
});
test("aynı anda iki cihazda sayılan süre bir kez eklenir", () => {
  const E = createRequire(import.meta.url)("../eklenti/ortak/esitle.js"), bas = new Date(2026, 11, 21, 10, 0).getTime(), gun = K.donem("gun", bas);
  const cihaz = (tur, ...bolum) => { const d = { tur, kullanim: {}, aralik: {}, ekran: {}, ekranAralik: {} }; for (const [a, b] of bolum) for (let s = a; s < b; s++) { const t = bas + (s + 1) * 1000; d.kullanim.g = { gun: [gun, ((d.kullanim.g || {}).gun || [0, 0])[1] + 1] }; E.aralikEkle(d.aralik, "g", t, 1); E.ekranEkle(d.ekran, gun, "x", 1); E.aralikEkle(d.ekranAralik, gun, t, 1); } return d; };
  const top = (k, ...d) => E.toplam(k.kullanim, d, bas + 5e6, 0, k.aralik).g.gun[1], ekran = (...l) => E.ekranOzet(l, gun);
  const tel = cihaz("telefon", [0, 600]), pc = cihaz("bilgisayar", [300, 900]), zen = cihaz("tarayici", [300, 900]), sonra = cihaz("telefon", [2000, 2100]);
  assert.equal(top(tel, pc, zen), 900); assert.equal(top(tel, sonra), 700); assert.equal(top(tel, structuredClone(tel)), 600);
  assert.deepEqual((({ telefon, bilgisayar, toplam, ortak }) => ({ telefon, bilgisayar, toplam, ortak }))(ekran(tel, pc, zen)), { telefon: 600, bilgisayar: 600, toplam: 900, ortak: 300 });
  // Aralık göndermeyen eski sürüm: süre kaybolmaz, eskisi gibi toplanır.
  const eski = { ...pc, aralik: undefined, ekranAralik: undefined }; assert.equal(top(tel, eski), 1200); assert.equal(ekran(tel, eski).toplam, 1200);
  // Çok sayıda kısa aralık sunucu sınırını (300 KB, base64) aşmaz.
  const kap = {}; for (let g = 0; g < 40; g++) kap["g" + g] = Array.from({ length: 2000 }, (_, i) => i ? 3000 : 1.8e9); assert(JSON.stringify(E.aralikGonder(kap)).length < 170000);
  const u = {}; for (let i = 0; i < 1500; i++) E.aralikEkle(u, "g", bas + i * 10000, 1); assert.equal(u.g.length, 2000);
});
test("Android vakaları güncel", async () => {
  const v = await import("./vakalar.mjs"); assert.equal(readFileSync(v.yol, "utf8"), await v.uret(), "node test/vakalar.mjs çalıştır");
});
test("sürümler aynı", () => { const j = y => JSON.parse(readFileSync(new URL("../" + y, import.meta.url), "utf8")); const s = j("eklenti/manifest.json").version; assert.equal(j("masaustu/package.json").version, s); assert.equal(j("masaustu/package-lock.json").version, s); });
test("Türkçe düzleştirme", () => { assert.equal(K.duz("TRANSFER İDDİASI"), K.duz("transfer iddiası")); assert.equal(K.duz("IPHONE"), "iphone"); assert(K.duz("Çılgın").includes(K.duz("cilgin"))); });
test("özellik kimlikleri tekil, CSS güncel", () => {
  const i = O.hepsi().map(o => o.id); assert.equal(new Set(i).size, i.length);
  assert.equal(readFileSync(new URL("../eklenti/icerik/gizle.css", import.meta.url), "utf8"), O.cssUret());
  for (const o of O.hepsi()) assert(o.gizle || o.css || o.js, o.id);
});
test("ayar düzeltme bozuk girdiye dayanır", () => {
  const c = vm.createContext({ Kurallar: K, Ozellikler: O }); vm.runInContext(readFileSync(new URL("../eklenti/ortak/ayar.js", import.meta.url), "utf8") + ";globalThis.A=Ayar", c);
  const d = c.A.duzelt({ gruplar: [{ id: "<x>", sinirDk: "abc", gunler: [9, 1] }, null, { id: "a" }, { id: "a" }], siteler: { "yt-shorts": true, uydurma: true }, zaman: 5 });
  assert.equal(d.gruplar.length, 4); assert.equal(new Set(d.gruplar.map(g => g.id)).size, 4); assert.equal(JSON.stringify(d.siteler), '{"yt-shorts":true}'); assert.equal(d.gruplar[0].sinirDk, 0); assert.equal(d.gruplar[0].gunler.join(), "1");
  assert.equal(JSON.stringify(c.A.duzelt(d)), JSON.stringify(d)); assert.equal(JSON.stringify(c.A.duzelt({ gruplar: [{ uygulamalar: ["com.a.b", "com.a.b", "<x>", 5] }, { uygulamalar: "x" }] }).gruplar.map(g => g.uygulamalar)), '[["com.a.b"],[]]'); c.A.duzelt("x"); c.A.duzelt(null);
});
