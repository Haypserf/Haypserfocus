"use strict";
const $ = id => document.getElementById(id);
let a, ozet, acikGrup = null, ara = "", kapiGecti = false;
/* Android ve Windows uygulamaları aynı sayfayı kullanır; farkları platform.js içindeki Kabuk nesnesindedir. */
const KABUK = globalThis.Kabuk || null;
const ekle = new URLSearchParams(location.search).get("ekle");

/* Ayarı eşitleme de değiştirir. taban: "a"nın dayandığı son ortak hâl; kayıtta bu sayfanın değişikliği depodakiyle
   buna göre üçlü birleştirilir. gorulen: depoda en son görülen ayar. basarisiz: son kayıt yazılamadı, düzenleme hâlâ bekliyor.
   kapanis: pagehide'ın kaç kez yazdığı. */
let zaman = 0, taban, gorulen, bekleyen = 0, basarisiz = false, kapanis = 0, kuyruk = Promise.resolve();
function kaydet() { clearTimeout(zaman); zaman = setTimeout(kaydetSimdi, 250); menuCiz(); }
/** Kayıtlar sırayla yapılır: biri okurken öbürü yazarsa eski hâl geri gelebilir. */
function kaydetSimdi() {
  clearTimeout(zaman); zaman = 0; bekleyen++;
  return kuyruk = kuyruk.then(birKayit).catch(e => bildir("Kaydedilemedi: " + e.message, true)).finally(() => { bekleyen--; });
}
const yazdiklarim = new Set();
const birlestir = (benim, uzak) => Esitle.ayni(uzak, taban) ? benim : Ayar.duzelt(Esitle.ayarBirles(taban, benim, uzak));
/** Yazılacak hâli hazırlar; depoya düzeltilmiş kopya gider. taban hemen ilerler ki yazma sürerken yapılan değişiklik de birleşsin. */
function hazirla(uzak) {
  const benim = Ayar.duzelt(a), sonuc = birlestir(benim, uzak), eski = { taban, gorulen };
  taban = benim; gorulen = sonuc;
  // Uygulamalar kendi yazdığımızı geri bildirmez: yalnız son yazılan tutulur.
  if (globalThis.Kopru) yazdiklarim.clear();
  yazdiklarim.add(JSON.stringify(sonuc));
  return { benim, sonuc, eski };
}
function yazilamadi({ benim, sonuc, eski }) {
  basarisiz = true; yazdiklarim.delete(JSON.stringify(sonuc));
  if (taban === benim) taban = eski.taban;
  if (gorulen === sonuc) gorulen = eski.gorulen;
}
/* "a" yalnız depodan başka bir değişiklik geldiyse yenilenir: ekrandaki alanlar onun içindeki grup nesnelerine yazar. */
async function birKayit() {
  let k, once;
  try {
    // Okurken pagehide yazdıysa okunan eskidir: yeniden okunur.
    while (!k) { once = kapanis; await Ayar.degistir(uzak => once === kapanis ? (k = hazirla(uzak)).sonuc : null); }
  } catch (e) { if (k) yazilamadi(k); else basarisiz = true; throw e; }
  basarisiz = false; bildir("Kaydedildi");
  if (once === kapanis && !zaman && bekleyen === 1 && !Esitle.ayni(k.sonuc, k.benim)) { a = structuredClone(k.sonuc); taban = structuredClone(k.sonuc); ciz(); }
  ozetYenile();
}
/** Depodaki ayarı sayfaya alır; bekleyen düzenleme önce yazılır. Aynıysa "a" kalır: yanıt beklenirken çizilmiş alanlar ona yazıyor. */
async function yenidenOku() {
  if (zaman || basarisiz) await kaydetSimdi(); else await kuyruk;
  const y = await Ayar.oku();
  if (zaman || bekleyen || basarisiz) return;   // yazılmamış düzenleme var; kaydı birleştirecek
  const degisti = !a || !Esitle.ayni(y, Ayar.duzelt(a));
  taban = structuredClone(y); gorulen = structuredClone(y);
  if (!degisti) return;
  a = y;
  if (kapiGecti && yer() !== "esitleme") ciz();
}
let bildirZ = 0;
function bildir(metin, kal) {
  let b = $("bildirim");
  if (!b) document.body.append(b = el("div", { id: "bildirim", role: "status" }));
  b.textContent = metin; b.hidden = false;
  clearTimeout(bildirZ);
  if (!kal) bildirZ = setTimeout(() => { b.hidden = true; }, 1500);
}
/** Grup başlıklarındaki "şu an engelliyor" bilgisini tazeler. */
async function ozetYenile() { ozet = await iste("ozet"); document.dispatchEvent(new Event("ozet")); }
window.addEventListener("pagehide", () => {
  if (!zaman && !bekleyen && !basarisiz) return;
  clearTimeout(zaman); zaman = 0; kapanis++;
  // Eklentide sayfa, depo okunmadan ölebilir: son görülenle birleştirilir. Uygulamalarda okuma eşzamanlıdır, güncel ayar alınır.
  const j = globalThis.Kopru && Kopru.ayarOku();
  // Kilit beklenemez: doğrudan yazılır.
  const k = hazirla(j ? Ayar.duzelt(JSON.parse(j)) : gorulen);
  Ayar.yaz(k.sonuc).then(() => { basarisiz = false; }, () => yazilamadi(k));
});
browser.storage.onChanged.addListener((d, alan) => {
  if (alan !== "local" || !d.ayar || !kapiGecti) return;
  const yeni = Ayar.duzelt(d.ayar.newValue);
  if (yazdiklarim.delete(JSON.stringify(yeni))) return;
  yazdiklarim.clear(); gorulen = yeni;
  if (zaman || bekleyen) return;   // sayfaya dokunulmaz, kayıtta birleşecek
  if (basarisiz) { kaydetSimdi(); return; }
  a = structuredClone(yeni); taban = structuredClone(yeni); ciz();
});

