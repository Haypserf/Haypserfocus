from ortak import *
z=ac(2976); S=sys.argv[1]
try:
    ayar(z,['yt-son','yt-son-kutu']); z.git('https://www.youtube.com/watch?v=jNQXAC9IVRw'); time.sleep(5)
    z.js("const v=document.querySelector('video');v.muted=true;v.currentTime=17;v.play().catch(()=>{})")
    bekle(lambda:z.js("return !!document.querySelector('[data-ok-kutu=son]')"),14); time.sleep(.5); z.foto(S+'/son1.png')
    print(z.js("""const k=document.querySelector('[data-ok-kutu=son]').getBoundingClientRect();const t=document.elementFromPoint(k.x+k.width/2,k.y+k.height/2);return [k.x,k.y,k.width,k.height,t.outerHTML.slice(0,120)]"""))
    print(kutu(z,'son')); time.sleep(.7)
    print(z.js("return [document.documentElement.getAttribute('data-ok-ac'),location.href,document.querySelector('#movie_player').className,[...document.querySelectorAll('.html5-endscreen,.ytp-autonav-endscreen-countdown-overlay')].map(e=>e.className.slice(0,90)+' '+getComputedStyle(e).display+' '+e.style.display)]")); z.foto(S+'/son2.png')
finally: z.kapat()
