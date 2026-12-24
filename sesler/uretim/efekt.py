"""Kesme, su, dinozor ve oyun efektleri → sesler/efekt.js     python efekt.py [--tayf]"""
from arac import *
E = {}
def R(*a): return np.random.default_rng(sum((i + 1) * 7919 * (sum(map(ord, str(q)))) for i, q in enumerate(a)) % (2 ** 31))
# ---- kesme sesinin yapı taşları ----
def tok(f, sn=.12, dus=.7, bosluk=()):
    """kabuğun tok vuruşu; bosluk: içi dolu meyvenin tınladığı yerler"""
    t = T(sn * 2.4); y = sweep(f * (1 + dus * np.exp(-t * 60))) * np.exp(-t * 6.9 / sn / 1.6)
    for q, a in bosluk: y += a * np.sin(2 * np.pi * q * t + 1) * np.exp(-t * 6.9 / (sn * .55))
    return kenar(y, .0008, .02)
def cit(r, yogun, sn, alt, ust, kuyruk=.0):
    """çıtırtı: sıklığı hızla azalan yüzlerce minik kırılma, her birinin ayrı tınısı var"""
    n = n_(sn + .05); y = np.zeros(n); m = int(yogun)
    for i in range(m):
        d = sn * r.random() ** (2.4 - kuyruk); f = alt * (ust / alt) ** r.random(); u = r.uniform(.0012, .005); t = T(u * 3); g = r.uniform(.25, 1) ** 1.6 * np.exp(-2.4 * d / sn)
        koy(y, (np.sin(2 * np.pi * f * t + r.uniform(0, 6)) + .7 * r.standard_normal(len(t))) * np.exp(-t / u * 2.2), d, g)
    return tepe(hp(lp(y, min(ust * 1.4, 15000)), alt * .5))
def kabar(r, adet, sn, alt, ust, uz=.018):
    """su kabarcıkları: perdesi yükselen minik 'blup'lar → sulu his"""
    y = np.zeros(n_(sn + .12))
    for i in range(adet):
        d = sn * r.random() ** 1.5; f = alt * (ust / alt) ** r.random(); u = uz * r.uniform(.5, 1.5) * (700 / f) ** .35; t = T(u * 5); koy(y, np.sin(2 * np.pi * np.cumsum(f * (1 + r.uniform(.3, 1.4) * t / (u * 5))) / SR) * np.exp(-t / u) * np.clip(t / .001, 0, 1), d, r.uniform(.3, 1) * np.exp(-2.8 * d / sn))   # geç damlalar kısık: 'blup' tek başına öne çıkmasın
    return tepe(y)
def sprey(r, sn, alt=2500, ust=11000): t = T(sn * 1.6); return tepe(bp(r.standard_normal(len(t)), alt, ust) * np.clip(t / .006, 0, 1) * np.exp(-t * 6.9 / sn / 1.2) * (1 + .5 * lp(r.standard_normal(len(t)), 60) * 12))
def ezik(r, sn, f0, f1, q=2.5):
    """yumuşak 'şlap': kayan tınılı ıslak gürültü"""
    n = n_(sn); x = r.standard_normal(n + 400); y = np.zeros(n); b = 220; w = np.hanning(b * 2)
    for i in range(0, n - b * 2, b): a = i / n; f = f0 * (f1 / f0) ** a; s = bp(x[i:i + b * 2 + 200], f / (1 + .6 / q), min(f * (1 + .6 / q), 16000), 1)[200:]; y[i:i + b * 2] += s * w
    t = np.arange(n) / n; return tepe(y * np.clip(t / .03, 0, 1) * (1 - t) ** 1.7)
def yirt(r, sn, alt, ust, dis=140):
    """lifli/kabuklu yırtılma"""
    t = T(sn); m = .35 + .65 * (np.abs(lp(r.standard_normal(len(t)), dis)) * 12).clip(0, 1); return tepe(bp(r.standard_normal(len(t)), alt, ust) * m * np.clip(t / .003, 0, 1) * (1 - t / sn) ** 1.6)
