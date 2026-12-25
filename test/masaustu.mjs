/* Windows uygulamasını dener: node test/masaustu.mjs <görüntü klasörü>
   Windows'ta gerçek Not Defteri'yle, başka sistemde sahte öndeki programla çalışır (Linux'ta xvfb-run ile). Önce masaustu/ ve sunucu/ içinde npm install. */
import { createRequire } from "node:module"; import { spawn, execSync } from "node:child_process"; import assert from "node:assert/strict"; import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url"; import { sunucuAc } from "./sunucu.mjs";
const r = createRequire(new URL("../masaustu/package.json", import.meta.url)), { _electron } = r("playwright-core"), E = r("../eklenti/ortak/esitle.js");
const cikti = process.argv[2]; if (!cikti) { console.error("görüntü klasörü ver"); process.exit(1); } mkdirSync(cikti, { recursive: true });
const WIN = process.platform === "win32", PROGRAM = "notepad.exe", kok = fileURLToPath(new URL("../masaustu/", import.meta.url)), veri = mkdtempSync(join(tmpdir(), "hf-")), onDosya = join(veri, "onde.json"), sahte = join(veri, "sahte.js");
writeFileSync(sahte, `const fs = require("fs"), f = ${JSON.stringify(onDosya)}, oku = () => JSON.parse(fs.readFileSync(f, "utf8")), yaz = n => fs.writeFileSync(f, JSON.stringify(n));
module.exports = { onde: () => { const o = oku(); return o.program ? { pencere: 7, yol: "C:\\\\" + o.program, x: 0, y: 0, tamEkran: false, program: o.program } : null; }, acikProgramlar: async () => [{ program: "notepad.exe", yol: "C:\\\\notepad.exe", ad: "Not Defteri" }, { program: "steam.exe", yol: "C:\\\\steam.exe", ad: "Steam" }], adBul: async () => "", kucult: () => yaz({ program: "", is: "kucult" }), geriGetir: () => yaz({ program: "notepad.exe", is: "geri" }), kapat: () => yaz({ program: "", is: "kapat" }) };`);
writeFileSync(onDosya, "{}"); execSync("node hazirla.mjs", { cwd: kok });
const uyku = ms => new Promise(g => setTimeout(g, ms)), bekle = async (ad, f, s = 15) => { const t = Date.now(); while (Date.now() - t < s * 1000) { try { if (await f()) { console.log("GEÇTİ", ad); return; } } catch { /* sayfa değişiyor */ } await uyku(200); } throw new Error("KALDI " + ad); };
const { url, kapat } = await sunucuAc(), hatalar = [];
const u = await _electron.launch({ executablePath: r("electron"), args: [...WIN ? [] : ["--no-sandbox"], "."], cwd: kok, env: { ...process.env, HF_VERI: join(veri, "kayit"), ...WIN ? {} : { HF_SAHTE: sahte } } });
u.on("window", p => { p.on("pageerror", e => hatalar.push(String(e))); p.on("console", m => m.type() === "error" && hatalar.push(m.text())); });
let not = null; const ac = () => { if (WIN) not = spawn("notepad.exe", { stdio: "ignore" }); else writeFileSync(onDosya, JSON.stringify({ program: PROGRAM })); };
const engelde = () => u.evaluate(() => hfDeneme.engelAcik()), engelSayfa = () => u.windows().find(p => p.url().includes("engel.html"));
try {
  const s = await u.firstWindow(); await s.getByRole("heading", { name: "Gruplar" }).waitFor(); await s.screenshot({ path: join(cikti, "durum.png") });
  // Başka cihazdaki grup eşitleme koduyla gelir; süresinin çoğu orada harcanmıştır.
  const st = E.yeni(E.kodUret(url), "tarayici", "Zen"), t = Date.now(), K = r("../eklenti/ortak/kurallar.js"), gun = K.donem("gun", t);
  const kayit = { id: st.id, ad: "Zen", tur: "tarayici", t, kullanim: { g: { gun: [gun, 52] } }, izinSayi: {}, kilit: null, ekran: { [gun]: { "youtube.com": 600 } } };
  let a = { siteler: {}, gruplar: [{ id: "g", ad: "Oyun", acik: true, siteler: "x.com", programlar: [], uygulamalar: [], gunler: [0, 1, 2, 3, 4, 5, 6], saatler: "", sinirDk: 1, sinirTur: "gun", bicim: "engelle", mesaj: "Dersini bitir", izinSayi: 1, izinDk: 5 }], bostaSn: 3600 };
  a = await E.tur(st, a, kayit); a = await E.tur(st, a, kayit);
  await s.getByRole("link", { name: "Ayarlar" }).click(); await s.getByRole("link", { name: "Eşitleme" }).click(); await s.getByLabel("Eşitleme kodu").fill(st.kod); await s.getByRole("button", { name: "Bağlan", exact: true }).click(); await s.getByText("Bu cihazı ayır").waitFor(); await s.screenshot({ path: join(cikti, "esitleme.png") }); console.log("GEÇTİ eşitlemeye bağlanır");
  // Program seçimi
  await s.getByRole("link", { name: /Engelleme grupları/ }).click(); await s.locator('details[data-id="g"] summary b').click(); await s.getByRole("button", { name: "Program seç" }).click(); await s.getByLabel("Program dosyasının adı").fill("C:\\Windows\\Notepad.exe"); await s.getByRole("button", { name: "Ekle", exact: true }).click(); await s.waitForTimeout(500); await s.screenshot({ path: join(cikti, "grup.png") });
  assert.deepEqual(await u.evaluate(() => hfDeneme.motor.ayarAl().gruplar.find(g => g.id === "g").programlar), [PROGRAM]); console.log("GEÇTİ program eklenir");
  ac(); await bekle("program öndeyken görülür", async () => await u.evaluate(() => hfDeneme.son()) === PROGRAM);
  assert.equal(await engelde(), false); await bekle("öbür cihazla ortak süre dolunca engellenir", engelde, 20);
  await bekle("engel sayfası yüklenir", () => !!engelSayfa()); const e = engelSayfa(); await e.getByText("süre doldu").waitFor(); await e.getByText("Dersini bitir").waitFor(); await e.screenshot({ path: join(cikti, "engel.png") });
  if (!WIN) await bekle("program küçültülür", () => JSON.parse(readFileSync(onDosya, "utf8")).is === "kucult");
  await e.getByRole("button", { name: /izin al/ }).click(); await bekle("izinle geri açılır", async () => !await engelde()); await uyku(3000); assert.equal(await engelde(), false);
  if (WIN) await bekle("program yeniden önde", async () => await u.evaluate(() => hfDeneme.son()) === PROGRAM);
  // Kilit izni ezer ve eşitlenir.
  await u.evaluate(() => hfDeneme.motor.iste({ islem: "kilitle", dakika: 30, gruplar: ["g"] })); await bekle("kilit izni ezer", engelde);
  await engelSayfa().getByText("Bu grubu sen kilitledin.").waitFor(); await engelSayfa().getByRole("button", { name: "Programı kapat" }).click();
  if (WIN) await bekle("program kapanır", () => not.exitCode !== null); else await bekle("program kapanır", () => JSON.parse(readFileSync(onDosya, "utf8")).is === "kapat");
  await bekle("kullanım ve kilit sunucuya gider", async () => { a = await E.tur(st, a, kayit); const [d] = Object.values(st.digerleri); return d.kilit && d.ekran[gun][PROGRAM] >= 6 && a.gruplar[0].programlar.includes(PROGRAM); }, 20);
  await s.goto(s.url().replace(/kabuk\/.*/, "kabuk/ekran.html")); await s.getByText("En çok kullanılanlar").waitFor(); await s.getByText("youtube.com").waitFor(); await s.screenshot({ path: join(cikti, "ekran.png") });
  assert.deepEqual(hatalar, []); console.log("Windows uygulaması tamam");
} catch (h) { console.error(h, hatalar, await u.evaluate(() => ({ son: hfDeneme.son(), engel: hfDeneme.engelAcik() })).catch(() => null)); await u.windows()[0].screenshot({ path: join(cikti, "hata.png") }).catch(() => {}); throw h; }
finally { if (not && not.exitCode === null) not.kill(); await u.evaluate(({ app }) => app.exit(0)).catch(() => {}); await kapat(); try { rmSync(veri, { recursive: true, force: true, maxRetries: 5 }); } catch { /* geçici */ } }
