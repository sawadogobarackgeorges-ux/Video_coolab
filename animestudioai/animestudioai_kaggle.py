!pip install -q -U diffusers transformers accelerate peft safetensors gTTS imageio imageio-ffmpeg gradio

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
else:
    DOSSIER = "/kaggle/working"
os.makedirs(DOSSIER, exist_ok=True)
TMP = "/tmp/_studio"; os.makedirs(TMP, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 24

try:
    import torch
    GPU = torch.cuda.is_available()
except Exception:
    torch, GPU = None, False
print("GPU détecté :", torch.cuda.get_device_name(0) if GPU else "AUCUN (images faites en ligne par Pollinations)")

STYLES = {
    "Animation 3D": "3D animated movie still, cute stylized cartoon characters, big expressive eyes, exaggerated facial expressions, glossy soft skin, cinematic warm lighting, highly detailed 3D render, family animated film style",
    "Dessin animé": "flat 2D cartoon illustration, bold black outlines, bright vivid colors, cute characters with big eyes, children's educational animation style",
    "Anime": "anime style illustration, detailed cel shading, vibrant colors, studio anime film still, beautiful lighting",
    "Réaliste": "cinematic photorealistic photo, 35mm film, natural light, highly detailed, sharp focus",
    "Aquarelle": "soft watercolor storybook illustration, pastel colors, gentle paper texture",
}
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
        p.load_lora_weights(hf_hub_download("ByteDance/SDXL-Lightning", "sdxl_lightning_4step_lora.safetensors"))
        p.fuse_lora()
        p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing="trailing")
        p.set_progress_bar_config(disable=True)
        _pipe = p
    return _pipe

def image_pollinations(prompt, w, h, seed):
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt) +
           f"?width={w}&height={h}&seed={seed}&nologo=true")
    chemin = f"{TMP}/poll_{seed}.jpg"
    for essai in range(3):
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
                              num_inference_steps=4, guidance_scale=0, generator=g).images[0]
    try:
        return image_pollinations(prompt, w, h, seed)
    except Exception:
        return image_vide(w, h, seed)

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

def texte_contour(d, xy, s, f, ep, maxw):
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
        d.text((x, y + (j - (len(lignes) - 1) / 2) * hl), l, font=f2, fill="white", anchor="mm",
               stroke_width=ep, stroke_fill="black")

def plan(img, W, H, t, sens):
    # zoom lent « Ken Burns » + léger déplacement
    z = 1.0 + 0.12 * t
    iw, ih = img.size
    base = max(W / iw, H / ih)
    cw, ch = W / (base * z), H / (base * z)
    dx = (iw - cw) * (0.5 + 0.25 * sens * (t - 0.5))
    dy = (ih - ch) * 0.5
    return img.resize((W, H), Image.LANCZOS, box=(dx, dy, dx + cw, dy + ch))

