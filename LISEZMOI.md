# L'Ombre de Sarrane

**Jouer : https://jpotron.github.io/ombre-de-sarrane/** · **Application Android : https://github.com/jpotron/ombre-de-sarrane/releases/latest/download/Ombre-de-Sarrane.apk**

Jeu d'infiltration et d'action en 3D dans une ville imaginaire : escalade par les prises, grappin, saut de l'ange dans les charrettes de foin, course sur les toits, poursuites dans les rues, assassinats et duels au sabre. Moteur maison en WebGL2, sans bibliothèque : ville, personnages, animations, matières et musique sont générés par le code.

- `index.html` : le jeu assemblé. Ne pas le modifier à la main : changer `outils/src/*.js` ou `outils/shell.html`, puis lancer `python outils/assembler.py`.
- `outils/src/` : 04 ville, prises et collisions, 04b charrettes de foin et chemins dans les rues, 05 rendu, 06 animations, 09 escalade, sauts et grappin, 10 combat, 10b pied, dagues, fumigènes et harpon, 11 gardes et poursuite, 12 sons et musique, 13 contrats, 14 joueur et caméra.
- `donnees/personnages.bin` : maillages des sept personnages, calculés à l'avance. S'il manque, le téléphone les sculpte lui-même (plus long). À refaire si `03-mesh.js` change ; changer alors aussi `LOURD` dans `sw.js`.
- `sw.js` : hors ligne. Changer `JEU` à chaque mise à jour ; `LOURD` seulement si `donnees/` change.
- `android/` : application (paquet `com.potronjm.sarrane`, Android 8 ou plus). À l'ouverture, elle compare ses fichiers à ceux de GitHub et ne télécharge que ce qui a changé : **publier le site suffit**. L'APK n'est à refaire que si `android/` change : augmenter alors `V` dans `android/fabriquer.sh` et dans `Publier.cmd`.
- Clé de signature : `E:\JM\Outils\Android\cle\sarrane.jks`. **À sauvegarder, jamais dans un dépôt**.
