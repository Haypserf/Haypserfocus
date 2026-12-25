from ortak import *
import glob
z=Zen(2978)
try:
    p=sorted(glob.glob('../paket/*.xpi'))[-1]; print(z.kur(p,False)); time.sleep(1.5)
    print(z.chrome("const {AddonManager}=ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs');const a=await AddonManager.getAddonByID('odak-kalkani@haypserf');return JSON.stringify([a.name,a.version,a.isActive,a.temporarilyInstalled,a.signedState,a.appDisabled])"))
    h=z.cmd('WebDriver:NewWindow',{'type':'tab'})['handle']; z.cmd('WebDriver:SwitchToWindow',{'handle':h,'focus':True})
    ayar(z,['yt-son','yt-son-kutu','yt-oto']); z.git('https://www.youtube.com/watch?v=jNQXAC9IVRw'); time.sleep(6)
    z.js("const v=document.querySelector('video');v.muted=true;v.currentTime=17;v.play().catch(()=>{})")
    print('kutu',bool(bekle(lambda:kutu(z,'son'),14))); time.sleep(1)
    print(z.js("return [...document.querySelectorAll('.html5-endscreen,.ytp-endscreen-content,.ytp-videowall-still,.ytp-fullscreen-grid')].slice(0,5).map(e=>e.className.slice(0,110)+' '+getComputedStyle(e).display)")); z.foto(sys.argv[1]+'/son3.png')
    print(z.chrome("return Services.console.getMessageArray().map(String).filter(m=>m.includes('0dac0dac')).slice(0,8).join('\\n')"))
finally: z.kapat()
