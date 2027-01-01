/* Eşitlemeyi gerçek sunucu koduyla (wrangler dev) dener: node --test test/esitle.mjs. Önce sunucu/ içinde npm install. */
import { createRequire } from "node:module"; import test, { after } from "node:test"; import assert from "node:assert/strict"; import { sunucuAc } from "./sunucu.mjs";
const r = createRequire(import.meta.url), E = r("../eklenti/ortak/esitle.js"), K = r("../eklenti/ortak/kurallar.js");
const kur = sunucuAc, { url, kapat } = await kur(); after(kapat);
const G = (id, ek = {}) => ({ id, ad: id, siteler: "", uygulamalar: [], programlar: [], sinirDk: 0, ...ek }), A = (gruplar, ek = {}) => ({ surum: 1, acik: true, siteler: { a: true }, gruplar, ...ek });
const kayit = (ek = {}) => ({ kullanim: {}, izinSayi: {}, kilit: null, ekran: {}, ...ek });

test("üç cihaz: katılma, ayar, kullanım, çakışma, ayrılma", async () => {
  const kod = E.kodUret(url), b = E.yeni(kod, "tarayici", "Zen"), t = E.yeni(kod, "telefon", "Telefon"), w = E.yeni(kod, "bilgisayar", "PC"), z = Date.now();
  let ab = A([G("s", { siteler: "x.com" })]), at = A([G("s", { uygulamalar: ["com.x"] }), G("yalniz")]), aw = A([]);
  const kul = sn => ({ s: { gun: [K.donem("gun", z), sn] } });
  ab = await E.tur(b, ab, kayit({ kullanim: kul(100) })); at = await E.tur(t, at, kayit({ kullanim: kul(50) }));
  assert.deepEqual(at.gruplar.map(g => g.id), ["s", "yalniz"]); assert.equal(at.gruplar[0].siteler, "x.com"); assert.deepEqual(at.gruplar[0].uygulamalar, ["com.x"]);
  ab = await E.tur(b, ab, kayit({ kullanim: kul(110) })); aw = await E.tur(w, aw, kayit());
  assert(E.ayni(ab, at)); assert(E.ayni(aw, at));
  assert.equal(E.toplam({}, Object.values(w.digerleri), z).s.gun[1], 160);
  // Aynı anda iki cihazda farklı alanlar değişir: ikisi de kalır.
  ab = structuredClone(ab); ab.gruplar[0].sinirDk = 30; ab.siteler.b = true; at = structuredClone(at); at.gruplar[0].ad = "Yeni ad"; at.gruplar.splice(1, 1);
  ab = await E.tur(b, ab, kayit()); at = await E.tur(t, at, kayit()); ab = await E.tur(b, ab, kayit()); aw = await E.tur(w, aw, kayit());
  for (const a of [ab, at, aw]) { assert.equal(a.gruplar.length, 1); assert.equal(a.gruplar[0].sinirDk, 30); assert.equal(a.gruplar[0].ad, "Yeni ad"); assert.deepEqual(a.siteler, { a: true, b: true }); }
  await E.tur(t, at, null); await E.tur(b, ab, kayit()); assert.deepEqual(Object.keys(b.digerleri), [w.id]);
  await E.tur(b, ab, kayit(), { sil: w.id }); assert.deepEqual(Object.keys((await (async () => { const y = E.yeni(kod, "telefon", "y"); await E.tur(y, ab, kayit()); return y; })()).digerleri), [b.id]);
});
test("yabancı kod ve bozuk istek reddedilir; içerik şifreli", async () => {
  await assert.rejects(E.tur(E.yeni(E.kodUret(url), "telefon", "z"), A([]), kayit()), /yetki/);
  const bas = { method: "POST", headers: { authorization: "Bearer " + "a".repeat(43) } };
  assert.equal((await fetch(url + "/v1/esitle", { method: "POST" })).status, 401); assert.equal((await fetch(url + "/v1/esitle", { ...bas, body: "{" })).status, 400);
  assert.equal((await fetch(url + "/v1/esitle", { ...bas, body: '{"yaz":[{"ad":"../x","veri":"a"}]}' })).status, 400); assert.equal((await fetch(url + "/x")).status, 404);
  const a = await E.anahtarlar(E.kodUret(url)), s = await E.sifrele(a, "ayar", { gizli: "instagram" }); assert(!atob(s.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")).includes("instagram"));
  assert.deepEqual(await E.coz(a, "ayar", s), { gizli: "instagram" }); await assert.rejects(E.coz(a, "cihaz-aaaaaaaa", s));
});
test("sunucu sıfırlanınca veriler yeniden yüklenir", async () => {
  const y = await kur(); try {
    const st = E.yeni(E.kodUret(y.url), "telefon", "t");
    st.sira = 500; st.ayarSira = 499; st.okundu = true; st.taban = A([]);
    const a = await E.tur(st, A([G("k")]), kayit()); assert.equal(a.gruplar.length, 1); assert(E.ayni(st.taban, a));
    const b = E.yeni(st.kod, "tarayici", "b"); assert((await E.tur(b, A([]), kayit())).gruplar[0].id === "k");
  } finally { await y.kapat(); }
});
test("kod biçimi", () => {
  for (const k of ["", "hf1", "hf1.a.b", "hf2." + E.kodUret(url).slice(4), null, E.kodUret(url) + ".x"]) assert.equal(E.kodCoz(k), null, String(k));
  assert.equal(E.sunucuCoz("http://a.com"), null); assert.equal(E.sunucuCoz("a.workers.dev/x"), "https://a.workers.dev"); assert.equal(E.kodCoz(E.kodUret("a.dev").replace(/(.{20})/g, "$1\n")).sunucu, "https://a.dev");
});
test("ekran süresi: site süresi programın içinde, iki kez toplanmaz", () => {
  const g = "2026-11-25", l = [{ tur: "telefon", adlar: { "com.x": "X" }, ekran: { [g]: { "com.x": 60 } } }, { tur: "bilgisayar", ekran: { [g]: { "zen.exe": 100, "a.exe": 20 } } }, { tur: "tarayici", ekran: { [g]: { "x.com": 90 } } }];
  const o = E.ekranOzet(l, g); assert.equal(o.toplam, 180); assert.equal(o.telefon, 60); assert.deepEqual(o.liste.map(x => x.ad), ["zen.exe", "x.com", "X", "a.exe"]);
  const e = {}; for (let i = 1; i <= 31; i++) for (let a = 0; a < 2; a++) E.ekranEkle(e, `2026-${a}-${i}`, "h", 1); assert.equal(Object.keys(e).length, 35); assert(e["2026-1-31"] && !e["2026-0-1"]);
  const c = {}; for (let i = 0; i < 100; i++) E.ekranEkle(c, g, "h" + i, 1); const s = E.ekranGonder(c)[g]; assert.equal(Object.keys(s).length, 61); assert.equal(s.diger, 40);
});
test("kilit birleşir", () => { assert.deepEqual(E.kilitBirles([{ bitis: 5, gruplar: ["a"] }, null, { bitis: 9, gruplar: ["b"] }, { bitis: 1, gruplar: ["c"] }], 3), { bitis: 9, gruplar: ["a", "b"] }); assert.equal(E.kilitBirles([null], 1), null); });

const BUYUK = "x".repeat(240000);
test("kaldırılan cihaz kaldıranda da hemen düşer", async () => {
  const y = await kur(); try {
    const kod = E.kodUret(y.url), a = E.yeni(kod, "tarayici", "a"), b = E.yeni(kod, "telefon", "b");
    await E.tur(b, A([]), kayit()); await E.tur(a, A([]), kayit()); assert.deepEqual(Object.keys(a.digerleri), [b.id]);
    await E.tur(a, A([]), kayit(), { sil: b.id }); assert.deepEqual(Object.keys(a.digerleri), []);
  } finally { await y.kapat(); }
});
test("sığmayan ortak ayar bekler, gerisi eşitlenir", async () => {
  const y = await kur(); try {
    const kod = E.kodUret(y.url), a = E.yeni(kod, "tarayici", "a"), b = E.yeni(kod, "telefon", "b"), kul = { s: { gun: [K.donem("gun", Date.now()), 7] } };
    let aa = await E.tur(a, A([G("s")]), kayit()), ab = await E.tur(b, A([]), kayit({ kullanim: kul }));
    let n = 0; const cek = (...x) => { n++; return fetch(...x); };
    aa = { ...aa, ozelCss: BUYUK }; ab = await E.tur(b, { ...ab, kelimeler: "uzaktan" }, kayit({ kullanim: kul }));
    aa = await E.tur(a, aa, kayit({ izinSayi: { s: ["g", 1] } }), { cek });
    assert.match(a.uyari, /^Ayarlar eşitlenemeyecek kadar büyük/); assert.equal(n, 1); assert.equal(aa.ozelCss, BUYUK); assert.equal(aa.kelimeler, "uzaktan"); assert.equal(a.digerleri[b.id].kullanim.s.gun[1], 7);
    ab = await E.tur(b, ab, kayit()); assert.deepEqual(b.digerleri[a.id].izinSayi, { s: ["g", 1] }); assert.equal(ab.ozelCss, undefined);
    aa = await E.tur(a, { ...aa, ozelCss: "kisa" }, kayit()); assert.equal(a.uyari, ""); ab = await E.tur(b, ab, kayit()); assert.equal(ab.ozelCss, "kisa"); assert.equal(ab.kelimeler, "uzaktan");
    // İlk cihaz dev ayarla bağlanırken de boş ikinci istek atılmaz.
    const z = await kur(); try { const c = E.yeni(E.kodUret(z.url), "telefon", "c"); n = 0; await E.tur(c, A([], { ozelCss: BUYUK }), kayit(), { cek }); assert.equal(n, 1); assert.match(c.uyari, /^Ayarlar/); } finally { await z.kapat(); }
  } finally { await y.kapat(); }
});
test("sığmayan cihaz kaydı aralıksız gider, yine sığmazsa gönderilmez", async () => {
  const y = await kur(); try {
    const kod = E.kodUret(y.url), a = E.yeni(kod, "tarayici", "a"), b = E.yeni(kod, "telefon", "b"), aralik = { s: Array(40000).fill(100000) };
    await E.tur(b, A([]), kayit());
    await E.tur(a, A([]), kayit({ aralik, ekranAralik: aralik, izinSayi: { s: ["g", 2] } })); assert.equal(a.uyari, "");
    await E.tur(b, A([]), kayit()); assert.deepEqual(b.digerleri[a.id].izinSayi, { s: ["g", 2] }); assert(!("aralik" in b.digerleri[a.id]) && !("ekranAralik" in b.digerleri[a.id]));
    await E.tur(a, A([]), kayit({ adlar: { x: BUYUK } })); assert.match(a.uyari, /^Bu cihazın süre kaydı/); assert(b.id in a.digerleri);
    await E.tur(b, A([]), kayit()); assert.deepEqual(b.digerleri[a.id].izinSayi, { s: ["g", 2] });
  } finally { await y.kapat(); }
});
test("20 cihaz doluyken yenisi uyarılır; biri kaldırılınca aynı istekte yazılır", async () => {
  const y = await kur(); try {
    const kod = E.kodUret(y.url), l = Array.from({ length: 21 }, (_, i) => E.yeni(kod, "telefon", "c" + i)), son = l[20];
    for (const st of l) await E.tur(st, A([]), kayit());
    assert.equal(l[19].uyari, ""); assert.equal(son.uyari, "20 cihaz sınırı dolu; bu cihazın süresi öbürlerine gitmiyor. Kullanmadığın bir cihazı kaldır.");
    await E.tur(son, A([]), kayit(), { sil: l[0].id }); assert.equal(son.uyari, "");
    await E.tur(l[1], A([]), kayit()); assert(son.id in l[1].digerleri && !(l[0].id in l[1].digerleri));
  } finally { await y.kapat(); }
});
test("servis: büyük ayarla kurulum iptal olmaz, uyarı durumda görünür", async () => {
  const y = await kur(); try {
    let ayar = A([], { ozelCss: BUYUK }), saklanan;
    const s = E.servis({ tur: "tarayici", ad: "a", depo: { yaz: st => { saklanan = st; } }, ayarAl: () => ayar, ayarKoy: a => { ayar = a; }, kayit: () => kayit(), degisti: () => {} });
    const d = await s.islem.esitKur({ sunucu: y.url });
    assert.equal(d.acik, true); assert.equal(d.hata, ""); assert.match(d.uyari, /^Ayarlar/); assert(saklanan.kod);
    delete saklanan.uyari; assert.equal(E.servis({ ad: "a" }, saklanan).durum().uyari, "");
  } finally { await y.kapat(); }
});
