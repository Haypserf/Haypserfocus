/* eklenti/simge/simge.svg'den PNG boyutlarını üretir (Chrome SVG simge kabul etmez). */
import puppeteer from "puppeteer-core"; import { readFileSync } from "node:fs";
const b = await puppeteer.launch({ channel: "chrome", headless: true }), s = await b.newPage(), svg = readFileSync("eklenti/simge/simge.svg", "utf8");
for (const n of [16, 32, 48, 128, 256]) {
  await s.setViewport({ width: n, height: n });
  await s.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);
  await s.screenshot({ path: n === 256 ? "masaustu/simge.png" : `eklenti/simge/${n}.png`, omitBackground: true });
}
await b.close();
