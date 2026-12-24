"""İkinci tur efektleri: istek, sürprizli meyveler, yumurta, yerler, seçim, yeni yavrular → sesler/efekt2.js     python efekt2.py [--tayf]
Yapı taşları efekt.py'den; bütün sesler hesapla üretilir."""
import efekt
from efekt import *
from arac import *
E = {}
def cam(r, adet, sn, alt=2600, ust=9500, us=1.8):
    """ince buz/cam şıngırtısı: tiz, kısa, dağınık çınlamalar"""
    y = np.zeros(n_(sn + .5))
    for i in range(adet):
        d = sn * r.random() ** us; f = alt * (ust / alt) ** r.random(); t = T(r.uniform(.08, .4)); x = (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 1.52 * t)) * np.exp(-t * r.uniform(14, 40)); koy(y, x, d, r.uniform(.2, 1) * np.exp(-1.6 * d / sn))
    return tepe(y)
def kayan(f0, f1, sn, bic=1.0, tit=0., tith=6): t = T(sn); a = (t / sn) ** bic; return sweep(f0 * (f1 / f0) ** a * (1 + tit * np.sin(2 * np.pi * tith * t)))
def ruzgar(r, sn, f0, f1, q=1.7):
    n = n_(sn); x = r.standard_normal(n + 2000); y = np.zeros(n); b = 256; w = np.hanning(b * 2)
    for i in range(0, n - b * 2, b): f = f0 * (f1 / f0) ** (i / n); y[i:i + b * 2] += bp(x[i:i + b * 2 + 300], f / q, f * q, 1)[300:] * w
    return tepe(y * np.sin(np.pi * np.arange(n) / n) ** 1.2)
