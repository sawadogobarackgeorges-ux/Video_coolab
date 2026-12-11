import json, urllib.parse
ic=open('/tmp/icone.b64').read().strip()
html=open('/home/user/repo/animestudioai/web/src/modele.html').read()
js=open('/home/user/repo/animestudioai/web/src/app.js').read()
icon="data:image/png;base64,"+ic
man={"name":"AnimeStudio AI","short_name":"AnimeStudio",
 "display":"standalone","start_url":"/",
 "background_color":"#0b0f24","theme_color":"#0b0f24",
 "icons":[{"src":icon,"sizes":"160x160","type":"image/png"}]}
murl=''
html=html.replace('__ICONE__',ic).replace('__MANIFEST__',murl).replace('__SCRIPT__',js)
open('/home/user/repo/animestudioai/web/index.html','w').write(html)
print(len(html))
