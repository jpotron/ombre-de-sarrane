#!/bin/sh
# Refait le héros de A à Z (environ 8 minutes). Il faut : pip install bpy numpy numba scipy opencv-python rectpack pillow
# et le corps de base (CC0) : git clone https://github.com/makehumancommunity/makehuman
cd "$(dirname "$0")" && mkdir -p tmp && set -e
python3 corps.py                      # visage et corps, mis à la pose de repos du jeu
python3 habits1.py                    # pourpoint, manches, chausses (tissu simulé)
python3 habits2.py                    # pans du manteau, mantelet, capuche (tissu simulé)
python3 habits3.py                    # cuir, métal, corde, écharpe, cape ; assemble tout
python3 texture.py 2048               # couleurs, reliefs, usure
python3 finition.py                   # allège, calcule les creux sombres, écrit heros.bin
cp tmp/heros.bin ../../../donnees/heros.bin
python3 -c "
from PIL import Image
for n,q in(('c',90),('d',93)): Image.open(f'tmp/heros-{n}.png').save(f'../../../donnees/mat/heros-{n}.webp',quality=q,method=6,exact=True)"
echo "Fini. Un de ces fichiers a changé : donner une nouvelle valeur à LOURD et à VERSION dans sw.js."