def bicim(kat, hedef=-13, sn=None, tiz=0):
    """katman: (ses, kazanç, gecikme)"""
    y = np.zeros(max(n_(g) + len(x) for x, _, g in kat)); [koy(y, x, g, k) for x, k, g in kat]
    y = hp(y, 55); y = np.tanh((y + (db(tiz) - 1) * hp(y, 3000, 1)) * 1.25); y = kenar(y[:n_(sn)] if sn else y, .0005, .05); 
    for _ in range(3): y = sinirla(y * db(hedef - lufs(y, True)), -1.2, .0008, .05)
    return y
def ac(r, g=.45): return (tepe(hp(r.standard_normal(n_(.010)), 2200) * np.exp(-T(.010) * 420)), g, 0)   # ilk temas 'ş'
KES = {
 'karpuz': lambda r: [ac(r), (tok(r.uniform(98, 112), .15, 1.1, ((205, .5), (318, .35))), 1.0, .004), (cit(r, 210, .16, 900, 6500), .75, .002), (cit(r, 40, .24, 500, 2200, .8), .5, .02), (kabar(r, 16, .22, 350, 1300, .024), .5, .05), (sprey(r, .22), .16, .03)],
 'portakal': lambda r: [ac(r, .3), (tok(r.uniform(185, 205), .08, .8), .6, .003), (yirt(r, .09, 1300, 5200, 260), .55, .0), (ezik(r, .20, 500, 2300), .55, .018), (kabar(r, 26, .22, 550, 2300), .7, .03), (sprey(r, .26, 3200), .32, .02)],
 'cilek': lambda r: [ac(r, .22), (tok(r.uniform(240, 265), .06, .6), .6, .002), (yirt(r, .06, 1800, 6000, 400), .3, 0), (ezik(r, .13, 700, 2600), .7, .008), (kabar(r, 14, .14, 900, 2900, .012), .6, .02), (sprey(r, .12, 3500), .16, .01)],
 'muz': lambda r: [ac(r, .10), (tok(r.uniform(150, 168), .10, .9), .9, .002), (ezik(r, .20, 1300, 380, 1.6), .95, .004), (ezik(r, .11, 420, 900, 3), .5, .07), (kabar(r, 6, .14, 320, 850, .026), .4, .05)],
 'ananas': lambda r: [ac(r, .5), (tok(r.uniform(140, 155), .11, .9, ((310, .4),)), .8, .004), (yirt(r, .17, 900, 5200, 90), .75, .0), (cit(r, 170, .20, 1100, 7000, .5), .6, .003), (kabar(r, 18, .2, 500, 1900), .45, .06), (sprey(r, .2), .18, .04)],
 'elma': lambda r: [ac(r, .7), (tok(r.uniform(290, 325), .055, .5, ((620, .4), (1130, .22))), .75, .001), (cit(r, 260, .075, 1500, 9000), 1.0, 0), (cit(r, 38, .20, 1200, 6000, .9), .5, .03), (kabar(r, 6, .12, 900, 2400, .012), .22, .04)],
 'kivi': lambda r: [ac(r, .18), (tok(r.uniform(205, 225), .07, .7), .75, .002), (yirt(r, .07, 700, 3000, 300), .35, 0), (ezik(r, .17, 420, 1900, 3), .85, .01), (kabar(r, 16, .18, 480, 1800, .02), .6, .03)],
 'armut': lambda r: [ac(r, .45), (tok(r.uniform(225, 250), .07, .6, ((470, .35),)), .8, .002), (cit(r, 150, .08, 1200, 6500), .7, 0), (ezik(r, .15, 600, 2100), .4, .02), (kabar(r, 15, .2, 600, 2200), .5, .03), (sprey(r, .16), .14, .02)],
 'seftali': lambda r: [ac(r, .15), (tok(r.uniform(168, 185), .09, .8), .85, .002), (ezik(r, .24, 380, 1700, 2), .8, .006), (kabar(r, 30, .28, 420, 1700, .022), .8, .03), (sprey(r, .24, 2600, 9000), .2, .03)],
}
def uzum(r):
    k = [ac(r, .2)]; d = 0.0
    for i in range(int(r.integers(5, 8))):
        f = r.uniform(420, 820); t = T(.07); p = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * (1 - np.exp(-t * 70)))) / SR) * np.exp(-t * 75) * np.clip(t / .0008, 0, 1); koy(p, hp(r.standard_normal(90), 1500) * np.exp(-np.arange(90) / 18), 0, .35); k.append((p, r.uniform(.65, 1) * (1 - .06 * i), d)); d += r.uniform(.024, .044)
    return k + [(kabar(r, 12, .24, 900, 2600, .012), .32, .03), (sprey(r, .1, 4000), .08, .01)]
