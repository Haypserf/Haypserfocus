package haypserf.focus

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.TimeZone

/** kurallar.js'in ürettiği sonuçlarla karşılaştırır (test/vakalar.mjs). */
class KurallarTest {
    init { TimeZone.setDefault(TimeZone.getTimeZone("Europe/Istanbul")) }
    private val v = JSONObject(javaClass.getResource("/vakalar.json")!!.readText())
    private fun JSONArray.nesneler() = (0 until length()).map { getJSONObject(it) }
    private fun JSONArray.diziler() = (0 until length()).map { getJSONArray(it) }

    @Test fun esleme() {
        val adresler = v.getJSONArray("adresler").metinler()
        for (o in v.getJSONArray("esleme").nesneler())
            assertEquals(o.getString("liste"), o.getJSONArray("uyan").metinler(), adresler.filter { Kurallar.eslesir(o.getString("liste"), it) })
    }

    @Test fun saatler() {
        for (o in v.getJSONArray("saatler").diziler())
            assertEquals(o.getString(0), if (o.isNull(1)) null else o.getJSONArray(1).diziler().map { it.getInt(0) to it.getInt(1) }, Kurallar.saatCoz(o.getString(0)))
    }

    @Test fun donemVeSure() {
        for (o in v.getJSONArray("donem").diziler()) { val t = o.getLong(0)
            assertEquals(o.metinler().drop(1), listOf(Kurallar.donem("saat", t, 5), Kurallar.donem("gun", t), Kurallar.donem("gun", t, 5), Kurallar.donem("hafta", t), Kurallar.donem("hafta", t, 5))) }
        for (o in v.getJSONArray("sure").diziler()) assertEquals(o.getString(1), Kurallar.sure(o.getDouble(0)))
    }

    @Test fun kararlar() {
        val l = v.getJSONArray("kararlar").nesneler()
        assert(l.size > 300)
        for (o in l) {
            val g = Grup(o.getJSONObject("grup")); val d = Durum(o.getJSONObject("durum")); val gb = o.getInt("gunBas"); val z = o.getJSONArray("zaman"); val ad = o.toString()
            for (i in 0 until z.length()) {
                assertEquals(ad, o.getJSONArray("karar").let { if (it.isNull(i)) null else it.getString(i) }, Kurallar.karar(g, d, z.getLong(i), gb))
                assertEquals(ad, o.getJSONArray("sayar").getBoolean(i), Kurallar.sayar(g, z.getLong(i)))
            }
            assertEquals(ad, if (o.isNull("acilis")) null else o.getLong("acilis"), Kurallar.acilis(g, d, z.getLong(0), gb))
        }
    }

    @Test fun esitleme() {
        for (o in v.getJSONArray("birlesim").nesneler()) {
            val s = Esitle.ayarBirles(o.optJSONObject("taban"), o.getJSONObject("yerel"), o.getJSONObject("uzak"))
            org.junit.Assert.assertTrue("$o\n$s", Esitle.ayni(o.getJSONObject("sonuc"), s))
        }
        val k = v.getJSONObject("kod"); val a = Esitle.anahtarlar(k.getString("kod"))
        assertEquals(k.getString("sunucu"), a.sunucu); assertEquals(k.getString("jeton"), a.jeton)
        org.junit.Assert.assertTrue(Esitle.ayni(k.getJSONObject("nesne"), Esitle.coz(a, "ayar", k.getString("sifreli"))))
        org.junit.Assert.assertTrue(Esitle.ayni(k.getJSONObject("nesne"), Esitle.coz(a, "x", Esitle.sifrele(a, "x", k.getJSONObject("nesne")))))
        org.junit.Assert.assertThrows(Exception::class.java) { Esitle.coz(a, "cihaz-1", k.getString("sifreli")) }
        for (o in v.getJSONArray("sunucular").diziler()) assertEquals(o.getString(0), if (o.isNull(1)) null else o.getString(1), Esitle.sunucuCoz(o.getString(0)))
        val e = v.getJSONObject("ekran").let { x -> x.keys().asSequence().associateWith { g -> x.getJSONObject(g).let { y -> y.keys().asSequence().associateWith { y.getDouble(it) } } } }
        val c = Esitle.ekranGonder(e); org.junit.Assert.assertTrue("$c", Esitle.ayni(v.getJSONObject("ekranGonder"), c))
    }

    @Test fun ayniAndaSayilanBirKezEklenir() {
        for (o in v.getJSONArray("donemBas").diziler()) { val t = o.getLong(0); var i = 1
            for (tur in listOf("saat", "gun", "hafta")) for (gb in listOf(0, 5)) assertEquals("$tur $t $gb", o.getLong(i++), Kurallar.donemBas(tur, t, gb)) }
        val kap = HashMap<String, MutableList<Long>>()
        for (o in v.getJSONArray("araliklar").nesneler()) { Esitle.aralikEkle(kap, o.getString("ad"), o.getLong("t"), o.getDouble("sn")); org.junit.Assert.assertTrue("$o\n$kap", Esitle.ayni(o.getJSONObject("kap"), JSONObject(kap as Map<*, *>))) }
        for (o in v.getJSONArray("toplamlar").nesneler()) {
            val c = o.getJSONArray("cihazlar").nesneler().map(::Durum); val s = Durum().also { it.kullanim.putAll(Esitle.toplam(c[0], c.drop(1), o.getLong("t"), 0)) }
            org.junit.Assert.assertTrue("${o.getJSONObject("sonuc")}\n${s.json()}", Esitle.ayni(o.getJSONObject("sonuc"), s.json().getJSONObject("kullanim")))
        }
        val g = v.getJSONObject("aralikGonder"); org.junit.Assert.assertTrue(Esitle.ayni(g.getJSONObject("cikan"), Esitle.aralikGonder(Durum(JSONObject().put("aralik", g.getJSONObject("giren"))).aralik)))
    }

    @Test fun surumler() { for (o in v.getJSONArray("surumler").diziler()) assertEquals("$o", o.getBoolean(2), Kurallar.surumBuyuk(o.getString(0), o.getString(1))) }

    @Test fun adresCubugu() {
        for ((metin, adres) in listOf(
            "youtube.com/shorts/abc" to "https://youtube.com/shorts/abc", "https://www.a.com/x?y=1" to "https://www.a.com/x?y=1", "http://a.com" to "http://a.com",
            "\u200Ekick.com" to "https://kick.com", "kick.com. Ara veya adres gir" to "https://kick.com", "a.com:8080/x" to "https://a.com:8080/x", "şeker.com" to "https://şeker.com",
            "Ara veya web adresi yazın" to null, "hava durumu" to null, "chrome://settings" to null, "about:blank" to null, "" to null, null to null, "12.50" to null, "kelime" to null, "file:///sdcard/a.html" to null
        )) assertEquals("$metin", adres, AdresCubugu.coz(metin))
    }
}
