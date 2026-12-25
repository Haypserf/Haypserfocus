"use strict";
/* Ortak sayfaların Windows'a özgü parçaları. */
globalThis.Kabuk = {
  ...seciciKur({
    alan: "programlar", baslik: "Programlar", tekil: "Program",
    siteEs: { "discord.com": ["discord.exe"], "x.com": ["x.exe"], "instagram.com": ["instagram.exe"], "tiktok.com": ["tiktok.exe"], "netflix.com": ["netflix.exe"] },
    elle: { ad: "Program dosyasının adı", ornek: "Listede yoksa yaz: oyun.exe", coz: s => { const p = s.trim().toLowerCase().split(/[\\/]/).pop(); return !p ? null : /\.exe$/.test(p) ? p : p + ".exe"; } }
  }),
  kapatAd: "Programı küçült",
  siteNotu: " Siteleri tarayıcıdaki Haypserfocus eklentisi engeller; eşitleme açıksa bu liste ona da gider.",
  izinBolumu: d => d.otomatik ? null : el("section", { className: "uyari" }, el("h2", {}, "Windows ile birlikte açılmıyor"), el("p", {}, "Uygulama açık değilken engelleme ve ekran süresi çalışmaz."), el("button", { className: "dugme ana", onclick: e => { if (Kopru.baslangic(true)) e.target.closest("section").remove(); } }, "Windows açılınca başlat"))
};
