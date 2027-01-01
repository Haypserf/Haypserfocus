"use strict";
/* Arka plan: süre sayımı, engelleme, rozet, uyarı, sayfalarla iletişim.
   Firefox'ta kalıcı arka plan sayfası, Chrome'da service worker olarak çalışır. */
if (typeof importScripts === "function") importScripts("../ortak/tarayici.js", "../ortak/kurallar.js", "../ortak/ozellikler.js", "../ortak/ayar.js", "../ortak/esitle.js", "../ortak/surum.js");
const CHROME = !browser.runtime.getBrowserInfo;
const dugme = browser.action || browser.browserAction, menu = browser.menus || browser.contextMenus;
const ENGEL = browser.runtime.getURL("sayfalar/engel.html");
let ayar = null;
let durum = { kullanim: {}, izin: {}, izinSayi: {}, kilit: null, aralik: {}, ekranAralik: {} };
let ekran = {};   // {gün: {site: saniye}}
let esit = null;
let kirli = false, bosta = false, uyarilan = {}, sonTik = Date.now();

const hazir = (async () => {
  const d = await browser.storage.local.get(["ayar", "durum", "ekran", "esit"]);
  ayar = Ayar.duzelt(d.ayar);
  if (!d.ayar) ayar = await Ayar.degistir(y => y);
  if (d.durum) durum = { ...durum, ...d.durum };
  if (d.ekran) ekran = d.ekran;
  esit = Esitle.servis({
    tur: "tarayici", ad: CHROME ? "Chrome" : (await browser.runtime.getBrowserInfo()).name || "Firefox", depo: { yaz: st => browser.storage.local.set({ esit: st }) },
    // Bir sayfanın henüz bildirilmemiş yazısı ezilmesin: depodaki, eşitlemenin gördüğünden farklıysa birleştirilir.
    ayarAl: () => ayar, ayarKoy: (a, simdi) => Ayar.degistir(depodaki => ayar = Ayar.duzelt(Esitle.ayni(depodaki, simdi) ? a : Esitle.ayarBirles(simdi, depodaki, a))),
    kayit: () => ({ kullanim: durum.kullanim, izinSayi: durum.izinSayi, kilit: durum.kilit, ekran: Esitle.ekranGonder(ekran), aralik: Esitle.aralikGonder(durum.aralik), ekranAralik: Esitle.aralikGonder(durum.ekranAralik) }),
    degisti: () => { durum.kilit = Esitle.kilitBirles([durum.kilit, ...esit.digerleri().map(x => x.kilit)], Date.now()); return durumYaz(); }
  }, d.esit || null);
  Object.assign(islem, esit.islem);
  browser.idle.setDetectionInterval(ayar.bostaSn);
  for (const s of await browser.tabs.query({})) denetle(s.id, s.url);
})();

const durumYaz = () => { kirli = false; return browser.storage.local.set({ durum, ekran }); };
/** Bütün cihazların kullanımıyla durum: süre sınırı ortak dolar. */
const ortak = t => ({ ...durum, kullanim: Esitle.toplam(durum.kullanim, esit ? esit.digerleri() : [], t, ayar.gunBas, durum.aralik) });

/** Adresi engelleyen ilk grup. "beklet" en zayıf biçimdir: aynı adresi başka grup engelliyorsa o kazanır. */
function engelBul(adres, t = Date.now()) {
  let bekleyen = null;
  const o = ortak(t);
  for (const g of ayar.gruplar) {
    if (!Kurallar.eslesir(g.siteler, adres)) continue;
    const k = Kurallar.karar(g, o, t, ayar.gunBas);
    if (!k) continue;
    if (g.bicim === "beklet" && k.neden !== "kilit") bekleyen = bekleyen || { g, k };
    else return { g, k };
  }
  return bekleyen;
}

