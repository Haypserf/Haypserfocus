from ortak import *
z=Zen(2984,{"network.dns.localDomains":"deneme.test"})
try:
    z.kur('../paket/odak-kalkani-1.0.3.xpi',False); time.sleep(1.2)
    h=z.cmd('WebDriver:NewWindow',{'type':'tab'})['handle']; z.cmd('WebDriver:SwitchToWindow',{'handle':h,'focus':True})
    ayar(z,['yt-sinema'],gruplar=[dict(id='q',ad='Benim',acik=True,siteler='deneme.test',gunler=[0,1,2,3,4,5,6])]); z.git('about:blank')
    z.kur('../paket/haypserfocus-1.1.2-firefox.xpi',False); time.sleep(2); z.ek=None
    d=json.loads(z.eklenti("const W=window.wrappedJSObject; return W.JSON.stringify([W.browser.runtime.getManifest().version,(await browser.storage.local.get('ayar')).ayar])"))
    bak('sürüm 1.1.2',d[0]=='1.1.2'); bak('ayarlar korunur',d[1]['gruplar'][0]['ad']=='Benim' and d[1]['siteler']=={'yt-sinema':True})
    z.git('http://deneme.test:9/'); bak('güncellemeden sonra engeller',bekle(lambda:z.url().startswith(KOK),4))
finally: z.kapat()