const yer = () => location.hash.slice(1) || (KABUK ? "gruplar" : "site-yt");
window.addEventListener("hashchange", () => { if (kapiGecti) { ciz(); scrollTo(0, 0); } });

function menuCiz() {
  const y = yer(), bag = (id, ad, sayi) => el("a", { href: "#" + id, "aria-current": y === id ? "page" : null }, ad, sayi ? el("span", { title: "Açık olan" }, String(sayi)) : null);
  $("menu").replaceChildren(
    el("div", { className: "marka" }, el("img", { src: "../simge/simge.svg", alt: "" }), "Haypserfocus"),
    bag("gruplar", "Engelleme grupları", a.gruplar.filter(g => g.acik).length), bag("genel", "Genel"), bag("esitleme", "Eşitleme"), el("a", { href: "ekran.html" }, "Ekran süresi"),
    KABUK ? "" : el("h2", {}, "Site özellikleri"),
    ...(KABUK ? [] : Ozellikler.siteler).map(s => bag("site-" + s.id, s.ad, Object.keys(a.siteler).filter(i => i.startsWith(s.id + "-")).length)));
}

function siteCiz(s) {
  const govde = el("div");
  const doldur = () => {
    const q = Kurallar.duz(ara.trim());
    const b = s.bolumler.map(([ad, l]) => [ad, l.filter(o => !q || Kurallar.duz(o.ad + " " + ad).includes(q))]).filter(x => x[1].length);
    govde.replaceChildren(...b.map(([ad, l]) => el("section", { className: "bolum" }, el("h2", {}, ad),
      l.map(o => anahtar(o.ad, !!a.siteler[o.id], d => { if (d) a.siteler[o.id] = true; else delete a.siteler[o.id]; kaydet(); }, { ipucu: o.ipucu, kimlik: o.id })))));
    if (!b.length) govde.append(el("p", { className: "soluk", style: "margin-top:26px" }, "Eşleşen özellik yok."));
  };
  doldur();
  return [el("h1", {}, s.ad), el("p", {}, Ayar.kapaliNeden(a) ? [el("span", { className: "hata" }, Ayar.kapaliNeden(a)), " Seçimlerin yine kaydedilir. ", el("a", { href: "#genel" }, "Genel ayarlar")] : "Açtığın özellikler sayfayı yenilemeden uygulanır."),
    el("input", { type: "search", placeholder: "Özellik ara", "aria-label": "Özellik ara", value: ara, oninput: e => { ara = e.target.value; doldur(); } }), govde];
}