# ---- istek: baloncuk açılır (soru gibi yükselen iki nota), istenen dilim gelince sevinç ----
t = T(.10); pof = sweep(420 * (1 + 1.2 * (1 - np.exp(-t * 30)))) * np.exp(-t * 32) * np.clip(t / .002, 0, 1)
E['istek'] = oda(karis([(pof, .7, 0), (kalimba(72, .7), .55, .07), (kalimba(79, .75), .6, .19), (can(91, .35, .7), .10, .20)]), 0, -18.5)
E['istekoldu'] = oda(karis([(marimba(m, .85, .55), .75, d) for m, d in ((79, 0), (84, .085), (88, .17), (84, .255), (91, .34))] + [(ukulele(m, .75, .8), .32, .34) for m in (72, 76, 79, 84)] + [(can(m, .45, 1.0), .15, .36 + j * .055) for j, m in enumerate((96, 100, 103, 108))] + [(alkis(.5, R('io', d)), .30, d) for d in (.34, .5)]), 0, -16)
E['istekbitti'] = oda(karis([(kalimba(76, .5), .5, 0), (kalimba(72, .45), .45, .13)]), 0, -24)
# ---- buz: çatlama + şıngırtı; zaman yavaşlar / açılır ----
r = R('buz'); E['buz'] = oda(karis([(tok(420, .05, .9, ((980, .4),)), .9, 0), (cit(r, 240, .16, 2200, 11000), .9, 0), (cit(r, 60, .42, 1800, 9000, 1.0), .5, .05), (cam(r, 46, .8), .55, .03)]), 0, -14.5)
r = R('yav'); E['yavasla'] = oda(karis([(tepe(kayan(900, 170, 1.0, .6) * np.sin(np.pi * T(1.0) / 1.0) ** .7), .42, 0), (ruzgar(r, 1.1, 2600, 380), .5, 0)] + [(can(m, .3, 1.3), .13, .10 + .13 * j * (1 + .12 * j)) for j, m in enumerate((103, 100, 96, 91, 88))]), 0, -19)
r = R('hiz'); E['hizlan'] = oda(karis([(tepe(kayan(190, 820, .55, 1.5) * np.sin(np.pi * T(.55) / .55) ** .8), .36, 0), (ruzgar(r, .6, 450, 2900), .5, 0)] + [(can(m, .35, .7), .12, .28 + .055 * j) for j, m in enumerate((91, 96, 100, 103))]), 0, -20)
# ---- balon: gıcır gıcır ip, sonra ıslıkla neşeyle süzülür ----
sn = 1.5; t = T(sn); isl = kayan(520, 1180, sn, .8, .035, 7.5) * np.interp(t, (0, .08, .9, sn), (0, 1, .7, 0)); isl = isl + .12 * lp(R('bal').standard_normal(len(t)), 3000) * np.interp(t, (0, .1, sn), (0, .5, 0))
gic = lambda f: tepe(sg.sawtooth(2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(np.pi * T(.07) / .07))) / SR) * np.sin(np.pi * T(.07) / .07) ** 2)
E['balon'] = oda(karis([(lp(gic(620), 3500), .22, 0), (lp(gic(780), 3500), .22, .08), (tepe(lp(isl, 5000)), .42, .12)] + [(kalimba(m, .6), .32, .2 + .14 * j) for j, m in enumerate((72, 76, 79, 84, 88))]), 0, -18.5)
# ---- mıknatıs: yaylanan 'vınnn' yükselir, sonunda 'tık' yapışır ----
sn = .95; t = T(sn); f = 150 * (2.4 ** (t / sn)); d = 9 * (2.2 ** (t / sn)); v = np.sin(2 * np.pi * np.cumsum(f) / SR) + .55 * np.sin(4 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(6 * np.pi * np.cumsum(f * 1.004) / SR); v = v * (.62 + .38 * np.sin(2 * np.pi * np.cumsum(d) / SR)) * np.interp(t, (0, .06, .8, sn), (0, .8, 1, 0))
E['miknatis'] = oda(karis([(tepe(v), .6, 0), (ruzgar(R('mik'), .9, 500, 2600), .25, .05)] + [(can(m, .35, .8), .10, .15 + .12 * j) for j, m in enumerate((84, 88, 91, 96, 100))] + [(tok(520, .035, .5, ((1300, .5), (2350, .35))), .7, .93), (tok(560, .03, .5, ((1400, .5),)), .4, 1.0)]), 0, -17)
# ---- yumurta ----
for v in (1, 2, 3): r = R('ytik', v); E[f'yumtik{v}'] = bicim([(tok((640, 720, 580)[v - 1], .04, .35, ((1500, .4), (2300, .2))), 1, 0), (tok((600, 690, 640)[v - 1], .035, .3, ((1450, .4),)), .55, .075 + .01 * v), (cit(r, 6, .05, 1500, 5000), .12, 0)], -19)
for v in (1, 2): r = R('ycat', v); E[f'yumcat{v}'] = oda(karis([(tok(330 + 40 * v, .07, .6, ((900, .4),)), .9, 0), (cit(r, 90, .14, 1300, 7500), 1, 0), (cit(r, 34, .5, 1000, 5500, 1.2), .6, .10), (tok(520, .04, .4, ((1300, .4),)), .35, .30)]), 0, -16)
r = R('ycik'); E['yumcik'] = oda(karis([(tok(210, .10, 1.0, ((560, .4),)), .9, 0), (cit(r, 230, .30, 1000, 7500, .4), .9, 0), (sprey(r, .3, 3000), .12, .02)] + [(kalimba(m, .8), .55, .22 + j * .07) for j, m in enumerate((67, 72, 76, 79, 84, 88))] + [(pirinc(m, .5, .75), .24, .66) for m in (67, 72, 76, 79)] + [(can(m, .5, 1.3), .16, .5 + j * .08) for j, m in enumerate((84, 88, 91, 96, 100, 103, 108))] + [(tef(.5), .25, .66)]), 0, -15)
r = R('yyuv'); y = np.zeros(n_(1.3)); [koy(y, tok(150 + 12 * (j % 3), .07, .4, ((420, .3),)), .11 * j * (1 + .035 * j), .9 * (1 - .05 * j)) for j in range(9)]; E['yumyuvar'] = bicim([(y, 1, 0), (ruzgar(r, 1.2, 260, 420), .12, 0)], -21)
# ---- yerlere varış ----
E['yer_kir'] = oda(karis([(ukulele(m, .75, .9), .4, .012 * j) for j, m in enumerate((67, 72, 76, 79))] + [(marimba(m, .8, .6), .6, .28 + .1 * j) for j, m in enumerate((76, 79, 84))] + [(tepe(kayan(f, f * 1.25, .07, 1) * np.sin(np.pi * T(.07) / .07)), .07, d) for f, d in ((3100, .62), (3500, .72), (3200, .84))]), 0, -18)
def celik(m, g=.7, sure=.9):
    """çelik tava (kumsal)"""
    f = hz(m); t = T(sure); y = sum(a * np.sin(2 * np.pi * f * k * t + .3 * np.sin(2 * np.pi * 5.5 * t)) * np.exp(-t * dd) * np.clip(t / at, 0, 1) for k, a, dd, at in ((1, 1, 4.5, .003), (2.003, .55, 5.5, .012), (3.01, .28 * g, 8, .02), (4.1, .13 * g, 13, .004), (5.9, .06, 30, .001)) if f * k < 15000); return kenar(y * g, .0015, .1)
def kutu(m, g=.6, sure=1.3):
    """müzik kutusu / buz çanı (kar)"""
    f = hz(m); t = T(sure); y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * dd) for k, a, dd in ((1, 1, 3.8), (1.003, .4, 3.4), (3.0, .16, 9), (6.27, .10 * g, 28)) if f * k < 16000); return kenar(y * g, .0012, .12)
