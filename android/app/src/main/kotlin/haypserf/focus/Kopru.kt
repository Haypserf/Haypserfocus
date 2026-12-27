package haypserf.focus

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.PersistableBundle
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.Collator
import java.util.Locale

/** Sayfaların çağırdığı işlevler (kabuk/kopru.js). WebView bunları kendi iş parçacığında çalıştırır. */
class Kopru(private val e: AnaEkran) {
    private val g get() = (e.application as Uygulama).guncelleyici
    @JavascriptInterface fun iste(m: String): String = when (JSONObject(m).optString("islem")) {
        "surum" -> g.bilgi()
        "surumDenetle" -> g.denetle()
        "surumKur" -> g.kur()
        else -> e.motor.iste(m)
    }
    @JavascriptInterface fun ayarOku(): String? = e.motor.ayarOku()
    @JavascriptInterface fun ayarYaz(json: String) = e.motor.ayarYaz(json)

    @JavascriptInterface fun durum(): String {
        val ad = ComponentName(e, Nobetci::class.java)
        val acik = Settings.Secure.getString(e.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty().split(':').any { ComponentName.unflattenFromString(it) == ad }
        return JSONObject().put("izin", acik).put("calisiyor", Nobetci.calisiyor).toString()
    }

    @JavascriptInterface fun uygulamalar(): String {
        val pm = e.packageManager; val sira = Collator.getInstance(Locale.forLanguageTag("tr"))
        val l = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .distinctBy { it.activityInfo.packageName }.filter { it.activityInfo.packageName !in e.dokunulmaz }
            .map { it.activityInfo.packageName to it.activityInfo.applicationInfo.loadLabel(pm).toString() }
            .let { kurulu -> kurulu + Bolum.HEPSI.filter { b -> kurulu.any { it.first == b.paket } }.map { it.id to "${it.ad} (açılınca atar)" } }.sortedWith { a, b -> sira.compare(a.second, b.second) }
        return JSONArray(l.map { JSONObject().put("paket", it.first).put("ad", it.second) }).toString()
    }

    @JavascriptInterface fun simge(paket: String): String? = try {
        val d = e.packageManager.getApplicationIcon(Bolum.HEPSI.find { it.id == paket }?.paket ?: paket); val b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
        d.setBounds(0, 0, 96, 96); d.draw(Canvas(b))
        "data:image/png;base64," + Base64.encodeToString(ByteArrayOutputStream().also { b.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray(), Base64.NO_WRAP)
    } catch (_: android.content.pm.PackageManager.NameNotFoundException) { null }

    @JavascriptInterface fun kopyala(metin: String) = e.runOnUiThread { e.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Haypserfocus", metin).apply { description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) } }) }
    @JavascriptInterface fun disaAktar(metin: String) = e.runOnUiThread { e.disaAktar(metin) }
    @JavascriptInterface fun erisilebilirlikAc() = e.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
    @JavascriptInterface fun uygulamaBilgisiAc() = e.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", e.packageName, null)))
}
