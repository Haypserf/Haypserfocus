import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen
z=Zen(2931)
T="const tarif=(e,n=0)=>e?('  '.repeat(n)+e.localName+(e.id?'#'+e.id:'')+' '+[...e.attributes].filter(a=>!['id','style','class','d'].includes(a.name)).map(a=>a.name+'='+a.value.slice(0,40)).join(' ')+' .'+String(e.className.baseVal??e.className).slice(0,90)):'YOK';"
try:
  z.git('https://www.youtube.com/watch?v=jNQXAC9IVRw'); time.sleep(5)
  print(z.js(T+"""document.querySelector('#guide-button').click(); await new Promise(r=>setTimeout(r,2500));
   const o=[]; for(const s of document.querySelectorAll('ytd-guide-renderer #sections > *')){o.push(tarif(s)); for(const e of s.querySelectorAll('ytd-guide-entry-renderer,#guide-section-title,h3')) o.push('   '+tarif(e)+' | '+e.innerText.trim().slice(0,30)+' | '+(e.querySelector('a')?.getAttribute('href')))} o.push(tarif(document.querySelector('ytd-guide-renderer #footer'))); return o.join('\\n')"""))
  print(z.js(T+"""const v=document.querySelector('video'); v.muted=true; await v.play().catch(()=>{}); await new Promise(r=>setTimeout(r,22000));
   const o=[location.href,v.currentTime+'/'+v.duration]; const p=document.querySelector('#movie_player'); o.push(tarif(p)); for(const e of p.children) o.push('  '+tarif(e)+' '+getComputedStyle(e).display);
   for(const e of p.querySelectorAll('[class*=endscreen],[class*=videowall],[class*=suggest],[class*=autonav],[class*=ytp-ce],[class*=fullscreen-grid]')) o.push('E '+tarif(e)+' '+getComputedStyle(e).display); return o.slice(0,90).join('\\n')"""))
  z.foto(sys.argv[1]+'/son.png')
finally: z.kapat()
