# Prépare les matières de l'Ombre de Sarrane (couleur, relief, rugosité, hauteur) avec les outils du moteur commun.
#   blender -b --factory-startup --python outils/atelier/matieres.py -- "<Jeu balai magique/assets>" "<jeu>/donnees/mat" "<Moteur commun>" [noms]
# Pierres, dalles et planches : photos Poly Haven (CC0). Enduit, tuiles, pavés, briques, paille, toile : volumes calculés ici, habillés de grain de pierre photographié. Feuillages : EZ-Tree (MIT).
import sys, os
SRC_, OUT_, MOTEUR, *N_ = sys.argv[sys.argv.index('--') + 1:]; QUI = N_[0].split(',') if N_ else None; M_ = os.path.join(MOTEUR, 'outils', 'blender', 'matieres.py'); vx = lambda n: QUI is None or n in QUI
sys.argv = ['x', '--', SRC_, OUT_, ','.join(n for n in ('bloc', 'taille') if vx(n)) or 'aucune']; __file__ = M_
exec(compile(open(M_, encoding='utf-8').read().replace(', 0), 90)', ', 0), QD)').replace('2048, 86)', '1024, 80)').replace('1024, 88, .01)', '1024, 78, .01)').replace('ND = 1024', 'ND = 1024; QD = 66'), M_, 'exec'))
N = 1024; yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); U, V = (xx + .5) / N, (yy + .5) / N      # V vers le bas, comme l'image
def bruit(p, graine, px=None):          # bruit répétable, p cases par image
    rng = np.random.default_rng(graine); px = px or p; T = rng.random((p, px), np.float32); x, y = U * px, V * p; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); a = lambda k, l: T[(j + l) % p, (i + k) % px]
    return (a(0, 0) * (1 - f) + a(1, 0) * f) * (1 - g) + (a(0, 1) * (1 - f) + a(1, 1) * f) * g
def fbm(p, o, graine, k=.5):
    s = np.zeros((N, N), np.float32); a = 1.; t = 0.
    for i in range(o): s += a * bruit(min(p << i, N), graine + i * 7); t += a; a *= k
    return s / t
def lisse(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def flou(a, s):                          # flou répétable (gaussienne, par Fourier)
    fx, fy = np.fft.rfftfreq(N)[None, :], np.fft.fftfreq(N)[:, None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy)), s=(N, N)).astype(np.float32)