def flut(m, g=.6, sure=.6):
    """yumuşak tahta flüt (gece)"""
    f = hz(m); t = T(sure); e = np.clip(t / .05, 0, 1) * np.clip((sure - t) / .14, 0, 1); v = 1 + .005 * np.sin(2 * np.pi * 4.8 * t) * np.clip(t / .25 - .5, 0, 1); ph = 2 * np.pi * np.cumsum(f * v) / SR; r = np.random.default_rng(int(m)); return kenar((np.sin(ph) + .22 * np.sin(2 * ph + .4) + .07 * np.sin(3 * ph) + .05 * bp(r.standard_normal(len(t)), f * .9, f * 2.2, 1)) * e * g, .004, .05)
def dalga(r, sn, tepe_=.45): t = T(sn); y = bp(r.standard_normal(len(t)), 300, 5200, 1); k = np.interp(t, (0, sn * tepe_, sn), (0, 1, 0)) ** 1.6; return tepe(lp(y, 2600, 1) * k)
def zil(g=.5, r=None): r = r or np.random.default_rng(8); t = T(.16); return kenar(sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (26 + 3 * i)) for i, f in enumerate((4120, 5080, 6230, 7350, 8810))) * .2 * g + hp(r.standard_normal(len(t)), 7500) * np.exp(-t * 60) * .06 * g, .002, .03)
E['yer_kumsal'] = oda(karis([(dalga(R('dal'), 1.7), .30, 0)] + [(celik(m, .75), .5, .25 + .11 * j) for j, m in enumerate((67, 72, 76, 74, 79))]), 0, -18)
E['yer_kar'] = oda(karis([(kutu(m, .7), .5, .12 * j) for j, m in enumerate((84, 79, 88, 86, 91))] + [(zil(.7, R('z', j)), .35, .12 * j) for j in range(8)] + [(ruzgar(R('kar'), 1.4, 700, 1500), .10, 0)]), 0, -18.5)
E['yer_gece'] = oda(karis([(flut(m, .7, s), .42, d) for m, d, s in ((67, 0, .35), (72, .3, .35), (76, .6, .9))] + [(kalimba(m, .5), .28, .72 + .12 * j) for j, m in enumerate((84, 88, 91, 96))] + [(can(m, .3, 1.3), .07, .8 + .17 * j) for j, m in enumerate((103, 108, 100))]), 0, -18.5)
# ---- seçim ekranları ----
E['ac'] = bicim([(ruzgar(R('ac'), .22, 700, 2400), .30, 0), (marimba(72, .6, .3), .5, .03), (marimba(79, .65, .35), .55, .11)], -20)
E['kapat'] = bicim([(ruzgar(R('kp'), .2, 2200, 700), .28, 0), (marimba(76, .6, .3), .5, .02), (marimba(69, .55, .3), .5, .10)], -21)
E['otur'] = bicim([(tok(200, .07, 1.1), .7, 0), (marimba(76, .75, .35), .55, .02), (marimba(84, .75, .4), .6, .09)], -18.5)
E['kalk'] = bicim([(pof, .5, 0), (marimba(79, .6, .3), .45, .01), (marimba(72, .55, .3), .45, .09)], -21)
# ---- yavrular: yeni dördü (hap, cig, yut, sev) ve yedisinin kısa selamı ----
YENI = {  # ad: (perde, ağız boyu, pürüz)
 'anki': (285, .98, .22), 'para': (380, 1.0, 0), 'paki': (400, 1.12, .06), 'igu': (350, 1.08, 0)}
