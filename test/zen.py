"""Zen'i ayrı, geçici bir profille görünmez (headless) açıp Marionette ile sürer.
Kullanıcının Zen profiline dokunmaz; yalnız kendi başlattığı süreci kapatır."""
import json, socket, subprocess, tempfile, time, shutil, os, base64
ZEN = r"C:\Program Files\Zen Browser\zen.exe"

UUID = "0dac0dac-0dac-4dac-8dac-0dac0dac0dac"
KOK = f"moz-extension://{UUID}/"

class Zen:
    def __init__(self, port=2929, prefs=None):
        self.prof = tempfile.mkdtemp(prefix="odak-test-")
        p = {"marionette.port": port, "xpinstall.signatures.required": False,
             "extensions.autoDisableScopes": 0, "browser.shell.checkDefaultBrowser": False,
             "app.update.enabled": False, "app.update.auto": False, "zen.welcome-screen.seen": True,
             "intl.accept_languages": "tr-TR,tr,en", "datareporting.policy.dataSubmissionEnabled": False,
             "extensions.webextensions.uuids": json.dumps({"odak-kalkani@haypserf": UUID}),
             "media.volume_scale": "0.0", "browser.sessionstore.resume_from_crash": False}
        p.update(prefs or {})
        with open(os.path.join(self.prof, "user.js"), "w") as f:
            for k, v in p.items(): f.write(f"user_pref({json.dumps(k)}, {json.dumps(v)});\n")
        self.proc = subprocess.Popen([ZEN, "--headless", "--no-remote", "--profile", self.prof, "--marionette",
                                      "--width", "1400", "--height", "900"],
                                     env={**os.environ,"MOZ_REMOTE_ALLOW_SYSTEM_ACCESS":"1"}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(120):
            try:
                self.s = socket.create_connection(("127.0.0.1", port), 2); break
            except OSError: time.sleep(.5)
        else: raise RuntimeError("Zen açılmadı")
        self.s.settimeout(120); self.buf = b""; self.n = 0
        self._oku()
        self.cmd("WebDriver:NewSession", {"capabilities": {"alwaysMatch": {"acceptInsecureCerts": True, "pageLoadStrategy": "eager"}}})
        self.cmd("WebDriver:SetTimeouts", {"script": 60000, "pageLoad": 60000})
    def _oku(self):
        while b":" not in self.buf: self._al()
        n, self.buf = self.buf.split(b":", 1); n = int(n)
        while len(self.buf) < n: self._al()
        m, self.buf = self.buf[:n], self.buf[n:]
        return json.loads(m)
    def _al(self):
        d = self.s.recv(65536)
        if not d: raise RuntimeError("bağlantı koptu")
        self.buf += d
    def cmd(self, ad, par=None):
        self.n += 1
        m = json.dumps([0, self.n, ad, par or {}]).encode()
        self.s.sendall(str(len(m)).encode() + b":" + m)
        while True:
            r = self._oku()
            if r[0] == 1 and r[1] == self.n: break
        if r[2]: raise RuntimeError(f"{ad}: {r[2].get('error')}: {r[2].get('message')}")
        return r[3]
    def git(self, url):
        try: self.cmd("WebDriver:Navigate", {"url": url})
        except RuntimeError as e: return str(e)[:160]
    def js(self, kod, *a):
        """async gövde; return ile değer döner"""
        r = self.cmd("WebDriver:ExecuteAsyncScript", {"script":
            "const __c=arguments[arguments.length-1],__a=[...arguments];(async function(){%s}).apply(null,__a).then(__c,e=>__c('HATA '+e+' '+(e&&e.stack||'')));" % kod, "args": list(a), "sandbox": "default"})
        return r["value"]
    def chrome(self, kod, *a):
        self.cmd("Marionette:SetContext", {"value": "chrome"})
        try: return self.js(kod, *a)
        finally: self.cmd("Marionette:SetContext", {"value": "content"})
    def kur(self, yol, gecici=True):
        return self.cmd("Addon:Install", {"path": os.path.abspath(yol), "temporary": gecici})["value"]
    def eklenti(self, kod, *a):
        """Eklentinin ayar sayfası bağlamında JS (ayrı sekme); sonra eski sekmeye döner."""
        once = self.cmd("WebDriver:GetWindowHandle")["value"]
        if not getattr(self, "ek", None):
            self.ek = self.cmd("WebDriver:NewWindow", {"type": "tab"})["handle"]
            self.cmd("WebDriver:SwitchToWindow", {"handle": self.ek, "focus": False})
            self.git(KOK + "simge/simge.svg")
            self.git(KOK + "sayfalar/engel.html")
        self.cmd("WebDriver:SwitchToWindow", {"handle": self.ek, "focus": False})
        try: return self.js("const browser=window.wrappedJSObject?window.wrappedJSObject.browser:window.browser;" + kod, *a)
        finally: self.cmd("WebDriver:SwitchToWindow", {"handle": once, "focus": True})
    def url(self): return self.cmd("WebDriver:GetCurrentURL")["value"]
    def foto(self, yol):
        b = self.cmd("WebDriver:TakeScreenshot", {"full": False})["value"]
        open(yol, "wb").write(base64.b64decode(b))
    def boyut(self, w, h): self.cmd("WebDriver:SetWindowRect", {"width": w, "height": h})
    def kapat(self):
        try: self.cmd("Marionette:Quit", {"flags": ["eForceQuit"]})
        except Exception: pass
        try: self.proc.wait(15)
        except Exception: self.proc.kill()
        shutil.rmtree(self.prof, ignore_errors=True)
