"use strict";
/* Ekran süresi: seçilen günün toplamı, son 7 gün ve en çok kullanılanlar. Bütün cihazların verisi birlikte gösterilir. */
(async () => {
  const TUR = { telefon: "telefon", bilgisayar: "bilgisayar programı", tarayici: "site" }, kutu = document.getElementById("icerik");
  let secili = null, imza = "", hepsi = false, cihaz = "*";
  const tarih = g => { const [y, a, d] = g.split("-").map(Number); return new Date(y, a, d); };
  async function ciz(zorla) {
    const v = await iste("ekran"), im = JSON.stringify([v.gunler, v.kayitlar.map(k => [k.id, k.ad, Math.round(Object.values(k.ekran && k.ekran[v.gunler[6]] || {}).reduce((a, b) => a + b, 0) / 30)])]);
    if (!zorla && (im === imza || document.activeElement && document.activeElement.tagName === "SELECT")) return;
    imza = im;
    if (!v.gunler.includes(secili)) secili = v.gunler[6];
    if (cihaz !== "*" && !v.kayitlar.some(k => k.id === cihaz)) cihaz = "*";
    const kayitlar = v.kayitlar.filter(k => cihaz === "*" || k.id === cihaz), ozet = v.gunler.map(g => Esitle.ekranOzet(kayitlar, g)), o = ozet[v.gunler.indexOf(secili)], enCok = Math.max(...ozet.map(x => x.toplam), 1);
    const dolu = ozet.filter(x => x.toplam >= 60), bugun = secili === v.gunler[6], odak = document.activeElement && document.activeElement.dataset.gun;
    const liste = o.liste.filter(x => x.sn >= 1), gor = hepsi ? liste : liste.slice(0, 10), uzun = liste.length ? liste[0].sn : 1;
    kutu.replaceChildren(
      el("div", { className: "ust" }, el("h1", {}, "Ekran süresi"), el("a", { className: "dugme", href: globalThis.Kabuk ? "durum.html" : "ayarlar.html#gruplar" }, globalThis.Kabuk ? "Geri" : "Ayarlar")),
      el("p", { className: "soluk" }, bugun ? "Bugün" : tarih(secili).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })),
      el("div", { id: "toplam" }, Kurallar.sure(o.toplam)),
      el("div", { className: "pay" }, ...[["Telefon", o.telefon, v.kayitlar.some(k => k.tur === "telefon")], ["Bilgisayar", o.bilgisayar, v.kayitlar.some(k => k.tur !== "telefon")], ["Günlük ortalama", dolu.length ? dolu.reduce((n, x) => n + x.toplam, 0) / dolu.length : 0, true]].filter(x => x[2] && (cihaz === "*" || x[0] === "Günlük ortalama")).map(([ad, sn]) => el("div", { className: "soluk" }, el("b", {}, Kurallar.sure(sn)), ad))),
      el("div", { id: "gunler", role: "group", "aria-label": "Son 7 gün" }, v.gunler.map((g, i) => el("button", { "data-gun": g, "aria-pressed": String(g === secili), "aria-label": `${tarih(g).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}: ${Kurallar.sure(ozet[i].toplam)}`, onclick: () => { secili = g; hepsi = false; ciz(true); } },
        el("span", { className: "deger" }, Kurallar.sure(ozet[i].toplam)), el("span", { className: "alan" }, el("i", { style: `height:${ozet[i].toplam ? Math.max(2, ozet[i].toplam / enCok * 100) : 0}%` })), el("span", { className: "gun" }, i === 6 ? "Bugün" : tarih(g).toLocaleDateString("tr-TR", { weekday: "short" }))))),
      v.kayitlar.length > 1 ? el("div", { className: "sec" }, el("select", { "aria-label": "Cihaz", onchange: e => { cihaz = e.target.value; e.target.blur(); ciz(true); } }, el("option", { value: "*" }, "Bütün cihazlar"), v.kayitlar.map(k => el("option", { value: k.id, selected: k.id === cihaz }, k.ad)))) : "",
      el("h2", {}, "En çok kullanılanlar"),
      gor.length ? "" : el("p", { className: "soluk" }, "Bu gün için kayıt yok."),
      ...gor.map(x => el("div", { className: "kalem" }, el("div", { className: "satir" }, el("span", { className: "esne" }, x.ad, " ", el("span", { className: "soluk kucuk" }, TUR[x.tur])), el("span", {}, Kurallar.sure(x.sn))), el("div", { className: "cubuk" }, el("i", { style: `width:${x.sn / uzun * 100}%` })))),
      liste.length > gor.length ? el("button", { className: "dugme", style: "margin-top:12px", onclick: () => { hepsi = true; ciz(true); } }, `Hepsini göster (${liste.length})`) : "",
      v.kayitlar.some(k => k.tur === "tarayici") && v.kayitlar.some(k => k.tur === "bilgisayar") ? el("p", { className: "soluk kucuk", style: "margin-top:20px" }, "Site süreleri tarayıcı programının süresine dahildir; toplama ikinci kez eklenmez.") : "");
    if (odak) { const d = kutu.querySelector(`[data-gun="${odak}"]`); if (d) d.focus(); }
  }
  await ciz(true);
  setInterval(() => { if (!document.hidden) ciz(); }, 5000);
})();