SEVY = {
 # tombul, hafif homurtulu 'hom hom haa'
 'anki': [([(0, 230), (.1, 290), (.15, 235), (.26, 300), (.32, 250), (.56, 380)], [(0, 'm', 0), (.03, 'o', .9), (.11, 'm', .15), (.16, 'o', .9), (.27, 'm', .15), (.33, 'a', 1), (.48, 'a', .8), (.56, 'o', 0)]),
          ([(0, 260), (.22, 340), (.40, 300), (.52, 350)], [(0, 'm', 0), (.05, 'm', .9), (.2, 'a', 1), (.4, 'o', .8), (.52, 'm', 0)]),
          ([(0, 240), (.08, 320), (.12, 250), (.2, 330), (.24, 260), (.4, 370)], [(0, 'o', 0), (.02, 'o', 1), (.09, 'm', .1), (.12, 'o', 1), (.21, 'm', .1), (.24, 'a', 1), (.35, 'a', .7), (.4, 'a', 0)])],
 # ibiğinden boru gibi melodik 'tuu-duuu'
 'para': [([(0, 392), (.16, 392), (.2, 523), (.5, 523), (.62, 494)], [(0, 'u', 0), (.03, 'u', 1), (.15, 'u', .25), (.2, 'u', 1), (.5, 'o', .8), (.62, 'u', 0)]),
          ([(0, 330), (.12, 392), (.24, 440), (.36, 523), (.62, 587)], [(0, 'u', 0), (.03, 'u', 1), (.12, 'u', .4), (.16, 'o', 1), (.26, 'u', .4), (.36, 'o', 1), (.54, 'u', .8), (.62, 'u', 0)]),
          ([(0, 523), (.14, 440), (.18, 523), (.32, 440), (.36, 587), (.6, 659)], [(0, 'u', 0), (.02, 'u', 1), (.14, 'u', .2), (.18, 'u', 1), (.32, 'u', .2), (.37, 'o', 1), (.52, 'o', .7), (.6, 'u', 0)])],
 # kısa, zıpır 'hey-hop'
 'paki': [([(0, 420), (.09, 620), (.13, 430), (.24, 700)], [(0, 'e', 0), (.015, 'e', 1), (.09, 'e', .1), (.13, 'o', 1), (.2, 'o', .8), (.24, 'm', 0)]),
          ([(0, 400), (.07, 540), (.1, 420), (.17, 560), (.2, 440), (.27, 590), (.3, 460), (.42, 680)], [(0, 'a', 0), (.015, 'a', 1), (.075, 'a', .1), (.1, 'a', 1), (.175, 'a', .1), (.2, 'a', 1), (.275, 'a', .1), (.3, 'e', 1), (.38, 'e', .8), (.42, 'e', 0)]),
          ([(0, 380), (.12, 430), (.3, 730)], [(0, 'm', 0), (.04, 'u', .7), (.16, 'i', 1), (.26, 'i', .8), (.3, 'i', 0)])],
 # onaylar gibi inip çıkan 'hı-hıı / eee-heyy'
 'igu': [([(0, 370), (.1, 340), (.15, 360), (.3, 520), (.44, 470)], [(0, 'i', 0), (.02, 'i', .9), (.1, 'm', .15), (.15, 'i', .9), (.3, 'e', 1), (.4, 'e', .7), (.44, 'e', 0)]),
         ([(0, 340), (.18, 430), (.24, 400), (.4, 560), (.56, 500)], [(0, 'e', 0), (.03, 'e', .9), (.18, 'e', .5), (.26, 'e', 1), (.42, 'i', 1), (.5, 'i', .7), (.56, 'i', 0)]),
         ([(0, 360), (.2, 460), (.36, 390), (.5, 520)], [(0, 'm', 0), (.04, 'm', .9), (.2, 'a', 1), (.36, 'e', .8), (.5, 'i', 0)])]}
