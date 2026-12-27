package haypserf.focus

import android.accessibilityservice.AccessibilityService
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.PixelFormat
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.Gravity
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import android.widget.TextView

/** Açık uygulamayı ve tarayıcı adresini izler, süreyi sayar, engeli uygular. */
class Nobetci : AccessibilityService() {
    companion object {
        @Volatile var calisiyor = false; private set
        /** Tarayıcı başka adrese gönderildi; sayfa değişene kadar çubukta eski adres durur. */
        @Volatile var sonYonlendirme = -100_000L
    }

    private val el = Handler(Looper.getMainLooper())
    private var sonTik = 0L
    private var sonKayit = 0L
    private var sonEsit = -100_000L
    /** Tarayıcı → son okunan adres. Çubuk kaydırınca ya da tam ekranda kaybolur; süre saymaya devam etmek için saklanır. */
    private val sonAdres = HashMap<String, String>()
    /** Engel ekranı açıkken hedefin hâlâ göründüğü ilk an (bölünmüş ekran); 0: böyle bir durum yok */
    private var yanYana = 0L
    /** Ana ekrana atılan ve henüz ekrandan kaybolmamış uygulama */
    private var gonderilen: String? = null
    private var sonEv = -100_000L
    private var sonAcilis = -100_000L
    /** "Ana ekrana dön" biçiminde bir kez atılan tarayıcılar; engelsiz sayfaya geçince silinir */
    private val kapatilan = HashSet<String>()

