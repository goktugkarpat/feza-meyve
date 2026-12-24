"""Yerlerin müzik rengi → sesler/yer.js     python muzik2.py [--dinle] (ölçü için dosyaya yazar)
Aynı ezgi, aynı eşlik; yalnız ezgiyi çalan çalgı ve minik süsler değişir: kumsal çelik tava + tumba + dalga, kar müzik kutusu + çıngırak, gece flüt + yumuşak yaylı.
Dosyada bütün parça değil, birkaç kısa nota örneği ve nota listesi durur; ses.js bunları arka planda bir kez dizip 53 sn'lik katman yapar (oyun_b'nin yerine geçer, onunla aynı anda döner).
Olay: [zaman sn, örnek no, yarım ses kayması, kazanç, süre sn (0 = sonuna kadar)]"""
import muzik
from muzik import *
from efekt2 import celik, kutu, flut, dalga, zil, tok
S_ = 24 * 4 * 60 / 108; P_ = Parca(108, 24, .07, 3)
def tumba(): t = T(.30); return kenar(sweep(230 * (1 + .5 * np.exp(-t * 55))) * np.exp(-t * 17) + lp(np.random.default_rng(3).standard_normal(len(t)), 2600) * np.exp(-t * 130) * .35, .001, .04)
def yayli(m, sn=2.9):
    f = hz(m); t = T(sn); y = np.zeros(len(t))
    for d in (-.006, 0, .0065): y += sum(np.sin(2 * np.pi * f * (1 + d) * k * t + k * 1.7 + d * 900) / k ** 1.9 for k in range(1, 7))
    return kenar(lp(y, 1500) * np.clip(t / .45, 0, 1) * np.clip((sn - t) / .9, 0, 1) ** 1.3, .01, .1)
def ek(x, sn=.25, s=.6, o=.16): return kenar(salon(np.concatenate([x, np.zeros(n_(sn))]), s, o), .001, .12)
def ezgi():
    for bol, E in enumerate((EZ_A, EZ_B, EZ_A2)):
        for t, m, d in dizi(E, bol * 32): yield bol, t, m, d
