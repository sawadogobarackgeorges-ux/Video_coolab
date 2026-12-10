# --- installation (sans toucher à la version de torch déjà installée, pour garder le GPU) ---
import subprocess, sys
_tv = subprocess.run([sys.executable, "-c", "import torch; print(torch.__version__)"], capture_output=True, text=True).stdout.strip()
open("/tmp/contraintes.txt", "w").write(f"torch=={_tv}\n" if _tv else "")
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "-U", "-c", "/tmp/contraintes.txt",
                "diffusers", "transformers", "accelerate", "peft", "safetensors", "sentencepiece",
                "gTTS", "imageio", "imageio-ffmpeg", "gradio"])

# =====================================================================
#  ANIME STUDIO AI  —  version « un seul notebook »  (kaggle)
#  Tu écris ton idée -> scénario -> images IA -> voix française -> MP4.
#  1) AVANT de lancer : à droite, Paramètres (Settings) -> Accélérateur = « GPU T4 x2 » et Internet = activé.
#  2) Lance la cellule, attends le lien « public URL » (…gradio.live)
#  3) Ouvre ce lien sur ton téléphone, écris ton idée, appuie sur « Générer ».
# =====================================================================
import os, re, json, math, random, subprocess, urllib.request, urllib.parse, time, gc
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio.v2 as imageio
import imageio_ffmpeg
import gradio as gr

PLATEFORME = "kaggle"
if PLATEFORME == "colab":
    from google.colab import drive
    drive.mount('/content/drive')
    DOSSIER = "/content/drive/MyDrive/AnimeStudioAI"
elif PLATEFORME == "lightning":
    DOSSIER = os.path.expanduser("~/AnimeStudioAI")
else:
    DOSSIER = "/kaggle/working"
os.makedirs(DOSSIER, exist_ok=True)
TMP = "/tmp/_studio"; os.makedirs(TMP, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 24

try:
    import torch
    GPU = torch.cuda.is_available()
    if not GPU:
        print(f"(torch {torch.__version__} : aucun GPU visible — vérifie Paramètres > Accélérateur = GPU T4 x2, puis redémarre la session)")
except Exception as e:
    print("(torch n'a pas pu se charger :", e, ")")
    torch, GPU = None, False
print("GPU détecté :", torch.cuda.get_device_name(0) if GPU else "AUCUN (mode lent sans GPU : petites images faites sur le processeur)")

STYLES = {
    "Animation 3D": "3D animated movie still, cute stylized cartoon characters, big expressive eyes, exaggerated facial expressions, glossy soft skin, cinematic warm lighting, highly detailed 3D render, family animated film style",
    "Dessin animé": "flat 2D cartoon illustration, bold black outlines, bright vivid colors, cute characters with big eyes, children's educational animation style",
    "Anime": "anime style illustration, detailed cel shading, vibrant colors, studio anime film still, beautiful lighting",
    "Réaliste": "cinematic photorealistic photo, 35mm film, natural light, highly detailed, sharp focus",
    "Aquarelle": "soft watercolor storybook illustration, pastel colors, gentle paper texture",
}
QUALITE = "masterpiece, best quality, cinematic composition, dramatic rim lighting, volumetric light, depth of field, vibrant colors, ultra detailed, sharp focus"
NEGATIF = "text, letters, watermark, logo, blurry, deformed, extra fingers, ugly, low quality"

# ------------------------------------------------------------------ 1. SCÉNARIO
_llm = None
def charger_llm():
    global _llm
    if _llm is None:
        from transformers import AutoTokenizer, AutoModelForCausalLM
        nom = "Qwen/Qwen2.5-3B-Instruct" if GPU else "Qwen/Qwen2.5-0.5B-Instruct"
        dev = "cuda:1" if GPU and torch.cuda.device_count() > 1 else ("cuda:0" if GPU else "cpu")
        tok = AutoTokenizer.from_pretrained(nom)
        mod = AutoModelForCausalLM.from_pretrained(nom, dtype=torch.float16 if GPU else torch.float32).to(dev)
        _llm = (tok, mod, dev)
    return _llm

def demander_llm(consigne):
    tok, mod, dev = charger_llm()
    msgs = [{"role": "system", "content": "Tu es un scénariste français de vidéos courtes. Tu écris TOUJOURS les textes en français. Tu réponds uniquement en JSON valide."},
            {"role": "user", "content": consigne}]
    texte = tok.apply_chat_template(msgs, add_generation_prompt=True, tokenize=False)
    ids = tok(texte, return_tensors="pt").input_ids.to(dev)
    with torch.no_grad():
        out = mod.generate(ids, max_new_tokens=900, do_sample=True, temperature=0.7, top_p=0.9)
    return tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True)

def extraire_json(txt):
    txt = re.sub(r"```(json)?", "", txt)
    a, b = txt.find("["), txt.rfind("]")
    if a < 0 or b < a: raise ValueError("pas de JSON")
    return json.loads(txt[a:b + 1])

