# Vraies parties jouées toutes seules. D'abord : node outils/assembler.mjs essai, puis node "../Moteur commun/outils/serveur.mjs" . 8788
# sh outils/partie.sh contrat <0 à 4> [niveau] [LxH] [facile|normal|expert]   : un contrat entier (4 : balade)
# sh outils/partie.sh doigts [niveau] [LxH]                                   : tous les boutons au doigt, pause, défaite, recommencer, menu
cd "$(dirname "$0")/.."; if [ "$1" = doigts ]; then q=$2; t=$3; A="return (await import('/outils/doigts.js')).doigts()"; else q=$3; t=$4; A="return (await import('/outils/joue.js')).joue($2,'${5:-normal}',$([ "$2" = 4 ] && echo 70 || echo 240),{max:32000,fin:4500})"; fi
MAX=58 MOB=1 node "../Moteur commun/outils/banc.mjs" "http://localhost:8788/essai.html?q=${q:-leger}" ${t:-640x320} attendre:1200 "for(let i=0;i<300&&!(window.__G&&window.__G('G').ready);i++)await new Promise(r=>setTimeout(r,100));$A" 2>&1 | grep -v "favicon\|vibrate\|AudioContext"
