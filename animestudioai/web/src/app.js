"use strict";
const $ = (s) => document.querySelector(s);
const LIEN_DON = "";
const STYLES = [
  {cle: "3d", nom: "🧸 Animation 3D", prompt: "3D animated movie still, cute stylized cartoon characters, big expressive eyes, glossy soft skin, cinematic warm lighting, highly detailed 3D render, Pixar style", coul: "linear-gradient(160deg,#ff9a5a,#c2410c)"},
  {cle: "cartoon", nom: "✏️ Dessin animé", prompt: "flat 2D cartoon illustration, bold black outlines, bright vivid colors, cute characters with big eyes, children's animation style", coul: "linear-gradient(160deg,#38bdf8,#1d4ed8)"},
  {cle: "anime", nom: "🌸 Anime", prompt: "anime style illustration, detailed cel shading, vibrant colors, studio anime film still, beautiful lighting", coul: "linear-gradient(160deg,#f472b6,#7c3aed)"},
  {cle: "reel", nom: "🎥 Réaliste", prompt: "cinematic photorealistic photo, 35mm film, natural light, highly detailed, sharp focus", coul: "linear-gradient(160deg,#64748b,#0f172a)"},
  {cle: "aquarelle", nom: "🎨 Aquarelle", prompt: "soft watercolor storybook illustration, pastel colors, gentle paper texture", coul: "linear-gradient(160deg,#86efac,#0d9488)"},
];
const QUALITE = "masterpiece, best quality, cinematic composition, beautiful lighting, vibrant colors, ultra detailed, sharp focus, well drawn hands, no text";
const FORMATS = [{cle: "v", nom: "📱 TikTok vertical"}, {cle: "h", nom: "🖥️ YouTube horizontal"}];
const DUREES = ["20", "30", "40", "60"];
const IDEES = {
  "😂 Histoire drôle": "Un chat très gourmand essaie par tous les moyens de voler un gâteau dans la cuisine, mais tout tourne mal.",
  "🧒 Conte pour enfants": "Un petit lion qui a peur du noir apprend à être courageux grâce à une luciole.",
  "🔬 Explication science": "Explique simplement comment la pluie se forme, de la mer jusqu'aux nuages.",
  "💪 Motivation": "Un jeune garçon qui rate tout au début s'entraîne chaque jour et finit par gagner la course de son école.",
};
const etat = {style: "3d", format: "v", duree: "30", user: "", occupe: false, dernier: null};

// ---------- fond animé
(function () {
  const f = $("#fond");
  let h = "";
  for (let i = 0; i < 45; i++) {
    const s = [2, 2, 3, 4][i % 4];
    h += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;--t:${2 + Math.random() * 4}s;--d:-${Math.random() * 6}s"></i>`;
  }
  for (let i = 0; i < 16; i++) {
    const s = 6 + Math.random() * 12;
    h += `<b style="left:${Math.random() * 100}%;width:${s}px;height:${s}px;--t:${14 + Math.random() * 16}s;--d:-${Math.random() * 30}s"></b>`;
  }
  f.insertAdjacentHTML("beforeend", h);
})();

