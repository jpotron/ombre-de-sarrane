# L'Ombre de Sarrane

**Jouer : https://jpotron.github.io/ombre-de-sarrane/** · **Application Android : https://github.com/jpotron/ombre-de-sarrane/releases/latest/download/Ombre-de-Sarrane.apk**

Jeu d'infiltration et d'action en 3D dans une ville imaginaire : escalade par les prises, grappin, saut de l'ange dans les charrettes de foin, course sur les toits, poursuites dans les rues, assassinats et duels au sabre. Moteur 3D maison en WebGL2, sans bibliothèque, partagé avec les autres jeux (`E:\JM\Claude\Moteur commun`) : ville, personnages, animations, voix et musique sont générés par le code ; une partie des matières et les ciels viennent de photos libres (voir `CREDITS.md`).

- `index.html` : le jeu assemblé. Ne pas le modifier à la main : changer `outils/src/*.js` ou `outils/shell.html`, puis lancer `node outils/assembler.mjs`.
- `moteur/` : copie du moteur commun (lumière, ombres, image finale, cadence, mise à jour). **Ne jamais la modifier ici** : corriger dans `Moteur commun/moteur`, puis `node outils/partage.mjs copie sarrane` depuis ce dossier.
- `donnees/mat/` : matières (couleur `-c`, relief `-d` en quatre quarts : relief en deux parts, rugosité, hauteur), deux ciels repris de Sang du Fjord, trois rameaux (chêne, frêne, cyprès). Refaites par `outils/atelier/matieres.py` (Blender).
- Qualité : `leger`, `moyen`, `beau`, `ultra`, choisie d'après la puce (`NIVEAUX` dans `outils/src/05-render.js`) ; la finesse s'ajuste toute seule. Essais : `?q=beau`. Lumière, couleurs et exposition de chaque ambiance : `amb` dans `PRESETS`, même fichier.
- `outils/src/` : 04 ville, prises et collisions, 04b charrettes de foin et chemins dans les rues, 02 matières et nuanceurs, 05 rendu, 06 animations, 09 escalade, sauts et grappin, 10 combat, 10b pied, dagues, fumigènes et harpon, 11 gardes et poursuite, 12 sons et musique, 13 contrats, 14 joueur et caméra.
- `donnees/personnages.bin` : maillages des sept personnages, calculés à l'avance. S'il manque, le téléphone les sculpte lui-même (plus long). À refaire si `03-mesh.js` change ; changer alors aussi `LOURD` dans `sw.js`.
- `sw.js` : hors ligne. À chaque mise à jour, donner la même nouvelle valeur à `VERSION` (dans `sw.js`) et à `data-version` (dans `outils/shell.html`), et la date du jour à `data-date` ; réassembler. `LOURD` seulement si un fichier déjà existant de `donnees/` change.
- Contrôler : `node outils/assembler.mjs essai` crée `essai.html` (jamais publié), dont se sert `outils/planche.js` : photos toujours aux mêmes endroits, vitesse d'une image, coût de chaque partie (`detail`). Repères du 2026-12-26 sur ce PC (HD 4000, 1280 × 592) : léger 23 à 28 ms, moyen 33 à 42, beau 50 à 78, ultra 55 à 81 ; l'abbaye en Ultra, fluide sur un Samsung récent, en prend 83.
- `sh outils/partie.sh contrat 0` : un joueur automatique (`outils/joue.js`) joue un contrat entier avec les commandes du jeu ; `sh outils/partie.sh doigts` essaie tous les boutons.
- `android/` : application (paquet `com.potronjm.sarrane`, Android 8 ou plus). À l'ouverture, elle compare ses fichiers à ceux de GitHub et ne télécharge que ce qui a changé : **publier le site suffit**. L'APK n'est à refaire que si `android/` change : augmenter alors `V` dans `android/fabriquer.sh` et dans `Publier.cmd`.
- Clé de signature : `E:\JM\Outils\Android\cle\sarrane.jks`. **À sauvegarder, jamais dans un dépôt**.
