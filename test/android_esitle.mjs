/* Eklentinin eşitleme kodu ile Android'in Kotlin karşılığı gerçek sunucuda buluşur: node test/android_esitle.mjs [gradle seçenekleri] */
import { createRequire } from "node:module"; import { spawnSync } from "node:child_process"; import assert from "node:assert/strict"; import { fileURLToPath } from "node:url"; import { sunucuAc } from "./sunucu.mjs";
const r = createRequire(import.meta.url), E = r("../eklenti/ortak/esitle.js"), K = r("../eklenti/ortak/kurallar.js"), { url, kapat } = await sunucuAc();
try {
  const st = E.yeni(E.kodUret(url), "tarayici", "Zen"), t = Date.now(), gun = K.donem("gun", t);
  const kayit = { id: st.id, ad: "Zen", tur: "tarayici", t, kullanim: { s: { gun: [gun, 1790] } }, izinSayi: { s: [gun, 1] }, kilit: null, ekran: { [gun]: { "x.com": 1790 } } };
  let a = { siteler: {}, gruplar: [{ id: "s", ad: "Sosyal", acik: true, siteler: "x.com", uygulamalar: [], programlar: [], gunler: [0, 1, 2, 3, 4, 5, 6], saatler: "", sinirDk: 30, sinirTur: "gun", bicim: "engelle", izinSayi: 1, izinDk: 5 }] };
  a = await E.tur(st, a, kayit); a = await E.tur(st, a, kayit);
  // Telefonun kaldıracağı fazladan cihaz.
  await E.tur(E.yeni(st.kod, "telefon", "Eski"), a, { ...kayit, ad: "Eski", tur: "telefon", kullanim: {}, izinSayi: {}, ekran: {} });
  const g = spawnSync(process.env.GRADLE || "./gradlew", [...process.argv.slice(2), ":cekirdek:test", "--tests", "*EsitleTest*", "--rerun", "--console=plain"], { cwd: fileURLToPath(new URL("../android/", import.meta.url)), env: { ...process.env, ESITLE_KOD: st.kod }, encoding: "utf8", shell: process.platform === "win32" });
  if (g.status !== 0) { console.error((g.stdout + g.stderr).slice(-4000)); process.exitCode = 1; throw new Error("Kotlin tarafı kaldı"); }
  a = await E.tur(st, a, kayit); const [tel] = Object.values(st.digerleri);
  assert.equal(tel.ad, "Deneme telefonu"); assert.equal(E.toplam(kayit.kullanim, [tel], t).s.gun[1], 1802); assert.deepEqual(tel.ekran[gun], { "com.x": 12 }); assert.equal(tel.adlar["com.x"], "X"); assert(tel.aralik.s.length >= 2 && tel.ekranAralik[gun].length >= 2);
  assert.deepEqual(a.gruplar.map(g => [g.id, g.ad]), [["s", "Sosyal"], ["yalniz", "Yalnız telefonda"]]); assert.deepEqual(a.gruplar[0].uygulamalar, ["com.x"]);
  assert.deepEqual(E.kilitBirles([tel.kilit], t).gruplar, ["yalniz"]); console.log("telefon ile bilgisayar eşitlendi");
} finally { await kapat(); }