// ---------- comptes (gardés dans cet appareil)
async function hacher(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("animestudio:" + t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const comptes = () => JSON.parse(localStorage.getItem("as_comptes") || "{}");
function montrer(id) {
  $("#connexion").classList.toggle("cache", id !== "connexion");
  $("#appli").classList.toggle("cache", id !== "appli");
}
async function connexion() {
  const email = $("#cxEmail").value.trim().toLowerCase();
  const mdp = $("#cxMdp").value;
  const msg = $("#cxMsg");
  msg.className = "msg err";
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) { msg.textContent = "Écris une adresse email valide (exemple : prenom@gmail.com)."; return; }
  if (mdp.length < 4) { msg.textContent = "Le mot de passe doit faire au moins 4 caractères."; return; }
  const c = comptes();
  const h = await hacher(email + ":" + mdp);
  if (c[email] && c[email] !== h) { msg.textContent = "Mot de passe incorrect pour cet email."; return; }
  if (!c[email]) { c[email] = h; localStorage.setItem("as_comptes", JSON.stringify(c)); }
  localStorage.setItem("as_user", email);
  entrer(email);
}
// idée envoyée par une autre appli (ex. Parolia) : ?idee=…&style=…&auto=1
const DEMANDE = (() => {
  const q = new URLSearchParams(location.search);
  return {idee: (q.get("idee") || "").slice(0, 600), style: q.get("style") || "", auto: q.get("auto") === "1"};
})();
function appliquerDemande() {
  if (!DEMANDE.idee && !DEMANDE.style) return;
  if (STYLES.some((s) => s.cle === DEMANDE.style)) { etat.style = DEMANDE.style; dessinerStyles(); }
  if (DEMANDE.idee) {
    $("#idee").value = DEMANDE.idee;
    setTimeout(() => $("#barre").scrollIntoView({behavior: "smooth", block: "center"}), 400);
  }
  const auto = DEMANDE.auto && DEMANDE.idee;
  DEMANDE.idee = ""; DEMANDE.style = ""; DEMANDE.auto = false;
  history.replaceState(null, "", location.pathname);
  if (auto) setTimeout(() => { if (!etat.occupe) generer(); }, 900);
}
function entrer(email) {
  etat.user = email;
  afficherProfil();
  montrer("appli");
  appliquerPrefs();
  majCompteur();
  appliquerDemande();
}
$("#cxBtn").onclick = connexion;
$("#cxMdp").onkeydown = (e) => { if (e.key === "Enter") connexion(); };
$("#deco").onclick = () => { localStorage.removeItem("as_user"); etat.user = ""; montrer("connexion"); };
$("#mOk").onclick = async () => {
  const m = $("#mMsg"); m.className = "msg err";
  const c = comptes();
  if (c[etat.user] !== await hacher(etat.user + ":" + $("#mAncien").value)) { m.textContent = "Mot de passe actuel incorrect."; return; }
  if ($("#mNouveau").value.length < 4) { m.textContent = "4 caractères minimum."; return; }
  c[etat.user] = await hacher(etat.user + ":" + $("#mNouveau").value);
  localStorage.setItem("as_comptes", JSON.stringify(c));
  m.className = "msg ok"; m.textContent = "✅ Mot de passe changé.";
};

const ic = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`;

// ---------- photo de profil
function nomAffiche() { return etat.user.split("@")[0].replace(/^./, (x) => x.toUpperCase()); }
function remplirAvatar(el) {
  const p = localStorage.getItem("as_photo_" + etat.user);
  el.style.backgroundImage = p ? `url(${p})` : ""; el.textContent = p ? "" : nomAffiche()[0];
}
function afficherProfil() {
  $("#qui").innerHTML = `<span class="avatar"></span>${nomAffiche()}`;
  remplirAvatar($("#qui .avatar")); remplirAvatar($("#avatarGrand")); $("#profilNom").textContent = nomAffiche();
}
$("#photoFichier").onchange = async () => {
  const f = $("#photoFichier").files[0]; if (!f) return;
  const img = await chargerImage(f); const c = document.createElement("canvas"); c.width = c.height = 256;
  const t = Math.min(img.width, img.height);
  c.getContext("2d").drawImage(img, (img.width - t) / 2, (img.height - t) / 2, t, t, 0, 0, 256, 256);
  try { localStorage.setItem("as_photo_" + etat.user, c.toDataURL("image/jpeg", 0.85)); } catch (e) {}
  $("#photoFichier").value = ""; afficherProfil();
};
$("#photoSuppr").onclick = () => { localStorage.removeItem("as_photo_" + etat.user); afficherProfil(); };
$("#qui").onclick = () => document.querySelector('nav button[data-onglet="param"]').click();

// ---------- onglets
document.querySelectorAll("nav button").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll("nav button").forEach((x) => x.classList.toggle("actif", x === b));
    ["creer", "audio", "videos", "param"].forEach((o) => $("#o-" + o).classList.toggle("cache", o !== b.dataset.onglet));
    if (b.dataset.onglet === "videos") afficherGalerie();
    if (b.dataset.onglet === "audio") afficherSons();
  };
});

// ---------- choix (styles, format, durée)
function puces(conteneur, liste, valeur, quand) {
  const el = $(conteneur);
  el.innerHTML = "";
  liste.forEach((it) => {
    const b = document.createElement("button");
    b.textContent = it.nom || it;
    b.className = (it.cle || it) === valeur ? "choisi" : "";
    b.onclick = () => { [...el.children].forEach((x) => x.classList.remove("choisi")); b.classList.add("choisi"); quand(it.cle || it); };
    el.appendChild(b);
  });
}
function dessinerStyles() {
  const el = $("#styles");
  el.innerHTML = "";
  STYLES.forEach((s) => {
    const d = document.createElement("div");
    d.className = "style" + (s.cle === etat.style ? " choisi" : "");
    d.style.backgroundImage = `url(/apercu?s=${s.cle}), ${s.coul}`;
    d.innerHTML = `<span>${s.nom}</span>`;
    d.onclick = () => { etat.style = s.cle; dessinerStyles(); };
    el.appendChild(d);
  });
}
function prefs() { return JSON.parse(localStorage.getItem("as_prefs") || "{}"); }
function appliquerPrefs() {
  const p = prefs();
  etat.style = p.style || "3d"; etat.format = p.format || "v"; etat.duree = p.duree || "30";
  $("#voix").checked = p.voix !== false; $("#prVoix").checked = p.voix !== false;
  dessinerStyles();
  puces("#pFormat", FORMATS, etat.format, (v) => (etat.format = v));
  puces("#pDuree", DUREES, etat.duree, (v) => (etat.duree = v));
  $("#prStyle").innerHTML = STYLES.map((s) => `<option value="${s.cle}" ${s.cle === etat.style ? "selected" : ""}>${s.nom}</option>`).join("");
  const tmp = {format: etat.format, duree: etat.duree};
  puces("#prFormat", FORMATS, tmp.format, (v) => (tmp.format = v));
  puces("#prDuree", DUREES, tmp.duree, (v) => (tmp.duree = v));
  $("#prOk").onclick = () => {
    localStorage.setItem("as_prefs", JSON.stringify({style: $("#prStyle").value, format: tmp.format, duree: tmp.duree, voix: $("#prVoix").checked}));
    appliquerPrefs();
    $("#prMsg").className = "msg ok"; $("#prMsg").textContent = "✅ Préférences enregistrées.";
  };
}
Object.keys(IDEES).forEach((k) => {
  const b = document.createElement("button");
  b.textContent = k; b.onclick = () => ($("#idee").value = IDEES[k]);
  $("#idees").appendChild(b);
});
$("#don").onclick = () => { if (LIEN_DON) window.open(LIEN_DON, "_blank"); else alerteDouce("#don", "💖 Les dons arrivent bientôt. Merci !"); };
function alerteDouce(sel, t) { const b = $(sel); const a = b.textContent; b.textContent = t; setTimeout(() => (b.textContent = a), 2500); }

// ---------- mémoire des vidéos (IndexedDB)
function base() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open("animestudio", 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos", {keyPath: "id"});
      if (!db.objectStoreNames.contains("sons")) db.createObjectStore("sons", {keyPath: "id"});
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function sauver(v) { const db = await base(); return new Promise((ok) => { const t = db.transaction("videos", "readwrite"); t.objectStore("videos").put(v); t.oncomplete = ok; }); }
async function lister() {
  const db = await base();
  return new Promise((ok) => { const r = db.transaction("videos").objectStore("videos").getAll(); r.onsuccess = () => ok(r.result.filter((v) => v.user === etat.user).sort((a, b) => b.id - a.id)); });
}
async function supprimer(id) { const db = await base(); return new Promise((ok) => { const t = db.transaction("videos", "readwrite"); t.objectStore("videos").delete(id); t.oncomplete = ok; }); }
// limite par personne et par jour (le serveur vérifie aussi)
const LIMITE_JOUR = 5;
function jourCle() { return new Date().toISOString().slice(0, 10); }
function videosDuJour() { const q = JSON.parse(localStorage.getItem("as_quota") || "{}"); return q.jour === jourCle() ? (q[etat.user] || 0) : 0; }
function compterVideo() {
  let q = JSON.parse(localStorage.getItem("as_quota") || "{}"); if (q.jour !== jourCle()) q = {jour: jourCle()};
  q[etat.user] = (q[etat.user] || 0) + 1; localStorage.setItem("as_quota", JSON.stringify(q)); majReste();
}
function majReste() {
  const r = Math.max(0, LIMITE_JOUR - videosDuJour());
  $("#reste").innerHTML = r ? `🎬 Il te reste <b>${r}</b> vidéo${r > 1 ? "s" : ""} gratuite${r > 1 ? "s" : ""} aujourd'hui` : "⏳ Tu as utilisé tes vidéos gratuites du jour. Reviens demain 🙂";
  $("#reste").classList.toggle("fini", !r);
}
async function majCompteur() { majReste(); const n = (await lister()).length; $("#nbVid").innerHTML = `${ic("film")} ${n} vidéo${n > 1 ? "s" : ""}`; listerMusiquesFond(); }
async function afficherGalerie() {
  const l = await lister();
  const g = $("#galerie");
  if (!l.length) { g.innerHTML = '<div class="vide">Tu n\'as pas encore de vidéo. Va dans Créer !</div>'; return; }
  g.innerHTML = "";
  l.forEach((v) => {
    const d = document.createElement("div"); d.className = "carte";
    const u = URL.createObjectURL(v.blob);
    d.innerHTML = `<video src="${u}" controls playsinline></video><div class="nom">${v.nom}</div><div class="rangee"><button class="btn" title="Partager">${ic("share-2")}</button><button class="btn" title="Télécharger">${ic("download")}</button><button class="btn" title="Supprimer">${ic("trash-2")}</button></div>`;
    const [bp, bt, bs] = d.querySelectorAll("button");
    bp.onclick = () => partager(v.blob, v.nom, true);
    bt.onclick = () => partager(v.blob, v.nom, false);
    bs.onclick = async () => { if (confirm("Supprimer cette vidéo ?")) { await supprimer(v.id); afficherGalerie(); majCompteur(); } };
    g.appendChild(d);
  });
}

