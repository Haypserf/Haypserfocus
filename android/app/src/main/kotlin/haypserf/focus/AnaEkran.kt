package haypserf.focus

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.Toast

/** Eklentinin ayar sayfasını ve telefonun durum sayfasını gösterir. Yalnız uygulamanın içindeki dosyalar açılır. */
class AnaEkran : Activity() {
    private companion object { const val KOK = "file:///android_asset/"; const val YEDEK_AC = 1; const val YEDEK_YAZ = 2; var sonCokme = -100_000L }
    private lateinit var web: WebView
    private var secim: ValueCallback<Array<Uri>>? = null
    private var yedek: String? = null

    @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.m11))
            settings.javaScriptEnabled = true
            settings.allowContentAccess = true
            settings.textZoom = 100
            addJavascriptInterface(Kopru(this@AnaEkran), "Kopru")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = !r.url.toString().startsWith(KOK)
                // Bellek azalınca sistem sayfanın sürecini kapatabilir; yakalanmazsa uygulama (ve engelleme hizmeti) da kapanır.
                override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                    val t = SystemClock.elapsedRealtime()
                    if (t - sonCokme < 60_000) webBozuk() else { sonCokme = t; recreate() }
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(v: WebView, geri: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                    secim?.onReceiveValue(null); secim = geri
                    // Yedek dosyası bazı dosya yöneticilerinde JSON türüyle görünmez.
                    return baslat(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), YEDEK_AC).also { if (!it) secim = null }
                }
            }
        }
        setContentView(FrameLayout(this).apply { kenarBoslugu(); addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT) })
        web.loadUrl(KOK + "kabuk/durum.html")
    }

    private fun webBozuk() = setContentView(TextView(this).apply {
        kenarBoslugu(); gravity = Gravity.CENTER; textSize = 17f; setTextColor(getColor(R.color.m1))
        text = "Ayar sayfası açılamadı. Engelleme çalışmaya devam ediyor.\n\nPlay Store'dan “Android System WebView” ve Chrome'u güncelleyip yeniden dene."
    })

    private fun baslat(i: Intent, kod: Int) = try { startActivityForResult(i, kod); true } catch (_: ActivityNotFoundException) {
        Toast.makeText(this, "Dosya seçici bulunamadı.", Toast.LENGTH_LONG).show(); false
    }

    fun disaAktar(metin: String) {
        yedek = metin
        baslat(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, "haypserfocus-yedek.json"), YEDEK_YAZ)
    }

    @Deprecated("AndroidX eklememek için") override fun onActivityResult(kod: Int, sonuc: Int, d: Intent?) {
        val u = d?.data?.takeIf { sonuc == RESULT_OK }
        if (kod == YEDEK_AC) { secim?.onReceiveValue(u?.let { arrayOf(it) }); secim = null }
        if (kod == YEDEK_YAZ && u != null) yedek?.let { m ->
            val oldu = try { contentResolver.openOutputStream(u, "wt")!!.use { it.write(m.toByteArray()) }; true } catch (_: java.io.IOException) { false }
            Toast.makeText(this, if (oldu) "Yedek kaydedildi." else "Yedek kaydedilemedi.", Toast.LENGTH_LONG).show()
        }
    }

    @Deprecated("AndroidX eklememek için") override fun onBackPressed() { if (web.canGoBack()) web.goBack() else finish() }
    override fun onResume() { super.onResume(); (application as Uygulama).esitle() }
    override fun onPause() {
        // Ayar sayfası yazmayı 250 ms geciktirir; uygulamadan çıkarken bekleyen kayıt hemen yazılsın.
        web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null)
        super.onPause()
    }
    override fun onDestroy() { (web.parent as? ViewGroup)?.removeView(web); web.destroy(); super.onDestroy() }
}
