/* Haypserfocus eşitleme sunucusu (Cloudflare Worker + Durable Object).
   Yalnız şifreli kayıtları saklar; anahtar cihazlardan çıkmaz, içerik burada okunamaz.
   Sunucu tek kişiliktir: ilk bağlanan cihazın jetonu geçerli sayılır, sonra yalnız o jeton kabul edilir. */
import { DurableObject } from "cloudflare:workers";

const AD = /^(ayar|cihaz-[a-z0-9]{8,32})$/, EN_BUYUK = 300_000, EN_COK_CIHAZ = 20;
const yanit = (nesne, durum = 200) => new Response(JSON.stringify(nesne), { status: durum, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default {
  async fetch(istek, ortam) {
    const yol = new URL(istek.url).pathname;
    if (yol === "/" && istek.method === "GET") return yanit({ haypserfocus: 1 });
    if (yol !== "/v1/esitle" || istek.method !== "POST") return yanit({ hata: "yok" }, 404);
    const jeton = /^Bearer ([\w-]{43})$/.exec(istek.headers.get("authorization") || "");
    if (!jeton) return yanit({ hata: "jeton" }, 401);
    if (+(istek.headers.get("content-length") || 0) > 2 * EN_BUYUK + 10_000) return yanit({ hata: "büyük" }, 413);
    let g;
    try { g = await istek.json(); } catch { return yanit({ hata: "biçim" }, 400); }
    const ozet = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(jeton[1])))].map(b => b.toString(16).padStart(2, "0")).join("");
    const { durum, ...govde } = await ortam.KASA.get(ortam.KASA.idFromName("tek")).esitle(ozet, g);
    return yanit(govde, durum);
  }
};

export class Kasa extends DurableObject {
  constructor(ctx, ortam) {
    super(ctx, ortam);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS kayit(ad TEXT PRIMARY KEY, sira INTEGER NOT NULL, veri TEXT); CREATE TABLE IF NOT EXISTS bilgi(ad TEXT PRIMARY KEY, deger TEXT NOT NULL)");
  }
  bilgi(ad) { return this.sql.exec("SELECT deger FROM bilgi WHERE ad=?", ad).toArray()[0]?.deger; }
  bilgiYaz(ad, deger) { this.sql.exec("INSERT INTO bilgi VALUES(?,?) ON CONFLICT(ad) DO UPDATE SET deger=excluded.deger", ad, String(deger)); }

  /** g: {bilinen, yaz: [{ad, veri|null, onceki?}]}. "onceki" verilirse kayıt o sıradan beri değişmişse yazılmaz (red). */
  esitle(jeton, g) {
    const yaz = Array.isArray(g?.yaz) ? g.yaz : [], bilinen = Number.isSafeInteger(g?.bilinen) ? g.bilinen : 0;
    if (yaz.length > 8 || yaz.some(k => !k || typeof k.ad !== "string" || !AD.test(k.ad) || !(k.veri === null || typeof k.veri === "string" && k.veri.length <= EN_BUYUK))) return { durum: 400, hata: "biçim" };
    const sahip = this.bilgi("jeton");
    if (sahip && sahip !== jeton) return { durum: 403, hata: "başka kasa" };
    return this.ctx.storage.transactionSync(() => {
      if (!sahip) this.bilgiYaz("jeton", jeton);
      let sira = Number(this.bilgi("sira") || 0);
      const yazilan = {}, red = [];
      for (const k of yaz) {
        const eski = this.sql.exec("SELECT sira FROM kayit WHERE ad=?", k.ad).toArray()[0];
        const cok = !eski && k.ad !== "ayar" && this.sql.exec("SELECT count(*) n FROM kayit WHERE veri IS NOT NULL AND ad<>'ayar'").one().n >= EN_COK_CIHAZ;
        if (cok || k.onceki !== undefined && k.onceki !== (eski ? eski.sira : 0)) { red.push(k.ad); continue; }
        this.sql.exec("INSERT INTO kayit VALUES(?,?,?) ON CONFLICT(ad) DO UPDATE SET sira=excluded.sira, veri=excluded.veri", k.ad, ++sira, k.veri);
        yazilan[k.ad] = sira;
      }
      if (Object.keys(yazilan).length) this.bilgiYaz("sira", sira);
      // Sunucu silinip yeniden kurulduysa cihazın bildiği sıra ileridedir: her şeyi baştan gönder.
      const kayitlar = this.sql.exec("SELECT ad, sira, veri FROM kayit WHERE sira>? ORDER BY sira", bilinen > sira ? 0 : bilinen).toArray().filter(k => yazilan[k.ad] !== k.sira);
      return { durum: 200, sira, yazilan, red, kayitlar };
    });
  }
}