// ---------- partage / téléchargement
function extension(blob) { return blob.type.includes("mp4") ? "mp4" : "webm"; }
async function partager(blob, nom, publier) {
  const type = (blob.type || "video/mp4").split(";")[0];
  const f = new File([blob], `${nom}.${extension(blob)}`, {type});
  if (publier && navigator.canShare && navigator.canShare({files: [f]})) {
    try { await navigator.share({files: [f], title: "Ma vidéo Anime Studio AI"}); return "✅ Choisis TikTok, YouTube, WhatsApp… dans la liste."; }
    catch (e) { if (e.name === "AbortError") return ""; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  return publier ? "⬇️ Vidéo téléchargée : ouvre TikTok ou YouTube et choisis-la dans ta galerie." : "⬇️ Vidéo téléchargée dans ton téléphone.";
}
const RESEAUX = {
  tiktok: {nom: "TikTok", pkg: "com.zhiliaoapp.musically", web: "https://www.tiktok.com/upload"},
  youtube: {nom: "YouTube", pkg: "com.google.android.youtube", web: "https://studio.youtube.com"},
  instagram: {nom: "Instagram", pkg: "com.instagram.android", web: "https://www.instagram.com"},
  facebook: {nom: "Facebook", pkg: "com.facebook.katana", web: "https://www.facebook.com"},
  whatsapp: {nom: "WhatsApp", pkg: "com.whatsapp", web: "https://web.whatsapp.com"},
  autre: {nom: ""}
};
function copierLegende() {
  const t = $("#legende").value.trim(); if (!t) return Promise.resolve(false);
  return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => true, () => { $("#legende").select(); try { return document.execCommand("copy"); } catch (e) { return false; } });
}
async function publierSur(cle) {
  const d = etat.dernier; if (!d) return;
  const r = RESEAUX[cle], msg = $("#pubMsg"); msg.className = "msg ok";
  const copie = copierLegende();
  const type = (d.blob.type || "video/mp4").split(";")[0];
  const f = new File([d.blob], `${d.nom}.${extension(d.blob)}`, {type});
  if (navigator.canShare && navigator.canShare({files: [f]})) {
    try {
      await navigator.share({files: [f], text: $("#legende").value.trim()});
      const ok = await copie;
      msg.textContent = (r.nom ? `✅ Envoyée ! Dans ${r.nom}, ` : "✅ Envoyée ! ") + (ok ? "colle la légende (appui long → Coller) et publie 🚀" : "ajoute ta légende et publie 🚀");
      return;
    } catch (e) { if (e.name === "AbortError") { msg.textContent = r.nom ? `Dans la liste, choisis ${r.nom} 👆` : ""; return; } }
  }
  await partager(d.blob, d.nom, false);
  await copie;
  if (r.pkg) {
    msg.textContent = `⬇️ Vidéo enregistrée et légende copiée. J'ouvre ${r.nom} : appuie sur « + » et choisis la vidéo dans ta galerie.`;
    const intent = `intent://#Intent;package=${r.pkg};S.browser_fallback_url=${encodeURIComponent(r.web)};end`;
    setTimeout(() => { location.href = /Android/i.test(navigator.userAgent) ? intent : r.web; }, 1200);
  } else msg.textContent = "⬇️ Vidéo enregistrée dans ton téléphone et légende copiée.";
}
document.querySelectorAll(".res").forEach((b) => (b.onclick = () => publierSur(b.dataset.r)));
$("#copier").onclick = async () => { $("#pubMsg").className = "msg ok"; $("#pubMsg").textContent = (await copierLegende()) ? "📋 Légende copiée !" : "Sélectionne la légende et copie-la."; };
$("#telecharger").onclick = async () => { if (etat.dernier) { $("#pubMsg").className = "msg ok"; $("#pubMsg").textContent = await partager(etat.dernier.blob, etat.dernier.nom, false); } };

// ---------- serveur
class Quota extends Error {}
async function appel(chemin, donnees, type) {
  const r = await fetch(chemin, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(donnees)});
  if (r.status === 429) { let m = "quota"; try { m = (await r.json()).erreur || m; } catch (e) {} throw new Quota(m); }
  if (!r.ok) { let m = r.status; try { m = (await r.json()).erreur; } catch (e) {} throw new Error(m); }
  return type === "json" ? r.json() : r.blob();
}

// ---------- progression
let debut = 0, pctAff = 0;
function progres(p, texte) {
  pctAff = Math.max(pctAff, p);
  $("#progres").classList.remove("cache");
  $("#rond").style.setProperty("--p", pctAff.toFixed(0));
  $("#rond").classList.toggle("tourne", pctAff < 100);
  $("#pct").textContent = pctAff.toFixed(0) + "%";
  $("#jauge").style.width = pctAff + "%";
  if (texte) $("#etapeTxt").textContent = texte;
  const ec = (performance.now() - debut) / 1000;
  const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  let reste = "calcul du temps restant…";
  if (pctAff >= 100) reste = "Terminé ✅";
  else if (pctAff > 8 && ec > 10) reste = `reste environ ${Math.max(1, Math.round((ec * (100 - pctAff)) / pctAff / 60))} min`;
  $("#temps").textContent = `⏱️ ${mm(ec)} écoulé · ${reste}`;
}
function journal(t) { $("#journal").textContent += t + "\n"; }

