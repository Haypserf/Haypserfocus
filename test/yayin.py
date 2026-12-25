"""Yayın dosyalarını hazırlar: python test/yayin.py <çıktı klasörü>. Klasörde APK ve Windows dosyaları hazır olmalı.
surum.json: Android ve Chrome'un baktığı dosya. updates.json: Zen/Firefox'un baktığı dosya. Windows latest.yml kullanır."""
import hashlib, json, pathlib, shutil, sys
kok = pathlib.Path(__file__).parent.parent; c = pathlib.Path(sys.argv[1]); m = json.loads((kok / "eklenti/manifest.json").read_text("utf8")); s = m["version"]
KOK = "https://github.com/Haypserf/Haypserfocus/releases/download/v" + s
for t in ("firefox.xpi", "chrome.zip"): shutil.copy(kok / "paket" / f"haypserfocus-{s}-{t}", c)
def ozet(ad): return hashlib.sha256((c / ad).read_bytes()).hexdigest()
apk, xpi = f"haypserfocus-{s}-android.apk", f"haypserfocus-{s}-firefox.xpi"
for ad in (apk, f"haypserfocus-{s}-windows.exe", "latest.yml"): assert (c / ad).is_file(), ad + " yok"
g = m["browser_specific_settings"]["gecko"]
(c / "surum.json").write_text(json.dumps({"surum": s, "apk": f"{KOK}/{apk}", "sha256": ozet(apk), "boyut": (c / apk).stat().st_size}) + "\n", "utf8")
(c / "updates.json").write_text(json.dumps({"addons": {g["id"]: {"updates": [{"version": s, "update_link": f"{KOK}/{xpi}", "update_hash": "sha256:" + ozet(xpi), "applications": {"gecko": {"strict_min_version": g["strict_min_version"]}}}]}}}) + "\n", "utf8")
print("\n".join(sorted(p.name for p in c.iterdir())))
