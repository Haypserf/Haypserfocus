import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen
z=Zen(2960)
try:
    z.kur('../eklenti'); time.sleep(2)
    print('ozet:',z.eklenti("const W=window.wrappedJSObject; return W.JSON.stringify(await browser.runtime.sendMessage(W.JSON.parse('{\"islem\":\"ozet\"}')))"))
    print(z.chrome("return Services.console.getMessageArray().map(String).filter(m=>/odak|0dac|kurallar|arka/i.test(m)).slice(0,15).join('\\n')"))
    print(z.chrome("""const p=WebExtensionPolicy.getByID('odak-kalkani@haypserf');const e=p.extension;return JSON.stringify({perm:[...p.permissions],hosts:p.allowedOrigins.patterns.map(x=>x.pattern),bg:e.backgroundState,mv:e.manifestVersion,ph:!!e.persistentListeners})"""))
finally: z.kapat()
