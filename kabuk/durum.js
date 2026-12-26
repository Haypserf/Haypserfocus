"use strict";
/* Uygulamaların açılış sayfası: izin durumu, grupların kullanımı, şimdi kilitle. */
(async () => {
  let onay = false, imza = "", secili = null, dakika = 60;

  const grupDurumu = g => !g.acik && !g.engelli ? "kapalı" : g.engelli ? "engelli" : g.izinBitis ? `izin bitişi ${saatYaz(g.izinBitis)}`
    : g.sinirDk ? `${Kurallar.sure(Math.max(0, g.sinirDk * 60 - g.donemde))} kaldı` : "açık";

  function kilitBolumu(o) {
    const s = el("select", { "aria-label": "Kilitlenecek grup", onchange: e => { secili = e.target.value; } }, o.gruplar.map(g => el("option", { value: g.id, selected: g.id === secili }, g.ad)), el("option", { value: "*", selected: secili === "*" }, "Bütün gruplar"));
    const dk = el("input", { type: "number", min: 1, max: 1440, value: dakika, inputMode: "numeric", "aria-label": "Dakika", oninput: e => { dakika = e.target.value; } });
    const d = el("button", { className: "dugme" }, "Kilitle");
    d.onclick = async () => {
      const n = +dk.value;
      if (!(n >= 1 && n <= 1440)) { dk.focus(); return; }
      if (!onay) { onay = true; d.textContent = "Emin misin?"; d.classList.add("ana"); setTimeout(() => { onay = false; d.textContent = "Kilitle"; d.classList.remove("ana"); }, 4000); return; }
      onay = false;
      await iste("kilitle", { dakika: n, gruplar: s.value === "*" ? o.gruplar.map(g => g.id) : [s.value] });
      ciz(true);
    };
    return el("section", {}, el("h2", {}, "Şimdi kilitle"), s, el("div", { className: "satir", style: "margin-top:10px" }, dk, el("span", { className: "soluk esne" }, "dakika"), d),
      el("p", { className: "soluk kucuk", style: "margin-top:8px" }, "Süre bitmeden geri alınamaz; grup kapalı olsa da engellenir."));
  }

  async function ciz(zorla) {
    const o = await iste("ozet"), v = await iste("surum") || {}, d = JSON.parse(Kopru.durum()), a = await Ayar.oku();
    const im = JSON.stringify([d, v.yeni, v.asama, o.koruma, o.gruplar.map(g => [g.id, g.ad, grupDurumu(g), Kurallar.sure(g.gun)])]);
    // Kilit formunda işlem yapılırken sayfa altından değişmesin.
    if (!zorla && (im === imza || onay || document.activeElement && /^(INPUT|SELECT)$/.test(document.activeElement.tagName))) return;
    imza = im;
    const bos = !a.gruplar.some(g => g.acik && (Kabuk.secili(g).length || g.siteler.trim()));
    const c = [Kabuk.izinBolumu(d),
      v.yeni ? el("section", { className: "uyari" }, el("h2", {}, `Yeni sürüm: ${v.yeni}`), el("p", {}, "Ayarların ve sürelerin korunur."), el("button", { className: "dugme ana", disabled: v.asama === "iniyor", onclick: async e => { e.target.disabled = true; await iste("surumKur"); ciz(true); } }, v.asama === "iniyor" ? "İniyor…" : v.asama === "hazir" ? "Kur ve yeniden başlat" : "Güncelle")) : null,
      o.koruma ? el("section", {}, el("p", {}, o.koruma.neden === "kilit" ? `Kilit açık. Bitiş: ${saatYaz(o.koruma.bitis)}.` : `“${o.koruma.ad}” engeli sürerken ayarlar kilitli. Açılış: ${saatYaz(o.koruma.bitis)}.`)) : null,
      el("section", {}, el("h2", {}, "Gruplar"), bos ? el("p", { className: "soluk" }, "Açık bir grubun yok. Ayarlar'dan uygulama ve site seçip grubu aç ya da başka cihazındaki eşitleme koduyla bağlan.") : null,
        o.gruplar.map(g => el("div", { className: "grup" }, harf(g.ad), el("div", { className: "esne" },
          el("div", { className: "satir" }, el("b", { className: "esne" }, g.ad), el("span", { className: "soluk kucuk sure" }, grupDurumu(g))),
          g.sinirDk && g.acik ? el("div", { className: "cubuk" }, el("i", { style: `width:${Math.min(100, g.donemde / g.sinirDk / .6)}%` })) : null,
          el("p", { className: "soluk kucuk" }, `Bugün ${Kurallar.sure(g.gun)}, bu hafta ${Kurallar.sure(g.hafta)}`))))),
      o.gruplar.length ? kilitBolumu(o) : null];
    document.getElementById("icerik").replaceChildren(...c.filter(Boolean));
  }

  if (!Kopru.ayarOku()) await Ayar.yaz(Ayar.varsayilan());
  await ciz(true);
  setInterval(() => { if (!document.hidden) ciz(); }, 2000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) ciz(); });
})();
