"""python scenes.py street station …  K=.5 可以先算小張。輸出 raw/<name>.png"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town import *
from figure import figure, place, dummy
def day(m, fog=.05, sky=1.1): world(sky, (.86, .93, 1.)); fogbox(fog, (-60, -30, -.5), (60, 75, 26), .45); hills(m)
def row(m, slit=None, nlit=None, far=1):   # 照相館那一排，斜斜地往車站延伸
    a = .80; ux, uy = math.cos(a), math.sin(a); P = lambda t: (-3.4 + ux * t, 8.4 + uy * t, 0)
    group(lambda: shop(m, slit), P(0), a); group(lambda: neighbour(m, 5, 6.2, 2, nlit), P(5.3), a); far and group(lambda: neighbour(m, 5.6, 7.7, 5, nlit), P(10.7), a); group(lambda: neighbour(m, 5, 6.8, 7), P(-5.3), a)
def lantern(m, x, y, z, k=1, lm=None):
    lm = lm or m.lant; r = [.055, .115, .15, .165, .165, .15, .115, .055]; n = 20; vs = [(math.cos(t) * q * k, math.sin(t) * q * k, (.21 - i * .06) * k) for i, q in enumerate(r) for t in [2 * math.pi * j / n for j in range(n)]]; fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(7) for j in range(n)]
    o = mesh(vs, fs, lm); o.location = (x, y, z)
    for q in (.21, -.21): c = cyl((x, y, z + q * k - .02), (x, y, z + q * k + .02), .06 * k, m.dark)
def lanterns(m, a, b, sag, n, k=1):
    wire(a, b, sag, .008, m.wire)
    for i in range(n): t = (i + .5) / n; lantern(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t) - .26 * k, k)
def street():
    m = mats(); ground(m); group(lambda: station(m, 4, 0, .5 and mat('sl', (1., .9, .7), .5, emit=.35, var=.5, scale=.7)), (8.6, 29, 0), -.22); row(m, None, mat('nl', (1., .85, .6), .5, emit=2.2, var=.4, scale=.8), 0)
    lamp(m, 3.4, 9.0, on=False, d=-1, h=4.7); pole(m, 2.9, 20); pole(m, -5.9, 3.0); 
    for z, y in ((8.2, 0), (8.1, .4), (7.5, .1)): wire((-5.9 + y, 3, z), (2.7 + y, 19, z), .6, .014, m.wire); wire((2.7 + y, 19, z), (12, 34, z + .3), .5, .014, m.wire)
    wire((2.7, 19, 7.4), (4.6, 27, 5), .5, .012, m.wire); day(m, .034, 1.15); cam(1.9, -4.2, 1.6, (1.75, 12, 3.3), 27); render('street', spp=80, expo=.9)
def st_view():
    m = mats(); ground(m); group(lambda: station(m, 4, 20, mat('sl', (1., .9, .7), .5, emit=.3, var=.5, scale=.7)), (0, 0, 0)); lamp(m, 6.6, -6.5, on=False, d=-1)
    # 長椅
    for z, y in ((.45, -4.2), (.45, -4.05), (.45, -3.9), (.72, -3.74), (.9, -3.70)): box(3.9, y, z, 2.3, .11 if z < .5 else .03, .03 if z < .5 else .1, m.wood)
    for x in (2.95, 4.85): box(x, -4.05, 0, .06, .42, .45, m.dark); box(x, -3.72, .4, .06, .05, .65, m.dark)
    pole(m, -7.2, -3.4, 8.8)
    for q in (0, .35, .7): wire((-7.2 + q, -3.4, 8.5), (16, -9, 9.5 + q * .3), .7, .013, m.wire)
    for i, x in enumerate((-5, -4.2, 6.8)): pot(m, x, -1.2, .4, i + 9)
    day(m, .040, 1.2); cam(2.0, -14.8, 1.5, (1.75, 0, 4.0), 30); render('station', spp=80, expo=.9)
def nightstreet():
    m = mats(); ground(m); group(lambda: station(m, 11, 6, None, 2.2), (4.2, 27, 0), -.08); row(m, mat('sl', (1., .8, .55), .5, emit=.9, var=.6, scale=.8)); lamp(m, 2.9, 11.5, d=-1, e=330)
    coat, dk = mat('c', .03, .8), mat('d', .01, .5)
    f = figure('man', 1.62, m.dark, coat, dk, None, dk, face=False, cap=coat, coat=.62, look=.1, pitch=.25, lean=.10, arms=[((.27, -.02, 1.08), (.25, -.10, .84)), ((-.27, -.06, 1.10), (-.32, -.26, .90))], legs=[((.10, -.10, .47), (.12, -.16, .07)), ((-.09, .06, .47), (-.10, .20, .09))]); place(f, 1.75, 6.9, 0, 2.95)
    c = cyl((2.06, 7.2, 0), (2.0, 7.12, .92), .014, dk); world(.012, (.6, .75, 1.)); fogbox(.055, (-60, -30, -.5), (60, 75, 26), .5); pole(m, 6.2, 17); cam(1.1, -.6, 1.5, (1.2, 12, 2.55), 33); render('nightstreet', spp=110, expo=1.6)
def frame(m, w=1.12, h=2.32, back=1):   # 從照相館裡面看出去的門框
    wall = mat('iw', .14, .9, bump=.5, scale=3, var=.4, detail=9); D = .22
    box(-w / 2 - 2.5, 0, 0, 5, D, 3.2, wall); box(w / 2 + 2.5, 0, 0, 5, D, 3.2, wall); box(0, 0, h, w, D, .9, wall)
    for x in (-w / 2 - .05, w / 2 + .05): box(x, 0, 0, .12, D + .1, h + .1, m.wood)
    box(0, 0, h, w + .24, D + .13, .13, m.wood); fl = mat('fl', .07, .42, bump=.4, scale=6, var=.5, stretch=(1, .08, 1), rvar=.15); mesh([(-8, -9, .02), (8, -9, .02), (8, .1, .02), (-8, .1, .02)], [(0, 1, 2, 3)], fl)
    for z in (.35, .95, 1.545, 2.1): box(w / 2 + .0, -.13, z, .035, .05, .11, mat('hg', .5, .35, metal=1)); 
    ph = [mat('fp%d' % i, .45, .5, var=.8, scale=9 + i, detail=3) for i in range(3)]
    for i, (x, z, a, b) in enumerate(((-1.15, 1.75, .34, .44), (-1.1, 1.15, .42, .32), (-1.68, 1.45, .3, .4), (1.15, 1.8, .3, .4), (1.2, 1.2, .4, .5), (1.72, 1.6, .34, .44))): box(x, -.13, z, a, .03, b, m.wood); box(x, -.15, z + .03, a - .06, .02, b - .06, m.cream); box(x, -.165, z + .06, a - .12, .02, b - .12, ph[i % 3])
def outside(m, hh, mm, lit, clk, lan=1, sx=2.9, sy=21, rot=0):
    ground(m); group(lambda: station(m, hh, mm, lit, clk), (sx, sy, .0), rot)
    if lan:   # lan=2：燈籠掛高一點，別擋到鐘
        m.lant = mat('lant', (1., .74, .42), .6, emit=9, var=.2, scale=5)
        for y, z, n, s in (((3.4, 3.7, 9, .55), (6.6, 4.3, 12, .7), (10.5, 4.9, 14, .8), (15, 5.4, 15, .9)) if lan == 1 else ((3.4, 3.62, 9, .35), (6.6, 4.65, 12, .4), (10.5, 5.9, 14, .5), (15, 7.4, 15, .6))): lanterns(m, (-7 - y * .2, y + .4, z), (7 + y * .3, y, z + .2), s, n, 1.15)
def woman(P, smile=1, **k):
    sk, bl, sk2, hr, sh = mat('sk', (.88, .74, .64), .5, bump=.05, scale=40, sss=.1), mat('blouse', .74, .85, bump=.2, scale=30), mat('skirt', .05, .9, bump=.3, scale=40), mat('hr', .010, .55), mat('shoe', .02, .3)
    B = dict(nose=.30, nosew=.92, brow=.045, jaw=.42, lip=1.05, w=.93, chin=.19, chinf=.0, socket=.45, lidw=1.08, male=0, cheek=.18, fat=.15, open=1.05); return figure('woman', 1.56, sk, bl, sk2, hr, sh, P={**B, **P}, skirt=.42, long=1, **k)
def suitcase(m, x, y, z, rot=0):
    lt = mat('lt', .10, .42, bump=.3, scale=20, var=.3); e = lambda: (box(0, 0, 0, .52, .16, .36, lt, bev=.02), box(0, 0, .17, .53, .17, .015, m.dark), [box(q, -.085, .24, .05, .02, .06, m.iron) for q in (-.16, .16)], tube([(-.07, 0, .36), (-.06, 0, .41), (.06, 0, .41), (.07, 0, .36)], .012, m.dark)); return group(e, (x, y, z), rot)
def cover():   # 門裡看出去：她的背影還沒走，鐘指著十點十分
    m = mats(); frame(m, 1.3, 2.36); outside(m, 10, 10, mat('sl', (1., .82, .55), .5, emit=1.4, var=.5, scale=.7), 2.6, sx=1.55, sy=24)
    f = woman({}, look=.25, face=False, arms=[((.25, .03, 1.08), (.27, .0, .80)), ((-.25, .03, 1.08), (-.24, -.06, .82))], legs=[((.07, -.02, .45), (.08, .02, .07)), ((-.08, .03, .45), (-.09, .10, .07))], hairlen=.15); place(f, -.22, 1.5, 0, 2.75); suitcase(m, -.52, 1.42, .36, 1.3 + 1.57)
    world(.010, (.6, .75, 1.)); fogbox(.050, (-60, .4, -.5), (60, 75, 26), .5); area(0, 9, 4, (0, 0, 1.2), 260, 2); area(-3.5, -4.5, 2.6, (.6, 0, 1.4), 26, 1.6); cam(-.05, -4.3, 1.42, (.0, 1, 1.46), 30); render('cover', spp=120, expo=1.3)
def door():   # 玻璃門外有人
    m = mats(); frame(m, 1.12, 2.32); outside(m, 11, 4, None, 1.6, lan=0, sx=2.2, sy=24); gl = mat('pane', 1., .12, trans=1, spec=.5); g = mat('fg', .02, .3)
    box(0, .02, .03, 1.1, .05, .92, m.wood); box(0, .02, 2.18, 1.1, .05, .12, m.wood)
    for x in (-.51, .51): box(x, .02, .9, .09, .05, 1.3, m.wood)
    box(0, .02, 1.55, 1.0, .04, .035, m.wood)
    for z in (.18, .52): box(0, -.02, z, .8, .02, .26, m.wood)
    cyl((-.50, -.02, 1.02), (-.50, -.10, 1.02), .03, mat('br', .6, .25, metal=1)); text('館相照光永', 0, -.03, 2.04, .115, m.cream, depth=.001).scale = (-1, 1, 1)
    coat, dk = mat('c', .02, .8), mat('d', .008, .5); f = figure('man', 1.62, dk, coat, dk, None, dk, face=False, cap=coat, coat=.55, look=.15, pitch=.10, arms=[((.25, .02, 1.08), (.24, -.04, .80)), ((-.27, -.14, 1.14), (-.17, -.40, 1.30))]); place(f, .10, .72, 0, .12)
    p = box(.12, -.52, .028, .30, .19, .002, mat('pp', .95, .8, emit=.25), rot=(0, 0, .35)); world(.006, (.6, .75, 1.)); fogbox(.075, (-60, .35, -.5), (60, 75, 26), .5); l = lamp(m, -2.6, 6.5, d=1, e=420)
    area(-3.4, -3.0, 2.2, (0, 0, .9), 22, .5, col=(1., .05, .015)); area(2.5, -4, 2.6, (-.5, 0, 1.2), 5, 1.2); cam(0, -3.25, 1.30, (.0, 0, 1.22), 38); render('door', spp=120, expo=1.5)
def room(m, W, D, H, wall, floor, back=True):
    box(0, D, 0, W + .4, .2, H, wall); box(-W / 2 - .1, D / 2, 0, .2, D, H, wall); box(W / 2 + .1, D / 2, 0, .2, D, H, wall); mesh([(-W, -4, 0), (W, -4, 0), (W, D, 0), (-W, D, 0)], [(0, 1, 2, 3)], floor); box(0, D / 2 - 1, H, W + .4, D + 3, .1, wall); box(0, D - .12, 0, W, .05, .14, m.wood)
def framed(m, x, y, z, w, h, k, rot=0): 
    pm = mat('pp', .5, .5, var=.85, scale=6 + k % 5, detail=3); g = lambda: (box(0, 0, 0, w, .035, h, m.wood), box(0, -.02, .03, w - .06, .02, h - .06, m.cream), box(0, -.032, .055, w - .11, .012, h - .11, mat('pd', .10 + .05 * (k % 3), .4)), face_blob(0, -.045, h * .5, min(w, h) * .3)); return group(g, (x, y, z), rot)
def face_blob(x, y, z, r):   # 相框裡的人：一顆頭、一副肩膀
    sk, cl = mat('fs', .62, .8), mat('fc', .25, .8); cyl((x, y, z + r * .35), (x, y - .006, z + r * .35), r * .42, sk, n=18); q = cyl((x, y + .004, z - r * .55), (x, y - .002, z - r * .55), r * .85, cl, n=20); q.scale = (1, .6, 1); return q
def tlr(m, x, y, z, k=1):   # 雙眼相機和三腳架
    bk, ch, gl = mat('bk', .012, .45, bump=.4, scale=60), mat('ch', .6, .2, metal=1), mat('ln', .005, .02, coat=1); b = lambda: (box(0, 0, 0, .078, .09, .125, bk, bev=.004), box(0, 0, .125, .074, .08, .022, bk), [(cyl((0, -.045, h), (0, -.075, h), .028, ch, n=32), cyl((0, -.07, h), (0, -.078, h), .024, bk, n=32), cyl((0, -.074, h), (0, -.079, h), .018, gl, n=32)) for h in (.035, .092)], cyl((.04, 0, .05), (.062, 0, .05), .014, ch), [box(q, 0, .16, .004, .07, .05, bk) for q in (-.034, .034)], box(0, .034, .15, .068, .004, .06, bk)); e = group(b, (x, y, z)); e.scale = (k, k, k)
    cyl((x, y, z), (x, y, z - .22 * k), .018 * k, ch)
    for a in (.35, 2.45, 4.55): cyl((x, y, z - .12 * k), (x + math.cos(a) * .42, y + math.sin(a) * .42, .02), .016 * k, m.wood, .011 * k)
    return e
def studio():   # 玻璃門透進來的天光，從右邊斜切過整間屋子
    m = mats(); wall = mat('w', .22, .9, bump=.4, scale=1.8, var=.45, detail=10); fl = mat('f', .085, .36, bump=.35, scale=5, var=.5, stretch=(1, .08, 1), rvar=.15); room(m, 6.4, 5.2, 3.1, wall, fl); r = random.Random(8); k = 0
    for i in range(6): box(-3 + i * 1.2 + .0, 5.06, .0, .012, .02, .9, m.wood)
    box(0, 5.05, .9, 6.4, .06, .06, m.wood)
    for (x, z, w, h) in ((-2.85, 2.15, .36, .48), (-2.35, 2.2, .46, .36), (-2.75, 1.55, .5, .42), (-2.2, 1.6, .32, .44), (-2.8, 1.08, .34, .36), (-2.3, 1.05, .42, .42), (1.62, 2.2, .44, .5), (2.15, 2.15, .32, .42), (2.7, 2.2, .46, .36), (1.65, 1.6, .34, .44), (2.18, 1.55, .5, .46), (2.78, 1.6, .34, .44), (1.75, 1.05, .48, .36), (2.4, 1.02, .36, .42), (2.86, 1.08, .3, .36)): framed(m, x, 5.0, z, w, h, k := k + 1); 
    # 背景布，捲到地上
    cl = mat('cloth', .34, .85, bump=.2, scale=1.2, var=.4); n = 40; vs = []; fs = []
    for i in range(n + 1):
        t = i / n; z, y = (2.75 - t * 3.6, 4.75) if t < .7 else (.23 * (1 - min(1, (t - .7) / .12)) ** 2 + .01, 4.75 - (t - .7) * 6)
        for j in range(25): x = -1.15 + 2.3 * j / 24; vs.append((x, y + .03 * math.sin(j * 1.3) * (1 - t * .5), z))
    for i in range(n):
        for j in range(24): a = i * 25 + j; fs.append((a, a + 1, a + 26, a + 25))
    mesh(vs, fs, cl, True); cyl((-1.3, 4.75, 2.78), (1.3, 4.75, 2.78), .035, m.wood)
    # 櫃台
    box(2.35, 2.5, 0, 1.3, 1.9, .92, m.wood); box(2.35, 2.5, .92, 1.42, 2.02, .05, mat('top', .12, .25, var=.4, scale=6)); box(2.2, 2.2, .97, .3, .22, .015, m.cream, rot=(0, 0, .3)); [box(2.6, 2.9, .97 + i * .02, .26, .34, .018, mat('kr', .26, .9), rot=(0, 0, r.uniform(-.2, .2))) for i in range(9)]
    tlr(m, -.15, 2.35, 1.36, 1.9); lt = group(lambda: (cyl((0, 0, 0), (0, 0, 2.1), .018, m.dark), cyl((0, 0, 2.05), (-.18, .22, 1.95), .05, m.enamel, .20, 28)), (1.35, 3.4, 0)); box(-1.9, 3.7, 0, .42, .42, .46, m.wood)
    world(.012, (.8, .9, 1.)); fogbox(.035, (-3.2, -4, 0), (3.2, 5, 3.1), .4)
    # 門上的玻璃格子投影
    wb = m.black; box(-3.05, -.2, 0, .05, 1.0, 1.0, wb); a = spot(-7.5, -3.2, 4.2, (.5, 3.4, .7), 9000, 34, .05, .10, (1., .96, .9))
    for z in (0, 1.02, 2.0, 2.35): box(-3.6, -.9, z, .06, 3.2, .10 if z else .95, wb, rot=(0, 0, .0))
    for y in (-2.4, -1.85, -1.3, -.6, .1): box(-3.6, y, 0, .06, .09, 2.5, wb)
    for y, h in ((-4.4, 4), (1.75, 4)): box(-3.6, y, 0, .06, 3.3 if y > 0 else 3.6, h, wb)
    box(-3.6, -.9, 2.4, .06, 3.2, 1.6, wb); area(-2.6, -2.6, 2.3, (0, 4, 1.3), 70, 1.2); cam(.35, -1.75, 1.45, (.05, 3.4, 1.32), 31); render('studio', spp=110, expo=1.2)
def backroom():
    m = mats(); wall = mat('w', .20, .9, bump=.5, scale=2, var=.5, detail=10); fl = mat('f', .08, .45, bump=.3, scale=5, var=.5, stretch=(1, .08, 1)); W = 3.0; D = 2.9; H = 2.5
    for x, w in ((-1.22, .9), (1.12, 1.1)): box(x, D, 0, w, .2, H, wall)
    box(-.1, D, 0, 1.339, .2, .98, wall); box(-.1, D, 2.05, 1.339, .2, .6, wall); box(-W / 2 - .1, D / 2, 0, .2, 6, H, wall); box(W / 2 + .1, D / 2, 0, .2, 6, H, wall); mesh([(-3, -4, 0), (3, -4, 0), (3, D, 0), (-3, D, 0)], [(0, 1, 2, 3)], fl); box(0, 1, H, 3.4, 6, .1, wall)
    for x in (-.78, -.1, .58): box(x, D - .1, .96, .05, .08, 1.12, m.wood)
    for z in (.95, 1.5, 2.03): box(-.1, D - .1, z, 1.42, .08, .05, m.wood)
    group(lambda: station(m, 10, 24, None, 5), (1.0, 24, -.2), 0); ground(m, 60).location = (0, 32 + 30, -.1)
    # 書桌
    box(.1, 2.42, .72, 1.75, .62, .045, m.wood); [box(x, 2.42, 0, .5, .56, .72, m.wood) for x in (-.5, .72)]; [box(-.5, 2.12, z, .42, .03, .17, m.wood) for z in (.1, .3, .5)]; tin = mat('tin', (.42, .03, .02), .35, bump=.1, scale=8, var=.3, coat=.4); box(.42, 2.32, .765, .30, .22, .13, tin, rot=(0, 0, -.18), bev=.008); box(.42, 2.32, .895, .315, .235, .028, tin, rot=(0, 0, -.18), bev=.006); text('什錦餅乾', .395, 2.20, .825, .062, m.cream, rot=(math.pi / 2, 0, -.18), depth=.002)
    pg = mat('pg', .7, .85, var=.15, scale=30); [mesh([(0, -.12, .775), (s * .19, -.12, .772), (s * .19, .12, .772), (0, .12, .775)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], pg) and None for s in ()]; box(-.12, 2.25, .765, .36, .25, .018, pg, rot=(0, 0, .15)); box(-.12, 2.25, .782, .006, .25, .004, m.dark, rot=(0, 0, .15)); [box(-.12 - .09, 2.33 - i * .028, .784, .13, .004, .001, m.dark, rot=(0, 0, .15)) for i in range(6)]
    # 檯燈
    cyl((-.62, 2.5, .765), (-.62, 2.5, .785), .085, m.dark); tube([(-.62, 2.5, .78), (-.66, 2.52, 1.02), (-.52, 2.40, 1.18)], .010, m.dark); cyl((-.53, 2.41, 1.19), (-.47, 2.35, 1.09), .03, m.enamel, .10, 28); spot(-.49, 2.37, 1.12, (-.15, 2.2, .77), 34, 120, .5, .03, (1., .82, .6)); 
    for i, h in enumerate((.24, .2, .26, .22, .19)): box(.78 + i * .045, 2.55, .765, .036, .17, h, mat('bk%d' % i, .08 + .06 * (i % 3), .7), rot=(0, .03 * (i % 2), 0))
    # 床
    bl = mat('bl', .32, .95, bump=.4, scale=14, var=.35); box(-1.02, .7, .05, .95, 2.1, .33, m.wood); q = box(-1.02, .7, .36, .93, 2.05, .16, bl, bev=.05); box(-1.02, 1.5, .5, .6, .36, .11, m.cream, bev=.045); framed(m, 1.02, D - .1, 1.45, .3, .4, 3); framed(m, 1.08, D - .1, 1.0, .24, .3, 6)
    world(.012, (.6, .75, 1.)); fogbox(.045, (-40, D + .15, -.5), (40, 60, 26), .4); area(-.1, D + .5, 1.6, (-.1, 0, .6), 14, 1.1, col=(.75, .86, 1.)); area(1.2, -2.2, 2.2, (-.4, 2, .8), 16, 1.2); cam(.12, -1.0, 1.42, (.0, 2.5, 1.18), 31); render('backroom', spp=120, expo=1.4)
def noodle():
    m = mats(); wall = mat('w', .20, .85, bump=.4, scale=1.6, var=.5, detail=10); fl = mat('f', .12, .35, bump=.2, scale=3, var=.4, rvar=.15); room(m, 6, 4.6, 2.9, wall, fl); wt = mat('wt', .45, .4, var=.25, scale=3); st = mat('st', .55, .28, metal=.9, var=.2, scale=6, rvar=.12)
    [box(-2.9 + i * .3, 4.49, .0, .29, .03, 1.15, wt) for i in range(20)]; pr = mat('pr', .66, .8, var=.15, scale=5)
    for i, s in enumerate(('乾麵', '湯麵', '餛飩湯', '滷蛋', '油豆腐')): box(-.95 + i * .27, 4.47, 1.62, .19, .01, .82, pr, rot=(0, .02 * (i % 3 - 1), 0)); [text(c, -.95 + i * .27, 4.455, 2.33 - j * .19, .20, m.black, depth=.001) for j, c in enumerate(s)]
    framed(m, 1.55, 4.45, 1.55, 1.15, .78, 1); k = random.Random(3); sk = mat('q', .6, .8); hm = mat('q2', .85, .6); cl = mat('q3', .3, .8)
    for j in range(4):
        for i in range(15): x = 1.12 + i * .06 + (j % 2) * .03; z = 1.70 + j * .10; cyl((x, 4.405 - j * -.002, z), (x, 4.40, z), .018, sk, n=10); cyl((x, 4.404, z + .016), (x, 4.398, z + .016), .021, hm, n=10); box(x, 4.408, z - .06, .045, .004, .05, cl)
    # 灶台和大鍋
    box(-1.35, 2.7, 0, 2.3, .8, .86, wt); box(-1.35, 2.7, .86, 2.4, .9, .04, st); cyl((-1.55, 2.7, .9), (-1.55, 2.7, 1.28), .33, st, n=40); cyl((-1.55, 2.7, 1.28), (-1.55, 2.7, 1.30), .35, st, n=40); [cyl((-.78 + i * .0, 2.62, .9 + i * .045), (-.78, 2.62, .95 + i * .045), .07, m.cream, .10, 24) for i in range(6)]; [cyl((-.52, 2.74, .9 + i * .045), (-.52, 2.74, .95 + i * .045), .07, m.cream, .10, 24) for i in range(4)]
    tube([(-1.35, 2.5, 1.25), (-1.05, 2.25, 1.62)], .012, st)
    # 桌椅
    for x, y in ((1.35, 1.35), (1.9, 3.1)):
        box(x, y, .70, 1.0, .68, .035, m.wood); [cyl((x + a * .42, y + b * .27, 0), (x + a * .38, y + b * .24, .7), .022, m.wood) for a in (-1, 1) for b in (-1, 1)]; [(cyl((x + a, y - .1, .42), (x + a, y - .1, .45), .16, m.wood), [cyl((x + a + c * .1, y - .1 + d * .1, 0), (x + a + c * .08, y - .1 + d * .08, .42), .014, m.wood) for c in (-1, 1) for d in (-1, 1)]) for a in (-.75, .75)]
    x, y = 1.2, 1.25; cyl((x, y, .735), (x, y, .815), .06, m.cream, .12, 40); nd = mat('nd', .72, .5); rr = np.random.default_rng(2); [tube([(x + .085 * math.cos(a + t * 1.9) * (1 - .5 * t * q), y + .085 * math.sin(a + t * 1.9) * (1 - .5 * t * q), .815 + .03 * math.sin(3 * t + a) + .012 * q) for t in [i / 9 for i in range(10)]], .0035, nd) for a, q in [(rr.uniform(0, 6.3), rr.uniform(0, 1.6)) for _ in range(70)]]; [cyl((x + .15, y - .12, .745 + i * .001), (x + .30, y + .08, .75), .004, m.dark) for i in (0, 14)]; cyl((x + .33, y + .2, .735), (x + .33, y + .2, .86), .028, m.dark, .02); cyl((x + .22, y + .24, .735), (x + .22, y + .24, .83), .03, m.cream)
    for x, y, e in ((-.35, 2.2, 95), (1.5, 1.9, 60)): tube([(x, y, 2.9), (x, y, 2.1)], .006, m.wire); cyl((x, y, 1.95), (x, y, 2.10), .23, m.enamel, .05, 36); bpy.ops.mesh.primitive_uv_sphere_add(radius=.045, location=(x, y, 1.95)); bpy.context.object.data.materials.append(m.bulb); point(x, y, 1.90, e, .05, (1., .85, .65))
    # 蒸氣
    sm = bpy.data.materials.new('steam'); sm.use_nodes = True; nt = sm.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); v = nt.nodes.new('ShaderNodeVolumePrincipled'); tc = nt.nodes.new('ShaderNodeTexCoord'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.2; no.inputs['Detail'].default_value = 4; no.inputs['Distortion'].default_value = 1.2; rp = nt.nodes.new('ShaderNodeMapRange'); rp.inputs[1].default_value = .46; rp.inputs[2].default_value = .72; rp.inputs[3].default_value = 0; rp.inputs[4].default_value = 5; nt.links.new(tc.outputs['Object'], no.inputs['Vector']); nt.links.new(no.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], v.inputs['Density']); v.inputs['Anisotropy'].default_value = .3; nt.links.new(v.outputs[0], o.inputs['Volume']); s = cyl((-1.55, 2.7, 1.29), (-1.35, 2.7, 2.85), .26, sm, .62, 24)
    world(.004); bpy.context.scene.cycles.volume_max_steps = 64; cam(.28, -1.35, 1.36, (.12, 3, 1.38), 27); render('noodle', spp=120, expo=.6)
def darkroom():
    m = mats(); wall = mat('w', .30, .9, bump=.5, scale=2, var=.4, detail=10); room(m, 3.4, 2.3, 2.5, wall, mat('f', .1, .4, rvar=.2, bump=.2)); red = (1., .10, .04); wd = m.wood; gl = mat('gl', .25, .08, trans=.6, coat=.5); lb = mat('lb', .75, .7)
    # 水槽
    ss = mat('ss', .5, .25, metal=.8, var=.2, scale=6, rvar=.12); box(0, 1.85, .82, 3.2, .06, .20, ss); box(0, 1.35, .82, 3.2, .05, .16, ss); box(0, 1.6, .80, 3.2, .55, .03, ss); [box(x, 1.62, 0, .09, .5, .8, wd) for x in (-1.5, 0, 1.5)]; box(0, 1.98, .98, 3.2, .3, .04, wd)
    liq = mat('liq', .03, .03, coat=1)
    for x in (-.95, -.3, .35): tr = mat('tr', .6, .4); box(x, 1.60, .84, .56, .42, .015, tr); [box(x + a * .28, 1.60, .84, .015, .42, .09, tr) for a in (-1, 1)]; [box(x, 1.60 + a * .21, .84, .56, .015, .09, tr) for a in (-1, 1)]; box(x, 1.60, .855, .54, .40, .05, liq)
    box(-.3, 1.58, .905, .22, .24, .004, m.cream, rot=(0, 0, .12)); box(-.3, 1.58, .909, .19, .20, .003, mat('im', .16, .6, var=.8, scale=12), rot=(0, 0, .12))
    # 藥水瓶，照高矮排好
    box(-.35, 2.18, 1.50, 2.3, .2, .035, wd); 
    for i in range(11):
        h = .36 - i * .017; x = -1.38 + i * .20; r_ = .062 - i * .0016; dk = mat('g%d' % i, (.05, .05, .05) if i % 3 else (.22, .2, .18), .08, coat=.6); cyl((x, 2.17, 1.535), (x, 2.17, 1.535 + h * .68), r_, dk, n=28); cyl((x, 2.17, 1.535 + h * .68), (x, 2.17, 1.535 + h * .84), r_, dk, .022, 28); cyl((x, 2.17, 1.535 + h * .84), (x, 2.17, 1.535 + h), .024, m.dark, n=20); q = cyl((x, 2.165, 1.535 + h * .18), (x, 2.165, 1.535 + h * .5), r_ + .002, lb, n=28)
    # 繩子、夾子、相紙和一條底片
    wire((-1.7, 1.45, 1.98), (1.7, 1.45, 2.0), .05, .004, m.cream); rr = random.Random(5)
    for i, x in enumerate((-1.18, -.86, -.52, .10, .42)): z = 1.965 - .05 * (1 - (x / 1.7) ** 2); w = .20 if i % 2 else .23; box(x, 1.44, z - .27, w, .003, .26, m.cream, rot=(.05, 0, rr.uniform(-.25, .25))); box(x, 1.436, z - .25, w - .03, .002, .21, mat('pi%d' % i, .22, .6, var=.85, scale=9 + i), rot=(.05, 0, 0)) if 0 else None; box(x, 1.44, z - .035, .014, .02, .06, wd)
    fm = mat('fm', .03, .15, coat=.8); vs = []; n = 40
    for i in range(n + 1): z = 1.96 - i * .88 / n; a = .5 + .5 * math.sin(i * .10); vs += [(.86 - .031 * math.cos(a), 1.45 - .031 * math.sin(a), z), (.86 + .031 * math.cos(a), 1.45 + .031 * math.sin(a), z)]
    mesh(vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], fm); box(.86, 1.44, 1.95, .02, .02, .06, wd)
    [box(.86 + .0, 1.415, 1.90 - i * .068 - .05, .046, .004, .052, mat('fr', .45, .5, var=.8, scale=30), rot=(0, 0, .75)) for i in range(12)]
    # 放大機
    x = 1.28; box(x, 1.55, .98, .46, .5, .04, wd); cyl((x + .12, 1.72, 1.0), (x + .06, 1.72, 2.05), .022, ss); box(x - .02, 1.60, 1.50, .16, .22, .10, m.dark); cyl((x - .04, 1.55, 1.58), (x - .04, 1.55, 1.92), .10, m.dark, .075, 32); cyl((x - .04, 1.55, 1.92), (x - .04, 1.55, 1.98), .075, m.dark, .03, 32); cyl((x - .04, 1.55, 1.50), (x - .04, 1.55, 1.40), .05, m.dark, .035, 28); cyl((x - .04, 1.55, 1.40), (x - .04, 1.55, 1.35), .028, ss, n=28)
    # 安全燈
    lm = mat('sl', red, .4, emit=14); cyl((-.32, 1.62, 2.44), (-.32, 1.62, 2.30), .05, m.dark, .12, 32); cyl((-.32, 1.62, 2.30), (-.32, 1.62, 2.22), .115, lm, .115, 32); point(-.32, 1.55, 2.12, 26, .09, red); area(1.3, -2.2, 2.0, (0, 1.6, 1.3), 13, 1.2, col=red); fogbox(.05, (-1.7, -3, 0), (1.7, 2.2, 2.5), .3); world(0)
    cam(.10, -.95, 1.98, (-.02, 1.85, 1.33), 29); render('darkroom', spp=110, expo=.9)
# ---------- 老照片：民國七十六年那一夜，阿公的閃光燈 ----------
def flash(x=.25, y=-3.0, z=1.75, e=60, tgt=(0, 0, 1.1)): return spot(x, y, z, tgt, e, 75, .5, .03)
PH = dict(w=1000, h=1000)
def f13():   # 她站在門框裡，皮箱提在左手，肩膀後面是鐘，十點十分
    m = mats(); frame(m, 1.12, 2.32); outside(m, 10, 10, mat('sl', (1., .82, .55), .5, emit=1.6, var=.5, scale=.7), .9, lan=2, sx=3.0, sy=26)
    if os.environ.get('NOBODY') is None: f = woman(dict(corner=1.7, smilew=1, open=.8, part=.35, gaze=(.10, .0)), look=.10, tilt=-.03, arms=[((.235, .03, 1.09), (.26, -.05, .84)), ((-.22, .03, 1.08), (-.20, -.10, .82))], legs=[((.08, -.03, .45), (.09, .0, .07)), ((-.07, .0, .45), (-.08, .04, .07))], hairlen=.35); place(f, -.12, .10, 0, .06); suitcase(m, .16, -.02, .35, 1.45)
    world(.004, (.8, .9, 1.)); fogbox(.014, (-60, .5, -.5), (60, 75, 26), .5); area(0, 9, 4, (0, 0, 1.2), 30, 2); area(-3, 8, 5, (3, 26, 4), 800, 3); flash(.5, -2.9, 1.8, 95, (0, 0, 1.1)); cam(.05, -2.75, 1.40, (.06, 0, 1.40), 44); render('f13_empty' if 'NOBODY' in os.environ else 'f13', spp=130, expo=.9, **PH)
def train(m, x0, x1, y, warm):   # 一節暗色客車，窗子亮著
    dk = mat('car', .045, .35, bump=.2, scale=3, var=.4, coat=.3); D = 2.8; H0 = .95
    box((x0 + x1) / 2, y + D / 2, H0, x1 - x0, D, 1.05, dk); box((x0 + x1) / 2, y + D / 2, H0 + 1.75, x1 - x0, D, .55, dk); r = cyl((x0, y + D / 2, H0 + 2.0), (x1, y + D / 2, H0 + 2.0), D / 2, dk, n=48); r.scale = (.45, 1, 1); box((x0 + x1) / 2, y - .01, H0 + .9, x1 - x0, .03, .05, m.cream)
    return dk
def f09():   # 末班車。只有背影，右腳先踏上去
    m = mats(); world(.010, (.7, .8, 1.)); pl = mat('pl', .16, .4, bump=.4, scale=2, var=.4, rvar=.2); mesh([(-12, -8, .78), (12, -8, .78), (12, 1.0, .78), (-12, 1.0, .78)], [(0, 1, 2, 3)], pl); box(0, .92, .5, 24, .2, .285, m.cream); wn = mat('wn', (1., .86, .62), .5, emit=3.2, var=.25, scale=1.2)
    dk = train(m, -9, 9, 1.15, 0); xd = .15; box(xd, 1.2, 1.0, .96, .2, 2.05, m.black); box(xd, 1.9, 1.0, .9, .05, 2.0, mat('ins', (1., .86, .62), .6, emit=.7)); [box(xd + q, 1.12, 1.0, .06, .1, 2.05, m.iron) for q in (-.5, .5)]; box(xd, 1.08, .92, .95, .32, .05, m.iron); cyl((xd + .56, 1.06, 1.35), (xd + .56, 1.06, 2.35), .018, m.cream)
    for i in range(-6, 7):
        x = xd + i * 1.25 + (.45 if i > 0 else -.45)
        if i: box(x, 1.13, 2.0, .86, .04, .68, wn); [box(x, 1.12, z, .95, .06, .05, m.iron) for z in (1.97, 2.34, 2.66)]; box(x + (.2 if i % 2 else -.15), 1.145, 2.0, .26, .01, .30, dk) if i in (-2, 3) else None
    coat, hr, st, sh = mat('wc', .20, .85, bump=.35, scale=30, var=.2), mat('hr', .010, .32), mat('st', .4, .5), mat('shoe', .02, .3); sk = mat('sk', (.62, .5, .42), .5)
    f = figure('woman', 1.62, sk, coat, coat, hr, sh, face=False, long=1, coat=.50, sleeve=.72, arms=[((-0 + .26, .02, 1.10), (.27, -.06, .84)), ((-.33, -.16, 1.22), (-.40, -.42, 1.36))], legs=[((.08, .0, .45), (.08, .06, .07)), ((-.09, -.22, .62), (-.09, -.20, .24))], hairlen=.2, lean=.05); place(f, xd - .02, .55, .78, 3.14)
    dc, cp = mat('un', .035, .8, bump=.3, scale=40), mat('cp', .03, .8); g = figure('man', 1.68, mat('sk2', (.5, .38, .3), .5), dc, dc, mat('h2', .02, .5), sh, cap=cp, coat=.78, P=dict(old=.3, gaunt=.4, corner=-.2, gaze=(0, 0)), look=.45, arms=[((.25, .03, 1.08), (.25, -.05, .82)), ((-.31, -.04, 1.42), (-.36, -.12, 1.74))], legs=[((.055, 0, .47), (.05, .02, .07)), ((-.055, 0, .47), (-.05, .02, .07))]); place(g, -1.45, .05, .78, -.55)
    a = (-1.84, .10, 2.62); cyl((a[0], a[1], a[2] - .2), (a[0] - .04, a[1], a[2] + .5), .011, m.cream); mesh([(a[0] - .01, a[1], a[2] + .1), (a[0] - .04, a[1], a[2] + .5), (a[0] - .42, a[1] - .08, a[2] + .44), (a[0] - .38, a[1] + .05, a[2] + .06)], [(0, 1, 2, 3)], m.cream)
    fogbox(.05, (-14, -10, 0), (14, 6, 8), .3); lamp(m, -3.6, .4, d=1, h=4.4, e=120); flash(.2, -5, 2.6, 260, (-.4, .6, 1.5)); cam(-.35, -4.9, 2.15, (-.38, 1, 1.86), 42); render('f09', spp=130, expo=1.1, **PH)
def f07():   # 互助會的桌子
    m = mats(); m.lant = mat('lant', (1., .74, .42), .6, emit=9, var=.2, scale=5); ground(m); world(.010, (.7, .8, 1.)); cl = mat('cloth', .62, .85, bump=.2, scale=3, var=.15); n = 40; mesh([(x, .9 + .05 * math.sin(x * 5), z) for x in [-1.75 + 3.5 * i / n for i in range(n + 1)] for z in (1.98 - .05 * math.sin((x + 1.75) / 3.5 * math.pi), 2.50 - .07 * math.sin((x + 1.75) / 3.5 * math.pi))], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], cl); text('霧尾互助會', 0, .82, 2.17, .62, m.black, depth=.002, space=1.25)
    for x in (-1.85, 1.85): cyl((x, .92, 0), (x, .92, 2.9), .03, m.wood)
    lanterns(m, (-3.4, .9, 3.0), (3.4, .9, 3.05), .22, 7, 1.0); lanterns(m, (-5, 4, 3.6), (5, 4.4, 3.8), .5, 10, 1.1); tb = mat('tb', .35, .9, bump=.2, scale=6, var=.2); box(0, -.05, 0, 2.3, .75, .76, tb); box(0, -.05, .76, 2.36, .80, .02, tb)
    f = woman(dict(gaze=(.35, -.05), browin=.5, corner=-.35, open=.9), look=.30, pitch=.05, arms=[((.27, -.02, 1.08), (.16, -.30, .97)), ((-.27, -.04, 1.08), (-.14, -.33, .97))], hairlen=.3); place(f, .10, .42, -.13, -.05)
    pg = mat('pg', .75, .85); [box(.10 + s * .125, -.12, .782 + .004, .245, .34, .014, pg, rot=(0, s * .05, 0)) for s in (-1, 1)]; [box(.10 + s * .125, -.02 - j * .035, .803, .18, .005, .001, m.dark) for s in (-1, 1) for j in range(8)]; box(-.55, -.1, .78, .2, .26, .06, m.dark); cyl((.62, -.05, .78), (.62, -.05, .88), .035, m.cream); [cyl((-.8 + i * .03, -.2 - i * .02, .78), (-.8 + i * .03, -.2 - i * .02, .785 + .006 * i), .02, m.iron) for i in range(4)]
    c = [mat('d%d' % i, v, .9) for i, v in enumerate((.10, .22, .05, .35))]; sk = mat('sk', (.5, .4, .33), .6); [place(dummy(m, 1.58 + .04 * (i * 7 % 5), c[i % 4], sk, i), -3.2 + i * .95 + (i % 2) * .2, 2.6 + (i * 5 % 4) * .7, 0, (i * 2.3) % 6) for i in range(8)]
    fogbox(.035, (-20, -8, -.5), (20, 20, 10), .4); flash(.5, -3.4, 1.9, 170, (0, .2, 1.25)); cam(.15, -3.05, 1.5, (.02, .4, 1.42), 37); render('f07', spp=120, expo=.8, **PH)
SM = dict(w=520, h=520)
def night(e=.03): m = mats(); m.lant = mat('lant', (1., .74, .42), .6, emit=9, var=.2, scale=5); ground(m); world(.012, (.7, .8, 1.)); fogbox(e, (-40, -10, -.5), (40, 50, 14), .4); return m
def crowd(m, pts, h=1.62): c = [mat('d%d' % i, v, .9) for i, v in enumerate((.12, .28, .06, .5))]; sk = mat('sk', (.5, .4, .33), .6); [place(dummy(m, h + .05 * (i * 7 % 4) - .07, c[i % 4], sk, i), x, y, z, r) for i, (x, y, z, r) in enumerate(pts)]
def s1():
    m = night(); [box(x, 6, 0, .4, .4, 5, m.wood) for x in (-2.6, 2.6)]; box(0, 5.9, 4.1, 6.4, .3, 1.3, m.cream); text('封坑祭', 0, 5.7, 4.75, 1.7, m.black, depth=.01, space=1.3); lanterns(m, (-4, 5.6, 4), (4, 5.6, 4), .5, 9, 1.4); crowd(m, [(-1.5, 5, 0, 3), (-.4, 6, 0, 3.3), (1.2, 5.4, 0, 2.7), (2, 7, 0, 3)]); flash(0, -3, 2, 500, (0, 6, 3)); cam(0, -3, 1.5, (0, 6, 2.9), 34); render('s1', spp=60, expo=1, **SM)
def s2():
    m = night(); box(0, 9, 0, 9, 4, 1.4, m.wood); box(0, 11, 1.4, 9, .2, 3.4, mat('bd', .35, .8, var=.7, scale=1)); [box(x, 7.2, 1.4, .3, .3, 3.6, m.wood) for x in (-4.3, 4.3)]; box(0, 7.1, 4.8, 9.4, .3, .8, m.cream); lanterns(m, (-4.4, 6.9, 4.9), (4.4, 6.9, 4.9), .4, 9, 1.5); crowd(m, [(-.7, 8.4, 1.4, .3), (.8, 8.6, 1.4, -.4)]); crowd(m, [(-3 + i * .75, 4 + (i % 3) * .5, 0, 3.1) for i in range(9)]); area(0, 7, 4.6, (0, 9.5, 2), 320, 3); cam(0, -2, 1.9, (0, 8, 2.6), 32); render('s2', spp=60, expo=1, **SM)
def s3():
    m = night(); box(0, 8, 0, 9, .4, 6, m.stone); box(0, 7.7, 0, 3.4, .2, 4, m.black); [box(0, 4 + i * .7, 0, 7, .7, .3 * i, m.wood) for i in range(4)]; crowd(m, [(-2.7 + i * .6 + j * .2, 4 + j * .7, .3 * j, 0) for j in range(4) for i in range(9)]); lanterns(m, (-4, 6.5, 4.2), (4, 6.5, 4.2), .4, 8, 1.3); flash(0, -2, 2.4, 420, (0, 5, 1.4)); cam(0, -2.6, 1.8, (0, 5, 1.55), 34); render('s3', spp=60, expo=1, **SM)
def s4():
    m = night(); box(0, 1, 0, 2.6, .8, .78, m.cream); crowd(m, [(-.7, 1.9, 0, 0), (.5, 1.9, 0, -.2), (-1.1, -.1, 0, 2.9), (.2, -.3, 0, 3.4), (1.5, .2, 0, 2.6), (2.4, 2.5, 0, .4)]); box(.1, .75, 1.05, .22, .02, .12, m.cream, rot=(0, .3, 0)); lanterns(m, (-3, 2.6, 2.6), (3, 2.6, 2.6), .2, 6, 1); flash(.4, -3, 2, 180, (0, 1.4, 1.1)); cam(.3, -3.2, 1.7, (0, 1.2, 1.15), 33); render('s4', spp=60, expo=1, **SM)
def s5():
    m = night(); crowd(m, [(.0, .4, 0, .25)], 1.16); lantern(m, .34, .0, .52, 1.2); cyl((.24, .15, .72), (.34, 0, .78), .008, m.wood); crowd(m, [(-1.6, 4, 0, 1), (1.5, 5, 0, 2), (.6, 6, 0, 3)]); lanterns(m, (-4, 5, 3), (4, 5, 3), .4, 9, 1.2); flash(.4, -2, 1.5, 60, (0, .4, .7)); cam(0, -2.1, 1.0, (.05, .4, .68), 34); render('s5', spp=60, expo=1, **SM)
def s8():
    m = night(.02); wl = mat('w', .16, .9, bump=.4, scale=2, var=.4); wn = mat('wn', (1., .86, .62), .5, emit=2.6)
    [box(x, 4, 0, w, .2, 6, wl) for x, w in ((-2.4, 3.2), (2.4, 3.2))]; [box(0, 4, z, 1.7, .2, h, wl) for z, h in ((0, 2.7), (4.4, 1.6))]; box(0, 4.8, 2.6, 2.6, .05, 2, wn); [box(x, 3.9, 2.7, .05, .1, 1.7, m.black) for x in (-.82, 0, .82)]; [box(0, 3.9, z, 1.7, .1, .05, m.black) for z in (2.7, 3.55, 4.38)]
    k = m.black; [place(dummy(m, 1.64, k, k, i), x, 4.35, 2.15, r) for i, (x, r) in enumerate(((-.36, -1.2), (.38, 1.3)))]; lanterns(m, (-4, 2.6, 2.4), (4, 2.6, 2.4), .3, 9, 1.1); cam(-.3, -2.4, 1.6, (0, 4, 2.9), 40); render('s8', spp=60, expo=.9, **SM)
def s10():
    m = night(.035); group(lambda: station(m, 9, 50, None, 3), (1.8, 10, 0), -.35); [box(x, 8, .0, .07, 40, .1, m.iron, rot=(0, 0, .10)) for x in (-1.9, -.9)]; [box(-1.4 - (y - 8) * .1, y, 0, 1.7, .2, .06, m.wood, rot=(0, 0, .1)) for y in [-2 + .7 * i for i in range(30)]]; lamp(m, -3.8, 9, d=1, e=260); cam(-.6, -4, 1.8, (.0, 8, 3.1), 29); render('s10', spp=60, expo=1.2, **SM)
S = {f.__name__: f for f in (street, st_view, nightstreet, cover, door, studio, backroom, noodle, darkroom, f13, f09, f07, s1, s2, s3, s4, s5, s8, s10)}
if __name__ == '__main__':
    for n in sys.argv[1:]: reset(); S[n]()
