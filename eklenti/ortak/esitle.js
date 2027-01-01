"use strict";
/* Cihazlar arası eşitleme ve ekran süresi hesabı. Tarayıcı eklentisi API'si kullanmaz; eklenti ve Windows uygulaması
   ortak kullanır, Android karşılığı Esitle.kt'dir (test/vakalar.mjs ikisini karşılaştırır).
   Kayıtlar cihazda AES-GCM ile şifrelenir. Eşitleme kodu sunucu adresini ve anahtarı taşır; anahtar sunucuya gitmez.
   Her cihaz yalnız kendi "cihaz-<id>" kaydını yazar, "ayar" kaydı ortaktır ve çakışınca üç yönlü birleştirilir. */
const Esitle = (() => {
  const K = typeof Kurallar !== "undefined" ? Kurallar : require("./kurallar.js");
  const yazi = new TextEncoder(), GUN_SAKLA = 35, GUN_GONDER = 8, HEDEF_GONDER = 60, ARALIK_COK = 1000, ARALIK_GONDER = 15000;
  /* EN_BUYUK ve cihaz sınırı sunucu/kaynak/sunucu.js'teki değerlerdir; şifreli metnin uzunluğu ölçülür. */
  const EN_BUYUK = 300000;
  const AYAR_BUYUK = "Ayarlar eşitlenemeyecek kadar büyük; bu cihazdaki değişiklikler öbürlerine gitmiyor. Site listesini ya da özel CSS'i kısalt.";
  const KAYIT_BUYUK = "Bu cihazın süre kaydı eşitlenemeyecek kadar büyük; öbür cihazlar bu cihazın süresini görmüyor.";
  const CIHAZ_DOLU = "20 cihaz sınırı dolu; bu cihazın süresi öbürlerine gitmiyor. Kullanmadığın bir cihazı kaldır.";
  const b64 = u => { let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const b64coz = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

  /** Sunucu adresi: https, yalnız denemede yerel http. */
  function sunucuCoz(s) {
    try {
      const m = String(s || "").trim(), u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(m) ? m : "https://" + m);
      if (u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "localhost"].includes(u.hostname))) return null;
      return /^[a-z0-9.-]+$/.test(u.hostname) && (u.hostname.includes(".") || u.hostname === "localhost") ? u.origin : null;
    } catch { return null; }
  }
  function kodUret(sunucu, anahtar = crypto.getRandomValues(new Uint8Array(32))) {
    const s = sunucuCoz(sunucu);
    return s ? `hf1.${b64(yazi.encode(s))}.${b64(anahtar)}` : null;
  }
  function kodCoz(kod) {
    try {
      const [v, s, a, fazla] = String(kod || "").replace(/\s+/g, "").split(".");
      if (v !== "hf1" || fazla !== undefined) return null;
      const sunucu = sunucuCoz(new TextDecoder().decode(b64coz(s))), anahtar = b64coz(a);
      return sunucu && anahtar.length === 32 ? { sunucu, anahtar } : null;
    } catch { return null; }
  }
  async function anahtarlar(kod) {
    const c = kodCoz(kod);
    if (!c) throw new Error("kod");
    const ana = await crypto.subtle.importKey("raw", c.anahtar, "HKDF", false, ["deriveBits"]);
    const turet = async info => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: yazi.encode("haypserfocus"), info: yazi.encode(info) }, ana, 256));
    return { sunucu: c.sunucu, sifre: await crypto.subtle.importKey("raw", await turet("sifre"), "AES-GCM", false, ["encrypt", "decrypt"]), jeton: b64(await turet("giris")) };
  }
  /** Kayıt adı da doğrulanır: sunucu bir kaydı başkasının yerine koyamaz. */
  async function sifrele(a, ad, nesne, iv = crypto.getRandomValues(new Uint8Array(12))) {
    const v = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: yazi.encode(ad) }, a.sifre, yazi.encode(JSON.stringify(nesne))));
    return b64(iv) + "." + b64(v);
  }
  async function coz(a, ad, metin) {
    const [iv, v] = metin.split(".");
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64coz(iv), additionalData: yazi.encode(ad) }, a.sifre, b64coz(v))));
  }

  /* ---- Birleştirme ---- */
  const duzgun = x => Array.isArray(x) ? x.map(duzgun) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map(k => [k, duzgun(x[k])])) : x;
  const ayni = (a, b) => JSON.stringify(duzgun(a)) === JSON.stringify(duzgun(b));
  /** Alan alan: bu cihazda değişmeyen alan uzaktan, değişen alan buradan gelir. */
  function nesneBirles(taban, yerel, uzak) {
    const c = {};
    for (const k of new Set([...Object.keys(uzak), ...Object.keys(yerel)])) {
      const d = ayni(yerel[k], taban[k]) ? uzak[k] : yerel[k];
      if (d !== undefined) c[k] = d;
    }
    return c;
  }
  function ayarBirles(taban, yerel, uzak) {
    const bul = (a, id) => a.gruplar.find(g => g.id === id), katil = !taban;
    // İlk bağlanma: ortak ayar geçerli olur; bu cihazdaki fazladan gruplar ve seçilmiş uygulamalar korunur.
    const c = katil ? { ...uzak } : { ...nesneBirles(taban, yerel, uzak), siteler: nesneBirles(taban.siteler, yerel.siteler, uzak.siteler) };
    c.gruplar = [];
    for (const id of new Set([...uzak.gruplar, ...yerel.gruplar].map(g => g.id))) {
      const Y = bul(yerel, id), U = bul(uzak, id), T = taban && bul(taban, id);
      let g;
      if (katil) g = Y && U ? { ...U, uygulamalar: [...new Set([...U.uygulamalar || [], ...Y.uygulamalar || []])], programlar: [...new Set([...U.programlar || [], ...Y.programlar || []])] } : U || Y;
      else if (ayni(Y, T)) g = U;
      else if (!Y) g = ayni(U, T) ? undefined : U;
      else g = U && T ? nesneBirles(T, Y, U) : Y;
      if (g) c.gruplar.push(g);
    }
    return c;
  }

  /* ---- Aralıklar: sayılan sürenin hangi saniyelere düştüğü. İki cihaz aynı anda sayarsa o süre bir kez eklenir. ----
     Saniyeyle [baş, süre, boşluk, süre, boşluk, süre…]; boşluk bir önceki bitişe göredir. Eski sürümler göndermez, onların süresi olduğu gibi toplanır. */
  function aralikCoz(l, alt = 0) {
    const c = []; let x = 0;
    if (Array.isArray(l)) for (let i = 0; i + 1 < l.length; i += 2) { const a = x + l[i]; x = a + l[i + 1]; if (x > a && x > alt) c.push([a, x]); }
    return c;
  }
  const aralikYaz = c => { let x = 0; return c.flatMap(([a, b]) => { const y = [a - x, b - a]; x = b; return y; }); };
  /** t anında biten "gecen" saniyeyi kap[ad] listesine ekler; kesintisiz süre son aralığı uzatır. */
  function aralikEkle(kap, ad, t, gecen) {
    const l = kap[ad] = kap[ad] || [], bas = Math.round((t - gecen * 1000) / 1000), bit = Math.round(t / 1000), son = l.reduce((n, x) => n + x, 0);
    if (l.length && Math.abs(bas - son) <= 1) { l[l.length - 1] += Math.max(0, bit - son); return; }
    for (const k of Object.keys(kap)) { const c = aralikCoz(kap[k], bit - GUN_GONDER * 86400).slice(1 - ARALIK_COK); if (c.length || k === ad) kap[k] = aralikYaz(c); else delete kap[k]; }
    kap[ad].push(bas - kap[ad].reduce((n, x) => n + x, 0), bit - bas);
  }
  /** Kayıt sunucunun sınırını aşmasın: çok grupta her birinin yalnız en yeni aralıkları gider. */
  function aralikGonder(kap) {
    const l = Object.entries(kap), pay = Math.min(ARALIK_COK, Math.floor(ARALIK_GONDER / Math.max(1, l.length)));
    return Object.fromEntries(l.map(([k, x]) => [k, aralikYaz(aralikCoz(x).slice(-pay))]).filter(x => x[1].length));
  }
  /** Listelerin birleşimi; alt'tan öncesi kırpılır. */
  function aralikBirles(listeler, alt = 0) {
    const c = [];
    for (const [a, b] of listeler.flat().sort((x, y) => x[0] - y[0])) {
      const son = c[c.length - 1], bas = Math.max(a, alt);
      if (b <= bas) continue;
      if (son && bas <= son[1]) son[1] = Math.max(son[1], b); else c.push([bas, b]);
    }
    return c;
  }
  /** Cihazların aynı anda saydığı, düz toplamda fazladan duran saniye. */
  function fazla(listeler, alt = 0) {
    const uz = l => l.reduce((n, [a, b]) => n + Math.max(0, b - Math.max(a, alt)), 0), dolu = listeler.filter(l => l.length);
    return dolu.length < 2 ? 0 : dolu.reduce((n, l) => n + uz(l), 0) - uz(aralikBirles(dolu, alt));
  }

  /* ---- Ortak sayım ---- */
  /** Kendi kullanımı + öbür cihazların aynı dönemdeki kullanımı; aynı anda sayılan süre bir kez. Yalnız bugünkü dönemler döner. */
  function toplam(kendi, digerleri, t, gunBas = 0, aralik = {}) {
    const c = {}, hepsi = [{ kullanim: kendi, aralik }, ...digerleri], TUR = ["saat", "gun", "hafta"].map(tur => [tur, K.donem(tur, t, gunBas), K.donemBas(tur, t, gunBas) / 1000]);
    for (const id of new Set(hepsi.flatMap(d => Object.keys(d.kullanim || {})))) {
      const l = hepsi.filter(d => d.kullanim && d.kullanim[id]), ar = l.length > 1 ? l.map(d => aralikCoz(d.aralik && d.aralik[id], TUR[2][2])) : [];
      for (const [tur, d, bas] of TUR) {
        const sn = l.map(x => x.kullanim[id][tur]).filter(k => k && k[0] === d).map(k => k[1]);
        if (sn.length) (c[id] = c[id] || {})[tur] = [d, tekil(sn, sn.length > 1 ? fazla(ar, bas) : 0)];
      }
    }
    return c;
  }
  /** Fazlası düşülmüş toplam; en çok sayan cihazın altına inmez. */
  const tekil = (sn, fazlasi) => Math.max(0, ...sn, sn.reduce((n, x) => n + x, 0) - fazlasi);
  const izinSayisi = (kendi, digerleri, id, gun) => [kendi, ...digerleri.map(d => d.izinSayi || {})].reduce((n, s) => n + (s[id] && s[id][0] === gun ? s[id][1] : 0), 0);
  /** Kilit yalnız uzar: bütün cihazların süren kilitlerinin birleşimi. */
  function kilitBirles(kilitler, t) {
    const l = kilitler.filter(k => k && k.bitis > t);
    return l.length ? { bitis: Math.max(...l.map(k => k.bitis)), gruplar: [...new Set(l.flatMap(k => k.gruplar))] } : null;
  }

  /* ---- Ekran süresi: {gün: {hedef: saniye}} ---- */
  function ekranEkle(ekran, gun, hedef, sn) {
    const g = ekran[gun] = ekran[gun] || {};
    if (Object.keys(g).length > 500 && !g[hedef]) hedef = "diger";
    g[hedef] = (g[hedef] || 0) + sn;
    for (const k of Object.keys(ekran).sort((a, b) => sira(b) - sira(a)).slice(GUN_SAKLA)) delete ekran[k];
  }
  /** Gün anahtarı "2026-11-25" biçimindedir (ay sıfırdan başlar, Kurallar.donem). */
  const sira = gun => { const [y, a, g] = gun.split("-").map(Number); return y * 10000 + a * 100 + g; };
  function ekranGonder(ekran) {
    const c = {};
    for (const gun of Object.keys(ekran).sort((a, b) => sira(b) - sira(a)).slice(0, GUN_GONDER)) {
      const l = Object.entries(ekran[gun]).map(([h, s]) => [h, Math.round(s)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      c[gun] = Object.fromEntries(l.slice(0, HEDEF_GONDER));
      const fazla = l.slice(HEDEF_GONDER).reduce((n, x) => n + x[1], 0);
      if (fazla) c[gun].diger = (c[gun].diger || 0) + fazla;
    }
    return c;
  }
  /** Bir günün özeti. Tarayıcıdaki site süreleri bilgisayar programlarının içindedir; iki kez toplanmaz.
      Cihazların aynı anda kullanıldığı süre de bir kez eklenir; ortak: telefonla bilgisayarın birlikte kullanıldığı saniye. */
  function ekranOzet(kayitlar, gun) {
    const sec = (...tur) => kayitlar.filter(k => tur.includes(k.tur)), ar = l => l.map(k => aralikCoz(k.ekranAralik && k.ekranAralik[gun]));
    const top = l => tekil(l.map(k => Object.values(k.ekran && k.ekran[gun] || {}).reduce((x, y) => x + y, 0)), fazla(ar(l)));
    const telefon = top(sec("telefon")), bilgisayar = Math.max(top(sec("bilgisayar")), top(sec("tarayici"))), m = new Map();
    const toplam = tekil([telefon, bilgisayar], fazla([aralikBirles(ar(sec("telefon"))), aralikBirles(ar(sec("bilgisayar", "tarayici")))]));
    for (const k of kayitlar) for (const [h, sn] of Object.entries(k.ekran && k.ekran[gun] || {})) {
      const ad = h === "diger" ? "Diğer" : k.adlar && k.adlar[h] || h, an = k.tur + " " + ad, x = m.get(an) || { ad, tur: k.tur, kimlik: h, sn: 0 };
      x.sn += sn; m.set(an, x);
    }
    return { telefon, bilgisayar, toplam, ortak: telefon + bilgisayar - toplam, liste: [...m.values()].sort((a, b) => b.sn - a.sn) };
  }

  /* ---- Tur ---- */
  const yeni = (kod, tur, ad) => ({ kod, id: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join(""), ad, tur, sira: 0, ayarSira: 0, taban: null, okundu: false, digerleri: {}, son: 0, hata: "", uyari: "" });
  /** Bir eşitleme turu. st yerinde güncellenir. Döner: ortak ayar (değişmediyse aynısı).
      Sunucunun sınırını aşan ortak ayar ya da cihaz kaydı gönderilmez, gerisi sürer; nedeni st.uyari'da kalır. */
  async function tur(st, ayar, kayit, { cek = fetch, sil = null } = {}) {
    const a = await anahtarlar(st.kod), cihaz = "cihaz-" + st.id;
    let veri = null, kayitUyari = "", ayarBuyuk = false;
    if (kayit) {
      veri = await sifrele(a, cihaz, kayit);
      if (veri.length > EN_BUYUK) {   // aralıksız kayıt eski sürümünki gibi düz toplanır
        const { aralik, ekranAralik, ...kisa } = kayit;
        veri = await sifrele(a, cihaz, kisa);
        if (veri.length > EN_BUYUK) { veri = undefined; kayitUyari = KAYIT_BUYUK; }
      }
    }
    for (let i = 0; i < 4; i++) {
      // Silme cihaz kaydından önce gider: 20 cihaz doluyken açılan yere kendi kaydı aynı istekte sığar.
      const yaz = [];
      if (!i && sil) yaz.push({ ad: "cihaz-" + sil, veri: null });
      if (!i && veri !== undefined) yaz.push({ ad: cihaz, veri });
      // İlk turda önce ortak ayar okunur; yoksa bu cihazınki yazılır.
      let gonder = kayit && st.okundu && !ayni(ayar, st.taban) ? ayar : null;
      const sifreli = gonder && await sifrele(a, "ayar", gonder);
      ayarBuyuk = !!gonder && sifreli.length > EN_BUYUK;
      if (ayarBuyuk) gonder = null;
      if (gonder) yaz.push({ ad: "ayar", onceki: st.ayarSira, veri: sifreli });
      if (i && !yaz.length) break;
      const y = await cek(a.sunucu + "/v1/esitle", { method: "POST", headers: { authorization: "Bearer " + a.jeton, "content-type": "application/json" }, body: JSON.stringify({ bilinen: st.sira, yaz }), signal: AbortSignal.timeout(20000), cache: "no-store", credentials: "omit" });
      if (!y.ok) throw new Error(y.status === 403 ? "yetki" : "sunucu " + y.status);
      const c = await y.json();
      if (!kayit) return ayar;
      if (!i && sil) delete st.digerleri[sil];   // sunucu, bu istekte yazılan silmeyi geri göndermez
      if (!i && (c.red || []).includes(cihaz)) kayitUyari = CIHAZ_DOLU;
      if (c.sira < st.sira) { st.ayarSira = 0; st.taban = null; }   // sunucu sıfırlanmış
      if (gonder && c.yazilan.ayar) { st.taban = gonder; st.ayarSira = c.yazilan.ayar; }
      for (const k of c.kayitlar) {
        if (k.ad === "ayar") {
          const uzak = await coz(a, "ayar", k.veri);
          ayar = ayarBirles(st.taban, ayar, uzak); st.taban = uzak; st.ayarSira = k.sira;
        } else if (k.ad !== cihaz) {
          if (k.veri) st.digerleri[k.ad.slice(6)] = await coz(a, k.ad, k.veri); else delete st.digerleri[k.ad.slice(6)];
        }
      }
      st.sira = c.sira; st.okundu = true;
      if (ayni(ayar, st.taban)) break;
    }
    st.uyari = [ayarBuyuk && !ayni(ayar, st.taban) ? AYAR_BUYUK : "", kayitUyari].filter(Boolean).join(" ");
    return ayar;
  }
  const hataMetni = e => { const m = String(e && e.message || e); return m === "yetki" ? "Bu sunucu başka bir eşitleme koduyla kurulmuş." : m === "kod" ? "Eşitleme kodu bozuk." : m.startsWith("sunucu ") ? `Sunucu yanıt vermedi (${m.slice(7)}).` : "Sunucuya ulaşılamadı. Bağlantı gelince yeniden denenir."; };

  /** Eşitlemenin durumu ve sayfalardan gelen işlemler. o: {tur, depo:{yaz}, ayarAl, ayarKoy, kayit, degisti} */
  function servis(o, st = null) {
    let suren = null;
    const digerleri = () => st ? Object.values(st.digerleri) : [];
    const durum = () => st ? { acik: true, kod: st.kod, sunucu: kodCoz(st.kod).sunucu, id: st.id, ad: st.ad, tur: st.tur, son: st.son, hata: st.hata, uyari: st.uyari || "", cihazlar: digerleri().map(({ id, ad, tur, t }) => ({ id, ad, tur, t })) } : { acik: false };
    async function calistir(sil = null) {
      while (suren) await suren;
      if (!st) return false;
      const is = (async () => {
        const bu = st, kopya = structuredClone(st), once = structuredClone(o.ayarAl());
        try {
          const ortak = await tur(kopya, once, { id: bu.id, ad: bu.ad, tur: bu.tur, t: Date.now(), ...o.kayit() }, { sil });
          if (st !== bu) return false;
          st = kopya; st.son = Date.now(); st.hata = "";
          // İstek sürerken ayar değiştiyse o değişiklik de korunur.
          const simdi = o.ayarAl(), sonuc = ayni(simdi, once) ? ortak : ayarBirles(once, simdi, ortak);
          if (!ayni(sonuc, simdi)) await o.ayarKoy(sonuc, simdi);
          await o.degisti();
        } catch (e) { if (st === bu) st.hata = hataMetni(e); }
        if (st) await o.depo.yaz(st);
        return !!st && !st.hata;
      })();
      suren = is.finally(() => { suren = null; });
      return suren;
    }
    async function baslat(kod, ad) {
      while (suren) await suren;
      if (st) return { hata: "Bu cihaz zaten bağlı." };
      st = yeni(kod, o.tur, String(ad || "").trim().slice(0, 40) || o.ad);
      if (await calistir()) return durum();
      const { hata } = st; st = null; await o.depo.yaz(null);
      return { hata };
    }
    const islem = {
      async esitDurum() { return { ...durum(), onerilenAd: o.ad }; },
      async esitKur({ sunucu, ad }) { const kod = kodUret(sunucu); return kod ? baslat(kod, ad) : { hata: "Adres anlaşılmadı. Örnek: https://haypserfocus.adin.workers.dev" }; },
      async esitKatil({ kod, ad }) { return kodCoz(kod) ? baslat(String(kod).replace(/\s+/g, ""), ad) : { hata: "Bu bir eşitleme kodu değil. Kodu öbür cihazdan eksiksiz kopyala." }; },
      async esitSimdi() { await calistir(); return durum(); },
      async esitCihazSil({ id }) { if (!st || !st.digerleri[id]) return false; return calistir(id); },
      async esitAyril() {
        while (suren) await suren;
        if (!st) return true;
        const eski = st; st = null; await o.depo.yaz(null);
        // Sunucuya ulaşılamazsa kayıt orada kalır; öbür cihazdan kaldırılabilir.
        await tur(eski, null, null).catch(() => {});
        await o.degisti();
        return true;
      }
    };
    return { islem, calistir, digerleri, durum };
  }
  /** Ekran süresi sayfasının verisi: bu cihaz + öbürleri, son 7 gün. */
  function ekranVeri(kendi, digerleri, t, gunBas) {
    return { gunler: Array.from({ length: 7 }, (_, i) => K.donem("gun", t - (6 - i) * 864e5, gunBas)), kayitlar: [kendi, ...digerleri.map(({ id, ad, tur, adlar, ekran, ekranAralik }) => ({ id, ad, tur, adlar, ekran, ekranAralik }))] };
  }

  return { servis, ekranVeri, sunucuCoz, kodUret, kodCoz, anahtarlar, sifrele, coz, ayni, ayarBirles, aralikEkle, aralikGonder, toplam, izinSayisi, kilitBirles, ekranEkle, ekranGonder, ekranOzet, sira, yeni, tur, hataMetni };
})();
if (typeof module !== "undefined") module.exports = Esitle;
