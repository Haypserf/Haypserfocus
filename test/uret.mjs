import { createRequire } from "node:module"; import { writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const O = createRequire(import.meta.url)("../eklenti/ortak/ozellikler.js");
writeFileSync(fileURLToPath(new URL("../eklenti/icerik/gizle.css", import.meta.url)), O.cssUret());
console.log(O.hepsi().length, "özellik,", O.siteler.length, "site");
