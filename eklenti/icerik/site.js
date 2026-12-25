"use strict";
/* Desteklenen sitelerde çalışır. Etkin özellikleri <html data-ok="..."> üzerinden gizle.css'e bildirir;
   CSS ile yapılamayan işleri (tıklama, yönlendirme, metne göre ayıklama) kendisi yapar. */
(() => {
  const site = Ozellikler.siteBul(location.hostname);
  if (!site) return;
  const S = site.id, kok = document.documentElement;
  const ozellikler = Ozellikler.hepsi().filter(o => o.id.startsWith(S + "-"));
  let ayar = null, acikSet = new Set(), kelime = [], adres = "", acilan = new Set(), yapilan = new Set();

  const var_ = k => acikSet.has(S + "-" + k);
  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => k.querySelectorAll(s);
  const isaret = (el, ad, deger) => {
    if (!el) return;
    if (deger === null || deger === false) { if (el.hasAttribute(ad)) el.removeAttribute(ad); }
    else if (el.getAttribute(ad) !== String(deger)) el.setAttribute(ad, String(deger));
  };
  /** Aynı adreste bir kez yapılacak iş; true dönerse yapılmış sayılır. */
  const birKez = (ad, is) => { if (!yapilan.has(ad) && is()) yapilan.add(ad); };

  function sayfa() {
    const p = location.pathname, bir = /^\/[^/]+\/?$/.test(p);
    switch (S) {
      case "yt": return p === "/" ? "ana" : p === "/watch" ? "izle" : p === "/results" ? "arama" : p.startsWith("/shorts/") ? "shorts"
        : p.startsWith("/feed/subscriptions") ? "abone" : /^\/(@|channel\/|c\/|user\/)/.test(p) ? "kanal" : "diger";
      case "ig": return p === "/" ? "ana" : /^\/explore\/?$/.test(p) ? "kesfet" : /^\/(reels|reel|p|explore|direct|stories|accounts)\b/.test(p) ? "diger" : "profil";
      case "kick": return p === "/" ? "ana" : p.startsWith("/browse") ? "gozat" : bir && !/^\/(following|search|events|category|settings)/.test(p) ? "kanal" : "diger";
      case "tw": return p === "/" ? "ana" : "diger";
      case "x": return p === "/" || p === "/home" ? "ana" : "diger";
      case "rd": return /^\/(best|hot|new|top|rising)?\/?$/.test(p) || /^\/r\/(popular|all)(\/|$)/.test(p) ? "ana" : "diger";
      case "tt": return /^\/([a-z]{2}(-[A-Za-z]+)?\/?)?(foryou\/?)?$/.test(p) ? "ana" : "diger";
    }
    return "diger";
  }

  function git(yol) { if (location.pathname + location.search !== yol) location.replace(yol); }

  /** Yönlendirmeler; true: sayfa değişiyor */
  function yonlendir() {
    const s = sayfa(), p = location.pathname;
    if (s === "ana" && !(S === "ig" && location.search.includes("variant="))) {
      const o = ozellikler.find(o => o.yon && acikSet.has(o.id));
      if (o) { git(o.yon); return true; }
    }
    if (S === "yt" && s === "shorts" && var_("shorts-yon")) {
      const id = p.split("/")[2];
      if (id) { git("/watch?v=" + encodeURIComponent(id)); return true; }
    }
    if (S === "ig" && var_("s-reels") && /^\/reels\/?$/.test(p)) { git("/"); return true; }
    if (S === "kick" && s === "gozat" && var_("s-gozat")) { git("/following"); return true; }
    return false;
  }

  function uygula() {
    if (!ayar) return;
    acikSet = Ayar.siteEtkin(ayar) ? new Set(ozellikler.filter(o => ayar.siteler[o.id]).map(o => o.id)) : new Set();
    isaret(kok, "data-ok", acikSet.size ? [...acikSet].join(" ") : null);
    isaret(kok, "data-ok-sayfa", acikSet.size ? sayfa() : null);
    isaret(kok, "data-ok-ac", acilan.size ? [...acilan].join(" ") : null);
  }

  /* ---- "Göster" kutuları ---- */
  const kutular = {};
  function kutu(bolge, kosul, yer, metin, stil) {
    let k = kutular[bolge];
    if (!kosul || !yer) { if (k) k.remove(); return; }
    if (!k) {
      k = kutular[bolge] = document.createElement("div");
      k.dataset.okKutu = bolge;
      const g = k.attachShadow({ mode: "closed" }), d = document.createElement("button"), st = document.createElement("style");
      st.textContent = "button{all:unset;box-sizing:border-box;display:block;margin:auto;padding:14px 22px;border:1px solid #26697f;border-radius:12px;background:#071519;color:#4dd2ff;font:500 14px/1.4 system-ui,sans-serif;text-align:center;cursor:pointer;transition:background .15s,border-color .15s}button:hover{background:#0f2a33;border-color:#45bde5}button:focus-visible{outline:2px solid #4dd2ff;outline-offset:3px}";
      d.textContent = metin;
      d.addEventListener("click", e => { e.stopPropagation(); acilan.add(bolge); uygula(); k.remove(); });
      g.append(st, d);
    }
    k.style.cssText = stil;
    if (k.parentNode !== yer) yer.prepend(k);
  }
  function kutulariKur() {
    const s = sayfa(), goster = (oz, ku) => var_(oz) && var_(ku) && !acilan.has(oz);
    kutu("ana", s === "ana" && goster("ana", "ana-kutu"), document.body, "Önerileri göster", "position:fixed;top:45vh;left:50%;transform:translateX(-50%);z-index:2000");
    if (S !== "yt") return;
    kutu("kenar", s === "izle" && goster("kenar", "kenar-kutu") && !var_("ortala"), $("ytd-watch-flexy #secondary-inner") || $("ytd-watch-flexy #secondary"), "Kenar önerilerini göster", "display:block;margin:0 0 16px");
    const o = $("#movie_player");
    kutu("son", s === "izle" && goster("son", "son-kutu") && !!o && o.classList.contains("ended-mode"), o, "Video sonu önerilerini göster", "position:absolute;top:42%;left:50%;transform:translateX(-50%);z-index:60");
  }

  /* ---- Kendiliğinden oynatma ---- */
  let dokunus = { t: 0, el: null, x: 0, y: 0 };
  for (const tur of ["pointerdown", "keydown"]) window.addEventListener(tur, e => {
    if (!e.isTrusted) return;
    if (tur === "keydown" && ![" ", "Enter", "k", "K"].includes(e.key)) return;
    dokunus = { t: Date.now(), el: e.composedPath()[0], x: e.clientX, y: e.clientY, tus: tur === "keydown" };
  }, true);
  /** Oynatmayı kullanıcı mı başlattı? Yalnız videonun ya da gönderisinin içindeki dokunuş sayılır. */
  const izinli = new WeakSet();
  function kullaniciBaslatti(v) {
    if (izinli.has(v) || dokunusVideoda(v)) { izinli.add(v); return true; }
    return false;
  }
  function dokunusVideoda(v) {
    if (Date.now() - dokunus.t > 1500) return false;
    if (dokunus.tus) return true;
    const r = v.getBoundingClientRect();
    if (dokunus.x >= r.left && dokunus.x <= r.right && dokunus.y >= r.top && dokunus.y <= r.bottom) return true;
    const g = v.closest("article,[role=dialog],shreddit-post,ytd-channel-video-player-renderer");
    return !!(g && dokunus.el instanceof Node && g.contains(dokunus.el));
  }
  function durmali(v) {
    if (["kick", "tw", "tt", "x"].includes(S) && sayfa() === "ana" && ((var_("ana") && !acilan.has("ana")) || (var_("vitrin") && v.closest('h1+div,[data-a-target="front-page-carousel"]')))) return true;
    if (S === "yt") return var_("kanal-oto") && !!v.closest("ytd-channel-video-player-renderer") && !kullaniciBaslatti(v);
    return var_("oto") && !kullaniciBaslatti(v);
  }
  const oynadi = e => { const v = e.target; if (v instanceof HTMLVideoElement && durmali(v)) v.pause(); };
  document.addEventListener("play", oynadi, true);
  const golge = new WeakSet();

  /* ---- Engelli kelime ---- */
  const OGE = {
    yt: ["ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,yt-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytd-playlist-video-renderer", el => ($("#video-title,h3", el) || {}).textContent],
    ig: ["article", el => el.textContent], x: ["[role=article],article", el => el.textContent],
    tw: ["article", el => el.textContent],
    kick: ['[data-testid="vods-card"],[data-testid="clips-card"],main .group\\/card', el => el.textContent],
    rd: ["shreddit-post", el => el.getAttribute("post-title")]
  };
  const metinOnbellek = new WeakMap();
  function kelimeAyikla() {
    const o = OGE[S];
    if (!o) return;
    for (const el of $$(o[0])) {
      const ham = o[1](el) || "", eski = metinOnbellek.get(el);
      const d = eski && eski[0] === ham ? eski[1] : Kurallar.duz(ham);
      metinOnbellek.set(el, [ham, d]);
      isaret(el, "data-ok-kelime", kelime.some(k => d.includes(k)) ? "" : null);
    }
  }

  /** Öğeden yukarı, ata "dur" koşulunu sağlayana kadar tırmanır; koşulun hemen altındaki öğeyi verir. */
  function tirman(el, dur) {
    while (el.parentElement && el.parentElement !== document.body && !dur(el.parentElement)) el = el.parentElement;
    return el;
  }

  /* ---- YouTube ---- */
  let reklamOnce = null;
  function reklam() {
    const o = $("#movie_player"), v = o && $("video", o);
    if (!v) return;
    if (var_("reklam") && o.classList.contains("ad-showing")) {
      if (!reklamOnce) reklamOnce = { ses: v.muted, hiz: v.playbackRate };
      v.muted = true;
      if (v.playbackRate !== 16) v.playbackRate = 16;
      const d = $(".ytp-skip-ad-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button", o);
      if (d) d.click();
    } else if (reklamOnce) {
      v.muted = reklamOnce.ses; v.playbackRate = reklamOnce.hiz > 2 ? 1 : reklamOnce.hiz;
      reklamOnce = null;
    }
  }
  function youtube() {
    const s = sayfa();
    if (s === "izle") {
      if (var_("oto")) { const d = $('.ytp-autonav-toggle-button[aria-checked="true"]'); if (d && d.offsetParent) d.click(); }
      if (var_("sinema")) birKez("sinema", () => {
        const w = $("ytd-watch-flexy[video-id]"), d = $("#movie_player .ytp-size-button");
        if (!w || !d) return false;
        if (!w.hasAttribute("theater") && !w.hasAttribute("fullscreen")) d.click();
        return w.hasAttribute("theater") || w.hasAttribute("fullscreen");
      });
      if (var_("genislet")) birKez("genislet", () => {
        const a = $("ytd-watch-metadata ytd-text-inline-expander");
        if (a && a.offsetParent) {
          const d = $("#expand", a);
          if (!a.hasAttribute("is-expanded") && d) d.click();
          return a.hasAttribute("is-expanded");
        }
        // Yeni düzende açıklama sağ raydaki sekmededir.
        const r = $('yt-side-rail-view-model button:is([aria-label^="Açıklama"],[aria-label^="Description"])');
        if (!r) return false;
        if (r.getAttribute("aria-selected") !== "true") r.click();
        return true;
      });
    }
    if (s === "ana") {
      if (var_("odak") || var_("aramamodu")) birKez("odak", () => {
        const i = $("input[name=search_query]");
        if (!i) return false;
        i.focus();
        return document.activeElement === i;
      });
      if (var_("ana-ilk")) {
        const g = $('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer');
        if (g) {
          const n = parseInt(getComputedStyle(g).getPropertyValue("--ytd-rich-grid-items-per-row")) || 3;
          let i = 0;
          for (const el of $$("#contents>ytd-rich-item-renderer", g)) {
            const sh = var_("shorts") && $('a[href^="/shorts/"]', el);
            isaret(el, "data-ok-fazla", !sh && i++ >= n ? "" : null);
          }
        }
      }
    }
    if (s === "kanal") {
      if (var_("kanal-oto")) for (const v of $$("ytd-channel-video-player-renderer video")) if (!v.paused && durmali(v)) v.pause();
      if (var_("kanal-senin")) for (const b of $$('ytd-browse[page-subtype="channels"] ytd-shelf-renderer #title'))
        isaret(b.closest("ytd-item-section-renderer"), "data-ok-senin", /^(sizin için|senin için|for you)$/i.test(b.textContent.trim().replace(/İ/g, "i")) ? "" : null);
      const b = $('ytd-browse[page-subtype="channels"]');
      if (b && var_("kanal-ters") && /\/(videos|streams|shorts)\/?$/.test(location.pathname)) {
        const c = $$("chip-view-model button[role=tab]", b);
        if (c.length === 3) {
          birKez("ters", () => {
            if (c[0].getAttribute("aria-selected") === "true") c[2].click();
            return true;
          });
          isaret(b, "data-ok-ters", c[1].getAttribute("aria-selected") === "true" ? "" : null);
        }
      } else isaret(b, "data-ok-ters", null);
    }
    if (s === "abone") {
      if (var_("abo-alakali")) for (const b of $$('ytd-browse[page-subtype="subscriptions"] :is(ytd-rich-section-renderer,ytd-shelf-renderer)')) {
        const t = $("#title,h2", b);
        isaret(b, "data-ok-alakali", t && /alakalı|most relevant/i.test(t.textContent) ? "" : null);
      }
      if (["abo-canli", "abo-yaklasan", "abo-ilk", "abo-vod"].some(var_)) for (const el of $$('ytd-browse[page-subtype="subscriptions"] :is(ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer)')) isaret(el, "data-ok-tur", videoTuru(el));
    }
  }
  function videoTuru(el) {
    const r = [...$$("badge-shape,ytd-badge-supported-renderer,ytd-thumbnail-overlay-time-status-renderer", el)].map(b => b.className + " " + (b.getAttribute("overlay-style") || "") + " " + b.textContent).join(" ");
    const bilgi = [...$$("#metadata-line,yt-content-metadata-view-model,.ytContentMetadataViewModelHost", el)].map(b => b.textContent).join(" ");
    if (/premier|ilk gösterim|prömiyer/i.test((r + " " + bilgi).replace(/İ/g, "i"))) return "ilk";
    if (/UPCOMING|YAKINDA|Yaklaşan|Upcoming/.test(r) || /planlandı|Scheduled for|bekliyor|waiting/i.test(bilgi)) return "yaklasan";
    if (/ThumbnailLive|BadgeShapeLive|badge-style-type-live-now|\bLIVE\b|CANLI/.test(r)) return "canli";
    if (/önce yayınlandı|Streamed /i.test(bilgi)) return "vod";
    return null;
  }

  /* ---- Instagram ---- */
  const IG_ONERI = new Set(["Senin için önerilen", "Senin için önerilenler", "Senin İçin Önerilenler", "Sizin için önerilen", "Sponsorlu", "Takip Et", "Suggested for you", "Suggested posts", "Sponsored", "Follow"]);
  function instagram() {
    const m = $('main[role="main"]'), s = sayfa();
    if (m && s === "ana") {
      const gonderi = $("article", m), dur = e => e === m || !!$("article", e);
      if (gonderi) {
        if (var_("hikaye")) for (const c of $$("canvas", m)) if (!c.closest("article,[data-ok-hikaye]")) isaret(tirman(c, dur), "data-ok-hikaye", "");
        if (var_("sag")) for (const a of $$('a[href^="/explore/people"]', m)) if (!a.closest("article,[data-ok-sag]")) isaret(tirman(a, dur), "data-ok-sag", "");
      }
      if (var_("onerilen")) for (const a of $$("article:not([data-ok-onerilen])", m))
        for (const x of $$("span,div", a)) if (!x.childElementCount && IG_ONERI.has(x.textContent.trim())) { isaret(a, "data-ok-onerilen", ""); break; }
    }
    if (var_("yorum")) for (const a of $$('a[href*="/c/"]')) {
      if (!/\/(p|reel)\/[^/]+\/c\//.test(a.getAttribute("href")) || a.closest("[data-ok-yorum]")) continue;
      const satir = tirman(a, e => e.matches("section,article,main,[role=dialog]") || !!$("textarea,form,video,header", e) || [...$$('a[href*="/c/"]', e)].some(b => b !== a && b.getAttribute("href") !== a.getAttribute("href")));
      isaret(satir, "data-ok-yorum", "");
    }
  }

  /* ---- Döngü ---- */
  function isle() {
    if (!ayar) return;
    if (location.href !== adres) { adres = location.href; acilan = new Set(); yapilan = new Set(); dokunus.t = 0; }
    uygula();
    if (acikSet.size && yonlendir()) return;
    kutulariKur();
    if (!acikSet.size) return;
    if (var_("kelime")) kelimeAyikla();
    if (S === "yt") youtube();
    if (S === "ig") instagram();
    if (S === "rd" && var_("oto")) for (const p of $$("shreddit-player,shreddit-player-2")) {
      const g = p.openOrClosedShadowRoot || (browser.dom && browser.dom.openOrClosedShadowRoot(p));
      if (g && !golge.has(g)) { golge.add(g); g.addEventListener("play", oynadi, true); for (const v of $$("video", g)) if (!v.paused && durmali(v)) v.pause(); }
    }
    if (["kick", "tw", "tt", "x"].includes(S) && sayfa() === "ana") for (const v of $$("video")) if (!v.paused && durmali(v)) v.pause();
  }
  let bekle = 0;
  const yakinda = () => { if (!bekle) bekle = setTimeout(() => { bekle = 0; isle(); }, 200); };

  window.addEventListener("wheel", e => {
    if (S !== "yt" || !var_("tamekran") || !document.fullscreenElement) return;
    if (e.target instanceof Element && e.target.closest(".ytp-popup,.ytp-panel,.ytp-playlist-menu,#chat,#panels,ytd-engagement-panel-section-list-renderer")) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, { capture: true, passive: false });

  let okuma = 0;
  /** Üst üste gelen okumalarda yalnız sonuncusu geçerlidir. */
  async function yukle() { const n = ++okuma, yeni = await Ayar.oku(); if (n !== okuma) return; ayar = yeni; kelime = Kurallar.kelimeler(ayar.kelimeler); isle(); }
  browser.storage.onChanged.addListener((d, alan) => { if (alan === "local" && d.ayar) yukle(); });
  yukle();
  new MutationObserver(yakinda)
    .observe(document, { childList: true, subtree: true });
  new MutationObserver(uygula).observe(kok, { attributes: true, attributeFilter: ["data-ok", "data-ok-sayfa"] });
  setInterval(() => { if (location.href !== adres) isle(); }, 250);
  setInterval(() => { if (!document.hidden) isle(); }, 1000);
  if (S === "yt") {
    setInterval(reklam, 250);
    document.addEventListener("yt-navigate-finish", isle);
  }
})();