KES['uzum'] = uzum
def yildiz(r):
    k = [ac(r, .5), (tok(260, .06, .6), .6, .002), (cit(r, 160, .07, 1800, 9000), .6, 0), (kabar(r, 14, .2, 800, 2600), .4, .03)]
    return k + [(can(m, .5, .9), .17, .02 + .045 * i) for i, m in enumerate((84, 88, 91, 96, 100, 103))]
KES['yildiz'] = yildiz
TIZ = dict(karpuz=9, portakal=6, cilek=6, muz=1, ananas=4, elma=0, kivi=5, uzum=5, armut=6, seftali=5, yildiz=3)   # kabuk 'şak'ı iPad hoparlöründe belirgin olsun
for ad, f in KES.items():
    for v in (1, 2, 3): r = R(ad, v); E[f'k_{ad}{v}'] = bicim(f(r), -15 if ad in ('muz', 'cilek', 'uzum') else -14.5, tiz=TIZ[ad])
# ---- ortak katmanlar ----
for v in (1, 2, 3):  # hava 'vışş' (parmak hızı kazancı ve perdeyi verir)
    r = R('vis', v); sn = (.20, .24, .28)[v - 1]; n = n_(sn); x = r.standard_normal(n + 2000); y = np.zeros(n); b = 256; w = np.hanning(b * 2)
    for i in range(0, n - b * 2, b): a = i / n; f = 900 + 3300 * np.sin(np.pi * min(1, a * 1.15)) ** 1.3; y[i:i + b * 2] += bp(x[i:i + b * 2 + 300], f * .62, f * 1.6, 1)[300:] * w
    a = np.arange(n) / n; E[f'vis{v}'] = bicim([(tepe(y * np.sin(np.pi * a ** .62) ** 1.6), 1, 0)], -20)
for v in (1, 2, 3): r = R('su', v); E[f'su{v}'] = bicim([(kabar(r, 26, .34, 500, 2500, .016), .8, 0), (sprey(r, .3, 2400, 10000), .35, 0), (ezik(r, .16, 600, 2200), .4, 0)], -18)
x = R('hava').standard_normal(n_(2.4)); k = n_(.4); y = bp(x, 500, 5000, 1); y[:k] = y[:k] * np.sin(np.linspace(0, np.pi / 2, k)) + y[-k:] * np.cos(np.linspace(0, np.pi / 2, k)); E['hava'] = tepe(y[:-k], .5)   # sürekli hava (döngü)
E['nota'] = bicim([(marimba(72, .8, 1.0), .8, 0), (can(84, .3, .9), .14, 0)], -16); E['nota2'] = bicim([(marimba(84, .8, .8), .8, 0), (can(96, .3, .8), .12, 0)], -16)
# ---- oyun olayları ----
for v in (1, 2, 3):
    f = (300, 340, 270)[v - 1]; t = T(.13); p = sweep(f * (1 + 1.5 * (1 - np.exp(-t * 38)))) * np.exp(-t * 34) * np.clip(t / .0015, 0, 1); E[f'pop{v}'] = bicim([(p, 1, 0), (sprey(R('pop', v), .09, 800, 3500), .12, 0)], -21)
def dizi(cal, N, ara, g=.8, **k): return [(cal(m, g, **k), 1, i * ara) for i, m in enumerate(N)]
def oda(y, sn, hedef): y = np.concatenate([y, np.zeros(n_(.35))]); return kenar(bicim([(salon(y, .8, .22), 1, 0)], hedef), .001, .25)
def karis(k): y = np.zeros(max(n_(d) + len(x) for x, _, d in k)); [koy(y, x, d, g) for x, g, d in k]; return y
for i, N in enumerate(((72, 76, 79, 84), (72, 76, 79, 84, 88), (72, 76, 79, 84, 88, 91, 96))):
    A = [(marimba(m, .85, .7), .8, j * .062) for j, m in enumerate(N)] + [(can(m + 12, .5, 1.0), .22, j * .062 + .01) for j, m in enumerate(N)]; s = len(N) * .062
    A += [(pirinc(m, .5, .34 + .08 * i), .34, s) for m in (72, 76, 79, 84)[:3 + (i > 0)]] + [(alkis(.5, R('a', i)), .4, s)] + [(can(m, .4, 1.2), .16, s + .07 * j) for j, m in enumerate((96, 91, 100, 103)[:2 + i])]; E[f'seri{i + 1}'] = oda(karis(A), 0, -15)
