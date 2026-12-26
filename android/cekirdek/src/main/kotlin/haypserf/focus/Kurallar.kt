package haypserf.focus

import java.net.IDN
import java.net.URLDecoder
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters

/**
 * eklenti/ortak/kurallar.js dosyasının Kotlin karşılığı. İkisinin aynı kararı verdiğini vakalar.json denetler:
 * kural değişince önce kurallar.js, sonra burası, sonra `node test/vakalar.mjs`.
 */
object Kurallar {
    private class Kural(val istisna: Boolean, val hepsi: Boolean = false, val kelime: String? = null, val alan: Regex? = null, val yol: Regex? = null)
    private class Adres(val host: String, val hostname: String, val yol: String)

    private fun kac(s: String) = s.replace(Regex("""[.+?^$\{}()|\[\]\\]""")) { "\\" + it.value }

    private fun ascii(alan: String): String? = try {
        // IDN alt çizgi ve yıldızı kabul eder; boş ya da geçersiz adı reddeder.
        IDN.toASCII(alan, IDN.ALLOW_UNASSIGNED).lowercase().ifEmpty { null }
    } catch (_: IllegalArgumentException) { null }

    private fun satirCoz(satir: String): Kural? {
        var s = satir.replace(Regex("""\s+#.*$"""), "").trim()
        if (s.isEmpty() || s.startsWith("#")) return null
        val istisna = s.startsWith("+")
        if (istisna) s = s.drop(1).trim()
        if (s.startsWith("~")) {
            val k = s.drop(1).trim().lowercase()
            return if (k.isEmpty()) null else Kural(istisna, kelime = k)
        }
        s = s.replace(Regex("""^[a-z][a-z0-9+.-]*://""", RegexOption.IGNORE_CASE), "").replace(Regex("""^www\.""", RegexOption.IGNORE_CASE), "")
        if (s.isEmpty()) return null
        if (s == "*") return Kural(istisna, hepsi = true)
        val i = s.indexOfFirst { it == '/' || it == '?' }
        var alan = (if (i < 0) s else s.substring(0, i)).lowercase().removePrefix("*.")
        var yol = if (i < 0) "" else s.substring(i)
        if (yol == "/") yol = ""
        if (yol.startsWith("?")) yol = "/$yol"
        if (alan.isEmpty() || Regex("""[\s<>\\^|%#\[\]]""").containsMatchIn(alan)) return null
        alan = ascii(alan.removeSuffix(":80")) ?: return null
        val alanRe = Regex("^(?:.+\\.)?" + kac(alan).replace("*", "[^/]*") + "$")
        // Yol öneki: "/shorts" → /shorts, /shorts/abc, /shorts?x ama /shortsfoo değil. "*" her şeye uyar.
        val yolRe = if (yol.isEmpty()) null else Regex("^" + kac(yol).replace("*", ".*") + if (yol.last() in "*/=") "" else "(?:$|[/?#&])")
        return Kural(istisna, alan = alanRe, yol = yolRe)
    }

    private val onbellek = object : LinkedHashMap<String, List<Kural>>() {
        override fun removeEldestEntry(e: MutableMap.MutableEntry<String, List<Kural>>) = size > 100
    }
    private fun listeCoz(metin: String) = synchronized(onbellek) { onbellek.getOrPut(metin) { metin.split("\n").mapNotNull(::satirCoz) } }

