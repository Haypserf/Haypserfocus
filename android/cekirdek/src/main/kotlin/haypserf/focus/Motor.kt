package haypserf.focus

import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

interface Depo {
    fun oku(ad: String): String?
    fun yaz(ad: String, deger: String)
}

/** Ekranda duran şey: bir uygulama, tarayıcıysa açık adresi, varsa açık bölümü (Bolum.id). */
data class Hedef(val paket: String, val adres: String? = null, val bolum: String? = null)
class Engel(val grup: Grup, val neden: String)
class Uyari(val ad: String, val kalanSn: Double)
class EngelBilgi(
    val ad: String, val neden: String?, val mesaj: String, val beklet: Boolean, val bekleSn: Int, val izinDk: Double,
    val izinKalan: Int, val kullanilan: Double, val sinirTur: String, val acilis: Long?
)

/**
 * Engelleme ve süre sayımı; eklenti/arka/arka.js'in karşılığı. Android'e bağlı değildir.
 * Hem erişilebilirlik hizmeti hem ayar sayfasının köprüsü (ayrı iş parçacığı) kullanır, bu yüzden kilitlidir.
 */
class Motor(private val depo: Depo, private val cihazAd: String = "Telefon", private val adBul: (String) -> String? = { null }, private val simdi: () -> Long = System::currentTimeMillis) {
    private var ayar = Ayar(coz(depo.oku("ayar")))
    private val durum = Durum(coz(depo.oku("durum")))
    private var kirli = false
    /** {gün: {paket: saniye}} */
    private val ekran = HashMap<String, MutableMap<String, Double>>().also { e -> coz(depo.oku("ekran")).let { o -> for (gun in o.keys()) o.optJSONObject(gun)?.let { g -> e[gun] = HashMap<String, Double>().also { for (h in g.keys()) it[h] = g.optDouble(h, 0.0) } } } }
    private var esit: JSONObject? = depo.oku("esit")?.let(::coz)?.takeIf { it.has("kod") }
    private var digerleri: List<Durum> = emptyList()
    private val esitSira = ReentrantLock()
    /** Ayar ya da kilit değişince çağrılır; eşitlemeyi arka planda başlatır. */
    @Volatile var degisti: () -> Unit = {}
    init { digerleriOku() }
    private val uyarilan = HashMap<String, String>()
    private val bekleyen = HashMap<String, Long>()

    private fun coz(s: String?) = try { JSONObject(s ?: "{}") } catch (_: org.json.JSONException) { JSONObject() }

    @Synchronized fun ayarOku(): String? = depo.oku("ayar")
    @Synchronized fun ayarYaz(json: String) { ayar = Ayar(JSONObject(json)); depo.yaz("ayar", json); degisti() }
    @Synchronized fun guncelle() = ayar.guncelle
    @Synchronized fun kaydet() { if (kirli) durumYaz() }
    private fun durumYaz() { kirli = false; depo.yaz("durum", durum.json().toString()); depo.yaz("ekran", JSONObject(ekran as Map<*, *>).toString()) }

    private fun digerleriOku() { digerleri = esit?.optJSONObject("digerleri")?.let { d -> d.keys().asSequence().mapNotNull { d.optJSONObject(it) }.map(::Durum).toList() } ?: emptyList() }
    /** Bütün cihazların kullanımıyla durum: süre sınırı ortak dolar. */
    private fun ortak(t: Long) = Durum().also { it.kullanim.putAll(Esitle.toplam(durum, digerleri, t, ayar.gunBas)); it.izin.putAll(durum.izin); it.kilit = durum.kilit }

    private fun eslesir(g: Grup, h: Hedef) = h.paket in g.uygulamalar || h.bolum in g.uygulamalar || (h.adres != null && Kurallar.eslesir(g.siteler, h.adres))
    private fun grup(id: String) = ayar.gruplar.find { it.id == id }

    /** Hedefi engelleyen ilk grup. "beklet" en zayıf biçimdir: aynı hedefi başka grup engelliyorsa o kazanır. */
    @Synchronized fun engelBul(h: Hedef): Engel? {
        val t = simdi(); val o = ortak(t)
        var bekleten: Engel? = null
        for (g in ayar.gruplar) {
            if (!eslesir(g, h)) continue
            val neden = Kurallar.karar(g, o, t, ayar.gunBas) ?: continue
            if (g.bicim == "beklet" && neden != "kilit") bekleten = bekleten ?: Engel(g, neden) else return Engel(g, neden)
        }
        return bekleten
    }

