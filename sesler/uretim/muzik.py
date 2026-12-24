"""Özgün müzik → sesler/muzik.js     python muzik.py [--tayf]
oyun: do majör, 108 vuruş/dk, 24 ölçü (53 sn), sekizlikler hafif salınımlı; aynı anda çalan üç katman: a eşlik (ukulele, bas, hafif vurmalı), b ezgi (marimba, çan), c coşku (tef, alkış, oyuncak trompet: dev ve kutlama).
menu: 84 vuruş/dk, 12 ölçü, kalimba ve ukulele; sakin."""
from arac import *
PAY = .15   # dikişsiz döngü: dosyanın başına sondan, sonuna baştan bu kadar eklenir (ses.js PAY ile aynı)
class Parca:
    def __init__(s, bpm, olcu, salinim=.0, tohum=1): s.b = 60 / bpm; s.v = olcu * 4; s.N = n_(s.v * s.b); s.sal = salinim; s.K = {}; s.r = np.random.default_rng(tohum); s.bel = {}
    def an(s, t): f = t % 1; k = .5 + s.sal; return (int(t) + (f / .5 * k if f <= .5 else k + (f - .5) / .5 * (1 - k))) * s.b
    def cal(s, kat, f, t, m, g=.7, kaz=1., pan=0., oda=.2, sn=None, oynak=.006):
        g = float(np.clip(g * (1 + .09 * s.r.standard_normal()), .08, 1)); a = (f.__name__, m, round(g * 6), None if sn is None else round(sn, 2))
        if a not in s.bel: q = round(g * 6) / 6 or .12; s.bel[a] = f(m, q) if sn is None else f(m, q, sn)
        x = s.bel[a] * g / (round(g * 6) / 6 or .12) * kaz; K = s.K.setdefault(kat, [np.zeros((2, s.N + n_(5))) for _ in (0, 1)]); z = max(0, s.an(t) + oynak * s.r.uniform(-1, 1)); p = (pan + 1) * np.pi / 4; X = np.array([x * np.cos(p), x * np.sin(p)]) * 1.41; koy(K[0], X, z); koy(K[1], X, z, oda)
    def bitir(s, hedef, on):
        Y = {}
        for k, (kuru, oda) in s.K.items():
            y = kuru + (salon(oda, 1.1, 1.0, 5500, 9) - oda); z = y[:, :s.N].copy(); q = y[:, s.N:]; z[:, :q.shape[1]] += q; z = np.tile(z, 2); z = hp(z, 45); Y[k] = z[:, s.N:2 * s.N]
        g = db(hedef - lufs(sum(Y[k] for k in on))); return {k: v * g for k, v in Y.items()}
AK = dict(C=(60, 64, 67), G=(55, 59, 62), Am=(57, 60, 64), F=(53, 57, 60), Em=(52, 55, 59), Dm=(50, 53, 57), G7=(55, 59, 65))
UKE = dict(C=(67, 60, 64, 72), G=(67, 62, 67, 71), Am=(69, 60, 64, 69), F=(69, 60, 65, 69), Em=(67, 64, 67, 71), Dm=(69, 62, 65, 69), G7=(67, 62, 65, 71))
def vuru(m, g):  # ukulele vuruşu: dört tel art arda; m = (akor, yön)
    a, y = m; T4 = UKE[a] if y > 0 else UKE[a][::-1]; o = np.zeros(n_(.62)); [koy(o, ukulele(n, g * (1 - .08 * i), .6, i), i * (.011 if y > 0 else .008)) for i, n in enumerate(T4 if y > 0 else T4[:3])]; return kenar(hp(o, 220) if y < 0 else o, .0005, .06)
def davulf(m, g): return davul(m, g)
def bas_(m, g, sn): return bas(m, g, sn)
def sal_(m, g): return salla(g, np.random.default_rng(m))
def tef_(m, g): return tef(g, np.random.default_rng(m))
def alk_(m, g): return alkis(g, np.random.default_rng(m))
def tah_(m, g): return tahta(m, g)
def dizi(L, t0=0):
    o = []; t = t0
    for q in L.split():
        n, d = q.split(':'); d = float(d)
        if n != '-': o.append((t, midi(n), d))
        t += d
    return o
EZ_A = ("E5:.5 G5:1 E5:.5 G5:1 A5:.5 G5:.5  D5:.5 G5:1 D5:.5 E5:1 D5:1  C5:.5 E5:1 C5:.5 E5:1 G5:.5 E5:.5  F5:.5 E5:.5 D5:.5 C5:.5 A4:1 -:1 "
        "E5:.5 G5:1 E5:.5 G5:1 A5:.5 G5:.5  D5:.5 G5:1 B5:.5 A5:1 G5:1  A5:.5 A5:.5 G5:.5 F5:.5 G5:.5 F5:.5 E5:.5 D5:.5  C5:1 G4:.5 C5:1 -:1.5 ")
