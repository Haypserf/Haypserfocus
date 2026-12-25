"use strict";
/* Yeni sürüm denetimi (Chrome eklentisi). Yayın dosyası GitHub'dan okunur; istekte kişisel bilgi gönderilmez. */
const Surum = (() => {
  const DOSYA = "https://github.com/Haypserf/Haypserfocus/releases/latest/download/surum.json", SAYFA = "https://github.com/Haypserf/Haypserfocus/releases/latest";
  const coz = s => /^\d+\.\d+\.\d+$/.test(s || "") ? s.split(".").map(Number) : null;
  function buyuk(a, b) { const x = coz(a), y = coz(b); if (!x || !y) return false; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
  async function denetle(simdiki, cek = fetch) {
    const y = await cek(DOSYA, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(15000) });
    if (!y.ok) throw new Error("yanıt " + y.status);
    const { surum } = await y.json();
    return buyuk(surum, simdiki) ? surum : null;
  }
  return { DOSYA, SAYFA, buyuk, denetle };
})();
if (typeof module !== "undefined") module.exports = Surum;
