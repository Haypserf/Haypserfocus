"use strict";
/* Site özellikleri tek yerde. gizle: seçici listesi (display:none). css: serbest kural, "&" yerine koşul gelir.
   sayfa: yalnız o sayfa türünde. ac: "göster" kutusuyla geçici açılabilen bölge. js: icerik/site.js içinde çalışır.
   icerik/gizle.css bu dosyadan üretilir: node test/uret.mjs */
const Ozellikler = (() => {
  const YT_ANA = 'ytd-browse[page-subtype="home"]', YT_ABO = 'ytd-browse[page-subtype="subscriptions"]', YT_KANAL = 'ytd-browse[page-subtype="channels"]';
  const REHBER = h => [`ytd-guide-entry-renderer:has(a[href^="${h}"])`, `ytd-mini-guide-entry-renderer:has(a[href^="${h}"])`];
  const BOLUM = h => `ytd-guide-section-renderer:has(${h}):not(:has(a[href="/"]))`;
  const GRI = "&{filter:grayscale(1)!important}";
  const KELIME = "Engelli kelime geçen içerikleri gizle";
  const KELIME_IP = "Kelimeleri Genel sekmesindeki listeye yaz.";

  const siteler = [
    { id: "yt", ad: "YouTube", alan: ["www.youtube.com"], bolumler: [
      ["Genel", [
        { id: "shorts", ad: "Bütün Shorts'ları gizle", acik: true, gizle: [
          "ytd-reel-shelf-renderer", "ytd-rich-shelf-renderer[is-shorts]", "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])",
          "grid-shelf-view-model:has(ytm-shorts-lockup-view-model)", "ytm-shorts-lockup-view-model-v2",
          'ytd-rich-item-renderer:has(a[href^="/shorts/"])', 'ytd-video-renderer:has(a[href^="/shorts/"])', 'ytd-grid-video-renderer:has(a[href^="/shorts/"])',
          'yt-lockup-view-model:has(a[href^="/shorts/"])', 'ytd-compact-video-renderer:has(a[href^="/shorts/"])', 'yt-tab-shape[tab-title="Shorts"]',
          'ytd-guide-entry-renderer:has(a[title="Shorts"])', 'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])', 'ytd-mini-guide-entry-renderer[aria-label="Shorts"]'] },
        { id: "kucukresim", ad: "Video küçük resimlerini gizle", acik: true, gizle: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-lockup-view-model a:has(yt-thumbnail-view-model)", "ytm-shorts-lockup-view-model a:has(yt-thumbnail-view-model)"] },
        { id: "bulanik", ad: "Video küçük resimlerini bulanıklaştır", css: "& :is(ytd-thumbnail,ytd-playlist-thumbnail,yt-thumbnail-view-model) img{filter:blur(16px)!important}" },
        { id: "kucult", ad: "Video küçük resimlerini küçült", css: '& ytd-video-renderer ytd-thumbnail{max-width:200px!important;min-width:0!important}& yt-lockup-view-model a:has(yt-thumbnail-view-model){max-width:55%!important}& ytd-rich-item-renderer ytd-thumbnail{max-width:55%!important}' },
        { id: "uzerine", ad: "Üzerine gelince oynatmayı kapat", gizle: ["ytd-video-preview", "ytd-moving-thumbnail-renderer", "ytd-thumbnail #mouseover-overlay", "animated-thumbnail-overlay-view-model"] },
        { id: "aramamodu", ad: "Arama motoru modu", ipucu: "Ana sayfada yalnız arama kutusu kalır.", css: `&[data-ok-sayfa="ana"] :is(${YT_ANA},ytd-mini-guide-renderer,#masthead #start,#masthead #end){visibility:hidden!important}&[data-ok-sayfa="ana"] ytd-masthead #center{position:fixed!important;top:38vh!important;left:50%!important;transform:translateX(-50%)!important;width:min(720px,90vw)!important}&[data-ok-sayfa="ana"] #masthead-container{height:100vh!important}&[data-ok-sayfa="ana"] #masthead-container #background{visibility:hidden!important}` },
        { id: "kelime", ad: "Başlığında engelli kelime geçen videoları gizle", ipucu: KELIME_IP, js: true }
      ]],
      ["Temel", [
        { id: "ana", ad: "Ana sayfadaki bütün önerileri gizle", acik: true, ac: "ana", gizle: [`${YT_ANA} ytd-rich-grid-renderer`, `${YT_ANA} ytd-section-list-renderer`] },
        { id: "kenar", ad: "Kenar çubuğu önerilerini gizle", acik: true, ac: "kenar", gizle: ["ytd-watch-next-secondary-results-renderer", "ytd-watch-flexy #related", 'yt-side-rail-view-model [role="tablist"]>toggle-button-view-model:first-child'] },
        { id: "son", ad: "Video sonu önerilerini gizle", acik: true, ac: "son", gizle: [".html5-endscreen", ".ytp-autonav-endscreen-countdown-overlay", ".ytp-ce-element", ".ytp-fullscreen-grid"] }
      ]],
      ["Ana sayfa", [
        { id: "ana-kutu", ad: "Ana sayfa önerileri için “göster” kutusu", js: true },
        { id: "ana-baslik", ad: "Üst çubuğu gizle", ipucu: "Yalnız ana sayfada; arama kutusu da gizlenir.", sayfa: "ana", gizle: ["#masthead-container"] },
        { id: "ana-cip", ad: "Kategori şeridini gizle", gizle: [`${YT_ANA} ytd-feed-filter-chip-bar-renderer`, `${YT_ANA} chip-bar-view-model`, `${YT_ANA} #header.ytd-rich-grid-renderer`] },
        { id: "ana-ilk", ad: "İlk satır dışındaki önerileri gizle", js: true, gizle: [`${YT_ANA} [data-ok-fazla]`, `${YT_ANA} ytd-rich-section-renderer`, `${YT_ANA} ytd-continuation-item-renderer`] },
        { id: "ana-ek", ad: "Ek satırları gizle (Shorts, Trendler vb.)", gizle: [`${YT_ANA} ytd-rich-section-renderer`] },
        { id: "ana-sonsuz", ad: "Sonsuz kaydırmayı kapat (ana sayfa)", gizle: [`${YT_ANA} ytd-continuation-item-renderer`] },
        { id: "oyun", ad: "Oynanabilir içerikleri (Playables) gizle", gizle: ['ytd-rich-section-renderer:has(a[href^="/playables"])', "ytd-mini-game-card-view-model", ...REHBER("/playables")] }
      ]],
      ["Sol gezinme çubuğu", [
        { id: "sol", ad: "Kenar çubuğunun tamamını gizle", gizle: ["tp-yt-app-drawer#guide", "ytd-mini-guide-renderer", "ytd-masthead #guide-button"], css: "& ytd-app{--ytd-mini-guide-width:0px!important;--app-drawer-width:0px!important}& ytd-page-manager{margin-left:0!important}" },
        { id: "sol-liste", ad: "Yalnız oynatma listelerini göster", gizle: ['ytd-guide-entry-renderer:not(#expander-item,#collapser-item):not(:has(a[href^="/playlist"],a[href="/feed/playlists"]))', 'ytd-guide-section-renderer:not(:has(a[href^="/playlist"],a[href="/feed/playlists"]))'] },
        { id: "logo", ad: "YouTube logosunu gizle", gizle: ["ytd-topbar-logo-renderer"] },
        { id: "logo-bag", ad: "YouTube logosunun bağlantısını kapat", css: "& ytd-topbar-logo-renderer{pointer-events:none!important}" },
        { id: "d-ana", ad: "Düğmeyi gizle: Ana Sayfa", gizle: ['ytd-guide-entry-renderer:has(a[href="/"])', 'ytd-mini-guide-entry-renderer:has(a[href="/"])'] },
        { id: "d-kesfet", ad: "Düğmeyi gizle: Keşfet/Trendler", gizle: [...REHBER("/feed/explore"), ...REHBER("/feed/trending")] },
        { id: "d-shorts", ad: "Düğmeyi gizle: Shorts", gizle: ['ytd-guide-entry-renderer:has(a[title="Shorts"])', 'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])', 'ytd-mini-guide-entry-renderer[aria-label="Shorts"]'] },
        { id: "d-abone", ad: "Düğmeyi gizle: Abonelikler", gizle: REHBER("/feed/subscriptions") }
      ]],
      ["Sol gezinme çubuğu bölümleri", [
        { id: "b-abone", ad: "Bölümü gizle: Abonelikler", gizle: [BOLUM('a[href^="/@"],a[href="/feed/channels"]'), 'ytd-guide-collapsible-section-entry-renderer:has(#header-entry a[href^="/feed/subscriptions"]) ytd-guide-entry-renderer:not(#header-entry)'] },
        { id: "b-siz", ad: "Bölümü gizle: Siz/Kitaplık", gizle: [BOLUM('a[href="/feed/history"],a[href="/feed/you"]'), 'ytd-guide-collapsible-section-entry-renderer:has(#header-entry a[href="/feed/you"])'] },
        { id: "b-kesfet", ad: "Bölümü gizle: Keşfet", gizle: [BOLUM('a[href="/gaming"],a[href^="/feed/trending"],a[href^="/feed/storefront"]'), 'ytd-guide-collapsible-section-entry-renderer:has(a[href="/premium"]) ytd-guide-entry-renderer:has(a:is([href="/gaming"],[href^="/channel/"],[href^="/@"],[href^="/feed/trending"],[href^="/feed/storefront"]))'] },
        { id: "b-diger", ad: "Bölümü gizle: YouTube'dan daha fazlası", gizle: [BOLUM('a[href="/premium"],a[href*="youtubekids.com"]'), 'ytd-guide-collapsible-section-entry-renderer:has(a[href="/premium"])'] },
        { id: "b-ayar", ad: "Bölümü gizle: Ayarlar", gizle: [BOLUM('a[href="/account"],a[href="/reporthistory"]')] },
        { id: "b-alt", ad: "Bölümü gizle: Alt bilgi", gizle: ["ytd-guide-renderer #footer"] }
      ]],
      ["Oynatıcı: kullanım", [
        { id: "reklam", ad: "Reklamları hızlandır", ipucu: "Reklamı sessize alıp 16 kat hızla oynatır.", js: true },
        { id: "oto", ad: "Otomatik oynatmayı kapat", js: true },
        { id: "ambiyans", ad: "Sinematik ışığı kapat", gizle: ["#cinematics-container", "#cinematics-full-bleed-container", "#cinematics"] },
        { id: "aciklama", ad: "Ek açıklamaları ve filigranı kapat", gizle: ["#movie_player .annotation", "#movie_player .iv-branding"] },
        { id: "genislet", ad: "Açıklamayı otomatik genişlet", js: true },
        { id: "tamekran", ad: "Tam ekranda kaydırmayı kapat", js: true, gizle: [".ytp-fullscreen-grid"] },
        { id: "shorts-yon", ad: "Shorts'ları normal oynatıcıda aç", js: true },
        { id: "sinema", ad: "Sinema modunu aç", js: true }
      ]],
      ["Oynatıcı: görünüm", [
        { id: "son-kutu", ad: "Video sonu önerileri için “göster” kutusu", js: true },
        { id: "kart", ad: "Bilgi kartlarını gizle", gizle: [".ytp-cards-teaser", ".ytp-cards-button", ".iv-drawer"] },
        { id: "ustoneri", ad: "Video üstündeki önerileri gizle", gizle: [".ytp-ce-element", ".ytp-suggested-action", ".ytp-pause-overlay", ".ytp-fullscreen-grid"] },
        { id: "sonraki", ad: "“Sonrakini oynat” düğmesini gizle", gizle: [".ytp-next-button"] }
      ]],
      ["Oynatıcı: kenar çubuğu", [
        { id: "kenar-kutu", ad: "Kenar çubuğu önerileri için “göster” kutusu", js: true },
        { id: "ortala", ad: "İçeriği ortala (kenar çubuğunu kaldırır)", gizle: ["ytd-watch-flexy #secondary", "ytd-watch-flexy yt-side-rail-view-model"], css: "& ytd-watch-flexy #columns{justify-content:center!important}& ytd-watch-flexy[is-two-columns_] #primary{margin:0 auto!important;padding-right:24px!important}" },
        { id: "kenar-sonsuz", ad: "Sonsuz kaydırmayı kapat (kenar çubuğu)", gizle: ["ytd-watch-next-secondary-results-renderer ytd-continuation-item-renderer"] },
        { id: "kenar-cip", ad: "Kenar çubuğu etiketlerini gizle", gizle: ["yt-related-chip-cloud-renderer", "ytd-watch-next-secondary-results-renderer yt-chip-cloud-renderer", "ytd-watch-next-secondary-results-renderer chip-bar-view-model"] },
        { id: "sohbet", ad: "Canlı yayın sohbetini gizle", gizle: ["ytd-live-chat-frame", "#chat-container", "ytd-watch-flexy #chat"] }
      ]],
      ["Oynatıcı: yorumlar", [
        { id: "yorum", ad: "Bütün yorumları gizle", gizle: ["ytd-watch-flexy ytd-comments", 'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]', 'yt-side-rail-view-model toggle-button-view-model:has(button:is([aria-label^="Yorum"],[aria-label^="Comment"]))'] },
        { id: "yorum-zaman", ad: "Zaman damgalı yorumlar dışındakileri gizle", gizle: ['ytd-comment-thread-renderer:not(:has(#content-text a:is([href*="&t="],[href*="?t="])))'] },
        { id: "yorum-ad", ad: "Yorum yazarlarının adını gizle", gizle: ["ytd-comment-view-model #header-author h3", "ytd-comment-view-model #author-comment-badge", "ytd-comment-view-model #pinned-comment-badge"] },
        { id: "yorum-resim", ad: "Yorum profil resimlerini gizle", gizle: ["ytd-comment-view-model #author-thumbnail", "ytd-comment-replies-renderer yt-img-shadow"] },
        { id: "yorum-yanit", ad: "Yorum yanıtlarını gizle", gizle: ["ytd-comment-thread-renderer #replies"] },
        { id: "yorum-oy", ad: "Yorum beğeni sayılarını gizle", gizle: ["#vote-count-middle", "#vote-count-left"] }
      ]],
      ["Arama sonuçları", [
        { id: "ara-oneri", ad: "Arama çubuğu önerilerini gizle", gizle: [".ytSearchboxComponentSuggestionsContainer", ".sbdd_a", ".gstl_50"] },
        { id: "ara-reklam", ad: "Öne çıkarılan (reklam) videoları gizle", gizle: ["ytd-search ytd-ad-slot-renderer", "ytd-search ytd-in-feed-ad-layout-renderer", "ytd-search ytd-promoted-video-renderer", "ytd-search-pyv-renderer"] },
        { id: "ara-shorts", ad: "Sonuçlarda gizle: Shorts", gizle: ["ytd-search ytd-reel-shelf-renderer", "ytd-search grid-shelf-view-model:has(ytm-shorts-lockup-view-model)", 'ytd-search ytd-video-renderer:has(a[href^="/shorts/"])'] },
        { id: "ara-aciklama", ad: "Sonuç açıklamalarını gizle", gizle: ["ytd-search .metadata-snippet-container", "ytd-search .metadata-snippet-container-one-line", "ytd-search ytd-video-renderer #description-text", "ytd-search ytd-expandable-metadata-renderer"] },
        { id: "ara-senin", ad: "Sonuçlarda gizle: Sizin için, Trendler vb.", gizle: ["ytd-search ytd-shelf-renderer", "ytd-search ytd-item-section-renderer>#contents>ytd-horizontal-card-list-renderer"] },
        { id: "ara-slayt", ad: "Küçük resim slaytını kapat (üzerine gelince)", gizle: ["ytd-search ytd-moving-thumbnail-renderer", "ytd-search #mouseover-overlay"], css: '&[data-ok-sayfa="arama"] ytd-video-preview{display:none!important}' },
        { id: "ara-sonsuz", ad: "Sonsuz kaydırmayı kapat (arama)", gizle: ["ytd-search ytd-continuation-item-renderer"] }
      ]],
      ["Kanal sayfası", [
        { id: "kanal-oto", ad: "Otomatik oynatmayı kapat (kanal sayfası)", js: true },
        { id: "kanal-senin", ad: "“Sizin için” bölümünü gizle (kanal sayfası)", ipucu: "Türkçe ve İngilizce arayüzde.", js: true, gizle: [`${YT_KANAL} [data-ok-senin]`] },
        { id: "kanal-ters", ad: "Kanal videolarını ters sırala: en eski, en az popüler", ipucu: "En az popüler, yalnız yüklenmiş videolar arasında sıralanır.", js: true, css: `& ${YT_KANAL}[data-ok-ters] ytd-rich-grid-renderer>#contents{flex-flow:row-reverse wrap-reverse!important}` }
      ]],
      ["Abonelikler sayfası", [
        { id: "abo-shorts", ad: "Shorts'ları gizle", gizle: [`${YT_ABO} ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])`, `${YT_ABO} ytd-reel-shelf-renderer`, `${YT_ABO} ytd-rich-item-renderer:has(a[href^="/shorts/"])`] },
        { id: "abo-alakali", ad: "“En alakalı” bölümünü gizle", acik: true, js: true, gizle: [`${YT_ABO} [data-ok-alakali]`] },
        { id: "abo-canli", ad: "Canlı videoları gizle", js: true, gizle: [`${YT_ABO} [data-ok-tur="canli"]`] },
        { id: "abo-yaklasan", ad: "Yaklaşan videoları gizle", js: true, gizle: [`${YT_ABO} [data-ok-tur="yaklasan"]`] },
        { id: "abo-ilk", ad: "İlk gösterim videolarını gizle", js: true, gizle: [`${YT_ABO} [data-ok-tur="ilk"]`] },
        { id: "abo-vod", ad: "Bitmiş canlı yayın kayıtlarını (VOD) gizle", ipucu: "Türkçe ve İngilizce arayüzde.", js: true, gizle: [`${YT_ABO} [data-ok-tur="vod"]`] }
      ]],
      ["Ana sayfayı yönlendir", [
        { id: "yon-abone", ad: "Ana sayfa yerine Abonelikler'i aç", js: true, yon: "/feed/subscriptions" },
        { id: "yon-sonra", ad: "Ana sayfa yerine Daha Sonra İzle'yi aç", js: true, yon: "/playlist?list=WL" },
        { id: "yon-kitap", ad: "Ana sayfa yerine Kitaplık'ı aç", js: true, yon: "/feed/you" }
      ]],
      ["Diğer", [
        { id: "liste-oneri", ad: "Oynatma listesi önerilerini gizle", gizle: ['ytd-browse[page-subtype="playlist"] ytd-item-section-renderer~ytd-item-section-renderer', 'ytd-browse[page-subtype="playlist"] ytd-shelf-renderer'] },
        { id: "zil", ad: "Bildirim zilini gizle", gizle: ["ytd-notification-topbar-button-renderer"] },
        { id: "odak", ad: "Arama çubuğuna otomatik odaklan", js: true },
        { id: "baglam", ad: "Bağlam kutularını kaldır", gizle: ["#clarify-box", "ytd-clarification-renderer", "ytd-info-panel-container-renderer", "ytd-info-panel-content-renderer"] },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]]
    ] },

    { id: "ig", ad: "Instagram", alan: ["www.instagram.com"], bolumler: [
      ["Genel", [
        { id: "bulanik", ad: "Fotoğraf ve videoları bulanıklaştır", css: "& article :is(img[srcset],img[style*=object-fit],video){filter:blur(18px)!important}& main a:is([href*=\"/p/\"],[href*=\"/reel/\"]) img{filter:blur(18px)!important}" },
        { id: "oto", ad: "Videoların kendiliğinden oynamasını kapat", ipucu: "Tıklayınca oynar.", js: true },
        { id: "kelime", ad: KELIME, ipucu: KELIME_IP, js: true },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]],
      ["Ana sayfa", [
        { id: "ana", ad: "Akışın tamamını gizle (hikâyeler dahil)", sayfa: "ana", ac: "ana", gizle: ['main[role="main"]'] },
        { id: "ana-kutu", ad: "Akış için “göster” kutusu", js: true },
        { id: "hikaye", ad: "Hikâyeleri gizle", js: true, gizle: ["[data-ok-hikaye]", '[data-pagelet="story_tray"]'] },
        { id: "onerilen", ad: "Önerilen ve sponsorlu gönderileri gizle", ipucu: "Türkçe ve İngilizce arayüzde.", js: true, css: "& article[data-ok-onerilen]{max-height:44px!important;overflow:hidden!important;position:relative!important}& article[data-ok-onerilen]>*{visibility:hidden!important}& article[data-ok-onerilen]::after{content:\"Önerilen gönderi gizlendi\";position:absolute;inset:12px 0 auto;text-align:center;font-size:13px;opacity:.55}" },
        { id: "sag", ad: "Sağdaki takip önerilerini gizle", js: true, gizle: ["[data-ok-sag]"] }
      ]],
      ["Menü", [
        { id: "d-reels", ad: "Düğmeyi gizle: Reels", gizle: ['a[href="/reels/"]'] },
        { id: "d-kesfet", ad: "Düğmeyi gizle: Ara/Keşfet", ipucu: "Instagram'da ikisi aynı düğme; aramayı tutmak için “Keşfet önerilerini gizle”yi kullan.", gizle: ['a[href="/explore/"]'] },
        { id: "d-mesaj", ad: "Düğmeyi gizle: Mesajlar", gizle: ['a[href^="/direct/inbox/"]', '[data-pagelet^="IGDChatTabs"]'] },
        { id: "d-bildirim", ad: "Düğmeyi gizle: Bildirimler", gizle: ['a:has(svg:is([aria-label="Bildirimler"],[aria-label="Notifications"]))'] },
        { id: "d-threads", ad: "Düğmeyi gizle: Threads", gizle: ['a[href*="threads.com"]', 'a[href*="threads.net"]'] }
      ]],
      ["Sayfalar", [
        { id: "s-reels", ad: "Reels akışını kapat", ipucu: "Akış ana sayfaya döner; mesajla gelen tek reel açılır.", js: true },
        { id: "s-kesfet", ad: "Keşfet önerilerini gizle", ipucu: "Arama çalışmaya devam eder.", css: "&[data-ok-sayfa=\"kesfet\"] main a:is([href*=\"/p/\"],[href*=\"/reel/\"]){visibility:hidden!important}" },
        { id: "p-reels", ad: "Profillerde Reels sekmesini gizle", gizle: ['main a[href$="/reels/"]'] },
        { id: "p-one", ad: "Profillerde öne çıkan hikâyeleri gizle", gizle: ['main div[role="menu"]:has(a[href*="/stories/highlights/"])'] },
        { id: "begeni", ad: "Beğeni sayılarını gizle", gizle: ['a[href$="/liked_by/"]', 'section:has(>div>div>a[href$="/liked_by/"])', 'section>div>span:first-child:has(svg)+span[role="button"]'] },
        { id: "yorum", ad: "Yorumları gizle", js: true, gizle: ["[data-ok-yorum]", 'a[href$="/comments/"]'] }
      ]],
      ["Ana sayfayı yönlendir", [
        { id: "yon-takip", ad: "Ana sayfa yerine Takip Edilenler akışını aç", ipucu: "Önerisiz, tarih sıralı akış.", js: true, yon: "/?variant=following" },
        { id: "yon-favori", ad: "Ana sayfa yerine Favoriler akışını aç", js: true, yon: "/?variant=favorites" },
        { id: "yon-mesaj", ad: "Ana sayfa yerine Mesajlar'ı aç", js: true, yon: "/direct/inbox/" }
      ]]
    ] },

    { id: "kick", ad: "Kick", alan: ["kick.com", "www.kick.com"], bolumler: [
      ["Genel", [
        { id: "kucukresim", ad: "Yayın küçük resimlerini gizle", gizle: ['[data-testid="media-card-thumbnail"]'] },
        { id: "bulanik", ad: "Yayın küçük resimlerini bulanıklaştır", css: '& [data-testid="media-card-thumbnail"] img{filter:blur(16px)!important}' },
        { id: "kelime", ad: KELIME, ipucu: KELIME_IP, js: true },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]],
      ["Ana sayfa", [
        { id: "ana", ad: "Ana sayfadaki bütün önerileri gizle", sayfa: "ana", ac: "ana", js: true, gizle: ["#main-container main"] },
        { id: "ana-kutu", ad: "Ana sayfa önerileri için “göster” kutusu", js: true },
        { id: "vitrin", ad: "Üstteki öne çıkan yayını gizle", sayfa: "ana", js: true, gizle: ["#main-container main h1+div"] },
        { id: "ana-kategori", ad: "Popüler kategorileri gizle", gizle: ['[data-testid="top-live-categories"]', '[data-testid="categories-for-you"]'] },
        { id: "lider", ad: "Liderlik tablolarını ve hediye sıralamasını gizle", gizle: ['[data-testid="featured-leaderboards-section"]', '[data-testid="top-gifted-subs-channels-section"]'] }
      ]],
      ["Kenar çubuğu ve menü", [
        { id: "sol", ad: "Kenar çubuğunun tamamını gizle", gizle: ["#sidebar-wrapper"] },
        { id: "onerilen", ad: "Önerilen kanalları gizle", gizle: ['[data-testid^="sidebar-recommended-channel"]', '#sidebar-wrapper section:has([data-testid^="sidebar-recommended-channel"])'] },
        { id: "benzer", ad: "Benzer kanalları gizle", ipucu: "Bir kanalı izlerken çıkan “Similar channels” listesi.", gizle: ['[data-testid^="sidebar-similar-channel"]', '#sidebar-wrapper section:has([data-testid^="sidebar-similar-channel"])'] },
        { id: "d-gozat", ad: "Düğmeyi gizle: Gözat", gizle: ['[data-testid="sidebar-browse"]', 'a[href="/browse"]'] },
        { id: "d-etkinlik", ad: "Düğmeyi gizle: Etkinlikler", gizle: ['[data-testid="sidebar-events"]', 'a[href^="/events"]'] }
      ]],
      ["Yayın sayfası", [
        { id: "sohbet", ad: "Sohbeti gizle", gizle: ["#channel-chatroom", "#chat-expand-button"], css: '& [data-chat="true"]{--chat-width:0px!important}' },
        { id: "hediye", ad: "Sohbetteki hediye sıralamasını gizle", gizle: ['#channel-chatroom [data-leaderboard="true"]'] },
        { id: "klip", ad: "Klipleri gizle", gizle: ['[data-testid="clips-card"]', '[data-testid="channel-clips-tab"]', 'section:has([data-testid="clips-card"])'] },
        { id: "son", ad: "Kanal ana sayfasındaki eski yayınları gizle", sayfa: "kanal", gizle: ['[data-testid="vods-card"]', 'section:has([data-testid="vods-card"])'] }
      ]],
      ["Yönlendir", [
        { id: "yon-takip", ad: "Ana sayfa yerine Takip Edilenler'i aç", js: true, yon: "/following" },
        { id: "s-gozat", ad: "Gözat sayfasını kapat", ipucu: "Takip Edilenler'e yönlendirir.", js: true }
      ]]
    ] },

    { id: "tw", ad: "Twitch", alan: ["www.twitch.tv"], bolumler: [
      ["Genel", [
        { id: "kucukresim", ad: "Yayın küçük resimlerini gizle", gizle: ['[data-a-target="preview-card-image-link"]'] },
        { id: "kelime", ad: KELIME, ipucu: KELIME_IP, js: true },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]],
      ["Ana sayfa", [
        { id: "ana", ad: "Ana sayfadaki bütün önerileri gizle", sayfa: "ana", ac: "ana", js: true, gizle: ['[data-a-target="front-page-carousel"]', "#front-page-main-content"] },
        { id: "ana-kutu", ad: "Ana sayfa önerileri için “göster” kutusu", js: true },
        { id: "vitrin", ad: "Üstteki öne çıkan yayını gizle", js: true, gizle: ['[data-a-target="front-page-carousel"]'] }
      ]],
      ["Kenar çubuğu ve sohbet", [
        { id: "sol", ad: "Kenar çubuğunun tamamını gizle", gizle: [".side-nav"] },
        { id: "onerilen", ad: "Takip edilenler dışındaki kanalları gizle", gizle: ['.side-nav-section:not([aria-label*="Takip" i],[aria-label*="Follow" i])'] },
        { id: "sohbet", ad: "Sohbeti gizle", gizle: [".right-column", ".channel-root__right-column"] }
      ]],
      ["Yönlendir", [{ id: "yon-takip", ad: "Ana sayfa yerine Takip Edilenler'i aç", js: true, yon: "/directory/following" }]]
    ] },

    { id: "x", ad: "X (Twitter)", alan: ["x.com", "twitter.com"], bolumler: [
      ["Genel", [
        { id: "bulanik", ad: "Fotoğraf ve videoları bulanıklaştır", css: '& article :is([data-testid="tweetPhoto"],video,img[src*="/media/"],img[src*="video_thumb"],img[src*="card_img"]){filter:blur(18px)!important}' },
        { id: "oto", ad: "Videoların kendiliğinden oynamasını kapat", ipucu: "Tıklayınca oynar.", js: true },
        { id: "kelime", ad: KELIME, ipucu: KELIME_IP, js: true },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]],
      ["Akış ve menü", [
        { id: "ana", ad: "Ana akışı gizle", sayfa: "ana", ac: "ana", js: true, gizle: ['[data-testid="cellInnerDiv"]'], css: "& main :is(section ul[data-virtualized],[data-top-chrome-follow]){visibility:hidden!important}" },
        { id: "ana-kutu", ad: "Ana akış için “göster” kutusu", js: true },
        { id: "sag", ad: "Sağ sütunu gizle (gündem, takip önerileri)", gizle: ['[data-testid="sidebarColumn"]', "aside:has(section)"] },
        { id: "d-kesfet", ad: "Düğmeyi gizle: Keşfet", gizle: ['nav a[href="/explore"]'] },
        { id: "d-grok", ad: "Düğmeyi gizle: Grok", ipucu: "Gönderilerdeki ve sağ alttaki Grok düğmeleri dahil.", gizle: ['nav a[href="/i/grok"]', '[data-testid="GrokDrawer"]', '[data-slot="xds-dock-window"]:has(>button [data-icon="icon-logo-grok"])', 'article button:has([data-icon="icon-logo-grok"])'] },
        { id: "d-bildirim", ad: "Düğmeyi gizle: Bildirimler", gizle: ['nav a[href="/notifications"]'] },
        { id: "sayi", ad: "Yanıt, beğeni ve görüntülenme sayılarını gizle", gizle: ['article [data-testid="app-text-transition-container"]', 'article [role="group"] :is(button,a) svg~span', 'article a[href$="/analytics"]'] }
      ]]
    ] },

    { id: "rd", ad: "Reddit", alan: ["www.reddit.com"], bolumler: [
      ["Genel", [
        { id: "ana", ad: "Ana akışı gizle (Ana sayfa, Popüler, Tümü)", sayfa: "ana", ac: "ana", gizle: ["shreddit-feed"] },
        { id: "ana-kutu", ad: "Ana akış için “göster” kutusu", js: true },
        { id: "reklam", ad: "Tanıtılan gönderileri gizle", gizle: ["shreddit-ad-post", "shreddit-sidebar-ad", "shreddit-comments-page-ad"] },
        { id: "sag", ad: "Sağ sütunu gizle", gizle: ["#right-sidebar-container", "#right-sidebar-contents"] },
        { id: "sol", ad: "Sol menüyü gizle", gizle: ["flex-left-nav-container", "#left-sidebar-container"] },
        { id: "yorum", ad: "Yorumları gizle", gizle: ["shreddit-comment-tree"] },
        { id: "oto", ad: "Videoların kendiliğinden oynamasını kapat", js: true },
        { id: "kelime", ad: KELIME, ipucu: KELIME_IP, js: true },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]]
    ] },

    { id: "tt", ad: "TikTok", alan: ["www.tiktok.com"], bolumler: [
      ["Genel", [
        { id: "ana", ad: "“Sizin için” akışını gizle", sayfa: "ana", ac: "ana", js: true, gizle: ['[id^="main-content-homepage"]', '#column-list-container', '[data-e2e="recommend-list-item-container"]'] },
        { id: "ana-kutu", ad: "Akış için “göster” kutusu", js: true },
        { id: "d-kesfet", ad: "Düğmeyi gizle: Keşfet", gizle: ['[data-e2e="nav-explore"]', 'h2:has([data-e2e="nav-explore"])'] },
        { id: "d-canli", ad: "Düğmeyi gizle: Canlı", gizle: ['[data-e2e="nav-live"]', 'h2:has([data-e2e="nav-live"])'] },
        { id: "yorum", ad: "Yorumları gizle", gizle: ['[data-e2e="comment-list"]', '[data-e2e="comment-list-scroll-container"]', '[data-e2e="search-comment-container"]', '[class*="DivCommentListContainer"]'] },
        { id: "yon-takip", ad: "Ana sayfa yerine Takip Edilenler'i aç", js: true, yon: "/following" },
        { id: "gri", ad: "Gri tonlama modu", css: GRI }
      ]]
    ] }
  ];
  for (const s of siteler) for (const [, l] of s.bolumler) for (const o of l) { if (o.id === "kelime") o.gizle = ["[data-ok-kelime]"]; o.id = s.id + "-" + o.id; }

  const hepsi = () => siteler.flatMap(s => s.bolumler.flatMap(b => b[1]));
  const siteBul = host => siteler.find(s => s.alan.includes(host)) || null;

  function cssUret() {
    const c = ["/* Üretilmiş dosya: ortak/ozellikler.js değişince \"node test/uret.mjs\" çalıştır. */"];
    for (const o of hepsi()) {
      const kosul = `html[data-ok~="${o.id}"]` + (o.sayfa ? `[data-ok-sayfa="${o.sayfa}"]` : "") + (o.ac ? `:not([data-ok-ac~="${o.ac}"])` : "");
      if (o.gizle) c.push(o.gizle.map(s => `${kosul} ${s}`).join(",\n") + "{display:none!important}");
      if (o.css) c.push(o.css.replaceAll("&", kosul));
    }
    return c.join("\n") + "\n";
  }
  return { siteler, hepsi, siteBul, cssUret };
})();
if (typeof module !== "undefined") module.exports = Ozellikler;
