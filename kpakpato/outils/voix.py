"""Enregistre les voix avec Qwen3-TTS VoiceDesign (licence Apache 2.0, usage commercial permis).
Usage : python outils/voix.py paroles.json dossier prise [noms…]   (paroles.json vient de paroles() dans rumeurs.js)
La prise change le hasard : on en fait plusieurs et on garde celle que la transcription comprend le mieux."""
import json, os, pathlib, sys
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

FR = 'Native French speaker, natural French accent, cartoon voice acting for a family comedy game, clear diction. '
VOIX = {
    'crieuse': 'A lively middle-aged woman, the neighbourhood gossip announcing incredible news, warm big voice, comic energy, every word perfectly articulated, steady pace, no laughing.',
    'chuchote': 'A mischievous young woman telling a secret with delight, low confidential voice close to the microphone, every word clearly pronounced.',
    'garcon': 'An excited ten-year-old boy who exaggerates everything, high bright voice, fast and amazed.',
    'fille': 'A playful ten-year-old girl, high clear voice, dramatic and amused.',
    'papi': 'A very old hard-of-hearing grandfather, hoarse voice, loud and completely confused, every word clearly pronounced.',
    'douce': 'A dreamy romantic young woman, soft melodious voice, sighing with love.',
    'tantie': 'A warm big-hearted woman in her fifties, rich deep voice, theatrical and amused.',
    'chevre': 'A comic talking goat, nasal bleating trembling voice, spooky and silly.',
    'prof': 'A stern old schoolteacher, deep grumpy male voice, dignified and offended.',
    'mitron': 'A sleepy clumsy baker in his thirties, husky low male voice, puzzled.',
    'chef': 'A pompous pastry chef, strong male voice, dramatic, rolling with terror.',
    'bonnet': 'A cheeky teenage boy, slightly cracking voice, astonished.',
    'junior': 'An embarrassed teenage boy, nervous and funny, light male voice, a bit out of breath.',
    'raj': 'A cheerful man in his forties, warm mid-range male voice, comic disbelief.',
    'mamie': 'A tiny very old grandmother, thin trembling voice, sweet and completely confused, every word clearly pronounced.',
    'mystere': 'A mysterious man telling a scary story, low slow male voice, comically dramatic.',
    'perroquet': 'A comic parrot, very high nasal squawking voice, fast and shrill.',
    'gardien': 'A suspicious man, firm surprised male voice, calling out from a distance.',
}
paroles, sortie = json.load(open(sys.argv[1])), pathlib.Path(sys.argv[2])
sortie.mkdir(parents=True, exist_ok=True)
noms = sys.argv[4:] or list(paroles)
ECRIT = {}  # au besoin : écrit autrement ce qui est mal prononcé


def lire(t):
    for a, b in ECRIT.items():
        t = t.replace(a, b)
    return t
torch.set_num_threads(4)
m = Qwen3TTSModel.from_pretrained(os.environ.get('MODELE', 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), device_map='cpu', dtype=torch.bfloat16)
for i in range(0, len(noms), 8):
    lot = noms[i:i + 8]
    torch.manual_seed(1000 * int(sys.argv[3]) + i)
    w, sr = m.generate_voice_design(text=[lire(paroles[n][0]) for n in lot], language=['French'] * len(lot), instruct=[FR + VOIX[paroles[n][1]] for n in lot], max_new_tokens=130)
    for n, x in zip(lot, w):
        sf.write(sortie / f'{n}.wav', x, sr)
        print(n, round(len(x) / sr, 1), flush=True)
