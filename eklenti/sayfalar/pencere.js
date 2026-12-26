"use strict";
const $ = id => document.getElementById(id);
const ayarAc = yer => { browser.tabs.create({ url: browser.runtime.getURL("sayfalar/ayarlar.html") + (yer || "") }); window.close(); };
$("ayarlar").onclick = () => ayarAc();
$("ekran").onclick = () => { browser.tabs.create({ url: browser.runtime.getURL("sayfalar/ekran.html") }); window.close(); };

(async () => {
  const [sekme] = await browser.tabs.query({ active: true, currentWindow: true });
  let u = null;
  try {
    u = new URL(sekme.url);
    if (u.href.startsWith(browser.runtime.getURL("sayfalar/engel.html"))) u = new URL(u.searchParams.get("u"));
    if (!/^https?:$/.test(u.protocol)) u = null;
  } catch { u = null; }
  const adres = u ? u.href : "", host = u ? u.host.replace(/^www\./, "") : "";

  async function ciz() {
    const a = await Ayar.oku(), o = await iste("ozet", { adres });
    const kilitli = !!o.koruma || a.kilit.tur !== "yok";
    const yaz = async f => { const y = await Ayar.oku(); f(y); await Ayar.yaz(y); ciz(); };
    const guc = anahtar("Gizleme", Ayar.siteEtkin(a), d => yaz(y => { y.acik = d; }), { kapali: kilitli || Ayar.gucKilitli(a) || (a.zaman.acik && a.acik && !Ayar.siteEtkin(a)) });
    guc.id = "guc"; guc.title = "Site özelliklerini aç/kapat";
    $("gucyer").replaceChildren(guc);
    const c = [];

    if (o.koruma) c.push(el("section", {}, el("p", {}, o.koruma.neden === "kilit" ? `Kilit açık. Bitiş: ${saatYaz(o.koruma.bitis)}.` : `“${o.koruma.ad}” engeli sürerken ayarlar kilitli. Açılış: ${saatYaz(o.koruma.bitis)}.`)));

    const neden = Ayar.kapaliNeden(a);
    if (neden) c.push(el("section", {}, el("p", {}, neden), el("button", { className: "dugme", style: "margin-top:8px", onclick: () => ayarAc("#genel") }, "Ayarı aç")));

    if (host) {
      const uyan = o.gruplar.filter(g => g.eslesir), b = el("section", {}, el("h2", {}, host));
      for (const g of uyan) b.append(el("div", { className: "grup" }, harf(g.ad), el("div", { className: "esne" },
        el("div", { className: "satir" }, el("span", { className: "esne" }, g.ad),
          el("span", { className: "soluk kucuk sure" }, !g.acik ? "kapalı" : g.engelli ? "engelli" : g.izinBitis ? `izin bitişi ${saatYaz(g.izinBitis)}` : g.sinirDk ? `${Kurallar.sure(Math.max(0, g.sinirDk * 60 - g.donemde))} kaldı` : `bugün ${Kurallar.sure(g.gun)}`)),
        g.sinirDk && g.acik ? el("div", { className: "cubuk" }, el("i", { style: `width:${Math.min(100, g.donemde / g.sinirDk / .6)}%` })) : null)));
      const diger = o.gruplar.filter(g => !g.eslesir);
      if (!uyan.length) b.append(el("p", { className: "soluk" }, "Bu site hiçbir grupta değil."));
      if (diger.length) {
        const s = el("select", { "aria-label": "Grup" }, diger.map(g => el("option", { value: g.id }, g.ad)));
        b.append(el("div", { className: "satir", style: "margin-top:8px" }, s, el("button", { className: "dugme", onclick: async () => { await iste("gruba", { grup: s.value, satir: host }); ciz(); } }, "Ekle")));
      } else if (!uyan.length) b.append(el("button", { className: "dugme", style: "margin-top:8px", onclick: () => ayarAc("?ekle=" + encodeURIComponent(host) + "#gruplar") }, "Yeni grup oluştur"));
      c.push(b);
    }

    if (o.gruplar.length) {
      const s = el("select", { "aria-label": "Kilitlenecek grup" }, o.gruplar.map(g => el("option", { value: g.id }, g.ad)), el("option", { value: "*" }, "Bütün gruplar"));
      const dk = el("input", { type: "number", min: 1, max: 1440, value: 60, "aria-label": "Dakika" });
      const d = el("button", { className: "dugme" }, "Kilitle");
      let onay = false;
      d.onclick = async () => {
        const n = +dk.value;
        if (!(n >= 1 && n <= 1440)) { dk.focus(); return; }
        if (!onay) { onay = true; d.textContent = "Emin misin?"; d.classList.add("ana"); setTimeout(() => { onay = false; d.textContent = "Kilitle"; d.classList.remove("ana"); }, 4000); return; }
        await iste("kilitle", { dakika: n, gruplar: s.value === "*" ? o.gruplar.map(g => g.id) : [s.value] });
        ciz();
      };
      c.push(el("section", {}, el("h2", {}, "Şimdi kilitle"), el("div", { className: "satir" }, el("div", { className: "esne" }, s), dk, el("span", { className: "soluk" }, "dk"), d),
        el("p", { className: "soluk kucuk", style: "margin-top:6px" }, "Süre bitmeden geri alınamaz.")));
    }

    const site = u && Ozellikler.siteBul(u.hostname);
    if (site) {
      const l = el("div", { id: "liste" }, site.bolumler.map(([ad, oz]) => [el("h3", {}, ad), ...oz.map(x => anahtar(x.ad, !!a.siteler[x.id], d => yaz(y => { if (d) y.siteler[x.id] = true; else delete y.siteler[x.id]; }), { kapali: kilitli, kimlik: x.id }))]));
      c.push(el("section", {}, el("h2", {}, site.ad), kilitli && !o.koruma ? el("p", { className: "soluk" }, "Ayar kilidi açık, özellikler ayarlar sayfasından değişir.") : null, l));
    }
    const kay = document.scrollingElement.scrollTop;
    $("icerik").replaceChildren(...c);
    document.scrollingElement.scrollTop = kay;
  }
  ciz();
})();
