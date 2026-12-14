'use strict';
/* LISTE DES PICTOGRAMMES
   Une ligne = image | texte affiché | ce que la voix dit (facultatif)
   Image :  un émoji                       🍎
            #nom                           dessin maison (voir DESSINS dans perso.js)
            c:#RRVVBB                      pastille de couleur
            n:5                            nombre ou lettre
            @emotion,pose,objet,cadre      personnage
            !x,y;emotion;cadre[;dos]       personnage avec un rond rouge
   {content/contente} : accord garçon / fille (réglage dans Parents). */

const CATEGORIES = [
['base', 'Base', '⭐', '#2F6FB0', `
#oui|Oui
#non|Non
@content,moi|Je veux
@fache,stop|Je ne veux pas
#encore|Encore
#fini|C'est fini
#stop|Stop
@peur,haut|Aide-moi
⏳|Attends
#pause|Une pause|Je veux une pause
@content,salut|Bonjour
👋|Au revoir
🙏|S'il te plaît
@joyeux,tient,💐|Merci
@joyeux,moi,👍|J'aime
@degout,stop,👎|Je n'aime pas
@confus,ouvert|Je ne sais pas
@confus,tete|Je ne comprends pas
👉|Toi
@content,moi|Moi
🤲|Donne-moi
👀|Regarde
👂|Écoute-moi
📍|Où ?
❓|Quoi ?|C'est quoi ?
👤|Qui ?|C'est qui ?
🕐|Quand ?
🤔|Pourquoi ?
➕|Plus
➖|Moins
🆗|D'accord
@triste,bas|Pardon`],
['besoins', 'Besoins', '✋', '#B5651D', `
🚽|Toilette|aller aux toilettes
@content,ventre,🍽️|J'ai faim
@neutre,tient,🥛|J'ai soif
@fatigue,bas|Je suis fatigué|Je suis {fatigué/fatiguée}
🛏️|Dormir
@inquiet,haut,✋|J'ai besoin d'aide
@inquiet,tete,🔊|Trop de bruit|Il y a trop de bruit
🎧|Coquilles|mes coquilles anti-bruit
@inquiet,tete,💡|Trop de lumière|Il y a trop de lumière
@inquiet,stop,👥|Trop de monde|Il y a trop de monde
🤫|Silence|du silence
🚪|Être seul|être {seul/seule}
🤗|Un câlin
@neutre,stop|Ne me touche pas
🥵|J'ai chaud
🥶|J'ai froid
🧸|Mon toutou
🛋️|Me reposer
🌬️|Respirer|respirer doucement
🚶|Bouger
🌳|Aller dehors
🏠|Aller à la maison
💊|Médicament|mon médicament
👕|Me changer
#couche|Couche|changer ma couche
📱|Tablette|la tablette
💧|Boire
🧣|Couverture|ma couverture
🔇|Moins fort|moins fort, s'il te plaît
@inquiet,bas,🔄|Ça a changé|Je n'aime pas le changement`],
['emotions', 'Émotions', '🙂', '#B8860B', `
@content,,,tete|Content|Je suis {content/contente}
@joyeux,,,tete|Très content|Je suis très {content/contente}
@triste,,,tete|Triste|Je suis triste
@pleure,,,tete|Je pleure
@fache,,,tete|Fâché|Je suis {fâché/fâchée}
@frustre,,,tete|Frustré|Je suis {frustré/frustrée}
@peur,,,tete|J'ai peur
@inquiet,,,tete|Inquiet|Je suis {inquiet/inquiète}
@surpris,,,tete|Surpris|Je suis {surpris/surprise}
@calme,,,tete|Calme|Je suis calme
@excite,,,tete|Excité|Je suis {excité/excitée}
@fatigue,,,tete|Fatigué|Je suis {fatigué/fatiguée}
@malade,,,tete|Malade|Je suis malade
@douleur,,,tete|J'ai mal
@confus,,,tete|Mêlé|Je suis {mêlé/mêlée}
@gene,,,tete|Gêné|Je suis {gêné/gênée}
@degout,,,tete|Ça me dégoûte
@amour,,,tete|Je t'aime
@fier,,,tete|Fier|Je suis {fier/fière}
@neutre,,,tete|Ça va|Ça va
@triste,bas,👥|Je m'ennuie de toi
@neutre,bas,🥱|Je m'ennuie
@fache,haut|Je vais exploser|Je suis trop {fâché/fâchée}, j'ai besoin de me calmer
@triste,ouvert,💔|J'ai de la peine`],
['mal', "J'ai mal", '🩹', '#C03A3A', `
*montrer|Montrer où|Montre où tu as mal
!100,34;douleur;tete|Tête|J'ai mal à la tête
!81,72;douleur;tete|Œil|J'ai mal à l'œil
!148,74;douleur;tete|Oreille|J'ai mal à l'oreille
!100,84;douleur;tete|Nez|J'ai mal au nez
!100,99;douleur;tete|Dents|J'ai mal aux dents
!100,122;douleur;buste|Gorge|J'ai mal à la gorge
!100,150;douleur;buste|Poitrine|J'ai mal à la poitrine
!100,182;douleur;buste|Ventre|J'ai mal au ventre
!100,168;douleur;buste;dos|Dos|J'ai mal au dos
!144,166;douleur;buste|Bras|J'ai mal au bras
!150,200;douleur;jambes|Main|J'ai mal à la main
!114,262;douleur;jambes|Jambe|J'ai mal à la jambe
!114,242;douleur;jambes|Genou|J'ai mal au genou
!118,282;douleur;jambes|Pied|J'ai mal au pied
!100,207;douleur;jambes;dos|Fesses|J'ai mal aux fesses
@malade,ventre|Mal au cœur|J'ai mal au cœur
🤮|Vomir|J'ai envie de vomir
@fievre,,,tete|Fièvre|Je fais de la fièvre
🤧|Rhume|J'ai le rhume
😷|Je tousse
@confus,tete,💫|Étourdi|Je suis {étourdi/étourdie}
@frustre,ventre,🐜|Ça pique|Ça me pique
🩸|Je saigne
#pansement|Pansement|un pansement
💊|Médicament|un médicament
🧊|De la glace
👩‍⚕️|Médecin|voir le médecin
🤏|Un peu mal|J'ai un peu mal
@pleure,haut|Très mal|J'ai très mal
#oui|Je vais mieux`],
['nourriture', 'Nourriture', '🍎', '#3B7D2A', `
🍳|Déjeuner|le déjeuner
🥪|Dîner|le dîner
🍽️|Souper|le souper
🍪|Collation|une collation
🍞|Pain|du pain
🥣|Céréales|des céréales
🥞|Crêpes|des crêpes
🥚|Œuf|un œuf
🥓|Bacon|du bacon
🧀|Fromage|du fromage
🍝|Pâtes|des pâtes
🍕|Pizza|de la pizza
🍔|Hamburger|un hamburger
🌭|Hot-dog|un hot-dog
🍟|Frites|des frites
🍗|Poulet|du poulet
🥩|Viande|de la viande
🐟|Poisson|du poisson
🍚|Riz|du riz
🍲|Soupe|de la soupe
🥗|Salade|de la salade
🥕|Carottes|des carottes
🥦|Brocoli|du brocoli
🥒|Concombre|du concombre
🍅|Tomate|une tomate
🌽|Maïs|du maïs
🥔|Patate|des patates
🍎|Pomme|une pomme
🍌|Banane|une banane
🍊|Orange|une orange
🍓|Fraises|des fraises
🍇|Raisins|des raisins
🍉|Melon d'eau|du melon d'eau
🍐|Poire|une poire
🍍|Ananas|de l'ananas
🥜|Arachides|du beurre d'arachide
🍪|Biscuit|un biscuit
🧁|Petit gâteau|un petit gâteau
🍰|Gâteau|du gâteau
🍫|Chocolat|du chocolat
🍬|Bonbon|un bonbon
🍦|Crème glacée|de la crème glacée
🍿|Popcorn|du popcorn
🍯|Miel|du miel
🥄|Cuillère|une cuillère
🍴|Fourchette|une fourchette
@degout,,,tete|C'est pas bon|Ce n'est pas bon
😋|C'est bon
🔥|C'est trop chaud
@content,ventre|Je n'ai plus faim`],
['boissons', 'Boissons', '🥤', '#1F7A8C', `
#eau|Eau|de l'eau
🥛|Lait|du lait
#jus|Jus|du jus
🍊|Jus d'orange|du jus d'orange
🍎|Jus de pomme|du jus de pomme
🍫|Lait au chocolat|du lait au chocolat
☕|Chocolat chaud|un chocolat chaud
🥤|Boisson gazeuse|une boisson gazeuse
🍓|Smoothie|un smoothie
🍵|Tisane|une tisane
🍼|Biberon|un biberon
🧊|Glaçons|avec des glaçons`],
['hygiene', 'Hygiène', '🛁', '#2A8C82', `
🚽|Toilette|aller aux toilettes
💧|Pipi|J'ai envie de pipi
💩|Caca|J'ai envie de caca
🧻|Papier|du papier de toilette
🧼|Laver les mains|me laver les mains
🛁|Bain|prendre un bain
🚿|Douche|prendre une douche
#brossedents|Brosser les dents|me brosser les dents
🧴|Shampoing|du shampoing
#brosse|Cheveux|me brosser les cheveux
🤧|Moucher|me moucher
✂️|Ongles|couper mes ongles
💇|Coiffeur|aller chez le coiffeur
#couche|Couche|changer ma couche
👕|Linge propre|du linge propre
💦|Je suis mouillé|Je suis {mouillé/mouillée}
🧽|C'est sale
✨|C'est propre
🌡️|Trop chaud|L'eau est trop chaude
❄️|Trop froid|L'eau est trop froide`],
['vetements', 'Vêtements', '👕', '#7253A8', `
👕|Chandail|mon chandail
#pantalon|Pantalon|mon pantalon
🩳|Short|mon short
👗|Robe|ma robe
#culotte|Sous-vêtement|mon sous-vêtement
🧦|Bas|mes bas
👟|Souliers|mes souliers
🥾|Bottes|mes bottes
🧥|Manteau|mon manteau
🧢|Casquette|ma casquette
👒|Chapeau|mon chapeau
🧤|Mitaines|mes mitaines
🧣|Foulard|mon foulard
#pyjama|Pyjama|mon pyjama
👙|Maillot|mon maillot de bain
👓|Lunettes|mes lunettes
🕶️|Lunettes de soleil|mes lunettes de soleil
🎒|Sac à dos|mon sac à dos
@frustre,ventre,👕|Ça gratte|Mon linge gratte
@frustre,bas,🤏|Trop serré|C'est trop serré
#oui|Mettre
#non|Enlever`],
['personnes', 'Personnes', '👪', '#B0527C', `
👩|Maman
👨|Papa
👵|Grand-maman
👴|Grand-papa
👦|Frère|mon frère
👧|Sœur|ma sœur
👶|Bébé|le bébé
👪|Famille|ma famille
🧔|Oncle|mon oncle
👱‍♀️|Tante|ma tante
🧒|Ami|mon ami
👫|Mes amis
👩‍🏫|Professeur|mon professeur
🧑|Éducatrice|mon éducatrice
👩‍⚕️|Médecin|le médecin
🦷|Dentiste|le dentiste
👮|Police|la police
👨‍🚒|Pompier|le pompier
🚌|Chauffeur|le chauffeur d'autobus
🐶|Mon chien
🐱|Mon chat`],
['actions', 'Actions', '🏃', '#A34E1E', `
🍽️|Manger
🥤|Boire
🛏️|Dormir
🎲|Jouer
🚶|Marcher
🏃|Courir
🤸|Sauter
🪑|M'asseoir
💃|Danser
🎤|Chanter
👀|Regarder
👂|Écouter
📖|Lire
✏️|Écrire
🖍️|Dessiner
✂️|Découper
🧩|Faire un casse-tête
🍳|Cuisiner
🧹|Ranger
🚪|Ouvrir
🔒|Fermer
🎁|Donner
🤲|Prendre
🔍|Chercher
🚗|Partir
↩️|Revenir
💬|Parler
📞|Téléphoner
🏊|Nager
🔄|Changer
▶️|Commencer
⏹️|Arrêter`],
['jeux', 'Jeux', '⚽', '#2C7A4B', `
📱|Tablette|la tablette
📺|Télévision|la télévision
🎮|Jeu vidéo|un jeu vidéo
🎵|Musique|de la musique
🧱|Blocs|les blocs
🧩|Casse-tête|un casse-tête
🚗|Autos|les petites autos
🚂|Train|le train
🧸|Toutou|mon toutou
⚽|Ballon|le ballon
🖍️|Colorier
🎨|Peinture|de la peinture
📚|Livre|un livre
🎲|Jeu de société|un jeu de société
#bulles|Bulles|des bulles
#balancoire|Balançoire|la balançoire
#glissade|Glissade|la glissade
#trampoline|Trampoline|le trampoline
🚲|Vélo|le vélo
🏖️|Sable|le carré de sable
🛷|Traîneau|le traîneau
⛄|Bonhomme de neige|un bonhomme de neige
🎬|Film|un film
🙈|Cachette|jouer à la cachette
👥|Avec toi|avec toi
🔁|À mon tour|C'est à mon tour`],
['sorties', 'Sorties', '📍', '#A0522D', `
🏠|Maison|à la maison
🏫|École|à l'école
🌳|Parc|au parc
🛒|Épicerie|à l'épicerie
🏬|Magasin|au magasin
🍔|Restaurant|au restaurant
🏊|Piscine|à la piscine
🏖️|Plage|à la plage
🎬|Cinéma|au cinéma
📚|Bibliothèque|à la bibliothèque
🦁|Zoo|au zoo
🏥|Hôpital|à l'hôpital
🦷|Dentiste|chez le dentiste
👵|Grand-maman|chez grand-maman
🧒|Chez un ami|chez un ami
🌲|Forêt|dans la forêt
⛺|Camping|au camping
🎡|Manèges|aux manèges
🚗|Auto|en auto
🚌|Autobus|en autobus
✈️|Avion|en avion
🚲|Vélo|en vélo
🎂|Fête|à une fête`],
['ecole', 'École', '🎒', '#3A6EA5', `
👩‍🏫|Professeur|mon professeur
📖|Lecture|la lecture
✏️|Crayon|un crayon
📓|Cahier|mon cahier
🔢|Maths|les mathématiques
🎨|Arts|les arts
🎵|Musique|la musique
⚽|Gym|l'éducation physique
💻|Ordinateur|l'ordinateur
#glissade|Récréation|la récréation
🥪|Dîner|le dîner
🚌|Autobus|l'autobus
📏|Règle|une règle
✂️|Ciseaux|des ciseaux
🎒|Sac d'école|mon sac d'école
✋|J'ai une question
#fini|J'ai fini
@confus,tete|C'est difficile
👍|C'est facile
🤫|Coin calme|aller au coin calme
🗓️|Horaire|voir mon horaire`],
['maison', 'Maison', '🏠', '#8A5A2B', `
🛏️|Ma chambre
🍳|Cuisine|la cuisine
🛋️|Salon|le salon
🛁|Salle de bain|la salle de bain
🌳|La cour
🚪|Porte|la porte
💡|Lumière|la lumière
🌙|Éteindre|éteindre la lumière
📺|Télévision|la télévision
🪑|Chaise|une chaise
🛌|Oreiller|mon oreiller
🧸|Mes jouets
🔑|Clé|la clé
📞|Téléphone|le téléphone
🔌|Charger|charger la tablette
🧺|Linge sale|le linge sale
🗑️|Poubelle|la poubelle
🕯️|Ça sent fort`],
['animaux', 'Animaux', '🐶', '#6B7A1E', `
🐶|Chien|un chien
🐱|Chat|un chat
🐰|Lapin|un lapin
🐹|Hamster|un hamster
🐦|Oiseau|un oiseau
🐟|Poisson|un poisson
🐢|Tortue|une tortue
🐴|Cheval|un cheval
🐮|Vache|une vache
🐷|Cochon|un cochon
🐑|Mouton|un mouton
🐔|Poule|une poule
🦆|Canard|un canard
🦁|Lion|un lion
🐯|Tigre|un tigre
🐘|Éléphant|un éléphant
🦒|Girafe|une girafe
🐵|Singe|un singe
🐻|Ours|un ours
🐺|Loup|un loup
🦊|Renard|un renard
🐸|Grenouille|une grenouille
🐍|Serpent|un serpent
🦋|Papillon|un papillon
🐝|Abeille|une abeille
🕷️|Araignée|une araignée
🦖|Dinosaure|un dinosaure
🐬|Dauphin|un dauphin
🦈|Requin|un requin`],
['temps', 'Météo et temps', '☀️', '#2878A8', `
☀️|Soleil|Il fait soleil
☁️|Nuages|C'est nuageux
🌧️|Pluie|Il pleut
❄️|Neige|Il neige
⛈️|Orage|Il y a un orage
💨|Vent|Il vente
🌈|Arc-en-ciel|un arc-en-ciel
🌅|Matin|le matin
🕛|Midi|le midi
🌙|Nuit|la nuit
⏰|Maintenant
⏳|Bientôt
⏮️|Avant
⏭️|Après
📅|Aujourd'hui
➡️|Demain
⬅️|Hier
🎂|Ma fête
🎄|Noël
🎃|Halloween
🐣|Pâques`],
['couleurs', 'Couleurs et nombres', '🎨', '#A8478C', `
c:#E23B3B|Rouge
c:#F07F23|Orange
c:#F2C318|Jaune
c:#3FA34D|Vert
c:#2C7FD1|Bleu
c:#7E57C2|Mauve
c:#E36BA7|Rose
c:#8A5433|Brun
c:#2B2B2B|Noir
c:#9A9A9A|Gris
c:#FFFFFF|Blanc
n:0|Zéro
n:1|Un
n:2|Deux
n:3|Trois
n:4|Quatre
n:5|Cinq
n:6|Six
n:7|Sept
n:8|Huit
n:9|Neuf
n:10|Dix
🐘|Gros
🐜|Petit
🐇|Vite
🐌|Lentement`],
['mes', 'Mes pictos', '💛', '#555F66', ''],
];

