# Fabrique src/icones.svg (sprite) depuis lucide-static et simple-icons (npm pack).
# Usage : python3 faire_icones.py <dossier lucide icons> <dossier simple-icons icons>
import os, re, sys
L, S = sys.argv[1], sys.argv[2]
LUC = "sparkles film settings audio-lines music mic square download copy share-2 lock log-out heart trash-2 play user wand-sparkles volume-2 send clapperboard pause camera".split()
MAR = "tiktok youtube instagram facebook whatsapp".split()
out = ['<svg xmlns="http://www.w3.org/2000/svg" style="display:none"><!-- icônes : Lucide (ISC), Simple Icons (CC0) -->']
for n in LUC:
    t = open(os.path.join(L, n + ".svg")).read()
    corps = re.search(r">\s*(.*)</svg>", t, re.S).group(1)
    corps = re.sub(r"\s+", " ", corps).strip()
    out.append(f'<symbol id="i-{n}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{corps}</g></symbol>')
for n in MAR:
    t = open(os.path.join(S, n + ".svg")).read()
    p = re.findall(r'<path d="([^"]+)"', t)
    out.append(f'<symbol id="i-{n}" viewBox="0 0 24 24">' + "".join(f'<path fill="currentColor" d="{d}"/>' for d in p) + "</symbol>")
out.append("</svg>")
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "icones.svg"), "w").write("".join(out))
print("ok", len("".join(out)))
