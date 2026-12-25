import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen
S=sys.argv[1]
z=Zen()
try:
    print(z.chrome("return Services.appinfo.version+' '+Services.appinfo.name+' '+(await ChromeUtils.importESModule('resource://gre/modules/AppConstants.sys.mjs')).AppConstants.MOZ_REQUIRE_SIGNING"))
    for ad,u in [('yt-ana','https://www.youtube.com/'),('yt-ara','https://www.youtube.com/results?search_query=lofi'),('yt-izle','https://www.youtube.com/watch?v=jNQXAC9IVRw'),('yt-kanal','https://www.youtube.com/@Veritasium/videos'),
      ('kick','https://kick.com/'),('kick-kanal','https://kick.com/xqc'),('ig','https://www.instagram.com/'),('ig-profil','https://www.instagram.com/instagram/'),('twitch','https://www.twitch.tv/'),('x','https://x.com/nasa'),('reddit','https://www.reddit.com/r/science/'),('tiktok','https://www.tiktok.com/explore')]:
        e=z.git(u); time.sleep(7)
        d=z.js("""const c={};for(const e of document.querySelectorAll('*')){const t=e.localName;if(t.includes('-'))c[t]=(c[t]||0)+1}
        const ids=[...document.querySelectorAll('[id]')].map(e=>e.id).filter(i=>i.length<40);
        const t=[...new Set([...document.querySelectorAll('[data-testid],[data-a-target],[data-e2e]')].map(e=>e.dataset.testid||e.dataset.aTarget||e.dataset.e2e))];
        return {u:location.href,b:document.title,n:document.querySelectorAll('*').length,c,ids:[...new Set(ids)].slice(0,120),t:t.slice(0,120)}""")
        print('##',ad,e or '',d['u'],'|',d['b'],d['n']); json.dump(d,open(f'{S}/{ad}.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
        open(f'{S}/{ad}.html','w',encoding='utf8').write(z.js("return document.documentElement.outerHTML"))
        z.foto(f'{S}/{ad}.png')
finally: z.kapat()
