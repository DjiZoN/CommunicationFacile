'use strict';
const $ = id => document.getElementById(id);
const CLE = 'communication-facile';

/* ---------- Données gardées sur la tablette ---------- */
const DEFAUT = {
  look: { peau: PEAUX[1], coif: 'court', coul: CHEVEUX_COULEURS[1], chandail: CHANDAILS[0], acc: 'rien' },
  fille: false, voix: '', vitesse: 0.9, ton: 1, taille: 150,
  direTouche: false, ajouter: true, caches: [], catsCachees: [], creations: [],
};
let etat = charger();
function charger() {
  try {
    const lu = JSON.parse(localStorage.getItem(CLE) || '{}');
    return Object.assign({}, DEFAUT, lu, { look: Object.assign({}, DEFAUT.look, lu.look) });
  } catch (e) { return JSON.parse(JSON.stringify(DEFAUT)); }
}
function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; } catch (e) { return false; }
}

/* ---------- Voix ---------- */
let attenteVoix;
const Voix = {
  android: window.VoixAndroid || null,
  regler() { if (this.android) this.android.regler(etat.voix, etat.vitesse, etat.ton); },
  lister() {
    if (this.android) return JSON.parse(this.android.lister());
    return window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)).map(v => ({ nom: v.name, langue: v.lang.replace('_', '-') })) : [];
  },
  parler(texte) {
    if (!texte) return;
    if (this.android) {
      clearTimeout(attenteVoix);
      attenteVoix = setTimeout(() => voixProbleme('muette', 0), 6000);
      return this.android.parler(texte);
    }
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte), voix = speechSynthesis.getVoices();
    u.voice = voix.find(v => v.name === etat.voix) || voix.find(v => /^fr[-_]CA/i.test(v.lang)) || voix.find(v => /^fr/i.test(v.lang)) || null;
    u.lang = u.voice ? u.voice.lang : 'fr-CA'; u.rate = etat.vitesse; u.pitch = etat.ton;
    speechSynthesis.speak(u);
  },
};
/* Appelé par Android quand la voix est prête (ou absente). */
window.voixPrete = () => { Voix.regler(); if (!$('reglages').hidden) afficherReglages(); };

/* Appelés par Android : la voix commence à parler, ou ne marche pas. */
window.voixDebut = () => { clearTimeout(attenteVoix); $('aide-voix').hidden = true; };
const PROBLEMES = {
  volume: ['Le volume est à zéro', 'Monte le volume de la tablette.', 'monter', '🔊 Monter le volume'],
  aucun: ["La tablette n'a pas de voix", 'Installe « Services vocaux de Google », puis reviens ici.', 'moteur', 'Installer la voix'],
  manque: ["La voix française n'est pas installée", 'Dans la page qui va s\'ouvrir, touche la roue ⚙️, puis « Installer les données vocales », et choisis Français.', 'reglages', 'Ouvrir les réglages de la voix'],
  muette: ["La voix n'a pas parlé", 'Dans la page qui va s\'ouvrir, choisis le moteur de Google et la langue Français, puis touche « Écouter un exemple ».', 'reglages', 'Ouvrir les réglages de la voix'],
};
window.voixProbleme = (cause, code) => {
  clearTimeout(attenteVoix);
  const [titre, quoi, action, bouton] = PROBLEMES[cause] || PROBLEMES.muette;
  $('aide-voix').innerHTML = `<div class="bloc"><h2>🔇 ${titre}</h2><p>${quoi}</p><div class="rangee"><button class="principal" data-aide="${action}">${bouton}</button><button data-aide="fermer">Fermer</button></div><small>${echapper(diagnosticVoix())}${code ? ', code ' + code : ''}</small></div>`;
  $('aide-voix').hidden = false;
};
function diagnosticVoix() {
  const d = JSON.parse(Voix.android.diagnostic());
  return `Son : ${d.volume} %, ${d.bluetooth ? 'sort par Bluetooth (' + d.bluetooth + ')' : 'sort par la tablette'}. Voix : ${{ ok: 'prête', manque: 'pas de français', aucun: 'aucun moteur', attente: 'en démarrage' }[d.etat] || d.etat} (${d.moteur || 'aucun'})`;
}
$('aide-voix').addEventListener('click', e => {
  const a = e.target.dataset.aide; if (!a) return;
  $('aide-voix').hidden = true;
  if (a === 'monter') Voix.android.monterVolume();
  if (a === 'moteur') Voix.android.installerMoteur();
  if (a === 'reglages') Voix.android.reglagesVoix();
});