// ---------- scénario
const MOTS_FR = new Set("le la les de des et un une est pour avec dans du sa son qui".split(" "));
const MOTS_EN = new Set("the and of to is for with his her every this that are their".split(" "));
function enFrancais(t) {
  const m = t.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœ']+/g) || [];
  return m.filter((x) => MOTS_FR.has(x)).length > m.filter((x) => MOTS_EN.has(x)).length;
}
function extraire(t) {
  t = t.replace(/```(json)?/g, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { const o = JSON.parse(t.slice(a, b + 1)); if (Array.isArray(o.scenes)) return o; } catch (e) {} }
  const c = t.indexOf("["), d = t.lastIndexOf("]");
  return {personnages: "", scenes: JSON.parse(t.slice(c, d + 1))};
}
async function ecrireScenario(idee, n, secondes) {
  const mots = Math.max(14, Math.round((secondes / n) * 2.7));
  const consigne = `Idée de la vidéo : « ${idee} ».
Écris une VRAIE petite histoire en exactement ${n} scènes qui se suivent logiquement :
- scène 1 : on présente le personnage principal et l'endroit ;
- scènes du milieu : un problème arrive, puis le personnage agit (chaque scène est la suite directe de la précédente) ;
- dernière scène : la fin, avec une petite morale ou une conclusion claire.
Commence la scène 1 directement par le personnage ou par une question qui accroche (JAMAIS par « D'abord »). Ensuite, utilise des mots de liaison variés (Puis, Soudain, Alors, Finalement…) et garde les MÊMES personnages et les mêmes noms du début à la fin.
Donne :
- "titre" : un titre court et accrocheur EN FRANÇAIS (3 à 6 mots) ;
- "affiche" : EN ANGLAIS, une image d'affiche de film qui résume toute l'histoire (personnages principaux ensemble, lieu, ambiance), sans texte écrit ;
- "legende" : EN FRANÇAIS, une phrase d'accroche pour les réseaux sociaux suivie de 5 hashtags ;
- "personnages" : la description physique EN ANGLAIS du ou des personnages principaux (âge, cheveux, vêtements, couleurs), toujours la même ;
- "scenes" : une liste de scènes avec pour chacune :
   "texte" : ce que dit la voix off, EN FRANÇAIS simple, environ ${mots} mots (entre ${mots - 4} et ${mots + 5}) ;
   "image" : ce qu'on voit EN ANGLAIS (action, lieu, émotion), sans texte écrit.
Réponds seulement en JSON, par exemple :
{"titre": "Léo, le garçon qui volait", "affiche": "Leo smiling and flying above his village with birds around him, golden sunset sky", "legende": "Et si un rêve pouvait vraiment s'envoler ? ✨ #histoire #conte #animation #enfants #reve", "personnages": "Leo, a 7 year old boy with curly brown hair, orange t-shirt and blue jeans", "scenes": [{"texte": "Voici Léo, un petit garçon curieux qui rêve chaque nuit de voler comme les oiseaux au-dessus de son village.", "image": "Leo looking dreamily at birds flying over his small village at sunset"}]}`;
  const systeme = "Tu es un scénariste français de vidéos courtes. Tu écris TOUJOURS les textes en français. Tu réponds uniquement en JSON valide.";
  for (let essai = 0; essai < 3; essai++) {
    try {
      const r = await appel("/api/scenario", {systeme, consigne}, "json");
      const o = extraire(r.texte);
      const sc = o.scenes.filter((s) => s && s.texte && s.image);
      if (sc.length >= n && sc.slice(0, n).every((s) => enFrancais(s.texte))) {
        const p = String(o.personnages || "").trim();
        sc.forEach((s) => { s.texte = String(s.texte).replace(/^\s*(d'|d’)abord\s*,?\s*/i, "").replace(/^./, (c) => c.toUpperCase()); });
        const res = sc.slice(0, n).map((s) => ({texte: s.texte, image: p ? `${p}. ${s.image}` : s.image}));
        res.titre = String(o.titre || "").trim().slice(0, 60);
        res.affiche = (p ? p + ". " : "") + String(o.affiche || sc[0].image);
        res.legende = String(o.legende || "").trim().slice(0, 400);
        return res;
      }
      journal("(scénario pas en français ou incomplet, je recommence)");
    } catch (e) { if (e instanceof Quota) throw e; journal("(scénario : essai raté : " + e.message + ")"); }
  }
  const ph = idee.split(/(?<=[.!?])\s+/).filter(Boolean);
  while (ph.length < n) ph.push(idee);
  const res = ph.slice(0, n).map((t) => ({texte: t, image: idee}));
  res.titre = ""; res.affiche = idee; res.legende = "";
  return res;
}

// enlève les silences au début et à la fin de la voix
function rogner(ac, buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, seuil = 0.012;
  let a = 0, b = d.length - 1;
  while (a < d.length && Math.abs(d[a]) < seuil) a++;
  while (b > a && Math.abs(d[b]) < seuil) b--;
  a = Math.max(0, a - Math.round(sr * 0.04)); b = Math.min(d.length - 1, b + Math.round(sr * 0.08));
  if (b - a < sr * 0.3) return buf;
  const n = ac.createBuffer(buf.numberOfChannels, b - a + 1, sr);
  for (let c = 0; c < buf.numberOfChannels; c++) n.copyToChannel(buf.getChannelData(c).subarray(a, b + 1), c);
  return n;
}

// ---------- médias
function chargerImage(blob) {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(blob); });
}
function imageSecours(i) {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 1024, 1024);
  g.addColorStop(0, `hsl(${(i * 70) % 360},70%,45%)`); g.addColorStop(1, `hsl(${(i * 70 + 140) % 360},70%,25%)`);
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); return c;
}

// ---------- montage dans le navigateur
const MOUVEMENTS = ["zoom_avant", "gauche_droite", "zoom_arriere", "bas_haut", "droite_gauche"];
const lisse = (x) => x * x * (3 - 2 * x);
function morceaux(t, n) { const m = t.split(/\s+/).filter(Boolean); const r = []; for (let i = 0; i < m.length; i += n) r.push(m.slice(i, i + n).join(" ")); return r.length ? r : [""]; }
function choisirFormat() {
  const l = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return l.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
}
const INTRO = 1.6;
function fabriquerDessin(cv, scenes, W, H, titre, mini, couverture) {
  const x = cv.getContext("2d");
  const C = couverture ? INTRO : 0;
  let t0 = C;
  scenes.forEach((s) => { s.d = s.audio ? s.audio.duration + 0.25 : mini; s.t0 = t0; t0 += s.d; });
  const total = t0;
  // calques fixes
  const vign = document.createElement("canvas"); vign.width = W; vign.height = H;
  const vx = vign.getContext("2d"); const vg = vx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)"); vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
  const parts = Array.from({length: 40}, () => ({x: Math.random() * W, y: Math.random() * H, v: 0.3 + Math.random() * 1.3, r: 1 + Math.random() * 3, ph: Math.random() * 6.28}));
  const texteContour = (t, cx, cy, taille, coul) => {
    let tl = taille; x.font = `${tl}px Anton, Impact, sans-serif`;
    while (x.measureText(t).width > W * 0.9 && tl > 20) { tl -= 4; x.font = `${tl}px Anton, Impact, sans-serif`; }
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    x.lineWidth = tl * 0.16; x.strokeStyle = "#000"; x.strokeText(t, cx, cy); x.fillStyle = coul; x.fillText(t, cx, cy);
  };
  const dessiner = (t) => {
    let k = scenes.findIndex((s) => t < s.t0 + s.d); if (k < 0) k = scenes.length - 1;
    const s = scenes[k]; const loc = Math.max(0, t - s.t0); const u = Math.min(1, loc / s.d);
    const img = s.img; const iw = img.width, ih = img.height;
    const base = Math.max(W / iw, H / ih);
    const mvt = MOUVEMENTS[k % MOUVEMENTS.length]; const e = lisse(u);
    let z = 1.08, dx = 0, dy = 0;
    if (mvt === "zoom_avant") z = 1.02 + 0.14 * e; if (mvt === "zoom_arriere") z = 1.16 - 0.14 * e;
    if (mvt === "gauche_droite") dx = -0.5 + e; if (mvt === "droite_gauche") dx = 0.5 - e; if (mvt === "bas_haut") dy = 0.5 - e;
    if (k > 0 && loc < 0.4) z *= 1 + 0.12 * (1 - lisse(loc / 0.4));
    const sw = iw * base * z, sh = ih * base * z;
    const ox = (W - sw) / 2 + dx * (sw - W) * 0.9, oy = (H - sh) / 2 + dy * (sh - H) * 0.9;
    x.filter = "contrast(1.08) saturate(1.18)"; x.drawImage(img, ox, oy, sw, sh); x.filter = "none";
    // lumière chaude qui glisse
    const lx = W * (0.5 + 0.45 * Math.sin(t / 2.9)), ly = H * (0.5 + 0.45 * Math.cos(t / 3.9));
    const lg = x.createRadialGradient(lx, ly, 0, lx, ly, Math.max(W, H) * 0.5);
    lg.addColorStop(0, "rgba(255,170,90,0.22)"); lg.addColorStop(1, "rgba(255,170,90,0)");
    x.globalCompositeOperation = "screen"; x.fillStyle = lg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over";
    x.drawImage(vign, 0, 0);
    // particules
    parts.forEach((p) => {
      const py = (((p.y - t * 30 * p.v) % H) + H) % H, px = p.x + 12 * Math.sin(t + p.ph);
      const a = 0.45 + 0.45 * Math.sin(t * 3 + p.ph);
      x.fillStyle = `rgba(255,230,180,${a * 0.25})`; x.beginPath(); x.arc(px, py, p.r * 2.4, 0, 6.29); x.fill();
      x.fillStyle = `rgba(255,245,215,${a})`; x.beginPath(); x.arc(px, py, p.r, 0, 6.29); x.fill();
    });
    // flash de transition, ouverture et fermeture au noir
    if (k > 0 && loc < 0.2) { x.fillStyle = `rgba(255,255,255,${0.85 * (1 - loc / 0.2)})`; x.fillRect(0, 0, W, H); }
    if (t > total - 0.4) { x.fillStyle = `rgba(0,0,0,${Math.min(1, (t - total + 0.4) / 0.4)})`; x.fillRect(0, 0, W, H); }
    if (!C && titre && t > 0.3 && t < 3) texteContour(titre.toUpperCase(), W / 2, H * 0.17, W * 0.105, "#fff");
    // sous-titres 2 mots
    const parle = s.audio ? s.audio.duration : s.d - 0.4;
    if (loc < parle) {
      const b = morceaux(s.texte.toUpperCase(), 2);
      const poids = []; let c = 0; b.forEach((m) => { c += m.length + 2; poids.push(c); });
      const r = (loc / parle) * c; let i = poids.findIndex((p) => r < p); if (i < 0) i = b.length - 1;
      const debutMot = i === 0 ? 0 : (poids[i - 1] / c) * parle;
      const pop = 1 + 0.28 * Math.max(0, 1 - (loc - debutMot) / 0.17);
      texteContour(b[i], W / 2, H * 0.76, W * 0.085 * pop, i % 2 ? "#FFE14D" : "#fff");
    }
  };
  const lignes = (t, max) => {
    const m = t.split(/\s+/).filter(Boolean); const l = [""];
    m.forEach((w) => { const c = l[l.length - 1]; if ((c + " " + w).trim().length > max && c) l.push(w); else l[l.length - 1] = (c + " " + w).trim(); });
    return l.slice(0, 3);
  };
  const dessinerCouverture = (t) => {
    const img = couverture.img; const iw = img.width, ih = img.height;
    const z = 1.04 + 0.06 * (t / C), base = Math.max(W / iw, H / ih) * z;
    x.filter = "contrast(1.1) saturate(1.22)"; x.drawImage(img, (W - iw * base) / 2, (H - ih * base) / 2, iw * base, ih * base); x.filter = "none";
    x.drawImage(vign, 0, 0);
    const bas = x.createLinearGradient(0, H * 0.45, 0, H);
    bas.addColorStop(0, "rgba(0,0,0,0)"); bas.addColorStop(1, "rgba(0,0,0,0.78)"); x.fillStyle = bas; x.fillRect(0, H * 0.45, W, H * 0.55);
    const T = (couverture.titre || titre || "").toUpperCase();
    if (T) {
      const ls = lignes(T, W > H ? 22 : 14); const taille = W * (W > H ? 0.07 : 0.115);
      const y0 = H * 0.8 - (ls.length - 1) * taille * 0.55;
      const pop = 1 + 0.12 * Math.max(0, 1 - t / 0.35);
      ls.forEach((l, i) => texteContour(l, W / 2, y0 + i * taille * 1.08, taille * pop, i % 2 ? "#fff" : "#FFE14D"));
    }
    if (couverture.logo) { const lw = W * 0.09; x.globalAlpha = 0.95; x.drawImage(couverture.logo, W * 0.04, H * 0.03, lw, lw); x.globalAlpha = 1; }
    if (t > C - 0.15) { x.fillStyle = `rgba(255,255,255,${0.85 * (t - C + 0.15) / 0.15})`; x.fillRect(0, 0, W, H); }
  };
  const dessinerTout = (t) => { if (C && t < C) dessinerCouverture(t); else dessiner(t); };
  return {dessiner: dessinerTout, total};
}

// montage rapide (WebCodecs) : image par image, ne dépend pas de l'écran ni du son en direct
async function choisirCodecs(W, H) {
  if (!window.VideoEncoder || !window.VideoFrame || !window.Mp4Muxer) return null;
  const vids = [["avc", "avc1.4d401f"], ["avc", "avc1.42e01f"], ["avc", "avc1.640028"], ["vp9", "vp09.00.31.08"], ["av1", "av01.0.05M.08"]];
  let v = null;
  for (const [k, c] of vids) {
    const cfg = {codec: c, width: W, height: H, bitrate: 3500000, framerate: 30};
    if (k === "avc") cfg.avc = {format: "avc"};
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) { v = {k, cfg}; break; } } catch (e) {}
  }
  if (!v) return null;
  let a = null;
  if (window.AudioEncoder && window.AudioData) {
    for (const [k, c] of [["aac", "mp4a.40.2"], ["opus", "opus"]]) {
      const cfg = {codec: c, sampleRate: 48000, numberOfChannels: 1, bitrate: 96000};
      try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) { a = {k, cfg}; break; } } catch (e) {}
    }
  }
  return {v, a};
}
async function monterRapide(scenes, W, H, titre, mini, couverture, codecs) {
  const cv = $("#canvas"); cv.width = W; cv.height = H;
  try { await document.fonts.load("80px Anton"); } catch (e) {}
  const {dessiner, total} = fabriquerDessin(cv, scenes, W, H, titre, mini, couverture);
  const FPS = 30, SR = 48000, fin = total + 0.3;
  const avecSon = codecs.a && (scenes.some((s) => s.audio) || scenes.fond);
  const muxer = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.ArrayBufferTarget(),
    video: {codec: codecs.v.k, width: W, height: H, frameRate: FPS},
    audio: avecSon ? {codec: codecs.a.k, numberOfChannels: 1, sampleRate: SR} : undefined,
    fastStart: "in-memory", firstTimestampBehavior: "offset"
  });
  let erreur = null;
  const ve = new VideoEncoder({output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (erreur = e)});
  ve.configure(codecs.v.cfg);
  const n = Math.ceil(fin * FPS);
  for (let i = 0; i < n; i++) {
    if (erreur) throw erreur;
    dessiner(i / FPS);
    const f = new VideoFrame(cv, {timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS)});
    ve.encode(f, {keyFrame: i % 60 === 0}); f.close();
    while (ve.encodeQueueSize > 6) await new Promise((ok) => setTimeout(ok, 5));
    if (i % 15 === 0) { progres(70 + 27 * (i / n), "Montage et effets de la vidéo"); await new Promise((ok) => setTimeout(ok, 0)); }
  }
  await ve.flush(); ve.close();
  if (avecSon) {
    progres(97, "Ajout de la voix");
    const oac = new OfflineAudioContext(1, Math.ceil(fin * SR), SR);
    scenes.forEach((s) => { if (s.audio) { const src = oac.createBufferSource(); src.buffer = s.audio; src.connect(oac.destination); src.start(s.t0); } });
    if (scenes.fond) ajouterFond(oac, oac.destination, scenes.fond, 0, fin, scenes.some((s) => s.audio));
    const mix = (await oac.startRendering()).getChannelData(0);
    const ae = new AudioEncoder({output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => (erreur = e)});
    ae.configure(codecs.a.cfg);
    const pas = 4800;
    for (let o = 0; o < mix.length; o += pas) {
      const bout = mix.slice(o, Math.min(mix.length, o + pas));
      const ad = new AudioData({format: "f32-planar", sampleRate: SR, numberOfFrames: bout.length, numberOfChannels: 1, timestamp: Math.round((o * 1e6) / SR), data: bout});
      ae.encode(ad); ad.close();
    }
    await ae.flush(); ae.close();
    if (erreur) throw erreur;
  }
  muxer.finalize();
  return new Blob([muxer.target.buffer], {type: "video/mp4"});
}

// musique de fond : en boucle, douce sous la voix, fondu à la fin
function ajouterFond(ctx, sortie, buf, debut, duree, avecVoix) {
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const g = ctx.createGain(); const v = avecVoix ? 0.16 : 0.7;
  g.gain.setValueAtTime(0, debut); g.gain.linearRampToValueAtTime(v, debut + 0.8);
  g.gain.setValueAtTime(v, debut + Math.max(0.9, duree - 1.2)); g.gain.linearRampToValueAtTime(0, debut + duree);
  src.connect(g); g.connect(sortie); src.start(debut); src.stop(debut + duree);
}

// montage en direct (secours si WebCodecs absent)
async function monterDirect(scenes, W, H, titre, mini, couverture) {
  const cv = $("#canvas"); cv.width = W; cv.height = H;
  try { await document.fonts.load("80px Anton"); } catch (e) {}
  const {dessiner, total} = fabriquerDessin(cv, scenes, W, H, titre, mini, couverture);
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  await ac.resume();
  const dest = ac.createMediaStreamDestination();
  const flux = cv.captureStream(30);
  const pistes = [...flux.getVideoTracks(), ...dest.stream.getAudioTracks()];
  const mime = choisirFormat();
  const rec = new MediaRecorder(new MediaStream(pistes), mime ? {mimeType: mime, videoBitsPerSecond: 3500000} : {});
  const bouts = [];
  rec.ondataavailable = (e) => e.data.size && bouts.push(e.data);
  const fini = new Promise((ok) => (rec.onstop = ok));
  const depart = ac.currentTime + 0.25;
  scenes.forEach((s) => { if (s.audio) { const src = ac.createBufferSource(); src.buffer = s.audio; src.connect(dest); src.start(depart + s.t0); } });
  if (scenes.fond) ajouterFond(ac, dest, scenes.fond, depart, total + 0.3, scenes.some((s) => s.audio));
  rec.start(500);
  const reveil = () => { if (ac.state !== "running") ac.resume().catch(() => {}); };
  document.addEventListener("visibilitychange", reveil); const garde = setInterval(reveil, 1000);
  await new Promise((ok) => {
    const tick = () => {
      const t = ac.currentTime - depart;
      if (t >= total + 0.3) { ok(); return; }
      dessiner(Math.max(0, t));
      progres(70 + 29 * Math.min(1, Math.max(0, t) / total), "Montage et effets de la vidéo");
      if (document.hidden) setTimeout(tick, 33); else requestAnimationFrame(tick);
    };
    tick();
  });
  clearInterval(garde); document.removeEventListener("visibilitychange", reveil);
  rec.stop(); await fini; ac.close();
  return new Blob(bouts, {type: (mime || "video/webm").split(";")[0]});
}

async function monter(scenes, W, H, titre, mini, couverture) {
  const codecs = await choisirCodecs(W, H);
  if (codecs) {
    try { return await monterRapide(scenes, W, H, titre, mini, couverture, codecs); }
    catch (e) { journal("(montage rapide impossible : " + e.message + ", montage en direct)"); }
  }
  journal("Montage en direct : garde l'appli ouverte et l'écran allumé.");
  return monterDirect(scenes, W, H, titre, mini, couverture);
}

// ---------- création complète
async function generer() {
  if (etat.occupe) return;
  const idee = $("#idee").value.trim();
  if (idee.length < 5) { $("#idee").focus(); $("#idee").placeholder = "Écris d'abord ton idée de vidéo ✍️"; return; }
  if (videosDuJour() >= LIMITE_JOUR) { majReste(); $("#reste").scrollIntoView({behavior: "smooth", block: "center"}); return; }
  etat.occupe = true; $("#generer").disabled = true;
  $("#journal").textContent = ""; $("#resultat").classList.add("cache"); $("#pubMsg").textContent = "";
  debut = performance.now(); pctAff = 0;
  const minuteur = setInterval(() => progres(pctAff), 1000);
  let wake = null; try { wake = await navigator.wakeLock.request("screen"); } catch (e) {}
  try {
    const duree = +etat.duree, n = Math.max(2, Math.floor(duree / 8));
    const vertical = etat.format === "v";
    const W = vertical ? 720 : 1280, H = vertical ? 1280 : 720;
    const style = STYLES.find((s) => s.cle === etat.style);
    progres(3, "Écriture du scénario par l'IA"); journal("Écriture du scénario par l'IA…");
    const scenes = await ecrireScenario(idee, n, duree);
    compterVideo();
    scenes.forEach((s, i) => journal(`Scène ${i + 1} : ${s.texte}`));
    progres(15, "Scénario écrit");
    const graine = Math.floor(Math.random() * 1e6);
    const cadre = vertical ? ", vertical portrait composition, subject centered" : ", wide cinematic composition";
    const titre = $("#titre").value.trim() || scenes.titre || "";
    let couverture = null;
    progres(16, "Création de l'image de couverture"); journal("Image de couverture…");
    try {
      const img = await chargerImage(await appel("/api/image", {prompt: `${scenes.affiche}, epic movie poster key art, dramatic beautiful lighting, ${style.prompt}, ${QUALITE}${cadre}`, graine: graine + 99}));
      couverture = {img, titre, logo: document.querySelector("#entete .logo img")};
    } catch (e) { if (e instanceof Quota) throw e; journal("(couverture ratée : " + e.message + ")"); }
    for (let i = 0; i < n; i++) {
      progres(18 + (52 * i) / n, `Dessin de l'image ${i + 1}/${n}`); journal(`Image ${i + 1}/${n}…`);
      const s = scenes[i];
      try { s.img = await chargerImage(await appel("/api/image", {prompt: `${s.image}, ${style.prompt}, ${QUALITE}${cadre}`, graine: graine + i})); }
      catch (e) { if (e instanceof Quota) throw e; journal("(image ratée : " + e.message + ")"); s.img = imageSecours(i); }
      if ($("#voix").checked) {
        try {
          const mp3 = await appel("/api/voix", {texte: s.texte});
          const tmp = new (window.AudioContext || window.webkitAudioContext)();
          s.audio = rogner(tmp, await tmp.decodeAudioData(await mp3.arrayBuffer())); tmp.close();
        } catch (e) { journal("(voix indisponible : " + e.message + ")"); }
      }
    }
    progres(70, "Montage de la vidéo"); journal("Montage de la vidéo… (garde l'écran allumé)");
    scenes.fond = await musiqueFond();
    if (scenes.fond) journal("Musique de fond ajoutée 🎵");
    const blob = await monter(scenes, W, H, titre, Math.max(4, duree / n), couverture);
    const nom = ((titre || idee).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40).replace(/^_|_$/g, "") || "video");
    const legende = scenes.legende || ((titre ? titre + " ✨ " : "") + "#animation #histoire #ia #animestudioai");
    etat.dernier = {blob, nom, legende};
    $("#legende").value = legende;
    await sauver({id: Date.now(), user: etat.user, nom, blob});
    $("#video").src = URL.createObjectURL(blob); $("#resultat").classList.remove("cache");
    progres(100, "Vidéo prête !"); journal("✅ Vidéo prête !");
    majCompteur();
  } catch (e) {
    if (e instanceof Quota && e.message === "limite") { progres(pctAff, "Tu as utilisé tes vidéos gratuites du jour : reviens demain 🙂"); journal("Limite du jour atteinte pour toi."); let q = JSON.parse(localStorage.getItem("as_quota") || "{}"); if (q.jour !== jourCle()) q = {jour: jourCle()}; q[etat.user] = LIMITE_JOUR; localStorage.setItem("as_quota", JSON.stringify(q)); majReste(); }
    else if (e instanceof Quota) { progres(pctAff, "Les vidéos gratuites du jour sont épuisées : reviens demain 🙂"); journal("Limite gratuite du jour atteinte."); }
    else { progres(pctAff, "La vidéo n'a pas pu être faite 😕 (voir les détails)"); journal("❌ Erreur : " + e.message); }
    $("#rond").classList.remove("tourne");
  } finally {
    clearInterval(minuteur); etat.occupe = false; $("#generer").disabled = false;
    if (wake) wake.release().catch(() => {});
  }
}
$("#generer").onclick = generer;