function hedef(e, adres) {
  if (e.g.bicim === "yonlendir" && e.k.neden !== "kilit") {
    const y = webAdres(e.g.yonAdres);
    if (y && !engelBul(y)) return y;
  }
  return `${ENGEL}?g=${encodeURIComponent(e.g.id)}&u=${encodeURIComponent(adres)}`;
}
function webAdres(s) {
  s = String(s || "").trim();
  if (!s) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : "https://" + s);
    return /^https?:$/.test(u.protocol) ? u.href : null;
  } catch { return null; }
}

async function denetle(tabId, adres) {
  if (!ayar || !/^https?:/.test(adres || "")) return;
  const e = engelBul(adres);
  if (!e) return;
  try {
    if (e.g.bicim === "kapat" && e.k.neden !== "kilit") await sekmeKapat(tabId);
    else await browser.tabs.update(tabId, CHROME ? { url: hedef(e, adres) } : { url: hedef(e, adres), loadReplace: true });
  } catch { /* sekme bu arada kapanmış olabilir */ }
}
async function sekmeKapat(tabId) {
  const s = await browser.tabs.get(tabId);
  // Son sekme kapanırsa pencere de kapanır; önce boş sekme aç.
  if ((await browser.tabs.query({ windowId: s.windowId })).length === 1) await browser.tabs.create({ windowId: s.windowId });
  await browser.tabs.remove(tabId);
}

if (!CHROME) browser.webRequest.onBeforeRequest.addListener(async d => {
  if (d.tabId < 0) return {};
  await hazir;
  const e = engelBul(d.url);
  if (!e) return {};
  if (e.g.bicim === "kapat" && e.k.neden !== "kilit") { sekmeKapat(d.tabId).catch(() => {}); return { cancel: true }; }
  return { redirectUrl: hedef(e, d.url) };
}, { urls: ["*://*/*"], types: ["main_frame"] }, ["blocking"]);

// Sayfa içi (SPA) geçişler ve önbellekten/service worker'dan gelen sayfalar webRequest'e uğramaz.
const gezinti = async d => { if (d.frameId === 0 && d.documentLifecycle !== "prerender") { await hazir; denetle(d.tabId, d.url); } };
// Chrome istekleri durdurmaya izin vermez; engel sayfası gezinti başlarken açılır.
if (CHROME) browser.webNavigation.onBeforeNavigate.addListener(gezinti);
browser.webNavigation.onHistoryStateUpdated.addListener(gezinti);
browser.webNavigation.onReferenceFragmentUpdated.addListener(gezinti);
browser.webNavigation.onCommitted.addListener(async d => {
  await gezinti(d);
  if (d.frameId === 0 && ayar.ozelCss.trim() && Ayar.siteEtkin(ayar)) ozelCssUygula(d.tabId, d.url);
});

/** "site.com ## .secici" satırları */
function ozelCssUygula(tabId, adres) {
  for (const satir of ayar.ozelCss.split("\n")) {
    const i = satir.indexOf("##");
    if (i < 1 || satir.trim().startsWith("#")) continue;
    const site = satir.slice(0, i).trim(), sec = satir.slice(i + 2).trim();
    if (!sec || /[{}]/.test(sec) || !Kurallar.eslesir(site, adres)) continue;
    browser.scripting.insertCSS({ target: { tabId }, css: `${sec}{display:none!important}`, origin: "USER" }).catch(() => {});
  }
}

browser.idle.onStateChanged.addListener(s => { bosta = s !== "active"; });

async function etkinSekme() {
  const p = await browser.windows.getLastFocused().catch(() => null);
  if (!p || !p.focused) return null;
  return (await browser.tabs.query({ active: true, windowId: p.id }))[0] || null;
}