# ---- yeni meyvelerin kesme sesleri ----
KES2 = {
 'hindistan': (lambda r: [ac(r, .6), (tok(r.uniform(255, 285), .09, .6, ((610, .55), (1020, .3))), 1.0, .001), (cit(r, 120, .07, 900, 5200), .8, 0), (ezik(r, .16, 500, 1500), .3, .03), (kabar(r, 30, .28, 380, 1500, .024), .7, .05), (sprey(r, .22, 2600), .22, .04)], 2),
 'mango': (lambda r: [ac(r, .14), (tok(r.uniform(172, 190), .09, .8), .85, .002), (ezik(r, .22, 420, 1500, 2.2), .9, .005), (kabar(r, 20, .24, 420, 1600, .022), .65, .03), (sprey(r, .16, 2800), .12, .03)], 4),
 'nar': (lambda r: [ac(r, .45), (tok(r.uniform(195, 220), .08, .8, ((430, .3),)), .8, .002), (yirt(r, .08, 1100, 5200, 200), .5, 0), (cit(r, 90, .26, 1400, 6500, 1.0), .7, .02), (kabar(r, 34, .30, 700, 2700, .012), .7, .03), (sprey(r, .2), .2, .02)], 4),
 'ahududu': (lambda r: [ac(r, .16), (tok(r.uniform(270, 300), .05, .6), .5, .002), (ezik(r, .12, 800, 2900), .75, .004), (kabar(r, 26, .18, 900, 3200, .010), .7, .01), (sprey(r, .1, 3800), .12, .01)], 5),
 'ejder': (lambda r: [ac(r, .35), (tok(r.uniform(180, 200), .09, .8), .75, .002), (yirt(r, .10, 900, 4200, 220), .5, 0), (ezik(r, .18, 520, 2200), .7, .012), (cit(r, 60, .12, 2200, 8000, .8), .35, .03), (kabar(r, 18, .2, 560, 2100), .5, .03)], 4),
 'incir': (lambda r: [ac(r, .12), (tok(r.uniform(205, 225), .06, .7), .7, .002), (ezik(r, .17, 1100, 480, 2), .85, .003), (cit(r, 40, .12, 2500, 8000, .9), .25, .02), (kabar(r, 10, .15, 520, 1500, .018), .45, .03)], 3)}
for ad, (f, tz) in KES2.items():
    for v in (1, 2): E[f'k_{ad}{v}'] = bicim(f(R(ad, v)), -15 if ad in ('ahududu', 'incir') else -14.5, tiz=tz)
def kirp(x):  # duyulmayan kuyruk dosyada yer tutmasın
    v = np.abs(x); k = np.where(v > max(v.max() * .004, .0012))[0][-1]; return kenar(x[:min(len(x), k + n_(.03))], .0005, .04)
