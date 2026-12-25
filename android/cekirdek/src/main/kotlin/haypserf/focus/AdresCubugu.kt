package haypserf.focus

/** Tarayıcıların adres çubuğundan adres okuma. */
object AdresCubugu {
    private val CHROMIUM = listOf("url_bar")
    private val FIREFOX = listOf("mozac_browser_toolbar_url_view", "ADDRESSBAR_URL_BOX", "ADDRESSBAR_URL")

    /** Tarayıcı paketi → adres çubuğunun görünüm kimlikleri */
    val TARAYICILAR: Map<String, List<String>> = mapOf(
        "com.android.chrome" to CHROMIUM, "com.chrome.beta" to CHROMIUM, "com.chrome.dev" to CHROMIUM, "com.chrome.canary" to CHROMIUM,
        "org.chromium.chrome" to CHROMIUM, "com.brave.browser" to CHROMIUM, "com.brave.browser_beta" to CHROMIUM, "com.microsoft.emmx" to CHROMIUM,
        "com.vivaldi.browser" to CHROMIUM, "com.kiwibrowser.browser" to CHROMIUM, "org.cromite.cromite" to CHROMIUM,
        "org.mozilla.firefox" to FIREFOX, "org.mozilla.firefox_beta" to FIREFOX, "org.mozilla.fenix" to FIREFOX, "org.mozilla.focus" to FIREFOX,
        "org.mozilla.fennec_fdroid" to FIREFOX, "org.ironfoxoss.ironfox" to FIREFOX,
        "com.sec.android.app.sbrowser" to listOf("location_bar_edit_text"), "com.sec.android.app.sbrowser.beta" to listOf("location_bar_edit_text"),
        "com.opera.browser" to listOf("url_field"), "com.opera.mini.native" to listOf("url_field"), "com.opera.gx" to listOf("url_field", "url_bar"),
        "com.duckduckgo.mobile.android" to listOf("omnibarTextInput")
    )

    private val alanRe = Regex("""^(?:[\p{L}\p{N}](?:[\p{L}\p{N}_-]*[\p{L}\p{N}])?\.)+[\p{L}][\p{L}\p{N}-]+(?::\d+)?$""")

    /** Çubukta yazan metni adrese çevirir; arama metni, ipucu ya da tarayıcı sayfasıysa null. */
    fun coz(metin: CharSequence?): String? {
        // Çubuklar yön işaretleri ve "kick.com. Ara veya adres gir" gibi açıklamalar ekleyebilir.
        val s = (metin ?: return null).toString().replace(Regex("""[\u200B-\u200F\u202A-\u202E\u2066-\u2069]"""), "").trim()
            .replace(Regex("""^(\S+?)[.,;]\s.*$""", RegexOption.DOT_MATCHES_ALL), "$1")
        if (s.isEmpty() || s.any { it.isWhitespace() }) return null
        val sema = Regex("""^(https?)://""", RegexOption.IGNORE_CASE).find(s)
        if (sema == null && s.contains("://")) return null
        val kalan = s.substring(sema?.value?.length ?: 0)
        val alan = kalan.takeWhile { it != '/' && it != '?' && it != '#' }
        if (sema == null && !alanRe.matches(alan) || alan.isEmpty()) return null
        return (sema?.value?.lowercase() ?: "https://") + kalan
    }
}
