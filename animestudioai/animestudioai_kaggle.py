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
# 💖 Lien de don (PayPal.me, Ko-fi, Tipeee…) : colle ton lien entre les guillemets. Vide = bouton « bientôt disponible ».
LIEN_DON = ""
VERSION = "1.0"
if PLATEFORME == "colab":
    from google.colab import drive
    drive.mount('/content/drive')
    DOSSIER = "/content/drive/MyDrive/AnimeStudioAI"
elif PLATEFORME == "space":
    DOSSIER = "/data/AnimeStudioAI" if os.path.isdir("/data") else "/tmp/AnimeStudioAI"
elif PLATEFORME == "lightning":
    DOSSIER = os.path.expanduser("~/AnimeStudioAI")
else:
    DOSSIER = "/kaggle/working"
os.makedirs(DOSSIER, exist_ok=True)
TMP = "/tmp/_studio"; os.makedirs(TMP, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 24

# Hugging Face ZeroGPU : le GPU n'est prêté que pendant les fonctions marquées @SUR_GPU
try:
    import spaces
    SUR_GPU = spaces.GPU
except Exception:
    def SUR_GPU(*a, **k):
        if a and callable(a[0]): return a[0]
        return lambda f: f
try:
    import torch
    GPU = torch.cuda.is_available() or PLATEFORME == "space"
    if not GPU:
        print(f"(torch {torch.__version__} : aucun GPU visible — vérifie Paramètres > Accélérateur = GPU T4 x2, puis redémarre la session)")
except Exception as e:
    print("(torch n'a pas pu se charger :", e, ")")
    torch, GPU = None, False
def _nom_gpu():
    try: return torch.cuda.get_device_name(0)
    except Exception: return "GPU Hugging Face (ZeroGPU)"
print("GPU détecté :", _nom_gpu() if GPU else "AUCUN (mode lent sans GPU : petites images faites sur le processeur)")

STYLES = {
    "Animation 3D": "3D animated movie still, cute stylized cartoon characters, big expressive eyes, exaggerated facial expressions, glossy soft skin, cinematic warm lighting, highly detailed 3D render, family animated film style",
    "Dessin animé": "flat 2D cartoon illustration, bold black outlines, bright vivid colors, cute characters with big eyes, children's educational animation style",
    "Anime": "anime style illustration, detailed cel shading, vibrant colors, studio anime film still, beautiful lighting",
    "Réaliste": "cinematic photorealistic photo, 35mm film, natural light, highly detailed, sharp focus",
    "Aquarelle": "soft watercolor storybook illustration, pastel colors, gentle paper texture",
}
QUALITE = "masterpiece, best quality, cinematic composition, dramatic rim lighting, volumetric light, depth of field, vibrant colors, ultra detailed, sharp focus"
NEGATIF = ("text, letters, watermark, logo, signature, blurry, lowres, low quality, ugly, deformed, disfigured, bad anatomy, "
           "bad hands, extra fingers, missing fingers, fused fingers, mutated hands, extra limbs, extra arms, bad face, cross-eyed, duplicate")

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

@SUR_GPU(duration=90)
def demander_llm(consigne):
    tok, mod, dev = charger_llm()
    msgs = [{"role": "system", "content": "Tu es un scénariste français de vidéos courtes. Tu écris TOUJOURS les textes en français. Tu réponds uniquement en JSON valide."},
            {"role": "user", "content": consigne}]
    texte = tok.apply_chat_template(msgs, add_generation_prompt=True, tokenize=False)
    ids = tok(texte, return_tensors="pt").input_ids.to(dev)
    with torch.no_grad():
        out = mod.generate(ids, max_new_tokens=1500, do_sample=True, temperature=0.7, top_p=0.9)
    return tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True)

def extraire_json(txt):
    txt = re.sub(r"```(json)?", "", txt)
    a, b = txt.find("{"), txt.rfind("}")
    if 0 <= a < b:
        try:
            o = json.loads(txt[a:b + 1])
            if isinstance(o, dict) and isinstance(o.get("scenes"), list): return o
        except Exception:
            pass
    a, b = txt.find("["), txt.rfind("]")
    if a < 0 or b < a: raise ValueError("pas de JSON")
    return {"personnages": "", "scenes": json.loads(txt[a:b + 1])}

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

