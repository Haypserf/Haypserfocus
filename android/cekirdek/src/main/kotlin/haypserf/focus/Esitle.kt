package haypserf.focus

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URI
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** eklenti/ortak/esitle.js dosyasının Kotlin karşılığı; aynı sonucu verdiğini vakalar.json denetler. */
object Esitle {
    private const val GUN_SAKLA = 35
    private const val GUN_GONDER = 8
    private const val HEDEF_GONDER = 60
    private const val ARALIK_COK = 1000
    private const val ARALIK_GONDER = 15000
    /* EN_BUYUK ve cihaz sınırı sunucu/kaynak/sunucu.js'teki değerlerdir; şifreli metnin uzunluğu ölçülür. */
    private const val EN_BUYUK = 300000
    private const val AYAR_BUYUK = "Ayarlar eşitlenemeyecek kadar büyük; bu cihazdaki değişiklikler öbürlerine gitmiyor. Site listesini ya da özel CSS'i kısalt."
    private const val KAYIT_BUYUK = "Bu cihazın süre kaydı eşitlenemeyecek kadar büyük; öbür cihazlar bu cihazın süresini görmüyor."
    private const val CIHAZ_DOLU = "20 cihaz sınırı dolu; bu cihazın süresi öbürlerine gitmiyor. Kullanmadığın bir cihazı kaldır."
    class Hata(mesaj: String) : Exception(mesaj)
    class Anahtarlar(val sunucu: String, val sifre: ByteArray, val jeton: String)

    private fun b64(b: ByteArray) = Base64.getUrlEncoder().withoutPadding().encodeToString(b)
    private fun b64coz(s: String) = Base64.getUrlDecoder().decode(s)

    fun sunucuCoz(s: String): String? = try {
        val m = s.trim(); val u = URI(if (Regex("""^[a-zA-Z][\w+.-]*://""").containsMatchIn(m)) m else "https://$m")
        val h = u.host?.lowercase().orEmpty(); val sema = u.scheme.lowercase(); val yerel = h == "127.0.0.1" || h == "localhost"
        if (!Regex("[a-z0-9.-]+").matches(h) || !(h.contains('.') || h == "localhost") || !(sema == "https" || sema == "http" && yerel)) null
        else "$sema://$h" + if (u.port < 0 || u.port == (if (sema == "https") 443 else 80)) "" else ":${u.port}"
    } catch (_: Exception) { null }

    fun kodUret(sunucu: String, anahtar: ByteArray = ByteArray(32).also { SecureRandom().nextBytes(it) }): String? =
        sunucuCoz(sunucu)?.let { "hf1.${b64(it.toByteArray())}.${b64(anahtar)}" }

    fun kodCoz(kod: String): Pair<String, ByteArray>? = try {
        val p = kod.replace(Regex("""\s+"""), "").split(".")
        if (p.size != 3 || p[0] != "hf1") null else {
            val s = sunucuCoz(String(b64coz(p[1]))); val a = b64coz(p[2])
            if (s != null && a.size == 32) s to a else null
        }
    } catch (_: IllegalArgumentException) { null }

