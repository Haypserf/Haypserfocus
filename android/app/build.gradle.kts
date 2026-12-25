plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Ayar sayfası, stil ve kurallar eklentiyle ortaktır; ikinci kopya tutulmaz, derlemede buradan alınır.
val ortakDosyalar = tasks.register<Sync>("ortakDosyalar") {
    from("../../eklenti") {
        include("ortak/kurallar.js", "ortak/ozellikler.js", "ortak/ayar.js", "ortak/esitle.js", "simge/simge.svg")
        include("sayfalar/stil.css", "sayfalar/ayarlar.css", "sayfalar/ayarlar.js", "sayfalar/ortak.js", "sayfalar/ekran.js", "sayfalar/ekran.css")
    }
    from("../..") { include("kabuk/*") }
    into(layout.buildDirectory.dir("ortak"))
}

// Bütün parçalar aynı sürümü taşır: node test/surum.mjs
val surum = Regex("\"version\": \"([^\"]+)\"").find(file("../../eklenti/manifest.json").readText())!!.groupValues[1]

android {
    namespace = "haypserf.focus"
    compileSdk = 35
    defaultConfig {
        applicationId = "haypserf.focus"
        minSdk = 26
        targetSdk = 35
        versionName = surum
        versionCode = surum.split(".").map { it.toInt() }.let { (a, b, c) -> a * 10000 + b * 100 + c }
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    // Yayın anahtarı depoda durmaz; GitHub Actions gizli değişkenlerinden gelir. Yoksa bu bilgisayarın deneme anahtarı kullanılır.
    val anahtar = System.getenv("HF_ANAHTAR")
    if (anahtar != null) signingConfigs { create("yayin") { storeFile = file(anahtar); storePassword = System.getenv("HF_PAROLA"); keyAlias = "haypserfocus"; keyPassword = System.getenv("HF_PAROLA") } }
    buildTypes {
        release { signingConfig = signingConfigs[if (anahtar != null) "yayin" else "debug"]; isMinifyEnabled = false }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("ortak"))
    lint { abortOnError = true }
}
kotlin { compilerOptions { jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17 } }
tasks.named("preBuild") { dependsOn(ortakDosyalar) }

dependencies {
    implementation(project(":cekirdek"))
    androidTestImplementation("androidx.test:runner:1.6.2")
}