// ---------- dicter à la voix (tous les boutons micro)
function dicter(b, cible) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, base = "";
  const remettre = () => { rec = null; b.classList.remove("ecoute"); b.innerHTML = ic("mic"); };
  b.onclick = () => {
    const zone = $(cible);
    if (!SR) { zone.placeholder = "La dictée marche avec Chrome sur Android."; return; }
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = "fr-FR"; rec.interimResults = true; rec.continuous = true;
    base = zone.value.trim(); b.classList.add("ecoute"); b.innerHTML = ic("square");
    rec.onresult = (e) => {
      let t = ""; for (let k = 0; k < e.results.length; k++) t += e.results[k][0].transcript;
      t = t.trim(); if (t) t = t[0].toUpperCase() + t.slice(1);
      zone.value = (base ? base + (cible === "#muParoles" ? "\n" : " ") : "") + t;
    };
    rec.onerror = (e) => { if (e.error === "not-allowed") zone.placeholder = "Autorise le micro pour parler."; };
    rec.onend = remettre;
    try { rec.start(); } catch (e) { remettre(); }
  };
}
dicter($("#micro"), "#idee");
document.querySelectorAll(".micro2").forEach((b) => dicter(b, b.dataset.cible));

// ---------- studio audio
const VOIX_AU = [
  {cle: "gratuite", nom: "Voix gratuite"}, {cle: "melo", nom: "Voix gratuite 2"},
  {cle: "rachel", nom: "⭐ Rachel (femme)"}, {cle: "adam", nom: "⭐ Adam (homme grave)"},
  {cle: "charlotte", nom: "⭐ Charlotte (douce)"}, {cle: "daniel", nom: "⭐ Daniel (conteur)"}, {cle: "lily", nom: "⭐ Lily (jeune)"}
];
const IDEES_MU = ["Gospel joyeux avec chorale et piano", "Rap motivant, beat puissant", "Afrobeat dansant et ensoleillé", "Berceuse douce au piano", "Musique épique de film, orchestre", "Lo-fi calme pour étudier"];
let voixAu = "gratuite";
puces("#auVoix", VOIX_AU, voixAu, (v) => (voixAu = v));
$("#muIdees").innerHTML = IDEES_MU.map((t) => `<button type="button" class="puce">${t}</button>`).join("");
$("#muIdees").querySelectorAll("button").forEach((b) => (b.onclick = () => { $("#muStyle").value = b.textContent; }));
$("#muInstru").onchange = () => $("#muBlocParoles").classList.toggle("cache", $("#muInstru").checked);
async function sauverSon(s) { const db = await base(); return new Promise((ok) => { const t = db.transaction("sons", "readwrite"); t.objectStore("sons").put(s); t.oncomplete = ok; }); }
async function listerSons() { const db = await base(); return new Promise((ok) => { const r = db.transaction("sons").objectStore("sons").getAll(); r.onsuccess = () => ok(r.result.filter((v) => v.user === etat.user).sort((x, y) => y.id - x.id)); }); }
async function supprimerSon(id) { const db = await base(); return new Promise((ok) => { const t = db.transaction("sons", "readwrite"); t.objectStore("sons").delete(id); t.oncomplete = ok; }); }
function telechargerSon(blob, nom) { const l = document.createElement("a"); l.href = URL.createObjectURL(blob); l.download = nom + ".mp3"; document.body.appendChild(l); l.click(); l.remove(); }
async function partagerSon(blob, nom) {
  const f = new File([blob], nom + ".mp3", {type: "audio/mpeg"});
  if (navigator.canShare && navigator.canShare({files: [f]})) { try { await navigator.share({files: [f]}); return; } catch (e) { if (e.name === "AbortError") return; } }
  telechargerSon(blob, nom);
}
function nomFichier(t) { return (t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30).replace(/^_|_$/g, "") || "son"); }
function montrerResultat(zone, blob, nom) {
  const z = $(zone); z.classList.remove("cache");
  z.querySelector("audio").src = URL.createObjectURL(blob);
  z.querySelector(".telAudio").onclick = () => telechargerSon(blob, nom);
  z.querySelector(".partAudio").onclick = () => partagerSon(blob, nom);
}
function erreurAudio(e) {
  if (e instanceof Quota && e.message === "limite") return "Tu as atteint la limite du jour pour cette fonction. Reviens demain 🙂";
  if (e instanceof Quota) return "Les créations gratuites du jour sont épuisées. Reviens demain 🙂";
  if (e.message === "payant") return "Cette fonction Premium n'est pas encore activée sur le serveur.";
  return "Ça n'a pas marché : " + e.message;
}
async function appelAudio(chemin, donnees) {
  const r = await fetch(chemin, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(donnees)});
  if (r.status === 429) { let m = "quota"; try { m = (await r.json()).erreur || m; } catch (e) {} throw new Quota(m); }
  if (!r.ok) { let m = String(r.status); try { m = (await r.json()).erreur || m; } catch (e) {} throw new Error(m); }
  return r.blob();
}
$("#auVoixBtn").onclick = async () => {
  const t = $("#auTexte").value.trim(), msg = $("#auVoixMsg"), b = $("#auVoixBtn");
  if (t.length < 2) { $("#auTexte").focus(); return; }
  b.disabled = true; msg.className = "msg"; msg.textContent = "Création de la voix…";
  try {
    const blob = await appelAudio("/api/audio/voix", {texte: t, voix: voixAu});
    const nom = "voix_" + nomFichier(t);
    montrerResultat("#auVoixRes", blob, nom);
    await sauverSon({id: Date.now(), user: etat.user, type: "voix", nom, titre: t.slice(0, 60), blob});
    msg.className = "msg ok"; msg.textContent = "Voix prête !"; afficherSons();
  } catch (e) { msg.className = "msg erreur"; msg.textContent = erreurAudio(e); }
  b.disabled = false;
};
$("#muBtn").onclick = async () => {
  const style = $("#muStyle").value.trim(), msg = $("#muMsg"), b = $("#muBtn");
  if (style.length < 3) { $("#muStyle").focus(); return; }
  b.disabled = true; msg.className = "msg"; msg.textContent = "Composition en cours… (1 à 2 minutes, garde l'appli ouverte)";
  try {
    const blob = await appelAudio("/api/audio/musique", {style, paroles: $("#muParoles").value.trim(), instrumental: $("#muInstru").checked});
    const nom = "musique_" + nomFichier(style);
    montrerResultat("#muRes", blob, nom);
    const son = {id: Date.now(), user: etat.user, type: "musique", nom, titre: style.slice(0, 60), blob};
    await sauverSon(son); etat.dernierSon = son;
    msg.className = "msg ok"; msg.textContent = "Musique prête !"; afficherSons(); listerMusiquesFond();
  } catch (e) { msg.className = "msg erreur"; msg.textContent = erreurAudio(e); }
  b.disabled = false;
};
$("#muFond").onclick = () => { if (etat.dernierSon) { choisirFond(etat.dernierSon.id); $("#muMsg").className = "msg ok"; $("#muMsg").textContent = "Cette musique sera mise en fond de tes prochaines vidéos."; } };
async function afficherSons() {
  const l = await listerSons(), z = $("#mesSons");
  if (!l.length) { z.innerHTML = '<div class="vide">Tes voix et musiques apparaîtront ici.</div>'; return; }
  z.innerHTML = "";
  l.forEach((s) => {
    const d = document.createElement("div"); d.className = "son";
    d.innerHTML = `<b>${s.type === "musique" ? ic("music") : ic("mic")} ${s.titre.replace(/</g, "&lt;")}</b><audio controls src="${URL.createObjectURL(s.blob)}"></audio>
      <div class="rangee"><button class="btn" title="Télécharger">${ic("download")}</button><button class="btn" title="Partager">${ic("share-2")}</button>${s.type === "musique" ? `<button class="btn" title="Musique de fond">${ic("clapperboard")}</button>` : ""}<button class="btn" title="Supprimer">${ic("trash-2")}</button></div>`;
    const bs = d.querySelectorAll("button");
    bs[0].onclick = () => telechargerSon(s.blob, s.nom);
    bs[1].onclick = () => partagerSon(s.blob, s.nom);
    if (s.type === "musique") bs[2].onclick = () => { choisirFond(s.id); bs[2].classList.add("deg"); };
    bs[bs.length - 1].onclick = async () => { if (confirm("Supprimer ce son ?")) { await supprimerSon(s.id); afficherSons(); listerMusiquesFond(); } };
    z.appendChild(d);
  });
}
// musique de fond des vidéos
function choisirFond(id) { localStorage.setItem("as_fond_" + etat.user, String(id || "")); listerMusiquesFond(); }
async function listerMusiquesFond() {
  if (!etat.user) return;
  const l = (await listerSons()).filter((s) => s.type === "musique");
  const choix = localStorage.getItem("as_fond_" + etat.user) || "";
  $("#fondMusique").innerHTML = '<option value="">Aucune</option>' + l.map((s) => `<option value="${s.id}" ${String(s.id) === choix ? "selected" : ""}>${s.titre.replace(/</g, "&lt;")}</option>`).join("");
}
$("#fondMusique").onchange = () => choisirFond($("#fondMusique").value);
async function musiqueFond() {
  const id = $("#fondMusique").value; if (!id) return null;
  const s = (await listerSons()).find((x) => String(x.id) === id); if (!s) return null;
  const tmp = new (window.AudioContext || window.webkitAudioContext)();
  try { return await tmp.decodeAudioData(await s.blob.arrayBuffer()); } catch (e) { return null; } finally { tmp.close(); }
}

// ---------- démarrage
setTimeout(() => {
  const u = localStorage.getItem("as_user");
  if (u && comptes()[u]) entrer(u); else montrer("connexion");
}, 300);
