/* Kurulu Chrome'u geçici bir profille görünmez açar, paket/chrome uzantısını yükler. Asıl profile dokunmaz. */
import puppeteer from "puppeteer-core"; import { fileURLToPath } from "node:url";
export const uyku = ms => new Promise(r => setTimeout(r, ms));
export async function ac(arg = []) {
  const b = await puppeteer.launch({ channel: "chrome", headless: true, pipe: true, enableExtensions: true, defaultViewport: { width: 1500, height: 950 },
    args: ["--mute-audio", "--lang=tr", "--no-first-run", ...arg] });
  const { id } = await b.installExtension(fileURLToPath(new URL("../paket/chrome", import.meta.url)));
  const sw = await (await b.waitForTarget(t => t.type() === "service_worker" && t.url().includes(id))).worker();
  await uyku(800);
  const KOK = `chrome-extension://${id}/`, hatalar = [];
  sw.on("console", m => { if (m.type() === "error") hatalar.push("sw: " + m.text()); }); sw.on("error", e => hatalar.push("sw: " + e.message));
  const depo = () => sw.evaluate(async () => (await chrome.storage.local.get("ayar")).ayar);
  const ayarla = ek => sw.evaluate(async e => { const { ayar } = await chrome.storage.local.get("ayar"); await chrome.storage.local.set({ ayar: { ...ayar, ...e } }); }, ek);
  const siteler = ids => ayarla({ siteler: Object.fromEntries(ids.map(i => [i, true])) });
  return { b, id, sw, KOK, hatalar, depo, ayarla, siteler };
}
let kalan = 0;
export const bak = (ad, k, ek) => { if (!k) { kalan++; process.exitCode = 1; } console.log(k ? "GEÇTİ" : "KALDI", ad, k ? "" : JSON.stringify(ek)); };
export const sonuc = () => console.log("KALAN HATA", kalan);
export async function bekle(f, s = 5) { const t = Date.now(); while (Date.now() - t < s * 1000) { try { const r = await f(); if (r) return r; } catch {} await uyku(150); } return false; }
