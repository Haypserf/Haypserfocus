package haypserf.focus

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test

/** Telefon tarafını gerçek sunucuyla dener; test/android_esitle.mjs başlatır, tek başına atlanır. */
class EsitleTest {
    @Test fun bilgisayarlaEsitlenir() {
        val kod = System.getenv("ESITLE_KOD"); assumeTrue(kod != null)
        val veri = HashMap<String, String>(); val depo = object : Depo { override fun oku(ad: String) = veri[ad]; override fun yaz(ad: String, deger: String) { veri[ad] = deger } }
        fun kur() = Motor(depo, "Deneme telefonu", { if (it == "com.x") "X" else null })
        val m = kur(); val x = Hedef("com.x")
        m.ayarYaz("""{"siteler":{},"gruplar":[{"id":"s","ad":"eski","uygulamalar":["com.x"]},{"id":"yalniz","ad":"Yalnız telefonda"}]}""")
        fun iste(s: String) = JSONObject(m.iste(s))
        assertTrue(iste("""{"islem":"esitKatil","kod":"hf1.x"}""").getString("hata").contains("kodu değil"))
        val d = iste(JSONObject().put("islem", "esitKatil").put("kod", kod).put("ad", "").toString())
        assertEquals("$d", "", d.optString("hata")); assertEquals("Zen", d.getJSONArray("cihazlar").getJSONObject(0).getString("ad"))
        // Ortak ayar geldi (30 dk sınır), bilgisayarda 29 dk 50 sn kullanılmış; telefonda 12 sn sonra dolmalı.
        assertNull(m.engelBul(x)); repeat(12) { m.say(listOf(x), 1.0) }; assertEquals("sure", m.engelBul(x)!!.neden)
        assertEquals(0, m.engelBilgi("s")!!.izinKalan)
        assertTrue(m.esitle())
        val e = iste("""{"islem":"ekran"}"""); assertEquals(7, e.getJSONArray("gunler").length()); assertEquals(2, e.getJSONArray("kayitlar").length())
        assertEquals("X", e.getJSONArray("kayitlar").getJSONObject(0).getJSONObject("adlar").getString("com.x"))
        // Uygulama kapanıp açılınca bağlantı sürer.
        val y = kur(); assertEquals("sure", y.engelBul(x)!!.neden); assertEquals("true", y.iste("""{"islem":"kilitle","dakika":30,"gruplar":["yalniz"]}""")); assertTrue(y.esitle())
    }
}