let sira = 0;
function alan(ad, girdi, ipucu, hata) {
  const id = girdi.id || (girdi.id = "a" + ++sira);
  return el("div", { className: "alan" }, el("label", { htmlFor: id }, ad), girdi, hata || null, ipucu ? el("small", {}, ipucu) : null);
}
const gunSec = (l, degisti) => el("div", { className: "gunler", role: "group", "aria-label": "Günler" }, [1, 2, 3, 4, 5, 6, 0].map(g =>
  el("label", {}, el("input", { type: "checkbox", checked: l.includes(g), onchange: e => { const i = l.indexOf(g); if (e.target.checked && i < 0) l.push(g); else if (i >= 0) l.splice(i, 1); degisti(); } }), el("span", {}, Kurallar.GUN_AD[g]))));
function saatAlani(nesne, ad, ipucu) {
  const h = el("span", { className: "hata", hidden: Kurallar.saatCoz(nesne.saatler) !== null, role: "alert" }, "Saat anlaşılmadı. Örnek: 09:00-12:30, 14:00-18:00");
  return alan(ad, el("input", { type: "text", value: nesne.saatler, placeholder: "09:00-12:30, 14:00-18:00", oninput: e => { nesne.saatler = e.target.value; h.hidden = Kurallar.saatCoz(nesne.saatler) !== null; kaydet(); } }), ipucu, h);
}
const sayiG = (n, k, min, max, etiket) => el("input", { type: "number", min, max, value: n[k], "aria-label": etiket, onchange: e => { const v = e.target.value === "" ? min : Math.min(max, Math.max(min, +e.target.value || 0)); e.target.value = n[k] = v; kaydet(); } });
const secG = (n, k, s, etiket, sonra) => el("select", { "aria-label": etiket, onchange: e => { n[k] = e.target.value; kaydet(); if (sonra) sonra(); } }, Object.entries(s).map(([d, ad]) => el("option", { value: d, selected: n[k] === d }, ad)));