EZ_B = ("A5:1.5 C6:.5 A5:1 F5:1  G5:1.5 E5:.5 G5:1 -:1  A5:.5 A5:.5 C6:.5 A5:.5 G5:1 F5:1  E5:1 G5:1 E5:1 -:1 "
        "C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1  B4:.5 E5:.5 G5:1 E5:1 -:1  F5:.5 G5:.5 A5:.5 F5:.5 C6:1 A5:1  B5:.5 A5:.5 G5:.5 A5:.5 B5:1 D6:1 ")
EZ_A2 = ("E6:.5 C6:.5 G5:.5 E5:.5 G5:1 A5:.5 G5:.5  D5:.5 G5:1 D5:.5 E5:1 D5:1  C5:.5 E5:1 C5:.5 E5:1 G5:.5 E5:.5  F5:.5 A5:.5 C6:.5 A5:.5 F5:1 -:1 "
         "E6:.5 C6:.5 G5:.5 E5:.5 G5:1 A5:.5 G5:.5  D5:.5 G5:1 B5:.5 A5:1 G5:1  A5:.5 C6:.5 A5:.5 F5:.5 B5:.5 A5:.5 G5:.5 B5:.5  C6:1 G5:.5 C6:1 -:1.5 ")
A_ = ['C', 'G', 'Am', 'F', 'C', 'G', ('F', 'G7'), 'C']; B_ = ['F', 'C', 'F', 'C', 'Am', 'Em', 'F', 'G']; AKOR = A_ + B_ + A_
def yari(a): return a if isinstance(a, tuple) else (a, a)
def bkok(a): m = AK[a][0] - 12; return m + 12 if m < 40 else m
def oyun():
    p = Parca(108, 24, .07, 3)
    for i, a in enumerate(AKOR):
        t = i * 4; bolum = i // 8
        for y, k in enumerate(yari(a)):
            u = t + y * 2
            for d, yon, g in ((0, 1, .62), (1, 1, .74), (1.5, -1, .42)) if y == 0 else ((.5, -1, .42), (1, 1, .74), (1.5, -1, .46)): p.cal('a', vuru, u + d, (k, yon), g, .52, .28, .16)
            r = bkok(k); p.cal('a', bas_, u, r, .85, .85, 0, .06, .5); p.cal('a', bas_, u + (1 if (y or bolum == 1) else 1.5), r + (7 if r < 45 else -5), .6, .75, 0, .06, .35)
        for j in range(8): p.cal('a', sal_, t + j * .5, 1 + (i * 8 + j) % 5, .62 if j % 2 else .34, .42, -.45, .1)
        p.cal('a', davulf, t, 92, .7, .62, 0, .08); p.cal('a', davulf, t + 2.5 if i % 2 else t + 2, 92, .5, .55, 0, .08)
        for d, g in (((1, .5), (3, .55)) if bolum != 1 else ((1, .45), (2.5, .35), (3, .55))): p.cal('a', tah_, t + d, 1650, g, .20, .5, .4)
        if i % 8 == 7: [p.cal('a', tah_, t + 2.5 + j * .25, (1250, 1450, 1650, 1950, 2250, 2250)[j], .4 + .05 * j, .17, .5, .4) for j in range(5)]
    for bol, E in enumerate((EZ_A, EZ_B, EZ_A2)):
        for t, m, d in dizi(E, bol * 32):
            vur = 1 if t % 1 == 0 else .8; p.cal('b', marimba, t, m, .82 * vur, .62, -.12, .24)
            if bol == 1:  # ikinci ses: ezginin altındaki en yakın akor sesi
                q = {n % 12 for n in AK[yari(AKOR[8 + int(t % 32) // 4])[int(t % 4 >= 2)]]}; p.cal('b', marimba, t, next(m - x for x in range(3, 12) if (m - x) % 12 in q), .5 * vur, .34, .25, .24)
            if bol == 2 and d >= 1: p.cal('b', can, t, m + 12, .4, .10, .35, .5)
            if bol == 1 and d >= 1: p.cal('b', can, t, m + 12, .4, .08, .35, .5)
        for i in range(8):  # karşı ezgi: uzun duraklarda kalimba cevap verir
            if i in (3, 7): q = AK[yari(AKOR[bol * 8 + i])[1]]; [p.cal('b', kalimba, bol * 32 + i * 4 + 3 + j * .25, n + 24, .5, .26, .4, .4) for j, n in enumerate((q[0], q[1], q[2]))]
    for i, a in enumerate(AKOR):  # coşku
        t = i * 4
        for j in range(8): p.cal('c', tef_, t + j * .5, 3 + j % 4, .6 if j % 2 else .35, .42, .45, .15)
        for d in (1, 3): p.cal('c', alk_, t + d, 5 + i % 4, .7, .34, -.2, .25)
        for d in (0, 1, 2, 3): p.cal('c', davulf, t + d, 104, .8 if d % 2 == 0 else .55, .55, 0, .08)
        for y, k in enumerate(yari(a)):
            for d, g, sn in (((0, .62, .16), (.5, .5, .12)) if y == 0 else ((0, .5, .12), (.5, .62, .3))): [p.cal('c', pirinc, t + y * 2 + d + (1 if y == 0 else 0), n + (12 if n < 60 else 0), g, .17, x, .3, sn) for n, x in zip(AK[k], (-.4, .1, .45))]
        if i % 2 == 1: q = AK[yari(a)[1]]; [p.cal('c', can, t + 2 + j * .25, n, .5, .10, .3, .5) for j, n in enumerate((q[0] + 24, q[1] + 24, q[2] + 24, q[0] + 36, q[2] + 24, q[1] + 24, q[2] + 24, q[0] + 36))]
    return p.bitir(-18, 'ab'), p
MEN = ("E5:1.5 G5:.5 C6:2  B5:1 G5:1 D5:2  C5:1 E5:1 A5:1.5 G5:.5  F5:1 E5:.5 D5:.5 C5:2  E5:1.5 G5:.5 C6:1 D6:1  B5:1 G5:1 E5:2  F5:1 A5:1 G5:1 B4:1  C5:3 -:1 "
       "A5:1.5 G5:.5 F5:1 A5:1  G5:1.5 E5:.5 C5:2  D5:1 F5:1 A5:1 F5:1  G5:2 D5:1 -:1 ")
def menu():
    p = Parca(84, 12, .04, 8)
    for i, a in enumerate(['C', 'G', 'Am', 'F', 'C', 'Em', ('F', 'G'), 'C', 'F', 'C', 'Dm', 'G7']):
        t = i * 4
        for y, k in enumerate(yari(a)):
            q = UKE[k]
            for j, n in enumerate((q[1], q[2], q[0], q[3])): p.cal('m', ukulele, t + y * 2 + j * .5, n, .55 - .06 * (j % 2), .50, .25, .25)
            p.cal('m', bas_, t + y * 2, bkok(k), .62, .7, 0, .08, 1.0)
        for j in (1, 3): p.cal('m', sal_, t + j, 2 + (i + j) % 4, .42, .28, -.4, .15)
        if i % 4 == 3: [p.cal('m', can, t + 2 + j * .5, n + 24, .35, .07, .4, .6) for j, n in enumerate(AK[yari(a)[1]])]
    for t, m, d in dizi(MEN): p.cal('m', kalimba, t, m, .72 if t % 2 == 0 else .6, .55, -.15, .3)
    return p.bitir(-20, 'm'), p
if __name__ == '__main__':
    O, po = oyun(); M, pm = menu(); D = {}; L = {}
    T_ = O['a'] + O['b']; TT = T_ + O['c'] * .9; print('oyun a+b %.1f LUFS tepe %.1f dB · a %.1f b %.1f c %.1f · hepsi %.1f tepe %.1f · menü %.1f tepe %.1f' % (lufs(T_), 20 * np.log10(np.abs(T_).max()), lufs(O['a']), lufs(O['b']), lufs(O['c']), lufs(TT), 20 * np.log10(np.abs(TT).max()), lufs(M['m']), 20 * np.log10(np.abs(M['m']).max())))
    for ad, x, bpm in (('oyun_a', O['a'], 108), ('oyun_b', O['b'], 108), ('oyun_c', O['c'], 108), ('menu', M['m'], 84)):
        x = sinirla(x, -1.5); k = n_(PAY); dik = np.abs(x[:, 0] - x[:, -1]).max(); y = np.concatenate([x[:, -k:], x, x[:, :k]], 1); D[ad] = dict(s=x.shape[1] / SR, b=mp3('m_' + ad, y, 72 if ad != 'menu' else 64, 32000), v=60 / bpm); L[ad] = x; print(f"{ad} {x.shape[1] / SR:.3f} sn, dikiş sıçraması {dik:.4f}")
    paket('muzik.js', 'SES_MUZIK', D, 'uretim/muzik.py yazar; elle değiştirme. s döngü süresi, v vuruş süresi, b mp3 (base64).')
    if '--tayf' in sys.argv: tayf(os.path.join(ATO, '..', 'tayf_muzik.png'), list(L.items()) + [('hepsi', TT)], kol=2)