E['renk'] = oda(karis([(kalimba(m, .8), .8, j * .07) for j, m in enumerate((67, 72, 76, 79))] + [(can(m, .4), .2, .28 + j * .05) for j, m in enumerate((84, 88, 91))]), 0, -17)
E['tamam'] = oda(karis([(kalimba(m, .8), .7, j * .075) for j, m in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91, 96))] + [(can(m, .5), .2, .3 + j * .075) for j, m in enumerate((79, 84, 88, 91, 96, 100, 103))] + [(pirinc(m, .45, .7), .3, .78) for m in (67, 72, 76)]), 0, -15.5)
E['dev'] = oda(karis([(bas(m, .9, .45), .9, d) for m, d in ((48, 0), (48, .22), (43, .44), (48, .66))] + [(pirinc(m, .7, .16), .45, d) for m, d in ((60, 0), (60, .22), (55, .44))] + [(pirinc(m, .75, .8), .4, .66) for m in (60, 64, 67, 72)] + [(davul(90, .9), .8, d) for d in (0, .22, .44, .66)] + [(can(m, .5), .2, .7 + j * .06) for j, m in enumerate((84, 88, 91, 96))]), 0, -15)
for v in (1, 2): r = R('devv', v); E[f'devvur{v}'] = bicim([(tok(86 + 6 * v, .2, 1.2, ((170, .4),)), 1, 0), (kabar(r, 20, .3, 260, 1000, .03), .5, .03), (sprey(r, .25), .15, .02)], -14)
r = R('patla'); E['devpatla'] = oda(karis([(tok(78, .3, 1.6, ((150, .5), (240, .3))), 1.1, 0), (cit(r, 420, .35, 700, 7000, .4), .8, 0), (ezik(r, .5, 300, 2400, 1.5), .8, .02), (kabar(r, 90, .8, 280, 2200, .026), 1.0, .05), (sprey(r, .7), .4, .02)] + [(can(m, .5), .22, .25 + .06 * j) for j, m in enumerate((79, 84, 88, 91, 96, 100, 103, 108))]), 0, -13)
b = 60 / 108
M = [(0, 'C5', .5), (.5, 'E5', .5), (1, 'G5', .5), (1.5, 'C6', 1), (2.5, 'A5', .5), (3, 'C6', .5), (3.5, 'D6', .5), (4, 'E6', 2)]
E['kutla'] = oda(karis([(pirinc(midi(n), .75, d * b * .85), .5, t * b) for t, n, d in M] + [(pirinc(midi(n) - (5 if t < 4 else 4), .55, d * b * .85), .3, t * b) for t, n, d in M] + [(marimba(midi(n), .8, .6), .5, t * b) for t, n, d in M] + [(can(midi(n) + 12, .5), .16, t * b) for t, n, d in M] + [(bas(midi(n), .9, .5), .8, t * b) for t, n in ((0, 'C3'), (1, 'E3'), (2.5, 'F3'), (3.5, 'G3'), (4, 'C3'))] + [(davul(95, .9), .7, t * b) for t in (0, 1.5, 2.5, 3.5, 4)] + [(alkis(.6, R('k', t)), .45, t * b) for t in (1, 3, 4)] + [(tef(.5), .35, t * b) for t in (0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4)] + [(can(m, .5, 1.4), .15, (4.2 + j * .22) * b) for j, m in enumerate((96, 100, 103, 108, 103, 108))]), 0, -14.5)
E['konfeti'] = bicim([(tok(180, .06, 2), .8, 0), (cit(R('kon'), 60, .4, 2500, 9000, 1.0), .5, .02), (sprey(R('kon2'), .3, 3000), .25, 0)], -20)
E['son'] = oda(karis([(kalimba(m, .7), .8, j * .16) for j, m in enumerate((79, 76, 72, 67, 72))] + [(kalimba(m, .5), .5, .64) for m in (60, 64)]), 0, -19)
E['dugme'] = bicim([(marimba(79, .7, .3), .8, 0), (tahta(1500, .5), .35, 0)], -19); E['dugme2'] = bicim([(marimba(72, .7, .3), .8, 0), (tahta(1200, .5), .35, 0)], -20)
E['baslat'] = oda(karis([(marimba(m, .85, .6), .8, j * .07) for j, m in enumerate((67, 72, 76, 79, 84))] + [(ukulele(m, .7), .4, .35) for m in (67, 72, 76, 81)] + [(can(96, .5), .2, .35)]), 0, -16)
E['pirilti'] = bicim([(can(m, .4, .9), .4, j * .05) for j, m in enumerate((96, 103, 100, 108))], -23)
# ---- yavru dinozorlar: minik gırtlak + ağız tınıları (ünlüler), yumuşak ve yüksek perdeli ----
UNLU = dict(a=(950, 1500, 2900), e=(620, 2200, 3000), i=(380, 2700, 3400), o=(560, 1050, 2800), u=(400, 900, 2600), m=(300, 1100, 2300))
def yavru(notalar, agiz, boy=1.0, puruz=.0, tit=5.5, hava=.05, tohum=1):
    """notalar [(sn, hz)], agiz [(sn, ünlü, açıklık)]"""
    r = np.random.default_rng(tohum); sn = notalar[-1][0]; t = T(sn); f = np.exp(np.interp(t, [a for a, _ in notalar], [np.log(b) for _, b in notalar])); f = lp(np.pad(f, (2000, 0), mode='edge'), 35, 1)[2000:] * (1 + .018 * np.sin(2 * np.pi * tit * t) * np.clip(t / .15, 0, 1) + .006 * lp(r.standard_normal(len(t)), 30) * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 22) if k * f.max() < 15000); s = s * (1 - puruz * (.5 + .5 * np.sin(2 * np.pi * 34 * t))) + hava * r.standard_normal(len(t))
    ts = [a for a, _, _ in agiz]; g = np.interp(t, ts, [c for _, _, c in agiz]); g = lp(np.pad(g, (2000, 0), mode='edge'), 45, 1)[2000:]; y = np.zeros(len(t)); B = 256; w = np.hanning(2 * B); X = np.pad(s, (1024, 2 * B)); F = [np.interp(t, ts, [UNLU[u][i] * boy for _, u, _ in agiz]) for i in range(3)]
    for i in range(0, len(t), B):
        x = X[i:i + 1024 + 2 * B]; c = .28 * x; j = min(i, len(t) - 1)
        for q, (a, bw) in enumerate(((1, 110), (.55, 160), (.22, 240))): c = c + a * rez(x, F[q][j], F[q][j] / bw)
        c = c[1024:] * w; m = min(2 * B, len(t) - i); y[i:i + m] += c[:m]
    return kenar(tepe(y * g), .006, .04)
