package haypserf.focus

import android.app.Application
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.view.View
import android.view.WindowInsets
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

class Uygulama : Application() {
    val motor by lazy {
        val p = getSharedPreferences("haypserfocus", MODE_PRIVATE)
        Motor(object : Depo {
            override fun oku(ad: String) = p.getString(ad, null)
            override fun yaz(ad: String, deger: String) { p.edit().putString(ad, deger).apply() }
        }, "${Build.MANUFACTURER.replaceFirstChar { it.uppercase() }} ${Build.MODEL}", ::uygulamaAdi).also { it.degisti = { esitle(2) } }
    }
    private fun uygulamaAdi(paket: String) = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(paket, 0)).toString() } catch (_: PackageManager.NameNotFoundException) { null }

    val guncelleyici by lazy { Guncelleyici(this) }
    private val sira = Executors.newSingleThreadScheduledExecutor()
    private var bekleyen: ScheduledFuture<*>? = null
    /** Arka planda bir eşitleme turu; bekleyen varsa onun yerine geçer. Eşitleme kapalıysa bir şey yapmaz. */
    @Synchronized fun esitle(gecikmeSn: Long = 0) { bekleyen?.cancel(false); bekleyen = sira.schedule({ motor.esitle() }, gecikmeSn, TimeUnit.SECONDS) }

    /** Engellenemeyen paketler: engellenirse telefon kullanılamaz ya da ayara dönülemez. */
    val dokunulmaz: Set<String> by lazy {
        val pm = packageManager
        val ev = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0).map { it.activityInfo.packageName }
        val telefon = pm.queryIntentActivities(Intent(Intent.ACTION_DIAL), 0).map { it.activityInfo.packageName }
        (ev + telefon + listOf(packageName, "com.android.systemui", "com.android.settings", "android")).toSet()
    }
}

val Context.motor get() = (applicationContext as Uygulama).motor
val Context.dokunulmaz get() = (applicationContext as Uygulama).dokunulmaz

/** Android 15'ten beri içerik sistem çubuklarının altına uzanır; içeriği çubuk ve klavye kadar içeri alır. */
fun View.kenarBoslugu() {
    if (Build.VERSION.SDK_INT < 30) return
    setOnApplyWindowInsetsListener { v, i ->
        val k = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
        v.setPadding(k.left, k.top, k.right, k.bottom)
        WindowInsets.CONSUMED
    }
}