def gir(y, boy=.12): return np.concatenate([y, np.zeros(n_(boy))])
# ---- yavruların minik şakaları (perdeyi oyun yavruya göre kaydırır) ----
def ses_(N, A, hedef=-19, boy=1.05, pz=0, hv=.04, th=60): return bicim([(salon(gir(yavru(N, A, boy, pz, 6, hv, th)), .35, .15), 1, 0)], hedef)
def kik(n, f, tohum):  # 'hi hi hi'
    N, A = [], []
    for j in range(n): t0 = j * .115; q = f * (1 + .10 * (j % 2) - .035 * j); N += [(t0, q * 1.12), (t0 + .07, q * .92)]; A += [(t0, 'i', 0), (t0 + .018, 'i', 1), (t0 + .06, 'e', .6), (t0 + .085, 'e', 0)]
    N.append((n * .115, f)); A.append((n * .115, 'e', 0)); return ses_(N, A, -19.5, 1.1, 0, .16, tohum)
E['kikir1'] = kik(4, 520, 61); E['kikir2'] = kik(5, 470, 62)
r = R('hap'); E['hapsir'] = bicim([(yavru([(0, 330), (.14, 380), (.2, 370), (.40, 520), (.46, 540)], [(0, 'a', 0), (.03, 'a', .5), (.13, 'a', .1), (.2, 'a', .55), (.4, 'a', .8), (.46, 'a', 0)], 1.1, 0, 5, .22, 63), .55, 0), (tepe(bp(r.standard_normal(n_(.16)), 2600, 9000) * np.interp(T(.16), (0, .01, .16), (0, 1, 0)) ** 1.5), .42, .56), (yavru([(0, 620), (.08, 700), (.24, 380)], [(0, 'i', 0), (.01, 'i', 1), (.1, 'u', .9), (.24, 'u', 0)], 1.1, 0, 5, .12, 64), .9, .62), (can(96, .3, .6), .05, .95)], -18.5)
t = T(.09); E['burun'] = bicim([(sweep(520 * (1 + .9 * np.sin(np.pi * t / .09))) * np.sin(np.pi * t / .09) ** 1.4, .8, 0), (kalimba(84, .5)[:n_(.5)], .35, .05)], -22)
E['vay'] = ses_([(0, 300), (.25, 420), (.55, 440), (.9, 330)], [(0, 'u', 0), (.06, 'u', .8), (.25, 'o', 1), (.6, 'o', .9), (.9, 'u', 0)], -19.5, 1.05, 0, .06, 65)
E['tip'] = bicim([(tok(115, .10, .8, ((240, .25),)), 1, 0), (lp(sprey(R('tip'), .08, 400, 1800), 1800), .10, 0)], -20)
E['tos'] = bicim([(tok(430, .055, .4, ((1010, .5), (1720, .25))), 1, 0), (tok(180, .06, .6), .5, 0)], -19.5)
def boru(m, sn): return pirinc(m, .6, sn) + np.pad(yavru([(0, hz(m) * .97), (.04, hz(m)), (sn, hz(m))], [(0, 'u', 0), (.03, 'u', 1), (sn * .8, 'o', .8), (sn, 'u', 0)], 1, 0, 5, .03, m), (0, n_(sn + .08) - n_(sn))) * .35
E['ot'] = oda(karis([(boru(67, .13), .7, 0), (boru(67, .10), .6, .17), (boru(72, .42), .75, .30)]), 0, -19)
r = R('gur'); t = T(.75); E['gurul'] = bicim([(tepe(sweep(95 + 28 * np.sin(2 * np.pi * 2.6 * t) + 14 * lp(r.standard_normal(len(t)), 9) * 40) * (.5 + .5 * np.sin(2 * np.pi * 17 * t)) * np.sin(np.pi * t / .75) ** .8), .8, 0), (kabar(r, 14, .6, 190, 520, .04), .6, .05)], -22)
r = R('uyku'); E['uyku'] = bicim([(tepe(lp(r.standard_normal(n_(.7)), 900) * (.55 + .45 * np.sin(2 * np.pi * 24 * T(.7))) * np.sin(np.pi * T(.7) / .7) ** 1.3), .6, 0), (yavru([(0, 300), (.5, 220)], [(0, 'u', 0), (.06, 'u', .6), (.3, 'u', .4), (.5, 'u', 0)], .95, 0, 4, .30, 66), .55, .82)], -24)
for d, (f, boy, pz) in YENI.items():
    for v in (1, 2): E[f'hap_{d}{v}'] = hap(f * (1, 1.08)[v - 1], boy, v + 10 * len(d)); E[f'cig_{d}{v}'] = cig(boy * (1.02 if d == 'igu' else 1), v)
    E['yut_' + d] = yut(boy)
    for v, (N, A) in enumerate(SEVY[d], 1):
        E[f'sev_{d}{v}'] = bicim([(salon(gir(yavru(N, A, boy, pz, 6 if d != 'para' else 5, .04, v + 20)), .35, .15), 1, 0)], -17.5)