    private val adresRe = Regex("""^(https?)://([^/?#]*)([^?#]*)(\?[^#]*)?(?:#.*)?$""", setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL))
    private fun adresCoz(adres: String): Adres? {
        val m = adresRe.find(adres.trim()) ?: return null
        val (sema, yetki, yol, sorgu) = m.destructured
        val varsayilan = if (sema.equals("https", true)) ":443" else ":80"
        val host = ascii(yetki.substringAfterLast('@').removeSuffix(varsayilan)) ?: return null
        val kisa = host.removePrefix("www.")
        return Adres(kisa, kisa.replace(Regex(""":\d+$"""), ""), yol.ifEmpty { "/" } + sorgu)
    }

    private fun uyar(k: Kural, a: Adres, tam: String) = when {
        k.hepsi -> true
        k.kelime != null -> tam.contains(k.kelime)
        else -> (k.alan!!.containsMatchIn(a.host) || k.alan.containsMatchIn(a.hostname)) && (k.yol == null || k.yol.containsMatchIn(a.yol))
    }

    fun eslesir(metin: String, adres: String): Boolean {
        val a = adresCoz(adres) ?: return false
        val tam = try { URLDecoder.decode(adres.replace("+", "%2B"), "UTF-8") } catch (_: IllegalArgumentException) { adres }.lowercase()
        var sonuc = false
        for (k in listeCoz(metin)) {
            if (!uyar(k, a, tam)) continue
            if (k.istisna) return false
            sonuc = true
        }
        return sonuc
    }

    private val saatRe = Regex("""^(\d{1,2})[:.]?(\d{2})\s*[-–]\s*(\d{1,2})[:.]?(\d{2})$""")

    /** "09:00-12:30, 1400-1800" → dakika çiftleri; hatalı parça varsa null */
    fun saatCoz(metin: String): List<Pair<Int, Int>>? = metin.split(',', ';', '\n').map { it.trim() }.filter { it.isNotEmpty() }.map { p ->
        val (a1, a2, b1, b2) = (saatRe.find(p) ?: return null).groupValues.drop(1).map { it.toInt() }
        val a = a1 * 60 + a2; val b = b1 * 60 + b2
        if (a2 > 59 || b2 > 59 || a >= 1440 || b > 1440 || a == b) return null
        a to b
    }

    private fun yerel(t: Long): LocalDateTime = LocalDateTime.ofInstant(Instant.ofEpochMilli(t), ZoneId.systemDefault())
    /** JavaScript gün numarası: 0 = Pazar */
    private fun gunNo(d: LocalDateTime) = d.dayOfWeek.value % 7

    /** Gece yarısını aşan aralık, başladığı günün seçimine bağlıdır. */
    fun saatIcinde(araliklar: List<Pair<Int, Int>>, gunler: List<Int>, t: Long): Boolean {
        val d = yerel(t); val dk = d.hour * 60 + d.minute; val g = gunNo(d); val dun = (g + 6) % 7
        return araliklar.any { (a, b) ->
            if (a < b) g in gunler && dk in a until b else (g in gunler && dk >= a) || (dun in gunler && dk < b)
        }
    }

    fun donem(tur: String, t: Long, gunBas: Int = 0): String {
        var d = yerel(t)
        if (tur == "saat") return "${d.year}-${d.monthValue - 1}-${d.dayOfMonth}-${d.hour}"
        d = d.minusHours(gunBas.toLong())
        if (tur == "hafta") d = d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
        return "${d.year}-${d.monthValue - 1}-${d.dayOfMonth}"
    }

    /** Dönemin başladığı an (ms). */
    fun donemBas(tur: String, t: Long, gunBas: Int = 0): Long {
        var d = yerel(t)
        if (tur == "saat") d = d.withMinute(0).withSecond(0).withNano(0) else {
            d = d.minusHours(gunBas.toLong())
            if (tur == "hafta") d = d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
            d = d.toLocalDate().atTime(gunBas, 0)
        }
        return d.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    }

    fun kullanilan(tur: String, kul: Map<String, Kullanim>?, t: Long, gunBas: Int): Double =
        kul?.get(tur)?.takeIf { it.donem == donem(tur, t, gunBas) }?.sn ?: 0.0

    /** Grubun o anda sayaç tutup tutmayacağı. */
    fun sayar(g: Grup, t: Long): Boolean {
        if (!g.acik) return false
        if (g.sinirSn > 0 && g.araliklar.isNotEmpty() && g.birlesim == "ve") return saatIcinde(g.araliklar, g.gunler, t)
        return gunNo(yerel(t)) in g.gunler
    }

    /** Engelin nedeni ("kilit", "saat", "sure", "gun") ya da engel yoksa null. */
    fun karar(g: Grup, d: Durum, t: Long, gunBas: Int = 0, izinSay: Boolean = true): String? {
        d.kilit?.let { if (it.bitis > t && g.id in it.gruplar) return "kilit" }
        if (!g.acik) return null
        if (izinSay && (d.izin[g.id] ?: 0) > t) return null
        val s = g.araliklar; val sinir = g.sinirSn
        val gun = gunNo(yerel(t)) in g.gunler
        val saat = s.isNotEmpty() && saatIcinde(s, g.gunler, t)
        val asti = sinir > 0 && kullanilan(g.sinirTur, d.kullanim[g.id], t, gunBas) >= sinir
        if (s.isNotEmpty() && sinir > 0) {
            if (g.birlesim == "ve") return if (saat && asti) "sure" else null
            return if (saat) "saat" else if (gun && asti) "sure" else null
        }
        if (s.isNotEmpty()) return if (saat) "saat" else null
        if (sinir > 0) return if (gun && asti) "sure" else null
        return if (gun) "gun" else null
    }

    /** Engelin kalkacağı ilk dakika (ms) ya da 8 gün içinde kalkmıyorsa null. */
    fun acilis(g: Grup, d: Durum, t: Long, gunBas: Int = 0): Long? {
        val bas = Instant.ofEpochMilli(t).truncatedTo(ChronoUnit.MINUTES).toEpochMilli()
        for (i in 1..8 * 1440) { val x = bas + i * 60000L; if (karar(g, d, x, gunBas, izinSay = false) == null) return x }
        return null
    }

    fun surumBuyuk(a: String, b: String): Boolean {
        val re = Regex("""\d+\.\d+\.\d+"""); if (!re.matches(a) || !re.matches(b)) return false
        val x = a.split(".").map { it.toInt() }; val y = b.split(".").map { it.toInt() }
        return x.indices.firstOrNull { x[it] != y[it] }?.let { x[it] > y[it] } ?: false
    }

    fun sure(saniye: Double): String {
        val sn = Math.round(maxOf(0.0, saniye)); val s = sn / 3600; val d = sn % 3600 / 60
        return if (s > 0) "$s sa $d dk" else if (d > 0) "$d dk" else "$sn sn"
    }
}