/* Émojis proposés dans l'onglet « Objet » du créateur. */
const OBJETS = '🍎 🍌 🍪 🍕 🍽️ 🥛 💊 🚽 🛁 🛏️ 🧸 📱 📺 🎮 🎧 🎵 📖 ✏️ 🎨 ⚽ 🚲 🚗 🚌 🏠 🏫 🌳 🏥 👕 👟 🧥 🎁 🎂 🐶 🐱 👩 👨 👥 💡 🔊 🤫 🔥 ❄️ ☀️ 🌧️ 🌙 ⏳ ❓ ❤️ 💔 ⚡ 👍 👎'.split(' ');

function lireImage(s) {
  if (s[0] === '#') return { dessin: s.slice(1) };
  if (s[0] === '*') return { dessin: 'bouton' + s.slice(1), action: s.slice(1) };
  if (s.startsWith('c:')) return { couleur: s.slice(2) };
  if (s.startsWith('n:')) return { nombre: s.slice(2) };
  if (s[0] === '@') {
    const [emo, pose, objet, cadre] = s.slice(1).split(',');
    return { perso: { emo, pose: pose || 'bas', objet: objet || '', cadre: cadre || 'buste', ronds: [] } };
  }
  if (s[0] === '!') {
    const [xy, emo, cadre, dos] = s.slice(1).split(';'), [x, y] = xy.split(',').map(Number);
    return { perso: { emo, cadre, pose: 'bas', dos: !!dos, ronds: [{ x, y, r: cadre === 'tete' ? 14 : 18, c: '#E23B3B' }] } };
  }
  return { emoji: s };
}
const PICTOS = [];
for (const [cat, , , , lignes] of CATEGORIES) {
  for (const ligne of lignes.trim().split('\n').filter(Boolean)) {
    const [img, nom, dire] = ligne.split('|');
    PICTOS.push(Object.assign({ id: cat + ':' + nom, cat, nom, dire: dire || nom }, lireImage(img)));
  }
}
