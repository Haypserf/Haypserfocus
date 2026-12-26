"use strict";
/* Ekran süresi: seçilen günün toplamı, son 7 gün ve en çok kullanılanlar. Bütün cihazların verisi birlikte gösterilir. */
(async () => {
  const TUR = { telefon: "telefon", bilgisayar: "bilgisayar programı", tarayici: "site" }, kutu = document.getElementById("icerik");
  let secili = null, imza = "", hepsi = false, cihaz = "*";
  /* Logolar: uygulamalarda Kopru.simge, eklentide tarayıcının site simgeleri. Başka cihazın kalemi aynı adlı uygulama ya da siteyle eşlenir (chess.com = Chess.com). */
  const logolar = new Map();
  const kisa = ad => { const p = Kurallar.duz(ad).replace(/\.exe$/, "").split("."); return /\s/.test(ad) || p.length < 2 ? p.join(".") : p[p.length - (p.length > 2 && /^(com|co|org|net|gov|edu)$/.test(p[p.length - 2]) ? 3 : 2)]; };
  let kaynak = null;
  async function logoBul(x) {
    if (globalThis.Kabuk) {
      const u = x.tur !== "tarayici" && x.kimlik !== "diger" && await Kopru.simge(x.kimlik);
      if (u) return u;
      kaynak = kaynak || new Map(JSON.parse(Kopru.uygulamalar()).map(u => [kisa(u.ad), u.paket]));
      return kaynak.has(kisa(x.ad)) ? Kopru.simge(kaynak.get(kisa(x.ad))) : null;
    }
    const s = await (kaynak = kaynak || iste("simgeler")) || {};
    return s[x.kimlik] || (Object.entries(s).find(([site]) => kisa(site) === kisa(x.ad)) || [])[1] || null;
  }
  /** Sayfa yenilenirken logo titremesin diye sonuç saklanır. */
  function logosu(x) {
    const k = x.tur + " " + x.kimlik;
    if (!logolar.has(k)) logolar.set(k, logoBul(x).then(u => { logolar.set(k, u); return u; }, () => { logolar.set(k, null); }));
    return logo(x.ad, logolar.get(k), globalThis.Kabuk ? "" : "site");
  }
  const tarih = g => { const [y, a, d] = g.split("-").map(Number); return new Date(y, a, d); };
  async function ciz(zorla) {
    const v = await iste("ekran"), im = JSON.stringify([v.gunler, v.kayitlar.map(k => [k.id, k.ad, Math.round(Object.values(k.ekran && k.ekran[v.gunler[6]] || {}).reduce((a, b) => a + b, 0) / 30)])]);
    if (!zorla && (im === imza || document.activeElement && document.activeElement.tagName === "SELECT")) return;
    imza = im;
    if (!v.gunler.includes(secili)) secili = v.gunler[6];
    if (cihaz !== "*" && !v.kayitlar.some(k => k.id === cihaz)) cihaz = "*";
    const kayitlar = v.kayitlar.filter(k => cihaz === "*" || k.id === cihaz), ozet = v.gunler.map(g => Esitle.ekranOzet(kayitlar, g)), o = ozet[v.gunler.indexOf(secili)], enCok = Math.max(...ozet.map(x => x.toplam), 1);
    const dolu = ozet.filter(x => x.toplam >= 60), bugun = secili === v.gunler[6], odak = document.activeElement && document.activeElement.dataset.gun;
    const liste = o.liste.filter(x => x.sn >= 1), gor = hepsi ? liste : liste.slice(0, 10);
    // Payda günün toplamıdır. Site süresi tarayıcı programınınkine dahil olduğu için paylar 100'ü aşmasın.
    const pay = sn => Math.min(100, sn / (o.toplam || 1) * 100);
    kutu.replaceChildren(
      el("div", { className: "ust" }, el("h1", {}, "Ekran süresi"), el("a", { className: "dugme", href: globalThis.Kabuk ? "durum.html" : "ayarlar.html#gruplar" }, globalThis.Kabuk ? "Geri" : "Ayarlar")),
      el("div", { className: "ozet" },
        el("p", { className: "soluk kucuk" }, bugun ? "Bugün" : tarih(secili).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })),
        el("div", { id: "toplam", className: "sure" }, Kurallar.sure(o.toplam)),
        el("div", { className: "pay" }, ...[["Telefon", o.telefon, v.kayitlar.some(k => k.tur === "telefon")], ["Bilgisayar", o.bilgisayar, v.kayitlar.some(k => k.tur !== "telefon")], ["Günlük ortalama", dolu.length ? dolu.reduce((n, x) => n + x.toplam, 0) / dolu.length : 0, true]].filter(x => x[2] && (cihaz === "*" || x[0] === "Günlük ortalama")).map(([ad, sn]) => el("div", { className: "soluk" }, el("b", { className: "sure" }, Kurallar.sure(sn)), ad))),
        el("div", { id: "gunler", role: "group", "aria-label": "Son 7 gün" }, v.gunler.map((g, i) => el("button", { "data-gun": g, "aria-pressed": String(g === secili), "aria-label": `${tarih(g).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}: ${Kurallar.sure(ozet[i].toplam)}`, onclick: () => { secili = g; hepsi = false; ciz(true); } },
          el("span", { className: "deger sure" }, Kurallar.sure(ozet[i].toplam)), el("span", { className: "alan" }, el("i", { style: `height:${ozet[i].toplam ? Math.max(2, ozet[i].toplam / enCok * 100) : 0}%` })), el("span", { className: "gun" }, i === 6 ? "Bugün" : tarih(g).toLocaleDateString("tr-TR", { weekday: "short" })))))),
      v.kayitlar.length > 1 ? el("div", { className: "sec" }, el("select", { "aria-label": "Cihaz", onchange: e => { cihaz = e.target.value; e.target.blur(); ciz(true); } }, el("option", { value: "*" }, "Bütün cihazlar"), v.kayitlar.map(k => el("option", { value: k.id, selected: k.id === cihaz }, k.ad)))) : "",
      el("h2", {}, "En çok kullanılanlar"),
      gor.length ? "" : el("p", { className: "soluk" }, "Bu gün için kayıt yok."),
      ...gor.map(x => el("div", { className: "kalem" }, logosu(x), el("div", { className: "esne" },
        el("div", { className: "satir" }, el("span", { className: "esne ad" }, x.ad), el("span", { className: "sure" }, Kurallar.sure(x.sn))),
        el("div", { className: "satir" }, el("div", { className: "cubuk" }, el("i", { style: `width:${pay(x.sn)}%` })), el("span", { className: "yuzde soluk sure kucuk" }, pay(x.sn) < 1 ? "<%1" : `%${Math.round(pay(x.sn))}`)),
        el("div", { className: "tur soluk" }, TUR[x.tur])))),
      liste.length > gor.length ? el("button", { className: "dugme", style: "margin-top:12px", onclick: () => { hepsi = true; ciz(true); } }, `Hepsini göster (${liste.length})`) : "",
      v.kayitlar.some(k => k.tur === "tarayici") && v.kayitlar.some(k => k.tur === "bilgisayar") ? el("p", { className: "soluk kucuk", style: "margin-top:20px" }, "Site süreleri tarayıcı programının süresine dahildir; toplama ikinci kez eklenmez.") : "",
      o.ortak >= 60 ? el("p", { className: "soluk kucuk", style: "margin-top:8px" }, `Telefonla bilgisayarın aynı anda kullanıldığı ${Kurallar.sure(o.ortak)} toplama bir kez eklenir.`) : "");
    if (odak) { const d = kutu.querySelector(`[data-gun="${odak}"]`); if (d) d.focus(); }
  }
  await ciz(true);
  setInterval(() => { if (!document.hidden) ciz(); }, 5000);
})();
