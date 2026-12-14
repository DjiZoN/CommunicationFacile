'use strict';
/* Dessin du personnage et des pictogrammes (tout en SVG, sans Internet). */

const PEAUX = ['#FBE0CB', '#F3C9A2', '#DDA374', '#B97A4C', '#8A5433', '#5C3722'];
const CHEVEUX_COULEURS = ['#2B2320', '#5B3A21', '#9A6233', '#E0B04C', '#C4562B', '#9A9A9A', '#3C78B4', '#C65B93'];
const CHANDAILS = ['#2F8F73', '#2F6FB0', '#C94F4F', '#E09A2B', '#7D63B8', '#D2699A', '#5F6B73', '#F4F4F0'];
const COULEURS_ROND = [
  ['#E23B3B', 'Rouge'], ['#F07F23', 'Orange'], ['#F2C318', 'Jaune'], ['#3FA34D', 'Vert'],
  ['#2C7FD1', 'Bleu'], ['#7E57C2', 'Mauve'], ['#E36BA7', 'Rose'], ['#2B2B2B', 'Noir'],
];
const COIFFURES = [['court', 'Courts'], ['long', 'Longs'], ['couettes', 'Couettes'], ['boucles', 'Bouclés'], ['afro', 'Afro'], ['chauve', 'Aucun']];
const ACCESSOIRES = [['rien', 'Rien'], ['lunettes', 'Lunettes'], ['coquilles', 'Coquilles anti-bruit'], ['casquette', 'Casquette']];
const POSES = [['bas', 'Debout'], ['salut', 'Salue'], ['haut', 'Bras en l\'air'], ['ouvert', 'Bras ouverts'], ['tient', 'Tient'], ['ventre', 'Mains au ventre'], ['tete', 'Mains à la tête'], ['moi', 'Se montre'], ['stop', 'Fait stop']];
const CADRES = { tete: '26 -8 148 148', buste: '-4 -8 212 218', corps: '-50 -8 300 308', jambes: '16 142 168 158' };

/* yeux, sourcils, bouche, extras */
const EMOTIONS = {
  content:   ['Content', 'rond', '', 'sourire', ''],
  joyeux:    ['Très content', 'joie', 'haut', 'grand', 'joues'],
  calme:     ['Calme', 'ferme', '', 'sourire', ''],
  neutre:    ['Neutre', 'rond', '', 'plat', ''],
  triste:    ['Triste', 'rond', 'triste', 'triste', ''],
  pleure:    ['Pleure', 'ferme', 'triste', 'crie', 'larmes'],
  fache:     ['Fâché', 'rond', 'fache', 'dents', 'rouge'],
  frustre:   ['Frustré', 'plisse', 'fache', 'vague', 'rouge'],
  peur:      ['Peur', 'grand', 'triste', 'vague', 'sueur'],
  inquiet:   ['Inquiet', 'rond', 'triste', 'vague', ''],
  surpris:   ['Surpris', 'grand', 'haut', 'o', ''],
  douleur:   ['Douleur', 'plisse', 'triste', 'dents', 'larme'],
  malade:    ['Malade', 'mi', 'triste', 'vague', 'vert'],
  fievre:    ['Fièvre', 'mi', 'triste', 'triste', 'thermo'],
  fatigue:   ['Fatigué', 'ferme', '', 'o', 'zzz'],
  degout:    ['Dégoûté', 'plisse', 'fache', 'langue', 'vert'],
  confus:    ['Mêlé', 'rond', 'confus', 'vague', 'question'],
  gene:      ['Gêné', 'cote', 'triste', 'petit', 'joues'],
  amour:     ['Amour', 'joie', '', 'sourire', 'coeurs'],
  fier:      ['Fier', 'ferme', 'haut', 'grand', ''],
  excite:    ['Excité', 'grand', 'haut', 'grand', 'joues'],
};

