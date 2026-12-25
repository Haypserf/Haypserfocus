import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen,KOK
def ac(port,prefs=None):
    z=Zen(port,prefs); z.kur('../eklenti'); time.sleep(1.2)
    h=z.cmd('WebDriver:NewWindow',{'type':'tab'})['handle']; z.cmd('WebDriver:SwitchToWindow',{'handle':h,'focus':True})
    return z
def ayar(z,ids=None,**k):
    if ids is not None: k['siteler']={i:True for i in ids}
    return z.eklenti("const W=window.wrappedJSObject; const r=JSON.parse(W.JSON.stringify(await browser.storage.local.get('ayar'))).ayar; Object.assign(r,JSON.parse(__a[0])); await browser.storage.local.set(W.JSON.parse(JSON.stringify({ayar:r}))); return 1",json.dumps(k))
def iste(z,**k): return json.loads(z.eklenti("const W=window.wrappedJSObject; return W.JSON.stringify(await browser.runtime.sendMessage(W.JSON.parse(__a[0])))",json.dumps(k)) or 'null')
def bekle(f,s=8):
    t=time.time()
    while time.time()-t<s:
        try:
            r=f()
            if r and not str(r).startswith('HATA'): return r
        except RuntimeError: pass
        time.sleep(.25)
    return False
def bak(ad,k,ek=''): print('GEÇTİ' if k else 'KALDI',ad,'' if k and not ek else ek)
def kutu(z,b):
    """Kapalı gölge kök içindeki düğmeye gerçek fare tıklaması"""
    r=z.js("const k=document.querySelector(`[data-ok-kutu=${__a[0]}]`); if(!k) return null; const r=k.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2,r.width]",b)
    if not isinstance(r,list) or r[2]<5: return False
    z.cmd('WebDriver:PerformActions',{'actions':[{'type':'pointer','id':'f','parameters':{'pointerType':'mouse'},'actions':[{'type':'pointerMove','x':int(r[0]),'y':int(r[1]),'duration':0},{'type':'pointerDown','button':0},{'type':'pointerUp','button':0}]}]}); return True
