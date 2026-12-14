# Communication Facile

Application Android de communication par pictogrammes, en français, avec la voix de la tablette.
Pour les personnes autistes ou qui ont de la difficulté à parler.

## Installer sur la tablette

1. Sur la tablette, touche ce lien : **[Télécharger l'application](https://github.com/DjiZoN/CommunicationFacile/releases/latest/download/CommunicationFacile.apk)**
2. Ouvre le fichier téléchargé.
3. Si Android le demande, active **Autoriser cette source**, puis reviens en arrière.
4. Touche **Installer**.

## Mettre à jour

Quand un point bleu 🔵 apparaît à côté de **Parents** :

1. Garde le doigt appuyé sur **Parents**.
2. Touche **Mettre à jour**, puis confirme dans la fenêtre d'Android.

Les pictogrammes créés et les réglages sont gardés. **Ne désinstalle pas l'application** : ils seraient effacés.

## Sécurité et vie privée

- Les photos, les créations et les réglages restent sur la tablette. Internet sert seulement aux mises à jour.
- Avant d'installer une mise à jour, l'application vérifie l'empreinte SHA-256 du fichier, que c'est bien la même application, que la version est plus récente et que la signature est la même. Android vérifie aussi la signature.

## Pour la personne qui développe

- Écrans et pictogrammes : `app/src/main/assets` (la liste est dans `data.js`).
- Fabriquer l'APK : `fabriquer-apk.ps1`. Publier une version : `publier.ps1 -Notes "Ce qui a changé"`.
- `cle.keystore` et `cle-motdepasse.txt` sont secrets et ne sont pas dans ce dépôt. En garder une copie en lieu sûr : sans eux, aucune mise à jour n'est possible.