const ACCORD = /\{([^/}]+)\/([^}]+)\}/g;
const accorder = t => t.replace(ACCORD, (_, m, f) => etat.fille ? f : m);
function nomDe(p) {
  let nom = p.nom;
  if (etat.fille) for (const [, m, f] of p.dire.matchAll(ACCORD)) {
    nom = nom.replace(new RegExp(m + '$', 'i'), x => x[0] === x[0].toUpperCase() ? f[0].toUpperCase() + f.slice(1) : f);
  }
  return nom;
}

/* ---------- Mises à jour (Android vérifie et installe) ---------- */
const Maj = { android: window.MajAndroid || null, info: { etat: '' } };
window.majEtat = info => {
  Maj.info = info;
  relacher();
  const b = $('bloc-maj'); if (b) b.innerHTML = blocMaj();
};
function blocMaj() {
  const { etat: e, version, notes, message } = Maj.info;
  const titre = { dispo: `Nouvelle version ${version}`, telecharge: 'Téléchargement et vérification…', confirme: 'Vérifiée. Touche « Mettre à jour » dans la fenêtre d\'Android.', ajour: "L'application est à jour", refus: 'Mise à jour refusée par sécurité', permission: 'Active « Autoriser cette source », puis reviens en arrière.', cherche: 'Vérification…' }[e] || 'Mises à jour';
  const bouton = e === 'dispo' ? '<button data-faire="maj-installer" class="principal">⬇️ Mettre à jour</button>'
    : ['telecharge', 'confirme', 'cherche', 'permission'].includes(e) ? '' : '<button data-faire="maj-verifier">Vérifier les mises à jour</button>';
  return `<h2>${echapper(titre)}</h2>${message ? `<p>${echapper(message)}</p>` : ''}${e === 'dispo' && notes ? `<p>${echapper(notes)}</p>` : ''}${e === 'dispo' ? '<p>Les pictogrammes créés et les réglages sont gardés.</p>' : ''}${bouton}<p style="margin:10px 0 0">Version installée : ${echapper(Maj.android.version())}</p>`;
}

/* ---------- Écran principal ---------- */
let catActive = 'base', phrase = [], modeModifier = false;
const tous = () => PICTOS.concat(etat.creations);
const couleurCat = id => (CATEGORIES.find(c => c[0] === id) || CATEGORIES[0])[3];

function afficherCats() {
  const visibles = CATEGORIES.filter(c => !etat.catsCachees.includes(c[0]));
  if (!visibles.some(c => c[0] === catActive)) catActive = visibles[0][0];
  $('cats').innerHTML = visibles.map(([id, nom, ic, coul]) =>
    `<button class="cat" data-cat="${id}" style="--c:${coul}" aria-current="${id === catActive}"><span>${ic}</span>${nom}</button>`).join('');
}
function afficherGrille() {
  const liste = tous().filter(p => (p.cat === catActive || (catActive === 'mes' && p.creation)) && (modeModifier || !etat.caches.includes(p.id)));
  $('grille').innerHTML = liste.map(p => {
    const cache = etat.caches.includes(p.id);
    const marque = modeModifier && !p.action ? `<span class="marque">${p.creation ? '✏️' : cache ? '🚫' : '👁️'}</span>` : '';
    return `<button class="picto${cache ? ' cache' : ''}" data-id="${echapper(p.id)}" style="--c:${couleurCat(p.cat)}"><div class="img">${dessinerPicto(p, etat.look)}</div><div class="nom">${echapper(nomDe(p))}</div>${marque}</button>`;
  }).join('') || `<p class="rien">${catActive === 'mes' ? 'Touche « Créer » pour faire ton premier pictogramme.' : 'Tous les pictogrammes de cette catégorie sont cachés.'}</p>`;
  $('bandeau').hidden = !modeModifier;
  $('bandeau').innerHTML = '<p>Touche un pictogramme pour le cacher ou le montrer. Touche une création ✏️ pour la modifier.</p><button id="fin-modif" class="principal">Terminer</button>';
}
function afficherPhrase() {
  $('phrase').innerHTML = phrase.map(p => `<div class="mot">${dessinerPicto(p, etat.look)}<span>${echapper(nomDe(p))}</span></div>`).join('') || '<span class="vide">Touche des images pour faire une phrase</span>';
  $('phrase').scrollLeft = 99999;
}
function toutAfficher() {
  document.documentElement.style.setProperty('--tuile', etat.taille + 'px');
  afficherCats(); afficherGrille(); afficherPhrase();
  document.querySelector('.cat[aria-current=true]').scrollIntoView({ block: 'nearest' });
}