def hap(f, boy, v):  # dudak 'hh-ap': kısa açılış + kapanış şaplağı
    y = yavru([(0, f * 1.05), (.05, f * 1.35), (.11, f * .95)], [(0, 'a', 0), (.018, 'a', 1), (.07, 'a', .9), (.10, 'o', .1), (.11, 'm', 0)], boy, 0, 5, .25, v); r = R('hap', f, v); return bicim([(y, .7, 0), (tok(f * .7, .045, 1.2), .9, .088), (ezik(r, .06, 900, 2300), .5, .088), (kabar(r, 5, .06, 700, 1800, .012), .4, .1)], -15)
def cig(boy, v):  # 'hart hurt' çiğneme: boğuk, ağız kapalı
    r = R('cig', boy, v); return bicim([(lp(cit(r, 70, .075, 600, 3000), 2400), .8, 0), (tok(190 * boy, .05, .6), .6, .002), (lp(ezik(r, .10, 420, 1000), 2600), .6, .03), (kabar(r, 4, .08, 420, 1000, .018), .3, .05)], -20.5)
def yut(boy): t = T(.20); f = 330 * boy; a = np.sin(2 * np.pi * np.cumsum(f * np.interp(t, (0, .05, .11, .2), (1, .62, 1.25, 1.75))) / SR) * np.interp(t, (0, .008, .05, .085, .11, .2), (0, .8, .35, .1, .9, 0)); return bicim([(a, 1, 0), (kabar(R('yut', boy), 5, .1, 400, 1000, .02), .3, .08)], -19)
DINO = {  # ad: (perde, ağız boyu)
 'stego': (330, 1.05), 'uc': (430, 1.18), 'uzun': (265, .92)}
