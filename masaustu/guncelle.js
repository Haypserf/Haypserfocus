"use strict";
/* Windows güncellemesi: GitHub'daki son yayını indirir (electron-updater), düğmeyle ya da bilgisayar boştayken kurar. */
module.exports = function guncelleKur({ app, bildir, acik, bostaMi, kurarken }) {
  const d = { surum: app.getVersion(), yeni: null, asama: "", yuzde: 0, hata: "", yontem: "kur" }; let son = 0, g = null;
  if (app.isPackaged) {
    g = require("electron-updater").autoUpdater; g.autoDownload = true; g.autoInstallOnAppQuit = true;
    g.on("update-available", b => { d.yeni = b.version; d.asama = "iniyor"; d.hata = ""; });
    g.on("update-not-available", () => { d.yeni = null; d.asama = ""; });
    g.on("download-progress", p => { d.yuzde = Math.round(p.percent); });
    g.on("update-downloaded", b => { d.yeni = b.version; d.asama = "hazir"; bildir(`${b.version} sürümü hazır. Bilgisayar boştayken kurulur; istersen uygulamadan hemen kur.`); });
    g.on("error", () => { if (d.asama !== "hazir") d.asama = ""; d.hata = "Güncelleme denetlenemedi ya da indirilemedi."; });
  }
  const denetle = async () => { son = Date.now(); d.hata = ""; if (g && d.asama !== "iniyor" && d.asama !== "hazir") await g.checkForUpdates().catch(() => {}); return d; };
  const kur = () => { if (g && d.asama === "hazir") { kurarken(); setImmediate(() => g.quitAndInstall(true, true)); } return d; };
  setInterval(() => { if (acik() && Date.now() - son > 12 * 36e5) denetle(); if (acik() && d.asama === "hazir" && bostaMi()) kur(); }, 60000);
  setTimeout(() => { if (acik()) denetle(); }, 20000);
  return { surum: () => d, surumDenetle: denetle, surumKur: async () => d.asama === "hazir" ? kur() : denetle() };
};