$('cats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  catActive = b.dataset.cat;
  document.querySelectorAll('.cat').forEach(c => c.setAttribute('aria-current', c === b));
  afficherGrille(); $('centre').scrollTop = 0;
});
$('grille').addEventListener('click', e => {
  const b = e.target.closest('.picto'); if (!b) return;
  const p = tous().find(x => x.id === b.dataset.id);
  if (modeModifier) {
    if (p.creation) return ouvrirCreateur(p);
    if (p.action) return;
    etat.caches = etat.caches.includes(p.id) ? etat.caches.filter(i => i !== p.id) : etat.caches.concat(p.id);
    sauver(); return afficherGrille();
  }
  if (p.action === 'montrer') return ouvrirMontrer();
  if (etat.direTouche || !etat.ajouter) Voix.parler(accorder(p.dire));
  if (etat.ajouter) { phrase.push(p); afficherPhrase(); }
  b.classList.add('dit'); setTimeout(() => b.classList.remove('dit'), 500);
});
$('bandeau').addEventListener('click', e => { if (e.target.id === 'fin-modif') { modeModifier = false; afficherGrille(); } });
$('parler').onclick = () => Voix.parler(phrase.map(p => accorder(p.dire)).join(' '));
$('effacer').onclick = () => { phrase.pop(); afficherPhrase(); };
$('vider').onclick = () => { phrase = []; afficherPhrase(); };

