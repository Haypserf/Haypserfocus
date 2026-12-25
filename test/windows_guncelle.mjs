/* Yalnız GitHub Actions'ta: kurulu Haypserfocus'u yerel sunucudaki 99.0.0 sürümüne güncelletir.
   node test/windows_guncelle.mjs <99.0.0 dosyalarının klasörü> */
import { createRequire } from "node:module"; import { spawn, execSync } from "node:child_process"; import { createServer } from "node:http"; import { createReadStream, statSync, writeFileSync } from "node:fs"; import { join, basename } from "node:path";
if (!process.env.CI) { console.error("bu test kurulu uygulamayı değiştirir; yalnız CI'da çalışır"); process.exit(1); }
const { chromium } = createRequire(new URL("../masaustu/package.json", import.meta.url))("playwright-core"), kok = process.argv[2], dizin = join(process.env.LOCALAPPDATA, "Programs", "haypserfocus"), exe = join(dizin, "Haypserfocus.exe"), uyku = ms => new Promise(g => setTimeout(g, ms));
const srv = createServer((q, y) => { const f = join(kok, basename(new URL(q.url, "http://a").pathname)); let b; try { b = statSync(f).size; } catch { y.statusCode = 404; return y.end(); } const m = /bytes=(\d+)-(\d+)?$/.exec(q.headers.range || ""); if (m) { const s = +m[1], e = m[2] ? +m[2] : b - 1; y.writeHead(206, { "content-range": `bytes ${s}-${e}/${b}`, "content-length": e - s + 1 }); createReadStream(f, { start: s, end: e }).pipe(y); } else { y.writeHead(200, { "content-length": b }); createReadStream(f).pipe(y); } });
await new Promise(g => srv.listen(0, "127.0.0.1", g));
writeFileSync(join(dizin, "resources", "app-update.yml"), `provider: generic\nurl: http://127.0.0.1:${srv.address().port}\nupdaterCacheDirName: haypserfocus-updater\n`);
const surum = () => execSync(`powershell -NoProfile -Command "(Get-Item '${exe}').VersionInfo.ProductVersion"`).toString().trim(), once = surum(); console.log("kurulu", once);
spawn(exe, ["--remote-debugging-port=9333"], { detached: true, stdio: "ignore" }).unref();
let b; for (let i = 0; i < 40 && !b; i++) { await uyku(500); b = await chromium.connectOverCDP("http://127.0.0.1:9333").catch(() => null); }
let s; for (let i = 0; i < 40 && !s; i++) { await uyku(500); s = b.contexts()[0].pages().find(p => p.url().includes("durum.html")); }
const iste = islem => s.evaluate(async i => JSON.parse(await Kopru.iste(JSON.stringify({ islem: i }))), islem);
await iste("surumDenetle"); let d; for (let i = 0; i < 90; i++) { d = await iste("surum"); if (d.asama === "hazir" || d.hata) break; await uyku(1000); } console.log(d);
if (d.asama !== "hazir" || d.yeni !== "99.0.0") throw new Error("güncelleme inmedi");
await s.getByRole("button", { name: "Kur ve yeniden başlat" }).click();
for (let i = 0; i < 60; i++) { await uyku(2000); let v = ""; try { v = surum(); } catch { /* dosya değişiyor */ } if (v.startsWith("99.0.0") && execSync('tasklist /FI "IMAGENAME eq Haypserfocus.exe"').toString().includes("Haypserfocus.exe")) { console.log("GEÇTİ güncellendi ve yeniden açıldı:", v); process.exit(0); } }
throw new Error("KALDI güncelleme kurulmadı: " + surum());
