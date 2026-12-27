# Haypserfocus

Firefox (Zen) ve Chrome için Türkçe site engelleyici: gruplu engelleme (gün, saat, süre sınırı, bekletme, yönlendirme, kilit) ve YouTube, Instagram, Kick, Twitch, X, Reddit, TikTok için 158 gizleme özelliği.

Android uygulaması aynı grupları telefondaki uygulamalara ve tarayıcıdaki sitelere (`android/`), Windows uygulaması bilgisayar programlarına uygular (`masaustu/`). Hepsi ekran süresini sayar.

Veri cihazda kalır; uygulamalar yalnız yeni sürüm için GitHub'a bakar. Eşitleme açılırsa gruplar, kilit, kullanım ve ekran süresi uçtan uca şifrelenip senin kurduğun sunucuya gider; süre sınırları bütün cihazlarda ortak dolar. Kurulum: [sunucu/OKU.md](sunucu/OKU.md).

## Kurulum

`python paketle.py` iki sürümü de `paket/` içine üretir.

- **Chrome:** `chrome://extensions` → sağ üstten "Geliştirici modu" → "Paketlenmemiş öğe yükle" → `paket/chrome` klasörü. Klasör silinirse eklenti de gider. Güncellemede aynı sayfada yenile düğmesine bas, sonra açık siteleri yenile.
- **Zen:** `paket/haypserfocus-<sürüm>-firefox.xpi` dosyasını Zen'de aç. İmzasızdır, `xpinstall.signatures.required` = `false` ister. Normal Firefox imzasız paketi kalıcı kurmaz.