/* Le bouton Parents : garder le doigt appuyé. */
let minuterie;
const relacher = () => { clearTimeout(minuterie); $('parents').classList.remove('tenu'); $('parents').querySelector('b').textContent = Maj.info.etat === 'dispo' ? '🔒 Parents 🔵' : '🔒 Parents'; };
$('parents').addEventListener('pointerdown', () => {
  $('parents').classList.add('tenu'); $('parents').querySelector('b').textContent = 'Garde appuyé…';
  clearTimeout(minuterie); minuterie = setTimeout(() => { relacher(); afficherReglages(); $('reglages').hidden = false; }, 1200);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(n => $('parents').addEventListener(n, relacher));
document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Créateur ---------- */
let C = null, couleurRond = COULEURS_ROND[0][0], rayon = 18;
function ouvrirCreateur(p) {
  C = p ? JSON.parse(JSON.stringify(p)) : {
    cat: 'mes', dire: 'Je suis {content/contente}', auto: true,
    perso: Object.assign({}, etat.look, { emo: 'content', pose: 'bas', cadre: 'corps', dos: false, objet: '', ronds: [] }),
  };
  if (!C.perso) C.perso = Object.assign({}, etat.look, { emo: 'content', pose: 'bas', cadre: 'corps', dos: false, objet: '', ronds: [] });
  C.ronds = C.ronds || [];
  $('titre-createur').textContent = p ? 'Modifier le pictogramme' : 'Créer un pictogramme';
  $('texte').value = accorder(C.dire);
  $('choix-cat').innerHTML = CATEGORIES.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('');
  $('choix-cat').value = C.cat;
  $('supprimer').hidden = !p; $('supprimer').textContent = 'Supprimer'; $('erreur').textContent = '';
  $('createur').hidden = false;
  afficherOptions(); $('options').scrollTop = 0; afficherApercu();
}
const rondsC = () => C.photo ? C.ronds : C.perso.ronds;
function afficherApercu() { $('apercu-image').innerHTML = dessinerPicto(C, etat.look); }
function texteAuto() {
  if (!C.auto) return;
  const r = rondsC(), dernier = r[r.length - 1];
  const ou = dernier && !C.photo ? partieDuCorps(dernier.x, dernier.y, C.perso) : '';
  const emo = PICTOS.find(p => p.cat === 'emotions' && p.perso && p.perso.emo === C.perso.emo);
  $('texte').value = C.photo ? '' : ou ? "J'ai mal " + ou : accorder(emo ? emo.dire : C.perso.emo === 'fievre' ? 'Je fais de la fièvre' : EMOTIONS[C.perso.emo][0]);
}
function afficherOptions() {
  const p = C.perso;
  const presse = (a, b) => `aria-pressed="${a === b}"`;
  const textes = (cle, liste) => liste.map(([v, n]) => `<button class="choix" data-cle="${cle}" data-val="${v}" ${presse(p[cle], v)}>${n}</button>`).join('');
  const pastilles = (cle, liste, nom) => liste.map((v, i) => `<button class="pastille" style="background:${v}" data-cle="${cle}" data-val="${v}" aria-label="${nom} ${i + 1}" ${presse(p[cle], v)}></button>`).join('');
  const images = (cle, liste, cadre, plus) => liste.map(([v, n]) => `<button class="choix image" data-cle="${cle}" data-val="${v}" ${presse(p[cle], v)}>${dessinerPicto({ perso: Object.assign({}, p, plus, { [cle]: v, cadre, ronds: [], objet: '', dos: false }) }, p)}${n}</button>`).join('');
  const blocRond = `<div class="bloc"><h2>Rond de couleur</h2>
    <div class="rangee">${COULEURS_ROND.map(([v, n]) => `<button class="pastille" style="background:${v}" data-rond="${v}" aria-label="${n}" ${presse(couleurRond, v)}></button>`).join('')}</div>
    <div class="rangee"><small>Grosseur</small>${[[11, 'Petit'], [18, 'Moyen'], [30, 'Gros']].map(([v, n]) => `<button class="choix" data-rayon="${v}" ${presse(rayon, v)}>${n}</button>`).join('')}<button class="choix" data-faire="oter">Enlever le dernier rond</button></div></div>`;
  const haut = `<div class="bloc"><div class="rangee"><button class="choix" data-faire="perso" aria-pressed="${!C.photo}">🧍 Personnage</button><button class="choix" data-faire="photo" aria-pressed="${!!C.photo}">🖼️ ${C.photo ? 'Changer la photo' : 'Une photo'}</button></div></div>`;
  const pos = $('options').scrollTop;
  $('options').innerHTML = C.photo ? haut + blocRond : haut + `
    <div class="bloc"><h2>Émotion</h2><div class="rangee">${images('emo', Object.entries(EMOTIONS).map(([k, v]) => [k, v[0]]), 'tete')}</div></div>` + blocRond + `
    <div class="bloc"><h2>Personnage</h2>
      <div class="rangee"><small>Cheveux</small>${textes('coif', COIFFURES)}</div>
      <div class="rangee"><small>Couleur</small>${pastilles('coul', CHEVEUX_COULEURS, 'Cheveux')}</div>
      <div class="rangee"><small>Peau</small>${pastilles('peau', PEAUX, 'Peau')}</div>
      <div class="rangee"><small>Chandail</small>${pastilles('chandail', CHANDAILS, 'Chandail')}</div>
      <div class="rangee"><small>Sur la tête</small>${textes('acc', ACCESSOIRES)}</div></div>
    <div class="bloc"><h2>Position</h2><div class="rangee">${images('pose', POSES, 'buste')}</div>
      <div class="rangee"><small>Image</small>${textes('cadre', [['tete', 'Visage'], ['buste', 'Haut du corps'], ['corps', 'Corps au complet']])}<button class="choix" data-faire="dos" aria-pressed="${!!p.dos}">De dos</button></div></div>
    <div class="bloc"><h2>Objet</h2><div class="rangee"><button class="choix" data-cle="objet" data-val="" ${presse(p.objet, '')}>Aucun</button>${OBJETS.map(o => `<button class="choix emoji" data-cle="objet" data-val="${o}" ${presse(p.objet, o)}>${o}</button>`).join('')}</div></div>`;
  $('options').scrollTop = pos;
}
$('options').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.cle) { C.perso[d.cle] = d.val; if (d.cle === 'emo' || d.cle === 'pose') texteAuto(); }
  else if (d.rond) couleurRond = d.rond;
  else if (d.rayon) rayon = +d.rayon;
  else if (d.faire === 'oter') { rondsC().pop(); texteAuto(); }
  else if (d.faire === 'dos') { C.perso.dos = !C.perso.dos; texteAuto(); }
  else if (d.faire === 'perso') { delete C.photo; texteAuto(); }
  else if (d.faire === 'photo') return $('fichier').click();
  afficherOptions(); afficherApercu();
});
$('texte').addEventListener('input', () => { C.auto = false; $('erreur').textContent = ''; });

