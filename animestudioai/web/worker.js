// Anime Studio AI - serveur Cloudflare (gratuit)
// Il faut une liaison Workers AI nommee AI.
var PAGE = "https://raw.githubusercontent.com/" +
  "sawadogobarackgeorges-ux/Video_coolab/" +
  "claude/project-thread-19xhd2/" +
  "animestudioai/web/";

var TEXTE = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
  "@cf/meta/llama-3.1-8b-instruct-fp8"
];
var IMAGE = "@cf/black-forest-labs/flux-1-schnell";
var VOIX = "@cf/myshell-ai/melotts";

var SUJET = "a cute little fox explorer with a " +
  "backpack smiling in a magical forest, ";
var APERCUS = {
  "3d": SUJET + "3D animated movie still, " +
    "Pixar style, glossy, cinematic light",
  "cartoon": SUJET + "flat 2D cartoon, bold " +
    "black outlines, bright colors",
  "anime": SUJET + "anime style, cel " +
    "shading, studio anime film still",
  "reel": "a young red fox in a misty forest " +
    "at golden hour, wildlife photo",
  "aquarelle": SUJET + "soft watercolor " +
    "storybook illustration, pastel"
};

function json(o, code) {
  return new Response(JSON.stringify(o), {
    status: code || 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store"
    }
  });
}

function vide(e) {
  var m = String(e && e.message || e);
  var q = /neuron|quota|limit|429|exceed/i;
  if (q.test(m)) {
    return json({ erreur: "quota" }, 429);
  }
  return json({ erreur: m.slice(0, 300) }, 500);
}

var MANIF = {
  name: "Anime Studio AI",
  short_name: "AnimeStudio",
  display: "standalone",
  start_url: "/",
  background_color: "#0b0f24",
  theme_color: "#0b0f24",
  icons: [
    { src: "/icone-192.png", sizes: "192x192",
      type: "image/png" },
    { src: "/icone-512.png", sizes: "512x512",
      type: "image/png" }
  ]
};

async function icone(nom) {
  var r = await fetch(PAGE + nom, {
    cf: { cacheTtl: 86400 }
  });
  return new Response(r.body, {
    status: r.status,
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400"
    }
  });
}

async function page() {
  var r = await fetch(PAGE + "index.html?v=" +
    Date.now(), {
    cf: { cacheTtl: 60 }
  });
  var h = await r.text();
  return new Response(h, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-cache"
    }
  });
}

async function scenario(env, d) {
  var msgs = [
    { role: "system", content: d.systeme },
    { role: "user", content: d.consigne }
  ];
  var der = null;
  for (var i = 0; i < TEXTE.length; i++) {
    try {
      var r = await env.AI.run(TEXTE[i], {
        messages: msgs,
        max_tokens: 1800,
        temperature: 0.7
      });
      var t = r.response;
      if (typeof t !== "string") {
        t = JSON.stringify(t);
      }
      return json({ texte: t, modele: TEXTE[i] });
    } catch (e) {
      der = e;
    }
  }
  return vide(der);
}

async function dessin(env, prompt, graine) {
  var p = { prompt: prompt.slice(0, 2000), steps: 6 };
  if (graine) {
    p.seed = graine;
  }
  var r;
  try {
    r = await env.AI.run(IMAGE, p);
  } catch (e) {
    if (!graine) {
      throw e;
    }
    delete p.seed;
    r = await env.AI.run(IMAGE, p);
  }
  var b = Uint8Array.from(atob(r.image),
    function (c) { return c.charCodeAt(0); });
  return b;
}

async function image(env, d) {
  try {
    var b = await dessin(env, d.prompt, d.graine);
    return new Response(b, {
      headers: { "content-type": "image/jpeg" }
    });
  } catch (e) {
    return vide(e);
  }
}

