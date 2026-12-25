package haypserf.focus

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

/** Emülatörde çalıştır: uygulamanın kayıtlı ayarını siler. */
class EkranTest {
    private val arac = InstrumentationRegistry.getInstrumentation()
    private val app = arac.targetContext.applicationContext as Uygulama
    private val insta = Hedef("com.instagram.android")

    private fun ayar(vararg ek: Pair<String, Any>) {
        // Her test kendi grubunu kullanır; önceki testin izni ve sayacı karışmasın.
        grup = "g" + System.nanoTime()
        app.motor.ayarYaz(JSONObject().put("gruplar", JSONArray().put(JSONObject(mapOf("id" to grup, "ad" to "Sosyal", "acik" to true, "siteler" to "instagram.com",
            "uygulamalar" to JSONArray(listOf(insta.paket)), "gunler" to JSONArray((0..6).toList())) + ek))).toString())
    }
    private var grup = ""
    private var acik: Activity? = null
    // Engel ekranı tek örnektir; önceki kapanmadan yenisi oluşturulmaz.
    @After fun kapat() { acik?.let { e -> ana { e.finish() }; bekle("ekran kapanmadı") { e.isDestroyed } }; acik = null }
    private fun ac(h: Hedef = insta): EngelEkrani { kapat(); return (arac.startActivitySync(EngelEkrani.niyet(app, grup, h)) as EngelEkrani).also { acik = it } }
    private fun <T> ana(is_: () -> T): T { var s: Result<T>? = null; arac.runOnMainSync { s = runCatching(is_) }; return s!!.getOrThrow() }
    private fun yazilar(v: View): List<TextView> = if (v is ViewGroup) (0 until v.childCount).flatMap { yazilar(v.getChildAt(it)) } else listOfNotNull(v as? TextView)
    private fun Activity.metinler() = ana { yazilar(window.decorView).map { it.text.toString() } }
    private fun bekle(ad: String, sn: Int = 20, kosul: () -> Boolean) { repeat(sn * 5) { if (kosul()) return; Thread.sleep(200) }; fail(ad) }

    @Test fun nedenVeMesaj() {
        ayar("mesaj" to "Kitap oku")
        val m = ac().metinler()
        assertTrue("$m", m.containsAll(listOf("“Sosyal” şu an kapalı", "Bu grup bugün kapalı.", "Kitap oku", "Ana ekrana dön")))
        assertFalse("$m", m.any { it.contains("izin al") || it.contains("başka sayfa") })
    }

    @Test fun izinAlincaEngelKalkar() {
        ayar("izinSayi" to 1, "izinDk" to 5)
        assertNotNull(app.motor.engelBul(insta))
        val s = ac()
        ana { yazilar(s.window.decorView).first { it.text == "5 dk izin al (bugün 1 hakkın var)" }.performClick() }; assertTrue(s.isFinishing)
        assertNull(app.motor.engelBul(insta))
    }

    @Test fun herSiteEngelliyseBaskaSayfaOnerilmez() {
        val krom = Hedef("com.android.chrome", "https://instagram.com/")
        ayar(); assertTrue(ac(krom).metinler().any { it.contains("başka sayfa") })
        ayar("siteler" to "*"); assertFalse(ac(krom).metinler().any { it.contains("başka sayfa") })
    }

    @Test fun bekletmeYalnizEkrandaykenSayar() {
        ayar("bicim" to "beklet", "bekleSn" to 6)
        val s = ac(); ana { arac.callActivityOnPause(s) }
        val once = s.metinler(); Thread.sleep(7000); assertEquals("başka yerdeyken sayaç durur", once, s.metinler())
        ana { arac.callActivityOnResume(s) }; bekle("sayaç bitmedi") { s.metinler().any { it.endsWith("uygulamasını aç") } }
    }

    @Test fun arkadaKalincaKapanir() { ayar(); val s = ac(); app.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); bekle("kapanmadı") { s.isDestroyed } }

    @Test fun yalnizInternetIzni() {
        val p = app.packageManager.getPackageInfo(app.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty().toList()
        assertEquals(setOf("android.permission.INTERNET", "android.permission.REQUEST_INSTALL_PACKAGES"), p.filter { it.startsWith("android.permission.") }.toSet())
    }

    @Test fun kopru() {
        assertTrue(app.dokunulmaz.containsAll(listOf(app.packageName, "com.android.settings", "com.android.systemui")))
        val e = arac.startActivitySync(Intent(app, AnaEkran::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as AnaEkran
        Kopru(e).let { k ->
            val l = JSONArray(k.uygulamalar()); val paketler = (0 until l.length()).map { l.getJSONObject(it).getString("paket") }
            assertTrue("$paketler", paketler.isNotEmpty() && paketler.none { it in app.dokunulmaz })
            assertTrue(k.simge(paketler[0])!!.startsWith("data:image/png;base64,")); assertNull(k.simge("yok.boyle"))
            assertTrue(JSONObject(k.durum()).has("izin"))
            ayar(); assertEquals(1, JSONObject(k.iste("""{"islem":"ozet"}""")).getJSONArray("gruplar").length())
        }
    }
}