    private fun hmac(k: ByteArray, v: ByteArray) = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(k, "HmacSHA256")); doFinal(v) }
    fun anahtarlar(kod: String): Anahtarlar {
        val (sunucu, anahtar) = kodCoz(kod) ?: throw Hata("kod")
        val prk = hmac("haypserfocus".toByteArray(), anahtar)
        fun turet(info: String) = hmac(prk, info.toByteArray() + 1)
        return Anahtarlar(sunucu, turet("sifre"), b64(turet("giris")))
    }

    fun sifrele(a: Anahtarlar, ad: String, nesne: JSONObject): String {
        val iv = ByteArray(12).also { SecureRandom().nextBytes(it) }
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, SecretKeySpec(a.sifre, "AES"), GCMParameterSpec(128, iv)); updateAAD(ad.toByteArray()) }
        return b64(iv) + "." + b64(c.doFinal(nesne.toString().toByteArray()))
    }
    fun coz(a: Anahtarlar, ad: String, metin: String): JSONObject {
        val (iv, v) = metin.split(".")
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, SecretKeySpec(a.sifre, "AES"), GCMParameterSpec(128, b64coz(iv))); updateAAD(ad.toByteArray()) }
        return JSONObject(String(c.doFinal(b64coz(v))))
    }

    /* ---- Birleştirme ---- */
    private fun duzgun(x: Any?): String = when (x) {
        null -> "yok"
        is JSONObject -> x.keys().asSequence().toList().sorted().joinToString(",", "{", "}") { JSONObject.quote(it) + ":" + duzgun(x.get(it)) }
        is JSONArray -> (0 until x.length()).joinToString(",", "[", "]") { duzgun(x.get(it)) }
        is Number -> x.toDouble().toString()
        is String -> JSONObject.quote(x)
        else -> x.toString()
    }
    fun ayni(a: Any?, b: Any?) = duzgun(a) == duzgun(b)
    private fun anahtarlariBirles(vararg o: JSONObject) = LinkedHashSet<String>().also { s -> o.forEach { for (k in it.keys()) s += k } }

    private fun nesneBirles(taban: JSONObject, yerel: JSONObject, uzak: JSONObject) = JSONObject().also { c ->
        for (k in anahtarlariBirles(uzak, yerel)) (if (ayni(yerel.opt(k), taban.opt(k))) uzak.opt(k) else yerel.opt(k))?.let { c.put(k, it) }
    }
    private fun JSONObject.gruplari() = optJSONArray("gruplar").let { d -> if (d == null) emptyList() else (0 until d.length()).mapNotNull { d.optJSONObject(it) } }
    private fun birlik(a: JSONArray?, b: JSONArray?) = JSONArray(LinkedHashSet(a.metinler() + b.metinler()).toList())

    fun ayarBirles(taban: JSONObject?, yerel: JSONObject, uzak: JSONObject): JSONObject {
        fun JSONObject.bul(id: String) = gruplari().find { it.optString("id") == id }
        val c = if (taban == null) JSONObject().also { for (k in uzak.keys()) it.put(k, uzak.get(k)) }
            else nesneBirles(taban, yerel, uzak).put("siteler", nesneBirles(taban.optJSONObject("siteler") ?: JSONObject(), yerel.optJSONObject("siteler") ?: JSONObject(), uzak.optJSONObject("siteler") ?: JSONObject()))
        val l = JSONArray()
        for (id in LinkedHashSet((uzak.gruplari() + yerel.gruplari()).map { it.optString("id") })) {
            val y = yerel.bul(id); val u = uzak.bul(id); val t = taban?.bul(id)
            val g = when {
                taban == null -> if (y != null && u != null) JSONObject(u.toString()).put("uygulamalar", birlik(u.optJSONArray("uygulamalar"), y.optJSONArray("uygulamalar"))).put("programlar", birlik(u.optJSONArray("programlar"), y.optJSONArray("programlar"))) else u ?: y
                ayni(y, t) -> u
                y == null -> if (ayni(u, t)) null else u
                u != null && t != null -> nesneBirles(t, y, u)
                else -> y
            }
            if (g != null) l.put(g)
        }
        return c.put("gruplar", l)
    }

    /* ---- Aralıklar: iki cihaz aynı anda sayarsa o süre bir kez eklenir. Biçim esitle.js'te anlatılır. ---- */
    private class Aralik(val bas: Long, var bit: Long)
    private fun aralikCoz(l: List<Long>?, alt: Long = 0): List<Aralik> {
        val c = ArrayList<Aralik>(); var x = 0L
        if (l != null) for (i in 0 until l.size - 1 step 2) { val a = x + l[i]; x = a + l[i + 1]; if (x > a && x > alt) c += Aralik(a, x) }
        return c
    }
    private fun aralikYaz(c: List<Aralik>): MutableList<Long> { var x = 0L; return c.flatMapTo(ArrayList()) { a -> listOf(a.bas - x, a.bit - a.bas).also { x = a.bit } } }
    /** t anında biten "gecen" saniyeyi kap[ad] listesine ekler; kesintisiz süre son aralığı uzatır. */
    fun aralikEkle(kap: MutableMap<String, MutableList<Long>>, ad: String, t: Long, gecen: Double) {
        val l = kap.getOrPut(ad) { ArrayList() }; val bas = Math.round((t - gecen * 1000) / 1000); val bit = Math.round(t / 1000.0); val son = l.sum()
        if (l.isNotEmpty() && Math.abs(bas - son) <= 1) { l[l.size - 1] += maxOf(0L, bit - son); return }
        for (k in kap.keys.toList()) { val c = aralikCoz(kap[k], bit - GUN_GONDER * 86400L).takeLast(ARALIK_COK - 1); if (c.isNotEmpty() || k == ad) kap[k] = aralikYaz(c) else kap.remove(k) }
        kap.getValue(ad).let { it += bas - it.sum(); it += bit - bas }
    }
    /** Kayıt sunucunun sınırını aşmasın: çok grupta her birinin yalnız en yeni aralıkları gider. */
    fun aralikGonder(kap: Map<String, List<Long>>) = JSONObject().also { o ->
        val pay = minOf(ARALIK_COK, ARALIK_GONDER / maxOf(1, kap.size))
        for ((k, l) in kap) aralikYaz(aralikCoz(l).takeLast(pay)).let { if (it.isNotEmpty()) o.put(k, JSONArray(it)) }
    }
    /** Cihazların aynı anda saydığı, düz toplamda fazladan duran saniye; alt'tan öncesi kırpılır. */
    private fun fazla(listeler: List<List<Aralik>>, alt: Long): Long {
        if (listeler.count { it.isNotEmpty() } < 2) return 0
        var n = 0L; var son = alt
        for (a in listeler.flatten().sortedBy { it.bas }) {
            val bas = maxOf(a.bas, alt); if (a.bit <= bas) continue
            n += a.bit - bas - maxOf(0L, a.bit - maxOf(bas, son)); son = maxOf(son, a.bit)
        }
        return n
    }

    /* ---- Ortak sayım ---- */
    /** Aynı anda sayılan süre bir kez eklenir; sonuç en çok sayan cihazın altına inmez. */
    fun toplam(kendi: Durum, digerleri: List<Durum>, t: Long, gunBas: Int): HashMap<String, MutableMap<String, Kullanim>> {
        val c = HashMap<String, MutableMap<String, Kullanim>>(); val hepsi = listOf(kendi) + digerleri
        val donemler = listOf("saat", "gun", "hafta").map { Triple(it, Kurallar.donem(it, t, gunBas), Kurallar.donemBas(it, t, gunBas) / 1000) }
        for (id in hepsi.flatMapTo(LinkedHashSet()) { it.kullanim.keys }) {
            val l = hepsi.filter { id in it.kullanim }; val ar = if (l.size > 1) l.map { aralikCoz(it.aralik[id], donemler[2].third) } else emptyList()
            for ((tur, d, bas) in donemler) {
                val sn = l.mapNotNull { it.kullanim.getValue(id)[tur]?.takeIf { k -> k.donem == d }?.sn }
                if (sn.isNotEmpty()) c.getOrPut(id) { HashMap() }[tur] = Kullanim(d, maxOf(sn.max(), sn.sum() - if (sn.size > 1) fazla(ar, bas) else 0))
            }
        }
        return c
    }
    fun kilitBirles(kilitler: List<Kilit?>, t: Long): Kilit? {
        val l = kilitler.filterNotNull().filter { it.bitis > t }
        return if (l.isEmpty()) null else Kilit(l.maxOf { it.bitis }, l.flatMap { it.gruplar }.toSet())
    }

    /* ---- Ekran süresi: {gün: {hedef: saniye}} ---- */
    private fun sira(gun: String) = gun.split("-").map { it.toInt() }.let { (y, a, g) -> y * 10000 + a * 100 + g }
    fun ekranEkle(ekran: MutableMap<String, MutableMap<String, Double>>, gun: String, hedef: String, sn: Double) {
        val g = ekran.getOrPut(gun) { HashMap() }; val h = if (g.size > 500 && hedef !in g) "diger" else hedef
        g[h] = (g[h] ?: 0.0) + sn
        if (ekran.size > GUN_SAKLA) for (k in ekran.keys.sortedByDescending(::sira).drop(GUN_SAKLA)) ekran.remove(k)
    }
    fun ekranGonder(ekran: Map<String, Map<String, Double>>) = JSONObject().also { c ->
        for (gun in ekran.keys.sortedByDescending(::sira).take(GUN_GONDER)) {
            val l = ekran[gun]!!.map { it.key to Math.round(it.value) }.filter { it.second > 0 }.sortedWith(compareBy({ -it.second }, { it.first }))
            val g = JSONObject(); for ((h, s) in l.take(HEDEF_GONDER)) g.put(h, s)
            val fazla = l.drop(HEDEF_GONDER).sumOf { it.second }
            if (fazla > 0) g.put("diger", g.optLong("diger") + fazla)
            c.put(gun, g)
        }
    }

    /* ---- Tur ---- */
    fun yeni(kod: String, ad: String): JSONObject = JSONObject().put("kod", kod).put("id", ByteArray(8).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) })
        .put("ad", ad).put("tur", "telefon").put("sira", 0).put("ayarSira", 0).put("okundu", false).put("digerleri", JSONObject()).put("son", 0).put("hata", "").put("uyari", "")

    private fun cek(a: Anahtarlar, govde: JSONObject): JSONObject {
        val b = URI(a.sunucu + "/v1/esitle").toURL().openConnection() as HttpURLConnection
        try {
            b.requestMethod = "POST"; b.connectTimeout = 10_000; b.readTimeout = 20_000; b.doOutput = true; b.useCaches = false; b.instanceFollowRedirects = false
            b.setRequestProperty("authorization", "Bearer " + a.jeton); b.setRequestProperty("content-type", "application/json")
            b.outputStream.use { it.write(govde.toString().toByteArray()) }
            if (b.responseCode != 200) throw Hata(if (b.responseCode == 403) "yetki" else "sunucu ${b.responseCode}")
            return JSONObject(b.inputStream.use { String(it.readBytes()) })
        } finally { b.disconnect() }
    }

    /** Bir eşitleme turu. st yerinde güncellenir. kayit null ise cihaz kaydı silinir. Döner: ortak ayar.
        Sunucunun sınırını aşan ortak ayar ya da cihaz kaydı gönderilmez, gerisi sürer; nedeni st'nin "uyari" alanında kalır. */
    fun tur(st: JSONObject, yerel: JSONObject, kayit: JSONObject?, sil: String? = null): JSONObject {
        var ayar = yerel; val a = anahtarlar(st.getString("kod")); val cihaz = "cihaz-" + st.getString("id"); val digerleri = st.getJSONObject("digerleri")
        var veri: String? = kayit?.let { sifrele(a, cihaz, it) }; var kayitUyari = ""; var ayarBuyuk = false
        if (kayit != null && veri!!.length > EN_BUYUK) {   // aralıksız kayıt eski sürümünki gibi düz toplanır
            veri = sifrele(a, cihaz, JSONObject(kayit.toString()).apply { remove("aralik"); remove("ekranAralik") })
            if (veri.length > EN_BUYUK) { veri = null; kayitUyari = KAYIT_BUYUK }
        }
        for (i in 0 until 4) {
            // Silme cihaz kaydından önce gider: 20 cihaz doluyken açılan yere kendi kaydı aynı istekte sığar.
            val yaz = JSONArray()
            if (i == 0 && sil != null) yaz.put(JSONObject().put("ad", "cihaz-$sil").put("veri", JSONObject.NULL))
            if (i == 0 && (kayit == null || veri != null)) yaz.put(JSONObject().put("ad", cihaz).put("veri", veri ?: JSONObject.NULL))
            // İlk turda önce ortak ayar okunur; yoksa bu cihazınki yazılır.
            var gonder = if (kayit != null && st.getBoolean("okundu") && !ayni(ayar, st.optJSONObject("taban"))) ayar else null
            val sifreli = gonder?.let { sifrele(a, "ayar", it) }
            ayarBuyuk = sifreli != null && sifreli.length > EN_BUYUK
            if (ayarBuyuk) gonder = null
            if (gonder != null) yaz.put(JSONObject().put("ad", "ayar").put("onceki", st.getLong("ayarSira")).put("veri", sifreli))
            if (i > 0 && yaz.length() == 0) break
            val c = cek(a, JSONObject().put("bilinen", st.getLong("sira")).put("yaz", yaz))
            if (kayit == null) return ayar
            if (i == 0 && sil != null) digerleri.remove(sil)   // sunucu, bu istekte yazılan silmeyi geri göndermez
            val red = c.optJSONArray("red"); if (i == 0 && red != null && (0 until red.length()).any { red.getString(it) == cihaz }) kayitUyari = CIHAZ_DOLU
            if (c.getLong("sira") < st.getLong("sira")) { st.put("ayarSira", 0); st.remove("taban") }   // sunucu sıfırlanmış
            val yazilan = c.getJSONObject("yazilan").optLong("ayar")
            if (gonder != null && yazilan > 0) st.put("taban", gonder).put("ayarSira", yazilan)
            val l = c.getJSONArray("kayitlar")
            for (n in 0 until l.length()) {
                val k = l.getJSONObject(n); val ad = k.getString("ad")
                if (ad == "ayar") {
                    val uzak = coz(a, ad, k.getString("veri"))
                    ayar = ayarBirles(st.optJSONObject("taban"), ayar, uzak); st.put("taban", uzak).put("ayarSira", k.getLong("sira"))
                } else if (ad != cihaz) { if (k.isNull("veri")) digerleri.remove(ad.substring(6)) else digerleri.put(ad.substring(6), coz(a, ad, k.getString("veri"))) }
            }
            st.put("sira", c.getLong("sira")).put("okundu", true)
            if (ayni(ayar, st.optJSONObject("taban"))) break
        }
        st.put("uyari", listOf(if (ayarBuyuk && !ayni(ayar, st.optJSONObject("taban"))) AYAR_BUYUK else "", kayitUyari).filter { it.isNotEmpty() }.joinToString(" "))
        return ayar
    }

    fun hataMetni(e: Exception): String { val m = e.message.orEmpty(); return when {
        e is Hata && m == "yetki" -> "Bu sunucu başka bir eşitleme koduyla kurulmuş."
        e is Hata && m == "kod" -> "Eşitleme kodu bozuk."
        e is Hata -> "Sunucu yanıt vermedi (${m.removePrefix("sunucu ")})."
        else -> "Sunucuya ulaşılamadı. Bağlantı gelince yeniden denenir."
    } }
}