async function tik() {
  await hazir;
  const t = Date.now(), gecen = (t - sonTik) / 1000;
  sonTik = t;
  const s = await etkinSekme();
  // 5 sn'den uzun boşluk uyku/askı demektir, sayılmaz. Boştayken yalnız ses çalıyorsa sayılır.
  if (s && /^https?:/.test(s.url || "") && gecen > 0 && gecen < 5 && (!bosta || s.audible)) {
    // Gizli pencerede gezilen site adı kaydedilmez.
    if (!s.incognito) { const gun = Kurallar.donem("gun", t, ayar.gunBas), site = new URL(s.url).hostname.replace(/^(www|m)\./, ""); simgeAl(site, s, t).catch(() => {}); Esitle.ekranEkle(ekran, gun, site, gecen); Esitle.aralikEkle(durum.ekranAralik, gun, t, gecen); kirli = true; }
    for (const g of ayar.gruplar) {
      if (!Kurallar.sayar(g, t) || !Kurallar.eslesir(g.siteler, s.url)) continue;
      const k = durum.kullanim[g.id] = durum.kullanim[g.id] || {};
      for (const tur of ["saat", "gun", "hafta"]) {
        const a = Kurallar.donem(tur, t, ayar.gunBas);
        k[tur] = k[tur] && k[tur][0] === a ? [a, k[tur][1] + gecen] : [a, gecen];
      }
      Esitle.aralikEkle(durum.aralik, g.id, t, gecen);
      kirli = true;
    }
    denetle(s.id, s.url);
  }
  rozet(s, t);
}
setInterval(tik, 1000);
// Chrome boşta kalan service worker'ı kapatır. Saniyelik sorgular onu açık tutar; yine de kapanırsa alarm uyandırır.
if (CHROME) { browser.alarms.create("uyan", { periodInMinutes: 0.5 }); browser.alarms.onAlarm.addListener(() => {}); }
setInterval(() => { if (kirli) durumYaz(); }, 10000);
// Kullanırken 30 sn'de bir, boştayken 5 dk'da bir eşitlenir; ayar değişince hemen.
let esitSon = 0, esitZ = 0;
const esitle = async () => { await hazir; esitSon = Date.now(); return esit.calistir(); };
hazir.then(esitle);
setInterval(() => { if (Date.now() - esitSon >= (bosta ? 300000 : 29000)) esitle(); }, 10000);
// Arka plandaki sekmeler: engel saati gelince onlar da kapanır (ör. arkada çalan yayın).
setInterval(async () => { await hazir; for (const s of await browser.tabs.query({})) if (!s.discarded) denetle(s.id, s.url); }, 5000);

