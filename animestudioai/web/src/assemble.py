import os
D=os.path.dirname(os.path.abspath(__file__))
lire=lambda n: open(os.path.join(D,n),encoding='utf-8').read()
ic=lire('icone.b64').strip()
js=lire('mp4-muxer.min.js')+"\n"+lire('app.js')
html=lire('modele.html').replace('__ICONES__',lire('icones.svg')).replace('__ICONE__',ic).replace('__MANIFEST__','').replace('__SCRIPT__',js)
open(os.path.join(D,'..','index.html'),'w',encoding='utf-8').write(html)
print(len(html))
