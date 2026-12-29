/* Églises près de moi (v5.46). Données : OpenStreetMap (Overpass, Nominatim), licence ODbL.
   La position n'est jamais gardée ni envoyée au serveur de Parolia : elle sert à la recherche, arrondie à 100 m environ. */
const EGL = { carte: null, points: null, rayon: 5000, ici: null };
const CONFESSIONS = { catholic: 'Catholique', roman_catholic: 'Catholique', protestant: 'Protestante', evangelical: 'Évangélique', pentecostal: 'Pentecôtiste', assemblies_of_god: 'Assemblées de Dieu', baptist: 'Baptiste', adventist: 'Adventiste', seventh_day_adventist: 'Adventiste', methodist: 'Méthodiste', lutheran: 'Luthérienne', reformed: 'Réformée', presbyterian: 'Presbytérienne', anglican: 'Anglicane', orthodox: 'Orthodoxe', greek_orthodox: 'Orthodoxe', russian_orthodox: 'Orthodoxe', salvation_army: 'Armée du Salut', mennonite: 'Mennonite' };
const distanceKm = (a, b) => {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
const chargerFichier = (balise, attrs) => new Promise((ok, non) => { const e = Object.assign(document.createElement(balise), attrs); e.onload = ok; e.onerror = () => { e.remove(); non(new Error('reseau')); }; document.head.append(e); });
async function interroger(url, options, ms = 25000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { ...options, signal: c.signal }); if (!r.ok) throw new Error('serveur'); return await r.json(); } finally { clearTimeout(t); }
}
async function eglisesAutour(p, rayon) {
  const [carte, parolia] = await Promise.allSettled([eglisesCarte(p, rayon), eglisesParolia(p, rayon)]);
  if (carte.status === 'rejected' && !(parolia.value || []).length) throw new Error('serveur');
  const ajoutees = parolia.value || [];
  const doublon = e => e.nom && ajoutees.some(x => x.nom.toLowerCase() === e.nom.toLowerCase() && distanceKm(x, e) < .3);
  return [...ajoutees, ...(carte.value || []).filter(e => !doublon(e))].sort((x, y) => x.km - y.km);
}
// Églises ajoutées par les gens dans Parolia, après relecture
async function eglisesParolia(p, rayon) {
  const l = await rpc('eglises_proches', { p_lat: +p.lat.toFixed(3), p_lon: +p.lon.toFixed(3), p_km: rayon / 1000 });
  return l.map(e => ({ lat: e.lat, lon: e.lon, nom: e.nom, conf: e.confession, rue: e.adresse, heures: e.horaires, km: distanceKm(p, e) }));
}
async function eglisesCarte(p, rayon) {
  const a = `(around:${rayon},${p.lat.toFixed(3)},${p.lon.toFixed(3)})`;
  const q = `[out:json][timeout:20];nwr["amenity"="place_of_worship"]["religion"="christian"]${a};out center 150;`;
  let r;
  for (const s of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try { r = await interroger(s, { method: 'POST', body: new URLSearchParams({ data: q }) }); break; } catch (e) {}
  }
  if (!r) throw new Error('serveur');
  return (r.elements || []).map(e => {
    const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    return lat == null ? null : { lat, lon, nom: t.name || '', conf: CONFESSIONS[t.denomination] || '', rue: [t['addr:housenumber'], t['addr:street'], t['addr:city']].filter(Boolean).join(' '), tel: t.phone || t['contact:phone'] || '', km: distanceKm(p, { lat, lon }) };
  }).filter(Boolean);
}
async function chargerCarte() {
  if (!window.L) await Promise.all([chargerFichier('link', { rel: 'stylesheet', href: 'lib/leaflet/leaflet.css?v=1.9.4' }), chargerFichier('script', { src: 'lib/leaflet/leaflet.js?v=1.9.4' })]);
}
async function chercherLieu(q) {
  const r = await interroger(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${langueChoisie()}&q=${encodeURIComponent(q)}`);
  return r.length ? { lat: +r[0].lat, lon: +r[0].lon } : null;
}
const kmTexte = k => k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} m` : `${k.toFixed(k < 10 ? 1 : 0).replace('.', ',')} km`;
function ouvrirEglises() {
  const etatZ = el('p', { class: 'petit eg-etat' }, 'Trouve une église où que tu sois. Ta position n\'est pas gardée.');
  const liste = el('div', { class: 'eg-liste' }), zoneCarte = el('div', { class: 'eg-carte cache', id: 'egCarte' });
  const ville = el('input', { type: 'search', class: 'r-champ', placeholder: 'Ou écris une ville, un quartier', enterkeyhint: 'search' });
  const plus = el('button', { class: 'btn large cache' }, 'Chercher plus loin');
  const fermer = () => { if (EGL.carte) { EGL.carte.remove(); EGL.carte = null; } f.remove(); };
  const moi = el('button', { class: 'btn principal large' }, '📍 Autour de moi');
  const form = el('form', { class: 'eg-ville' }, ville, el('button', { class: 'btn', type: 'submit' }, 'Chercher'));
  const f = el('div', { class: 'eg-page', role: 'dialog', 'aria-label': 'Églises près de moi' },
    el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', 'aria-label': 'Fermer', onclick: fermer }, '‹'), el('h2', {}, 'Églises près de moi')),
    el('div', { class: 'eg-corps' }, moi, form, etatZ, zoneCarte, liste, plus,
      el('button', { class: 'btn large', onclick: () => ajouterEglise() }, '⛪ Ajouter mon église'),
      el('p', { class: 'petit' }, 'Données © les contributeurs d\'OpenStreetMap.')));
  f.fermer = fermer; document.body.append(f);

  const chercher = async (p, rayon = 5000) => {
    EGL.ici = p; EGL.rayon = rayon; moi.disabled = true; plus.classList.add('cache');
    etatZ.textContent = 'Je cherche les églises…'; liste.replaceChildren();
    let l;
    try { l = await eglisesAutour(p, rayon); } catch (e) { etatZ.textContent = navigator.onLine === false ? 'Pas de connexion internet.' : 'La recherche ne répond pas. Réessaie dans une minute.'; moi.disabled = false; return; }
    moi.disabled = false; if (!f.isConnected) return;
    if (!l.length && rayon < 40000) return chercher(p, rayon * 3);
    etatZ.textContent = l.length ? (l.length > 1 ? `${l.length} églises trouvées` : '1 église trouvée') : 'Aucune église trouvée sur la carte par ici.';
    plus.classList.toggle('cache', rayon >= 40000 || l.length >= 150);
    liste.replaceChildren(...l.map((e, i) => el('article', { class: 'eg-el', onclick: () => montrer(i) },
      el('span', { class: 'eg-ic' }, '⛪'),
      el('div', {}, el('b', e.nom ? { 'data-brut': '' } : {}, e.nom || 'Église'), el('small', {}, el('span', { 'data-brut': '' }, kmTexte(e.km)), e.conf ? ' · ' : '', e.conf ? el('span', {}, e.conf) : ''), e.rue ? el('small', { 'data-brut': '' }, e.rue) : '', e.heures ? el('small', { 'data-brut': '' }, `🕒 ${e.heures}`) : ''),
      el('a', { class: 'btn', target: '_blank', rel: 'noopener', href: `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lon}`, onclick: x => x.stopPropagation() }, 'Y aller'))));
    dessiner(p, l).catch(() => zoneCarte.classList.add('cache')); // sans la carte, la liste suffit
  };
  let reperes = [];
  const montrer = i => { if (!EGL.carte || !reperes[i]) return; zoneCarte.scrollIntoView({ behavior: 'smooth', block: 'center' }); EGL.carte.setView(reperes[i].getLatLng(), 17); reperes[i].openPopup(); };
  const dessiner = async (p, l) => {
    await chargerCarte();
    if (!f.isConnected) return;
    zoneCarte.classList.remove('cache');
    if (!EGL.carte) {
      EGL.carte = L.map(zoneCarte, { attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(EGL.carte);
    }
    if (EGL.points) EGL.points.remove();
    EGL.points = L.featureGroup().addTo(EGL.carte);
    L.circleMarker([p.lat, p.lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#1f4fd1', fillOpacity: 1 }).addTo(EGL.points);
    reperes = l.map(e => L.marker([e.lat, e.lon], { icon: L.divIcon({ className: 'eg-repere', html: '⛪', iconSize: [34, 34], iconAnchor: [17, 17] }) }).bindPopup(el('b', {}, e.nom || traduire('Église'))).addTo(EGL.points));
    EGL.carte.invalidateSize(); EGL.carte.fitBounds(EGL.points.getBounds().pad(.1), { maxZoom: 15 });
  };
  // Sans position : la dernière ville écrite sert, sinon on explique quoi faire
  const chrome = el('button', { class: 'btn large cache', type: 'button', onclick: () => { location.href = `${LIEN_APP}#eglises`.replace(/^https:/, 'http:'); } }, 'Ouvrir dans Chrome');
  etatZ.after(chrome);
  const sansPosition = (texte, auto) => {
    moi.disabled = false;
    if (auto && etat.egliseVille) { ville.value = etat.egliseVille; form.requestSubmit(); return; }
    // L'appli du Play Store d'avant janvier 2027 ne peut pas demander la position (en http, sinon Android rouvre l'appli)
    if (EST_APPLI && !pontSait('google')) { chrome.classList.remove('cache'); texte = 'Ici, la position arrive avec la prochaine mise à jour de l\'application. Ouvre cette page dans Chrome, ou écris ta ville.'; }
    etatZ.textContent = texte;
  };
  const localiser = (auto = false, precis = false) => {
    if (!navigator.geolocation) { sansPosition('Ta position n\'est pas disponible ici. Écris ta ville juste au-dessus.', auto); return; }
    etatZ.textContent = 'Je cherche ta position…'; moi.disabled = true;
    navigator.geolocation.getCurrentPosition(g => { if (f.isConnected) chercher({ lat: g.coords.latitude, lon: g.coords.longitude }); }, e => {
      if (!f.isConnected) return;
      if (e.code !== 1 && !precis) { localiser(auto, true); return; } // le réseau ne sait pas : on essaie le GPS
      sansPosition(e.code === 1 ? 'La position est refusée. Dans Chrome, touche l\'icône à gauche de l\'adresse, puis Autorisations › Position. Ou écris ta ville.' : 'Je ne trouve pas ta position. Allume la localisation de ton téléphone et réessaie, ou écris ta ville.', auto);
    }, { timeout: precis ? 20000 : 10000, maximumAge: 300000, enableHighAccuracy: precis });
  };
  moi.onclick = () => localiser();
  form.onsubmit = async e => {
    e.preventDefault(); const q = ville.value.trim(); if (q.length < 2) return; ville.blur();
    etatZ.textContent = 'Je cherche cette ville…';
    try {
      const r = await chercherLieu(q);
      if (!r) { etatZ.textContent = 'Je ne trouve pas cet endroit. Ajoute le pays, par exemple « Koudougou, Burkina Faso ».'; return; }
      etat.egliseVille = q; sauver(); chercher(r);
    } catch (x) { etatZ.textContent = 'La recherche ne répond pas. Réessaie dans une minute.'; }
  };
  plus.onclick = () => chercher(EGL.ici, Math.min(40000, EGL.rayon * 3));
  localiser(true); // dès l'ouverture, sans rien toucher
}

/* Ajouter une église : elle apparaît pour tout le monde après relecture (table « eglises » de Supabase) */
function ajouterEglise() {
  let lieu = null, carte = null, repere = null;
  const champ = (nom, attrs) => el('label', { class: 'eg-champ' }, el('span', {}, nom), el('input', { class: 'r-champ', ...attrs }));
  const nom = champ('Nom de l\'église', { maxlength: 80, required: '' }), adresse = champ('Adresse, quartier et ville', { maxlength: 160, required: '' });
  const horaires = champ('Heures de culte', { maxlength: 200, placeholder: 'Dimanche 9 h, mercredi 18 h' });
  const choix = el('select', { class: 'r-champ' }, el('option', { value: '' }, 'Je ne sais pas'), ...[...new Set(Object.values(CONFESSIONS))].sort().map(c => el('option', { value: c }, c)));
  const info = el('p', { class: 'petit eg-etat' }, 'Montre où elle se trouve : cherche l\'adresse, ou touche « Je suis à l\'église ».');
  const zone = el('div', { class: 'eg-carte cache' });
  const val = c => c.querySelector('input').value.trim();
  const envoyer = el('button', { class: 'btn principal large', type: 'submit' }, 'Envoyer mon église');
  const parAdresse = el('button', { class: 'btn', type: 'button' }, 'Chercher l\'adresse'), parGps = el('button', { class: 'btn', type: 'button' }, '📍 Je suis à l\'église');
  const fermer = () => { if (carte) carte.remove(); f.remove(); };
  const form = el('form', { class: 'eg-corps' }, nom, el('label', { class: 'eg-champ' }, el('span', {}, 'Quelle église ?'), choix), adresse, horaires,
    el('div', { class: 'eg-lieu' }, parAdresse, parGps), info, zone, envoyer,
    el('p', { class: 'petit' }, 'Ton église sera visible par tous après vérification. N\'écris pas de numéro ni d\'adresse personnelle.'));
  const f = el('div', { class: 'eg-page', role: 'dialog', 'aria-label': 'Ajouter mon église' },
    el('header', { class: 'eg-haut' }, el('button', { class: 'eg-fermer', type: 'button', 'aria-label': 'Fermer', onclick: fermer }, '‹'), el('h2', {}, 'Ajouter mon église')), form);
  document.body.append(f);
  const placer = async p => {
    lieu = p; info.textContent = 'Vérifie le point sur la carte. Tu peux le déplacer avec le doigt.';
    try { await chargerCarte(); } catch (e) { info.textContent = 'La carte ne s\'affiche pas, mais l\'endroit est noté.'; return; }
    if (!f.isConnected) return;
    zone.classList.remove('cache');
    if (!carte) {
      carte = L.map(zone); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(carte);
      repere = L.marker([p.lat, p.lon], { draggable: true, icon: L.divIcon({ className: 'eg-repere', html: '⛪', iconSize: [44, 44], iconAnchor: [22, 22] }) }).addTo(carte);
      const deplacer = x => { repere.setLatLng(x); lieu = { lat: x.lat, lon: x.lng }; };
      repere.on('dragend', () => deplacer(repere.getLatLng())); carte.on('click', e => deplacer(e.latlng));
    }
    repere.setLatLng([p.lat, p.lon]); carte.invalidateSize(); carte.setView([p.lat, p.lon], 17);
  };
  parAdresse.onclick = async () => {
    if (val(adresse).length < 3) { info.textContent = 'Écris d\'abord l\'adresse ou la ville.'; return; }
    info.textContent = 'Je cherche cette adresse…';
    try { const p = await chercherLieu(val(adresse)); if (p) placer(p); else info.textContent = 'Adresse introuvable. Écris seulement le quartier et la ville, puis déplace le point.'; }
    catch (e) { info.textContent = 'La recherche ne répond pas. Réessaie dans une minute.'; }
  };
  parGps.onclick = () => {
    if (!navigator.geolocation) { info.textContent = 'Ta position n\'est pas disponible ici. Cherche avec l\'adresse.'; return; }
    info.textContent = 'Je cherche ta position…';
    navigator.geolocation.getCurrentPosition(g => placer({ lat: g.coords.latitude, lon: g.coords.longitude }), () => { info.textContent = 'Ta position n\'est pas disponible ici. Cherche avec l\'adresse.'; }, { timeout: 15000, enableHighAccuracy: true });
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (!lieu) { info.textContent = 'Il manque l\'endroit : cherche l\'adresse ou touche « Je suis à l\'église ».'; info.scrollIntoView({ block: 'center' }); return; }
    envoyer.disabled = true;
    let r;
    try { r = await rpc('eglise_proposer', { p_nom: val(nom), p_confession: choix.value, p_adresse: val(adresse), p_horaires: val(horaires), p_lat: lieu.lat, p_lon: lieu.lon }); } catch (x) { r = 'panne'; }
    envoyer.disabled = false;
    if (r === 'ok') { fermer(); fete(); toast('Merci ! Ton église sera visible après vérification.'); return; }
    info.textContent = { deja: 'Cette église est déjà enregistrée ici.', lien: 'Enlève les liens internet du texte.', incomplet: 'Vérifie le nom de l\'église et l\'endroit.', plein: 'Beaucoup d\'églises attendent déjà. Réessaie dans quelques jours.' }[r] || 'L\'envoi n\'a pas marché. Réessaie plus tard.';
    info.scrollIntoView({ block: 'center' });
  };
}