Gizli pencerede de çalışması için tarayıcının eklenti ayarından izin gerekir (Chrome'da gizli pencere denenmedi).

- **Android (8 ve sonrası):** APK'yı telefonda aç, sonra uygulamanın istediği erişilebilirlik iznini ver. Android 13 ve sonrası dosyadan kurulan uygulamada bu izni önce kilitler: uygulama bilgisi → üç nokta → "Kısıtlanmış ayarlara izin ver".

## Android uygulaması

- Bilgisayardaki ayarlar "Genel → Yedek" ile taşınır. Eski yedeklerde uygulama seçimi olmaz; telefonda seçilenler korunur. Kullanım süreleri yalnız eşitleme açıksa paylaşılır.
- Erişilebilirlik izniyle açık uygulamanın adı ve tarayıcının adres çubuğu okunur. `INTERNET` izni eşitleme ve güncelleme içindir.
- Site engeli `AdresCubugu.kt` içindeki tarayıcılarda çalışır (Chrome, Firefox, Samsung, Brave, Edge, Opera, Vivaldi, DuckDuckGo…). Adresin yalnız alan adını gösteren tarayıcıda `youtube.com/shorts` gibi bölüm kuralları işlemez. Listede olmayan tarayıcıyı gruba uygulama olarak ekle. Adres çubuğu kimlikleri henüz gerçek tarayıcılarda tek tek denenmedi; site engeli bir tarayıcıda çalışmıyorsa ilk bakılacak yer burası.
- Gruba uygulama listesinden "YouTube Shorts" eklenirse yalnız Shorts engellenir: açılınca (en çok 1 sn içinde) uygulamadan atılır. Grubun günü, saati ve süre sınırı geçerlidir; "Engellenince" seçimi ve izin hakkı işlemez. Ekran `Bolum.kt`'deki görünüm kimliklerinden tanınır; YouTube bunları değiştirirse çalışmaz. Gerçek telefonda henüz denenmedi.
- Uygulamaların içindeki bölümler (Reels, Shorts) gizlenmez. İzin kapatılırsa ya da uygulama silinirse engel de biter.
- İmza anahtarı depoda durmaz (GitHub gizli değişkenleri). Kaybolursa telefonlar yeni sürümü güncelleme olarak kabul etmez, yedeğini sakla. Yerelde derlenen APK deneme anahtarıyla imzalanır.

Derleme (JDK 21 ve Android SDK 35): `android/` içinde `./gradlew :app:assembleRelease` → `app/build/outputs/apk/release/app-release.apk`

## Windows uygulaması

- Kurulum dosyası [son yayında](https://github.com/Haypserf/Haypserfocus/releases/latest). İmzasızdır; SmartScreen uyarısında "Ek bilgi → Yine de çalıştır".
- Bildirim alanında çalışır ve Windows'la açılır. Siteleri engellemez; onu tarayıcı eklentisi yapar.
- Ekran süresinde site süreleri tarayıcı programının süresine dahildir, iki kez toplanmaz. Hareketsizken yalnız tam ekran program sayılır.
- Görev Yöneticisi'nden kapatılabilir; o zaman engel durur.

## Yeni sürüm ve güncelleme

1. `node test/surum.mjs 1.4.0` bütün parçaların sürümünü yükseltir.
2. Değişiklik `main` dalına girince **Yayın** iş akışı testleri çalıştırır, geçerse GitHub yayınını oluşturur. Kalan testte yayın olmaz.

Windows yeni sürümü indirir, düğmeyle ya da bilgisayar boştayken kurar. Android haber verir, "Güncelle" ile indirir ve sistemin onayını açar. Zen/Firefox `updates.json` üzerinden kendisi günceller. Chrome'da elle yüklenen eklenti yalnız haber verebilir. Denetim ayarlardan kapatılır (Zen/Firefox'ta tarayıcının eklenti sayfasından); GitHub yalnız IP adresini görür.

## Eşitleme

- Tarayıcı ve Windows 30, telefon 45 saniyede bir eşitlenir (telefonda ekran açıkken). İki cihaz aynı anda kullanılırsa sınır bu kadar geç fark edilebilir.
- İki cihaz aynı anda sayarsa o süre sınıra ve ekran süresi toplamına bir kez eklenir. Bunun için iki cihazda da bu özelliğin olduğu sürüm gerekir; eski sürümün süresi olduğu gibi toplanır.
- Çakışan ayarlar alan alan birleştirilir; aynı alan iki yerde değiştiyse son eşitlenen kalır. Süren kilit birleşir ve yalnız uzar.
- Gizli penceredeki siteler ekran süresine yazılmaz.

## Yapı

- `eklenti/manifest.json` — Firefox bildirimi (MV2). Chrome bildirimini (MV3) `paketle.py` bundan türetir.
- `eklenti/ortak/ozellikler.js` — site özellikleri, seçiciler burada. Değişince `python paketle.py` CSS'i de üretir.
- `eklenti/ortak/kurallar.js` — engel kuralları (saf işlevler). `eklenti/ortak/tarayici.js` — tarayıcı farkı.
- `eklenti/arka/arka.js` — engelleme ve sayaç. Firefox'ta istek durdurulur; Chrome buna izin vermediği için gezinti başlarken engel sayfası açılır.
- `eklenti/icerik/site.js` — sitede çalışan davranışlar.
- `android/cekirdek/` — kuralların ve sayacın Kotlin karşılığı, Android'e bağlı değil. `kurallar.js` değişirse burası da değişir; `node test/vakalar.mjs` iki tarafın karşılaştırdığı vakaları üretir.
- `android/app/` — izleme hizmeti (`Nobetci.kt`), engel ekranı, sayfaların köprüsü. Ayar sayfası `eklenti/sayfalar/ayarlar.js`'in kendisidir; derlemede kopyalanır, telefona özgü kısımları `assets/platform/platform.js`'tedir.
- `kabuk/` — Android ve Windows uygulamalarının ortak sayfaları.
- `masaustu/` — Windows uygulaması (Electron). `windows.js` öndeki programı okur, `motor.js` sayar ve karar verir, `ana.js` pencereleri yönetir. `yuz/` her derlemede ortak dosyalardan üretilir.
- `eklenti/ortak/esitle.js` — şifreleme, birleştirme ve ekran süresi hesabı; Kotlin karşılığı `Esitle.kt`. `sunucu/` — Cloudflare Worker.
- Firefox kimliği `odak-kalkani@haypserf` eski addan kalmadır. Değişirse Zen bunu ayrı eklenti sayar ve ayarlar sıfırlanır.

## Testler

Tarayıcıyı geçici profille görünmez açarlar, asıl profile dokunmazlar.

- Kurallar: `node --test test/birim.mjs`
- Chrome: `npm install`, `python paketle.py`, sonra `node test/chrome_engel.mjs` ve `node test/chrome_site.mjs <görüntü klasörü> [site…]`
- Zen (`test/` içinden): `python engel_test.py`, `python kayit_test.py <görüntü klasörü>`, `python site_test.py <port> yt1|yt2|kick|diger|sosyal <görüntü klasörü>`
- Android: `android/` içinde `./gradlew :cekirdek:test`; açık bir emülatörde `./gradlew :app:connectedDebugAndroidTest` (uygulamanın ayarlarını siler, kendi telefonunda çalıştırma); sayfalar için `node test/telefon.mjs <görüntü klasörü>` (Playwright ister)
- Eşitleme (`sunucu/` içinde `npm install` sonrası): `node --test test/esitle.mjs`, `node test/chrome_esitle.mjs <görüntü klasörü>`, `node test/android_esitle.mjs`
- Windows: `masaustu/` içinde `npm install`, sonra `node test/masaustu.mjs <görüntü klasörü>` (Linux'ta `xvfb-run` ve sahte programla)
- Simge değişince: `node test/simge.mjs`
