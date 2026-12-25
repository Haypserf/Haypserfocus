/* Eklentiyle ortak dosyaları yuz/ klasörüne toplar; elle düzenlenmez, her derlemede yeniden oluşur. */
import { cpSync, rmSync } from "node:fs";
const k = new URL("../", import.meta.url), y = new URL("./yuz/", import.meta.url), tr = { recursive: true };
rmSync(y, { recursive: true, force: true });
for (const f of ["kurallar", "ozellikler", "ayar", "esitle"]) cpSync(new URL(`eklenti/ortak/${f}.js`, k), new URL(`ortak/${f}.js`, y), tr);
for (const f of ["stil.css", "ayarlar.css", "ayarlar.js", "ortak.js", "ekran.js", "ekran.css"]) cpSync(new URL("eklenti/sayfalar/" + f, k), new URL("sayfalar/" + f, y), tr);
cpSync(new URL("eklenti/simge/simge.svg", k), new URL("simge/simge.svg", y), tr); cpSync(new URL("masaustu/simge.png", k), new URL("simge/simge.png", y), tr);
cpSync(new URL("kabuk", k), new URL("kabuk", y), tr); cpSync(new URL("platform", import.meta.url), new URL("platform", y), tr);
