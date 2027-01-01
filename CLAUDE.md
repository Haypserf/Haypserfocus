# Haypserfocus: çalışma notları

Ne olduğu, kurulum ve klasör yapısı [README.md](README.md)'de, eşitleme sunucusu [sunucu/OKU.md](sunucu/OKU.md)'de. Burada yalnız koda bakınca hemen anlaşılmayan şeyler var.

## Birlikte değişmesi gerekenler

| JavaScript | Kotlin (`android/cekirdek`) |
|---|---|
| `eklenti/ortak/kurallar.js` | `Kurallar.kt` |
| `eklenti/ortak/esitle.js` | `Esitle.kt` |
| `eklenti/ortak/ayar.js` (şema, varsayılanlar) | `Model.kt` |
| `buyuk` (`eklenti/ortak/surum.js`) | `Kurallar.surumBuyuk` |
| `eklenti/arka/arka.js` ve `masaustu/motor.js` | `Motor.kt` |

- Eşitleme sınırları (şifreli kayıtta 300.000 karakter, 20 cihaz ve bunu söyleyen uyarı metni) `sunucu/kaynak/sunucu.js`, `esitle.js` ve `Esitle.kt`'de birlikte değişir.
- `test/vakalar.mjs`, saf JS işlevlerinin sonuçlarını `vakalar.json`'a yazar; `KurallarTest.kt` Kotlin'i bunlarla karşılaştırır. Sıra: JS'i değiştir, gerekiyorsa `vakalar.mjs`'e yeni vaka ekle, `node test/vakalar.mjs`, Kotlin'i değiştir, `./gradlew :cekirdek:test`. Dosya eskiyse `birim.mjs` kalır.
- Sayaç ve engel kararının üç kopyasını (`arka.js`, `motor.js`, `Motor.kt`) karşılaştıran test yoktur. Birinde yapılan düzeltmeyi öbür ikisinde de ara. `Motor.kt`'yi `MotorTest.kt`, `motor.js`'i `test/masaustu.mjs`, `arka.js`'i Chrome ve Zen testleri dener.
- `eklenti/ortak/` ya da `eklenti/sayfalar/` altına eklenen ve uygulamaların da kullandığı dosya kendiliğinden kopyalanmaz: `masaustu/hazirla.mjs`, `android/app/build.gradle.kts` ve `kabuk/*.html` listelerine ekle. Arka planın dosya listesi de iki yerdedir: `manifest.json` (Firefox) ve `arka.js` başındaki `importScripts` (Chrome).
- `ayarlar.js`, `ekran.js` ve stiller eklentide, telefonda ve Windows'ta aynı dosyadır. Uygulamaya özgü kısım `platform.js` içindeki `Kabuk` nesnesine girer.

## Elle düzenlenmeyen dosyalar

| Dosya | Kaynağı | Üreten |
|---|---|---|
| `eklenti/icerik/gizle.css` | `eklenti/ortak/ozellikler.js` | `node test/uret.mjs` |
| `android/cekirdek/src/test/resources/vakalar.json` | `kurallar.js`, `esitle.js`, `surum.js` | `node test/vakalar.mjs` |
| `eklenti/simge/*.png`, `masaustu/simge.png` | `eklenti/simge/simge.svg` | `node test/simge.mjs` |
| `paket/` (Chrome bildirimi dahil) | `eklenti/` | `python3 paketle.py` |
| `masaustu/yuz/` | `eklenti/`, `kabuk/`, `masaustu/platform/` | `node masaustu/hazirla.mjs` |

İlk üçü depoda durur, kaynağıyla birlikte commit edilir. `simge.mjs` çizim farkından dolayı SVG değişmeden de PNG'leri değiştirebilir; simge değişmediyse çalıştırma.

## Derleme ve test

Komutlar depo kökünden. Şunlar Linux bulut kapsayıcısında çalıştı (Node 22, JDK 21, Chrome ve genel kurulu Playwright vardı):

- `node --test test/birim.mjs`: kurulum istemez.
- `python3 paketle.py`: önce `gizle.css`'i üretir ve `birim.mjs`'i çalıştırır.
- `(cd sunucu && npm ci)`, sonra `node --test test/esitle.mjs`: gerçek sunucu kodunu yerelde açar.
- `(cd android && ./gradlew :cekirdek:test)`: Android SDK istemez. `node test/android_esitle.mjs` JS ile Kotlin'i yerel sunucuda buluşturur (`sunucu/` kurulumu ister); `EsitleTest` tek başına çalıştırılınca atlanır.
- `npm ci`, `python3 paketle.py`, sonra `node test/chrome_engel.mjs` ve `node test/chrome_esitle.mjs <görüntü klasörü>` (ikincisi `sunucu/` kurulumu da ister). `paket/chrome`'u denerler: eklenti değiştiyse önce yeniden paketle.
- `node test/chrome_site.mjs <görüntü klasörü> kick`: gerçek siteye bağlanır (yalnız Kick denendi). Bulut ağı bazı siteleri engelleyebilir, o zaman kalan test seçici hatası demek değildir. Klasörü önce sen oluştur.
- `node test/telefon.mjs <görüntü klasörü>`: telefon sayfaları, sahte köprüyle.
- `(cd masaustu && npm ci)`, sonra `xvfb-run -a node test/masaustu.mjs <görüntü klasörü>`: sahte öndeki programla (`sunucu/` kurulumu da ister).