def ecrire_scenario(idee, n, log, secondes=30):
    mots = max(14, round(secondes / n * 2.7))   # la voix lit environ 2,7 mots par seconde
    consigne = (
        f"Idée de la vidéo : « {idee} ».\n"
        f"Écris une VRAIE petite histoire en exactement {n} scènes qui se suivent logiquement :\n"
        "- scène 1 : on présente le personnage principal et l'endroit ;\n"
        "- scènes du milieu : un problème arrive, puis le personnage agit (chaque scène est la suite directe de la précédente) ;\n"
        "- dernière scène : la fin, avec une petite morale ou une conclusion claire.\n"
        "Utilise des mots de liaison (D'abord, Puis, Soudain, Alors, Finalement…) et garde les MÊMES personnages et les mêmes noms du début à la fin.\n"
        "Donne :\n"
        "- \"personnages\" : la description physique EN ANGLAIS du ou des personnages principaux (âge, cheveux, vêtements, couleurs), toujours la même ;\n"
        "- \"scenes\" : une liste de scènes avec pour chacune :\n"
        f"   \"texte\" : ce que dit la voix off, EN FRANÇAIS simple, environ {mots} mots (entre {mots - 4} et {mots + 5}) ;\n"
        "   \"image\" : ce qu'on voit EN ANGLAIS (action, lieu, émotion), sans texte écrit.\n"
        "Réponds seulement en JSON, par exemple :\n"
        "{\"personnages\": \"Leo, a 7 year old boy with curly brown hair, orange t-shirt and blue jeans\", "
        "\"scenes\": [{\"texte\": \"D'abord, voici Léo, un petit garçon curieux qui rêve chaque nuit de voler comme les oiseaux au-dessus de son village.\", "
        "\"image\": \"Leo looking dreamily at birds flying over his small village at sunset\"}]}"
    )
    for essai in range(3):
        try:
            log("Écriture du scénario par l'IA…")
            o = extraire_json(demander_llm(consigne))
            sc = [s for s in o.get("scenes", []) if isinstance(s, dict) and s.get("texte") and s.get("image")]
            if len(sc) >= n and all(en_francais(s["texte"]) for s in sc[:n]):
                perso = str(o.get("personnages") or "").strip()
                for s in sc[:n]:
                    s["image_complete"] = f"{perso}. {s['image']}" if perso else s["image"]
                return sc[:n]
            if len(sc) >= n: log("(le scénario n'était pas en français, je recommence)")
        except Exception as e:
            log(f"(scénario : essai {essai + 1} raté : {e})")
    log("Scénario simple utilisé (découpage de ton idée).")
    return scenario_secours(idee, n)

def liberer_llm():
    global _llm
    if PLATEFORME == "space": return
    _llm = None; gc.collect()
    if GPU: torch.cuda.empty_cache()

# ------------------------------------------------------------------ 2. IMAGES
_pipe = None
PARAMS_IMG = dict(num_inference_steps=8, guidance_scale=0)
def charger_sdxl():
    # DreamShaper XL Lightning : bien meilleur pour la 3D, le dessin animé et l'anime (mains, visages, détails),
    # et rapide (6 étapes). Si le téléchargement échoue : SDXL de base + Lightning, comme avant.
    global _pipe, PARAMS_IMG
    if _pipe is None:
        from diffusers import StableDiffusionXLPipeline, EulerDiscreteScheduler, DPMSolverMultistepScheduler, AutoencoderKL
        vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16)
        try:
            try:
                p = StableDiffusionXLPipeline.from_pretrained("Lykon/dreamshaper-xl-lightning", vae=vae,
                                                              torch_dtype=torch.float16, variant="fp16")
            except Exception:
                p = StableDiffusionXLPipeline.from_pretrained("Lykon/dreamshaper-xl-lightning", vae=vae, torch_dtype=torch.float16)
            p.scheduler = DPMSolverMultistepScheduler.from_config(p.scheduler.config, algorithm_type="sde-dpmsolver++",
                                                                  use_karras_sigmas=True)
            PARAMS_IMG = dict(num_inference_steps=6, guidance_scale=2.0)
            print("Modèle d'images : DreamShaper XL Lightning")
        except Exception as e:
            print("DreamShaper indisponible, modèle de secours :", str(e)[:150])
            from huggingface_hub import hf_hub_download
            p = StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", vae=vae,
                                                          torch_dtype=torch.float16, variant="fp16")
            p.load_lora_weights(hf_hub_download("ByteDance/SDXL-Lightning", "sdxl_lightning_8step_lora.safetensors"))
            p.fuse_lora()
            p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing="trailing")
            PARAMS_IMG = dict(num_inference_steps=8, guidance_scale=0)
        p = p.to("cuda:0")
        p.set_progress_bar_config(disable=True)
        _pipe = p
    return _pipe

def image_vide(w, h, i):
    random.seed(i)
    c1 = np.array([random.randint(40, 200) for _ in range(3)]); c2 = 255 - c1
    g = np.linspace(0, 1, h)[:, None, None]
    return Image.fromarray((c1 * (1 - g) + c2 * g).astype(np.uint8).repeat(w, axis=1))

@SUR_GPU(duration=40)
def dessiner_gpu(prompt, w, h, seed):
    g = torch.Generator("cuda").manual_seed(seed)
    return charger_sdxl()(prompt=prompt, negative_prompt=NEGATIF, width=w, height=h,
                          generator=g, **PARAMS_IMG).images[0]