function pointDans(conteneur, e) {
  const svg = conteneur.querySelector('svg');
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: Math.round(pt.x), y: Math.round(pt.y) };
}
let glisse = null;
$('apercu-image').addEventListener('pointerdown', e => {
  const q = pointDans($('apercu-image'), e), r = rondsC();
  glisse = r.find(o => Math.hypot(o.x - q.x, o.y - q.y) < o.r + 3);
  if (!glisse) { glisse = { x: q.x, y: q.y, r: rayon, c: couleurRond }; r.push(glisse); }
  $('apercu-image').setPointerCapture(e.pointerId);
  texteAuto(); afficherApercu();
});
$('apercu-image').addEventListener('pointermove', e => {
  if (!glisse) return;
  Object.assign(glisse, pointDans($('apercu-image'), e)); texteAuto(); afficherApercu();
});
['pointerup', 'pointercancel'].forEach(n => $('apercu-image').addEventListener(n, () => { glisse = null; }));

$('fichier').addEventListener('change', async () => {
  const f = $('fichier').files[0]; $('fichier').value = '';
  if (!f) return;
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'), n = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = 360;
    c.getContext('2d').drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 0, 0, 360, 360);
    URL.revokeObjectURL(url);
    C.photo = c.toDataURL('image/jpeg', 0.8); C.ronds = []; $('erreur').textContent = '';
    texteAuto(); afficherOptions(); afficherApercu();
  };
  img.onerror = () => { URL.revokeObjectURL(url); $('erreur').textContent = "Cette photo ne s'ouvre pas. Essaie une autre image."; };
  img.src = url;
});
$('essayer').onclick = () => Voix.parler($('texte').value.trim());
$('enregistrer').onclick = () => {
  const texte = $('texte').value.trim();
  if (!texte) { $('erreur').textContent = 'Écris ce que la tablette doit dire.'; return $('texte').focus(); }
  const avant = etat.creations, n = { id: C.id || 'creation:' + Date.now(), creation: true, cat: $('choix-cat').value, nom: texte, dire: texte, ronds: C.photo ? C.ronds : [] };
  if (C.photo) n.photo = C.photo; else n.perso = C.perso;
  etat.creations = C.id ? avant.map(p => p.id === C.id ? n : p) : avant.concat(n);
  if (!sauver()) { etat.creations = avant; $('erreur').textContent = "Il n'y a plus de place. Supprime des créations avec photo, puis réessaie."; return; }
  phrase = phrase.map(p => p.id === n.id ? n : p);
  if (!etat.catsCachees.includes(n.cat)) catActive = n.cat;
  $('createur').hidden = true; toutAfficher();
  const b = [...document.querySelectorAll('.picto')].find(x => x.dataset.id === n.id); if (b) b.scrollIntoView({ block: 'center' });
};
$('supprimer').onclick = () => {
  if ($('supprimer').textContent === 'Supprimer') { $('supprimer').textContent = 'Toucher encore pour supprimer'; return; }
  etat.creations = etat.creations.filter(p => p.id !== C.id); phrase = phrase.filter(p => p.id !== C.id);
  sauver(); $('createur').hidden = true; toutAfficher();
};
$('creer').onclick = () => ouvrirCreateur();