def scenario_secours(idee, n):
    # découpe simple si l'IA texte ne répond pas
    phrases = [p.strip() for p in re.split(r"(?<=[.!?])\s+", idee) if p.strip()]
    if len(phrases) < n:
        phrases = phrases + [idee] * (n - len(phrases))
    return [{"texte": phrases[i], "image": idee} for i in range(n)]

MOTS_EN = {"the", "and", "of", "to", "is", "for", "with", "his", "her", "every", "this", "that", "are", "their"}
MOTS_FR = {"le", "la", "les", "de", "des", "et", "un", "une", "est", "pour", "avec", "dans", "du", "sa", "son", "qui"}
def en_francais(t):
    mots = re.findall(r"[a-zàâçéèêëîïôûùüÿœ']+", t.lower())
    return sum(m in MOTS_FR for m in mots) > sum(m in MOTS_EN for m in mots)

def ecrire_scenario(idee, n, log):
    consigne = (
        f"Idée de la vidéo : « {idee} ».\n"
        f"Écris un scénario en exactement {n} scènes qui racontent cette idée du début à la fin, de façon claire et vivante.\n"
        "Pour chaque scène donne :\n"
        "- \"texte\" : la phrase lue par la voix off, en français simple, 12 à 25 mots ;\n"
        "- \"image\" : une description visuelle de la scène EN ANGLAIS, précise (personnages, lieu, action), sans texte écrit.\n"
        "IMPORTANT : \"texte\" doit être écrit EN FRANÇAIS, jamais en anglais.\n"
        "Réponds seulement avec une liste JSON, par exemple : "
        "[{\"texte\": \"Chaque matin, Paul vérifie le compteur de sa voiture avant de partir.\", "
        "\"image\": \"a man checking the dashboard odometer of his car in the morning\"}]"
    )
    for essai in range(3):
        try:
            log("Écriture du scénario par l'IA…")
            sc = extraire_json(demander_llm(consigne))
            sc = [s for s in sc if isinstance(s, dict) and s.get("texte") and s.get("image")]
            if len(sc) >= n and all(en_francais(s["texte"]) for s in sc[:n]):
                return sc[:n]
            if len(sc) >= n: log("(le scénario n'était pas en français, je recommence)")
        except Exception as e:
            log(f"(scénario : essai {essai + 1} raté : {e})")
    log("Scénario simple utilisé (découpage de ton idée).")
    return scenario_secours(idee, n)

def liberer_llm():
    global _llm
    _llm = None; gc.collect()
    if GPU: torch.cuda.empty_cache()

# ------------------------------------------------------------------ 2. IMAGES
_pipe = None
def charger_sdxl():
    global _pipe
    if _pipe is None:
        from diffusers import StableDiffusionXLPipeline, EulerDiscreteScheduler, AutoencoderKL
        from huggingface_hub import hf_hub_download
        vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16)
        p = StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", vae=vae,
                                                      torch_dtype=torch.float16, variant="fp16").to("cuda:0")
        p.load_lora_weights(hf_hub_download("ByteDance/SDXL-Lightning", "sdxl_lightning_8step_lora.safetensors"))
        p.fuse_lora()
        p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing="trailing")
        p.set_progress_bar_config(disable=True)
        _pipe = p
    return _pipe

def image_pollinations(prompt, w, h, seed):
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt) +
           f"?width={w}&height={h}&seed={seed}&nologo=true")
    chemin = f"{TMP}/poll_{seed}.jpg"
    for essai in range(1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=180) as r, open(chemin, "wb") as f:
                f.write(r.read())
            return Image.open(chemin).convert("RGB")
        except Exception as e:
            print("Pollinations :", e); time.sleep(5)
    raise RuntimeError("Pollinations ne répond pas")

def image_vide(w, h, i):
    random.seed(i)
    c1 = np.array([random.randint(40, 200) for _ in range(3)]); c2 = 255 - c1
    g = np.linspace(0, 1, h)[:, None, None]
    return Image.fromarray((c1 * (1 - g) + c2 * g).astype(np.uint8).repeat(w, axis=1))

def creer_image(prompt, w, h, seed):
    if GPU:
        g = torch.Generator("cuda").manual_seed(seed)
        return charger_sdxl()(prompt=prompt, negative_prompt=NEGATIF, width=w, height=h,
                              num_inference_steps=8, guidance_scale=0, generator=g).images[0]
    try:
        return image_pollinations(prompt, w, h, seed)
    except Exception:
        pass
    try:
        return image_cpu(prompt, w, h, seed)
    except Exception as e:
        print("Image locale impossible :", e)
        return image_vide(w, h, seed)

_cpu_pipe = None
def image_cpu(prompt, w, h, seed):
    # secours sans GPU : petit modèle rapide (1 étape) qui tourne sur le processeur
    global _cpu_pipe
    if _cpu_pipe is None:
        from diffusers import AutoPipelineForText2Image
        _cpu_pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sd-turbo", torch_dtype=torch.float32)
        _cpu_pipe.set_progress_bar_config(disable=True)
    r = 512 / max(w, h)
    pw, ph = int(w * r) // 64 * 64, int(h * r) // 64 * 64
    img = _cpu_pipe(prompt=prompt[:300], width=pw, height=ph, num_inference_steps=2, guidance_scale=0.0,
                    generator=torch.Generator("cpu").manual_seed(seed)).images[0]
    return img.resize((w, h), Image.LANCZOS)


