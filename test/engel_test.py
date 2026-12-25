import sys,time,json,threading,http.server
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen,KOK
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        s.send_response(200); s.send_header('Content-Type','text/html; charset=utf-8'); s.end_headers()
        s.wfile.write(b"<title>site</title><h1 class=oneri>site</h1><p>govde</p>")
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); P=srv.server_port; threading.Thread(target=srv.serve_forever,daemon=True).start()
alan="engelli.test,serbest.test,bekle.test,sure.test,izin.test,kapat.test,hedef.test,yon.test,spa.test"
z=Zen(2941,{"network.dns.localDomains":alan,"browser.dom.window.dump.enabled":False})
hata=0
def bak(ad,k,ek=''):
    global hata; hata+=not k; print('GEÇTİ' if k else 'KALDI',ad,ek if not k else '')
u=lambda h,p='/':f'http://{h}.test:{P}{p}'
def bekle(f,s=4):
    t=time.time()
    while time.time()-t<s:
        if f(): return True
        time.sleep(.2)
    return False
try:
    print(z.kur('../eklenti')); time.sleep(1.5)
    g=lambda id,**k:dict(dict(id=id,ad=id,acik=True,siteler=id+'.test',gunler=[0,1,2,3,4,5,6]),**k)
    ayarla=lambda **k:z.eklenti("const W=window.wrappedJSObject; const r=JSON.parse(W.JSON.stringify(await browser.storage.local.get('ayar'))).ayar; Object.assign(r,JSON.parse(__a[0])); await browser.storage.local.set(W.JSON.parse(JSON.stringify({ayar:r}))); return W.JSON.stringify((await browser.storage.local.get('ayar')).ayar.gruplar.map(g=>g.id))",json.dumps(k))
    z.git(u('serbest')); time.sleep(1); print('açılış sekmesi eklentiye görünüyor mu:',z.eklenti("const W=window.wrappedJSObject; return W.JSON.stringify((await browser.tabs.query({})).map(t=>t.url))"))
    yeni=z.cmd('WebDriver:NewWindow',{'type':'tab'})['handle']; z.cmd('WebDriver:SwitchToWindow',{'handle':yeni,'focus':True})
    ilk=z.eklenti("return JSON.stringify((await browser.storage.local.get('ayar')).ayar)"); d=json.loads(ilk)
    bak('ilk kurulum: görüntülerdeki açıklar',sorted(k for k in d['siteler'])==sorted(['yt-shorts','yt-kucukresim','yt-ana','yt-kenar','yt-son','yt-abo-alakali']),d['siteler'])
    bak('ilk kurulum: hiçbir grup etkin değil',not any(x['acik'] for x in d['gruplar']))
    print(ayarla(gruplar=[g('engelli',mesaj='Derse dön <b>x</b>',ayarKoru=True),g('bekle',bicim='beklet',bekleSn=2,izinDk=1),g('sure',sinirDk=0.1),g('izin',izinSayi=1,izinDk=1),g('kapat',bicim='kapat'),g('yon',bicim='yonlendir',yonAdres=u('hedef')),g('spa',siteler='spa.test/yasak')],ozelCss='serbest.test ## .oneri',bostaSn=600))
    z.git(u('serbest')); bak('engelsiz site açılır',z.url()==u('serbest'))
    bak('kendi gizleme kuralı',bekle(lambda:z.js("return getComputedStyle(document.querySelector('.oneri')).display")=='none',3))
    z.git(u('engelli','/a?b=1&c=2')); bak('engel sayfası',bekle(lambda:z.url().startswith(KOK)),z.url()); time.sleep(.6)
    t=z.js("return document.body.innerText"); bak('engel metni ve kaçışlı mesaj','şu an kapalı' in t and '<b>x</b>' in t and 'b=1&c=2' in t,t)
    z.git(u('yon')); bak('yönlendirme',bekle(lambda:z.url()==u('hedef')),z.url())
    z.git(u('spa')); z.js("history.pushState({},'','/yasak/1')"); bak('sayfa içi geçişte engel',bekle(lambda:z.url().startswith(KOK)),z.url())
    z.git(u('bekle')); time.sleep(.8); t=z.js("return document.body.innerText"); bak('bekletme sayacı','Biraz bekle' in t,t)
    erken=z.js("const W=window.wrappedJSObject; return await W.browser.runtime.sendMessage(W.JSON.parse(__a[0]))",json.dumps({'islem':'bekleBitti','grup':'bekle'})); bak('bekleme erken bitirilemez',erken is False,erken)
    bak('düğme çıkar',bekle(lambda:z.js("const b=document.querySelector('.dugme.ana'); if(b)b.click(); return !!b"),6)); bak('bekleyince açılır',bekle(lambda:z.url()==u('bekle')),z.url())
    z.git(u('izin')); time.sleep(.6); bak('izin düğmesi',z.js("const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('izin al')); b&&b.click(); return b&&b.textContent")=='1 dk izin al (bugün 1 hakkın var)'); bak('izinle açılır',bekle(lambda:z.url()==u('izin')),z.url())
    z.git(u('sure')); bak('süre dolmadan açık',z.url()==u('sure')); bak('süre dolunca engel (6 sn)',bekle(lambda:z.url().startswith(KOK),14),z.url())
    time.sleep(.6); print('   ',z.js("return document.querySelector('#neden').innerText"))
    o=z.eklenti("return JSON.stringify(await browser.runtime.sendMessage({islem:'ozet'}))") if False else None
    n=len(z.cmd('WebDriver:GetWindowHandles')); y=z.cmd('WebDriver:NewWindow',{'type':'tab'})['handle']; ana=z.cmd('WebDriver:GetWindowHandle')['value']
    z.cmd('WebDriver:SwitchToWindow',{'handle':y}); z.git(u('kapat')); bak('sekme kapatma',bekle(lambda:y not in z.cmd('WebDriver:GetWindowHandles'))); z.cmd('WebDriver:SwitchToWindow',{'handle':ana})
    z.git(KOK+'sayfalar/ayarlar.html'); time.sleep(1); t=z.js("return document.body.innerText"); bak('7/24 grup ayarları kilitlemez','Ayarlar şimdilik kilitli' not in t,t[:200])
    print('hatalar:',z.chrome("return Services.console.getMessageArray().map(String).filter(m=>m.includes('moz-extension')&&/error/i.test(m)).slice(0,12).join('\\n')"))
finally: z.kapat()
print('KALAN HATA',hata)