    /** Ekrandaki hedeflere geçen süreyi yazar; süresi dolmak üzere olan grupları her dönemde bir kez döndürür. */
    @Synchronized fun say(hedefler: List<Hedef>, gecenSn: Double): List<Uyari> {
        val t = simdi(); val uyarilar = ArrayList<Uyari>()
        val gun = Kurallar.donem("gun", t, ayar.gunBas)
        for (p in hedefler.map { it.paket }.distinct()) { Esitle.ekranEkle(ekran, gun, p, gecenSn); kirli = true }
        if (hedefler.isNotEmpty()) Esitle.aralikEkle(durum.ekranAralik, gun, t, gecenSn)
        for (g in ayar.gruplar) {
            if (!Kurallar.sayar(g, t) || hedefler.none { eslesir(g, it) }) continue
            val k = durum.kullanim.getOrPut(g.id) { HashMap() }
            for (tur in listOf("saat", "gun", "hafta")) {
                val d = Kurallar.donem(tur, t, ayar.gunBas); val x = k[tur]
                if (x != null && x.donem == d) x.sn += gecenSn else k[tur] = Kullanim(d, gecenSn)
            }
            Esitle.aralikEkle(durum.aralik, g.id, t, gecenSn)
            kirli = true
            if (g.sinirSn <= 0) continue
            val kalan = g.sinirSn - Kurallar.kullanilan(g.sinirTur, ortak(t).kullanim[g.id], t, ayar.gunBas); val d = Kurallar.donem(g.sinirTur, t, ayar.gunBas)
            if (kalan > 0 && kalan <= ayar.uyariDk * 60 && ayar.uyariDk * 60 < g.sinirSn && uyarilan[g.id] != d) { uyarilan[g.id] = d; uyarilar += Uyari(g.ad, kalan) }
        }
        return uyarilar
    }

    private fun kullanilanIzin(id: String, t: Long, l: List<Durum>): Int { val gun = Kurallar.donem("gun", t, ayar.gunBas); return l.sumOf { d -> d.izinSayi[id]?.takeIf { it.first == gun }?.second ?: 0 } }
    private fun izinKalan(g: Grup, t: Long): Int {
        return maxOf(0, g.izinSayi - kullanilanIzin(g.id, t, listOf(durum) + digerleri))
    }

    @Synchronized fun engelBilgi(id: String): EngelBilgi? {
        val t = simdi(); val g = grup(id) ?: return null; val o = ortak(t)
        val neden = Kurallar.karar(g, o, t, ayar.gunBas)
        val beklet = neden != null && neden != "kilit" && g.bicim == "beklet"
        return EngelBilgi(g.ad, neden, g.mesaj, beklet, g.bekleSn, g.izinDk,
            if (neden != null && neden != "kilit" && !beklet) izinKalan(g, t) else 0,
            Kurallar.kullanilan(g.sinirTur, o.kullanim[g.id], t, ayar.gunBas), g.sinirTur,
            when (neden) { null -> t; "kilit" -> durum.kilit!!.bitis; else -> Kurallar.acilis(g, o, t, ayar.gunBas) })
    }

    /** Bekletme süresi burada tutulur; ekranı yeniden açmak süreyi kısaltmaz, baştan başlatır. */
    @Synchronized fun bekleBasla(id: String) { bekleyen[id] = simdi() }
    @Synchronized fun bekleBitti(id: String): Boolean {
        val g = grup(id); val b = bekleyen[id]; val t = simdi()
        if (g == null || b == null || g.bicim != "beklet" || kilitli(g, t) || t - b < g.bekleSn * 1000L - 300) return false
        bekleyen.remove(id)
        durum.izin[id] = t + (g.izinDk * 60000).toLong()
        durumYaz()
        return true
    }

    private fun kilitli(g: Grup, t: Long) = durum.kilit?.let { it.bitis > t && g.id in it.gruplar } ?: false

    @Synchronized fun izinAl(id: String): Boolean {
        val t = simdi(); val g = grup(id) ?: return false
        val kalan = izinKalan(g, t)
        if (kalan <= 0 || kilitli(g, t)) return false
        durum.izinSayi[id] = Kurallar.donem("gun", t, ayar.gunBas) to kullanilanIzin(id, t, listOf(durum)) + 1
        durum.izin[id] = t + (g.izinDk * 60000).toLong()
        durumYaz()
        return true
    }