/** Yalnız uyarı için: "instagram" gibi noktasız ya da boşluklu satırları yakalar. */
function gecerliSite(s) {
  const k = Kurallar.satirCoz(s);
  if (!k) return false;
  if (k.hepsi || k.kelime) return true;
  const adres = s.replace(/^\+\s*/, "").replace(/\s+#.*$/, "").replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  return !/\s/.test(adres) && /[.:]|^localhost$/.test(adres.split("/")[0]);
}
function grupOzet(g) {
  const o = ozet.gruplar.find(x => x.id === g.id), p = [];
  if (g.saatler.trim()) p.push(g.saatler.trim());
  if (g.sinirDk) p.push(`${{ gun: "günde", saat: "saatte", hafta: "haftada" }[g.sinirTur]} ${g.sinirDk} dk`);
  if (!p.length) p.push("her zaman");
  const durum = !g.acik ? "kapalı" : !g.siteler.trim() && !(KABUK && KABUK.secili(g).length) ? (KABUK ? "uygulama ya da site yok" : "site yok") : !o ? "" : o.engelli ? "şu an engelliyor" : o.izinBitis ? `izinli, bitiş ${saatYaz(o.izinBitis)}` : "şu an engellemiyor";
  return (durum && durum + " · ") + p.join(g.birlesim === "ve" ? " ve " : " ya da ") + (o && o.gun >= 1 ? ` · bugün ${Kurallar.sure(o.gun)}` : "");
}
function grupCiz(g) {
  const ad = el("b", {}, g.ad), oz = el("span", { className: "soluk kucuk esne" }, grupOzet(g));
  const guncelle = () => { ad.textContent = g.ad; oz.textContent = grupOzet(g); };
  document.addEventListener("ozet", function f() { if (oz.isConnected) guncelle(); else document.removeEventListener("ozet", f); });
  const siteHata = el("span", { className: "hata", role: "alert" });
  const siteBak = () => { const k = g.siteler.split("\n").map(x => x.trim()).filter(x => x && !x.startsWith("#") && !gecerliSite(x)); siteHata.hidden = !k.length; siteHata.textContent = `Adres gibi görünmüyor: ${k.join(", ")}. Örnek: instagram.com`; };
  siteBak();
  const ek = el("div");
  const bicim = () => ek.replaceChildren(...{
    engelle: [alan("Engel sayfasındaki mesaj", el("textarea", { value: g.mesaj, rows: 2, style: "min-height:64px", placeholder: "Kendine bir not (isteğe bağlı)", oninput: e => { g.mesaj = e.target.value; kaydet(); } }))],
    beklet: [el("div", { className: "alan satir sar" }, sayiG(g, "bekleSn", 1, 3600, "Bekleme saniyesi"), "sn bekle, sonra", sayiG(g, "izinDk", 1, 240, "Açık kalma dakikası"), "dk açık kalsın")],
    yonlendir: [alan("Yönlendirilecek adres", el("input", { type: "text", value: g.yonAdres, placeholder: "https://ornek.com", oninput: e => { g.yonAdres = e.target.value; kaydet(); } }), KABUK ? "Yalnız sitelerde işler; uygulamalarda engel ekranı açılır." : "Boş ya da engelli bir adresse engel sayfası açılır.")],
    kapat: []
  }[g.bicim]);
  bicim();
  const sil = el("button", { className: "dugme sade" }, "Grubu sil");
  let emin = false;
  sil.onclick = () => {
    if (!emin) { emin = true; sil.textContent = "Silmek için bir daha bas"; setTimeout(() => { emin = false; sil.textContent = "Grubu sil"; }, 4000); return; }
    a.gruplar = a.gruplar.filter(x => x !== g); kaydet(); ciz();
  };
  const ac = anahtar("", g.acik, d => { g.acik = d; kaydet(); });
  ac.querySelector("input").setAttribute("aria-label", g.ad + " açık");
  ac.addEventListener("click", e => e.stopPropagation());
  const d = el("details", { className: "grup", open: acikGrup === g.id, "data-id": g.id }, el("summary", {}, ac, ad, oz),
    el("div", { className: "govde", oninput: guncelle, onchange: guncelle },
      alan("Grup adı", el("input", { type: "text", value: g.ad, maxLength: 80, oninput: e => { g.ad = e.target.value; kaydet(); } })),
      KABUK ? KABUK.uygulamaAlani(g, () => { kaydet(); guncelle(); }) : "",
      alan("Siteler", el("textarea", { value: g.siteler, spellcheck: false, rows: 6, placeholder: "instagram.com\nyoutube.com/shorts\n+youtube.com/watch\n~bahis", oninput: e => { g.siteler = e.target.value; siteBak(); kaydet(); } }),
        "Her satıra bir site. Alt alan adları dahildir. youtube.com/shorts yalnız o bölümü, * her siteyi, +site.com istisnayı, ~kelime adresinde o kelime geçenleri anlatır." + (KABUK && KABUK.siteNotu || ""), siteHata),
      el("div", { className: "alan" }, el("div", { className: "ad" }, "Günler"), gunSec(g.gunler, kaydet)),
      saatAlani(g, "Engelleme saatleri", "Boşsa saat kuralı yoktur. 22:00-06:00 gibi gece yarısını aşabilir."),
      el("div", { className: "alan" }, el("div", { className: "ad" }, "Süre sınırı"), el("div", { className: "satir sar" }, secG(g, "sinirTur", { gun: "Günde", saat: "Saatte", hafta: "Haftada" }, "Süre dönemi"), sayiG(g, "sinirDk", 0, 10080, "Dakika"), "dakika"), el("small", {}, "0 ise süre sınırı yoktur. Saat ve süre ikisi de boşsa grup seçili günlerde hep kapalıdır.")),
      alan("İkisi birden doluysa", secG(g, "birlesim", { veya: "Saat geldiğinde ya da süre dolduğunda engelle", ve: "Yalnız o saatlerde süre dolunca engelle" }, "Birleşim")),
      alan("Engellenince", secG(g, "bicim", { engelle: "Engel sayfasını göster", beklet: "Beklettikten sonra aç", yonlendir: "Başka adrese yönlendir", kapat: KABUK ? KABUK.kapatAd : "Sekmeyi kapat" }, "Engelleme biçimi", bicim)), ek,
      el("div", { className: "alan" }, el("div", { className: "ad" }, "Geçici izin"), el("div", { className: "satir sar" }, "Günde", sayiG(g, "izinSayi", 0, 50, "Günlük izin sayısı"), "kez", sayiG(g, "izinDk", 1, 240, "İzin dakikası"), "dk"), el("small", {}, "Engel sayfasındaki düğmeyle alınır. 0 ise izin yoktur.")),
      anahtar("Engel sürerken ayarları kilitle", g.ayarKoru, d => { g.ayarKoru = d; kaydet(); }, { ipucu: "Hiç açılmayan (7/24) gruplarda işlemez, yoksa ayarlara bir daha giremezdin." }),
      el("div", {}, sil)));
  d.addEventListener("toggle", () => { if (d.open) acikGrup = g.id; else if (acikGrup === g.id) acikGrup = null; });
  return d;
}
function gruplarCiz() {
  return [el("h1", {}, "Engelleme grupları"), el("p", {}, KABUK ? "Uygulamaları ve siteleri gruplara ayır; her grubun kendi günü, saati ve süre sınırı olur. Süre yalnız ekranda açıkken sayılır." : "Siteleri gruplara ayır; her grubun kendi günü, saati ve süre sınırı olur. Süre yalnız sekme öndeyken sayılır."),
    ...a.gruplar.map(grupCiz),
    el("button", { className: "dugme ana", onclick: () => { const g = Ayar.grupYeni(); a.gruplar.push(g); acikGrup = g.id; kaydet(); ciz(); document.querySelector(`[data-id="${g.id}"]`).scrollIntoView({ block: "center" }); } }, "Grup ekle")];
}

/** Sürüm ve güncelleme. yontem: "tarayici" (kendisi günceller), "elle" (indirme sayfası), "kur" (uygulama kurar). */
function surumCiz() {
  const k = el("div", { style: "display:grid;gap:12px" }); let z = 0;
  const ciz = d => {
    if (!d) return;
    clearTimeout(z);
    const durum = d.asama === "iniyor" ? `${d.yeni} iniyor… %${d.yuzde || 0}` : d.hata ? d.hata : d.yeni ? `Yeni sürüm: ${d.yeni}` : d.bakildi ? "En yeni sürüm kurulu." : "";
    k.replaceChildren(el("p", {}, `Kurulu sürüm ${d.surum}`, durum ? el("span", { className: "soluk" }, ` · ${durum}`) : null),
      d.yontem === "tarayici" ? el("p", { className: "soluk kucuk" }, "Tarayıcı yeni sürümü kendisi kurar. Hemen denetlemek için eklentiler sayfasındaki güncelleme düğmesini kullan.")
        : anahtar("Yeni sürümü kendiliğinden denetle", a.guncelle, x => { a.guncelle = x; kaydet(); }, { ipucu: "GitHub'a günde iki kez bakar." }),
      d.yontem === "tarayici" ? "" : el("div", { className: "satir sar" },
        d.yeni && d.yontem === "elle" ? el("a", { className: "dugme ana", href: d.sayfa, target: "_blank" }, "İndirme sayfasını aç") : null,
        d.yeni && d.yontem === "kur" ? el("button", { className: "dugme ana", disabled: d.asama === "iniyor", onclick: async () => ciz(await iste("surumKur")) }, d.asama === "hazir" ? "Kur ve yeniden başlat" : "Güncelle") : null,
        el("button", { className: "dugme", disabled: d.asama === "iniyor", onclick: async e => { e.target.disabled = true; e.target.textContent = "Bakılıyor…"; const s = await iste("surumDenetle"); ciz(s && { ...s, bakildi: true }); } }, "Şimdi denetle")));
    if (d.asama === "iniyor" || d.asama === "bakiyor") z = setTimeout(async () => { if (k.isConnected) ciz({ ...await iste("surum"), bakildi: true }); }, 1000);
  };
  iste("surum").then(ciz);
  return k;
}
function genelCiz() {
  const z = a.zaman, durum = el("p", { className: "soluk", role: "status" });
  const dosya = el("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async e => {
    try {
      const v = JSON.parse(await e.target.files[0].text());
      if (!v || !Array.isArray(v.gruplar) || !v.siteler) throw 0;
      a = Ayar.duzelt(KABUK ? KABUK.yedekBirlestir(v, a) : v); await kaydetSimdi(); ciz();
    } catch { durum.textContent = "Bu dosya bir Haypserfocus yedeği değil; ayarların değişmedi."; }
  } });
  const bolum = (ad, ...c) => el("section", { className: "bolum" }, el("h2", {}, ad), el("div", { style: "display:grid;gap:14px;padding-top:8px" }, ...c));
  return [el("h1", {}, "Genel"), el("p", {}, KABUK ? "Bütün grupları ilgilendiren ayarlar." : "Bütün siteleri ilgilendiren ayarlar."),
    ...(KABUK ? [] : [
    bolum("Site özellikleri",
      anahtar("Site özellikleri açık", a.acik, d => { a.acik = d; kaydet(); }, { ipucu: "Engelleme gruplarını etkilemez." }),
      anahtar("Yalnız belirli saatlerde uygula", z.acik, d => { z.acik = d; kaydet(); }),
      gunSec(z.gunler, kaydet), saatAlani(z, "Saatler"),
      anahtar("Bu saatlerde güç düğmesine izin ver", z.gucIzin, d => { z.gucIzin = d; kaydet(); }, { ipucu: "Kapalıysa o saatlerde özellikler tek düğmeyle kapatılamaz." })),
    bolum("Engelli kelimeler", alan("Kelimeler", el("textarea", { value: a.kelimeler, placeholder: "tepki\ntransfer", oninput: e => { a.kelimeler = e.target.value; kaydet(); } }), "Her satıra bir kelime. Büyük/küçük harf ve Türkçe harf farkı yok sayılır. Hangi sitede uygulanacağını o sitenin sayfasından seç.")),
    bolum("Kendi gizleme kuralların", alan("Kurallar", el("textarea", { value: a.ozelCss, spellcheck: false, placeholder: "ornek.com ## .oneriler", oninput: e => { a.ozelCss = e.target.value; kaydet(); } }), "site ## CSS seçicisi. Her sitede çalışır; sayfa yenilenince uygulanır."))]),
    bolum("Ayar kilidi",
      alan("Bu sayfaya girerken", secG(a.kilit, "tur", { yok: "Kilit yok", sayac: "Geri sayım beklet", kod: "Uzun bir kod yazdır" }, "Kilit türü", ciz)),
      a.kilit.tur === "sayac" ? el("div", { className: "satir" }, sayiG(a.kilit, "sn", 5, 600, "Geri sayım saniyesi"), "saniye") : null),
    bolum("Sayaç ve uyarı",
      KABUK ? "" : anahtar("Simgede kalan süreyi göster", a.rozet, d => { a.rozet = d; kaydet(); }),
      el("div", { className: "satir sar" }, "Süre dolmadan", sayiG(a, "uyariDk", 0, 60, "Uyarı dakikası"), "dk önce bildir (0: bildirme)"),
      el("div", { className: "satir sar" }, "Yeni gün saat", sayiG(a, "gunBas", 0, 12, "Gün başlangıç saati"), "olunca başlasın"),
      KABUK ? "" : el("div", { className: "satir sar" }, sayiG(a, "bostaSn", 15, 3600, "Boşta saniyesi"), "sn hareketsizlikten sonra süre sayma (ses çalıyorsa sayar)")),
    bolum("Güncelleme", surumCiz()),
    bolum("Yedek", el("div", { className: "satir sar" },
      el("button", { className: "dugme", onclick: () => { if (KABUK) return KABUK.disaAktar(JSON.stringify(a, null, 2)); const u = URL.createObjectURL(new Blob([JSON.stringify(a, null, 2)], { type: "application/json" })); el("a", { href: u, download: "haypserfocus-yedek.json" }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } }, "Ayarları dışa aktar"),
      el("button", { className: "dugme", onclick: () => dosya.click() }, "Yedekten yükle"), dosya), durum)];
}

