/* Chrome'da engelleme biçimleri, ayar sayfasında kayıt, açılır pencere, service worker'ın açık kalması. */
import http from "node:http"; import { ac, bak, bekle, uyku, sonuc } from "./chrome.mjs";
const srv = http.createServer((q, y) => { y.setHeader("Content-Type", "text/html; charset=utf-8"); y.end("<title>site</title><h1 class=oneri>site</h1>"); });
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const P = srv.address().port, u = (h, p = "/") => `http://${h}.test:${P}${p}`;
const { b, sw, KOK, hatalar, depo, ayarla } = await ac(["--host-resolver-rules=MAP *.test 127.0.0.1", "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"]);
const g = (id, k = {}) => ({ id, ad: id, acik: true, siteler: id + ".test", gunler: [0, 1, 2, 3, 4, 5, 6], ...k });
const s = await b.newPage(); s.on("pageerror", e => hatalar.push("sayfa: " + e.message));
const git = a => s.goto(a, { waitUntil: "domcontentloaded" }).catch(() => {});
const engelde = () => bekle(() => s.url().startsWith(KOK + "sayfalar/engel.html"));
const metin = () => s.evaluate(() => document.body.innerText);
try {
  bak("ad Haypserfocus", await sw.evaluate(() => chrome.runtime.getManifest().name) === "Haypserfocus");
  await ayarla({ gruplar: [g("engelli", { mesaj: "Derse dön <b>x</b>" }), g("bekle", { bicim: "beklet", bekleSn: 2, izinDk: 1 }), g("sure", { sinirDk: .1 }), g("izin", { izinSayi: 1, izinDk: 1 }), g("kapat", { bicim: "kapat" }), g("yon", { bicim: "yonlendir", yonAdres: u("hedef") }), g("spa", { siteler: "spa.test/yasak" })], ozelCss: "serbest.test ## .oneri", bostaSn: 600 });
  await uyku(300);
  await git(u("serbest")); bak("engelsiz site açılır", s.url() === u("serbest"), s.url());
  bak("kendi gizleme kuralı", await bekle(() => s.evaluate(() => getComputedStyle(document.querySelector(".oneri")).display === "none")));
  await git(u("engelli", "/a?b=1&c=2")); bak("engel sayfası", await engelde(), s.url()); await uyku(500);
  let t = await metin(); bak("engel metni", t.includes("şu an kapalı") && t.includes("<b>x</b>") && t.includes("b=1&c=2"), t);
  await git(u("yon")); bak("yönlendirme", await bekle(() => s.url() === u("hedef")), s.url());
  await git(u("spa")); await s.evaluate(() => history.pushState({}, "", "/yasak/1")); bak("sayfa içi geçişte engel", await engelde(), s.url());
  await git(u("bekle")); await engelde(); await uyku(400); t = await metin(); bak("bekletme sayacı", t.includes("Biraz bekle"), t);
  bak("bekleme erken bitirilemez", await s.evaluate(() => browser.runtime.sendMessage({ islem: "bekleBitti", grup: "bekle" })) === false);
  bak("beklet düğmesi", await bekle(() => s.evaluate(() => { const d = document.querySelector(".dugme.ana"); d?.click(); return !!d; }))); bak("bekleyince açılır", await bekle(() => s.url() === u("bekle")), s.url());
  await git(u("izin")); await engelde(); await uyku(400);
  await s.evaluate(() => [...document.querySelectorAll("button")].find(x => x.textContent.includes("izin al"))?.click()); bak("izinle açılır", await bekle(() => s.url() === u("izin")), s.url());
  await s.bringToFront(); await git(u("sure")); bak("süre dolmadan açık", s.url() === u("sure"), s.url()); bak("süre dolunca engel (6 sn)", await bekle(() => s.url().startsWith(KOK), 14), await sw.evaluate(async () => [durum.kullanim, bosta, (await chrome.windows.getLastFocused()).focused]));
  const y = await b.newPage(); y.goto(u("kapat")).catch(() => {}); bak("sekme kapatma", await bekle(() => y.isClosed()));

  // Ayar sayfası: gerçek tıklama ve tuşlarla art arda kayıt
  await ayarla({ gruplar: [g("ornek", { siteler: "", acik: false })], siteler: { "yt-shorts": true, "ig-sag": true, "kick-ana": true } });
  await git(KOK + "sayfalar/ayarlar.html#gruplar"); await uyku(700); const D = "details[data-id=ornek]";
  await s.click(D + " summary b"); await uyku(300);
  const yaz = async (sec, m) => { await s.click(sec, { count: 3 }); await s.keyboard.type(m, { delay: 20 }); };
  await yaz(D + ' input[maxlength="80"]', "Deneme"); await uyku(700);
  bak("kayıttan sonra odak alanda kalır", await s.evaluate(() => document.activeElement?.maxLength === 80));
  await s.keyboard.type("2"); await uyku(600);
  await yaz(D + " textarea", "deneme.test"); await uyku(600); await s.click(D + " .gunler label:last-child"); await uyku(500); await s.click(D + " summary .anahtar input"); await uyku(700);
  const k = (await depo()).gruplar[0]; bak("art arda değişiklikler kaydolur", k.ad === "Deneme2" && k.siteler === "deneme.test" && k.acik && !k.gunler.includes(0), k);
  await s.click(D + " .gunler label:last-child"); await uyku(500);
  await git(u("deneme")); bak("kayıttan sonra engeller", await engelde(), s.url());
  await git(KOK + "sayfalar/ayarlar.html#site-ig"); await uyku(500); await s.click('input[data-id="ig-ana"]'); await uyku(600); bak("site özelliği kaydolur", (await depo()).siteler["ig-ana"] === true);

  // Kayıt beklerken dışarıdan (eşitlemeden) gelen grup silinmez; sayfa o sırada kapatılsa da.
  const yarisYap = (x, ad, dis) => x.evaluate(async (ad, dis) => {
    const i = document.querySelector('details[data-id=ornek] input[maxlength="80"]'); i.value = ad; i.dispatchEvent(new Event("input", { bubbles: true }));
    const { ayar } = await chrome.storage.local.get("ayar"); await chrome.storage.local.set({ ayar: { ...ayar, gruplar: [...ayar.gruplar, { id: dis, ad: dis, siteler: dis + ".test" }] } });
  }, ad, dis);
  const adlar = async () => (await depo()).gruplar.map(g => g.ad);
  await git(KOK + "sayfalar/ayarlar.html#gruplar"); await uyku(700); await yarisYap(s, "Yaris", "dis1"); await uyku(900);
  let l = await adlar(); bak("bekleyen kayıt dışarıdan geleni silmez", l.join() === "Yaris,dis1", l);
  l = await s.evaluate(() => [...document.querySelectorAll("details.grup summary b")].map(x => x.textContent)); bak("ikisi de sayfada", l.join() === "Yaris,dis1", l);
  const k2 = await b.newPage(); k2.on("pageerror", e => hatalar.push("sayfa: " + e.message)); await k2.goto(KOK + "sayfalar/ayarlar.html#gruplar"); await uyku(700);
  await yarisYap(k2, "Kapanirken", "dis2"); await k2.close(); await uyku(900);
  l = await adlar(); bak("kapanan sayfada ikisi de kalır", l.join() === "Kapanirken,dis1,dis2", l);

  const ilk = async () => (await depo()).gruplar[0];
  const adYaz = ad => { const i = document.querySelector('details[data-id=ornek] input[maxlength="80"]'); i.value = ad; i.dispatchEvent(new Event("input", { bubbles: true })); };
  // Sayfanın kaydı arka planın yazımıyla çakışır: iki tarafın değişikliği de kalır.
  await git(KOK + "sayfalar/ayarlar.html#gruplar"); await uyku(700); const kayip = [];
  for (let i = 0; i < 40; i++) {
    await s.evaluate(adYaz, "Tur" + i);
    await s.evaluate(async i => {
      const bek = n => new Promise(r => setTimeout(r, n));
      await Promise.all([bek(i % 5).then(() => kaydetSimdi()), bek(i * 3 % 7).then(() => iste("gruba", { grup: "ornek", satir: `tur${i}.test` }))]);
    }, i);
    await uyku(80); const x = await ilk(); if (x.ad !== "Tur" + i || !x.siteler.split("\n").includes(`tur${i}.test`)) kayip.push(i);
  }
  bak("sayfa ile arka plan birbirini ezmez (40 tur)", !kayip.length, kayip);
  // Okuma sürerken pagehide yazarsa ve sayfa yaşarsa, süren kayıt düzenlemeyi geri almaz.
  await git("about:blank"); await git(KOK + "sayfalar/ayarlar.html#gruplar"); await uyku(700);
  await s.evaluate(() => { const D = chrome.storage.local, asil = D.get.bind(D); globalThis.hizli = () => { D.get = asil; }; D.get = async k => { const v = await asil(k); await new Promise(r => setTimeout(r, 300)); return v; }; });
  await s.evaluate(adYaz, "Devam"); await uyku(400); await s.evaluate(() => window.dispatchEvent(new Event("pagehide"))); await uyku(900); await s.evaluate(() => hizli());
  bak("pagehide sonrası süren kayıt geri almaz", (await ilk()).ad === "Devam", (await ilk()).ad);
  // Yazılamayan düzenleme, dışarıdan değişiklik gelince silinmez; yeniden denenir.
  await s.evaluate(() => { const D = chrome.storage.local, asil = D.set.bind(D); globalThis.saglam = () => { D.set = asil; }; D.set = async () => { throw new Error("dolu"); }; });
  await s.evaluate(adYaz, "Yazilamadi"); await uyku(600); await s.evaluate(() => saglam());
  await ayarla({ gruplar: [...(await depo()).gruplar, { id: "dis3", ad: "dis3", siteler: "dis3.test" }] }); await uyku(900);
  l = await adlar(); bak("yazılamayan düzenleme sonra kaydolur", l[0] === "Yazilamadi" && l.includes("dis3"), l);
  l = await s.evaluate(() => [...document.querySelectorAll("details.grup summary b")].map(x => x.textContent)); bak("yazılamayan düzenleme sayfada kalır", l[0] === "Yazilamadi" && l.includes("dis3"), l);

  await git(KOK + "sayfalar/pencere.html"); await uyku(600); t = await metin(); bak("açılır pencere çizilir", t.includes("Haypserfocus") && t.includes("Şimdi kilitle"), t);
  // Zamanlama dışında gizleme durur; pencere ve ayar sayfası nedeni söyler
  const saat = d => String(new Date(Date.now() + d * 36e5).getHours()).padStart(2, "0") + ":00";
  await ayarla({ zaman: { acik: true, gunler: [0, 1, 2, 3, 4, 5, 6], saatler: `${saat(2)}-${saat(4)}`, gucIzin: false } });
  await git(KOK + "sayfalar/pencere.html"); await uyku(500); t = await metin(); bak("pencere zamanlamayı açıklar", t.includes("Gizleme şu an kapalı: zamanlama") && t.includes(saat(2)), t);
  await git(KOK + "sayfalar/ayarlar.html#site-kick"); await uyku(500); t = await metin(); bak("ayar sayfası zamanlamayı açıklar", t.includes("Gizleme şu an kapalı: zamanlama"), t); if (process.argv[2]) await s.screenshot({ path: process.argv[2] + "/zaman.png" });
  await ayarla({ zaman: { acik: false, gunler: [0, 1, 2, 3, 4, 5, 6], saatler: "09:00-22:00", gucIzin: false } });
  await git(KOK + "sayfalar/pencere.html"); await uyku(500); t = await metin(); bak("zamanlama kapanınca uyarı kalkar", !t.includes("Gizleme"+" şu an kapalı"), t);
  bak("bildirim simgesi yüklenir", await sw.evaluate(() => chrome.notifications.create("d", { type: "basic", iconUrl: chrome.runtime.getURL("simge/128.png"), title: "a", message: "b" }).then(i => i === "d", e => String(e))) === true);
  await git("about:blank"); await sw.evaluate(() => { globalThis.isaretli = 1; });
  if (!process.argv.includes("kisa")) { await uyku(45000); bak("service worker 45 sn sonra açık", await Promise.race([sw.evaluate(() => globalThis.isaretli === 1), uyku(3000).then(() => false)]).catch(() => false)); }
  bak("hata kaydı yok", !hatalar.length, hatalar);
} finally { await b.close(); srv.close(); sonuc(); }