    /** Ayarların kilitli olup olmadığı: kilit süresi ya da ayarı koruyan bir grubun engeli sürüyor mu? */
    private fun koruma(t: Long): JSONObject? {
        durum.kilit?.let { if (it.bitis > t) return JSONObject().put("neden", "kilit").put("bitis", it.bitis) }
        val o = ortak(t)
        for (g in ayar.gruplar) {
            if (!g.ayarKoru || g.bicim == "beklet" || Kurallar.karar(g, o, t, ayar.gunBas, izinSay = false) == null) continue
            // Hiç açılmayan (7/24) grup ayarları sonsuza dek kilitlemesin.
            val bitis = Kurallar.acilis(g, o, t, ayar.gunBas) ?: continue
            return JSONObject().put("neden", "grup").put("ad", g.ad).put("bitis", bitis)
        }
        return null
    }

    private fun ozet(t: Long) = JSONObject().apply {
        val o = ortak(t)
        put("koruma", koruma(t) ?: JSONObject.NULL)
        put("gruplar", JSONArray().also { l -> for (g in ayar.gruplar) l.put(JSONObject().apply {
            fun kul(tur: String) = Kurallar.kullanilan(tur, o.kullanim[g.id], t, ayar.gunBas)
            put("id", g.id); put("ad", g.ad); put("acik", g.acik); put("sinirDk", g.sinirSn / 60); put("sinirTur", g.sinirTur)
            put("eslesir", false); put("engelli", Kurallar.karar(g, o, t, ayar.gunBas) != null)
            put("izinBitis", (durum.izin[g.id] ?: 0).let { if (it > t) it else 0 })
            put("gun", kul("gun")); put("hafta", kul("hafta")); put("donemde", kul(g.sinirTur))
        }) })
    }

    private fun kilitle(dakika: Double, istenen: List<String>, t: Long): Boolean {
        val var_ = istenen.filter { grup(it) != null }
        if (!(dakika >= 1 && dakika <= 1440) || var_.isEmpty()) return false
        val eski = durum.kilit?.takeIf { it.bitis > t }
        // Kilit yalnız uzatılabilir; süren kilit kısaltılamaz, grup çıkarılamaz.
        durum.kilit = Kilit(maxOf(t + (dakika * 60000).toLong(), eski?.bitis ?: 0), var_.toSet() + (eski?.gruplar ?: emptySet()))
        durumYaz(); degisti()
        return true
    }

    /* ---- Eşitleme: ağ isteği sırasında motor kilitlenmez ---- */
    private fun esitYaz() { depo.yaz("esit", (esit ?: JSONObject()).toString()); digerleriOku() }

    /** Bir tur eşitler; ağ kullandığı için ana iş parçacığında çağrılmaz. */
    fun esitle(sil: String? = null): Boolean = esitSira.withLock {
        val bu: JSONObject; val once: JSONObject; val kayit: JSONObject
        synchronized(this) {
            bu = esit ?: return false
            once = JSONObject(depo.oku("ayar") ?: return false)
            val ekr = Esitle.ekranGonder(ekran); val adlar = JSONObject()
            for (gun in ekr.keys()) for (p in ekr.getJSONObject(gun).keys()) if (!adlar.has(p)) adBul(p)?.let { adlar.put(p, it) }
            kayit = durum.json().put("id", bu.getString("id")).put("ad", bu.getString("ad")).put("tur", "telefon").put("t", simdi()).put("ekran", ekr).put("adlar", adlar)
                .put("aralik", Esitle.aralikGonder(durum.aralik)).put("ekranAralik", Esitle.aralikGonder(durum.ekranAralik))
            kayit.remove("izin")
        }
        val kopya = JSONObject(bu.toString())
        try {
            val yeni = Esitle.tur(kopya, once, kayit, sil)
            synchronized(this) {
                if (esit !== bu) return false
                esit = kopya.put("son", simdi()).put("hata", "")
                // İstek sürerken ayar değiştiyse o değişiklik de korunur.
                val simdiki = JSONObject(depo.oku("ayar")!!)
                val sonuc = if (Esitle.ayni(simdiki, once)) yeni else Esitle.ayarBirles(once, simdiki, yeni)
                if (!Esitle.ayni(sonuc, simdiki)) { ayar = Ayar(sonuc); depo.yaz("ayar", sonuc.toString()) }
                esitYaz()
                durum.kilit = Esitle.kilitBirles(listOf(durum.kilit) + digerleri.map { it.kilit }, simdi())
                durumYaz()
            }
            true
        } catch (e: Exception) {
            synchronized(this) { if (esit === bu) { bu.put("hata", Esitle.hataMetni(e)); esitYaz() } }
            false
        }
    }

