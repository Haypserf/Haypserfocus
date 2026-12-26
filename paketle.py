"""eklenti/ klasöründen iki paket üretir:
paket/haypserfocus-<sürüm>-firefox.xpi, paket/haypserfocus-<sürüm>-chrome.zip ve paket/chrome/ (paketlenmemiş yükleme için).
Chrome bildirimi eklenti/manifest.json'dan türetilir; ayrı elle tutulmaz."""
import json, pathlib, shutil, subprocess, zipfile
kok = pathlib.Path(__file__).parent; ek = kok / "eklenti"; paket = kok / "paket"
subprocess.run(["node", "test/uret.mjs"], cwd=kok, check=True)
subprocess.run(["node", "--test", "test/birim.mjs"], cwd=kok, check=True, stdout=subprocess.DEVNULL)
m = json.loads((ek / "manifest.json").read_text("utf8")); s = m["version"]

def chrome(m):
    m = json.loads(json.dumps(m))
    m["manifest_version"] = 3
    for k in ("browser_specific_settings", "web_accessible_resources", "author"): del m[k]
    m["minimum_chrome_version"] = "120"
    m["host_permissions"] = ["<all_urls>"]
    m["permissions"] = [{"menus": "contextMenus"}.get(p, p) for p in m["permissions"] if p not in ("<all_urls>", "webRequest", "webRequestBlocking")] + ["alarms", "favicon"]
    m["background"] = {"service_worker": "arka/arka.js"}
    m["action"] = {k: v for k, v in m.pop("browser_action").items() if k != "default_area"}
    return m

paket.mkdir(exist_ok=True)
c = paket / "chrome"
shutil.rmtree(c, ignore_errors=True); shutil.copytree(ek, c)
(c / "manifest.json").write_text(json.dumps(chrome(m), ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
for kaynak, ad in ((ek, f"haypserfocus-{s}-firefox.xpi"), (c, f"haypserfocus-{s}-chrome.zip")):
    with zipfile.ZipFile(paket / ad, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(kaynak.rglob("*")):
            if f.is_file(): z.write(f, f.relative_to(kaynak).as_posix())
    print(ad, (paket / ad).stat().st_size, "bayt")