/* ---------- Montrer où j'ai mal ---------- */
const NIVEAUX = [['#F2C318', 'Un peu', ' un peu'], ['#F07F23', 'Moyen', ''], ['#E23B3B', 'Beaucoup', ' très']];
let M = null;
function ouvrirMontrer() { M = { niveau: 1, dos: false, rond: null, ou: '' }; $('montrer').hidden = false; afficherMontrer(); }
const persoMal = () => ({ perso: Object.assign({}, etat.look, { emo: M.ou ? 'douleur' : 'neutre', pose: 'bas', cadre: 'corps', dos: M.dos, ronds: M.rond ? [{ x: M.rond.x, y: M.rond.y, r: 15, c: NIVEAUX[M.niveau][0] }] : [] }) });
const texteMal = () => `J'ai${NIVEAUX[M.niveau][2]} mal ${M.ou}`;
function afficherMontrer() {
  $('corps-image').innerHTML = dessinerPicto(persoMal(), etat.look);
  $('niveaux').innerHTML = NIVEAUX.map(([c, n], i) => `<button data-n="${i}" aria-pressed="${i === M.niveau}"><i style="background:${c}"></i>${n}</button>`).join('');
  $('tourner').textContent = M.dos ? '🔄 Voir le devant' : '🔄 Voir le dos';
  $('resultat').textContent = M.ou ? texteMal() : 'Touche où ça fait mal.';
  $('ajouter-mal').hidden = !M.ou;
}
$('corps-image').addEventListener('pointerdown', e => {
  const q = pointDans($('corps-image'), e), ou = partieDuCorps(q.x, q.y, { pose: 'bas', dos: M.dos });
  if (!ou) return;
  M.rond = q; M.ou = ou; afficherMontrer(); if (etat.direTouche) Voix.parler(texteMal());
});
$('niveaux').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; M.niveau = +b.dataset.n; afficherMontrer(); if (M.ou && etat.direTouche) Voix.parler(texteMal()); });
$('tourner').onclick = () => { M.dos = !M.dos; M.rond = null; M.ou = ''; afficherMontrer(); };
$('ajouter-mal').onclick = () => { phrase.push(Object.assign({ id: 'mal', nom: texteMal(), dire: texteMal() }, persoMal())); $('montrer').hidden = true; afficherPhrase(); };

