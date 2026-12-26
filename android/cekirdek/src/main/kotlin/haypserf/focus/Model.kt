package haypserf.focus

import org.json.JSONArray
import org.json.JSONObject

class Kullanim(val donem: String, var sn: Double)
class Kilit(val bitis: Long, val gruplar: Set<String>)

/** Ayar biçimi eklenti/ortak/ayar.js ile aynıdır; varsayılanları ve düzeltmeyi orası yapar. */
class Grup(o: JSONObject) {
    val id: String = o.optString("id")
    val ad: String = o.optString("ad")
    val acik = o.optBoolean("acik", true)
    val siteler: String = o.optString("siteler")
    val uygulamalar = o.optJSONArray("uygulamalar").metinler().toSet()
    val gunler = o.optJSONArray("gunler")?.let { d -> (0 until d.length()).map { d.optInt(it, -1) } } ?: (0..6).toList()
    val saatler: String = o.optString("saatler")
    val sinirSn = maxOf(0.0, o.optDouble("sinirDk", 0.0) * 60)
    val sinirTur: String = o.optString("sinirTur", "gun")
    val birlesim: String = o.optString("birlesim", "veya")
    val bicim: String = o.optString("bicim", "engelle")
    val bekleSn = o.optInt("bekleSn", 15)
    val yonAdres: String = o.optString("yonAdres")
    val mesaj: String = o.optString("mesaj")
    val izinSayi = o.optInt("izinSayi", 0)
    val izinDk = o.optDouble("izinDk", 5.0)
    val ayarKoru = o.optBoolean("ayarKoru", false)
    val araliklar = Kurallar.saatCoz(saatler) ?: emptyList()
}

class Ayar(o: JSONObject) {
    val gunBas = o.optInt("gunBas", 0)
    val guncelle = o.optBoolean("guncelle", true)
    val uyariDk = o.optDouble("uyariDk", 1.0)
    val gruplar = o.optJSONArray("gruplar")?.let { d -> (0 until d.length()).mapNotNull { d.optJSONObject(it) }.map(::Grup) } ?: emptyList()
}

/** Eklentideki "durum" kaydıyla aynı biçimde saklanır. */
class Durum(o: JSONObject = JSONObject()) {
    val kullanim = HashMap<String, MutableMap<String, Kullanim>>()
    val izin = HashMap<String, Long>()
    val izinSayi = HashMap<String, Pair<String, Int>>()
    var kilit: Kilit? = null
    /** Sayılan sürenin saniye aralıkları (Esitle.aralikCoz): gruba göre ve ekran süresi için güne göre */
    val aralik = HashMap<String, MutableList<Long>>()
    val ekranAralik = HashMap<String, MutableList<Long>>()

    init {
        for ((ad, kap) in listOf("aralik" to aralik, "ekranAralik" to ekranAralik)) o.optJSONObject(ad)?.let { k -> for (id in k.keys()) k.optJSONArray(id)?.let { l -> kap[id] = (0 until l.length()).mapTo(ArrayList()) { l.optLong(it) } } }
        o.optJSONObject("kullanim")?.let { k -> for (id in k.keys()) k.optJSONObject(id)?.let { g ->
            kullanim[id] = HashMap<String, Kullanim>().also { for (tur in g.keys()) g.optJSONArray(tur)?.let { d -> it[tur] = Kullanim(d.optString(0), d.optDouble(1, 0.0)) } }
        } }
        o.optJSONObject("izin")?.let { for (id in it.keys()) izin[id] = it.optLong(id) }
        o.optJSONObject("izinSayi")?.let { for (id in it.keys()) it.optJSONArray(id)?.let { d -> izinSayi[id] = d.optString(0) to d.optInt(1) } }
        o.optJSONObject("kilit")?.let { kilit = Kilit(it.optLong("bitis"), it.optJSONArray("gruplar").metinler().toSet()) }
    }

    fun json() = JSONObject().apply {
        put("kullanim", JSONObject().also { k -> for ((id, g) in kullanim) k.put(id, JSONObject().also { for ((tur, x) in g) it.put(tur, JSONArray().put(x.donem).put(x.sn)) }) })
        put("izin", JSONObject().also { for ((id, t) in izin) it.put(id, t) })
        put("izinSayi", JSONObject().also { for ((id, x) in izinSayi) it.put(id, JSONArray().put(x.first).put(x.second)) })
        for ((ad, kap) in listOf("aralik" to aralik, "ekranAralik" to ekranAralik)) put(ad, JSONObject().also { for ((id, l) in kap) it.put(id, JSONArray(l)) })
        kilit?.let { put("kilit", JSONObject().put("bitis", it.bitis).put("gruplar", JSONArray(it.gruplar.toList()))) }
    }
}

fun JSONArray?.metinler(): List<String> = if (this == null) emptyList() else (0 until length()).map { optString(it) }
