package haypserf.focus

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDateTime
import java.time.ZoneId

class MotorTest {
    private val veri = HashMap<String, String>()
    private val depo = object : Depo { override fun oku(ad: String) = veri[ad]; override fun yaz(ad: String, deger: String) { veri[ad] = deger } }
    private var t = LocalDateTime.of(2026, 12, 21, 10, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli() // Pazartesi
    private fun motor(vararg gruplar: Map<String, Any>) = Motor(depo, simdi = { t }).also { m ->
        m.ayarYaz(JSONObject().put("uyariDk", 1).put("gruplar", JSONArray(gruplar.map { JSONObject(mapOf("id" to "g", "ad" to "Sosyal", "acik" to true, "gunler" to (0..6).toList()) + it) })).toString())
    }
    private val insta = Hedef("com.instagram.android"); private val krom = "com.android.chrome"
    private val temel = mapOf("siteler" to "instagram.com", "uygulamalar" to listOf(insta.paket))
    private fun Motor.ozet() = JSONObject(iste("""{"islem":"ozet"}"""))

    @Test fun uygulamaVeSiteAyniSureyiPaylasir() {
        val m = motor(temel + ("sinirDk" to 5))
        val site = Hedef(krom, "https://www.instagram.com/")
        repeat(150) { m.say(listOf(insta), 1.0); m.say(listOf(Hedef(krom, "https://a.com/")), 1.0) }
        assertNull(m.engelBul(insta))
        val uyarilar = (1..150).flatMap { m.say(listOf(site), 1.0) }
        assertEquals(1, uyarilar.size); assertEquals(60.0, uyarilar[0].kalanSn, 0.01)
        assertEquals("sure", m.engelBul(insta)!!.neden); assertEquals("sure", m.engelBul(site)!!.neden)
        assertNull(m.engelBul(Hedef(krom))); assertNull(m.engelBul(Hedef(krom, "https://a.com/")))
        t += 24 * 3600_000L
        assertNull(m.engelBul(insta))
    }

    @Test fun bolunmusEkrandaGrupBirKezSayar() {
        val m = motor(temel + ("sinirDk" to 5))
        m.say(listOf(insta, Hedef(krom, "https://instagram.com")), 2.0)
        assertEquals(2.0, m.engelBilgi("g")!!.kullanilan, 0.0)
    }

    @Test fun bolumYalnizKendisiniEngellerVeSayar() {
        val m = motor(mapOf("uygulamalar" to listOf("bolum.youtube.shorts"), "sinirDk" to 1))
        val yt = "com.google.android.youtube"; val shorts = Hedef(yt, bolum = "bolum.youtube.shorts")
        repeat(120) { m.say(listOf(Hedef(yt)), 1.0) }
        assertNull(m.engelBul(shorts))
        repeat(60) { m.say(listOf(shorts), 1.0) }
        assertEquals("sure", m.engelBul(shorts)!!.neden); assertNull(m.engelBul(Hedef(yt)))
    }

    @Test fun durumKapanipAcilincaKalir() {
        val m = motor(temel + ("sinirDk" to 1))
        repeat(60) { m.say(listOf(insta), 1.0) }; m.kaydet()
        assertEquals("sure", Motor(depo, simdi = { t }).engelBul(insta)!!.neden)
    }

    @Test fun kilitUzarKisalmazVeIzniEzer() {
        val m = motor(temel + mapOf("acik" to false, "izinSayi" to 3))
        assertNull(m.engelBul(insta))
        assertEquals("true", m.iste("""{"islem":"kilitle","dakika":60,"gruplar":["g","yok"]}"""))
        assertEquals("true", m.iste("""{"islem":"kilitle","dakika":5,"gruplar":["g"]}"""))
        assertEquals("false", m.iste("""{"islem":"kilitle","dakika":0,"gruplar":["g"]}"""))
        assertEquals("kilit", m.engelBul(insta)!!.neden); assertFalse(m.izinAl("g"))
        assertEquals(t + 3600_000L, m.ozet().getJSONObject("koruma").getLong("bitis"))
        assertEquals("kilit", Motor(depo, simdi = { t }).engelBul(insta)!!.neden)
        t += 3600_000L; assertNull(m.engelBul(insta)); assertTrue(m.ozet().isNull("koruma"))
    }

    @Test fun gunlukIzinHakkiBiter() {
        val m = motor(temel + mapOf("izinSayi" to 2, "izinDk" to 5))
        assertEquals(2, m.engelBilgi("g")!!.izinKalan)
        repeat(2) { assertTrue(m.izinAl("g")); assertNull(m.engelBul(insta)); t += 5 * 60_000L; assertNotNull(m.engelBul(insta)) }
        assertFalse(m.izinAl("g"))
        t += 24 * 3600_000L; assertTrue(m.izinAl("g"))
    }

    @Test fun bekletmeSuresiKisaltilamaz() {
        val m = motor(temel + mapOf("bicim" to "beklet", "bekleSn" to 15, "izinDk" to 5))
        assertFalse(m.bekleBitti("g"))
        m.bekleBasla("g"); t += 10_000; assertFalse(m.bekleBitti("g"))
        m.bekleBasla("g"); t += 10_000; assertFalse(m.bekleBitti("g"))
        t += 5_000; assertTrue(m.bekleBitti("g")); assertNull(m.engelBul(insta)); assertFalse(m.bekleBitti("g"))
    }

    @Test fun bekletenGrupEngelleyeninArkasindaKalir() {
        val m = motor(temel + mapOf("id" to "b", "bicim" to "beklet"), temel)
        assertEquals("g", m.engelBul(insta)!!.grup.id)
    }

    @Test fun ayarKoruma() {
        val saatli = temel + mapOf("ayarKoru" to true, "saatler" to "09:00-12:00")
        assertEquals("Sosyal", motor(saatli).ozet().getJSONObject("koruma").getString("ad"))
        assertTrue("7/24 grup ayarı kilitlemez", motor(temel + ("ayarKoru" to true)).ozet().isNull("koruma"))
    }

    @Test fun bozukKayitCokertmez() {
        veri["ayar"] = "{bozuk"; veri["durum"] = "[]"
        assertNull(Motor(depo, simdi = { t }).engelBul(insta))
    }
}