const TUR_AD = { tarayici: "Tarayıcı", telefon: "Telefon", bilgisayar: "Bilgisayar" };
function esitCiz() {
  const govde = el("div");
  const once = t => { const d = Math.max(0, Date.now() - t) / 60000; return !t ? "henüz eşitlenmedi" : d < 1.5 ? "az önce" : d < 60 ? `${Math.round(d)} dk önce` : d < 1440 ? `${Math.round(d / 60)} sa önce` : `${Math.round(d / 1440)} gün önce`; };
  const hata = el("p", { className: "hata", role: "alert", hidden: true });
  const hataYaz = m => { hata.textContent = m || ""; hata.hidden = !m; };
  /** İşlem sürerken düğmeyi kilitler; telefonda köprü çağrısı sayfayı durdurduğu için önce yazı çizilir. */
  const calis = async (d, is) => { const ad = d.textContent; d.disabled = true; d.textContent = "Bağlanıyor…"; hataYaz(""); await new Promise(g => setTimeout(g, 60)); try { return await is(); } finally { d.disabled = false; d.textContent = ad; } };
  const ciftBas = (ad, onay, is) => { const d = el("button", { className: "dugme sade" }, ad); let emin = false; d.onclick = async () => { if (!emin) { emin = true; d.textContent = onay; setTimeout(() => { emin = false; d.textContent = ad; }, 4000); return; } await calis(d, is); }; return d; };
  function bagsiz(d) {
    const ad = el("input", { type: "text", value: d.onerilenAd || "", maxLength: 40 }), kod = el("textarea", { rows: 3, spellcheck: false, autocomplete: "off", style: "min-height:84px" }), sunucu = el("input", { type: "text", placeholder: "https://haypserfocus.adin.workers.dev", spellcheck: false, autocomplete: "off", inputMode: "url" });
    const yap = (islem, ek) => async e => { const y = await calis(e.target, () => iste(islem, { ...ek(), ad: ad.value })); if (!y || y.hata) { hataYaz(y ? y.hata : "Olmadı, yeniden dene."); return; } await yenidenOku(); menuCiz(); dugum(y); };
    govde.replaceChildren(alan("Bu cihazın adı", ad), hata,
      el("section", { className: "bolum" }, el("h2", {}, "Başka cihazda kurulu"), alan("Eşitleme kodu", kod, "Kurulu cihazda bu sayfadaki kodu kopyalayıp buraya yapıştır. Ortak ayarlar bu cihaza gelir; buradaki fazladan gruplar korunur."), el("button", { className: "dugme ana", style: "margin-top:12px", onclick: yap("esitKatil", () => ({ kod: kod.value })) }, "Bağlan")),
      el("section", { className: "bolum" }, el("h2", {}, "İlk cihaz"), alan("Sunucu adresi", sunucu, "Kendi Cloudflare hesabına kurduğun sunucunun adresi. Kurulum adımları depodaki sunucu/OKU.md dosyasında."), el("button", { className: "dugme", style: "margin-top:12px", onclick: yap("esitKur", () => ({ sunucu: sunucu.value })) }, "Eşitlemeyi başlat")));
  }
  function bagli(d) {
    const kod = el("textarea", { readOnly: true, rows: 3, value: d.kod, "aria-label": "Eşitleme kodu", style: "min-height:84px", hidden: true });
    const goster = el("button", { className: "dugme", onclick: () => { kod.hidden = !kod.hidden; goster.textContent = kod.hidden ? "Kodu göster" : "Kodu gizle"; } }, "Kodu göster");
    const kopya = el("button", { className: "dugme ana", onclick: async () => { try { if (KABUK && KABUK.kopyala) KABUK.kopyala(d.kod); else await navigator.clipboard.writeText(d.kod); bildir("Kod kopyalandı"); } catch { kod.hidden = false; kod.select(); } } }, "Kodu kopyala");
    const satir = (c, ek) => el("div", { className: "satir cihaz" }, el("div", { className: "esne" }, el("b", {}, c.ad), el("div", { className: "soluk kucuk" }, `${TUR_AD[c.tur] || c.tur}, ${ek}`)), c.id !== d.id ? ciftBas("Kaldır", "Emin misin?", async () => { await iste("esitCihazSil", { id: c.id }); dugum(await iste("esitDurum")); }) : null);
    hataYaz(d.hata || d.uyari);
    govde.replaceChildren(hata,
      el("section", { className: "bolum" }, el("h2", {}, "Cihazlar"), satir(d, `bu cihaz, son eşitleme ${once(d.son)}`), d.cihazlar.map(c => satir(c, once(c.t))),
        el("button", { className: "dugme", style: "margin-top:12px", onclick: async e => { await calis(e.target, () => iste("esitSimdi")); await yenidenOku(); menuCiz(); dugum(await iste("esitDurum")); } }, "Şimdi eşitle")),
      el("section", { className: "bolum" }, el("h2", {}, "Cihaz ekle"), el("p", { className: "soluk", style: "margin:8px 0 12px" }, "Kodu yeni cihazdaki Haypserfocus'ta Eşitleme sayfasına yapıştır. Kodu bilen herkes ayarlarını ve ekran süreni görebilir; kimseyle paylaşma."), el("div", { className: "satir sar" }, kopya, goster), el("div", { style: "margin-top:12px" }, kod)),
      el("section", { className: "bolum" }, el("h2", {}, "Bağlantıyı kes"), el("p", { className: "soluk", style: "margin:8px 0 4px" }, "Bu cihazdaki ayarlar kalır, artık eşitlenmez."), ciftBas("Bu cihazı ayır", "Ayırmak için bir daha bas", async () => { await iste("esitAyril"); dugum(await iste("esitDurum")); })));
  }
  const dugum = d => d.acik ? bagli(d) : bagsiz(d);
  iste("esitDurum").then(dugum);
  return [el("h1", {}, "Eşitleme"), el("p", {}, "Gruplar, kilit, kullanılan süre ve ekran süresi cihazların arasında ortak olur. Bilgiler cihazda şifrelenir; sunucu içeriği göremez."), govde];
}

