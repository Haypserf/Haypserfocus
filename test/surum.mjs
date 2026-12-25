/* Bütün parçaların sürümünü birlikte yükseltir: node test/surum.mjs 1.4.0. Android sürümü eklenti/manifest.json'dan okur. */
import { readFileSync, writeFileSync } from "node:fs";
const s = process.argv[2]; if (!/^\d+\.\d{1,2}\.\d{1,2}$/.test(s || "")) { console.error("sürüm ver: 1.4.0"); process.exit(1); }
const yaz = (yol, f) => { const u = new URL("../" + yol, import.meta.url), n = JSON.parse(readFileSync(u, "utf8")); f(n); writeFileSync(u, JSON.stringify(n, null, 2) + "\n"); };
yaz("eklenti/manifest.json", n => { n.version = s; }); yaz("masaustu/package.json", n => { n.version = s; }); yaz("masaustu/package-lock.json", n => { n.version = n.packages[""].version = s; });
console.log("sürüm", s);
