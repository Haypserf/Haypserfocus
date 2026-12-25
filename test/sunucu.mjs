/* Eşitleme sunucusunu bu bilgisayarda geçici kayıtla açar (wrangler dev, yayımlamaz). */
import { spawn } from "node:child_process"; import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url"; import { createServer } from "node:net";
const bosPort = () => new Promise(g => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => g(port)); }); });
export async function sunucuAc() {
  const port = await bosPort(), ic = await bosPort(), kayit = mkdtempSync(join(tmpdir(), "kasa-")), url = `http://127.0.0.1:${port}`, kok = fileURLToPath(new URL("../sunucu/", import.meta.url));
  const p = spawn(process.execPath, [join(kok, "node_modules/wrangler/bin/wrangler.js"), "dev", "--ip", "127.0.0.1", "--port", port, "--inspector-port", ic, "--persist-to", kayit, "--log-level", "error"], { cwd: kok, env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" }, stdio: ["ignore", "pipe", "pipe"] });
  let cikti = ""; p.stdout.on("data", d => { cikti += d; }); p.stderr.on("data", d => { cikti += d; });
  const kapat = async () => { if (p.exitCode === null) { const bitti = new Promise(g => p.on("exit", g)); if (process.platform === "win32") spawn("taskkill", ["/pid", String(p.pid), "/t", "/f"]); else p.kill("SIGTERM"); await bitti; } try { rmSync(kayit, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* geçici klasör; Windows dosyayı bir süre bırakmayabilir */ } };
  for (let i = 0; i < 150; i++) {
    try { if ((await (await fetch(url)).json()).haypserfocus) return { url, kapat }; } catch { /* daha açılmadı */ }
    if (p.exitCode !== null) break;
    await new Promise(g => setTimeout(g, 200));
  }
  await kapat(); throw new Error("sunucu açılmadı: " + cikti);
}
