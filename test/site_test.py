"""python site_test.py <port> <iş>  — gerçek sitede her özelliği tek tek açıp eşleşen öğelerin gizlendiğine bakar."""
import sys,time,json
sys.stdout.reconfigure(encoding='utf8')
from zen import Zen
port,is_=int(sys.argv[1]),sys.argv[2]
ISLER={
 'yt1':[('https://www.youtube.com/watch?v=jNQXAC9IVRw','yt','izle')],
 'yt2':[('https://www.youtube.com/results?search_query=news','yt','arama'),('https://www.youtube.com/@NASA','yt','kanal')],
 'kick':[('https://kick.com/','kick','ana'),('https://kick.com/xqc','kick','kanal')],
 'diger':[('https://www.twitch.tv/','tw','ana'),('https://www.reddit.com/r/popular/','rd','ana'),('https://www.tiktok.com/explore','tt','diger')],
 'sosyal':[('https://x.com/nasa','x','diger'),('https://www.instagram.com/instagram/','ig','profil')]}
OZ=json.loads(__import__('subprocess').check_output(['node','-e',"const O=require('../eklenti/ortak/ozellikler.js');console.log(JSON.stringify(O.hepsi().map(o=>[o.id,o.gizle||[],o.sayfa||'',!!o.css])))"]))
z=Zen(port)
def ayar(ids,**k):
    return z.eklenti("const W=window.wrappedJSObject; const r=JSON.parse(W.JSON.stringify(await browser.storage.local.get('ayar'))).ayar; Object.assign(r,JSON.parse(__a[0])); await browser.storage.local.set(W.JSON.parse(JSON.stringify({ayar:r}))); return 1",json.dumps(dict(siteler={i:True for i in ids},**k)))
try:
    z.kur('../eklenti'); time.sleep(1); ayar([])
    if is_=='yt1':
        z.git('https://www.youtube.com/'); 
        print('CSS kural sayısı / geçersiz:',z.js("""const s=document.createElement('style');document.head.append(s);const bad=[];for(const [id,g] of JSON.parse(__a[0])) for(const x of g){try{document.querySelector(x)}catch(e){bad.push(id+' '+x)}} return bad.join('\\n')||'hepsi geçerli'""",json.dumps(OZ)))
    for u,s,tur in ISLER[is_]:
        ayar([]); z.git(u); time.sleep(6)
        if s=='yt': z.js("document.querySelector('#guide-button')?.click(); scrollTo(0,500); await new Promise(r=>setTimeout(r,2500)); scrollTo(0,0)")
        dur=z.js("return document.documentElement.getAttribute('data-ok')")
        ids=[o for o in OZ if o[0].startswith(s+'-') and o[1]]
        once=z.js("const o={};for(const [id,g] of JSON.parse(__a[0])){const l=[...document.querySelectorAll(g.join(','))];o[id]=[l.length,l.filter(e=>e.checkVisibility()).length]} return JSON.stringify(o)",json.dumps(ids)); once=json.loads(once)
        dene=[o for o in ids if once[o[0]][1] and (not o[2] or o[2]==tur)]
        ayar([o[0] for o in dene]); time.sleep(1.6)
        sonra=json.loads(z.js("const o={};for(const [id,g] of JSON.parse(__a[0])){o[id]=[...document.querySelectorAll(g.join(','))].filter(e=>e.checkVisibility()).length} return JSON.stringify(o)",json.dumps(dene)))
        print(f'\n## {u} (kapalıyken data-ok={dur})')
        for i,n in sonra.items(): print('  GEÇTİ' if n==0 else '  KALDI',i,f'{once[i][1]} görünür → {n}')
        print('  bu sayfada görünür öğesi yok:',' '.join(o[0] for o in ids if o not in dene))
        z.foto(f'{sys.argv[3]}/{is_}-{tur}-{s}.png')
finally: z.kapat()