/* ---------- Parents ---------- */
function afficherReglages() {
  const voix = Voix.lister(), compte = {};
  const nomLangue = l => ({ 'fr-CA': 'Français (Canada)', 'fr-FR': 'Français (France)', 'fr-BE': 'Français (Belgique)', 'fr-CH': 'Français (Suisse)' }[l] || 'Français');
  voix.sort((a, b) => (b.langue === 'fr-CA') - (a.langue === 'fr-CA') || a.langue.localeCompare(b.langue));
  const options = voix.map(v => { compte[v.langue] = (compte[v.langue] || 0) + 1; return `<option value="${echapper(v.nom)}" ${v.nom === etat.voix ? 'selected' : ''}>${nomLangue(v.langue)}, voix ${compte[v.langue]}</option>`; }).join('');
  const caseA = (cle, nom) => `<label class="ligne"><input type="checkbox" data-case="${cle}" ${etat[cle] ? 'checked' : ''}>${nom}</label>`;
  const pos = $('corps-reglages').scrollTop;
  $('corps-reglages').innerHTML =
    (Maj.android ? `<div class="bloc" id="bloc-maj">${blocMaj()}</div>` : '') + `
    <div class="bloc"><h2>Pictogrammes</h2><p>Cacher ceux qui ne servent pas, et modifier ou supprimer tes créations.</p><button data-faire="modifier" class="principal">Modifier les pictogrammes</button></div>
    <div class="bloc"><h2>Voix</h2>
      <label class="ligne"><span>Voix</span><select data-reg="voix"><option value="">Automatique</option>${options}</select></label>
      <label class="ligne"><span>Vitesse</span><input type="range" data-reg="vitesse" min="0.5" max="1.4" step="0.1" value="${etat.vitesse}"></label>
      <label class="ligne"><span>Ton</span><input type="range" data-reg="ton" min="0.6" max="1.6" step="0.1" value="${etat.ton}"></label>
      <button data-faire="essai">🔊 Essayer la voix</button>${Voix.android ? ` <button data-faire="reglages-voix">Réglages de la voix</button><p style="margin:10px 0 0">${echapper(diagnosticVoix())}</p>` : ''}</div>
    <div class="bloc"><h2>Quand on touche un pictogramme</h2>${caseA('direTouche', 'La tablette le dit tout de suite')}${caseA('ajouter', "Il s'ajoute à la phrase en haut")}</div>
    <div class="bloc"><h2>Grosseur des images</h2><div class="rangee">${[[115, 'Petites'], [150, 'Moyennes'], [210, 'Grosses'], [290, 'Très grosses']].map(([v, n]) => `<button class="choix" data-taille="${v}" aria-pressed="${etat.taille === v}">${n}</button>`).join('')}</div></div>
    <div class="bloc"><h2>La personne qui parle</h2><p>Le personnage des pictogrammes peut lui ressembler.</p>
      <div class="rangee"><small>La voix dit</small><button class="choix" data-fille="0" aria-pressed="${!etat.fille}">« Je suis content »</button><button class="choix" data-fille="1" aria-pressed="${etat.fille}">« Je suis contente »</button></div>
      <div style="width:150px;height:140px">${dessinerPicto({ perso: { emo: 'content', pose: 'salut', cadre: 'buste', ronds: [] } }, etat.look)}</div>
      ${[['coif', 'Cheveux', COIFFURES], ['acc', 'Sur la tête', ACCESSOIRES]].map(([k, n, l]) => `<div class="rangee"><small>${n}</small>${l.map(([v, t]) => `<button class="choix" data-look="${k}" data-val="${v}" aria-pressed="${etat.look[k] === v}">${t}</button>`).join('')}</div>`).join('')}
      ${[['coul', 'Couleur', CHEVEUX_COULEURS], ['peau', 'Peau', PEAUX], ['chandail', 'Chandail', CHANDAILS]].map(([k, n, l]) => `<div class="rangee"><small>${n}</small>${l.map((v, i) => `<button class="pastille" style="background:${v}" data-look="${k}" data-val="${v}" aria-label="${n} ${i + 1}" aria-pressed="${etat.look[k] === v}"></button>`).join('')}</div>`).join('')}</div>
    <div class="bloc"><h2>Catégories à montrer</h2><div class="cats-liste">${CATEGORIES.map(c => `<label><input type="checkbox" data-montrer="${c[0]}" ${etat.catsCachees.includes(c[0]) ? '' : 'checked'}>${c[2]} ${c[1]}</label>`).join('')}</div></div>`;
  $('corps-reglages').scrollTop = pos;
}
$('corps-reglages').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.faire === 'reglages-voix') return Voix.android.reglagesVoix();
  if (d.faire === 'maj-installer') return Maj.android.installer();
  if (d.faire === 'maj-verifier') { window.majEtat({ etat: 'cherche' }); return Maj.android.verifier(); }
  if (d.faire === 'essai') return Voix.parler('Bonjour ! Je veux de l\'eau, s\'il te plaît.');
  if (d.faire === 'modifier') { modeModifier = true; $('reglages').hidden = true; return afficherGrille(); }
  if (d.taille) etat.taille = +d.taille;
  if (d.fille) etat.fille = d.fille === '1';
  if (d.look) etat.look[d.look] = d.val;
  sauver(); toutAfficher(); afficherReglages();
});
$('corps-reglages').addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.case) etat[d.case] = t.checked;
  if (d.reg) { etat[d.reg] = d.reg === 'voix' ? t.value : +t.value; Voix.regler(); }
  if (d.montrer) {
    const cachees = t.checked ? etat.catsCachees.filter(c => c !== d.montrer) : etat.catsCachees.concat(d.montrer);
    if (cachees.length === CATEGORIES.length) { t.checked = true; return; } // toujours en garder une
    etat.catsCachees = cachees; toutAfficher();
  }
  sauver();
});

/* ---------- Fermer / bouton retour d'Android ---------- */
document.querySelectorAll('[data-fermer]').forEach(b => { b.onclick = () => { b.closest('.ecran').hidden = true; }; });
window.retour = () => {
  if (!$('aide-voix').hidden) { $('aide-voix').hidden = true; return; }
  const ouvert = document.querySelector('.ecran:not([hidden])');
  if (ouvert) ouvert.hidden = true; else if (modeModifier) { modeModifier = false; afficherGrille(); }
};

if (window.speechSynthesis) speechSynthesis.getVoices();
Voix.regler();
toutAfficher();
if (Maj.android) Maj.android.verifier(); // à l'ouverture ; sans Internet, rien ne dérange l'enfant
