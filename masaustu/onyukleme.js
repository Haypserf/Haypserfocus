"use strict";
/* Sayfaların Kopru nesnesi (kabuk/kopru.js). Sayfalar yalnız bu işlevlere erişir, Node'a erişemez. */
const { contextBridge, ipcRenderer: r } = require("electron");
const es = ad => (...a) => r.sendSync("es", ad, ...a);
contextBridge.exposeInMainWorld("Kopru", {
  iste: m => r.invoke("iste", m), ayarOku: es("ayarOku"), ayarYaz: es("ayarYaz"), durum: es("durum"), uygulamalar: es("uygulamalar"),
  simge: p => r.invoke("simge", p), disaAktar: m => r.invoke("disaAktar", m), kopyala: es("kopyala"), engel: ad => r.invoke("engel", ad), baslangic: es("baslangic")
});
