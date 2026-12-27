package haypserf.focus

/**
 * Uygulamanın içinde tek başına engellenebilen bölüm. Kimliği, grubun uygulama listesinde paket adı gibi durur:
 * ayar biçimi değişmez ve eski sürümler de eşitlemede korur.
 * gorunumler: bölüm ekrandayken görünen görünüm kimlikleri; uygulama güncellenince değişebilir.
 */
class Bolum(val id: String, val paket: String, val ad: String, val gorunumler: List<String>) {
    companion object {
        val HEPSI = listOf(Bolum("bolum.youtube.shorts", "com.google.android.youtube", "YouTube Shorts", listOf("reel_recycler", "reel_player_page_container")))
    }
}
