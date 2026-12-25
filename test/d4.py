from ortak import *
z=ac(2974,{"network.dns.localDomains":"x.test"}); S=sys.argv[1]
G=[dict(id='s',ad='Sosyal medya',acik=True,siteler='instagram.com\ntiktok.com\nx.com',gunler=[1,2,3,4,5],saatler='09:00-12:30, 14:00-18:00',sinirDk=30,mesaj='Önce bugünün paragraf testi.',izinSayi=2),dict(id='y',ad='YouTube',acik=True,siteler='youtube.com',gunler=[0,1,2,3,4,5,6],sinirDk=60),dict(id='o',ad='Oyun siteleri',acik=True,siteler='x.test',gunler=[0,1,2,3,4,5,6],mesaj='Önce bugünün paragraf testi.',izinSayi=2)]
try:
    z.boyut(1280,900); z.git(KOK+'sayfalar/ayarlar.html'); time.sleep(1.2); z.foto(S+'/a-yt.png'); print('taşma:',z.js("return document.documentElement.scrollWidth-innerWidth"))
    n=z.js("document.querySelector('[data-id=yt-sinema]').click(); await new Promise(r=>setTimeout(r,600)); const W=window.wrappedJSObject; return JSON.parse(W.JSON.stringify(await W.browser.storage.local.get('ayar'))).ayar.siteler['yt-sinema']"); bak('arayüzden özellik açma',n is True,n)
    print('arama:',z.js("const i=document.querySelector('[type=search]');i.value='yorum';i.dispatchEvent(new Event('input'));return document.querySelectorAll('main .anahtar').length"))
    ayar(z,gruplar=G); z.git('about:blank'); z.git(KOK+'sayfalar/ayarlar.html#gruplar'); time.sleep(1); z.js("document.querySelector('details').open=true"); time.sleep(.3); z.foto(S+'/a-grup.png')
    bak('hatalı saat uyarısı',z.js("const i=[...document.querySelectorAll('details input[type=text]')][1];i.value='9-12';i.dispatchEvent(new Event('input',{bubbles:true}));return !document.querySelector('.hata').hidden"))
    z.js("document.querySelector('main>.dugme.ana').click()"); bak('grup ekleme',z.js("return document.querySelectorAll('details').length")==4)
    z.js("location.hash='genel'"); time.sleep(.5); z.foto(S+'/a-genel.png')
    z.git('about:blank'); z.git('http://x.test:9/'); time.sleep(1.2); z.foto(S+'/engel.png')
    z.git('about:blank'); z.git('https://www.youtube.com/watch?v=jNQXAC9IVRw'); time.sleep(4); z.foto(S+'/yt-varsayilan.png')
    # araç çubuğu penceresi: tam sayfa olarak, etkin sekme taklidiyle
    z.git(KOK+'sayfalar/pencere.html'); z.boyut(500,900); time.sleep(.5)
    print('pencere (sitesiz):',z.js("return document.body.innerText.replace(/\\n+/g,' / ')"))
    z.chrome("""const w=Services.wm.getMostRecentWindow('navigator:browser');const t=w.gBrowser.addTrustedTab('https://www.youtube.com/watch?v=jNQXAC9IVRw');w.gBrowser.selectedTab=t;await new Promise(r=>setTimeout(r,3500));
      const id=[...w.document.querySelectorAll('[id*="odak-kalkani"]')].map(x=>x.id);const b=w.document.querySelector('#odak-kalkani_haypserf-BAP')||w.document.querySelector('[id^="odak-kalkani"][id$="browser-action"]');w.__k=id;b?.click?.();b?.querySelector?.('toolbarbutton')?.click();await new Promise(r=>setTimeout(r,1500));return id.join()""")
    r=z.chrome("""const w=Services.wm.getMostRecentWindow('navigator:browser');const b=[...w.document.querySelectorAll('browser[webextension-view-type=popup]')][0];if(!b)return 'YOK '+w.__k;const bc=b.browsingContext;const c=await bc.currentWindowGlobal.drawSnapshot(null,1.5,'rgb(0,0,0)');const cv=w.document.createElementNS('http://www.w3.org/1999/xhtml','canvas');cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0);return cv.toDataURL()""")
    if r.startswith('data:'): import base64; open(S+'/pencere.png','wb').write(base64.b64decode(r.split(',')[1])); print('pencere görüntüsü alındı')
    else: print('pencere:',r[:300])
finally: z.kapat()