SEV = {
 'stego': [([(0, 300), (.09, 420), (.2, 390), (.27, 520), (.42, 470)], [(0, 'm', 0), (.03, 'm', .5), (.09, 'a', 1), (.19, 'e', .7), (.24, 'a', 1), (.36, 'a', .7), (.42, 'o', 0)]),
           ([(0, 360), (.1, 470), (.14, 360), (.24, 500), (.28, 380), (.44, 540)], [(0, 'e', 0), (.03, 'e', 1), (.1, 'e', .15), (.14, 'e', 1), (.24, 'e', .15), (.28, 'a', 1), (.4, 'a', .7), (.44, 'a', 0)]),
           ([(0, 310), (.25, 350), (.38, 330), (.55, 420)], [(0, 'm', 0), (.05, 'm', .8), (.3, 'm', .9), (.4, 'a', 1), (.5, 'a', .6), (.55, 'a', 0)])],
 'uc': [([(0, 440), (.12, 720), (.22, 640), (.34, 800)], [(0, 'u', 0), (.03, 'u', .8), (.12, 'i', 1), (.27, 'i', .9), (.34, 'i', 0)]),
        ([(0, 520), (.06, 650), (.10, 520), (.16, 690), (.2, 540), (.3, 780)], [(0, 'i', 0), (.02, 'i', 1), (.07, 'i', .1), (.1, 'i', 1), (.17, 'i', .1), (.2, 'e', 1), (.27, 'e', .7), (.3, 'e', 0)]),
        ([(0, 430), (.1, 560), (.3, 500), (.45, 620)], [(0, 'm', 0), (.04, 'u', .7), (.14, 'a', 1), (.32, 'e', .9), (.45, 'i', 0)])],
 'uzun': [([(0, 235), (.2, 300), (.42, 280), (.62, 350)], [(0, 'm', 0), (.06, 'm', .6), (.2, 'u', 1), (.45, 'o', 1), (.56, 'o', .6), (.62, 'u', 0)]),
          ([(0, 260), (.14, 345), (.3, 270), (.44, 370), (.66, 330)], [(0, 'u', 0), (.04, 'o', 1), (.2, 'o', .3), (.3, 'u', .9), (.44, 'o', 1), (.6, 'o', .6), (.66, 'u', 0)]),
          ([(0, 270), (.3, 330), (.55, 300)], [(0, 'm', 0), (.06, 'm', .9), (.3, 'm', 1), (.48, 'm', .7), (.55, 'm', 0)])]}
for d, (f, boy) in DINO.items():
    for v in (1, 2): E[f'hap_{d}{v}'] = hap(f * (1, 1.08)[v - 1], boy, v); E[f'cig_{d}{v}'] = cig(boy, v)
    E['yut_' + d] = yut(boy)
    for v, (N, A) in enumerate(SEV[d], 1): E[f'sev_{d}{v}'] = bicim([(salon(np.concatenate([yavru(N, A, boy, 0, 6, .04, v), np.zeros(n_(.12))]), .35, .15), 1, 0)], -17.5)
if __name__ == '__main__':
    if '--tayf' in sys.argv:
        L = list(E.items())
        for i in range(0, len(L), 30): tayf(os.path.join(ATO, '..', f'tayf_efekt{i // 30 + 1}.png'), L[i:i + 30])
    P = {}
    for a, x in E.items():
        assert np.isfinite(x).all() and np.abs(x).max() < .99, a
        P[a] = mp3('e_' + a, x, 64 if len(x) < SR * .9 and a != 'hava' else 80 if a != 'hava' else 48)
    paket('efekt.js', 'SES_EFEKT', P, 'uretim/efekt.py yazar; elle değiştirme. Bütün efektler hesapla üretildi (mp3, base64).'); print(len(P), 'ses, toplam', round(sum(len(x) for x in E.values()) / SR, 1), 'sn')