function ciz() {
  menuCiz();
  const y = yer(), s = Ozellikler.siteler.find(s => "site-" + s.id === y);
  $("icerik").replaceChildren(...(s ? siteCiz(s) : y === "genel" ? genelCiz() : y === "esitleme" ? esitCiz() : gruplarCiz()));
}

/* Sayfaya girmeden önceki kapı: süren kilit > geri sayım/kod */
function kapi() {
  return new Promise(gec => {
    const k = el("div", { id: "kapi" });
    $("menu").replaceChildren(el("div", { className: "marka" }, el("img", { src: "../simge/simge.svg", alt: "" }), "Haypserfocus"));
    $("icerik").replaceChildren(k);
    if (ozet.koruma) {
      k.append(el("h1", {}, "Ayarlar şimdilik kilitli"), el("p", {}, (ozet.koruma.neden === "kilit" ? "Kendi koyduğun kilit sürüyor." : `“${ozet.koruma.ad}” engeli sürüyor.`) + ` Açılış: ${saatYaz(ozet.koruma.bitis)}.`));
      const z = setInterval(async () => { ozet = await iste("ozet"); if (!ozet.koruma) { clearInterval(z); gec(kapi()); } }, 5000);
      return;
    }
    if (a.kilit.tur === "sayac") {
      let n = a.kilit.sn;
      const s = el("div", { className: "say", role: "timer" }, String(n));
      k.append(el("h1", {}, "Gerçekten değiştirmek istiyor musun?"), el("p", {}, "Süre bitince ayarlar açılır. Bu sekmeden ayrılırsan sayaç durur."), s);
      const z = setInterval(() => { if (document.hidden) return; s.textContent = --n; if (n <= 0) { clearInterval(z); gec(); } }, 1000);
      return;
    }
    if (a.kilit.tur === "kod") {
      const h = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", kod = [...crypto.getRandomValues(new Uint8Array(32))].map(b => h[b % h.length]).join("");
      const i = el("input", { type: "text", autocomplete: "off", spellcheck: false, "aria-label": "Kod", onpaste: e => e.preventDefault(), ondrop: e => e.preventDefault(), oninput: e => { if (e.target.value === kod) gec(); } });
      k.append(el("h1", {}, "Ayarları açmak için kodu yaz"), el("p", {}, "Yapıştırma kapalı."), el("div", { className: "kod" }, kod), i);
      i.focus();
      return;
    }
    gec();
  });
}

(async () => {
  await yenidenOku(); ozet = await iste("ozet");
  await kapi();
  await yenidenOku(); kapiGecti = true;
  if (ekle) {
    history.replaceState(null, "", location.pathname + "#gruplar");
    const g = Ayar.grupYeni({ ad: ekle, siteler: ekle, acik: false });
    a.gruplar.push(g); acikGrup = g.id; kaydet();
  }
  ciz();
  // Sayfa açıkken kilit başlarsa ayarlar da kapanır.
  setInterval(async () => { await ozetYenile(); if (ozet.koruma && ozet.koruma.neden === "kilit") location.reload(); }, 5000);
})();