/* Site simgeleri: ekran süresi sayfası için tarayıcının kendi kaydından alınır, siteye ya da başka yere istek gitmez. {site: {v: data adresi, t}} */
let simgeler = null; const simgeDenenen = {};
async function simgeAl(site, s, t) {
  if (!s.favIconUrl || s.status !== "complete" || t - (simgeDenenen[site] || 0) < 60000) return;
  simgeDenenen[site] = t;
  if (!simgeler) simgeler = (await browser.storage.local.get("simgeler")).simgeler || {};
  if (simgeler[site] && t - simgeler[site].t < 7 * 864e5) return;
  let v = s.favIconUrl;   // Firefox simgeyi veri olarak verir; Chrome adresini verir, resim onun simge deposundan okunur.
  if (CHROME) {
    const b = new Uint8Array(await (await fetch(browser.runtime.getURL("_favicon/?size=64&pageUrl=" + encodeURIComponent(s.url)))).arrayBuffer());
    v = "data:image/png;base64," + btoa(b.reduce((m, x) => m + String.fromCharCode(x), ""));
  }
  if (!/^data:image\//.test(v) || v.length > 60000) return;
  simgeler[site] = { v, t };
  simgeler = Object.fromEntries(Object.entries(simgeler).sort((a, b) => b[1].t - a[1].t).slice(0, 200));
  await browser.storage.local.set({ simgeler });
}

/** Adres için süre sınırına en yakın grup: {g, kalan} */
function enAz(adres, t) {
  let en = null;
  const o = ortak(t);
  for (const g of ayar.gruplar) {
    const sn = Kurallar.sinirSn(g);
    if (!sn || !Kurallar.sayar(g, t) || !Kurallar.eslesir(g.siteler, adres)) continue;
    const kalan = sn - Kurallar.kullanilan(g, o.kullanim[g.id], t, ayar.gunBas);
    if (!en || kalan < en.kalan) en = { g, kalan };
  }
  return en;
}

let sonRozet = "";
function rozet(s, t) {
  const e = s && s.url ? enAz(s.url, t) : null;
  let metin = "";
  if (e && e.kalan > 0) {
    if (ayar.rozet) metin = e.kalan >= 60 ? Math.ceil(e.kalan / 60) + "d" : Math.ceil(e.kalan) + "s";
    const donem = Kurallar.donem(e.g.sinirTur, t, ayar.gunBas);
    if (ayar.uyariDk && e.kalan <= ayar.uyariDk * 60 && uyarilan[e.g.id] !== donem && e.kalan < Kurallar.sinirSn(e.g)) {
      uyarilan[e.g.id] = donem;
      browser.notifications.create("uyari-" + e.g.id, { type: "basic", iconUrl: browser.runtime.getURL("simge/128.png"), title: "Haypserfocus", message: `“${e.g.ad}” için ${Kurallar.sure(e.kalan)} kaldı.` });
    }
  }
  const pasif = !Ayar.siteEtkin(ayar, t), anahtar = metin + pasif;
  if (anahtar === sonRozet) return;
  sonRozet = anahtar;
  dugme.setBadgeText({ text: metin || (pasif ? "–" : "") });
  dugme.setBadgeBackgroundColor({ color: metin ? "#26697f" : "#173f4c" });
  dugme.setBadgeTextColor({ color: "#ffffff" });
}

/** Ayarların kilitli olup olmadığı: kilit süresi ya da ayarı koruyan bir grubun engeli sürüyor mu? */
function koruma(t = Date.now()) {
  if (durum.kilit && durum.kilit.bitis > t) return { neden: "kilit", bitis: durum.kilit.bitis };
  const o = { ...ortak(t), izin: {} };
  for (const g of ayar.gruplar) {
    if (!g.ayarKoru || g.bicim === "beklet") continue;
    const k = Kurallar.karar(g, o, t, ayar.gunBas);
    if (!k) continue;
    // Hiç açılmayan (7/24) grup ayarları sonsuza dek kilitlemesin.
    const bitis = Kurallar.acilis(g, o, t, ayar.gunBas);
    if (bitis) return { neden: "grup", ad: g.ad, bitis };
  }
  return null;
}

const izinKalan = (g, t) => {
  return Math.max(0, g.izinSayi - Esitle.izinSayisi(durum.izinSayi, esit.digerleri(), g.id, Kurallar.donem("gun", t, ayar.gunBas)));
};

/* Bekletme sayacı arka planda tutulur; sayfayı yenilemek ya da konsoldan mesaj atmak süreyi kısaltmaz. */
const bekleyen = new Map();

const islem = {
  async engelBilgi({ grup, adres }, gonderen) {
    const t = Date.now(), g = ayar.gruplar.find(x => x.id === grup);
    const u = webAdres(adres);
    if (!g || !u) return null;
    const o = ortak(t), k = Kurallar.karar(g, o, t, ayar.gunBas);
    const beklet = !!k && g.bicim === "beklet" && k.neden !== "kilit";
    if (beklet) bekleyen.set(gonderen.tab.id, { grup, basla: t });
    return {
      ad: g.ad, neden: k && k.neden, mesaj: g.mesaj, beklet, bekleSn: g.bekleSn, izinDk: g.izinDk,
      izinKalan: k && k.neden !== "kilit" && !beklet ? izinKalan(g, t) : 0,
      kullanilan: Kurallar.kullanilan(g, o.kullanim[g.id], t, ayar.gunBas), sinirTur: g.sinirTur,
      acilis: !k ? t : k.neden === "kilit" ? durum.kilit.bitis : Kurallar.acilis(g, o, t, ayar.gunBas)
    };
  },
  async bekleBitti({ grup }, gonderen) {
    const b = bekleyen.get(gonderen.tab.id), g = ayar.gruplar.find(x => x.id === grup);
    if (!g || !b || b.grup !== grup || g.bicim !== "beklet" || Date.now() - b.basla < g.bekleSn * 1000 - 300) return false;
    bekleyen.delete(gonderen.tab.id);
    durum.izin[g.id] = Date.now() + g.izinDk * 60000;
    await durumYaz();
    return true;
  },
  async izinAl({ grup }) {
    const t = Date.now(), g = ayar.gruplar.find(x => x.id === grup);
    if (!g || !izinKalan(g, t) || (durum.kilit && durum.kilit.bitis > t && durum.kilit.gruplar.includes(g.id))) return false;
    const gun = Kurallar.donem("gun", t, ayar.gunBas), s = durum.izinSayi[g.id];
    durum.izinSayi[g.id] = [gun, (s && s[0] === gun ? s[1] : 0) + 1];
    durum.izin[g.id] = t + g.izinDk * 60000;
    await durumYaz();
    return true;
  },
  async ozet({ adres }) {
    const t = Date.now(), o = ortak(t);
    return {
      koruma: koruma(t), kilit: durum.kilit && durum.kilit.bitis > t ? durum.kilit : null,
      gruplar: ayar.gruplar.map(g => ({
        id: g.id, ad: g.ad, acik: g.acik, sinirDk: g.sinirDk, sinirTur: g.sinirTur,
        eslesir: !!adres && Kurallar.eslesir(g.siteler, adres), engelli: !!Kurallar.karar(g, o, t, ayar.gunBas),
        izinBitis: (durum.izin[g.id] || 0) > t ? durum.izin[g.id] : 0,
        gun: Kurallar.kullanilan({ sinirTur: "gun" }, o.kullanim[g.id], t, ayar.gunBas),
        hafta: Kurallar.kullanilan({ sinirTur: "hafta" }, o.kullanim[g.id], t, ayar.gunBas),
        donemde: Kurallar.kullanilan(g, o.kullanim[g.id], t, ayar.gunBas)
      }))
    };
  },
  async kilitle({ dakika, gruplar }) {
    const t = Date.now(), dk = Number(dakika);
    const var_ = (gruplar || []).filter(i => ayar.gruplar.some(g => g.id === i));
    if (!(dk >= 1 && dk <= 1440) || !var_.length) return false;
    const eski = durum.kilit && durum.kilit.bitis > t ? durum.kilit : null;
    // Kilit yalnız uzatılabilir; süren kilit kısaltılamaz, grup çıkarılamaz.
    durum.kilit = { bitis: Math.max(t + dk * 60000, eski ? eski.bitis : 0), gruplar: [...new Set([...var_, ...(eski ? eski.gruplar : [])])] };
    await durumYaz();
    esitle();
    for (const s of await browser.tabs.query({})) denetle(s.id, s.url);
    return true;
  },
  async ekran() {
    const d = esit.durum(), t = Date.now();
    return Esitle.ekranVeri({ id: d.id || "bu", ad: d.ad || "Bu tarayıcı", tur: "tarayici", ekran, ekranAralik: durum.ekranAralik }, esit.digerleri(), t, ayar.gunBas);
  },
  async simgeler() { return Object.fromEntries(Object.entries(simgeler || (await browser.storage.local.get("simgeler")).simgeler || {}).map(([k, x]) => [k, x.v])); },
  async gruba({ grup, satir }) {
    if (!ayar.gruplar.some(x => x.id === grup) || !Kurallar.satirCoz(satir)) return false;
    let oldu = false;
    await Ayar.degistir(y => {
      const g = y.gruplar.find(x => x.id === grup);
      if (!g) return null;
      if (!g.siteler.split("\n").map(x => x.trim()).includes(satir)) g.siteler = (g.siteler.trimEnd() + "\n" + satir).trim();
      oldu = true; return ayar = y;
    });
    return oldu;
  }
};
/* Yeni sürüm: Firefox/Zen eklentiyi updates.json'dan kendisi günceller; elle yüklenen Chrome eklentisi yalnız haber verebilir. */
let surumDurum = { yeni: null, hata: "", son: 0 };
const surumBilgi = () => ({ surum: browser.runtime.getManifest().version, yeni: surumDurum.yeni, hata: surumDurum.hata, yontem: CHROME ? "elle" : "tarayici", sayfa: Surum.SAYFA });
async function surumBak(sessiz) {
  if (!CHROME) return surumBilgi();
  surumDurum.son = Date.now();
  try {
    const eski = (await browser.storage.local.get("surumHaber")).surumHaber, yeni = await Surum.denetle(browser.runtime.getManifest().version);
    surumDurum = { ...surumDurum, yeni, hata: "" };
    if (yeni && sessiz && yeni !== eski) { await browser.storage.local.set({ surumHaber: yeni }); browser.notifications.create("surum", { type: "basic", iconUrl: browser.runtime.getURL("simge/128.png"), title: "Haypserfocus", message: `${yeni} sürümü çıktı. İndirmek için tıkla.` }); }
  } catch { surumDurum.hata = "Güncelleme denetlenemedi."; }
  return surumBilgi();
}
islem.surum = async () => surumBilgi();
islem.surumDenetle = () => surumBak(false);
if (CHROME) {
  setInterval(async () => { await hazir; if (ayar.guncelle && Date.now() - surumDurum.son > 12 * 36e5) surumBak(true); }, 60000);
  browser.notifications.onClicked.addListener(id => { if (id === "surum") browser.tabs.create({ url: Surum.SAYFA }); });
}
browser.runtime.onMessage.addListener((m, gonderen, yanit) => {
  if (gonderen.id !== browser.runtime.id || !m || !Object.hasOwn(islem, m.islem)) return;
  // Kilit, izin ve grup işlemleri yalnız eklentinin kendi sayfalarından kabul edilir.
  if (!(gonderen.url || "").startsWith(browser.runtime.getURL(""))) return;
  hazir.then(() => islem[m.islem](m, gonderen)).then(yanit, e => { console.error(e); yanit(null); });
  return true;
});

browser.storage.onChanged.addListener((d, alan) => {
  if (alan !== "local" || !d.ayar || !d.ayar.newValue) return;
  ayar = Ayar.duzelt(d.ayar.newValue);
  sonRozet = "";
  clearTimeout(esitZ); esitZ = setTimeout(esitle, 2000);
  browser.idle.setDetectionInterval(ayar.bostaSn);
});

menu.removeAll().then(() => menu.create({ id: "ekle", title: "Bu siteyi Haypserfocus'a ekle…", contexts: CHROME ? ["page"] : ["page", "tab"] }));
// Firefox açık sekmelere kendisi yerleştirir, Chrome yerleştirmez: ilk kurulumda açık sitelerde de çalışsın.
if (CHROME) browser.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== "install") return;
  for (const c of browser.runtime.getManifest().content_scripts) for (const s of await browser.tabs.query({ url: c.matches })) {
    const target = { tabId: s.id };
    browser.scripting.insertCSS({ target, files: c.css }).then(() => browser.scripting.executeScript({ target, files: c.js })).catch(() => {});
  }
});
menu.onClicked.addListener((b, s) => {
  const u = webAdres(b.pageUrl || s && s.url);
  browser.tabs.create({ url: browser.runtime.getURL("sayfalar/ayarlar.html") + (u ? "?ekle=" + encodeURIComponent(new URL(u).host.replace(/^www\./, "")) : "") + "#gruplar" });
});
