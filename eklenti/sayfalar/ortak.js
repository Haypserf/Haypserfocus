"use strict";
const el = (ad, oz = {}, ...cocuk) => {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(oz)) {
    if (v === undefined || v === null) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== "list") e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...cocuk.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return e;
};
/** Liste satırındaki süs simgesi: adın ilk harfi. Ekran okuyucu atlar. */
const harf = ad => el("span", { className: "harf", "aria-hidden": "true" }, ([...ad.trim()][0] || "?").toLocaleUpperCase("tr"));
const iste = (islem, ek = {}) => browser.runtime.sendMessage({ islem, ...ek });
const anahtar = (ad, deger, degisti, { ipucu, kapali, kimlik } = {}) =>
  el("label", { className: "anahtar" },
    el("input", { type: "checkbox", checked: deger, disabled: !!kapali, "data-id": kimlik, onchange: e => degisti(e.target.checked, e.target) }),
    el("span", {}, ad, ipucu ? el("small", {}, ipucu) : null));
const saatYaz = ms => {
  const d = new Date(ms), b = new Date(), s = d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const fark = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(b).setHours(0, 0, 0, 0)) / 864e5);
  return fark === 0 ? s : fark === 1 ? "yarın " + s : d.toLocaleDateString("tr-TR", { weekday: "long" }) + " " + s;
};
const DONEM = { gun: "bugün", saat: "bu saatte", hafta: "bu hafta" };
