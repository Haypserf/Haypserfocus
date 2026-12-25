from ortak import *
z=ac(2972)
try:
    ayar(z,['yt-shorts-yon','yt-yon-abone']); z.git('https://www.youtube.com/'); bak('ana sayfa → abonelikler',bekle(lambda:'/feed/subscriptions' in z.url()),z.url())
    z.git('https://www.youtube.com/@NASA/shorts'); s=bekle(lambda:z.js("return document.querySelector('a[href^=\"/shorts/\"]')?.href"),10)
    z.git(s); bak('Shorts normal oynatıcıda',bekle(lambda:'/watch?v=' in z.url()),z.url())
    ayar(z,['yt-kanal-ters','yt-kelime'],kelimeler='LİGHT, dünya'); z.git('https://www.youtube.com/@Veritasium/videos')
    bak('kanal en eskiden',bekle(lambda:z.js("return document.querySelectorAll('chip-view-model button')[2]?.getAttribute('aria-selected')")=='true',10))
    time.sleep(2); bak('engelli kelime',z.js("const l=[...document.querySelectorAll('ytd-rich-item-renderer')];const e=l.filter(x=>/light/i.test(x.querySelector('h3')?.textContent));return e.length>0&&e.every(x=>!x.checkVisibility())&&l.some(x=>x.checkVisibility())"),z.js("return [...document.querySelectorAll('[data-ok-kelime] h3')].map(x=>x.textContent.trim()).slice(0,3).join(' | ')"))
    z.js("document.querySelectorAll('chip-view-model button')[1].click()"); bak('en az popüler ters akış',bekle(lambda:z.js("return getComputedStyle(document.querySelector('ytd-rich-grid-renderer #contents')).flexFlow")=='row-reverse wrap-reverse'))
    ayar(z,['yt-kanal-oto']); z.git('https://www.youtube.com/@NASA'); time.sleep(6)
    bak('kanal videosu oynamıyor',z.js("const v=document.querySelector('ytd-channel-video-player-renderer video');return !v||v.paused"),z.js("return 'video var: '+!!document.querySelector('ytd-channel-video-player-renderer video')"))
    ayar(z,['yt-aramamodu','yt-ana','yt-shorts']); z.git('https://www.youtube.com/'); time.sleep(4); z.foto(sys.argv[1]+'/arama-modu.png'); bak('arama kutusu odakta',z.js("return document.activeElement?.name")=='search_query')
    ayar(z,['yt-ara-oneri']); z.git('https://www.youtube.com/results?search_query=x'); time.sleep(4)
    e=z.cmd('WebDriver:FindElement',{'using':'css selector','value':'input[name=search_query]'})['value']; e=list(e.values())[0]
    z.cmd('WebDriver:ElementClick',{'id':e}); z.cmd('WebDriver:ElementSendKeys',{'id':e,'text':'fizik'}); time.sleep(2)
    print('   öneri kutusu:',z.js("return JSON.stringify([...document.querySelectorAll('[class*=uggestion]')].map(e=>[e.className.slice(0,60),e.checkVisibility()]).slice(0,6))"))
finally: z.kapat()