def ikinci(t, m): q = {n % 12 for n in AK[yari(AKOR[8 + int(t % 32) // 4])[int(t % 4 >= 2)]]}; return next(m - x for x in range(3, 12) if (m - x) % 12 in q)
class Yer:
    def __init__(s, orn): s.orn = orn; s.o = []; s.on = 0; s.r = np.random.default_rng(5)      # orn: [(ad, midi, ses)]
    def koy(s, t, i, y, g, sn=0): s.o.append([round(P_.an(t) - s.on, 3), i, y, round(float(g * (1 + .07 * s.r.standard_normal())), 2), round(sn, 2)])
    def nota(s, t, m, g, L, sn=0): i = min(L, key=lambda i: abs(s.orn[i][1] - m) + .01 * i); s.koy(t, i, m - s.orn[i][1], g, sn)
def kumsal():
    y = Yer([('ç', m, ek(celik(m, .8, .8))) for m in (67, 74, 81, 87)] + [('t', 0, tumba()), ('d', 0, dalga(np.random.default_rng(11), 3.4, .4))])
    for bol, t, m, d in ezgi():
        y.nota(t, m, .62 if t % 1 == 0 else .5, range(4))
        if bol == 1: y.nota(t, ikinci(t, m), .28, range(4))
    for i in range(24):
        for b, k, g in ((0, -4, .34), (1.5, 3, .22), (2, -4, .2), (2.5, 3, .26), (3.5, 5, .2)) if i % 2 == 0 else ((0, -4, .34), (1, 3, .2), (1.5, 5, .24), (2.5, -4, .28), (3, 3, .22), (3.5, 5, .22)): y.koy(i * 4 + b, 4, k, g)
        if i % 4 == 3: y.koy(i * 4 + .5, 5, 0, .13)
    return y
def kar():
    y = Yer([('k', m, ek(kutu(m, .7, 1.0))) for m in (70, 77, 84, 91)] + [('z', 0, zil(.8))])
    for bol, t, m, d in ezgi():
        y.nota(t, m, .56 if t % 1 == 0 else .45, range(4))
        if d >= 1: y.nota(t, m + 12, .13, range(4))
    for i in range(24):
        for b in range(8): y.koy(i * 4 + b * .5, 4, (b % 3) - 1, (.30 if b % 4 == 2 else .20) if b % 2 == 0 else .09)
        if i in (3, 7, 11, 15, 19, 23): q = AK[yari(AKOR[i])[1]]; [y.nota(i * 4 + 2.5 + j * .25, n, .17, range(4)) for j, n in enumerate((q[0] + 24, q[1] + 24, q[2] + 24, q[0] + 36, q[1] + 36))]
    return y
def gece():
    y = Yer([('f', m, ek(flut(m, .8, 1.3), .1, .8, .22)) for m in (67, 74, 81, 87)] + [('y', 58, yayli(58)), ('k', 86, ek(kalimba(86, .5)[:n_(1.0)]))])
    y.on = .022   # flüt yumuşak başlar: vuruşa tam otursun
    for bol, t, m, d in ezgi(): y.nota(t, m, .50 if t % 1 == 0 else .42, range(4), max(.2, d * 60 / 108 * .92))
    for i, a in enumerate(AKOR):
        for h, k in enumerate(yari(a)):
            if h and yari(a)[0] == k: continue
            for n in AK[k]: y.nota(i * 4 + h * 2, n, .15, [4], 1.35 if isinstance(a, tuple) else 2.5)
        if i % 2 == 1: q = AK[yari(a)[1]]; [y.nota(i * 4 + 3 + j * .25, n, .13, [5]) for j, n in enumerate((q[2] + 24, q[1] + 24, q[2] + 24, q[0] + 36))]
    return y
def calis(y):
    """ses.js'teki dizicinin aynısı (ölçmek için)"""
    N = n_(S_); X = np.zeros(N + n_(5))
    for t, i, k, g, sn in y.o:
        x = tepe(y.orn[i][2], .9); h = 2 ** (k / 12); x = np.interp(np.arange(0, len(x) - 1, h), np.arange(len(x)), x)
        if sn and n_(sn + .12) < len(x): x = x[:n_(sn + .12)] * np.interp(np.arange(n_(sn + .12)), (0, n_(sn), n_(sn + .12)), (1, 1, 0))
        t0 = max(0, t); koy(X, x[n_(t0 - t):], t0, g)
    X[:len(X) - N] += X[N:]; return X[:N]
if __name__ == '__main__':
    O, _ = oyun(); hedef = lufs(O['b']); D = {}; M = {}
    for ad, f, fark in (('kumsal', kumsal, 0), ('kar', kar, -.5), ('gece', gece, -.5)):
        y = f(); x = calis(y); x2 = np.array([x, x]); g = db(hedef + fark - lufs(x2)); M[ad] = x2 * g; print(ad, len(y.o), 'nota', 'kazanç %.3f' % g, 'tepe %.1f dB' % (20 * np.log10(np.abs(x * g).max())), 'eşlikle %.1f LUFS' % lufs(O['a'] + M[ad]))
        D[ad] = dict(g=round(float(g), 4), n=[mp3(f'y_{ad}{i}', tepe(q[2], .9), 48, 32000) for i, q in enumerate(y.orn)], o=y.o)
    yol = os.path.join(SESLER, 'yer.js')
    with open(yol, 'w', encoding='utf-8', newline='\n') as f: f.write('/* uretim/muzik2.py yazar; elle değiştirme. Yerlerin müzik rengi: g kazanç, n nota örnekleri (mp3, base64), o nota listesi. */\nwindow.SES_YER = ' + json.dumps(D, separators=(',', ':')) + ';\n')
    print('yer.js', os.path.getsize(yol) // 1024, 'KB'); [yazwav('yer_' + k, O['a'] + v) for k, v in M.items()]
    if '--tayf' in sys.argv: tayf(os.path.join(ATO, '..', 'tayf_yer.png'), [(k, v[:, :n_(18)]) for k, v in M.items()] + [('kır', O['b'][:, :n_(18)])], kol=2)