def creer_image(prompt, w, h, seed):
    if GPU:
        return dessiner_gpu(prompt, w, h, seed)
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
    if PLATEFORME == "space": return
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
        filtre = ("silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                  "silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=1.12")
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", mp3, "-af", filtre, "-ar", "44100", "-ac", "1", wav], check=True)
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
    return [rng.normal(0, 3, (H, W, 1)).astype(np.float32) for _ in range(n)]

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
            d.ellipse((x - 2.2 * r, y - 2.2 * r, x + 2.2 * r, y + 2.2 * r), fill=(255, 220, 170, max(a, 0) // 5))
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 240, 200, max(a, 0)))
        img.paste(calque, (0, 0), calque)

def monter(scenes, W, H, titre, sortie, log, mini):
    fs, ft = police(int(W * 0.085)), police(int(W * 0.105))
    video = f"{TMP}/muet.mp4"
    wr = imageio.get_writer(video, fps=FPS, codec="libx264", quality=None, bitrate=None, macro_block_size=1,
                            ffmpeg_params=["-preset", "veryfast", "-crf", "24", "-maxrate", "4M", "-bufsize", "8M", "-movflags", "+faststart"])
    vign, grain, fuite = masque_vignette(W, H), grains(W, H), fuite_lumiere(W, H)
    parts = Particules(W, H)
    total = 0
    pistes, t0 = [], 0.0
    for k, s in enumerate(scenes):
        d = s["duree"] + 0.35 if s["voix"] else mini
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
def generer(idee, duree, style, format_, voix, titre, anime=False, dossier=DOSSIER):
    journal = []
    def log(m):
        print(m); journal.append(m)
    if not idee or len(idee.strip()) < 5:
        yield None, "Écris d'abord ton idée de vidéo."; return
    n = max(2, int(duree) // 8)
    W, H = (720, 1280) if format_.startswith("Vertical") else (1280, 720)
    gw, gh = (768, 1344) if W < H else (1344, 768)
    scenes = ecrire_scenario(idee.strip(), n, log, int(duree)); yield None, "\n".join(journal)
    for i, s in enumerate(scenes):
        log(f"Scène {i + 1} : {s['texte']}")
    if not (GPU and torch.cuda.device_count() > 1): liberer_llm()
    graine = random.randint(0, 10**6)
    for i, s in enumerate(scenes):
        log(f"Image {i + 1}/{n}…"); yield None, "\n".join(journal)
        s["img"] = creer_image(f"{s.get('image_complete', s['image'])}, {STYLES[style]}, {QUALITE}", gw, gh, graine + i)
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
    sortie = f"{dossier}/{nom}_{time.strftime('%H%M%S')}.mp4"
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
  filter: blur(110px); opacity:.5; z-index:0; pointer-events:none; animation: flotte 9s ease-in-out infinite alternate; }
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
.cartes-style label { position:relative; height:150px; text-shadow:0 2px 8px rgba(0,0,0,.8); border-radius:18px !important; border:1px solid var(--bord) !important;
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
#progres { display:flex; gap:18px; align-items:center; padding:18px 20px; border-radius:20px; background: var(--verre); border:1px solid var(--bord); margin-bottom:12px; }
#progres .rond { --p:0; width:84px; height:84px; flex:none; border-radius:50%; display:grid; place-items:center; position:relative;
  background: conic-gradient(#f472b6 calc(var(--p)*1%), rgba(255,255,255,.10) 0); }
#progres .rond::before { content:""; position:absolute; inset:8px; border-radius:50%; background:#141a33; }
#progres .rond.tourne::after { content:""; position:absolute; inset:-5px; border-radius:50%; border:3px solid transparent; border-top-color:#fb923c; animation: tourne 1s linear infinite; }
#progres .rond span { position:relative; font-weight:800; font-size:20px; color:#fff; }
#progres .infos { flex:1; display:flex; flex-direction:column; gap:8px; color:#fff; }
#progres .infos b { font-size:16px; }
#progres .barre { height:10px; border-radius:99px; background:rgba(255,255,255,.10); overflow:hidden; }
#progres .barre i { display:block; height:100%; border-radius:99px; background:linear-gradient(90deg,#8b5cf6,#ec4899,#fb923c); transition:width .8s; }
#progres small { color: var(--gris); font-size:13px; }
@keyframes tourne { to { transform: rotate(360deg); } }
#intro { position:fixed; inset:0; z-index:99999; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;
  background: radial-gradient(circle at 50% 40%, #3b1d6e 0%, #0b0f24 70%); animation: intro-fin .7s ease 3.2s forwards; }
#intro .mascotte img { width:150px; height:150px; border-radius:36px; box-shadow:0 20px 60px rgba(236,72,153,.45);
  animation: intro-saut 1.1s cubic-bezier(.3,1.6,.5,1) both, intro-flotte 2s ease-in-out 1.1s infinite; }
#intro .titre { font-size:38px; font-weight:800; color:#fff; letter-spacing:-.5px; animation: intro-monte .8s ease .6s both; }
#intro .titre b { color:#c4b5fd; }
#intro .sous { color:#c9c7e8; font-size:16px; animation: intro-monte .8s ease .9s both; }
#intro .points { display:flex; gap:8px; margin-top:10px; animation: intro-monte .6s ease 1.2s both; }
#intro .points i { width:10px; height:10px; border-radius:50%; background:#fb923c; animation: intro-point 1s ease-in-out infinite; }
#intro .points i:nth-child(2) { animation-delay:.15s; background:#ec4899; } #intro .points i:nth-child(3) { animation-delay:.3s; background:#8b5cf6; }
@keyframes intro-saut { 0% { transform: scale(0) rotate(-20deg); } 100% { transform: scale(1) rotate(0); } }
@keyframes intro-flotte { 50% { transform: translateY(-10px); } }
@keyframes intro-monte { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform:none; } }
@keyframes intro-point { 50% { transform: translateY(-8px); opacity:.5; } }
@keyframes intro-fin { to { opacity:0; visibility:hidden; pointer-events:none; } }
#entete a.chip { text-decoration:none; color:#fff; }
#connexion { max-width:440px; margin:40px auto !important; padding:28px !important; border-radius:26px; background: var(--verre); border:1px solid var(--bord); }
#connexion .cx-haut { text-align:center; color:#fff; }
#connexion .cx-haut img { display:block; margin:0 auto; width:96px; height:96px; border-radius:26px; box-shadow:0 14px 40px rgba(236,72,153,.4); }
#connexion .cx-haut h2 { font-size:24px; font-weight:800; margin:14px 0 6px; } #connexion .cx-haut h2 b { color:#c4b5fd; }
#connexion .cx-haut p { color: var(--gris); font-size:14px; line-height:1.5; }
#cx-bouton { background-image: linear-gradient(90deg,#8b5cf6,#ec4899,#fb923c) !important; border:none !important; color:#fff !important; font-weight:800 !important; border-radius:14px !important; min-height:48px; }
#connexion input, #connexion textarea { background:#1b2140 !important; color:#fff !important; border:1px solid var(--bord) !important; border-radius:12px !important; }
#connexion .erreur { color:#fca5a5; text-align:center; font-weight:700; }
#fond-anime { position:fixed; inset:0; z-index:0; pointer-events:none; overflow:hidden; }
#fond-anime .aurore { position:absolute; width:70vmax; height:70vmax; border-radius:50%; filter:blur(90px); opacity:.45; mix-blend-mode:screen; }
#fond-anime .a1 { background:#7c3aed; top:-30vmax; left:-20vmax; animation: aurore1 14s ease-in-out infinite alternate; }
#fond-anime .a2 { background:#ec4899; bottom:-35vmax; right:-25vmax; animation: aurore2 17s ease-in-out infinite alternate; }
#fond-anime .a3 { background:#0ea5e9; top:30%; left:30%; width:45vmax; height:45vmax; opacity:.25; animation: aurore3 20s ease-in-out infinite alternate; }
@keyframes aurore1 { to { transform: translate(25vw, 20vh) scale(1.2); } }
@keyframes aurore2 { to { transform: translate(-30vw, -15vh) scale(1.3); } }
@keyframes aurore3 { 0% { transform: translate(-20vw, 10vh); } 100% { transform: translate(15vw, -20vh) scale(1.4); } }
#fond-anime i { position:absolute; width:var(--s); height:var(--s); border-radius:50%; background:#fff; box-shadow:0 0 8px #fff;
  animation: scintille var(--t) ease-in-out var(--d) infinite; }
@keyframes scintille { 0%,100% { opacity:.1; transform:scale(.6); } 50% { opacity:1; transform:scale(1.2); } }
#fond-anime b { position:absolute; bottom:-30px; width:var(--s); height:var(--s); border-radius:50%;
  background: radial-gradient(circle at 30% 30%, rgba(255,255,255,.9), rgba(244,114,182,.35) 60%, transparent 70%);
  animation: monte var(--t) linear var(--d) infinite; }
