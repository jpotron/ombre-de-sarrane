// Assemble le jeu : shell.html + src/*.js -> ../index.html      (node outils/assembler.mjs)
// Avec « essai », écrit ../essai.html, qui garde l'accès aux variables du jeu pour outils/planche.js (ne pas publier).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const d = path.dirname(fileURLToPath(import.meta.url)), essai = process.argv[2] === 'essai', lit = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const src = fs.readdirSync(d + '/src').filter(f => f.endsWith('.js')).sort().map(f => lit(d + '/src/' + f)).join('\n');
let h = lit(d + '/shell.html').replace('__SRC__', () => src); if (!essai) h = h.replace('\nglobalThis.__G=n=>eval(n);', '');
fs.writeFileSync(d + (essai ? '/../essai.html' : '/../index.html'), h); console.log((essai ? 'essai' : 'index') + '.html :', h.length, 'caractères');
