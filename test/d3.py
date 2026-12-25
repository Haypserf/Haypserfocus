from ortak import *
z=ac(2973); S=sys.argv[1]
simdi=time.localtime(); hepsi=[0,1,2,3,4,5,6]
g=lambda id,**k:dict(dict(id=id,ad=id,acik=True,siteler=id+'.test',gunler=hepsi),**k)
try:
    ayar(z,['kick-yon-takip']); z.git('https://kick.com/'); bak('kick → takip edilenler',bekle(lambda:'/following' in z.url()),z.url())
    ayar(z,['kick-ana','kick-ana-kutu']); z.git('https://kick.com/'); time.sleep(4); bak('kick ana gizli, video durur',z.js("return !document.querySelector('#main-container main').checkVisibility()&&[...document.querySelectorAll('video')].every(v=>v.paused)")); z.foto(S+'/kick-gizli.png')
    z.js("document.querySelector('#onetrust-consent-sdk')?.remove()"); time.sleep(.3)
    bak('kick göster kutusu',kutu(z,'ana') and bekle(lambda:z.js("return document.querySelector('#main-container main').checkVisibility()"),3))
    ayar(z,['ig-s-reels']); z.git('https://www.instagram.com/reels/'); bak('ig reels akışı kapalı',bekle(lambda:'/reels' not in z.url()),z.url())
    # zamanlama ve güç
    dis='00:00-00:01' if simdi.tm_hour>1 else '12:00-12:01'
    ok=lambda:z.js("return document.documentElement.getAttribute('data-ok')")
    ayar(z,['kick-sol'],zaman=dict(acik=True,gunler=hepsi,saatler=dis,gucIzin=False)); z.git('https://kick.com/xqc'); time.sleep(1.5)
    for _ in range(4):  # Kick sık istekte 429 döndürür; gelen JSON sayfasında içerik betiği çalışmaz
        if z.js("return document.contentType")=='text/html': break
        time.sleep(6); z.git('https://kick.com/xqc'); time.sleep(1.5)
    bak('zamanlama dışında uygulanmaz',ok() is None)
    ayar(z,zaman=dict(acik=True,gunler=hepsi,saatler='00:00-24:00',gucIzin=False),acik=False); bak('zamanlamada güç düğmesi geçersiz',bekle(lambda:ok()=='kick-sol',4),ok())
    ayar(z,zaman=dict(acik=True,gunler=hepsi,saatler='00:00-24:00',gucIzin=True)); time.sleep(.6); bak('izin verilince güç düğmesi kapatır',ok() is None)
    # ayar kilitleri
    ayar(z,acik=True,zaman=dict(acik=False),kilit=dict(tur='sayac',sn=5),gruplar=[g('a'),g('b')]); z.git(KOK+'sayfalar/ayarlar.html'); time.sleep(.8)
    t=z.js("return document.body.innerText"); bak('geri sayım kapısı','Gerçekten' in t and 'Shorts' not in t); bak('geri sayım biter',bekle(lambda:'Shorts' in z.js("return document.body.innerText"),8))
    ayar(z,kilit=dict(tur='kod',sn=10)); z.git('about:blank'); z.git(KOK+'sayfalar/ayarlar.html#genel'); time.sleep(.8)
    kod=z.js("return document.querySelector('.kod').textContent"); z.js("const i=document.querySelector('#kapi input');i.value=__a[0]+'x';i.dispatchEvent(new Event('input'))",kod); bak('yanlış kod açmaz',bool(z.js("return !!document.querySelector('.kod')")))
    z.js("const i=document.querySelector('#kapi input');i.value=__a[0];i.dispatchEvent(new Event('input'))",kod); bak('doğru kod açar',bekle(lambda:'Ayar kilidi' in z.js("return document.body.innerText"),3))
    ayar(z,kilit=dict(tur='yok')); bak('kilitle',iste(z,islem='kilitle',dakika=5,gruplar=['a']) is True); iste(z,islem='kilitle',dakika=1,gruplar=['b']); o=iste(z,islem='ozet'); bak('süren kilit kısalmaz, grup eklenir',o['kilit']['bitis']-time.time()*1000>200000 and sorted(o['kilit']['gruplar'])==['a','b'],o['kilit'])
    bak('kilitte izin yok',iste(z,islem='izinAl',grup='a') is False); z.git(KOK+'sayfalar/ayarlar.html'); time.sleep(.8); bak('kilitliyken ayarlar kapalı','şimdilik kilitli' in z.js("return document.body.innerText")); z.foto(S+'/ayar-kilitli.png')
finally: z.kapat()
