/* İki ayrı Chrome profili yerel sunucu üzerinden eşitlenir: node test/chrome_esitle.mjs <görüntü klasörü> */
import http from "node:http"; import { mkdirSync, readFileSync } from "node:fs"; import { join } from "node:path"; import { ac, bak, bekle, uyku, sonuc } from "./chrome.mjs"; import { sunucuAc } from "./sunucu.mjs";
const cikti = process.argv[2]; if (!cikti) { console.error("görüntü klasörü ver"); process.exit(1); } mkdirSync(cikti, { recursive: true });
const srv = http.createServer((q, y) => { if (q.url === "/favicon.ico") { y.setHeader("Content-Type", "image/png"); y.end(readFileSync(new URL("../eklenti/simge/32.png", import.meta.url))); return; } y.setHeader("Content-Type", "text/html"); y.end("<h1>site</h1>"); }); await new Promise(r => srv.listen(0, "127.0.0.1", r));
const P = srv.address().port, u = h => `http://${h}.test:${P}/`, arg = ["--host-resolver-rules=MAP *.test 127.0.0.1", "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"];
const [{ url, kapat }, A, B] = await Promise.all([sunucuAc(), ac(arg), ac(arg)]);
const sayfa = async x => { const s = await x.b.newPage(); s.on("pageerror", e => x.hatalar.push(e.message)); return s; };
const tikla = (s, ad) => s.evaluate(ad => [...document.querySelectorAll("button")].find(d => d.textContent === ad).click(), ad), metin = s => s.evaluate(() => document.body.innerText);
try {
  const a = await sayfa(A), b = await sayfa(B);
  await A.ayarla({ gruplar: [{ id: "g", ad: "Ortak", acik: true, siteler: "ortak.test", gunler: [0, 1, 2, 3, 4, 5, 6], sinirDk: 0.2 }], bostaSn: 3600 });
  await a.goto(A.KOK + "sayfalar/ayarlar.html#esitleme"); await uyku(400);
  await a.type('input[inputmode="url"]', "bozuk adres"); await tikla(a, "Eşitlemeyi başlat"); bak("bozuk adres anlatılır", await bekle(async () => (await metin(a)).includes("Adres anlaşılmadı")));
  await a.$eval('input[inputmode="url"]', (e, v) => { e.value = v; }, url); await tikla(a, "Eşitlemeyi başlat"); bak("ilk cihaz bağlanır", await bekle(async () => (await metin(a)).includes("Bu cihazı ayır"), 10), await metin(a));
  const kod = await a.$eval("textarea[readonly]", e => e.value);
  await b.goto(B.KOK + "sayfalar/ayarlar.html#esitleme"); await uyku(400); await b.screenshot({ path: join(cikti, "esit-bagsiz.png") });
  await b.$eval("textarea", (e, v) => { e.value = v; }, kod); await tikla(b, "Bağlan"); bak("ikinci cihaz bağlanır", await bekle(async () => (await metin(b)).includes("Bu cihazı ayır"), 10), await metin(b));
  bak("ortak ayar gelir", (await B.depo()).gruplar.some(g => g.id === "g"), await B.depo()); await b.screenshot({ path: join(cikti, "esit-bagli.png") });
  // A 7 sn kullanır; sınır 12 sn. B kalan 5 sn'yi kullanınca engellenmeli.
  await a.goto(u("ortak")); await a.bringToFront(); await uyku(7500); bak("sınır dolmadan açık", a.url() === u("ortak"), a.url());
  await a.goto(A.KOK + "sayfalar/ayarlar.html#esitleme"); await uyku(300); await tikla(a, "Şimdi eşitle"); await uyku(1000); await tikla(b, "Şimdi eşitle"); await uyku(1000);
  await b.goto(u("ortak")); await b.bringToFront(); const t = Date.now(); bak("öbür cihazın süresi sayılır", await bekle(() => b.url().startsWith(B.KOK + "sayfalar/engel.html"), 10) && Date.now() - t < 9000, [b.url(), Date.now() - t]);
  // Ayar değişikliği kendiliğinden gider.
  await A.ayarla({ kelimeler: "deneme" }); bak("ayar kendiliğinden eşitlenir", await bekle(async () => { await b.goto(B.KOK + "sayfalar/ayarlar.html#esitleme"); await uyku(300); await tikla(b, "Şimdi eşitle").catch(() => {}); await uyku(700); return (await B.depo()).kelimeler === "deneme"; }, 12));
  // Kilit öbür cihaza geçer.
  await a.goto(A.KOK + "sayfalar/pencere.html"); await uyku(500); await tikla(a, "Kilitle"); await tikla(a, "Emin misin?"); await uyku(1500); await tikla(b, "Şimdi eşitle").catch(() => {}); await uyku(1200);
  await b.goto(B.KOK + "sayfalar/ayarlar.html"); bak("kilit öbür cihazda da sürer", await bekle(async () => (await metin(b)).includes("Ayarlar şimdilik kilitli")), await metin(b));
  // İkisi aynı anda aynı sitede: süre iki kat sayılmaz.
  await A.ayarla({ gruplar: [...(await A.depo()).gruplar, { id: "k", ad: "Birlikte", acik: true, siteler: "birlikte.test", gunler: [0, 1, 2, 3, 4, 5, 6], sinirDk: 60 }] });
  await Promise.all([a, b].map(async s => { await s.goto(u("birlikte")); await s.bringToFront(); })); await A.sw.evaluate(() => esitle()); await B.sw.evaluate(() => esitle()); await uyku(8000);
  await Promise.all([a.goto("about:blank"), b.goto("about:blank")]); await A.sw.evaluate(() => esitle()); await B.sw.evaluate(() => esitle());
  const [ka, kb, ko] = await B.sw.evaluate(() => [Object.values(esit.digerleri())[0].kullanim.k.gun[1], durum.kullanim.k.gun[1], ortak(Date.now()).kullanim.k.gun[1]]);
  bak("aynı anda geçen süre bir kez sayılır", kb >= 6 && ka >= 6 && ko < Math.max(ka, kb) + 3, [ka, kb, ko]);
  // Ekran süresi: iki cihazın toplamı.
  await A.sw.evaluate(() => { const t = Date.now(); for (let i = 1; i < 7; i++) ekran[Kurallar.donem("gun", t - i * 864e5, 0)] = { "youtube.com": 3000 * i % 7000 + 900, "x.com": 1500, "github.com": 700 * i }; Object.assign(ekran[Kurallar.donem("gun", t, 0)], { "youtube.com": 4300, "github.com": 2500, "x.com": 900 }); });
  await a.setViewport({ width: 900, height: 1050 }); await a.goto(A.KOK + "sayfalar/ekran.html"); await uyku(500); const m = await metin(a); bak("ekran süresi görünür", m.includes("ortak.test") && m.includes("youtube.com") && m.includes("Bütün cihazlar"), m); await a.screenshot({ path: join(cikti, "ekran.png") });
  bak("site logosu görünür", await a.evaluate(() => [...document.querySelectorAll(".kalem")].some(k => k.textContent.includes(".test") && k.querySelector("img.logo.site") && k.querySelector("img").naturalWidth > 16)), await A.sw.evaluate(() => Object.keys(simgeler || {})));
  bak("hata yok", !A.hatalar.length && !B.hatalar.length, [A.hatalar, B.hatalar]);
} finally { await Promise.all([A.b.close(), B.b.close(), kapat()]); srv.close(); sonuc(); }