async function apercu(env, req, url) {
  var cache = caches.default;
  var vu = await cache.match(req);
  if (vu) {
    return vu;
  }
  var s = url.searchParams.get("s") || "";
  var p = APERCUS[s];
  if (!p) {
    return json({ erreur: "style" }, 404);
  }
  try {
    var b = await dessin(env, p, 7);
    var rep = new Response(b, {
      headers: {
        "content-type": "image/jpeg",
        "cache-control": "public, max-age=31536000"
      }
    });
    await cache.put(req, rep.clone());
    return rep;
  } catch (e) {
    return vide(e);
  }
}

async function voixGoogle(texte) {
  var morceaux = texte.match(/.{1,180}(\s|$)/g) || [];
  var parts = [];
  for (var i = 0; i < morceaux.length; i++) {
    var u = "https://translate.google.com/" +
      "translate_tts?ie=UTF-8&tl=fr" +
      "&client=tw-ob&q=" +
      encodeURIComponent(morceaux[i].trim());
    var r = await fetch(u, {
      headers: { "user-agent": "Mozilla/5.0" }
    });
    var ty = r.headers.get("content-type") || "";
    if (!r.ok || ty.indexOf("audio") < 0) {
      throw new Error("voix " + r.status);
    }
    parts.push(new Uint8Array(await r.arrayBuffer()));
  }
  var n = 0;
  parts.forEach(function (p) { n += p.length; });
  var tout = new Uint8Array(n);
  var o = 0;
  parts.forEach(function (p) {
    tout.set(p, o);
    o += p.length;
  });
  return tout;
}

async function voix(env, d) {
  var t = String(d.texte || "").slice(0, 900);
  try {
    var b = await voixGoogle(t);
    return new Response(b, {
      headers: { "content-type": "audio/mpeg" }
    });
  } catch (e) {
    try {
      var r = await env.AI.run(VOIX, {
        prompt: t, lang: "fr"
      });
      var a = r && r.audio ? r.audio : r;
      if (!a || a.constructor === Object) {
        throw new Error("voix vide");
      }
      if (typeof a === "string") {
        a = Uint8Array.from(atob(a),
          function (c) { return c.charCodeAt(0); });
      }
      return new Response(a, {
        headers: { "content-type": "audio/mpeg" }
      });
    } catch (e2) {
      return vide(e2);
    }
  }
}

// ---------- studio audio
var EL_VOIX = "elevenlabs/eleven-multilingual-v2";
var MUSIQUE = "minimax/music-2.6";
var VOIX_EL = {
  rachel: "21m00Tcm4TlvDq8ikWAM",
  adam: "pNInz6obpgDQGcFmaJgB",
  charlotte: "XB0fDUnXU5powFXDhCwa",
  daniel: "onwK4e9ZLuTAKqWW03F9",
  lily: "pFZP5JQG7iQjIQuC4Bku"
};
var LIMITE_PREMIUM = 10;
var LIMITE_MUSIQUE = 3;

async function enAudio(r) {
  var res = r && r.result;
  var a = r && (r.audio || (res && res.audio));
  if (!a && r && typeof r === "object" &&
      r.constructor !== Object) {
    a = r;
  }
  if (!a) {
    throw new Error("audio vide");
  }
  if (typeof a === "string") {
    if (/^https?:/.test(a)) {
      var f = await fetch(a);
      if (!f.ok) {
        throw new Error("audio " + f.status);
      }
      return f.body;
    }
    return Uint8Array.from(atob(a),
      function (c) { return c.charCodeAt(0); });
  }
  return a;
}

function mp3(b) {
  return new Response(b, {
    headers: { "content-type": "audio/mpeg" }
  });
}

function payant(e) {
  var m = String(e && e.message || e);
  var p = /paid|plan|billing|subscri|permission/i;
  if (p.test(m) || / 40[123]/.test(m)) {
    return json({ erreur: "payant" }, 402);
  }
  return vide(e);
}

