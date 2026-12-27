"use strict";
/* Ortak sayfaların Android'e özgü parçaları. */
globalThis.Kabuk = (() => {
  const SITE_UYGULAMA = {
    "instagram.com": ["com.instagram.android"], "tiktok.com": ["com.zhiliaoapp.musically", "com.ss.android.ugc.trill"], "youtube.com": ["com.google.android.youtube"],
    "x.com": ["com.twitter.android"], "twitter.com": ["com.twitter.android"], "reddit.com": ["com.reddit.frontpage"], "kick.com": ["com.kick.mobile"],
    "twitch.tv": ["tv.twitch.android.app"], "facebook.com": ["com.facebook.katana"], "netflix.com": ["com.netflix.mediaclient"], "discord.com": ["com.discord"]
  };

  function izinBolumu(d) {
    if (d.calisiyor) return null;
    if (d.izin) return el("section", { className: "uyari" }, el("h2", {}, "Hizmet şu an çalışmıyor"),
      el("p", {}, "İzin açık ama telefon hizmeti durdurmuş. Erişilebilirlik ayarından Haypserfocus'u kapatıp yeniden aç. Sürekli oluyorsa uygulamanın pil kısıtlamasını kaldır."),
      el("div", { className: "satir sar" }, el("button", { className: "dugme ana", onclick: () => Kopru.erisilebilirlikAc() }, "Erişilebilirlik ayarını aç"), el("button", { className: "dugme", onclick: () => Kopru.uygulamaBilgisiAc() }, "Uygulama bilgisi")));
    return el("section", { className: "uyari" }, el("h2", {}, "Engelleme için izin gerekli"),
      el("p", {}, "Haypserfocus, hangi uygulamanın açık olduğunu, tarayıcının adres çubuğunu ve seçtiysen YouTube'da Shorts ekranının açık olup olmadığını görmek için erişilebilirlik iznini kullanır. Başka bir içeriği okumaz. Eşitlemeyi açmadıkça hiçbir veri telefondan çıkmaz."),
      el("ol", {}, el("li", {}, "Aşağıdaki düğmeye bas."), el("li", {}, "“Yüklü uygulamalar” ya da “İndirilen uygulamalar” içinden Haypserfocus'u seç."), el("li", {}, "Aç ve onayla.")),
      el("button", { className: "dugme ana", onclick: () => Kopru.erisilebilirlikAc() }, "Erişilebilirlik ayarını aç"),
      el("details", {}, el("summary", {}, "“Kısıtlanmış ayar” uyarısı çıkıyor"),
        el("p", {}, "Android 13 ve sonrası, dosyadan kurulan uygulamalarda bu izni önce kilitler. Uyarıyı bir kez gör, sonra uygulama bilgisini aç, sağ üstteki üç noktadan “Kısıtlanmış ayarlara izin ver”i seç ve yeniden dene."),
        el("button", { className: "dugme", onclick: () => Kopru.uygulamaBilgisiAc() }, "Uygulama bilgisini aç")));
  }

  return { ...seciciKur({ alan: "uygulamalar", baslik: "Uygulamalar", tekil: "Uygulama", siteEs: SITE_UYGULAMA }), izinBolumu, kapatAd: "Ana ekrana dön" };
})();
