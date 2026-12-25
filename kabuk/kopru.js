"use strict";
/* Eklenti sayfalarının beklediği "browser" nesnesinin uygulamalardaki karşılığı.
   Kopru: Android'de Kopru.kt, Windows'ta masaustu/onyukleme.js */
let ayarGorulen = Kopru.ayarOku();
globalThis.browser = {
  runtime: { id: "telefon", getURL: y => "../" + y, sendMessage: async m => JSON.parse(await Kopru.iste(JSON.stringify(m))) },
  storage: {
    local: {
      get: async () => { const a = Kopru.ayarOku(); return a ? { ayar: JSON.parse(a) } : {}; },
      set: async ({ ayar }) => { ayarGorulen = JSON.stringify(ayar); Kopru.ayarYaz(ayarGorulen); }
    },
    // Eşitleme ayarı arkada değiştirebilir; açık sayfa eskisini geri yazmasın.
    onChanged: { addListener: f => setInterval(() => { const a = Kopru.ayarOku(); if (a && a !== ayarGorulen) { ayarGorulen = a; f({ ayar: { newValue: JSON.parse(a) } }, "local"); } }, 1000) }
  }
};