# ------------------------------------------------------------------ 2b. VRAIE ANIMATION (IA vidéo LTX-Video)
_ltx = None
def liberer_sdxl():
    global _pipe
    _pipe = None; gc.collect()
    if GPU: torch.cuda.empty_cache()

def charger_ltx():
    global _ltx
    if _ltx is None:
        from diffusers import LTXImageToVideoPipeline
        from transformers import T5EncoderModel
        # l'encodeur de texte T5 « déborde » en float16 : on le garde en bfloat16 sur le processeur
        te = T5EncoderModel.from_pretrained("Lightricks/LTX-Video", subfolder="text_encoder", dtype=torch.bfloat16)
        p = LTXImageToVideoPipeline.from_pretrained("Lightricks/LTX-Video", text_encoder=None, torch_dtype=torch.float16)
        # le modèle passe morceau par morceau sur le GPU pour tenir dans les 16 Go du T4
        p.enable_model_cpu_offload(gpu_id=1 if torch.cuda.device_count() > 1 else 0)
        try: p.vae.enable_tiling()
        except Exception: pass
        p.set_progress_bar_config(disable=True)
        _ltx = (p, te)
    return _ltx

def encoder_texte(p, te, texte):
    t = p.tokenizer([texte], padding="max_length", max_length=128, truncation=True,
                    add_special_tokens=True, return_tensors="pt")
    with torch.no_grad():
        e = te(t.input_ids)[0]
    dev = p._execution_device
    return e.to(dev, torch.float16), t.attention_mask.bool().to(dev)

