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
  }).filter(Boolean).sort((x, y) => x.km - y.km);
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
      el('p', { class: 'petit' }, 'Données © les contributeurs d\'OpenStreetMap. Une église manque ? Tout le monde peut l\'ajouter gratuitement sur openstreetmap.org.')));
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
      el('div', {}, el('b', e.nom ? { 'data-brut': '' } : {}, e.nom || 'Église'), el('small', {}, el('span', { 'data-brut': '' }, kmTexte(e.km)), e.conf ? ' · ' : '', e.conf ? el('span', {}, e.conf) : ''), e.rue ? el('small', { 'data-brut': '' }, e.rue) : ''),
      el('a', { class: 'btn', target: '_blank', rel: 'noopener', href: `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lon}`, onclick: x => x.stopPropagation() }, 'Y aller'))));
    dessiner(p, l).catch(() => zoneCarte.classList.add('cache')); // sans la carte, la liste suffit
  };
  let reperes = [];
  const montrer = i => { if (!EGL.carte || !reperes[i]) return; zoneCarte.scrollIntoView({ behavior: 'smooth', block: 'center' }); EGL.carte.setView(reperes[i].getLatLng(), 17); reperes[i].openPopup(); };
  const dessiner = async (p, l) => {
    if (!window.L) await Promise.all([chargerFichier('link', { rel: 'stylesheet', href: 'lib/leaflet/leaflet.css?v=1.9.4' }), chargerFichier('script', { src: 'lib/leaflet/leaflet.js?v=1.9.4' })]);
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
  moi.onclick = () => {
    if (!navigator.geolocation) { etatZ.textContent = 'Ta position n\'est pas disponible ici. Écris ta ville juste au-dessus.'; ville.focus(); return; }
    etatZ.textContent = 'Je cherche ta position…'; moi.disabled = true;
    navigator.geolocation.getCurrentPosition(g => chercher({ lat: g.coords.latitude, lon: g.coords.longitude }), e => {
      moi.disabled = false;
      etatZ.textContent = e.code === 1 ? 'La position est refusée. Autorise-la dans les réglages, ou écris ta ville juste au-dessus.' : 'Ta position n\'est pas disponible ici. Écris ta ville juste au-dessus.';
    }, { timeout: 15000, maximumAge: 300000 });
  };
  form.onsubmit = async e => {
    e.preventDefault(); const q = ville.value.trim(); if (q.length < 2) return; ville.blur();
    etatZ.textContent = 'Je cherche cette ville…';
    try {
      const r = await interroger(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${langueChoisie()}&q=${encodeURIComponent(q)}`);
      if (!r.length) { etatZ.textContent = 'Je ne trouve pas cet endroit. Ajoute le pays, par exemple « Koudougou, Burkina Faso ».'; return; }
      chercher({ lat: +r[0].lat, lon: +r[0].lon });
    } catch (x) { etatZ.textContent = 'La recherche ne répond pas. Réessaie dans une minute.'; }
  };
  plus.onclick = () => chercher(EGL.ici, Math.min(40000, EGL.rayon * 3));
}
