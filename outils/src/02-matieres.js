// ============================================================
// MATIÈRES DE LA VILLE : images de donnees/mat, fabriquées par outils/atelier/matieres.py
// ============================================================
// chaque matière a deux images : couleur (-c), et (-d) quatre quarts : pente x, pente y, rugosité, hauteur
const PHOTOS=['enduit','bloc','tuile','planche','pave','brique','dalle','toile','terre','taille','paille'];
// matières des bâtiments
const VM={ENDUIT:0,PIERRE:1,TUILE:2,BOIS:3,PAVE:4,BRIQUE:5,DALLE:6,TOILE:7,TERRE:8,VITRE:9,FER:10,FEUILLE:11,CUIVRE:12,LUMIERE:13,CORDE:14,PORTE:15,EAU:16,HERBE:17,TAILLE:18,PAILLE:19};
// image, répétitions par mètre, rugosité ajoutée, force du relief
const VMT=new Float32Array([
 0,.36,0,.9,   1,.42,0,1.1,  2,.625,0,1.15, 3,.55,0,1.0, 4,.62,-.05,1.15, 5,1.28,0,1.0, 6,.36,-.05,1.15, 7,.95,0,.7, 8,.9,0,.8,
 0,1,0,0,      8,2,0,.35,    8,1,0,0,       8,1.2,0,.5,  0,1,0,0,         7,4,0,.6,     3,.62,-.08,1.0, 0,1,0,0,    8,.45,0,1.0, 9,.55,0,1.0, 10,.85,0,1.1]);
// la couleur vient de l'objet ; la photo n'apporte que ses nuances (elle est divisée par sa couleur moyenne) : force, lissage, part de couleur gardée ; puis profondeur du creusement en mètres
const VMK=new Float32Array([
 1.02,.45,.60,0,  1.0,.28,.60,.020, 1.10,0,.85,.050, 1.0,0,.60,0,  1.10,.10,.40,.022, 1.0,0,.70,.010, 1.0,.12,.65,.028, 1.0,0,.40,0, 1.0,0,.50,0,
 1,1,0,0,         1,.5,0,0,         1,1,0,0,         1,.4,0,0,     1,1,0,0,           1,0,.5,0,       1.0,0,.60,0,      1,1,0,0,    1.3,0,.9,0,  1.04,.25,.60,0,  1.2,0,.9,0]);