Kapsayıcıda çalışmayan ya da başka ortam isteyenler:

- APK (`:app:assembleRelease`): Android SDK ister. `:app:connectedDebugAndroidTest` ayrıca emülatör ister.
- `test/*.py` içindeki Zen testleri: Windows'ta `C:\Program Files\Zen Browser\zen.exe` arar.
- `windows.js`, kurulum dosyası ve güncelleme: yalnız Windows'ta denenir. `main` dışındaki bir dala gönderilen `masaustu/`, `kabuk/`, `eklenti/ortak/` ya da `eklenti/sayfalar/` değişikliği **Windows** iş akışını çalıştırır.

Yayın akışı Chrome, telefon sayfası ve Zen testlerini çalıştırmaz. Eklentiye ya da sayfalara dokunduysan bunları sen çalıştır, çalıştıramadığını söyle.

## Kurallar

- Değişken, işlev ve dosya adları, yorumlar, arayüz metni ve commit iletileri Türkçedir. Kod sıktır: kısa adlar, tek satırda birkaç ifade. Bulunduğun dosyanın biçimine uy, biçimlendirici çalıştırma.
- Renkler yalnız `eklenti/sayfalar/stil.css`'teki `--m1`…`--m11` paletinden gelir; yeni renk ekleme. Değişken kullanılamayan yerlerde (`stil.xml`, `site.js`, `ana.js`, rozet) aynı değerler elle yazılıdır. Tek istisna rozetin beyaz yazısıdır.
- Sayfalarda öğeler `ortak.js`'teki `el()` ile kurulur; `innerHTML` kullanılmaz.
- Gerekçesiz yeni izin ya da ağ isteği ekleme. Şu an yalnız GitHub yayınlarına ve kullanıcının kendi eşitleme sunucusuna bağlanılır.
- Firefox kimliği `odak-kalkani@haypserf` değişmez. Android `applicationId` ve imza anahtarı da öyle: değişirse kurulu uygulama güncellenmez.
- Site logoları tarayıcının kendi simge kaydından okunur (Chrome'da yalnız `paketle.py`'nin eklediği `favicon` izniyle) ve yalnız o cihazda `simgeler` altında saklanır; dışarıdaki bir simge servisine istek atma.
- `ozellikler.js`'teki özellik kimlikleri kullanıcının ayarında saklanır; adını değiştirmek seçimi siler.

## Eski sürümlerle uyum

Cihazlar aynı anda güncellenmez; Chrome eklentisi elle güncellendiği için uzun süre eski kalabilir. Saklanan `ayar`, `durum`, `ekran`, `esit` kayıtlarında ve eşitleme kayıtlarında:

- Var olan alanın adını, anlamını ya da biçimini değiştirme; yeni alan ekle ve yokluğunu varsayılanla karşıla.
- Yeni ayar alanını `Ayar.duzelt`'e (`ayar.js`) eklemezsen okunurken atılır. Eski sürümün `duzelt`'i de tanımadığı alanı atar ve eşitlemede ortak ayardan siler. Eski sürümlü bir cihaz bağlıyken yeni ayar bu yüzden varsayılana dönebilir; değişikliği yaparken bunu hesaba kat ve söyle.
- Her cihaz yalnız kendi `cihaz-<id>` kaydını yazar. Şifreli kayıt 300.000 karakteri aşarsa sunucu isteği reddeder.
- `aralik` (gruba göre) ve `ekranAralik` (güne göre), sayılan saniyelerin hangi ana düştüğünü tutar. `Esitle.toplam` ve `ekranOzet` bunlarla, iki cihazın aynı anda saydığı süreyi bir kez ekler. Süre sayan her yeni yer `aralikEkle`'yi de çağırmalı. Aralık göndermeyen eski sürümün süresi düz toplanır.
- Gün anahtarında ay sıfırdan başlar: `2026-11-25`, 25 Aralık'tır.

## Yayın

`main`'e giren kodun sürümü (`eklenti/manifest.json`) daha yayımlanmamışsa **Yayın** iş akışı testlerden sonra yayını kendiliğinden çıkarır ve kurulu uygulamalar bu sürümü bulur. Kullanıcı istemedikçe sürümü yükseltme. İstenirse yalnız `node test/surum.mjs <sürüm>` kullan: sürüm üç dosyadadır ve `birim.mjs` aynı olmalarını bekler. `sunucu/` değişikliği `main`'e girince sürüm beklemeden canlı sunucuya kurulur.
