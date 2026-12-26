"use strict";
/* Saf kurallar: adres eşleme, saat aralığı, süre sınırı, engel kararı. Tarayıcı API'si kullanmaz. */
const Kurallar = (() => {
  const GUN_AD = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

  const kac = s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

  /** "youtube.com/shorts", "*.ornek.com", "+site.com/izinli", "~kelime", "*" satırlarını çözer. */
  function satirCoz(satir) {
    let s = satir.replace(/\s+#.*$/, "").trim();
    if (!s || s.startsWith("#")) return null;
    const istisna = s.startsWith("+");
    if (istisna) s = s.slice(1).trim();
    if (s.startsWith("~")) {
      const k = s.slice(1).trim().toLowerCase();
      return k ? { istisna, kelime: k } : null;
    }
    s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/^www\./i, "");
    if (!s) return null;
    if (s === "*") return { istisna, hepsi: true };
    const i = s.search(/[/?]/);
    let alan = (i < 0 ? s : s.slice(0, i)).toLowerCase().replace(/^\*\./, "");
    let yol = i < 0 ? "" : s.slice(i);
    if (yol === "/") yol = "";
    if (yol.startsWith("?")) yol = "/" + yol;
    if (!alan) return null;
    try { alan = new URL("http://" + alan.replace(/\*/g, "x--yildiz--x")).host.replace(/x--yildiz--x/g, "*"); } catch { return null; }
    const alanRe = new RegExp("^(?:.+\\.)?" + kac(alan).replace(/\*/g, "[^/]*") + "$");
    // Yol öneki: "/shorts" → /shorts, /shorts/abc, /shorts?x ama /shortsfoo değil. "*" her şeye uyar.
    const yolRe = yol ? new RegExp("^" + kac(yol).replace(/\*/g, ".*") + (/[*/=]$/.test(yol) ? "" : "(?:$|[/?#&])")) : null;
    return { istisna, alanRe, yolRe };
  }

  const onbellek = new Map();
  function listeCoz(metin) {
    if (!onbellek.has(metin)) {
      if (onbellek.size > 100) onbellek.clear();
      onbellek.set(metin, String(metin || "").split(/\n/).map(satirCoz).filter(Boolean));
    }
    return onbellek.get(metin);
  }

  function uyar(kural, u, tam) {
    if (kural.hepsi) return true;
    if (kural.kelime) return tam.includes(kural.kelime);
    const host = u.host.replace(/^www\./, "");
    return (kural.alanRe.test(host) || kural.alanRe.test(u.hostname.replace(/^www\./, ""))) &&
      (!kural.yolRe || kural.yolRe.test(u.pathname + u.search));
  }

  function eslesir(metin, adres) {
    let u;
    try { u = new URL(adres); } catch { return false; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    let tam = adres.toLowerCase();
    try { tam = decodeURIComponent(adres).toLowerCase(); } catch { /* bozuk kodlama: ham adres */ }
    let sonuc = false;
    for (const k of listeCoz(metin)) {
      if (!uyar(k, u, tam)) continue;
      if (k.istisna) return false;
      sonuc = true;
    }
    return sonuc;
  }

  /** "09:00-12:30, 1400-1800, 22:00-06:00" → [[540,750],...]; hatalı parça varsa null */
  function saatCoz(metin) {
    const cikti = [];
    for (const p of String(metin || "").split(/[,;\n]/).map(x => x.trim()).filter(Boolean)) {
      const m = p.match(/^(\d{1,2})[:.]?(\d{2})\s*[-–]\s*(\d{1,2})[:.]?(\d{2})$/);
      if (!m) return null;
      const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
      if (+m[2] > 59 || +m[4] > 59 || a >= 1440 || b > 1440 || a === b) return null;
      cikti.push([a, b]);
    }
    return cikti;
  }

  /** Gece yarısını aşan aralık, başladığı günün seçimine bağlıdır. */
  function saatIcinde(araliklar, gunler, t) {
    const d = new Date(t), dk = d.getHours() * 60 + d.getMinutes(), g = d.getDay(), dun = (g + 6) % 7;
    return araliklar.some(([a, b]) => a < b
      ? gunler.includes(g) && dk >= a && dk < b
      : (gunler.includes(g) && dk >= a) || (gunler.includes(dun) && dk < b));
  }

  /** Süre sayacının bağlı olduğu dönem anahtarı. */
  function donem(tur, t, gunBas = 0) {
    const d = new Date(t);
    if (tur === "saat") return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
    d.setHours(d.getHours() - gunBas);
    if (tur === "hafta") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }

  /** Dönemin başladığı an (ms). */
  function donemBas(tur, t, gunBas = 0) {
    const d = new Date(t);
    if (tur === "saat") return d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() - gunBas);
    if (tur === "hafta") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.setHours(gunBas, 0, 0, 0);
  }

  const sinirSn = g => Math.max(0, (Number(g.sinirDk) || 0) * 60);

  function kullanilan(g, kul, t, gunBas) {
    const k = kul && kul[g.sinirTur || "gun"];
    return k && k[0] === donem(g.sinirTur || "gun", t, gunBas) ? k[1] : 0;
  }

  /** Grubun o anda sayaç tutup tutmayacağı. */
  function sayar(g, t) {
    if (!g.acik) return false;
    const s = saatCoz(g.saatler) || [];
    if (sinirSn(g) && s.length && g.birlesim === "ve") return saatIcinde(s, g.gunler, t);
    return g.gunler.includes(new Date(t).getDay());
  }

  /** Grubun engel kararı: null ya da {neden}. durum: {kullanim,izin,kilit} */
  function karar(g, durum, t, gunBas = 0) {
    const kilit = durum.kilit;
    if (kilit && kilit.bitis > t && kilit.gruplar.includes(g.id)) return { neden: "kilit" };
    if (!g.acik) return null;
    if ((durum.izin && durum.izin[g.id] || 0) > t) return null;
    const s = saatCoz(g.saatler) || [], sinir = sinirSn(g);
    const gun = g.gunler.includes(new Date(t).getDay());
    const saat = s.length ? saatIcinde(s, g.gunler, t) : false;
    const doldu = sinir ? gun && kullanilan(g, durum.kullanim && durum.kullanim[g.id], t, gunBas) >= sinir : false;
    if (s.length && sinir) {
      if (g.birlesim === "ve") return saat && kullanilan(g, durum.kullanim && durum.kullanim[g.id], t, gunBas) >= sinir ? { neden: "sure" } : null;
      return saat ? { neden: "saat" } : doldu ? { neden: "sure" } : null;
    }
    if (s.length) return saat ? { neden: "saat" } : null;
    if (sinir) return doldu ? { neden: "sure" } : null;
    return gun ? { neden: "gun" } : null;
  }

  /** Engelin kalkacağı ilk dakika (ms) ya da 8 gün içinde kalkmıyorsa null. */
  function acilis(g, durum, t, gunBas = 0) {
    const bos = { ...durum, izin: {} };
    let x = Math.floor(t / 60000) * 60000;
    for (let i = 0; i < 8 * 1440; i++) {
      x += 60000;
      if (!karar(g, bos, x, gunBas)) return x;
    }
    return null;
  }

  /** Büyük/küçük harf ve Türkçe harf farkını yok sayan karşılaştırma biçimi. */
  const duz = s => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const kelimeler = m => [...new Set(String(m || "").split(/[\n,]/).map(x => duz(x.trim())).filter(Boolean))];

  const sure = sn => {
    sn = Math.max(0, Math.round(sn));
    const s = Math.floor(sn / 3600), d = Math.floor(sn % 3600 / 60);
    return s ? `${s} sa ${d} dk` : d ? `${d} dk` : `${sn} sn`;
  };

  return { GUN_AD, satirCoz, eslesir, saatCoz, saatIcinde, donem, donemBas, sinirSn, kullanilan, sayar, karar, acilis, duz, kelimeler, sure };
})();
if (typeof module !== "undefined") module.exports = Kurallar;