async function studioVoix(env, req, d) {
  var t = String(d.texte || "").slice(0, 3000);
  if (!t.trim()) {
    return json({ erreur: "texte vide" }, 400);
  }
  var v = String(d.voix || "gratuite");
  if (v === "gratuite") {
    return voix(env, { texte: t });
  }
  if (v === "melo") {
    try {
      var r0 = await env.AI.run(VOIX, {
        prompt: t, lang: "fr"
      });
      return mp3(await enAudio(r0));
    } catch (e0) {
      return vide(e0);
    }
  }
  var id = VOIX_EL[v];
  if (!id) {
    return json({ erreur: "voix" }, 400);
  }
  var lim = await compter(req, "voix",
    LIMITE_PREMIUM);
  if (lim) {
    return lim;
  }
  try {
    var r = await env.AI.run(EL_VOIX, {
      text: t,
      voice_id: id,
      language_code: "fr",
      output_format: "mp3_44100_128"
    });
    return mp3(await enAudio(r));
  } catch (e) {
    return payant(e);
  }
}

async function studioMusique(env, req, d) {
  var style = String(d.style || "").slice(0, 1500);
  if (!style.trim()) {
    return json({ erreur: "style vide" }, 400);
  }
  var lim = await compter(req, "musique",
    LIMITE_MUSIQUE);
  if (lim) {
    return lim;
  }
  var p = {
    prompt: style,
    is_instrumental: !!d.instrumental,
    format: "mp3"
  };
  var paroles = String(d.paroles || "").trim();
  if (!d.instrumental) {
    if (paroles) {
      p.lyrics = paroles.slice(0, 3400);
    } else {
      p.lyrics_optimizer = true;
    }
  }
  try {
    var r = await env.AI.run(MUSIQUE, p);
    return mp3(await enAudio(r));
  } catch (e) {
    return payant(e);
  }
}

// limite par adresse et par jour (essais compris)
var LIMITE_JOUR = 12;

async function compter(req, nom, max) {
  var ip = req.headers.get("cf-connecting-ip") ||
    "inconnu";
  var jour = new Date().toISOString().slice(0, 10);
  var cle = new Request("https://limite.as/" +
    (nom || "video") + "/" + jour + "/" +
    encodeURIComponent(ip));
  var cache = caches.default;
  var vu = await cache.match(cle);
  var n = vu ? parseInt(await vu.text(), 10) : 0;
  if (n >= (max || LIMITE_JOUR)) {
    return json({ erreur: "limite" }, 429);
  }
  await cache.put(cle, new Response(String(n + 1), {
    headers: { "cache-control": "max-age=86400" }
  }));
  return null;
}

export default {
  async fetch(req, env) {
    var url = new URL(req.url);
    var ch = url.pathname;
    if (ch === "/" || ch === "/index.html") {
      return page();
    }
    if (ch === "/manifest.json") {
      return json(MANIF, 200);
    }
    if (ch === "/icone-192.png" ||
        ch === "/icone-512.png") {
      return icone(ch.slice(1));
    }
    if (ch === "/apercu") {
      return apercu(env, req, url);
    }
    if (req.method !== "POST") {
      return new Response("Anime Studio AI", {
        status: 404
      });
    }
    var o = req.headers.get("origin");
    if (o && o !== url.origin) {
      return json({ erreur: "interdit" }, 403);
    }
    var d = await req.json();
    if (ch === "/api/scenario") {
      var lim = await compter(req, "video",
        LIMITE_JOUR);
      if (lim) {
        return lim;
      }
      return scenario(env, d);
    }
    if (ch === "/api/audio/voix") {
      return studioVoix(env, req, d);
    }
    if (ch === "/api/audio/musique") {
      return studioMusique(env, req, d);
    }
    if (ch === "/api/image") {
      return image(env, d);
    }
    if (ch === "/api/voix") {
      return voix(env, d);
    }
    return json({ erreur: "inconnu" }, 404);
  }
};