@keyframes monte { 0% { transform: translate(0,0); opacity:0; } 10% { opacity:.8; } 50% { transform: translate(30px,-55vh); }
  90% { opacity:.6; } 100% { transform: translate(-20px,-110vh); opacity:0; } }
#fond-anime .filante { position:absolute; top:12%; left:-10%; width:160px; height:2px; border-radius:2px;
  background: linear-gradient(90deg, transparent, #fff); transform: rotate(18deg); animation: filante 7s ease-in 2s infinite; opacity:0; }
#fond-anime .f2 { top:40%; animation-delay: 5.5s; animation-duration: 9s; }
@keyframes filante { 0% { transform: translate(0,0) rotate(18deg); opacity:0; } 3% { opacity:1; } 15% { transform: translate(120vw, 40vh) rotate(18deg); opacity:0; } 100% { opacity:0; } }
.param .block, .param .form, .param fieldset { background:transparent !important; border:none !important; box-shadow:none !important; }
.param input, .param textarea { background:#1b2140 !important; color:#fff !important; border:1px solid var(--bord) !important; border-radius:12px !important; }
.param { background: var(--verre) !important; border:1px solid var(--bord) !important; padding:20px !important; border-radius:20px !important; margin-bottom:14px !important; }
.param h3 { color:#fff; font-size:18px; font-weight:800; margin:0 0 4px; } .param p { color: var(--gris); margin:0 0 8px; }
.don { background: linear-gradient(135deg, rgba(236,72,153,.18), rgba(139,92,246,.18)) !important; }
.bouton-degrade { background-image: linear-gradient(90deg,#8b5cf6,#ec4899,#fb923c) !important; border:none !important; color:#fff !important; font-weight:800 !important; }
.param button:not(.bouton-degrade) { background: rgba(255,255,255,.08) !important; color:#fff !important; border:1px solid var(--bord) !important; border-radius:12px !important; font-weight:700 !important; }
.param input[type=checkbox] { accent-color:#ec4899; background:#ec4899 !important; }
.ok { color:#86efac; font-weight:700; } .erreur { color:#fca5a5; font-weight:700; }
.apropos { text-align:center; color: var(--gris); font-size:12px; margin-top:10px; }
#publier { gap:10px !important; margin-top:10px; }
.bouton-verre { background: rgba(255,255,255,.08) !important; color:#fff !important; border:1px solid var(--bord) !important; font-weight:700 !important; }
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

# ------------------------------------------------------------------ comptes (chaque personne a ses vidéos)
import hashlib, unicodedata
FICHIER_COMPTES = os.path.join(DOSSIER, "comptes.json")
def _lire_comptes():
    try: return json.load(open(FICHIER_COMPTES))
    except Exception: return {}
def _hacher(nom, mdp): return hashlib.sha256(f"animestudio:{nom}:{mdp}".encode()).hexdigest()
def nom_propre(nom):
    nom = unicodedata.normalize("NFKD", (nom or "invite").strip().lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9_.@-]+", "_", nom)[:60] or "invite"
def verifier_compte(nom, mdp):
    # 1re connexion avec un nouveau nom = création du compte ; ensuite, le mot de passe doit être le même
    nom = nom_propre(nom)
    if len(mdp or "") < 4: return False
    comptes = _lire_comptes()
    if nom not in comptes:
        comptes[nom] = _hacher(nom, mdp); json.dump(comptes, open(FICHIER_COMPTES, "w"))
        print(f"👤 Nouveau compte créé : {nom}")
        return True
    return comptes[nom] == _hacher(nom, mdp)
def utilisateur(user):
    return nom_propre(user or "invite")
def dossier_de(user):
    d = os.path.join(DOSSIER, "comptes", user); os.makedirs(d, exist_ok=True); return d

def mes_videos(user=""):
    d = dossier_de(utilisateur(user))
    return sorted([f"{d}/{f}" for f in os.listdir(d) if f.endswith(".mp4")], key=os.path.getmtime, reverse=True)


# ------------------------------------------------------------------ images d'illustration des cartes de style
# 1re fois avec GPU : l'IA dessine une image par style (environ 2 min), gardée ensuite dans le dossier « apercus ».
SUJET_APERCU = "a cute little fox explorer with a backpack smiling in a magical forest"
def preparer_apercus(pendant_video=False):
    import base64, io
    dossier = os.path.join(DOSSIER, "apercus"); os.makedirs(dossier, exist_ok=True)
    css, a_faire = "", [k for k in PUCES_STYLE.values() if not os.path.exists(os.path.join(dossier, k + ".jpg"))]
    if a_faire and GPU and (PLATEFORME != "space" or pendant_video):
        print("Préparation des images des styles (1re fois seulement, environ 2 minutes)…")
        try:
            for k in a_faire:
                img = dessiner_gpu(f"{SUJET_APERCU}, {STYLES[k]}, {QUALITE}", 768, 768, 7)
                img.resize((320, 320), Image.LANCZOS).save(os.path.join(dossier, k + ".jpg"), quality=82)
        except Exception as e:
            print("Images des styles :", e)
    for i, k in enumerate(PUCES_STYLE.values()):
        f = os.path.join(dossier, k + ".jpg")
        if os.path.exists(f):
            b = base64.b64encode(open(f, "rb").read()).decode()
            css += (f".cartes-style label:nth-child({i + 1}) {{ background: linear-gradient(to top, rgba(0,0,0,.8), rgba(0,0,0,0) 55%),"
                    f" url(data:image/jpeg;base64,{b}) center/cover !important; }}\n")
    return css
try:
    CSS += preparer_apercus()
except Exception as e:
    print("Images des styles :", e)
if PLATEFORME == "space":   # ZeroGPU : les modèles sont chargés au démarrage
    charger_llm(); charger_sdxl()

# icône de l'onglet : la mascotte d'Anime Studio AI (à la place du logo Gradio)
ICONE_B64 = """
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
v0mQE0NaU2doBvquEbYeUEwBCq5QMJbCQC86vL5JSgaGBhgeGabu+3iey+joGLt37cVaS71eR61l5crlhEGA4zjUq3UeuH8LYRhS
ma1gQ8uqlctxjIMouMbhkQcfIQxCqpUqYRAyPDjIUF8fEoSUi0X27dxDrVbDhiFhENLrFVixeCHqh0wRlSs1/o4yLFksFhUdNojt
ywXco2waz3W7IhhHojZ2gbDmM3NsitD3WXfVmanYZ80V65kem6A6MYMNgrjKEfXhp9wqSQabjumapjv5pcfgMk2WKpjGbaOtvxsw
IjHYBBOD0ZgkuCTxQ/NYMdICXOP54/uR1rGN/6cuisT7TN4OUeaXDV+6q8ZHbp6mhnByts5H7ixwpHcjIoK1Fs/zWLZ8Cb7v47gu
MzMzHDx4GGOiCYBiDKtXr8Da6DVCazl44DCO4+C4DsYxLF+xjELRIwxDXNdh3/6DOK5DoVjAcR2WrVjK0LxB6r6P63ocPz7K9PQM
xnEQEQrFIouWLKIeBEwSYBrZhgT4Gt4hhmafa+g2FjdfMnVqSeaW5bNBSL1aJ/QDCuUCI2tGWHXpGs58xiZWXrIGFIzngMIlr3gK
xXKRXT99hIP37GXiwChB3ccrurglL5ZJpLPsIu1utu3+hiuVjLuVOO5KHJt2yZJw73mJ5oxLVmlZ6IaL1VbyORW7SnKAcSb+i9Mf
JRx2hVPcFZ7glq9aPvXTOvVA2X2izlXvOMaSRcMEoaXgOKxYuYwwCDHGUK/7HDhwMMXkV65agXEMVhXHcdi1a0/EiGPl7sqVy+nt
7SUMQzzP48ihIwRBgOtG/eUDAwOMLBjhyJHjlMs9jI9PcPjQUYaH5xPaEOMYVq9eCUHIhLYqUCqCSYAvkZZyu85k5lGDT1P6u/JQ
iUVnrWbtUzZwxpXrWXbeCrySl0lzRI8sz+/lSb/7NJ70u09jdmyGA3fvZvd/PMLen29ndPdR/NkaxiTjrgT4krm11IeVjBsgkYNL
A6x1u5V0TT1XZgpqSyYvCR6iTdYrKZ2DJCT30gSmaOJ4lWZMaFEKItxXH2WaOkPFAntPBriOg6c1Dh48xNnnnIWqRVVZtXpF3GAV
/du5Yw9hGGKtJQxDVqxcTqHgYUOL4zgc3H+IMLSoVcIgZHBogMGhQY4fO4Hruhw/fpIjR46xZMkiwjDEcRyWLVvCPXffj+P0MTk5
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
uPYAAAAASUVORK5CYII=
"""
ICONE_PLAT = "".join(ICONE_B64.split())
def _icone():
    import base64
    chemin = os.path.join(TMP, "icone.png")
    open(chemin, "wb").write(base64.b64decode(ICONE_PLAT))
    return chemin

def entete_html(user=""):
    n = len(mes_videos(user))
    user = utilisateur(user)
    return f"""<div id='entete'><div class='logo'><div class='icone'><img src='data:image/png;base64,{ICONE_PLAT}' style='width:100%;height:100%;border-radius:inherit'></div>Anime<b>Studio</b> AI</div>
      <div class='badges'><span class='chip'>🎞️ {n} vidéo{'s' if n > 1 else ''}</span>
      <span class='chip'>👤 {user.split('@')[0].capitalize()}</span></div></div>"""

def se_connecter(nom, mdp):
    nom_ok = nom_propre(nom)
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", nom_ok):
        return "", gr.update(), gr.update(), "<p class='erreur'>Écris une adresse email valide (exemple : prenom@gmail.com).</p>", gr.update(), gr.update(), gr.update()
    if len(mdp or "") < 4:
        return "", gr.update(), gr.update(), "<p class='erreur'>Le mot de passe doit faire au moins 4 caractères.</p>", gr.update(), gr.update(), gr.update()
    nouveau = nom_ok not in _lire_comptes()
    if not verifier_compte(nom, mdp):
        return "", gr.update(), gr.update(), "<p class='erreur'>Mot de passe incorrect pour cet email.</p>", gr.update(), gr.update(), gr.update()
    print(("🎉 Compte créé : " if nouveau else "👋 Connexion : ") + nom_ok)
    return (nom_ok, gr.update(visible=False), gr.update(visible=True), "", entete_html(nom_ok), mes_videos(nom_ok), [nom_ok, mdp])

def reprendre(memo):
    # « rester connecté » : le navigateur se souvient du compte
    nom, mdp = (memo or ["", ""]) + ["", ""] if not memo or len(memo) < 2 else memo[:2]
    if nom and mdp and nom_propre(nom) in _lire_comptes() and verifier_compte(nom, mdp):
        return nom_propre(nom), gr.update(visible=False), gr.update(visible=True), entete_html(nom), mes_videos(nom)
    return "", gr.update(visible=True), gr.update(visible=False), gr.update(), gr.update()

def se_deconnecter():
    return "", gr.update(visible=True), gr.update(visible=False), ["", ""]

def avancement(journal, anime):
    # estime le pourcentage à partir des messages de la progression
    lignes = journal.split("\n")
    def dernier(motif):
        for l in reversed(lignes):
            m = re.search(motif, l)
            if m: return int(m.group(1)), int(m.group(2))
        return None
    if "✅ Vidéo prête" in journal: return 100, "Vidéo prête !"
    a, b = (40, 85) if anime else (70, 70)
    m = dernier(r"Montage : scène (\d+)/(\d+)")
    if m: return b + (95 - b) * m[0] / m[1], f"Montage et effets : scène {m[0]}/{m[1]}"
    if "Montage de la vidéo" in journal: return b, "Montage de la vidéo"
    m = dernier(r"Animation de la scène (\d+)/(\d+)")
    if m: return a + (b - a) * (m[0] - 1) / m[1], f"Animation de la scène {m[0]}/{m[1]}"
    if "chargement de l'IA vidéo" in journal: return a, "Chargement de l'IA vidéo"
    m = dernier(r"Image (\d+)/(\d+)")
    if m: return 15 + (a - 15) * (m[0] - 1) / m[1], f"Dessin de l'image {m[0]}/{m[1]}"
    if "Scène 1 :" in journal: return 15, "Scénario écrit"
    return 3, "Écriture du scénario par l'IA"

def minutes(sec):
    sec = int(sec); return f"{sec // 60}:{sec % 60:02d}"

def progres_html(p, etape, ecoule, fini=False):
    if fini:
        reste = "Terminé ✅"
    elif p < 8 or ecoule < 20:
        reste = "calcul du temps restant…"
    else:
        r = ecoule * (100 - p) / p
        reste = f"reste environ {max(1, round(r / 60))} min"
    tourne = "" if fini else "tourne"
    return f"""<div id='progres'><div class='rond {tourne}' style='--p:{p:.0f}'><span>{p:.0f}%</span></div>
      <div class='infos'><b>{etape}</b><div class='barre'><i style='width:{p:.0f}%'></i></div>
      <small>⏱️ {minutes(ecoule)} écoulé · {reste}</small></div></div>"""

def lancer(idee, style, format_, duree, voix, titre, anime, user):
    mon_dossier = dossier_de(utilisateur(user))
    import threading
    etat = {"sortie": None, "journal": "Démarrage…", "fin": False}
    def travail():
        try:
            for sortie, journal in generer(idee, duree, PUCES_STYLE[style], PUCES_FORMAT[format_], voix, titre, anime, mon_dossier):
                etat["sortie"], etat["journal"] = sortie, journal
        except Exception as e:
            etat["journal"] += f"\n❌ Erreur : {e}"
        etat["fin"] = True
        if PLATEFORME == "space":   # sur Hugging Face, les images des cartes sont faites après la 1re vidéo
            try: preparer_apercus(pendant_video=True)
            except Exception as e: print("Images des styles :", e)
    import contextvars
    threading.Thread(target=contextvars.copy_context().run, args=(travail,), daemon=True).start()
    debut = time.time()
    while not etat["fin"]:
        p, etape = avancement(etat["journal"], anime)
        yield gr.update(), etat["journal"], progres_html(p, etape, time.time() - debut), gr.update(), gr.update()
        time.sleep(1)
    ok = etat["sortie"] is not None
    p, etape = avancement(etat["journal"], anime) if ok else (0, "La vidéo n'a pas pu être faite (regarde la progression)")
    yield etat["sortie"], etat["journal"], progres_html(p, etape, time.time() - debut, fini=ok), entete_html(user), mes_videos(user)

with gr.Blocks(title="Anime Studio AI") as appli:
    gr.HTML(f"""<div id='intro'><div class='mascotte'><img src='data:image/png;base64,{ICONE_PLAT}'></div>
      <div class='titre'>Anime <b>Studio</b> AI</div><div class='sous'>Tes idées deviennent des vidéos</div>
      <div class='points'><i></i><i></i><i></i></div></div>""")
    random.seed(3)
    etoiles = "".join(f"<i style='left:{random.uniform(0,100):.1f}%;top:{random.uniform(0,100):.1f}%;"
                      f"--t:{random.uniform(2,6):.1f}s;--d:-{random.uniform(0,6):.1f}s;--s:{random.choice([2,2,3,4])}px'></i>" for _ in range(45))
    bulles = "".join(f"<b style='left:{random.uniform(0,100):.1f}%;--t:{random.uniform(14,30):.0f}s;--d:-{random.uniform(0,30):.0f}s;"
                     f"--s:{random.uniform(6,18):.0f}px'></b>" for _ in range(18))
    gr.HTML(f"<div id='fond-anime'><div class='aurore a1'></div><div class='aurore a2'></div><div class='aurore a3'></div>"
            f"{etoiles}{bulles}<span class='filante'></span><span class='filante f2'></span></div>")
    user = gr.State("")
    memo = gr.BrowserState(["", ""], storage_key="animestudio_compte")
    with gr.Column(visible=True, elem_id="connexion") as ecran_connexion:
        gr.HTML(f"""<div class='cx-haut'><img src='data:image/png;base64,{ICONE_PLAT}'>
          <h2>Bienvenue sur Anime <b>Studio</b> AI</h2>
          <p>Connecte-toi pour retrouver tes vidéos.<br>Première fois ? Écris ton email et choisis un mot de passe : ton compte est créé tout seul.</p></div>""")
        cx_nom = gr.Textbox(label="📧 Ton email", placeholder="exemple@gmail.com")
        cx_mdp = gr.Textbox(label="🔒 Mot de passe (4 caractères minimum)", type="password")
        cx_bouton = gr.Button("Se connecter / Créer mon compte", variant="primary", elem_id="cx-bouton")
        cx_msg = gr.HTML("")
    with gr.Column(visible=False) as ecran_appli:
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
              anime = gr.Checkbox(value=False, elem_id="anime", visible=PLATEFORME != "space",
                                  label="🎬 Vraie animation : les personnages bougent vraiment (IA vidéo, beaucoup plus lent : environ 5 min par scène)")
              with gr.Row(elem_classes="idees"):
                  boutons_idees = [gr.Button(k, size="sm") for k in IDEES]
              with gr.Accordion("⚙️ Réglages (facultatif)", open=False, elem_classes="carte"):
                  format_ = gr.Radio(list(PUCES_FORMAT), value="📱 TikTok vertical", label="Format", elem_classes="puces")
                  duree = gr.Radio(["20", "30", "40", "60"], value="30", label="Durée (secondes)", elem_classes="puces")
                  titre = gr.Textbox(label="Titre affiché au début (facultatif)")
                  voix = gr.Checkbox(value=True, label="🎙️ Voix off en français")
              gr.HTML("<div class='etape'>③ Ta vidéo</div>")
              progres = gr.HTML("")
              video = gr.Video(label="Ta vidéo", elem_classes="carte", elem_id="ma-video")
              with gr.Row(elem_id="publier"):
                  b_publier = gr.Button("📤 Publier (TikTok, YouTube, WhatsApp…)", variant="primary", elem_classes="bouton-degrade")
                  b_telecharger = gr.Button("⬇️ Télécharger", elem_classes="bouton-verre")
              pub_msg = gr.HTML("")
              etat = gr.Textbox(label="Progression", lines=6, elem_classes="carte")
          with gr.Tab("🎞️ Mes vidéos"):
              galerie = gr.Gallery(value=[], label="Mes vidéos", columns=3, height="auto")
              gr.Button("🔄 Actualiser", size="sm").click(mes_videos, user, galerie)
          with gr.Tab("⚙️ Paramètres"):
              with gr.Column(elem_classes="carte param"):
                  gr.HTML("<h3>🎨 Mes préférences</h3><p>Ces choix seront mis par défaut à chaque nouvelle vidéo.</p>")
                  p_style = gr.Dropdown(list(PUCES_STYLE), value="🧸 Animation 3D", label="Style préféré")
                  p_format = gr.Radio(list(PUCES_FORMAT), value="📱 TikTok vertical", label="Format préféré", elem_classes="puces")
                  p_duree = gr.Radio(["20", "30", "40", "60"], value="30", label="Durée préférée (secondes)", elem_classes="puces")
                  p_voix = gr.Checkbox(value=True, label="🎙️ Voix off en français")
                  p_ok = gr.Button("💾 Enregistrer mes préférences", variant="primary", elem_classes="bouton-degrade")
                  p_msg = gr.HTML("")
              with gr.Column(elem_classes="carte param"):
                  gr.HTML("<h3>👤 Mon compte</h3>")
                  m_ancien = gr.Textbox(label="Mot de passe actuel", type="password")
                  m_nouveau = gr.Textbox(label="Nouveau mot de passe (4 caractères minimum)", type="password")
                  m_ok = gr.Button("🔒 Changer mon mot de passe")
                  m_msg = gr.HTML("")
                  deco = gr.Button("⏻ Se déconnecter")
              with gr.Column(elem_classes="carte param don"):
                  gr.HTML("<h3>💖 Soutenir Anime Studio AI</h3><p>L'application est gratuite. Si elle te plaît, tu peux faire un petit don "
                          "pour aider son créateur à la faire grandir. Merci ! 🙏</p>")
                  if LIEN_DON:
                      gr.Button("💖 Faire un don", link=LIEN_DON, variant="primary", elem_classes="bouton-degrade")
                  else:
                      gr.Button("💖 Dons bientôt disponibles", interactive=False)
              gr.HTML(f"<p class='apropos'>Anime Studio AI · version {VERSION} · images, voix et montage faits par l'application</p>")
    for b, k in zip(boutons_idees, IDEES):
        b.click(lambda k=k: IDEES[k], None, idee)
    bouton.click(lancer, [idee, style, format_, duree, voix, titre, anime, user], [video, etat, progres, entete, galerie], show_progress="hidden")
    JS_VIDEO = """
    async () => {
      const mode = 'MODE';
      const v = document.querySelector('#ma-video video');
      if (!v || !v.src) return "<p class='erreur'>Crée d'abord une vidéo, puis appuie ici.</p>";
      const blob = await (await fetch(v.src)).blob();
      const fichier = new File([blob], 'anime_studio_ai.mp4', {type: 'video/mp4'});
      if (mode === 'publier' && navigator.canShare && navigator.canShare({files: [fichier]})) {
        try { await navigator.share({files: [fichier], title: 'Ma vidéo Anime Studio AI'}); return "<p class='ok'>✅ Choisis TikTok, YouTube, WhatsApp… dans la liste.</p>"; }
        catch (e) { if (e.name === 'AbortError') return ""; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'anime_studio_ai.mp4';
      document.body.appendChild(a); a.click(); a.remove();
      return mode === 'publier' ? "<p class='ok'>⬇️ Vidéo téléchargée : ouvre TikTok ou YouTube et choisis-la dans ta galerie.</p>"
                                : "<p class='ok'>⬇️ Vidéo téléchargée dans ton téléphone.</p>";
    }"""
    b_publier.click(None, None, pub_msg, js=JS_VIDEO.replace("MODE", "publier"))
    b_telecharger.click(None, None, pub_msg, js=JS_VIDEO.replace("MODE", "telecharger"))
    sorties_cx = [user, ecran_connexion, ecran_appli, cx_msg, entete, galerie, memo]
    cx_bouton.click(se_connecter, [cx_nom, cx_mdp], sorties_cx)
    cx_mdp.submit(se_connecter, [cx_nom, cx_mdp], sorties_cx)
    deco.click(se_deconnecter, None, [user, ecran_connexion, ecran_appli, memo])
    appli.load(reprendre, memo, [user, ecran_connexion, ecran_appli, entete, galerie])
    # préférences gardées dans le navigateur
    prefs = gr.BrowserState({}, storage_key="animestudio_prefs")
    def enregistrer_prefs(st, fo, du, vo):
        return {"style": st, "format": fo, "duree": du, "voix": vo}, st, fo, du, vo, "<p class='ok'>✅ Préférences enregistrées.</p>"
    p_ok.click(enregistrer_prefs, [p_style, p_format, p_duree, p_voix], [prefs, style, format_, duree, voix, p_msg])
    def appliquer_prefs(p):
        p = p or {}
        st = p.get("style") if p.get("style") in PUCES_STYLE else "🧸 Animation 3D"
        fo = p.get("format") if p.get("format") in PUCES_FORMAT else "📱 TikTok vertical"
        du = p.get("duree") if p.get("duree") in ["20", "30", "40", "60"] else "30"
        vo = p.get("voix", True)
        return st, fo, du, vo, st, fo, du, vo
    appli.load(appliquer_prefs, prefs, [style, format_, duree, voix, p_style, p_format, p_duree, p_voix])
    def changer_mdp(u, ancien, nouveau):
        if not u: return "<p class='erreur'>Connecte-toi d'abord.</p>"
        if len(nouveau or "") < 4: return "<p class='erreur'>Le nouveau mot de passe doit faire 4 caractères minimum.</p>"
        comptes = _lire_comptes()
        if comptes.get(u) != _hacher(u, ancien): return "<p class='erreur'>Mot de passe actuel incorrect.</p>"
        comptes[u] = _hacher(u, nouveau); json.dump(comptes, open(FICHIER_COMPTES, "w"))
        return "<p class='ok'>✅ Mot de passe changé. Reconnecte-toi avec le nouveau la prochaine fois.</p>"
    m_ok.click(changer_mdp, [user, m_ancien, m_nouveau], m_msg)

import inspect
options = dict() if PLATEFORME == "space" else dict(share=True, debug=True)
try:
    options["favicon_path"] = _icone()
    params = inspect.signature(appli.launch).parameters
    if "pwa" in params: options["pwa"] = True
except Exception as e:
    print("icône :", e)
if "css" in inspect.signature(appli.launch).parameters:
    options.update(css=CSS, theme=gr.themes.Base(primary_hue="orange", neutral_hue="slate"))
else:
    appli.css = CSS
appli.queue().launch(**options)
