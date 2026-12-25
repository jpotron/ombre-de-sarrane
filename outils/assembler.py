# Assemble le jeu : shell.html + src/*.js -> ../index.html      (python outils/assembler.py)
import glob, os
d = os.path.dirname(os.path.abspath(__file__))
src = '\n'.join(open(f, encoding='utf8').read() for f in sorted(glob.glob(d + '/src/*.js')))
h = open(d + '/shell.html', encoding='utf8').read().replace('__SRC__', src).replace('\nglobalThis.__G=n=>eval(n);', '')
open(d + '/../index.html', 'w', encoding='utf8', newline='\n').write(h)
print('index.html :', len(h), 'caracteres')
