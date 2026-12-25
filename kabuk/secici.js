"use strict";
/* Ayar sayfasındaki uygulama/program seçici. o: {alan: gruptaki liste, baslik, tekil, siteEs: {site: [kimlik]}, elle: yazarak ekleme} */
function seciciKur({ alan, baslik, tekil, siteEs, elle }) {
  let liste = null;
  const uygulamalar = () => liste || (liste = JSON.parse(Kopru.uygulamalar()), setTimeout(() => { liste = null; }, 5000), liste);
  const adi = p => (uygulamalar().find(u => u.paket === p) || { ad: p }).ad;

  const simge = async p => el("img", { className: "simge", src: await Kopru.simge(p) || "../simge/simge.svg", alt: "" });
  /** Simgeler ancak satır görününce okunur; uzun listede bekletmesin. */
  const tembel = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { tembel.unobserve(x.target); simge(x.target.dataset.paket).then(s => x.target.replaceWith(s)); } });

  /** Gruptaki sitelerin bu cihazda kurulu ama gruba eklenmemiş uygulamaları. */
  function eksikler(g) {
    const kurulu = new Set(uygulamalar().map(u => u.paket));
    const siteler = g.siteler.split("\n").map(s => s.replace(/\s+#.*$/, "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, ""));
    return [...new Set(siteler.flatMap(s => Object.hasOwn(siteEs, s) ? siteEs[s] : []))].filter(p => kurulu.has(p) && !g[alan].includes(p));
  }

  function elleAlan(g, sonra) {
    const i = el("input", { type: "text", placeholder: elle.ornek, "aria-label": elle.ad, spellcheck: false });
    return el("div", { className: "satir", style: "margin-top:12px" }, i, el("button", { className: "dugme", onclick: () => { const p = elle.coz(i.value); if (!p) { i.focus(); return; } if (!g[alan].includes(p)) g[alan] = [...g[alan], p]; sonra(); } }, "Ekle"));
  }
  function uygulamaAlani(g, degisti) {
    const kok = el("div", { className: "alan uygulamalar" });
    let ara = "", acik = false;
    const ciz = () => {
      const oneri = eksikler(g);
      const govde = el("div", { className: "liste" });
      const doldur = () => {
        const q = Kurallar.duz(ara.trim());
        const l = [...uygulamalar(), ...g[alan].filter(p => !uygulamalar().some(u => u.paket === p)).map(p => ({ paket: p, ad: adi(p) }))].filter(u => !q || Kurallar.duz(u.ad).includes(q)).sort((x, y) => g[alan].includes(y.paket) - g[alan].includes(x.paket));
        govde.replaceChildren(...l.map(u => {
          const s = el("span", { className: "simge", "data-paket": u.paket });
          const k = el("label", { className: "uygulama" }, s, el("span", { className: "esne" }, u.ad), el("input", { type: "checkbox", checked: g[alan].includes(u.paket), onchange: e => {
            g[alan] = e.target.checked ? [...g[alan], u.paket] : g[alan].filter(p => p !== u.paket);
            ozet.textContent = metin(); degisti();
          } }));
          tembel.observe(s);
          return k;
        }));
        if (!l.length) govde.append(el("p", { className: "soluk" }, `Eşleşen ${tekil.toLocaleLowerCase("tr")} yok.`));
      };
      const metin = () => g[alan].length ? g[alan].map(adi).join(", ") : `${tekil} seçilmedi.`;
      const ozet = el("p", { className: "soluk" }, metin());
      kok.replaceChildren(el("div", { className: "ad" }, baslik), ozet,
        el("div", { className: "satir sar" },
          el("button", { className: "dugme", "aria-expanded": String(acik), onclick: () => { acik = !acik; ara = ""; ciz(); } }, acik ? "Listeyi kapat" : `${tekil} seç`),
          oneri.length ? el("button", { className: "dugme sade", onclick: () => { g[alan] = [...g[alan], ...oneri]; degisti(); ciz(); } }, `Ekle: ${oneri.map(adi).join(", ")}`) : null),
        ...(acik && elle ? [elleAlan(g, () => { degisti(); ciz(); })] : []),
        ...(acik ? [el("input", { type: "search", placeholder: `${tekil} ara`, "aria-label": `${tekil} ara`, oninput: e => { ara = e.target.value; doldur(); } }), govde] : []));
      if (acik) doldur();
    };
    ciz();
    return kok;
  }

  /** Başka cihazın yedeğinde bu cihazın listesi boş olabilir; aynı grupta seçilmiş olanlar silinmesin. */
  function yedekBirlestir(yeni, eski) {
    return { ...yeni, gruplar: yeni.gruplar.map(g => {
      const e = g && eski.gruplar.find(x => x.id === g.id);
      return e && !(g[alan] && g[alan].length) ? { ...g, [alan]: e[alan] } : g;
    }) };
  }
  return { uygulamaAlani, yedekBirlestir, secili: g => g[alan], disaAktar: metin => Kopru.disaAktar(metin), kopyala: metin => Kopru.kopyala(metin) };
}
