/* node test/chrome_site.mjs <görüntü klasörü> [site...] — Chrome'da gerçek sitelerde (girişsiz) her özelliği açıp eşleşenlerin gizlendiğine bakar. */
import { createRequire } from "node:module"; import { ac, bak, uyku, sonuc } from "./chrome.mjs";
const O = createRequire(import.meta.url)("../eklenti/ortak/ozellikler.js");
const [klasor, ...sec] = process.argv.slice(2);
const SAYFA = [["yt", "https://www.youtube.com/watch?v=jNQXAC9IVRw"], ["yt", "https://www.youtube.com/results?search_query=news"], ["kick", "https://kick.com/"], ["kick", "https://kick.com/xqc"], ["tw", "https://www.twitch.tv/"], ["x", "https://x.com/nasa"], ["ig", "https://www.instagram.com/instagram/"], ["tt", "https://www.tiktok.com/explore"], ["tt", "https://www.tiktok.com/foryou"]].filter(x => !sec.length || sec.includes(x[0]));
const t = await ac(); await t.siteler([]);
const say = (s, l) => s.evaluate(l => l.map(([id, g]) => { const e = [...document.querySelectorAll(g.join(","))]; return [id, e.filter(x => x.checkVisibility()).length]; }), l);
try {
  for (const [i, [site, adres]] of SAYFA.entries()) {
    const s = await t.b.newPage(); await s.goto(adres, { waitUntil: "domcontentloaded" }).catch(() => {}); await s.bringToFront(); await uyku(7000);
    await t.siteler([site + "-gri"]); await uyku(500); const tur = await s.evaluate(() => document.documentElement.dataset.okSayfa); await t.siteler([]);
    const l = O.hepsi().filter(o => o.id.startsWith(site + "-") && o.gizle && (!o.sayfa || o.sayfa === tur)).map(o => [o.id, o.gizle]);
    const once = (await say(s, l)).filter(x => x[1]);
    console.log(`\n## ${adres} → ${s.url()} (${tur})`); await s.screenshot({ path: `${klasor}/c-${site}-${i}.png` });
    await t.siteler(once.map(x => x[0])); await uyku(1500);
    const sonra = Object.fromEntries(await say(s, l));
    for (const [id, n] of once) bak(`${id} ${n} → ${sonra[id]}`, sonra[id] === 0);
    console.log("görünür öğesi yok:", l.filter(x => !once.some(o => o[0] === x[0])).map(x => x[0]).join(" "));
    await s.screenshot({ path: `${klasor}/c-${site}-${i}-sonra.png` }); await t.siteler([]); await s.close();
  }
  bak("hata kaydı yok", !t.hatalar.length, t.hatalar);
} finally { await t.b.close(); sonuc(); }
