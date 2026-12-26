"use strict";
/* Haypserfocus Windows uygulaması: öndeki programı izler, süreyi sayar, engeli uygular. */
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, dialog, clipboard, screen, powerMonitor, shell } = require("electron");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const YUZ = path.join(__dirname, "yuz"), GIZLI = process.argv.includes("--gizli");
// Yalnız geliştirme: öndeki programı dosyadan okuyan sahte sistem (test/masaustu.mjs).
const SAHTE = !app.isPackaged && process.env.HF_SAHTE;
if (!app.isPackaged && process.env.HF_VERI) app.setPath("userData", process.env.HF_VERI);
app.setAppUserModelId("haypserf.focus");
if (!app.requestSingleInstanceLock()) app.quit(); else app.whenReady().then(basla);

/** Engellenemeyen ve ekran süresine yazılmayan sistem programları */
const DOKUNULMAZ = new Set(["explorer.exe", "taskmgr.exe", "lockapp.exe", "logonui.exe", "searchhost.exe", "searchapp.exe", "startmenuexperiencehost.exe", "shellexperiencehost.exe", "shellhost.exe", "systemsettings.exe", "applicationframehost.exe", "textinputhost.exe", "consent.exe", "haypserfocus.exe", "electron.exe", path.basename(process.execPath).toLowerCase()]);

