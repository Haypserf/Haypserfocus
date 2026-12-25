package haypserf.focus

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URI
import java.security.MessageDigest
import java.util.concurrent.Executors

/** GitHub'daki son yayına bakar, APK'yı indirir ve Android'in kurulum onayını açar. İmzası farklı dosyayı Android kurmaz. */
class Guncelleyici(private val app: Uygulama) {
    private companion object { const val DOSYA = "https://github.com/Haypserf/Haypserfocus/releases/latest/download/surum.json" }
    private val sira = Executors.newSingleThreadExecutor()
    private val kurulu: String = app.packageManager.getPackageInfo(app.packageName, 0).versionName.orEmpty()
    private var son = -1L
    @Volatile private var yayin: JSONObject? = null
    @Volatile var asama = ""
    @Volatile var hata = ""
    @Volatile private var yuzde = 0

    private fun ac(adres: String): HttpURLConnection {
        require(adres.startsWith("https://github.com/Haypserf/Haypserfocus/releases/")) { "adres" }
        return (URI(adres).toURL().openConnection() as HttpURLConnection).apply { connectTimeout = 15_000; readTimeout = 30_000; useCaches = false; if (responseCode != 200) throw java.io.IOException("yanıt $responseCode") }
    }
    fun bilgi(): String = JSONObject().put("surum", kurulu).put("yeni", yayin?.optString("surum") ?: JSONObject.NULL).put("asama", asama).put("yuzde", yuzde).put("hata", hata).put("yontem", "kur").toString()

    /** Ağ kullanır; ana iş parçacığında çağrılmaz. */
    @Synchronized fun denetle(): String {
        if (asama == "iniyor") return bilgi()
        hata = ""
        try {
            val o = JSONObject(ac(DOSYA).inputStream.use { String(it.readBytes()) })
            yayin = o.takeIf { Kurallar.surumBuyuk(it.getString("surum"), kurulu) }
        } catch (_: Exception) { hata = "Güncelleme denetlenemedi." }
        return bilgi()
    }
    /** 12 saatte bir arka planda bakar; yeni sürüm bulunursa bir kez haber verir. */
    fun arada(simdi: Long, haber: (String) -> Unit) {
        if (son >= 0 && simdi - son < 12 * 3600_000L || !app.motor.guncelle()) return
        son = simdi
        sira.execute { val eski = yayin?.optString("surum"); denetle(); yayin?.optString("surum")?.let { if (it != eski) haber(it) } }
    }

    fun kur(): String {
        val y = yayin ?: return bilgi()
        if (asama == "iniyor") return bilgi()
        asama = "iniyor"; yuzde = 0; hata = ""
        sira.execute {
            val f = File(app.cacheDir, "guncelleme.apk")
            try {
                val ozet = MessageDigest.getInstance("SHA-256"); val boyut = y.optLong("boyut", 1).coerceAtLeast(1); var inen = 0L
                ac(y.getString("apk")).inputStream.use { g -> f.outputStream().use { c ->
                    val b = ByteArray(65536)
                    while (true) { val n = g.read(b); if (n < 0) break; c.write(b, 0, n); ozet.update(b, 0, n); inen += n; yuzde = (inen * 100 / boyut).toInt().coerceAtMost(100) }
                } }
                if (ozet.digest().joinToString("") { "%02x".format(it) } != y.getString("sha256")) throw java.io.IOException("özet")
                val kurucu = app.packageManager.packageInstaller
                val no = kurucu.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply { setAppPackageName(app.packageName) })
                kurucu.openSession(no).use { o ->
                    o.openWrite("apk", 0, f.length()).use { c -> f.inputStream().use { it.copyTo(c) }; o.fsync(c) }
                    val bayrak = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                    o.commit(PendingIntent.getBroadcast(app, no, Intent(app, GuncelleAlici::class.java), bayrak).intentSender)
                }
            } catch (_: Exception) { asama = ""; hata = "Güncelleme indirilemedi. Yeniden dene." } finally { f.delete() }
        }
        return bilgi()
    }
}

/** Kurulumun sonucu: onay gerekiyorsa Android'in ekranını açar. */
class GuncelleAlici : BroadcastReceiver() {
    @Suppress("DEPRECATION") override fun onReceive(c: Context, i: Intent) {
        val g = (c.applicationContext as Uygulama).guncelleyici; g.asama = ""
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)?.let { c.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            PackageInstaller.STATUS_SUCCESS, PackageInstaller.STATUS_FAILURE_ABORTED -> {}
            PackageInstaller.STATUS_FAILURE_CONFLICT, PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> g.hata = "Bu sürüm kurulu uygulamanın üstüne kurulamıyor. Yedek al, uygulamayı kaldırıp yeniden kur."
            else -> g.hata = "Güncelleme kurulamadı. Yeniden dene."
        }
    }
}