B = {**efekt.DINO, **{a: q[:2] for a, q in YENI.items()}}
SELAM = {  # dokununca / şaka: yarım saniyelik 'merhaba'
 'stego': ([(0, 340), (.1, 450), (.16, 380), (.3, 430)], [(0, 'e', 0), (.02, 'e', 1), (.11, 'm', .2), (.16, 'a', 1), (.25, 'a', .7), (.3, 'a', 0)]),
 'uc': ([(0, 560), (.1, 760), (.14, 600), (.24, 820)], [(0, 'i', 0), (.02, 'i', 1), (.1, 'i', .1), (.14, 'u', 1), (.21, 'u', .8), (.24, 'u', 0)]),
 'uzun': ([(0, 250), (.2, 330), (.4, 290)], [(0, 'm', 0), (.04, 'u', .9), (.2, 'o', 1), (.33, 'u', .8), (.4, 'u', 0)]),
 'anki': ([(0, 270), (.1, 230), (.16, 300), (.32, 260)], [(0, 'o', 0), (.02, 'o', 1), (.1, 'm', .3), (.16, 'o', 1), (.27, 'm', .7), (.32, 'm', 0)]),
 'para': ([(0, 392), (.12, 392), (.16, 587), (.38, 587)], [(0, 'u', 0), (.02, 'u', 1), (.12, 'u', .2), (.16, 'u', 1), (.31, 'u', .8), (.38, 'u', 0)]),
 'paki': ([(0, 520), (.07, 640), (.1, 480), (.2, 640)], [(0, 'o', 0), (.015, 'o', 1), (.07, 'm', .1), (.1, 'e', 1), (.17, 'e', .8), (.2, 'e', 0)]),
 'igu': ([(0, 400), (.1, 360), (.15, 420), (.32, 540)], [(0, 'e', 0), (.02, 'e', 1), (.1, 'm', .2), (.15, 'e', 1), (.26, 'i', .8), (.32, 'i', 0)])}
for d, (N, A) in SELAM.items(): E['selam_' + d] = bicim([(salon(gir(yavru(N, A, B[d][1], YENI.get(d, (0, 0, 0))[2], 6, .04, 40)), .35, .15), 1, 0)], -18)
if __name__ == '__main__':
    if '--tayf' in sys.argv:
        L = list(E.items())
        for i in range(0, len(L), 30): tayf(os.path.join(ATO, '..', f'tayf_yeni{i // 30 + 1}.png'), L[i:i + 30])
    P = {}; E = {a: kirp(x) for a, x in E.items()}
    for a, x in E.items():
        assert np.isfinite(x).all() and np.abs(x).max() < .99, a
        P[a] = mp3('e_' + a, x, 48 if len(x) < SR * .9 else 56)
    paket('efekt2.js', 'SES_EFEKT2', P, 'uretim/efekt2.py yazar; elle değiştirme. İkinci tur efektleri: hepsi hesapla üretildi (mp3, base64).'); print(len(P), 'ses, toplam', round(sum(len(x) for x in E.values()) / SR, 1), 'sn')
