"""Ayar sayfasını kullanıcı gibi (gerçek tıklama ve tuşlarla) kullanır; kaydı ve ardından engellemeyi doğrular."""
from ortak import *
z=ac(2981,{"network.dns.localDomains":"deneme.test,ikinci.test"})
def oge(s): return list(z.cmd('WebDriver:FindElement',{'using':'css selector','value':s})['value'].values())[0]
def tik(s): z.cmd('WebDriver:ElementClick',{'id':oge(s)})
def yaz(s,m): e=oge(s); z.cmd('WebDriver:ElementClear',{'id':e}); z.cmd('WebDriver:ElementSendKeys',{'id':e,'text':m})
def depo(): return json.loads(z.eklenti("const W=window.wrappedJSObject; return W.JSON.stringify((await browser.storage.local.get('ayar')).ayar)"))
SAYFA=KOK+'sayfalar/ayarlar.html#gruplar'
try:
    z.git(SAYFA); time.sleep(1); D='details[data-id=ornek]'
    tik(D+' summary b'); time.sleep(.4)
    yaz(D+' input[maxlength="80"]','Deneme'); time.sleep(.8)
    yaz(D+' textarea','deneme.test'); time.sleep(.8)
    tik(D+' .gunler label:last-child'); time.sleep(.6)
    yaz(D+' input[aria-label=Dakika]','0'); tik(D+' input[maxlength="80"]'); time.sleep(.6)
    tik(D+' summary .anahtar input'); time.sleep(.8)
    g=depo()['gruplar'][0]; bak('başlıkta canlı durum','şu an engelliyor' in z.js("return document.querySelector('summary').innerText")); z.foto(sys.argv[1]+'/kayit.png')
    bak('1. değişiklik: ad',g['ad']=='Deneme',g['ad']); bak('2. siteler',g['siteler']=='deneme.test',repr(g['siteler'])); bak('3. günler',0 not in g['gunler'],g['gunler']); bak('4. süre',g['sinirDk']==0,g['sinirDk']); bak('5. grubu açma',g['acik'] is True,g['acik'])
    tik(D+' .gunler label:last-child'); time.sleep(.6)
    z.git('http://deneme.test:9/'); bak('kayıttan sonra site engellenir',bekle(lambda:z.url().startswith(KOK),4),z.url())
    z.git('about:blank'); z.git(SAYFA); time.sleep(1); bak('sayfa yeniden açılınca duruyor',z.js("return document.querySelector('details textarea').value")=='deneme.test')
    tik('main > .dugme.ana'); time.sleep(.6); Y='details[open]'
    yaz(Y+' input[maxlength="80"]','İkinci'); time.sleep(.6); yaz(Y+' textarea','ikinci.test'); time.sleep(.6)
    g=depo()['gruplar']; bak('yeni grup kaydolur',len(g)==2 and g[1]['ad']=='İkinci' and g[1]['siteler']=='ikinci.test',g[1:])
    yaz(Y+' textarea','ikinci.test\nbaska.test'); z.git('http://ikinci.test:9/'); bak('hemen ayrılınca da kaydolur ve engeller',bekle(lambda:z.url().startswith(KOK),4) and 'baska.test' in depo()['gruplar'][1]['siteler'])
    z.git('about:blank'); z.git(KOK+'sayfalar/ayarlar.html#genel'); time.sleep(.8)
    yaz('main input[type=text]','10:00-11:00'); time.sleep(.6); yaz('main input[type=text]','12:00-13:00'); time.sleep(.6); bak('genel ayarda art arda değişiklik',depo()['zaman']['saatler']=='12:00-13:00',depo()['zaman'])
    z.git(KOK+'sayfalar/ayarlar.html#gruplar'); time.sleep(.8); tik('details[data-id=ornek] summary b'); yaz('details[open] textarea','instagram'); time.sleep(.2); bak('hatalı site uyarısı','instagram.' in z.js("return document.querySelector('.hata:not([hidden])')?.innerText||''"))
    yaz('details[open] textarea','a.com\n+b.com/x\n~bahis\n*'); time.sleep(.2); bak('doğru siteler uyarı vermez',z.js("return !document.querySelector('.hata:not([hidden])')"))
finally: z.kapat()