function basla() {
  const sistem = SAHTE ? require(SAHTE) : process.platform === "win32" ? require("./windows.js") : null;
  if (!sistem) { dialog.showErrorBox("Haypserfocus", "Bu uygulama yalnız Windows'ta çalışır."); app.quit(); return; }
  const dizin = app.getPath("userData"), dosya = ad => path.join(dizin, ad + ".json");
  const depo = {
    oku: ad => { try { return JSON.parse(fs.readFileSync(dosya(ad), "utf8")); } catch { return null; } },
    // Önce yan dosyaya yazılır: yazarken kapanırsa eski kayıt bozulmaz.
    yaz: (ad, n) => { fs.mkdirSync(dizin, { recursive: true }); fs.writeFileSync(dosya(ad) + ".yeni", JSON.stringify(n)); fs.renameSync(dosya(ad) + ".yeni", dosya(ad)); }
  };
  const Kurallar = globalThis.Kurallar = require("./yuz/ortak/kurallar.js"), Ozellikler = globalThis.Ozellikler = require("./yuz/ortak/ozellikler.js"), Esitle = require("./yuz/ortak/esitle.js"), Ayar = require("./yuz/ortak/ayar.js"); void Ozellikler;
  const ilk = !depo.oku("ayar");
  let esitZ = 0, esitSon = 0;
  const esitle = () => { esitSon = Date.now(); return motor.esitle().catch(() => false); };
  const motor = require("./motor.js")({ Kurallar, Ayar, Esitle }, { depo, cihazAd: os.hostname(), degisti: () => { clearTimeout(esitZ); esitZ = setTimeout(esitle, 2000); } });

  /* ---- Pencereler ---- */
  const simge = path.join(YUZ, "simge/simge.png"), web = { preload: path.join(__dirname, "onyukleme.js"), contextIsolation: true, nodeIntegration: false, sandbox: true };
  const koru = p => { p.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: "deny" }; }); p.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) e.preventDefault(); }); p.setMenu(null); return p; };
  let ana = null, cikiyor = false;
  function anaAc(sayfa) {
    if (!ana) {
      ana = koru(new BrowserWindow({ width: 1000, height: 760, minWidth: 420, minHeight: 480, backgroundColor: "#071519", icon: simge, title: "Haypserfocus", show: false, webPreferences: web }));
      ana.once("ready-to-show", () => ana.show()); ana.on("closed", () => { ana = null; });
      ana.loadFile(path.join(YUZ, "kabuk", sayfa || "durum.html"));
      return;
    }
    if (sayfa) ana.loadFile(path.join(YUZ, "kabuk", sayfa));
    ana.show(); ana.focus();
  }
  let engel = null, hedef = null, acilan = 0;
  function engelAc(o, e) {
    hedef = o; acilan = Date.now();
    const alan = screen.getDisplayNearestPoint(process.platform === "win32" && !SAHTE ? screen.screenToDipPoint({ x: o.x + 20, y: o.y + 20 }) : { x: o.x, y: o.y }).bounds;
    if (!engel) {
      engel = koru(new BrowserWindow({ ...alan, frame: false, resizable: false, skipTaskbar: true, show: false, backgroundColor: "#071519", icon: simge, title: "Haypserfocus – Engel", webPreferences: web }));
      engel.setAlwaysOnTop(true, "screen-saver");
      engel.on("close", x => { if (!cikiyor) { x.preventDefault(); engel.hide(); } });
      // Başka programa geçilince engel ekranı kalkar; engelli programa dönülürse yeniden açılır.
      engel.on("blur", () => { if (Date.now() - acilan > 1500) engel.hide(); });
    }
    engel.setBounds(alan);
    engel.loadFile(path.join(YUZ, "platform/engel.html"), { query: { g: e.grup.id, ad: (motor.programlar[o.program] || {}).ad || o.program } }).then(() => { engel.show(); engel.focus(); sistem.kucult(o.pencere); });
  }
  const bildir = metin => { if (Notification.isSupported()) new Notification({ title: "Haypserfocus", body: metin, icon: simge }).show(); };

  /* ---- Saniyelik izleme ---- */
  let son = Date.now(), sonYaz = 0, kilitli = false, sonProgram = "";
  function tani(o) {
    if (motor.programlar[o.program] && motor.programlar[o.program].yol === o.yol) return;
    motor.programTani(o.program, { yol: o.yol });
    sistem.adBul(o.yol).then(ad => { if (ad) motor.programTani(o.program, { ad: ad.slice(0, 80) }); }).catch(() => {});
  }
  function tik() {
    const t = Date.now(), gecen = (t - son) / 1000; son = t;
    const bosta = powerMonitor.getSystemIdleTime() >= motor.ayarAl().bostaSn;
    const o = kilitli ? null : sistem.onde();
    if (o && !DOKUNULMAZ.has(o.program)) {
      sonProgram = o.program; tani(o);
      // 5 sn'den uzun boşluk uyku demektir. Hareketsizken yalnız tam ekran (film, oyun) sayılır.
      if (gecen > 0 && gecen < 5 && (!bosta || o.tamEkran)) for (const u of motor.say(o.program, gecen)) bildir(`“${u.ad}” için ${Kurallar.sure(u.kalan)} kaldı.`);
      const e = motor.engelBul(o.program);
      if (e && !(engel && engel.isVisible() && t - acilan < 1500)) {
        if (e.grup.bicim === "kapat" && e.neden !== "kilit") { sistem.kucult(o.pencere); bildir(`“${e.grup.ad}” şu an kapalı.`); } else engelAc(o, e);
      }
    }
    if (t - sonYaz > 10000) { sonYaz = t; motor.kaydet(); }
    if (t - esitSon > (bosta || kilitli ? 300000 : 30000)) esitle();
  }
  setInterval(() => { try { tik(); } catch (h) { console.error(h); } }, 1000);
  powerMonitor.on("lock-screen", () => { kilitli = true; motor.kaydet(); }); powerMonitor.on("unlock-screen", () => { kilitli = false; }); powerMonitor.on("resume", () => { son = Date.now(); esitle(); });

  /* ---- Sayfaların köprüsü ---- */
  const bizim = e => e.senderFrame && e.senderFrame.url.startsWith("file:");
  let acik = [];
  const tazele = async () => { acik = (await sistem.acikProgramlar()).filter(p => !DOKUNULMAZ.has(p.program)); for (const p of acik) if (!motor.programlar[p.program] || !motor.programlar[p.program].ad) motor.programTani(p.program, { yol: p.yol, ...p.ad && { ad: p.ad.slice(0, 80) } }); };
  tazele(); setInterval(() => { if (ana && ana.isVisible()) tazele(); }, 30000);
  const otomatik = () => app.getLoginItemSettings({ args: ["--gizli"] }).openAtLogin, otomatikYap = d => { if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: d, args: ["--gizli"] }); };
  const es = {
    ayarOku: () => JSON.stringify(motor.ayarAl()), ayarYaz: j => { motor.ayarYaz(JSON.parse(j)); return true; }, durum: () => JSON.stringify({ calisiyor: true, izin: true, otomatik: otomatik() }),
    uygulamalar: () => JSON.stringify(Object.entries(motor.programlar).filter(([p]) => !DOKUNULMAZ.has(p)).map(([paket, b]) => ({ paket, ad: b.ad || paket.replace(/\.exe$/, "") })).sort((a, b) => a.ad.localeCompare(b.ad, "tr"))),
    kopyala: m => { clipboard.writeText(String(m)); return true; }, baslangic: d => { otomatikYap(d === true); menuKur(); return otomatik(); }
  };
  ipcMain.on("es", (e, ad, ...a) => { try { e.returnValue = bizim(e) && Object.hasOwn(es, ad) ? es[ad](...a) : null; } catch (h) { console.error(h); e.returnValue = null; } });
  const bosSn = () => powerMonitor.getSystemIdleTime();
  const guncelle = require("./guncelle.js")({ app, bildir, acik: () => motor.ayarAl().guncelle, bostaMi: () => bosSn() > 600, kurarken: () => { cikiyor = true; motor.kaydet(); if (bosSn() > 600) depo.yaz("sessiz", Date.now()); } });
  ipcMain.handle("iste", async (e, m) => { if (!bizim(e)) return "null"; const i = JSON.parse(m); return JSON.stringify(Object.hasOwn(guncelle, i.islem) ? await guncelle[i.islem]() : await motor.iste(i)); });
  ipcMain.handle("simge", async (e, p) => { const b = bizim(e) && motor.programlar[p]; if (!b || !b.yol) return null; try { const s = await app.getFileIcon(b.yol, { size: "large" }); return s.isEmpty() ? null : s.toDataURL(); } catch { return null; } });
  ipcMain.handle("disaAktar", async (e, m) => { if (!bizim(e)) return; const s = await dialog.showSaveDialog(ana, { defaultPath: "haypserfocus-yedek.json", filters: [{ name: "JSON", extensions: ["json"] }] }); if (!s.canceled) fs.writeFileSync(s.filePath, String(m)); });
  ipcMain.handle("engel", (e, ad) => {
    if (!bizim(e) || !hedef) return;
    const h = hedef; acilan = 0; engel.hide();
    if (ad === "ac") sistem.geriGetir(h.pencere); else if (ad === "kapat") sistem.kapat(h.pencere);
  });

  /* ---- Bildirim alanı ---- */
  const tepsi = new Tray(simge); tepsi.setToolTip("Haypserfocus"); tepsi.on("click", () => anaAc());
  const menuKur = () => tepsi.setContextMenu(Menu.buildFromTemplate([
    { label: "Haypserfocus'u aç", click: () => anaAc() }, { label: "Ekran süresi", click: () => anaAc("ekran.html") }, { type: "separator" },
    { label: "Windows açılınca başlat", type: "checkbox", checked: otomatik(), enabled: app.isPackaged, click: i => otomatikYap(i.checked) },
    // Kilit ya da korunan engel sürerken çıkış kapalıdır.
    { label: "Çık", click: () => { if (motor.koruma()) bildir("Kilit sürerken uygulamadan çıkılamaz."); else { cikiyor = true; app.quit(); } } }
  ]));
  if (ilk) otomatikYap(true);
  menuKur();
  app.on("second-instance", () => anaAc()); app.on("window-all-closed", () => {}); app.on("before-quit", () => { cikiyor = true; motor.kaydet(); });
  // Boştayken kurulan güncelleme uygulamayı yeniden açar; o açılışta pencere gösterilmez.
  const sessiz = depo.oku("sessiz"); if (sessiz) depo.yaz("sessiz", null);
  if (!GIZLI && !(sessiz && Date.now() - sessiz < 600000)) anaAc();
  esitle();
  // Testlerin baktığı uç; paketlenmiş uygulamada yoktur.
  if (!app.isPackaged) globalThis.hfDeneme = { motor, engelAcik: () => !!engel && engel.isVisible(), son: () => sonProgram };
}
