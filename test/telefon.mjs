/* Android sayfalarını (kabuk/ ve android/.../assets/platform) telefon boyunda, sahte köprüyle dener:
   node test/telefon.mjs <görüntü klasörü>. Kurallar gerçek kurallar.js'tir; Android tarafı burada denenmez. */
import { createRequire } from "node:module"; import assert from "node:assert/strict"; import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url"; import { createServer } from "node:http"; import { readFile } from "node:fs/promises";
const r = createRequire(import.meta.url), { chromium } = (() => { try { return r("playwright"); } catch { return r("playwright-core"); } })();
const cikti = process.argv[2]; if (!cikti) { console.error("görüntü klasörü ver"); process.exit(1); } mkdirSync(cikti, { recursive: true });
const kok = fileURLToPath(new URL("..", import.meta.url)), d = mkdtempSync(join(tmpdir(), "telefon-"));
cpSync(join(kok, "eklenti"), d, { recursive: true }); cpSync(join(kok, "android/app/src/main/assets"), d, { recursive: true }); cpSync(join(kok, "kabuk"), join(d, "kabuk"), { recursive: true });
// file:// sayfalarında localStorage gezintiler arasında kaybolabiliyor; sahte köprü ona yazdığı için yerel sunucu kullanılır.
const TUR = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml" };
const srv = createServer((q, y) => { const yol = new URL(q.url, "http://a").pathname; readFile(join(d, yol)).then(v => { y.setHeader("content-type", TUR[yol.split(".").pop()] || "application/octet-stream"); y.end(v); }, () => { y.statusCode = 404; y.end(); }); });
await new Promise(g => srv.listen(0, "127.0.0.1", g));
const t = await chromium.launch(), b = await t.newContext({ viewport: { width: 393, height: 830 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: "tr-TR" });
const hatalar = [];
await b.addInitScript(() => {
  const D = localStorage, U = [["com.instagram.android", "Instagram"], ["com.google.android.youtube", "YouTube"], ["com.zhiliaoapp.musically", "TikTok"], ["com.whatsapp", "WhatsApp"], ...Array.from({ length: 20 }, (_, i) => ["a.b" + i, "Uygulama " + i])];
  globalThis.Kopru = {
    ayarOku: () => D.getItem("ayar"), ayarYaz: j => D.setItem("ayar", j), durum: () => D.getItem("izin") || '{"izin":false,"calisiyor":false}',
    uygulamalar: () => JSON.stringify(U.map(([paket, ad]) => ({ paket, ad }))), simge: p => p.startsWith("com.") ? "../simge/simge.svg" : null, disaAktar: m => D.setItem("yedek", m), erisilebilirlikAc: () => D.setItem("acildi", 1), uygulamaBilgisiAc() {},
    iste: s => {
      const m = JSON.parse(s), a = JSON.parse(D.getItem("ayar") || '{"gruplar":[]}'), kilit = JSON.parse(D.getItem("kilit") || "null");
      if (m.islem === "surum" || m.islem === "surumDenetle") return JSON.stringify({ surum: "1.3.0", yeni: D.getItem("yeni"), asama: "", hata: "", yontem: "kur" });
      if (m.islem === "surumKur") { D.setItem("kuruldu", 1); return '{"surum":"1.3.0","yeni":"1.4.0","asama":"iniyor","yontem":"kur"}'; }
      if (m.islem === "esitDurum") return JSON.stringify({ acik: false, onerilenAd: "Pixel 8" });
      if (m.islem === "esitKatil") return JSON.stringify(m.kod === "dogru" ? { acik: true, kod: "hf1.x", id: "1", ad: m.ad, tur: "telefon", son: Date.now(), hata: "", cihazlar: [{ id: "2", ad: "Zen", tur: "tarayici", t: Date.now() - 6e5 }] } : { hata: "Bu bir eşitleme kodu değil." });
      if (m.islem === "ekran") { const g = Array.from({ length: 7 }, (_, i) => { const x = new Date(Date.now() - (6 - i) * 864e5); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; }); return JSON.stringify({ gunler: g, kayitlar: [{ id: "1", ad: "Pixel 8", tur: "telefon", adlar: { "com.instagram.android": "Instagram", "com.whatsapp": "WhatsApp" }, ekran: Object.fromEntries(g.map((k, i) => [k, { "com.instagram.android": 1500 + i * 300, "com.whatsapp": 900 }])) }, { id: "2", ad: "PC", tur: "bilgisayar", adlar: { "zen.exe": "Zen" }, ekran: { [g[6]]: { "zen.exe": 6000 }, [g[4]]: { "zen.exe": 9000 } } }, { id: "3", ad: "Zen", tur: "tarayici", ekran: { [g[6]]: { "youtube.com": 4000 } } }] }); }
      if (m.islem === "kilitle") { D.setItem("kilit", JSON.stringify({ neden: "kilit", bitis: Date.now() + m.dakika * 6e4, gruplar: m.gruplar })); return "true"; }
      return JSON.stringify({ koruma: kilit, gruplar: a.gruplar.map(g => ({ id: g.id, ad: g.ad, acik: g.acik, sinirDk: g.sinirDk, sinirTur: g.sinirTur, engelli: !!kilit, izinBitis: 0, gun: 1100, hafta: 9000, donemde: 1100 })) });
    }
  };
});
const s = await b.newPage(); s.on("pageerror", e => hatalar.push(String(e))); s.on("console", m => m.type() === "error" && hatalar.push(m.text()));
const ac = y => s.goto(`http://127.0.0.1:${srv.address().port}/kabuk/${y}`), ayar = () => s.evaluate(() => JSON.parse(localStorage.ayar)), cek = ad => s.screenshot({ path: join(cikti, ad + ".png") });
const tasma = async ad => assert(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma: " + ad);
try {
  await ac("durum.html"); await s.getByText("Engelleme için izin gerekli").waitFor(); await tasma("izin"); await cek("1-izin");
  assert.equal((await ayar()).gruplar.length, 1, "ilk açılışta varsayılan ayar yazılır");
  await s.getByRole("button", { name: "Erişilebilirlik ayarını aç" }).click(); assert.equal(await s.evaluate(() => localStorage.acildi), "1");
  await s.evaluate(() => { localStorage.izin = '{"izin":true,"calisiyor":true}'; });

  await s.getByRole("link", { name: "Ayarlar" }).click(); await s.getByRole("heading", { name: "Engelleme grupları" }).waitFor();
  assert.equal(await s.getByText("YouTube", { exact: true }).count(), 0, "site özellikleri telefonda görünmez");
  await s.locator("details.grup summary b").click(); await s.getByRole("button", { name: "Ekle: Instagram, TikTok" }).click();
  await s.getByRole("button", { name: "Uygulama seç" }).click(); await s.getByLabel("Uygulama ara").fill("whats"); await s.locator("label.uygulama").click();
  await s.getByLabel("Uygulama ara").fill(""); await s.waitForTimeout(500); await tasma("grup"); await s.locator(".uygulamalar").scrollIntoViewIfNeeded(); await cek("2-grup");
  await s.locator('details.grup summary input').click(); await s.waitForTimeout(400);
  let g = (await ayar()).gruplar[0]; assert.deepEqual(g.uygulamalar, ["com.instagram.android", "com.zhiliaoapp.musically", "com.whatsapp"]); assert.equal(g.acik, true);

  await s.getByRole("link", { name: "Genel" }).click(); await s.getByRole("heading", { name: "Yedek" }).waitFor(); await tasma("genel"); await cek("3-genel");
  for (const yok of ["Engelli kelimeler", "Kendi gizleme kuralların", "Site özellikleri"]) assert.equal(await s.getByRole("heading", { name: yok }).count(), 0, yok);
  await s.getByRole("button", { name: "Ayarları dışa aktar" }).click(); assert.equal(JSON.parse(await s.evaluate(() => localStorage.yedek)).gruplar[0].uygulamalar.length, 3);
  // Bilgisayardan gelen eski yedekte uygulama alanı yoktur: grup ayarı değişir, telefonda seçilen uygulamalar kalır.
  const { uygulamalar, ...eski } = g;
  await s.locator('input[type="file"]').setInputFiles({ name: "y.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ siteler: { "yt-shorts": true }, gruplar: [{ ...eski, sinirDk: 45 }, { id: "yeni", ad: "Oyun", siteler: "oyun.com" }] })) });
  await s.waitForTimeout(400); const y = await ayar(); assert.equal(y.gruplar.length, 2); assert.equal(y.gruplar[0].sinirDk, 45); assert.deepEqual(y.gruplar[0].uygulamalar, g.uygulamalar); assert.deepEqual(y.siteler, { "yt-shorts": true });

  // Kayıt beklerken dışarıdan (eşitlemeden) gelen değişiklik silinmez.
  await s.getByRole("link", { name: "Engelleme grupları" }).click(); await s.locator("details.grup[data-id=yeni] summary b").click();
  const adlar = async () => (await ayar()).gruplar.map(g => g.ad), sayfada = () => s.locator("details.grup summary b").allTextContents();
  await s.evaluate(() => { const i = document.querySelector('details[data-id=yeni] input[maxlength="80"]'); i.value = "Yazılan"; i.dispatchEvent(new Event("input", { bubbles: true })); const a = JSON.parse(localStorage.ayar); a.gruplar.push({ id: "dis", ad: "Dışarıdan", siteler: "dis.com" }); localStorage.ayar = JSON.stringify(a); });
  await s.waitForTimeout(1500); assert.deepEqual((await adlar()).slice(1), ["Yazılan", "Dışarıdan"]); assert.deepEqual((await sayfada()).slice(1), ["Yazılan", "Dışarıdan"]);
  // Dışarıdan, sayfanın eskiden yazdığı bir hâle dönülürse o da görünür.
  const once = await s.evaluate(() => localStorage.ayar);
  await s.evaluate(() => { const a = JSON.parse(localStorage.ayar); a.gruplar[1].ad = "Öbür"; localStorage.ayar = JSON.stringify(a); }); await s.waitForTimeout(1300); assert.equal((await sayfada())[1], "Öbür");
  await s.evaluate(j => { localStorage.ayar = j; }, once); await s.waitForTimeout(1300); assert.equal((await sayfada())[1], "Yazılan", "eski hâle dönüş sayfada görünür");

  await s.getByRole("link", { name: "Eşitleme" }).click(); await s.getByRole("heading", { name: "Eşitleme", exact: true }).waitFor(); await s.getByLabel("Eşitleme kodu").fill("yanlış"); await s.getByRole("button", { name: "Bağlan", exact: true }).click(); await s.getByText("Bu bir eşitleme kodu değil.").waitFor(); await tasma("eşitleme"); await cek("6-esitleme");
  await s.getByLabel("Eşitleme kodu").fill("dogru"); await s.getByRole("button", { name: "Bağlan", exact: true }).click(); await s.getByText("10 dk önce").waitFor(); await tasma("eşitli"); await cek("7-esitli");
  await ac("ekran.html"); await s.getByText("En çok kullanılanlar").waitFor(); await tasma("ekran"); await s.locator(".kalem", { hasText: "Instagram" }).locator("img.logo").waitFor(); assert(await s.locator(".kalem .harf").count() > 0, "logosu olmayanda harf kalır"); assert((await s.locator("#toplam").textContent()) === "2 sa 50 dk", await s.locator("#toplam").textContent()); await cek("8-ekran");
  await ac("durum.html"); await s.getByText("26 dk kaldı").or(s.getByText("27 dk kaldı")).first().waitFor(); await tasma("durum"); await cek("4-durum");
  await s.evaluate(() => { localStorage.yeni = "1.4.0"; }); await s.getByText("Yeni sürüm: 1.4.0").waitFor(); await cek("9-guncelle"); await s.getByRole("button", { name: "Güncelle" }).click(); assert.equal(await s.evaluate(() => localStorage.kuruldu), "1"); await s.evaluate(() => { localStorage.removeItem("yeni"); });
  await s.getByRole("button", { name: "Kilitle" }).click(); await s.getByRole("button", { name: "Emin misin?" }).click(); await s.getByText("Kilit açık.").waitFor(); await cek("5-kilit");
  await ac("ayarlar.html"); await s.getByText("Ayarlar şimdilik kilitli").waitFor();
  assert.deepEqual(hatalar, []); console.log("telefon sayfaları tamam");
} catch (e) { await cek("hata"); console.error(hatalar); throw e; } finally { await t.close(); srv.close(); rmSync(d, { recursive: true, force: true }); }