const BRAS = {
  bas:    [[[76, 138], [56, 166], [50, 200]], [[124, 138], [144, 166], [150, 200]]],
  salut:  [[[76, 138], [56, 166], [50, 200]], [[124, 138], [160, 130], [172, 88]]],
  haut:   [[[76, 138], [40, 124], [26, 78]], [[124, 138], [160, 124], [174, 78]]],
  ouvert: [[[76, 138], [46, 156], [18, 144]], [[124, 138], [154, 156], [182, 144]]],
  tient:  [[[76, 138], [52, 166], [72, 188]], [[124, 138], [148, 166], [128, 188]]],
  ventre: [[[76, 138], [50, 162], [86, 180]], [[124, 138], [150, 162], [114, 180]]],
  tete:   [[[76, 138], [34, 122], [50, 84]], [[124, 138], [166, 122], [150, 84]]],
  moi:    [[[76, 138], [56, 166], [50, 200]], [[124, 138], [150, 162], [104, 152]]],
  stop:   [[[76, 138], [56, 166], [50, 200]], [[124, 138], [152, 152], [172, 128]]],
};

const echapper = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const trait = (d, w = 4, c = '#2B2320') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

function dessinerYeux(t) {
  const deux = f => f(81) + f(119);
  switch (t) {
    case 'joie': return deux(x => trait(`M${x - 9} 75Q${x} 62 ${x + 9} 75`, 4.5));
    case 'ferme': return deux(x => trait(`M${x - 9} 70Q${x} 80 ${x + 9} 70`, 4.5));
    case 'plisse': return trait('M72 65L88 72L72 79M128 65L112 72L128 79', 4.5);
    case 'grand': return deux(x => `<circle cx="${x}" cy="72" r="11" fill="#fff" stroke="#2B2320" stroke-width="2.5"/><circle cx="${x}" cy="72" r="5" fill="#2B2320"/>`);
    case 'mi': return deux(x => `<path d="M${x - 8} 72A8 8 0 0 0 ${x + 8} 72Z" fill="#2B2320"/>` + trait(`M${x - 10} 71H${x + 10}`, 3.5));
    case 'cote': return deux(x => `<circle cx="${x}" cy="72" r="9" fill="#fff" stroke="#2B2320" stroke-width="2.5"/><circle cx="${x + 4}" cy="75" r="4.5" fill="#2B2320"/>`);
    default: return deux(x => `<circle cx="${x}" cy="72" r="6" fill="#2B2320"/><circle cx="${x + 2}" cy="70" r="1.8" fill="#fff"/>`);
  }
}
function dessinerSourcils(t) {
  return {
    haut: trait('M71 54Q81 47 91 53M109 53Q119 47 129 54'),
    triste: trait('M70 60L90 53M130 60L110 53'),
    fache: trait('M70 52L91 61M130 52L109 61', 5),
    confus: trait('M70 58H90M110 53Q120 46 130 52'),
  }[t] || '';
}
function dessinerBouche(t) {
  return {
    sourire: trait('M82 93Q100 109 118 93', 4.5),
    grand: '<path d="M80 91H120Q117 113 100 113T80 91Z" fill="#7A2430" stroke="#2B2320" stroke-width="3" stroke-linejoin="round"/><path d="M86 93H114V97H86Z" fill="#fff"/>',
    triste: trait('M84 103Q100 89 116 103', 4.5),
    plat: trait('M86 98H114', 4.5),
    petit: trait('M92 98Q100 102 108 98', 4.5),
    vague: trait('M82 99Q88 92 94 98T106 98T118 97', 4),
    o: '<ellipse cx="100" cy="99" rx="8" ry="10" fill="#7A2430" stroke="#2B2320" stroke-width="3"/>',
    crie: '<path d="M82 108Q84 89 100 89T118 108Q100 102 82 108Z" fill="#7A2430" stroke="#2B2320" stroke-width="3" stroke-linejoin="round"/>',
    dents: '<rect x="82" y="91" width="36" height="15" rx="6" fill="#fff" stroke="#2B2320" stroke-width="3"/>' + trait('M91 91V106M100 91V106M109 91V106M82 98.5H118', 1.8),
    langue: trait('M82 94Q100 88 118 94', 4.5) + '<path d="M93 92V103A7.500 7.500 0 0 0 108 103V92Z" fill="#E8748A" stroke="#2B2320" stroke-width="2.500"/>',
  }[t] || '';
}
function dessinerExtras(t) {
  const goutte = (x, y, s) => `<path d="M${x} ${y}q${-6 * s} ${9 * s} 0 ${12 * s}q${6 * s} ${-3 * s} 0 ${-12 * s}Z" fill="#4BA3E3" stroke="#2474B5" stroke-width="1.5"/>`;
  return {
    joues: '<circle cx="66" cy="89" r="8" fill="#F0808A" opacity=".55"/><circle cx="134" cy="89" r="8" fill="#F0808A" opacity=".55"/>',
    larmes: '<path d="M76 78H86V108Q81 113 76 108ZM114 78H124V108Q119 113 114 108Z" fill="#6DB8EE" opacity=".9"/>',
    larme: goutte(68, 80, 1.1),
    sueur: goutte(60, 48, 1.4) + goutte(141, 52, 1.2),
    zzz: '<g fill="#2F6FB0" font-family="sans-serif" font-weight="700"><text x="140" y="34" font-size="22">Z</text><text x="155" y="14" font-size="17">z</text></g>',
    coeurs: '<g fill="#E0436A"><path d="M150 30c-10-8-16-2-12 5 3 5 12 11 12 11s9-6 12-11c4-7-2-13-12-5Z"/><path d="M44 22c-8-6-13-2-10 4 3 4 10 9 10 9s7-5 10-9c3-6-2-10-10-4Z"/></g>',
    question: '<text x="141" y="30" font-size="36" font-weight="700" font-family="sans-serif" fill="#2F6FB0">?</text>',
    thermo: '<g transform="rotate(28 122 104)"><rect x="106" y="97" width="46" height="9" rx="4.500" fill="#fff" stroke="#2B2320" stroke-width="2.500"/><rect x="124" y="100" width="22" height="3.500" fill="#E23B3B"/></g><circle cx="66" cy="88" r="9" fill="#E23B3B" opacity=".45"/><circle cx="134" cy="88" r="9" fill="#E23B3B" opacity=".45"/>',
  }[t] || '';
}
function cheveuxArriere(t, c) {
  if (t === 'long') return `<path d="M46 66C40 8 160 8 154 66V132Q154 142 144 142H56Q46 142 46 132Z" fill="${c}"/>`;
  if (t === 'afro') return `<circle cx="100" cy="56" r="62" fill="${c}"/>`;
  if (t === 'couettes') return `<circle cx="42" cy="42" r="20" fill="${c}"/><circle cx="158" cy="42" r="20" fill="${c}"/>`;
  return '';
}
function cheveuxAvant(t, c) {
  if (t === 'chauve') return '';
  if (t === 'boucles') return `<g fill="${c}">` + [[57, 50], [64, 34], [78, 23], [95, 18], [112, 20], [128, 28], [139, 42], [144, 55], [80, 36], [100, 33], [119, 37]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13"/>`).join('') + '</g>';
  if (t === 'long') return `<path d="M50 72C46 2 154 2 150 72C144 54 128 46 112 36C98 48 62 46 50 72Z" fill="${c}"/>`;
  return `<path d="M50 68C46 2 154 2 150 68C142 50 128 42 100 43C76 43 58 50 50 68Z" fill="${c}"/>`;
}
function accessoire(t) {
  return {
    lunettes: '<g fill="#fff" fill-opacity=".25" stroke="#2B2320" stroke-width="3.500"><circle cx="81" cy="72" r="15"/><circle cx="119" cy="72" r="15"/></g>' + trait('M96 70Q100 67 104 70M66 70L53 66M134 70L147 66', 3.5),
    coquilles: trait('M50 66C48 2 152 2 150 66', 7, '#37474F') + '<rect x="38" y="56" width="20" height="36" rx="9" fill="#2C7FD1" stroke="#37474F" stroke-width="3"/><rect x="142" y="56" width="20" height="36" rx="9" fill="#2C7FD1" stroke="#37474F" stroke-width="3"/>',
    casquette: '<path d="M51 48C54 6 146 6 149 48Z" fill="#C94F4F"/><path d="M48 46H152Q166 47 166 55H60Q48 55 48 46Z" fill="#9E3838"/>',
  }[t] || '';
}

/* p : {emo, pose, cadre, peau, coif, coul, chandail, acc, dos, objet, ronds} */
function dessinerPerso(p) {
  const emo = EMOTIONS[p.emo] || EMOTIONS.content;
  let peau = p.peau || PEAUX[1];
  const extras = emo[4], bras = BRAS[p.pose] || BRAS.bas;
  const teinte = extras === 'vert' ? '#7DB35A' : extras === 'rouge' ? '#E0483A' : '';
  const pts = a => 'M' + a.map(q => q.join(' ')).join('L');
  const milieu = a => [a[0], [a[0][0] + (a[1][0] - a[0][0]) * .75, a[0][1] + (a[1][1] - a[0][1]) * .75]];
  const brasSvg = bras.map(a => trait(pts(a), 16, peau) + trait(pts(milieu(a)), 21, p.chandail) + `<circle cx="${a[2][0]}" cy="${a[2][1]}" r="11" fill="${peau}"/>`).join('');
  const tete =
    (p.dos ? '' : cheveuxArriere(p.coif, p.coul)) +
    `<circle cx="52" cy="74" r="10" fill="${peau}"/><circle cx="148" cy="74" r="10" fill="${peau}"/>` +
    `<circle cx="100" cy="70" r="49" fill="${peau}"/>` +
    (teinte && !p.dos ? `<circle cx="100" cy="70" r="49" fill="${teinte}" opacity=".32"/>` : '') +
    (p.dos
      ? cheveuxArriere(p.coif, p.coul) + (p.coif === 'chauve' ? '' : `<path d="M50 78C42 6 158 6 150 78Q146 104 100 106Q54 104 50 78Z" fill="${p.coul}"/>`)
      : cheveuxAvant(p.coif, p.coul) + dessinerSourcils(emo[2]) + dessinerYeux(emo[1]) + trait('M98 83Q100 86 103 83', 3, 'rgba(60,30,15,.55)') + dessinerBouche(emo[3]) + accessoire(p.acc) + dessinerExtras(extras));
  const corps =
    trait('M86 206V268M114 206V268', 25, '#3D4F66') +
    '<ellipse cx="82" cy="282" rx="18" ry="10" fill="#2B2320"/><ellipse cx="118" cy="282" rx="18" ry="10" fill="#2B2320"/>' +
    `<rect x="89" y="108" width="22" height="26" fill="${peau}"/><rect x="66" y="126" width="68" height="88" rx="17" fill="${p.chandail}"/>` +
    '<path d="M68 200H132V206Q132 216 122 216H78Q68 216 68 206Z" fill="#3D4F66"/>';
  // Les bras passent devant la tête seulement si les mains la touchent.
  let s = p.pose === 'tete' ? corps + tete + brasSvg : corps + brasSvg + tete;
  if (p.pose === 'moi' || p.pose === 'ventre') s = corps + tete + brasSvg;
  if (p.objet) {
    const t = (x, y, n) => `<text x="${x}" y="${y}" font-size="${n}" text-anchor="middle" dominant-baseline="central">${echapper(p.objet)}</text>`;
    if (p.cadre === 'tete') s += '<circle cx="146" cy="112" r="25" fill="#fff" stroke="#5B7C93" stroke-width="3"/>' + t(146, 113, 30);
    else if (p.pose === 'tient') s += t(100, 178, 56);
    else s += '<circle cx="174" cy="' + (p.pose === 'bas' || p.pose === 'ventre' || p.pose === 'moi' ? 34 : 180) + '" r="28" fill="#fff" stroke="#5B7C93" stroke-width="3"/>' + t(174, p.pose === 'bas' || p.pose === 'ventre' || p.pose === 'moi' ? 35 : 181, 33);
  }
  return s;
}
const dessinerRonds = r => (r || []).map(o => `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="none" stroke="#fff" stroke-width="11"/><circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${o.c}" fill-opacity=".38" stroke="${o.c}" stroke-width="6"/>`).join('');

/* Petits dessins maison, pour ce que les émojis n'ont pas. */
const DESSINS = {
  oui: '<circle cx="50" cy="50" r="42" fill="#3FA34D"/><path d="M28 52L44 68L73 35" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>',
  non: '<circle cx="50" cy="50" r="42" fill="#D63A3A"/><path d="M33 33L67 67M67 33L33 67" stroke="#fff" stroke-width="11" stroke-linecap="round"/>',
  stop: '<path d="M33 6H67L94 33V67L67 94H33L6 67V33Z" fill="#D63A3A"/><text x="50" y="52" font-size="25" font-weight="700" font-family="sans-serif" fill="#fff" text-anchor="middle" dominant-baseline="central">STOP</text>',
  pause: '<circle cx="50" cy="50" r="42" fill="#2C7FD1"/><path d="M39 32V68M61 32V68" stroke="#fff" stroke-width="11" stroke-linecap="round"/>',
  encore: '<circle cx="50" cy="50" r="42" fill="#2C7FD1"/><path d="M50 27V73M27 50H73" stroke="#fff" stroke-width="12" stroke-linecap="round"/>',
  fini: '<rect x="10" y="12" width="80" height="76" rx="10" fill="#fff" stroke="#5F6B73" stroke-width="5"/><path d="M26 36H74M26 52H74M26 68H50" stroke="#B7C2C9" stroke-width="6" stroke-linecap="round"/><path d="M48 66L62 80L92 44" fill="none" stroke="#3FA34D" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>',
  eau: '<path d="M24 12H76L69 90H31Z" fill="#EAF5FC" stroke="#4A7896" stroke-width="4" stroke-linejoin="round"/><path d="M28 34H72L67 86H33Z" fill="#5DB4EC"/>',
  jus: '<path d="M24 22H76L69 92H31Z" fill="#FFF6E5" stroke="#9A6A20" stroke-width="4" stroke-linejoin="round"/><path d="M28 38H72L67 88H33Z" fill="#F59A23"/><path d="M52 60L64 6H78" fill="none" stroke="#D63A3A" stroke-width="5"/>',
  brossedents: '<rect x="8" y="52" width="84" height="12" rx="6" fill="#2C7FD1"/><path d="M12 52V34H40V52" fill="#EAF5FC" stroke="#4A7896" stroke-width="3"/><path d="M19 36V52M26 36V52M33 36V52" stroke="#4A7896" stroke-width="2"/><path d="M11 33Q16 20 26 25T42 32Z" fill="#7ED0C0"/>',
  brosse: '<rect x="54" y="43" width="42" height="14" rx="7" fill="#8A5433"/><rect x="6" y="32" width="54" height="26" rx="13" fill="#B97A4C"/><path d="M16 58V74M25 58V76M34 58V76M43 58V76M51 57V73" stroke="#2B2320" stroke-width="3.500" stroke-linecap="round"/>',
  balancoire: '<path d="M12 92L26 10H74L88 92" fill="none" stroke="#8A5433" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 12V66M62 12V66" stroke="#5F6B73" stroke-width="3"/><rect x="31" y="64" width="38" height="8" rx="3" fill="#D63A3A"/>',
  glissade: '<path d="M22 18V92M38 18V92M22 36H38M22 54H38M22 72H38" stroke="#5F6B73" stroke-width="5" stroke-linecap="round"/><path d="M36 22Q52 26 60 56T94 88" fill="none" stroke="#F2A51F" stroke-width="13" stroke-linecap="round"/>',
  trampoline: '<ellipse cx="50" cy="58" rx="42" ry="13" fill="#2B3A44" stroke="#2C7FD1" stroke-width="6"/><path d="M16 66V88M84 66V88M50 73V92" stroke="#5F6B73" stroke-width="5" stroke-linecap="round"/><path d="M50 42V12M38 24L50 11L62 24" fill="none" stroke="#3FA34D" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  pantalon: '<path d="M26 10H74L82 92H58L50 42L42 92H18Z" fill="#3F6EA5" stroke="#28476B" stroke-width="3" stroke-linejoin="round"/><path d="M26 20H74" stroke="#28476B" stroke-width="3"/>',
  culotte: '<path d="M12 28H88L84 50Q62 54 58 76H42Q38 54 16 50Z" fill="#8CC5EE" stroke="#356C94" stroke-width="3.500" stroke-linejoin="round"/><path d="M13 37H87" stroke="#356C94" stroke-width="2.500"/>',
  pyjama: '<path d="M30 8L50 18L70 8L92 30L78 42L73 36V56H27V36L22 42L8 30Z" fill="#8E7CC9" stroke="#55458F" stroke-width="3" stroke-linejoin="round"/><path d="M29 60H71L74 94H56L50 72L44 94H26Z" fill="#8E7CC9" stroke="#55458F" stroke-width="3" stroke-linejoin="round"/><g fill="#FFE083"><circle cx="40" cy="32" r="3.500"/><circle cx="60" cy="44" r="3.500"/><circle cx="38" cy="76" r="3"/><circle cx="62" cy="80" r="3"/></g>',
  couche: '<path d="M8 26H92V44Q66 48 62 78H38Q34 48 8 44Z" fill="#fff" stroke="#5B7C93" stroke-width="4" stroke-linejoin="round"/><path d="M8 30H22V40H8ZM78 30H92V40H78Z" fill="#8CC5EE"/>',
  bulles: '<g fill="#DDF1FC" stroke="#4BA3E3" stroke-width="4"><circle cx="36" cy="60" r="26"/><circle cx="72" cy="34" r="18"/><circle cx="78" cy="76" r="11"/><circle cx="38" cy="18" r="9"/></g>',
  pansement: '<g transform="rotate(-35 50 50)"><rect x="6" y="34" width="88" height="32" rx="16" fill="#E8B98D" stroke="#A8733F" stroke-width="3"/><rect x="36" y="34" width="28" height="32" fill="#F6DDC4"/><g fill="#A8733F"><circle cx="44" cy="44" r="2.500"/><circle cx="56" cy="44" r="2.500"/><circle cx="44" cy="56" r="2.500"/><circle cx="56" cy="56" r="2.500"/></g></g>',
  boutonmontrer: '<circle cx="50" cy="24" r="15" fill="#F3C9A2"/><path d="M34 44H66V72H59V94H41V72H34Z" fill="#2F8F73"/><circle cx="50" cy="58" r="14" fill="#E23B3B" fill-opacity=".45" stroke="#E23B3B" stroke-width="5"/>',
};

/* Dessine n'importe quel pictogramme : émoji, dessin, couleur, nombre, photo ou personnage. */
function dessinerPicto(d, look, cadreForce) {
  const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`;
  if (d.photo) return svg('0 0 200 200', `<image href="${echapper(d.photo)}" width="200" height="200" preserveAspectRatio="xMidYMid slice"/>` + dessinerRonds(d.ronds));
  if (d.perso) {
    const p = Object.assign({}, look, d.perso);
    return svg(CADRES[cadreForce || p.cadre] || CADRES.buste, dessinerPerso(p) + dessinerRonds(p.ronds));
  }
  if (d.dessin) return svg('0 0 100 100', DESSINS[d.dessin] || '');
  if (d.couleur) return svg('0 0 100 100', `<circle cx="50" cy="50" r="40" fill="${d.couleur}" stroke="#5F6B73" stroke-width="2.500"/>`);
  return svg('0 0 100 100', `<text x="50" y="53" font-size="${d.nombre ? 72 : 76}" font-weight="700" font-family="sans-serif" fill="#1F3A4D" text-anchor="middle" dominant-baseline="central">${echapper(d.nombre || d.emoji || '')}</text>`);
}

/* Trouve la partie du corps touchée, pour dire « J'ai mal … ». */
function partieDuCorps(x, y, p) {
  const d = (a, b) => Math.hypot(x - a, y - b);
  const segment = (a, b) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    return d(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]));
  };
  const bras = BRAS[p.pose] || BRAS.bas;
  if (bras.some(a => d(a[2][0], a[2][1]) < 16)) return 'à la main';
  if (d(100, 70) < 60) {
    if (p.dos) return y > 95 ? 'à la nuque' : 'à la tête';
    if (d(50, 74) < 14 || d(150, 74) < 14) return "à l'oreille";
    if (d(81, 72) < 14 || d(119, 72) < 14) return "à l'œil";
    if (d(100, 81) < 9) return 'au nez';
    if (Math.abs(x - 100) < 22 && y > 88 && y < 110) return 'à la bouche';
    if (y < 60) return 'à la tête';
    if (y < 110) return 'à la joue';
  }
  if (Math.abs(x - 100) < 20 && y >= 106 && y < 134) return p.dos ? 'à la nuque' : 'à la gorge';
  if (Math.abs(x - 100) > 33 && bras.some(a => Math.min(segment(a[0], a[1]), segment(a[1], a[2])) < 16)) return 'au bras';
  if (Math.abs(x - 100) < 42) {
    if (y < 136 && y > 110) return "à l'épaule";
    if (p.dos && y >= 136 && y < 196) return 'au dos';
    if (p.dos && y >= 196 && y < 222) return 'aux fesses';
    if (y >= 136 && y < 162) return 'à la poitrine';
    if (y >= 162 && y < 202) return 'au ventre';
    if (y >= 202 && y < 220) return 'en bas du ventre';
    if (y >= 220 && y < 232) return 'à la jambe';
    if (y >= 232 && y < 254) return 'au genou';
    if (y >= 254 && y < 270) return 'à la jambe';
    if (y >= 270 && y < 298) return 'au pied';
  }
  return '';
}
