import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen
z=Zen(2932)
T="const tarif=(e)=>e?(e.localName+(e.id?'#'+e.id:'')+' '+[...e.attributes].filter(a=>!['id','style','class','d'].includes(a.name)).map(a=>a.name+'='+a.value.slice(0,50)).join(' ')+' .'+String(e.className.baseVal??e.className).slice(0,90)):'YOK';"
try:
  z.git('https://www.youtube.com/results?search_query=news+live'); time.sleep(6)
  print(z.js(T+"""const o=[];for(const e of document.querySelectorAll('ytd-search ytd-section-list-renderer ytd-item-section-renderer > #contents > *')) o.push(tarif(e)+' | '+[...e.querySelectorAll('badge-shape')].map(b=>b.className+':'+b.innerText.trim()).join(',').slice(0,200)); return o.slice(0,30).join('\\n')"""))
  for u in ['https://www.youtube.com/@NASA','https://www.youtube.com/@NASA/streams','https://www.youtube.com/@aljazeeraenglish/streams','https://www.youtube.com/@Veritasium/videos']:
    z.git(u); time.sleep(5)
    print('##',u); print(z.js(T+"""const o=[];
    for(const e of document.querySelectorAll('ytd-browse[page-subtype=channels] #contents.ytd-section-list-renderer > *, ytd-channel-video-player-renderer')) o.push(tarif(e)+' > '+tarif(e.querySelector('#contents>*'))+' | '+e.innerText.trim().slice(0,40).replace(/\\n/g,' '));
    for(const e of [...document.querySelectorAll('ytd-rich-item-renderer')].slice(0,4)) o.push('ITEM '+e.innerText.replace(/\\n/g,' / ').slice(0,160)+' | '+[...e.querySelectorAll('badge-shape')].map(b=>b.className).join(','));
    for(const e of document.querySelectorAll('chip-view-model')) o.push('CHIP '+tarif(e)+' '+e.innerText+' '+tarif(e.querySelector('button')));
    const g=document.querySelector('ytd-rich-grid-renderer'); if(g){o.push(g.getAttribute('style')||'');const c=g.querySelector('#contents');o.push(getComputedStyle(c).display+' '+getComputedStyle(c).flexFlow)}
    return o.join('\\n')"""))
finally: z.kapat()
