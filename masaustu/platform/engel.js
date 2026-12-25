"use strict";
/* Engelli programın üstünde açılan ekran (eklentideki engel.js'in karşılığı). */
(() => {
  const p = new URLSearchParams(location.search), grup = p.get("g"), ad = p.get("ad"), $ = i => document.getElementById(i);
  const dugme = (metin, is, ana) => el("button", { className: "dugme" + (ana ? " ana" : ""), onclick: is }, metin), ac = () => Kopru.engel("ac");
  let imza = "", bekliyor = false;
  async function ciz() {
    const b = await iste("engelBilgi", { grup }), im = JSON.stringify(b && [b.neden, b.acilis && Math.round(b.acilis / 60000), b.izinKalan, b.mesaj]);
    if (im === imza) return;
    imza = im;
    const cik = [dugme("Küçült", () => Kopru.engel("kucult")), dugme("Programı kapat", () => Kopru.engel("kapat"))];
    if (!b || !b.neden) { $("baslik").textContent = "Engel kalktı"; $("neden").textContent = b ? `“${b.ad}” şu an açık.` : ""; $("dugmeler").replaceChildren(dugme(`${ad} programına dön`, ac, true), ...cik); return; }
    $("mesaj").hidden = !b.mesaj; $("mesaj").textContent = b.mesaj;
    if (b.beklet) {
      bekliyor = true; let kalan = b.bekleSn; await iste("bekleBasla", { grup });
      $("baslik").textContent = "Biraz bekle"; $("neden").textContent = `“${b.ad}” grubu beklemeden açılmıyor. Sonra ${b.izinDk} dk açık kalır.`;
      $("sayac").hidden = false; $("sayac").textContent = kalan; $("dugmeler").replaceChildren(...cik);
      const z = setInterval(() => {
        if (document.hidden) return;   // ekran kapanınca sayaç durur
        $("sayac").textContent = Math.max(0, --kalan);
        if (kalan > 0) return;
        clearInterval(z); $("sayac").hidden = true;
        $("dugmeler").prepend(dugme(`${ad} programını aç`, async () => { if (await iste("bekleBitti", { grup })) ac(); else location.reload(); }, true));
      }, 1000);
      return;
    }
    $("baslik").textContent = `“${b.ad}” şu an kapalı`;
    $("neden").textContent = { kilit: "Bu grubu sen kilitledin.", saat: "Engelleme saatindesin.", gun: "Bu grup bugün kapalı.", sure: `${DONEM[b.sinirTur][0].toUpperCase() + DONEM[b.sinirTur].slice(1)} ${Kurallar.sure(b.kullanilan)} kullandın, süre doldu.` }[b.neden] + (b.acilis ? ` Açılış: ${saatYaz(b.acilis)}.` : "");
    cik[0].classList.add("ana");
    $("dugmeler").replaceChildren(...cik, ...b.izinKalan ? [dugme(`${b.izinDk} dk izin al (bugün ${b.izinKalan} hakkın var)`, async () => { if (await iste("izinAl", { grup })) ac(); })] : []);
  }
  ciz(); setInterval(() => { if (!document.hidden && !bekliyor) ciz(); }, 5000);
})();