    private val tik = object : Runnable {
        override fun run() { guvenli { say() }; el.postDelayed(this, 1000) }
    }
    private val bak = Runnable { guvenli { uygula(hedefler()) } }
    private val ekran = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { if (i.action == Intent.ACTION_SCREEN_OFF) dur() else basla() }
    }

    override fun onServiceConnected() {
        calisiyor = true
        registerReceiver(ekran, IntentFilter(Intent.ACTION_SCREEN_ON).apply { addAction(Intent.ACTION_SCREEN_OFF) })
        if (getSystemService(PowerManager::class.java).isInteractive) basla()
    }
    override fun onUnbind(i: Intent?): Boolean {
        if (calisiyor) { calisiyor = false; dur(); unregisterReceiver(ekran) }
        return super.onUnbind(i)
    }
    override fun onInterrupt() {}
    override fun onAccessibilityEvent(e: AccessibilityEvent) { el.removeCallbacks(bak); el.postDelayed(bak, 80) }

    private fun basla() { el.removeCallbacks(tik); sonTik = SystemClock.elapsedRealtime(); el.post(tik) }
    private fun dur() { el.removeCallbacks(tik); el.removeCallbacks(bak); motor.kaydet(); (application as Uygulama).esitle() }

    /** Pencereler okunurken başka uygulama kapanabilir; tek bir hata hizmeti düşürmesin. */
    private inline fun guvenli(is_: () -> Unit) = try { is_() } catch (e: RuntimeException) { android.util.Log.w("Haypserfocus", e); Unit }

    private fun say() {
        val simdi = SystemClock.elapsedRealtime(); val gecen = (simdi - sonTik) / 1000.0
        sonTik = simdi
        val h = hedefler()
        // 5 sn'den uzun boşluk uyku/askı demektir, sayılmaz.
        if (gecen > 0 && gecen < 5) for (u in motor.say(h, gecen)) uyar("“${u.ad}” için ${Kurallar.sure(u.kalanSn)} kaldı.")
        (application as Uygulama).guncelleyici.arada(simdi) { s -> el.post { uyar("Haypserfocus $s çıktı. Güncellemek için uygulamayı aç.") } }
        uygula(h)
        if (simdi - sonKayit > 10_000) { sonKayit = simdi; motor.kaydet() }
        if (simdi - sonEsit > 45_000) { sonEsit = simdi; (application as Uygulama).esitle() }
    }

    /** Ekranda görünen uygulamalar; bölünmüş ekranda birden çoktur. Küçük oynatıcı penceresi sayılmaz. */
    private fun hedefler(): List<Hedef> = windows
        .filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION && !it.isInPictureInPictureMode }
        .mapNotNull { it.root }.mapNotNull { kok ->
            val p = kok.packageName?.toString() ?: return@mapNotNull null
            if (p in dokunulmaz) null else Hedef(p, AdresCubugu.TARAYICILAR[p]?.let { adresOku(kok, p, it) }, bolumBul(kok, p))
        }.distinct()

    private fun bolumBul(kok: AccessibilityNodeInfo, paket: String): String? = Bolum.HEPSI.firstOrNull { b ->
        b.paket == paket && b.gorunumler.any { k -> kok.findAccessibilityNodeInfosByViewId("$paket:id/$k").any { it.isVisibleToUser } }
    }?.id

    private fun adresOku(kok: AccessibilityNodeInfo, paket: String, kimlikler: List<String>): String? {
        val cubuk = kimlikler.firstNotNullOfOrNull { k ->
            kok.findAccessibilityNodeInfosByViewId("$paket:id/$k").firstOrNull() ?: kok.findAccessibilityNodeInfosByViewId(k).firstOrNull()
        } ?: return sonAdres[paket]
        // Adres yazılırken yarım metin değerlendirilmez.
        if (cubuk.isFocused) return sonAdres[paket]
        val adres = AdresCubugu.coz(cubuk.text) ?: AdresCubugu.coz(cubuk.contentDescription) ?: altMetin(cubuk, 0)
        if (adres == null) sonAdres.remove(paket) else sonAdres[paket] = adres
        return adres
    }
    private fun altMetin(n: AccessibilityNodeInfo, derinlik: Int): String? {
        if (derinlik > 3) return null
        for (i in 0 until n.childCount) {
            val c = n.getChild(i) ?: continue
            (AdresCubugu.coz(c.text) ?: AdresCubugu.coz(c.contentDescription) ?: altMetin(c, derinlik + 1))?.let { return it }
        }
        return null
    }

    private fun uygula(hedefler: List<Hedef>) {
        val simdi = SystemClock.elapsedRealtime()
        // Ana ekrana dönüş sürerken engelli uygulama bir süre daha görünür; kaybolana kadar yeni işlem yapılmaz.
        if (gonderilen != null && hedefler.any { it.paket == gonderilen } && simdi - sonEv < 5000) return
        gonderilen = null
        val engelli = hedefler.filter { it.adres == null || simdi - sonYonlendirme > 3000 }.mapNotNull { h -> motor.engelBul(h)?.let { h to it } }
        kapatilan.removeAll { p -> hedefler.any { it.paket == p && it.adres != null } && engelli.none { it.first.paket == p } }
        val (h, e) = engelli.firstOrNull() ?: run { yanYana = 0; return }
        // Yalnız bölüm engelliyse grubun biçimine bakılmaz, uygulamadan atılır.
        if (h.bolum != null && h.bolum in e.grup.uygulamalar && h.paket !in e.grup.uygulamalar) { bolumdenAt(h, e); return }
        val serbest = e.neden != "kilit"
        if (serbest && e.grup.bicim == "kapat") {
            // Tarayıcı her açılışta aynı sekmeyle gelir; ikinci seferde başka sayfaya geçebilsin diye engel ekranı açılır.
            if (h.adres == null || kapatilan.add(h.paket)) { evAt(h, e); return }
        }
        if (serbest && e.grup.bicim == "yonlendir" && h.adres != null) {
            val yer = webAdres(e.grup.yonAdres)
            if (yer != null && motor.engelBul(Hedef(h.paket, yer)) == null && adresAc(this, h.paket, yer)) { sonAdres.remove(h.paket); return }
        }
        // Bölünmüş ekranda engel ekranı yalnız bir yarıyı kaplayabilir; o zaman ana ekrana dönülür.
        if (EngelEkrani.gorunuyor) {
            if (yanYana == 0L) yanYana = simdi else if (simdi - yanYana > 3000) evAt(h, e)
            return
        }
        yanYana = 0
        if (simdi - sonAcilis < 1000) return
        sonAcilis = simdi; sonAdres.remove(h.paket)
        startActivity(EngelEkrani.niyet(this, e.grup.id, h))
    }
    private fun evAt(h: Hedef, e: Engel) {
        sonEv = SystemClock.elapsedRealtime(); gonderilen = h.paket; yanYana = 0
        performGlobalAction(GLOBAL_ACTION_HOME); uyar("“${e.grup.ad}” şu an kapalı.")
    }

    /** Önce geri gidilir: uygulama bölümde kalırsa her açılışta yeniden atılır, başka yerine girilemez. */
    private fun bolumdenAt(h: Hedef, e: Engel) {
        sonEv = SystemClock.elapsedRealtime(); gonderilen = h.paket; yanYana = 0
        performGlobalAction(GLOBAL_ACTION_BACK); el.postDelayed({ performGlobalAction(GLOBAL_ACTION_HOME) }, 400)
        uyar("“${e.grup.ad}”: ${Bolum.HEPSI.first { it.id == h.bolum }.ad} şu an kapalı.")
    }

    private var kutu: TextView? = null
    private val kutuKapat = Runnable { kutu?.let { getSystemService(WindowManager::class.java).removeView(it) }; kutu = null }
    /** Bildirim izni istememek için kısa uyarı, hizmetin kendi katmanında gösterilir; dokunuşu engellemez. */
    private fun uyar(metin: String) {
        el.removeCallbacks(kutuKapat); kutuKapat.run()
        val dp = resources.displayMetrics.density; val b = (14 * dp).toInt()
        val v = TextView(this).apply {
            text = metin; textSize = 16f; setTextColor(getColor(R.color.m1)); setPadding(b + b / 2, b, b + b / 2, b)
            background = android.graphics.drawable.GradientDrawable().apply { setColor(getColor(R.color.m10)); cornerRadius = 12 * dp; setStroke(dp.toInt(), getColor(R.color.m7)) }
        }
        getSystemService(WindowManager::class.java).addView(v, WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = (56 * dp).toInt() })
        kutu = v
        el.postDelayed(kutuKapat, 4000)
    }
}

fun webAdres(s: String): String? {
    val a = s.trim().ifEmpty { return null }
    val u = if (Regex("""^[a-zA-Z][\w+.-]*://""").containsMatchIn(a)) a else "https://$a"
    return u.takeIf { Regex("""^https?://[^/?#\s]+\S*$""", RegexOption.IGNORE_CASE).matches(it) }
}

/** Adresi verilen tarayıcıda açar. */
fun adresAc(c: Context, paket: String, adres: String): Boolean = try {
    Nobetci.sonYonlendirme = SystemClock.elapsedRealtime()
    c.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(adres)).addCategory(Intent.CATEGORY_BROWSABLE).setPackage(paket).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        .putExtra("com.android.browser.application_id", c.packageName))
    true
} catch (_: android.content.ActivityNotFoundException) { false }
