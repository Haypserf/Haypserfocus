from ortak import *
z=ac(2977); S=sys.argv[1]
try:
    ayar(z,['yt-kelime'],kelimeler='LİGHT, dünya, QUANTUM'); z.git('https://www.youtube.com/@Veritasium/videos'); time.sleep(5)
    print(z.js("const l=[...document.querySelectorAll('ytd-rich-item-renderer')];return [document.documentElement.getAttribute('data-ok'),l.length,l.filter(x=>!x.checkVisibility()).map(x=>x.querySelector('h3')?.textContent.trim()),l.filter(x=>x.checkVisibility()&&/quantum|light/i.test(x.querySelector('h3')?.textContent)).length]"))
    ayar(z,['kick-ana','kick-ana-kutu']); z.git('https://kick.com/'); time.sleep(4); z.js("document.querySelector('#onetrust-consent-sdk')?.remove()"); time.sleep(.3)
    bak('kick göster kutusu',kutu(z,'ana') and bekle(lambda:z.js("return document.querySelector('#main-container main').checkVisibility()"),3))
    ayar(z,['yt-shorts','yt-kucukresim','yt-ana','yt-kenar','yt-son','yt-abo-alakali']); z.git('https://www.youtube.com/watch?v=jNQXAC9IVRw'); time.sleep(6); z.foto(S+'/yt-varsayilan.png')
finally: z.kapat()