def pente(h, k):                         # hauteur (en part de l'image) -> relief
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * N * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * N * k; n = np.stack([-gx, gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def sortie(nom, c, h, r, k, qc=78, creus=.6):  # h hauteur 0..1 ; k profondeur réelle / largeur de l'image
    f = np.clip(1 + (h - flou(h, 14)) * creus * 1.6, .35, 1.25)[..., None]; c = np.clip(c * f, 0, 1); n = pente(h, k); h = np.clip((h - np.percentile(h, .5)) / (np.percentile(h, 99.5) - np.percentile(h, .5)), 0, 1)
    ecrit(nom + '-c', c.astype(np.float32), qc); ecrit(nom + '-d', np.concatenate([np.concatenate([n[..., 0], n[..., 1]], 1), np.concatenate([np.clip(r, 0, 1), h], 1)], 0).astype(np.float32), QD)
# grain de vraie pierre, sans joints : clarté relative (moyenne 1) et relief fin
_t = trio('coast_sand_01'); SABLE = reduit(_t[0], N).mean(2); SABLE /= flou(SABLE, 60); SABN = reduit(_t[1], N)[..., :2] * 2 - 1
_p = os.path.join(MOTEUR, 'abbaye', 'assets', 'mat', 'taille-'); PIERRE = lit(_p + 'c.webp', N); PIERRE = PIERRE / PIERRE.mean((0, 1)); PL = PIERRE.mean(2); _d = lit(_p + 'd.webp'); q_ = _d.shape[0] // 2; PH = reduit(_d[q_:, q_:, 0], N)
C = lambda *a: np.array(a, np.float32)
def teint(a, b, t): return C(*a) + (C(*b) - C(*a)) * t[..., None]
def rangs(nr, larg, graine, joint, rond, onde=.004, decale=None):
    # pierres posées par rangs : renvoie distance au joint (part d'image), numéro de pierre 0..1 (deux tirages), position dans la pierre
    rng = np.random.default_rng(graine); u = U + (bruit(16, graine + 1) - .5) * onde * 2; v = (V + (bruit(16, graine + 2) - .5) * onde * 2) % 1; r = np.minimum((v * nr).astype(int), nr - 1); D = np.zeros((N, N), np.float32); I = np.zeros((N, N), np.float32); J = np.zeros((N, N), np.float32); fy = v * nr - r
    for i in range(nr):
        if decale is None: w = rng.uniform(*larg, 60); k = max(2, int(round(1 / np.mean(larg)))); w = w[:k] / w[:k].sum(); o = rng.random()
        else: k = int(round(1 / np.mean(larg))); w = np.ones(k) / k; o = decale * (i % 2) / k
        b = np.concatenate([[0], np.cumsum(w)]); m = r == i; x = (u[m] + o) % 1; j = np.clip(np.searchsorted(b, x, 'right') - 1, 0, k - 1); A, B = rng.random(k), rng.random(k); hx, hy = (b[j + 1] - b[j]) / 2 - joint, .5 / nr - joint; dx, dy = np.abs(x - (b[j] + b[j + 1]) / 2) - hx + rond, np.abs(fy[m] - .5) / nr - hy + rond
        D[m] = -(np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - rond); I[m] = A[j]; J[m] = B[j]
    return D, I, J

if vx('enduit'):   # chaux talochée : nuages doux, coups de taloche, grain de sable, fines craquelures
    a, b, t = fbm(3, 5, 1), fbm(12, 5, 9), fbm(5, 4, 21); tr = flou(np.random.default_rng(5).random((N, N)).astype(np.float32), 5); tr = (tr - tr.mean()) / tr.std(); cr = np.abs(fbm(4, 6, 33) - .5); cr = lisse(.0035, .0, cr) * lisse(.50, .66, fbm(3, 3, 40))
    h = .5 + .30 * (a - .5) + .22 * (b - .5) + .035 * tr + .10 * (SABLE - 1) + .10 * (PL - 1) - .16 * cr
    c = C(.80, .79, .775) * ((1 + .20 * (a - .5) + .24 * (b - .5) + .30 * (PL - 1) + .22 * (SABLE - 1) - .30 * cr)[..., None]) * (1 + C(.06, .0, -.09) * (t - .5)[..., None]); sortie('enduit', c, h, .90 + .10 * (b - .5) * 2, .020, 80, .5)
if vx('tuile'):    # tuiles canal : huit colonnes, quatre rangs qui se recouvrent ; le bas de l'image est le bas du toit
    X = U * 8; cx = np.floor(X).astype(int); rng = np.random.default_rng(3); ph = rng.random(8) * .16; Y = V * 4 + ph[cx] + (bruit(8, 71) - .5) * .08; cy = np.floor(Y).astype(int) % 4; A, B, E = rng.random((8, 4)), rng.random((8, 4)), rng.random((8, 4)); ia, ib, ie = A[cx, cy], B[cx, cy], E[cx, cy]; fx, fy = X - cx - .5 + (ia - .5) * .05 + (ib - .5) * .05 * (V * 4 % 1), Y - np.floor(Y)
    w = .355 + .045 * fy; q = 1 - (np.abs(fx) / w) ** 2; t = np.sqrt(np.clip(q, 0, 1)); creux_ = .20 * (1 - np.clip(np.abs(np.abs(fx) - .5) / .2, 0, 1) ** 2); lip = lisse(1., .965, fy)
    ep = lisse(.0, .10, q); h = np.where(q > 0, np.maximum((.16 * ep + .62 * t) * (.80 + .20 * fy) * (.45 + .55 * lip), creux_), creux_); om = np.where(q > 0, .55 + .45 * lisse(.0, .16, fy), .30 + .5 * lisse(.34, .5, np.abs(fx)) * .6)   # l'ombre du rang du dessus
    li = fbm(9, 5, 80) * .6 + fbm(40, 3, 90) * .4; mou = lisse(.56, .70, li + .10 * (1 - t) - .05); h = h + .030 * (PL - 1) + .018 * (SABLE - 1) + .02 * mou
    c = teint((.56, .27, .165), (.74, .46, .30), ia) * (.78 + .44 * ib)[..., None]; c = np.where((ie > .84)[..., None], c * C(.62, .60, .62), c); c = np.where((ie < .12)[..., None], c * .5 + C(.80, .66, .50) * .5, c)
    c = c * (1 + .55 * (PL - 1) + .25 * (SABLE - 1))[..., None]; c = c * (1 - mou[..., None] * .62) + C(.40, .385, .30) * mou[..., None] * .62 * (1 + .5 * (PL - 1))[..., None]; noir = lisse(.52, .75, fbm(6, 4, 95)) * .32; c *= (1 - noir * (.5 + .5 * fy))[..., None] * om[..., None]
    c = np.where((q <= 0)[..., None], c * .55 + C(.10, .085, .06) * .35, c); sortie('tuile', c, h, .82 + .10 * mou - .06 * ib, .055, 82, .35)
if vx('pave'):     # pavés de grès usés, posés par rangs
    D, I, J = rangs(10, (.095, .165), 12, .0055, .020, .0045); m = lisse(-.001, .006, D); dome = np.clip(1 - np.exp(-np.clip(D, 0, 1) * 95), 0, 1); b = fbm(20, 4, 30); h = m * (.45 * dome + .22 * I + .24 * (b - .5) + .30 * (PH - .5)) + .10 * fbm(60, 3, 50)
    c = teint((.44, .42, .40), (.62, .575, .515), I) * (.80 + .36 * J)[..., None]; c = np.where((J > .88)[..., None], c * C(1.10, .93, .82), c); c = c * (1 + .62 * (PL - 1) + .35 * (b - .5))[..., None]; te = C(.235, .20, .155) * (.8 + .7 * fbm(70, 3, 60) * SABLE)[..., None]; c = te * (1 - m[..., None]) + c * m[..., None]; sortie('pave', c, h, np.where(D > .012, .60 + .16 * (b - .5), .74) + .22 * (1 - m), .026, 80, .55)
if vx('brique'):
    D, I, J = rangs(12, (.25, .25), 21, .0052, .006, .0030, .5); b = fbm(24, 4, 31); m = lisse(-.0015, .0035, D + (b - .5) * .006); h = m * (.62 + .16 * I + .20 * (b - .5) + .14 * (PH - .5)) + .20 * fbm(70, 3, 51) * (1 - m)
    c = teint((.42, .185, .125), (.62, .33, .22), I) * (.78 + .40 * J)[..., None] * (1 + .55 * (PL - 1) + .3 * (b - .5))[..., None]; mo = C(.60, .555, .48) * (.75 + .5 * fbm(50, 3, 61) * SABLE)[..., None]; c = mo * (1 - m[..., None]) + c * m[..., None]; sortie('brique', c, h, .86 + .08 * (b - .5), .016, 78, .55)
if vx('dalle'):    # dallage : photo, herbe des joints remplacée par du sable
    c, n, a = trio('grassy_cobblestone'); c, n, a = reduit(c, N), reduit(n, N), reduit(a, N); g = lisse(.0, .06, c[..., 1] - np.maximum(c[..., 0], c[..., 2] * 1.05) + .012)[..., None]; l = c.mean(2, keepdims=True); c = creux(c, a, .5); s = C(.50, .44, .35) * (.45 + 1.1 * l); c = c * (1 - g) + s * g; c = ton(c, .72, (1.22, 1.17, 1.09)); sort('dalle', c, n, a[..., 1], N, 80)
if vx('planche'): c, n, a = trio('weathered_brown_planks'); sort('planche', ton(creux(c, a), .80, (1.10, 1.08, 1.04)), n, a[..., 1], N, 80)
if vx('terre'):    # terre cuite, hampe, mortier : grain fin, teinte neutre (la couleur vient de l'objet)
    a, b = fbm(5, 5, 101), fbm(24, 4, 111); h = .5 + .25 * (b - .5) + .20 * (SABLE - 1) + .2 * (PL - 1); c = C(.74, .73, .715) * (1 + .30 * (a - .5) + .30 * (b - .5) + .35 * (PL - 1))[..., None]; sortie('terre', c, h, .88 + 0 * a, .010, 76, .5)
if vx('toile'):    # grosse toile : fils croisés, plis
    s = 96; x, y = U * s, V * s; k = (np.floor(x) + np.floor(y)) % 2; f = np.where(k > 0, np.abs(np.sin(x * np.pi)), np.abs(np.sin(y * np.pi))) * (.8 + .4 * bruit(s, 7)); p = fbm(3, 4, 120); h = .55 * p + .10 * f + .06 * (b_ := fbm(40, 3, 130)); c = C(.76, .75, .73) * (.78 + .22 * f + .24 * (p - .5) + .30 * (b_ - .5))[..., None]; sortie('toile', c, h, .94 + 0 * p, .030, 76, .3)
if vx('paille'):   # brins de paille jetés les uns sur les autres
    rng = np.random.default_rng(8); H = np.zeros((N, N), np.float32); K = np.zeros((N, N, 3), np.float32); K[:] = C(.16, .115, .055)
    for i in range(5200):
        z = i / 5200; an = rng.normal(0, .75) + (np.pi / 2 if rng.random() < .25 else 0); L = rng.uniform(70, 260); la = rng.uniform(2.2, 4.6); cx_, cy_ = rng.random(2) * N; n = int(L); s_ = np.arange(n) - n / 2; w = int(la + 2); o = np.arange(-w, w + 1); ca, sa = np.cos(an), np.sin(an); cb = rng.normal(0, .0009)
        px, py = cx_ + s_[:, None] * ca - o[None] * sa, cy_ + s_[:, None] * sa + o[None] * ca + cb * s_[:, None] ** 2; ix, iy = px.astype(int) % N, py.astype(int) % N; pr = 1 - (np.abs(o) / la) ** 2; ok = np.broadcast_to(pr > 0, ix.shape); hh = np.broadcast_to(.10 + .78 * z + .12 * np.sqrt(np.clip(pr, 0, 1)), ix.shape); co = (C(.80, .64, .34) * rng.uniform(.72, 1.18) + C(.05, .03, -.02) * rng.normal()) * (.28 + .72 * z); br = np.broadcast_to((.62 + .38 * np.sqrt(np.clip(pr, 0, 1)))[None, :, None] * co, ix.shape + (3,)); H[iy[ok], ix[ok]] = hh[ok]; K[iy[ok], ix[ok]] = br[ok]
    sortie('paille', K, flou(H, .7), .86 + 0 * H, .030, 76, .5)
if vx('feuilles'):  # deux rameaux photographiés et un de cyprès (calculé), côte à côte : couleur + découpe ; les bords débordent pour ne pas laisser de liseré
    def lita(p):
        im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.scale(512, 512); a = np.empty(512 * 512 * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(512, 512, 4)[::-1].copy()
    P = []
    for f, sa_, mu in (('18', .74, (.92, .90, .74)), ('16', .62, (.92, .95, .82))):
        q = lita(os.path.join(MOTEUR, 'sources', f + '.png')); al = q[..., 3]; ys, xs = np.where(al > .5); print('cadre', f, xs.min(), xs.max(), ys.min(), ys.max()); c = q[..., :3] * (al > .4)[..., None]; w = (al > .4).astype(np.float32)
        for _ in range(26):
            vv, ww = c * 0, w * 0
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): vv += np.roll(c * w[..., None], (dy, dx), (0, 1)); ww += np.roll(w, (dy, dx), (0, 1))
            m = (w == 0) & (ww > 0); c[m] = vv[m] / ww[m][:, None]; w[m] = 1
        c[w == 0] = (.16, .22, .08); P.append(np.concatenate([ton(c, sa_, mu), al[..., None]], 2))
    r_ = np.random.default_rng(5); A_ = np.zeros((512, 512), np.float32); K_ = np.zeros((512, 512, 3), np.float32) + (.13, .19, .08); yy_, xx_ = np.mgrid[-9:10, -9:10]
    def brin(x, y, an, l, e, cl, courbe):
        n_ = int(l / 1.6); q_ = []
        for i in range(n_):
            t = i / n_; x += np.cos(an) * 1.6; y -= np.sin(an) * 1.6; an += courbe / n_; ra = e * (1 - .75 * t) * (1 + .22 * np.sin(i * 1.1)); ix, iy = int(x), int(y)
            if not (10 < ix < 502 and 10 < iy < 502): break
            d_ = np.hypot(xx_ + ix - x, yy_ + iy - y); k = np.clip(ra - d_ + .5, 0, 1); s_ = (slice(iy - 9, iy + 10), slice(ix - 9, ix + 10)); g_ = cl * (.72 + .5 * t) * (.8 + .35 * np.clip((yy_ * -1 + 3) / 6, 0, 1)); K_[s_] = K_[s_] * (1 - k[..., None]) + (np.array((.42, .52, .24)) * g_[..., None]) * k[..., None]; A_[s_] = np.maximum(A_[s_], k); q_.append((x, y, an, t))
        return q_
    for j in range(46):      # tiges en flamme, du fond vers l'avant ; chacune porte des ramilles serrées
        z_ = j / 45; an = np.pi / 2 + r_.normal(0, .42); q_ = brin(256 + r_.uniform(-46, 46), 500 - r_.uniform(0, 150), an, r_.uniform(150, 330) * (1 - .5 * abs(an - np.pi / 2)), 4.4, .45 + .5 * z_, r_.normal(0, .5) - (an - np.pi / 2) * .8)
        for x, y, a2, t in q_[6::7]:
            for sg in (-1, 1): brin(x, y, a2 + sg * r_.uniform(.35, .75), r_.uniform(22, 58) * (1 - .55 * t), 3.6, (.45 + .6 * z_) * r_.uniform(.8, 1.2), -sg * .5)
    P.append(np.concatenate([np.clip(K_, 0, 1), A_[..., None]], 2))
    a = np.concatenate(P, 1); h, w = a.shape[:2]; im = bpy.data.images.new('f', w, h, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.clip(a[::-1], 0, 1).astype(np.float32).ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, 'feuilles.webp'); im.save(quality=82); print('MATIERE feuilles', os.path.getsize(im.filepath_raw) >> 10, 'Ko')