def animer(img, description, vertical, graine):
    """Transforme l'image de la scène en vrai clip animé (~4 s). Renvoie une liste d'images, ou None si raté."""
    w, h = (480, 832) if vertical else (832, 480)
    base = img.copy()
    iw, ih = base.size
    r = max(w / iw, h / ih)
    base = base.resize((int(iw * r + 1), int(ih * r + 1)), Image.LANCZOS)
    x0, y0 = (base.width - w) // 2, (base.height - h) // 2
    base = base.crop((x0, y0, x0 + w, y0 + h))
    prompt = (f"{description}. The characters move naturally and expressively, lively body motion, "
              "facial expressions change, hair and clothes move, smooth cinematic camera movement, high quality animation")
    neg = "worst quality, static, frozen, inconsistent motion, blurry, jittery, distorted, deformed face, morphing"
    g = torch.Generator("cpu").manual_seed(graine)
    p, te = charger_ltx()
    pe, pm = encoder_texte(p, te, prompt)
    ne, nm = encoder_texte(p, te, neg)
    frames = p(image=base, prompt_embeds=pe, prompt_attention_mask=pm,
               negative_prompt_embeds=ne, negative_prompt_attention_mask=nm, width=w, height=h,
               num_frames=97, num_inference_steps=30, guidance_scale=3.0, generator=g).frames[0]
    a = np.asarray(frames[len(frames) // 2]).astype(np.float32)
    if not np.isfinite(a).all() or a.mean() < 8 or a.std() < 4:   # image noire / vide = raté
        return None
    return [f.convert("RGB") for f in frames]

# ------------------------------------------------------------------ 3. VOIX
def duree_audio(chemin):
    r = subprocess.run([FF, "-i", chemin], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else 0.0

def creer_voix(texte, i):
    try:
        from gtts import gTTS
        mp3 = f"{TMP}/voix_{i}.mp3"
        gTTS(texte, lang="fr").save(mp3)
        wav = f"{TMP}/voix_{i}.wav"
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", mp3, "-ar", "44100", "-ac", "1", wav], check=True)
        return wav, duree_audio(wav)
    except Exception as e:
        print("Voix indisponible :", e)
        return None, 0.0

# ------------------------------------------------------------------ 4. MONTAGE
def police(taille):
    p = f"{TMP}/Anton.ttf"
    if not os.path.exists(p):
        try: urllib.request.urlretrieve("https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf", p)
        except Exception: pass
    for f in [p, "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]:
        try: return ImageFont.truetype(f, taille)
        except Exception: pass
    return ImageFont.load_default()

def morceaux(texte, n=3):
    mots = texte.split()
    return [" ".join(mots[i:i + n]) for i in range(0, len(mots), n)] or [""]

def texte_contour(d, xy, s, f, ep, maxw, couleur="white"):
    # réduit la police et coupe en lignes si le texte dépasse de l'écran
    taille = f.size
    while True:
        f2 = f.font_variant(size=taille)
        mots, lignes, cur = s.split(), [], ""
        for m in mots:
            essai = (cur + " " + m).strip()
            if d.textlength(essai, font=f2) + 2 * ep <= maxw or not cur: cur = essai
            else: lignes.append(cur); cur = m
        lignes.append(cur)
        if (len(lignes) <= 2 and all(d.textlength(l, font=f2) + 2 * ep <= maxw for l in lignes)) or taille < 24:
            break
        taille -= 4
    x, y = xy
    hl = taille * 1.15
    for j, l in enumerate(lignes):
        d.text((x, y + (j - (len(lignes) - 1) / 2) * hl), l, font=f2, fill=couleur, anchor="mm",
               stroke_width=ep, stroke_fill="black")

# ---------- effets visuels ----------
def lisse(x): return x * x * (3 - 2 * x)

def etalonner(img):
    # étalonnage « cinéma » : contraste, couleurs vives, halo lumineux (glow)
    from PIL import ImageEnhance, ImageChops
    img = ImageEnhance.Contrast(img).enhance(1.12)
    img = ImageEnhance.Color(img).enhance(1.18)
    halo = img.filter(ImageFilter.GaussianBlur(radius=max(img.size) // 60))
    halo = ImageEnhance.Brightness(halo).enhance(0.55)
    return ImageChops.screen(img, halo)

def masque_vignette(W, H):
    y, x = np.ogrid[-1:1:H * 1j, -1:1:W * 1j]
    r = np.sqrt((x * 0.9) ** 2 + (y * 0.75) ** 2)
    return np.clip(1.15 - 0.55 * r ** 2.2, 0.45, 1.0)[..., None].astype(np.float32)

def grains(W, H, n=6):
    rng = np.random.default_rng(1)
    return [rng.normal(0, 6, (H, W, 1)).astype(np.float32) for _ in range(n)]

def fuite_lumiere(W, H):
    # grande tache de lumière chaude qui glisse sur l'image
    y, x = np.ogrid[0:H * 2, 0:W * 2]
    d = np.sqrt((x - W) ** 2 + (y - H) ** 2) / (max(W, H) * 0.7)
    a = np.clip(1 - d, 0, 1) ** 2
    return (a[..., None] * np.array([255, 150, 60], np.float32) * 0.35).astype(np.float32)

MOUVEMENTS = ["zoom_avant", "panoramique_droite", "zoom_arriere", "panoramique_gauche", "montee"]
def plan(img, W, H, t, mouvement, punch=0.0):
    iw, ih = img.size
    e = lisse(t)
    z, px, py = 1.08, 0.5, 0.5
    if mouvement == "zoom_avant": z = 1.0 + 0.18 * e
    elif mouvement == "zoom_arriere": z = 1.18 - 0.16 * e
    elif mouvement == "panoramique_droite": px = 0.15 + 0.7 * e; z = 1.15
    elif mouvement == "panoramique_gauche": px = 0.85 - 0.7 * e; z = 1.15
    elif mouvement == "montee": py = 0.8 - 0.6 * e; z = 1.12
    z += punch
    base = max(W / iw, H / ih)
    cw, ch = W / (base * z), H / (base * z)
    dx, dy = (iw - cw) * px, (ih - ch) * py
    return img.resize((W, H), Image.BICUBIC, box=(dx, dy, dx + cw, dy + ch))

class Particules:
    def __init__(self, W, H, n=45, graine=0):
        r = np.random.default_rng(graine)
        self.W, self.H = W, H
        self.x, self.y = r.uniform(0, W, n), r.uniform(0, H, n)
        self.v, self.t = r.uniform(0.3, 1.6, n), r.uniform(1, 4, n)
        self.ph = r.uniform(0, 6.28, n)
    def dessiner(self, img, f):
        calque = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(calque)
        for i in range(len(self.x)):
            y = (self.y[i] - f * self.v[i]) % self.H
            x = self.x[i] + 12 * math.sin(f / 30 + self.ph[i])
            a = int(110 + 110 * math.sin(f / 9 + self.ph[i]))
            r = self.t[i]
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 240, 200, max(a, 0)))
        calque = calque.filter(ImageFilter.GaussianBlur(1.2))
        img.paste(calque, (0, 0), calque)

def monter(scenes, W, H, titre, sortie, log, mini):
    fs, ft = police(int(W * 0.085)), police(int(W * 0.105))
    video = f"{TMP}/muet.mp4"
    wr = imageio.get_writer(video, fps=FPS, codec="libx264", quality=8, macro_block_size=1)
    vign, grain, fuite = masque_vignette(W, H), grains(W, H), fuite_lumiere(W, H)
    parts = Particules(W, H)
    total = 0
    pistes, t0 = [], 0.0
    for k, s in enumerate(scenes):
        d = max(mini, s["duree"] + 0.6)
        nb = int(d * FPS)
        image = etalonner(s["img"])
        clip = s.get("clip")
        mvt = MOUVEMENTS[k % len(MOUVEMENTS)]
        bouts = morceaux(s["texte"].upper(), 2)
        poids = np.cumsum([len(b) + 2 for b in bouts]); poids = poids / poids[-1]
        parle = max(0.5, s["duree"]) if s["voix"] else d - 0.6
        dernier = -1
        for f in range(nb):
            t = f / nb
            punch = 0.12 * (1 - lisse(min(f / 10, 1))) if k > 0 else 0.0   # « coup de zoom » d'entrée
            if clip:
                # vrai clip animé : lecture aller-retour au ralenti pour remplir la scène
                L = len(clip); p = int(f * 0.8) % max(1, 2 * (L - 1)); p = p if p < L else 2 * (L - 1) - p
                fr = plan(etalonner(clip[p]), W, H, t, "zoom_avant", punch)
            else:
                fr = plan(image, W, H, t, mvt, punch)
            a = np.asarray(fr).astype(np.float32)
            # fuite de lumière qui glisse
            ox = int((W * 0.9) * (0.5 + 0.5 * math.sin((total + f) / 70)))
            oy = int((H * 0.9) * (0.5 + 0.5 * math.cos((total + f) / 95)))
            a = a + fuite[oy:oy + H, ox:ox + W]
            a = a * vign + grain[f % len(grain)]
            if k > 0 and f < 5:   # flash blanc de transition
                a = a + (255 - a) * (1 - f / 5) * 0.85
            if k == 0 and f < 12:  # ouverture depuis le noir
                a = a * (f / 12)
            fr = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
            parts.dessiner(fr, total + f)
            d2 = ImageDraw.Draw(fr)
            sec = f / FPS
            if k == 0 and titre and 0.3 < sec < 3.0:
                texte_contour(d2, (W / 2, H * 0.17), titre.upper(), ft, 9, W * 0.9)
            if sec < parle:
                i = min(int(np.searchsorted(poids, sec / parle)), len(bouts) - 1)
                if i != dernier: debut, dernier = f, i
                pop = 1 + 0.28 * max(0, 1 - (f - debut) / 4)   # le mot « saute » en apparaissant
                texte_contour(d2, (W / 2, H * 0.76), bouts[i], fs.font_variant(size=int(fs.size * pop)), 8, W * 0.9,
                              couleur="#FFE14D" if i % 2 else "white")
            wr.append_data(np.asarray(fr))
        if s["voix"]: pistes.append((s["voix"], t0))
        t0 += nb / FPS; total += nb
        log(f"Montage : scène {k + 1}/{len(scenes)} OK")
    wr.close()
    if pistes:
        cmd = [FF, "-y", "-loglevel", "error", "-i", video]
        for p, _ in pistes: cmd += ["-i", p]
        filtres = "".join(f"[{i + 1}]adelay={int(st * 1000)}|{int(st * 1000)}[a{i}];" for i, (_, st) in enumerate(pistes))
        filtres += "".join(f"[a{i}]" for i in range(len(pistes))) + f"amix=inputs={len(pistes)}:normalize=0,apad[a]"
        cmd += ["-filter_complex", filtres, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-shortest", sortie]
        subprocess.run(cmd, check=True)
    else:
        os.replace(video, sortie)

# ------------------------------------------------------------------ 5. TOUT ENSEMBLE
def generer(idee, duree, style, format_, voix, titre, anime=False):
    journal = []
    def log(m):
        print(m); journal.append(m)
    if not idee or len(idee.strip()) < 5:
        yield None, "Écris d'abord ton idée de vidéo."; return
    n = max(2, int(duree) // 8)
    W, H = (720, 1280) if format_.startswith("Vertical") else (1280, 720)
    gw, gh = (768, 1344) if W < H else (1344, 768)
    scenes = ecrire_scenario(idee.strip(), n, log); yield None, "\n".join(journal)
    for i, s in enumerate(scenes):
        log(f"Scène {i + 1} : {s['texte']}")
    liberer_llm()
    graine = random.randint(0, 10**6)
    for i, s in enumerate(scenes):
        log(f"Image {i + 1}/{n}…"); yield None, "\n".join(journal)
        s["img"] = creer_image(f"{s['image']}, {STYLES[style]}, {QUALITE}", gw, gh, graine + i)
        s["img"].save(f"{TMP}/scene_{i + 1}.png")
        s["voix"], s["duree"] = creer_voix(s["texte"], i) if voix else (None, 0.0)
    if anime:
        if not GPU:
            log("⚠️ Vraie animation impossible sans GPU : effets de caméra utilisés à la place.")
        else:
            liberer_sdxl()
            log("🎬 Vraie animation : chargement de l'IA vidéo (long la 1re fois)…"); yield None, "\n".join(journal)
            for i, s in enumerate(scenes):
                log(f"🎬 Animation de la scène {i + 1}/{n} (quelques minutes)…"); yield None, "\n".join(journal)
                try:
                    s["clip"] = animer(s["img"], s["image"], W < H, graine + i)
                    if s["clip"] is None: log("(animation ratée pour cette scène : effets de caméra à la place)")
                except Exception as e:
                    log(f"(animation impossible : {str(e)[:120]} — effets de caméra à la place)")
                    s["clip"] = None
                    if "out of memory" in str(e).lower(): break
            global _ltx
            _ltx = None; gc.collect(); torch.cuda.empty_cache()
    log("Montage de la vidéo…"); yield None, "\n".join(journal)
    import unicodedata
    nom = unicodedata.normalize("NFKD", (titre or idee).lower()).encode("ascii", "ignore").decode()
    nom = re.sub(r"[^a-z0-9]+", "_", nom)[:40].strip("_") or "video"
    sortie = f"{DOSSIER}/{nom}_{time.strftime('%H%M%S')}.mp4"
    monter(scenes, W, H, titre.strip() if titre else "", sortie, log, max(4.0, int(duree) / n))
    log(f"✅ Vidéo prête : {sortie}")
    yield sortie, "\n".join(journal)

# ------------------------------------------------------------------ 6. INTERFACE
CSS = """
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
:root, .dark { --fond:#07081a; --verre:rgba(255,255,255,.045); --bord:rgba(255,255,255,.09);
  --texte:#f4f3ff; --gris:#9c9bbf; --a1:#7c5cff; --a2:#ff5f8f; --a3:#ffb547; }
body, gradio-app, .gradio-container { background: var(--fond) !important; color: var(--texte) !important;
  font-family:'Plus Jakarta Sans','Segoe UI',sans-serif !important; }
.gradio-container { max-width: 1040px !important; margin:auto !important; position:relative; overflow:hidden; }
.gradio-container::before, .gradio-container::after { content:""; position:fixed; width:620px; height:620px; border-radius:50%;
  filter: blur(120px); opacity:.35; z-index:0; pointer-events:none; animation: flotte 16s ease-in-out infinite alternate; }
.gradio-container::before { background: var(--a1); top:-220px; left:-160px; }
.gradio-container::after { background: var(--a2); bottom:-260px; right:-180px; animation-delay:-8s; }
@keyframes flotte { to { transform: translate(120px, 80px) scale(1.15); } }
.gradio-container > * { position:relative; z-index:1; }
footer { display:none !important; }
.block, .form, .wrap, .panel { background: transparent !important; border-color: var(--bord) !important; box-shadow:none !important; }
#entete *, #heros *, .prose, .prose *, label span, .carte button, .carte span { color: var(--texte) !important; }

#entete { display:flex; justify-content:space-between; align-items:center; padding:18px 8px 6px; }
#entete .logo { display:flex; align-items:center; gap:10px; font-size:22px; font-weight:800; }
#entete .logo b { color:#b49cff !important; -webkit-text-fill-color:#b49cff !important; }
#entete .icone { width:38px; height:38px; border-radius:11px; display:grid; place-items:center; font-size:20px;
  background: linear-gradient(135deg,var(--a1),var(--a2)); box-shadow:0 6px 24px #7c5cff66; }
#entete .badges { display:flex; gap:10px; }
.chip { padding:7px 14px; border-radius:999px; font-size:13px; font-weight:700; background:var(--verre); border:1px solid var(--bord); }
.chip.on { border-color:#3ddc97aa; box-shadow:0 0 18px #3ddc9744; }
.chip.on::before { content:"●"; color:#3ddc97 !important; margin-right:6px; }

#heros { text-align:center; padding:46px 10px 18px; }
#heros .tag { display:inline-block; padding:6px 14px; border-radius:999px; font-size:13px; font-weight:700;
  background:var(--verre); border:1px solid var(--bord); margin-bottom:18px; }
#heros h1 { font-size: clamp(34px, 6vw, 58px); line-height:1.05; font-weight:800; margin:0; letter-spacing:-1px; }
#heros h1 em { font-style:normal; color:#ff6f9c !important; -webkit-text-fill-color:#ff6f9c !important; text-shadow: 0 0 40px rgba(255,95,143,.55), 0 0 90px rgba(124,92,255,.45); }
@keyframes degrade { to { background-position: 300% 0; } }
#heros p { color: var(--gris) !important; font-size:17px; margin:16px auto 0; max-width:620px; }
#atouts { display:flex; justify-content:center; flex-wrap:wrap; gap:10px; margin-top:22px; }
#atouts span { padding:8px 14px; border-radius:12px; background:var(--verre); border:1px solid var(--bord); font-size:14px; font-weight:600; }

.etape { font-size:13px; font-weight:800; letter-spacing:1.5px; text-transform:uppercase; color: var(--gris) !important; margin:22px 4px 4px; }
.etape * { color: var(--gris) !important; }

.cartes-style .wrap, .cartes-style fieldset > div { display:grid !important; grid-template-columns: repeat(auto-fit, minmax(150px,1fr)); gap:12px !important; }
.cartes-style label { position:relative; height:110px; border-radius:18px !important; border:1px solid var(--bord) !important;
  display:flex !important; align-items:flex-end !important; padding:12px 14px !important; font-weight:800 !important; font-size:15px !important;
  overflow:hidden; cursor:pointer; transition: transform .2s, box-shadow .2s; color:#fff !important; }
.cartes-style label:hover { transform: translateY(-3px); }
.cartes-style label:nth-child(1) { background: linear-gradient(160deg,#ff9a5a 0%,#c2410c 100%) !important; }
.cartes-style label:nth-child(2) { background: linear-gradient(160deg,#38bdf8 0%,#1d4ed8 100%) !important; }
.cartes-style label:nth-child(3) { background: linear-gradient(160deg,#f472b6 0%,#7c3aed 100%) !important; }
.cartes-style label:nth-child(4) { background: linear-gradient(160deg,#64748b 0%,#0f172a 100%) !important; }
.cartes-style label:nth-child(5) { background: linear-gradient(160deg,#86efac 0%,#0d9488 100%) !important; }
.cartes-style label.selected, .cartes-style label:has(input:checked) { box-shadow: 0 0 0 3px #fff, 0 10px 30px rgba(0,0,0,.5) !important; transform: translateY(-3px); }
.cartes-style input[type=radio], .puces input[type=radio] { display:none !important; }

.puces .wrap, .puces fieldset > div { display:flex !important; flex-wrap:wrap; gap:8px !important; }
.puces label { background: var(--verre) !important; border:1px solid var(--bord) !important; border-radius:999px !important;
  padding:9px 16px !important; font-weight:700 !important; color: var(--texte) !important; }
.puces label.selected, .puces label:has(input:checked) { background: linear-gradient(90deg,var(--a1),var(--a2)) !important; border-color:transparent !important; }

#barre { position:relative; border-radius:24px !important; padding:10px !important; background: rgba(14,15,40,.85) !important;
  border:1px solid transparent !important; align-items:stretch !important;
  background-image: linear-gradient(rgba(14,15,40,.95),rgba(14,15,40,.95)), linear-gradient(90deg,var(--a1),var(--a2),var(--a3)) !important;
  background-origin: border-box !important; background-clip: padding-box, border-box !important; box-shadow: 0 20px 60px rgba(124,92,255,.25); }
#barre textarea { background:transparent !important; border:none !important; color:var(--texte) !important; font-size:18px !important; box-shadow:none !important; }
#barre .block, #barre .wrap, #barre label, #idee { background:transparent !important; border:none !important; box-shadow:none !important; }
button#generer, #generer { border:none !important; border-radius:16px !important; color:#fff !important; font-size:18px !important; font-weight:800 !important;
  background: linear-gradient(90deg,var(--a1),var(--a2),var(--a1)) !important; background-image: linear-gradient(90deg,#7c5cff,#ff5f8f,#7c5cff) !important; background-size:200% 100% !important;
  animation: degrade 4s linear infinite; box-shadow: 0 8px 30px #ff5f8f66; min-height:58px; }
#generer:hover { transform: scale(1.02); }
.idees { gap:8px !important; }
#anime { background: linear-gradient(90deg, rgba(124,92,255,.18), rgba(255,95,143,.18)) !important; border:1px solid rgba(255,95,143,.45) !important;
  border-radius:16px !important; padding:12px 16px !important; margin-top:10px; }
#anime label span { font-weight:700 !important; font-size:15px !important; }
.idees button { background: var(--verre) !important; color: var(--texte) !important; border:1px solid var(--bord) !important;
  border-radius:999px !important; font-weight:600 !important; }
.idees button:hover { border-color: var(--a1) !important; }
.carte { background: var(--verre) !important; border:1px solid var(--bord) !important; border-radius:22px !important; backdrop-filter: blur(14px); }
textarea, input[type=text] { background: rgba(255,255,255,.04) !important; color: var(--texte) !important; border-radius:14px !important; border-color: var(--bord) !important; }
[role=tablist], .tab-wrapper, .tab-container { justify-content:center; border:none !important; gap:6px; }
.tab-container::after, [role=tablist]::after { display:none !important; }
[role=tab] { color: var(--gris) !important; font-weight:700 !important; font-size:15px !important; border-radius:999px !important; padding:8px 18px !important; border:none !important; }
[role=tab][aria-selected=true] { color:#fff !important; background: var(--verre) !important; border:1px solid var(--bord) !important; }
"""

PUCES_STYLE = {"🧸 Animation 3D": "Animation 3D", "✏️ Dessin animé": "Dessin animé", "🌸 Anime": "Anime",
               "🎥 Réaliste": "Réaliste", "🎨 Aquarelle": "Aquarelle"}
PUCES_FORMAT = {"📱 TikTok vertical": "Vertical TikTok 720x1280", "🖥️ YouTube horizontal": "Horizontal YouTube 1280x720"}
IDEES = {
    "😂 Histoire drôle": "Un chat très gourmand essaie par tous les moyens de voler un gâteau dans la cuisine, mais tout tourne mal.",
    "🧒 Conte pour enfants": "Un petit lion qui a peur du noir apprend à être courageux grâce à une luciole.",
    "🔬 Explication science": "Explique simplement comment la pluie se forme, de la mer jusqu'aux nuages.",
    "💪 Motivation": "Un jeune garçon qui rate tout au début s'entraîne chaque jour et finit par gagner la course de son école.",
}

def mes_videos():
    v = sorted([f"{DOSSIER}/{f}" for f in os.listdir(DOSSIER) if f.endswith(".mp4")], key=os.path.getmtime, reverse=True)
    return v

def entete_html():
    n = len(mes_videos())
    gpu = f"<span class='chip on'>GPU actif</span>" if GPU else "<span class='chip'>Mode sans GPU</span>"
    return f"""<div id='entete'><div class='logo'><div class='icone'>🎬</div>Anime<b>Studio</b> AI</div>
      <div class='badges'>{gpu}<span class='chip'>🎞️ {n} vidéo{'s' if n > 1 else ''}</span></div></div>"""

def lancer(idee, style, format_, duree, voix, titre, anime):
    sortie = None
    for sortie, journal in generer(idee, duree, PUCES_STYLE[style], PUCES_FORMAT[format_], voix, titre, anime):
        yield sortie, journal, gr.update(), gr.update()
    yield sortie, journal, entete_html(), mes_videos()

with gr.Blocks(title="Anime Studio AI") as appli:
    entete = gr.HTML(entete_html())
    with gr.Tabs():
        with gr.Tab("✨ Créer"):
            gr.HTML("""<div id='heros'><div class='tag'>✨ Studio vidéo IA · 100 % gratuit</div>
              <h1>Transforme tes idées<br>en <em>vidéos IA</em></h1>
              <p>Écris une idée. L'IA écrit le scénario, dessine chaque scène, ajoute la voix française, les effets et les sous-titres.</p>
              <div id='atouts'><span>🧠 Scénario IA</span><span>🖼️ Images HD</span><span>🎙️ Voix française</span><span>✨ Effets ciné</span><span>💬 Sous-titres TikTok</span></div></div>""")
            gr.HTML("<div class='etape'>① Choisis ton style</div>")
            style = gr.Radio(list(PUCES_STYLE), value="🧸 Animation 3D", show_label=False, elem_classes="cartes-style")
            gr.HTML("<div class='etape'>② Décris ta vidéo</div>")
            with gr.Row(elem_id="barre"):
                idee = gr.Textbox(show_label=False, lines=2, scale=5, elem_id="idee",
                                  placeholder="Décris la vidéo que tu veux…")
                bouton = gr.Button("✨ Générer", variant="primary", elem_id="generer", scale=1, min_width=150)
            anime = gr.Checkbox(value=False, elem_id="anime",
                                label="🎬 Vraie animation : les personnages bougent vraiment (IA vidéo, beaucoup plus lent : environ 5 min par scène)")
            with gr.Row(elem_classes="idees"):
                boutons_idees = [gr.Button(k, size="sm") for k in IDEES]
            with gr.Accordion("⚙️ Réglages (facultatif)", open=False, elem_classes="carte"):
                format_ = gr.Radio(list(PUCES_FORMAT), value="📱 TikTok vertical", label="Format", elem_classes="puces")
                duree = gr.Radio(["20", "30", "40", "60"], value="30", label="Durée (secondes)", elem_classes="puces")
                titre = gr.Textbox(label="Titre affiché au début (facultatif)")
                voix = gr.Checkbox(value=True, label="🎙️ Voix off en français")
            gr.HTML("<div class='etape'>③ Ta vidéo</div>")
            video = gr.Video(label="Ta vidéo", elem_classes="carte")
            etat = gr.Textbox(label="Progression", lines=6, elem_classes="carte")
        with gr.Tab("🎞️ Mes vidéos"):
            galerie = gr.Gallery(value=mes_videos(), label="Mes vidéos", columns=3, height="auto")
            gr.Button("🔄 Actualiser", size="sm").click(mes_videos, None, galerie)
    for b, k in zip(boutons_idees, IDEES):
        b.click(lambda k=k: IDEES[k], None, idee)
    bouton.click(lancer, [idee, style, format_, duree, voix, titre, anime], [video, etat, entete, galerie])

# icône de l'onglet : le clap violet d'Anime Studio AI (à la place du logo Gradio)
def _icone():
    t = 128
    fond = Image.new("RGB", (t, t))
    px = fond.load()
    for y in range(t):
        for x in range(t):
            k = (x + y) / (2 * t)
            px[x, y] = (int(139 + (236 - 139) * k), int(92 + (72 - 92) * k), int(246 + (153 - 246) * k))
    masque = Image.new("L", (t, t), 0)
    ImageDraw.Draw(masque).rounded_rectangle([0, 0, t - 1, t - 1], 30, fill=255)
    ic = Image.new("RGBA", (t, t), (0, 0, 0, 0)); ic.paste(fond, (0, 0), masque)
    d = ImageDraw.Draw(ic)
    d.rounded_rectangle([24, 56, 104, 104], 8, fill=(30, 27, 46))
    d.polygon([(24, 36), (100, 22), (104, 42), (28, 56)], fill=(30, 27, 46))
    for i in range(4):
        x = 34 + i * 18
        d.polygon([(x, 34 - i * 3), (x + 9, 32 - i * 3), (x + 14, 50 - i * 3), (x + 5, 52 - i * 3)], fill=(255, 255, 255))
    d.rectangle([24, 64, 104, 70], fill=(255, 255, 255))
    chemin = os.path.join(TMP, "icone.png"); ic.save(chemin)
    return chemin

import inspect
options = dict(share=True, debug=True)
try:
    options["favicon_path"] = _icone()
except Exception as e:
    print("icône :", e)
if "css" in inspect.signature(appli.launch).parameters:
    options.update(css=CSS, theme=gr.themes.Base(primary_hue="orange", neutral_hue="slate"))
else:
    appli.css = CSS
appli.queue().launch(**options)
