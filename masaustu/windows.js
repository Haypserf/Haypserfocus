"use strict";
/* Windows çağrıları: öndeki program, küçültme, geri getirme, kapatma. Yalnız Windows'ta yüklenir. */
const koffi = require("koffi"), path = require("node:path"), { execFile } = require("node:child_process");
const u = koffi.load("user32.dll"), k = koffi.load("kernel32.dll");
const on = u.func("intptr_t __stdcall GetForegroundWindow()"), pidAl = u.func("uint32_t __stdcall GetWindowThreadProcessId(intptr_t h, _Out_ uint32_t *pid)");
const cocuk = u.func("intptr_t __stdcall FindWindowExW(intptr_t ana, intptr_t sonra, const char16_t *sinif, const char16_t *ad)");
const goster = u.func("bool __stdcall ShowWindowAsync(intptr_t h, int n)"), oneAl = u.func("bool __stdcall SetForegroundWindow(intptr_t h)"), gonder = u.func("bool __stdcall PostMessageW(intptr_t h, uint32_t m, uintptr_t w, intptr_t l)");
const dikdortgen = u.func("bool __stdcall GetWindowRect(intptr_t h, void *r)"), ekranBul = u.func("intptr_t __stdcall MonitorFromWindow(intptr_t h, uint32_t b)"), ekranBilgi = u.func("bool __stdcall GetMonitorInfoW(intptr_t m, void *b)"), simgede = u.func("bool __stdcall IsIconic(intptr_t h)");
const ac = k.func("intptr_t __stdcall OpenProcess(uint32_t hak, bool miras, uint32_t pid)"), kapa = k.func("bool __stdcall CloseHandle(intptr_t h)"), adAl = k.func("bool __stdcall QueryFullProcessImageNameW(intptr_t p, uint32_t b, void *ad, _Inout_ uint32_t *n)");

function pid(h) { const p = [0]; pidAl(h, p); return p[0]; }
function yol(p) {
  const s = ac(0x1000, false, p);   // PROCESS_QUERY_LIMITED_INFORMATION
  if (!s) return null;
  try { const b = Buffer.alloc(2048), n = [1024]; return adAl(s, 0, b, n) ? b.toString("utf16le", 0, n[0] * 2) : null; } finally { kapa(s); }
}
/** Öndeki pencere: {pencere, program: "steam.exe", yol, tamEkran} */
function onde() {
  const h = on();
  if (!h) return null;
  let y = yol(pid(h));
  // Mağaza uygulamaları ortak bir çerçevede açılır; asıl program içindeki penceredir.
  if (y && /\\applicationframehost\.exe$/i.test(y)) { const c = cocuk(h, 0, "Windows.UI.Core.CoreWindow", null); if (c) y = yol(pid(c)) || y; }
  if (!y) return null;
  const r = Buffer.alloc(16), m = Buffer.alloc(40); m.writeUInt32LE(40);
  const tamEkran = dikdortgen(h, r) && ekranBilgi(ekranBul(h, 2), m) && r.readInt32LE(0) <= m.readInt32LE(4) && r.readInt32LE(4) <= m.readInt32LE(8) && r.readInt32LE(8) >= m.readInt32LE(12) && r.readInt32LE(12) >= m.readInt32LE(16);
  return { pencere: h, program: path.win32.basename(y).toLowerCase(), yol: y, tamEkran, x: r.readInt32LE(0), y: r.readInt32LE(4) };
}
const ps = (komut, ortam = {}) => new Promise(g => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8;" + komut], { windowsHide: true, timeout: 20000, maxBuffer: 4e6, env: { ...process.env, ...ortam } }, (h, c) => g(h ? "" : c.trim())));
/** Penceresi açık programlar: [{program, yol, ad}] */
async function acikProgramlar() {
  try {
    const l = JSON.parse(await ps("ConvertTo-Json -Compress @(Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Path } | Select-Object Path, Description)"));
    return l.map(p => ({ program: path.win32.basename(p.Path).toLowerCase(), yol: p.Path, ad: p.Description || "" }));
  } catch { return []; }
}
const adBul = y => ps("(Get-Item -LiteralPath $env:HF_YOL).VersionInfo.FileDescription", { HF_YOL: y });
module.exports = { onde, acikProgramlar, adBul, kucult: h => goster(h, 6), geriGetir: h => { goster(h, 9); oneAl(h); }, kapat: h => gonder(h, 0x10, 0, 0), kucuk: h => simgede(h) };
