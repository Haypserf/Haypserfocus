from ortak import *
z=ac(2971); V='https://www.youtube.com/watch?v=jNQXAC9IVRw'
gor="const e=document.querySelector(__a[0]); return !!e&&e.checkVisibility()"
try:
    ayar(z,['yt-oto','yt-sinema','yt-genislet','yt-kenar','yt-kenar-kutu','yt-son','yt-son-kutu'])
    z.git(V)
    bak('otomatik oynatma kapanır',bekle(lambda:z.js("return document.querySelector('.ytp-autonav-toggle-button')?.getAttribute('aria-checked')")=='false',12))
    bak('sinema modu',bekle(lambda:z.js("return document.querySelector('ytd-watch-flexy').hasAttribute('theater')")))
    bak('açıklama genişler',bekle(lambda:z.js("""const a=document.querySelector('ytd-watch-metadata ytd-text-inline-expander');const r=document.querySelector('yt-side-rail-view-model button[aria-label^="Açıklama"]');return !!(a&&a.hasAttribute('is-expanded')||r&&r.getAttribute('aria-selected')=='true')""")))
    ayar(z,['yt-kenar','yt-kenar-kutu','yt-son','yt-son-kutu']); z.git(V)
    bak('kenar önerisi gizli',bekle(lambda:z.js("const e=document.querySelector('ytd-watch-next-secondary-results-renderer yt-lockup-view-model');return !!e&&!e.checkVisibility()"),12))
    bak('kenar göster kutusu',bekle(lambda:kutu(z,'kenar'))); bak('tıklayınca açılır',bekle(lambda:z.js(gor,'ytd-watch-next-secondary-results-renderer yt-lockup-view-model'),4))
    z.js("const v=document.querySelector('video');v.muted=true;v.currentTime=17;v.play().catch(()=>{})")
    bak('video sonu gizli ve kutu var',bekle(lambda:z.js("const p=document.querySelector('#movie_player');return p.classList.contains('ended-mode')&&!!document.querySelector('[data-ok-kutu=son]')&&![...p.querySelectorAll('.html5-endscreen,.ytp-autonav-endscreen-countdown-overlay,.ytp-ce-element')].some(e=>e.checkVisibility())"),14))
    bak('video sonu açılır',kutu(z,'son') and bekle(lambda:z.js("return [...document.querySelectorAll('.html5-endscreen,.ytp-autonav-endscreen-countdown-overlay')].some(e=>e.checkVisibility())"),4))
finally: z.kapat()