def monter(scenes, W, H, titre, sortie, log, mini):
    fs, ft = police(int(W * 0.085)), police(int(W * 0.10))
    video = f"{TMP}/muet.mp4"
    wr = imageio.get_writer(video, fps=FPS, codec="libx264", quality=8, macro_block_size=1)
    pistes, t0 = [], 0.0
    for k, s in enumerate(scenes):
        d = max(mini, s["duree"] + 0.6)
        nb = int(d * FPS)
        bouts = morceaux(s["texte"].upper())
        poids = np.cumsum([len(b) + 2 for b in bouts]); poids = poids / poids[-1]
        parle = max(0.5, s["duree"]) if s["voix"] else d - 0.6
        for f in range(nb):
            t = f / nb
            fr = plan(s["img"], W, H, t, 1 if k % 2 == 0 else -1)
            if f < 8 and k > 0:  # petit fondu entre les scènes
                fr = Image.blend(prec, fr, f / 8)
            d2 = ImageDraw.Draw(fr)
            sec = f / FPS
            if k == 0 and titre and sec < 2.5:
                texte_contour(d2, (W / 2, H * 0.18), titre.upper(), ft, 8, W * 0.9)
            if sec < parle:
                i = int(np.searchsorted(poids, sec / parle))
                texte_contour(d2, (W / 2, H * 0.78), bouts[min(i, len(bouts) - 1)], fs, 7, W * 0.9)
            wr.append_data(np.asarray(fr))
        prec = fr
        if s["voix"]: pistes.append((s["voix"], t0))
        t0 += nb / FPS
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
def generer(idee, duree, style, format_, voix, titre):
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
        s["img"] = creer_image(f"{s['image']}, {STYLES[style]}", gw, gh, graine + i)
        s["img"].save(f"{TMP}/scene_{i + 1}.png")
        s["voix"], s["duree"] = creer_voix(s["texte"], i) if voix else (None, 0.0)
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
:root, .dark { --fond:#0d0f1e; --carte:#1a1d33; --carte2:#24284a; --corail:#ff6b5e; --violet:#8b7cff; --texte:#f3f2ff; }
body, .gradio-container, gradio-app { background: var(--fond) !important; color: var(--texte) !important;
  font-family: 'Poppins', 'Segoe UI', sans-serif !important; }
.gradio-container { max-width: 980px !important; margin: auto !important; }
footer { display: none !important; }
#entete *, #heros *, .prose, .prose * { color: var(--texte) !important; }
#entete .logo span { color: var(--corail) !important; }
#heros .sous { color:#a9a8c9 !important; }
.compteur { color:#ffb35e !important; }
.carte button, .carte span, label span { color: var(--texte) !important; }
#barre textarea { border:none !important; background:transparent !important; }
#barre .block, #barre .wrap, #barre label { background:transparent !important; border:none !important; box-shadow:none !important; }
#entete { display:flex; justify-content:space-between; align-items:center; padding:14px 6px; }
#entete .logo { font-size:26px; font-weight:800; letter-spacing:.3px; }
#entete .logo span { color: var(--corail); }
#entete .badges { display:flex; gap:14px; font-weight:700; font-size:18px; }
.pro { background: linear-gradient(90deg,#8b7cff,#c77dff); color:#fff; padding:2px 12px; border-radius:999px; font-style:italic; }
.compteur { color:#ffb35e; }
#heros { text-align:center; padding: 22px 0 8px; }
#heros .mascotte { font-size:64px; line-height:1; }
#heros .bulle { display:inline-block; margin-top:8px; background: var(--carte); border-radius:28px;
  padding:18px 30px; font-size:28px; font-weight:800; line-height:1.2; }
#heros .sous { color:#a9a8c9; margin-top:10px; font-size:15px; }
.puces .wrap, .puces fieldset > div { display:flex !important; flex-wrap:wrap; gap:10px !important; justify-content:center; }
.puces label { background: var(--carte) !important; border:1px solid #2e3260 !important; border-radius:999px !important;
  padding:10px 18px !important; font-weight:700 !important; color: var(--texte) !important; cursor:pointer; }
.puces label.selected, .puces label:has(input:checked) { background: var(--violet) !important; border-color: var(--violet) !important; }
.puces input[type=radio] { display:none !important; }
.puces .label-wrap, .puces > span, .puces [data-testid=block-info] { color:#a9a8c9 !important; font-weight:600; text-align:center; width:100%; }
#barre { background: var(--carte) !important; border-radius:999px !important; padding:6px 8px 6px 18px !important;
  border:1px solid #2e3260 !important; align-items:center !important; }
#barre textarea { background: transparent !important; border:none !important; color: var(--texte) !important;
  font-size:17px !important; box-shadow:none !important; }
#idee, #idee > label, #idee .wrap { background: transparent !important; border:none !important; box-shadow:none !important; }
#generer { background: var(--corail) !important; color:#fff !important; border:none !important; border-radius:999px !important;
  font-size:18px !important; font-weight:800 !important; min-height:52px; box-shadow: 0 6px 20px #ff6b5e55; }
#generer:hover { filter: brightness(1.08); }
.idees button { background: var(--carte2) !important; color: var(--texte) !important; border:none !important;
  border-radius:999px !important; font-weight:600 !important; }
.carte, .carte > div { background: var(--carte) !important; border-radius:22px !important; border:none !important; }
.block, .form { background: transparent !important; border-color:#2e3260 !important; }
textarea, input[type=text] { background: var(--carte2) !important; color: var(--texte) !important; border-radius:14px !important; }
.tab-nav button, [role=tab] { color:#a9a8c9 !important; font-weight:700 !important; font-size:16px !important; }
.tab-nav button.selected, [role=tab][aria-selected=true] { color: var(--corail) !important; border-color: var(--corail) !important; }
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
    return f"""<div id='entete'><div class='logo'>🎬 Anime<span>Studio</span> AI</div>
      <div class='badges'><span class='pro'>GPU {'ON' if GPU else 'OFF'}</span><span class='compteur'>🎞️ {n} vidéo{'s' if n > 1 else ''}</span></div></div>"""

def lancer(idee, style, format_, duree, voix, titre):
    sortie = None
    for sortie, journal in generer(idee, duree, PUCES_STYLE[style], PUCES_FORMAT[format_], voix, titre):
        yield sortie, journal, gr.update(), gr.update()
    yield sortie, journal, entete_html(), mes_videos()

with gr.Blocks(title="Anime Studio AI") as appli:
    entete = gr.HTML(entete_html())
    with gr.Tabs():
        with gr.Tab("✨ Créer"):
            gr.HTML("""<div id='heros'><div class='mascotte'>🎬</div>
              <div class='bulle'>Quelle vidéo veux-tu<br>créer aujourd'hui ?</div>
              <div class='sous'>Écris ton idée : l'IA fait le scénario, les images, la voix et le montage.</div></div>""")
            style = gr.Radio(list(PUCES_STYLE), value="🧸 Animation 3D", label="Style", elem_classes="puces")
            with gr.Row(elem_id="barre"):
                idee = gr.Textbox(show_label=False, lines=2, scale=5, elem_id="idee",
                                  placeholder="Décris la vidéo que tu veux…")
                bouton = gr.Button("✨ Générer", elem_id="generer", scale=1, min_width=140)
            with gr.Row(elem_classes="idees"):
                boutons_idees = [gr.Button(k, size="sm") for k in IDEES]
            with gr.Accordion("⚙️ Réglages (facultatif)", open=False, elem_classes="carte"):
                format_ = gr.Radio(list(PUCES_FORMAT), value="📱 TikTok vertical", label="Format", elem_classes="puces")
                duree = gr.Radio(["20", "30", "40", "60"], value="30", label="Durée (secondes)", elem_classes="puces")
                titre = gr.Textbox(label="Titre affiché au début (facultatif)")
                voix = gr.Checkbox(value=True, label="🎙️ Voix off en français")
            video = gr.Video(label="Ta vidéo", elem_classes="carte")
            etat = gr.Textbox(label="Progression", lines=6, elem_classes="carte")
        with gr.Tab("🎞️ Mes vidéos"):
            galerie = gr.Gallery(value=mes_videos(), label="Mes vidéos", columns=3, height="auto")
            gr.Button("🔄 Actualiser", size="sm").click(mes_videos, None, galerie)
    for b, k in zip(boutons_idees, IDEES):
        b.click(lambda k=k: IDEES[k], None, idee)
    bouton.click(lancer, [idee, style, format_, duree, voix, titre], [video, etat, entete, galerie])

import inspect
options = dict(share=True, debug=True)
if "css" in inspect.signature(appli.launch).parameters:
    options.update(css=CSS, theme=gr.themes.Base(primary_hue="orange", neutral_hue="slate"))
else:
    appli.css = CSS
appli.queue().launch(**options)
