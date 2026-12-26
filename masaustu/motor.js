"use strict";
/* Windows uygulamasının sayaç ve engel kararı; eklenti/arka/arka.js ve Android'deki Motor.kt'nin karşılığı. Electron'a bağlı değildir.
   Kurallar, Ayar ve Esitle yuz/ortak içinden gelir. depo: {oku(ad), yaz(ad, nesne)} */
module.exports = function motorKur({ Kurallar, Ayar, Esitle }, { depo, cihazAd, simdi = Date.now, degisti = () => {} }) {
  let ayar = Ayar.duzelt(depo.oku("ayar")), durum = { kullanim: {}, izin: {}, izinSayi: {}, kilit: null, aralik: {}, ekranAralik: {}, ...depo.oku("durum") }, ekran = depo.oku("ekran") || {}, kirli = false;
  const programlar = depo.oku("programlar") || {};   // {"steam.exe": {ad, yol}}
  const uyarilan = {}, bekleyen = {};
  const durumYaz = () => { kirli = false; depo.yaz("durum", durum); depo.yaz("ekran", ekran); };
  const ayarKoy = a => { ayar = Ayar.duzelt(a); depo.yaz("ayar", ayar); };
  if (!depo.oku("ayar")) ayarKoy(ayar);
  const adlar = e => Object.fromEntries([...new Set(Object.values(e).flatMap(Object.keys))].filter(p => programlar[p]).map(p => [p, programlar[p].ad || p.replace(/\.exe$/, "")]));

  const esit = Esitle.servis({
    tur: "bilgisayar", ad: cihazAd, depo: { yaz: st => depo.yaz("esit", st) }, ayarAl: () => ayar, ayarKoy,
    kayit: () => { const e = Esitle.ekranGonder(ekran); return { kullanim: durum.kullanim, izinSayi: durum.izinSayi, kilit: durum.kilit, ekran: e, adlar: adlar(e), aralik: Esitle.aralikGonder(durum.aralik), ekranAralik: Esitle.aralikGonder(durum.ekranAralik) }; },
    degisti: () => { durum.kilit = Esitle.kilitBirles([durum.kilit, ...esit.digerleri().map(x => x.kilit)], simdi()); durumYaz(); }
  }, depo.oku("esit"));

  const ortak = t => ({ ...durum, kullanim: Esitle.toplam(durum.kullanim, esit.digerleri(), t, ayar.gunBas, durum.aralik) });
  const bul = id => ayar.gruplar.find(g => g.id === id);
  const kilitli = (g, t) => !!durum.kilit && durum.kilit.bitis > t && durum.kilit.gruplar.includes(g.id);
  const izinKalan = (g, t) => Math.max(0, g.izinSayi - Esitle.izinSayisi(durum.izinSayi, esit.digerleri(), g.id, Kurallar.donem("gun", t, ayar.gunBas)));
  const izinVer = (g, t) => { durum.izin[g.id] = t + g.izinDk * 60000; durumYaz(); return true; };

  /** Programı engelleyen ilk grup; "beklet" en zayıf biçimdir. */
  function engelBul(program) {
    const t = simdi(), o = ortak(t); let bekleten = null;
    for (const g of ayar.gruplar) {
      if (!g.programlar.includes(program)) continue;
      const k = Kurallar.karar(g, o, t, ayar.gunBas);
      if (!k) continue;
      if (g.bicim === "beklet" && k.neden !== "kilit") bekleten = bekleten || { grup: g, neden: k.neden }; else return { grup: g, neden: k.neden };
    }
    return bekleten;
  }
  /** Öndeki programa geçen süreyi yazar; süresi dolmak üzere olan grupları döndürür. */
  function say(program, gecen) {
    const t = simdi(), uyarilar = [], gun = Kurallar.donem("gun", t, ayar.gunBas);
    Esitle.ekranEkle(ekran, gun, program, gecen); Esitle.aralikEkle(durum.ekranAralik, gun, t, gecen); kirli = true;
    for (const g of ayar.gruplar) {
      if (!g.programlar.includes(program) || !Kurallar.sayar(g, t)) continue;
      const k = durum.kullanim[g.id] = durum.kullanim[g.id] || {};
      for (const tur of ["saat", "gun", "hafta"]) { const d = Kurallar.donem(tur, t, ayar.gunBas); k[tur] = k[tur] && k[tur][0] === d ? [d, k[tur][1] + gecen] : [d, gecen]; }
      Esitle.aralikEkle(durum.aralik, g.id, t, gecen);
      const sinir = Kurallar.sinirSn(g), d = Kurallar.donem(g.sinirTur, t, ayar.gunBas), kalan = sinir - Kurallar.kullanilan(g, ortak(t).kullanim[g.id], t, ayar.gunBas);
      if (sinir > ayar.uyariDk * 60 && kalan > 0 && kalan <= ayar.uyariDk * 60 && uyarilan[g.id] !== d) { uyarilan[g.id] = d; uyarilar.push({ ad: g.ad, kalan }); }
    }
    return uyarilar;
  }
  function koruma(t = simdi()) {
    if (durum.kilit && durum.kilit.bitis > t) return { neden: "kilit", bitis: durum.kilit.bitis };
    const o = { ...ortak(t), izin: {} };
    for (const g of ayar.gruplar) {
      if (!g.ayarKoru || g.bicim === "beklet" || !Kurallar.karar(g, o, t, ayar.gunBas)) continue;
      const bitis = Kurallar.acilis(g, o, t, ayar.gunBas);   // hiç açılmayan grup ayarları sonsuza dek kilitlemesin
      if (bitis) return { neden: "grup", ad: g.ad, bitis };
    }
    return null;
  }
  const islem = {
    ...esit.islem,
    async ozet() {
      const t = simdi(), o = ortak(t), kul = (g, tur) => Kurallar.kullanilan({ sinirTur: tur }, o.kullanim[g.id], t, ayar.gunBas);
      return { koruma: koruma(t), gruplar: ayar.gruplar.map(g => ({ id: g.id, ad: g.ad, acik: g.acik, sinirDk: g.sinirDk, sinirTur: g.sinirTur, eslesir: false, engelli: !!Kurallar.karar(g, o, t, ayar.gunBas), izinBitis: (durum.izin[g.id] || 0) > t ? durum.izin[g.id] : 0, gun: kul(g, "gun"), hafta: kul(g, "hafta"), donemde: kul(g, g.sinirTur) })) };
    },
    async ekran() { const d = esit.durum(); return Esitle.ekranVeri({ id: d.id || "bu", ad: d.ad || cihazAd, tur: "bilgisayar", ekran, ekranAralik: durum.ekranAralik, adlar: adlar(ekran) }, esit.digerleri(), simdi(), ayar.gunBas); },
    async kilitle({ dakika, gruplar }) {
      const t = simdi(), dk = Number(dakika), l = (gruplar || []).filter(bul);
      if (!(dk >= 1 && dk <= 1440) || !l.length) return false;
      durum.kilit = Esitle.kilitBirles([durum.kilit, { bitis: t + dk * 60000, gruplar: l }], t);   // yalnız uzar
      durumYaz(); degisti();
      return true;
    },
    async engelBilgi({ grup }) {
      const t = simdi(), g = bul(grup);
      if (!g) return null;
      const o = ortak(t), k = Kurallar.karar(g, o, t, ayar.gunBas), beklet = !!k && g.bicim === "beklet" && k.neden !== "kilit";
      return { ad: g.ad, neden: k && k.neden, mesaj: g.mesaj, beklet, bekleSn: g.bekleSn, izinDk: g.izinDk, izinKalan: k && k.neden !== "kilit" && !beklet ? izinKalan(g, t) : 0, kullanilan: Kurallar.kullanilan(g, o.kullanim[g.id], t, ayar.gunBas), sinirTur: g.sinirTur, acilis: !k ? t : k.neden === "kilit" ? durum.kilit.bitis : Kurallar.acilis(g, o, t, ayar.gunBas) };
    },
    async bekleBasla({ grup }) { bekleyen[grup] = simdi(); return true; },
    async bekleBitti({ grup }) {
      const g = bul(grup), t = simdi();
      if (!g || !bekleyen[grup] || g.bicim !== "beklet" || kilitli(g, t) || t - bekleyen[grup] < g.bekleSn * 1000 - 300) return false;
      delete bekleyen[grup];
      return izinVer(g, t);
    },
    async izinAl({ grup }) {
      const g = bul(grup), t = simdi();
      if (!g || !izinKalan(g, t) || kilitli(g, t)) return false;
      const gun = Kurallar.donem("gun", t, ayar.gunBas), s = durum.izinSayi[g.id];
      durum.izinSayi[g.id] = [gun, (s && s[0] === gun ? s[1] : 0) + 1];
      return izinVer(g, t);
    }
  };
  return {
    engelBul, say, koruma, esitle: esit.calistir, kaydet: () => { if (kirli) durumYaz(); }, ayarAl: () => ayar,
    ayarYaz: a => { ayarKoy(a); degisti(); },
    programlar, programTani: (p, bilgi) => { programlar[p] = { ...programlar[p], ...bilgi }; depo.yaz("programlar", programlar); },
    iste: async m => m && Object.hasOwn(islem, m.islem) ? islem[m.islem](m) : null
  };
};