    @Synchronized private fun esitDurum() = JSONObject().put("onerilenAd", cihazAd).also { d ->
        val e = esit; d.put("acik", e != null)
        if (e != null) {
            for (k in listOf("kod", "id", "ad", "tur", "son", "hata")) d.put(k, e.get(k))
            d.put("uyari", e.optString("uyari"))
            val l = e.getJSONObject("digerleri")
            d.put("cihazlar", JSONArray().also { c -> for (id in l.keys()) l.getJSONObject(id).let { x -> c.put(JSONObject().put("id", id).put("ad", x.optString("ad")).put("tur", x.optString("tur")).put("t", x.optLong("t"))) } })
        }
    }
    private fun esitBasla(kod: String, ad: String): JSONObject {
        synchronized(this) { if (esit != null) return JSONObject().put("hata", "Bu cihaz zaten bağlı."); esit = Esitle.yeni(kod, ad.trim().take(40).ifEmpty { cihazAd }) }
        if (esitle()) return esitDurum()
        synchronized(this) { val h = esit?.optString("hata").orEmpty(); esit = null; esitYaz(); return JSONObject().put("hata", h.ifEmpty { "Bağlanılamadı." }) }
    }
    private fun esitIslem(m: JSONObject): String = when (m.optString("islem")) {
        "esitDurum" -> esitDurum().toString()
        "esitSimdi" -> { esitle(); esitDurum().toString() }
        "esitKur" -> (Esitle.kodUret(m.optString("sunucu"))?.let { esitBasla(it, m.optString("ad")) } ?: JSONObject().put("hata", "Adres anlaşılmadı. Örnek: https://haypserfocus.adin.workers.dev")).toString()
        "esitKatil" -> (if (Esitle.kodCoz(m.optString("kod")) != null) esitBasla(m.optString("kod").replace(Regex("\\s+"), ""), m.optString("ad")) else JSONObject().put("hata", "Bu bir eşitleme kodu değil. Kodu öbür cihazdan eksiksiz kopyala.")).toString()
        "esitCihazSil" -> esitle(m.optString("id").takeIf { Regex("[a-z0-9]{8,32}").matches(it) }).toString()
        "esitAyril" -> esitSira.withLock {
            val eski = synchronized(this) { esit.also { esit = null; esitYaz() } }
            // Sunucuya ulaşılamazsa kayıt orada kalır; öbür cihazdan kaldırılabilir.
            if (eski != null) try { Esitle.tur(eski, JSONObject(), null) } catch (_: Exception) {}
            "true"
        }
        else -> "null"
    }

    /** Ekran süresi sayfasının verisi: bu telefon + öbür cihazlar, son 7 gün. */
    private fun ekranVeri(t: Long): JSONObject {
        val adlar = JSONObject(); for (g in ekran.values) for (p in g.keys) if (!adlar.has(p)) adBul(p)?.let { adlar.put(p, it) }
        val l = JSONArray().put(JSONObject().put("id", esit?.optString("id") ?: "bu").put("ad", esit?.optString("ad") ?: cihazAd).put("tur", "telefon").put("adlar", adlar).put("ekran", JSONObject(ekran as Map<*, *>)).put("ekranAralik", Esitle.aralikGonder(durum.ekranAralik)))
        esit?.optJSONObject("digerleri")?.let { d -> for (id in d.keys()) l.put(d.getJSONObject(id)) }
        return JSONObject().put("gunler", JSONArray((6 downTo 0).map { Kurallar.donem("gun", t - it * 86_400_000L, ayar.gunBas) })).put("kayitlar", l)
    }

    /** Sayfalardan gelen istek (eklentideki runtime.sendMessage). */
    fun iste(istek: String): String { val m = JSONObject(istek); return if (m.optString("islem").startsWith("esit")) esitIslem(m) else yerelIslem(m) }
    @Synchronized private fun yerelIslem(m: JSONObject): String {
        val t = simdi()
        return when (m.optString("islem")) {
            "ozet" -> ozet(t).toString()
            "ekran" -> ekranVeri(t).toString()
            "kilitle" -> kilitle(m.optDouble("dakika", 0.0), m.optJSONArray("gruplar").metinler(), t).toString()
            else -> "null"
        }
    }
}
