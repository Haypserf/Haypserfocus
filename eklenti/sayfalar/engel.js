"use strict";
const p = new URLSearchParams(location.search), grup = p.get("g"), adres = p.get("u") || "";
const $ = id => document.getElementById(id);
const git = () => location.replace(adres);
const kapat = async () => {
  const s = await browser.tabs.getCurrent();
  if ((await browser.tabs.query({ windowId: s.windowId })).length === 1) await browser.tabs.create({});
  browser.tabs.remove(s.id);
};
let imza = "";
async function ciz() {
  const b = await iste("engelBilgi", { grup, adres });
  const im = JSON.stringify(b && [b.neden, b.acilis && Math.round(b.acilis / 60000), b.izinKalan, b.mesaj]);
  if (im === imza) return;
  imza = im;
  $("dugmeler").replaceChildren();
  $("adres").textContent = adres;
  if (!b) { $("baslik").textContent = "Bu engel artık yok"; $("neden").textContent = "Grup silinmiş ya da adres geçersiz."; return; }
  $("mesaj").hidden = !b.mesaj; $("mesaj").textContent = b.mesaj;
  const cik = el("button", { className: "dugme", onclick: kapat }, "Sekmeyi kapat");
  if (!b.neden) {
    $("baslik").textContent = "Engel kalktı"; $("neden").textContent = `“${b.ad}” şu an açık.`;
    $("dugmeler").append(el("button", { className: "dugme ana", onclick: git }, "Siteyi aç"), cik);
    return;
  }
  const son = b.acilis ? ` Açılış: ${saatYaz(b.acilis)}.` : "";
  if (b.beklet) {
    $("baslik").textContent = "Biraz bekle"; document.title = "Bekle – Haypserfocus";
    $("neden").textContent = `“${b.ad}” grubundaki siteler beklemeden açılmıyor. Sonra ${b.izinDk} dk açık kalır.`;
    $("dugmeler").append(cik);
    let kalan = b.bekleSn;
    $("sayac").hidden = false; $("sayac").textContent = kalan;
    const z = setInterval(async () => {
      if (document.hidden) return;   // başka sekmeye geçince sayaç durur
      $("sayac").textContent = Math.max(0, --kalan);
      if (kalan > 0) return;
      clearInterval(z);
      $("sayac").hidden = true;
      $("dugmeler").prepend(el("button", { className: "dugme ana", onclick: async e => { e.target.disabled = true; if (await iste("bekleBitti", { grup })) git(); else location.reload(); } }, "Siteyi aç"));
    }, 1000);
    return;
  }
  $("baslik").textContent = `“${b.ad}” şu an kapalı`;
  $("neden").textContent = {
    kilit: "Bu grubu sen kilitledin.", saat: "Engelleme saatindesin.", gun: "Bu grup bugün kapalı.",
    sure: `${DONEM[b.sinirTur][0].toUpperCase() + DONEM[b.sinirTur].slice(1)} ${Kurallar.sure(b.kullanilan)} kullandın, süre doldu.`
  }[b.neden] + son;
  $("dugmeler").append(el("button", { className: "dugme ana", onclick: kapat }, "Sekmeyi kapat"));
  if (b.izinKalan) $("dugmeler").append(el("button", { className: "dugme", onclick: async () => { if (await iste("izinAl", { grup })) git(); } }, `${b.izinDk} dk izin al (bugün ${b.izinKalan} hakkın var)`));
}
ciz().then(() => { if ($("sayac").hidden) setInterval(() => { if (!document.hidden && $("sayac").hidden && !document.title.startsWith("Bekle")) ciz(); }, 5000); });
