package haypserf.focus

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.text.SimpleDateFormat
import java.time.Instant
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.Date
import java.util.Locale

/** Engellenen uygulamanın ya da tarayıcının üstünde açılır (eklentideki engel.html). */
class EngelEkrani : Activity() {
    companion object {
        @Volatile var gorunuyor = false; private set
        fun niyet(c: Context, grup: String, h: Hedef): Intent = Intent(c, EngelEkrani::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION).putExtra("grup", grup).putExtra("paket", h.paket).putExtra("adres", h.adres)
    }

    private val el = Handler(Looper.getMainLooper())
    private val dp by lazy { resources.displayMetrics.density }
    private lateinit var govde: LinearLayout
    private var sayac: TextView? = null
    private var kalan = 0
    private var tur = 0
    private var imza = ""
    private val grup get() = intent.getStringExtra("grup").orEmpty()
    private val paket get() = intent.getStringExtra("paket").orEmpty()

    /** Yalnız ekran öndeyken işler; başka yere geçince bekletme sayacı durur. */
    private val tik = object : Runnable {
        override fun run() {
            if (sayac != null) { kalan--; if (kalan > 0) sayac!!.text = "$kalan" else { sayac = null; beklemeBitti() } } else if (imza != "bekle" && ++tur % 5 == 0) ciz()
            el.postDelayed(this, 1000)
        }
    }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        govde = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_VERTICAL; val p = (26 * dp).toInt(); setPadding(p, p, p, p) }
        setContentView(ScrollView(this).apply { isFillViewport = true; kenarBoslugu(); addView(govde, MATCH_PARENT, WRAP_CONTENT) })
        ciz()
    }
    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        val ayni = i.getStringExtra("grup") == grup && i.getStringExtra("paket") == paket
        setIntent(i)
        if (!ayni) { imza = ""; sayac = null; ciz() }
    }
    override fun onResume() { super.onResume(); gorunuyor = true; el.postDelayed(tik, 1000) }
    override fun onPause() { gorunuyor = false; el.removeCallbacks(tik); super.onPause() }
    // Arkada kalmasın: engelli uygulamaya dönülürse hizmet yeniden açar.
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) finish() }
    @Deprecated("Android 13 öncesi için") override fun onBackPressed() = eveDon()

    private fun ciz() {
        val b = motor.engelBilgi(grup)
        val im = if (b == null) "yok" else if (b.beklet) "bekle" else "${b.neden} ${b.acilis} ${b.izinKalan} ${b.mesaj}"
        if (im == imza) return
        imza = im
        govde.removeAllViews()
        govde.addView(ImageView(this).apply { setImageResource(R.drawable.simge_on); scaleX = 1.6f; scaleY = 1.6f; importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO },
            LinearLayout.LayoutParams((56 * dp).toInt(), (56 * dp).toInt()).apply { bottomMargin = (26 * dp).toInt() })
        if (b?.neden == null) {
            baslik(if (b == null) "Bu engel artık yok" else "Engel kalktı")
            if (b != null) metin("“${b.ad}” şu an açık.")
            dugme("${hedefAd()} uygulamasını aç", true) { hedefAc() }; dugme("Ana ekrana dön") { eveDon() }
            return
        }
        if (b.beklet) {
            baslik("Biraz bekle")
            metin("“${b.ad}” grubu beklemeden açılmıyor. Sonra ${sade(b.izinDk)} dk açık kalır.")
            motor.bekleBasla(grup); kalan = b.bekleSn
            sayac = TextView(this).apply { text = "$kalan"; textSize = 64f; typeface = Typeface.create("sans-serif-light", Typeface.NORMAL); setTextColor(getColor(R.color.m1)) }
            govde.addView(sayac, aralik(24))
            dugme("Ana ekrana dön") { eveDon() }
            return
        }
        baslik("“${b.ad}” şu an kapalı")
        metin(when (b.neden) {
            "kilit" -> "Bu grubu sen kilitledin."
            "saat" -> "Engelleme saatindesin."
            "gun" -> "Bu grup bugün kapalı."
            else -> "${mapOf("gun" to "Bugün", "saat" to "Bu saatte", "hafta" to "Bu hafta")[b.sinirTur]} ${Kurallar.sure(b.kullanilan)} kullandın, süre doldu."
        } + (b.acilis?.let { " Açılış: ${saatYaz(it)}." } ?: ""))
        if (b.mesaj.isNotBlank()) govde.addView(yazi(b.mesaj, 17f, R.color.m1).apply {
            val p = (16 * dp).toInt(); setPadding(p, p, p, p); background = GradientDrawable().apply { setColor(getColor(R.color.m10)); cornerRadius = 10 * dp }
        }, aralik(24))
        dugme("Ana ekrana dön", true, 28) { eveDon() }
        // Engelli sekme önde kaldıkça tarayıcı her açılışta engellenir; başka sayfaya geçiş yolu gerekir.
        if (intent.getStringExtra("adres") != null) {
            val yer = "https://www.google.com/"
            if (motor.engelBul(Hedef(paket, yer)) == null) dugme("Tarayıcıda başka sayfa aç") { adresAc(this, paket, yer) }
        }
        if (b.izinKalan > 0) dugme("${sade(b.izinDk)} dk izin al (bugün ${b.izinKalan} hakkın var)") { if (motor.izinAl(grup)) hedefAc() }
    }

    private fun beklemeBitti() {
        govde.removeViewAt(govde.childCount - 2)
        dugme("${hedefAd()} uygulamasını aç", true) { if (motor.bekleBitti(grup)) hedefAc() else { imza = ""; ciz() } }
    }

    private fun hedefAd(): String = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(paket, 0)).toString() } catch (_: android.content.pm.PackageManager.NameNotFoundException) { paket }
    private fun hedefAc() { packageManager.getLaunchIntentForPackage(paket)?.let { startActivity(it) }; finish() }
    private fun eveDon() { startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish() }

    private fun aralik(ust: Int, genis: Int = WRAP_CONTENT) = LinearLayout.LayoutParams(if (genis == WRAP_CONTENT) MATCH_PARENT else genis, WRAP_CONTENT).apply { topMargin = (ust * dp).toInt() }
    private fun yazi(s: String, boy: Float, renk: Int) = TextView(this).apply { text = s; textSize = boy; setTextColor(getColor(renk)); setLineSpacing(0f, 1.15f) }
    private fun baslik(s: String) = govde.addView(yazi(s, 28f, R.color.m1).apply { typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL) }, aralik(0))
    private fun metin(s: String) = govde.addView(yazi(s, 17f, R.color.m2), aralik(12))
    private fun dugme(s: String, ana: Boolean = false, ust: Int = 12, bas: () -> Unit) = govde.addView(yazi(s, 16f, if (ana) R.color.m11 else R.color.m1).apply {
        gravity = Gravity.CENTER; minHeight = (52 * dp).toInt(); val p = (14 * dp).toInt(); setPadding(p, p, p, p)
        if (ana) typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        val zemin = GradientDrawable().apply { setColor(getColor(if (ana) R.color.m1 else R.color.m9)); cornerRadius = 10 * dp; if (!ana) setStroke(dp.toInt(), getColor(R.color.m7)) }
        background = RippleDrawable(ColorStateList.valueOf(getColor(R.color.m3)), zemin, null)
        isFocusable = true; setOnClickListener { bas() }
    }, aralik(ust))

    private fun sade(d: Double) = if (d % 1 == 0.0) "${d.toInt()}" else "$d"
    private fun saatYaz(ms: Long): String {
        val tr = Locale.forLanguageTag("tr"); val s = SimpleDateFormat("HH:mm", tr).format(Date(ms)); val z = ZoneId.systemDefault()
        return when (ChronoUnit.DAYS.between(Instant.now().atZone(z).toLocalDate(), Instant.ofEpochMilli(ms).atZone(z).toLocalDate())) {
            0L -> s; 1L -> "yarın $s"; else -> SimpleDateFormat("EEEE", tr).format(Date(ms)) + " " + s
        }
    }
}
