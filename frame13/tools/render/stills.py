"""線索的小照片：每樣東西在黑布上拍一張。python stills.py [名字…]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town import *
pg = lambda: mat('pg', .72, .85, bump=.15, scale=40, var=.12); ink = lambda: mat('ink', .03, .8)
def sheet_(w, h, z=.004, rot=0, m=None, x=0, y=0): return box(x, y, z, w, h, .003, m or pg(), rot=(0, 0, rot))
def lines(n, w, x0, y0, dy, m, rot=0, seed=1): r = random.Random(seed); [box(x0 + 0, y0 - i * dy, .0085, w * r.uniform(.55, 1), .010, .001, m, rot=(0, 0, rot)) for i in range(n)]
def tx(s, x, y, size, m=None, z=.010, rot=0): return text(s, x, y, z, size, m or ink(), rot=(0, 0, rot), depth=.0005)
def film(m):
    k = mat('can', .02, .3, coat=.3); tp = mat('tp', .62, .8, bump=.3, scale=30, var=.15); cyl((-.55, 0, .3), (.55, 0, .3), .30, k, n=48); cyl((-.62, 0, .3), (-.55, 0, .3), .33, k, n=48); cyl((.55, 0, .3), (.62, 0, .3), .33, k, n=48); [cyl((q - .11, 0, .3), (q + .11, 0, .3), .312 + .003 * i, tp, n=48) for i, q in enumerate((-.24, .0, .24))]; text('不要洗', 0, -.10, .612, .34, ink(), rot=(.32, 0, 0), depth=.002)
def book(m): cv = mat('cv', (.03, .04, .07), .7, bump=.4, scale=30, var=.3); box(0, 0, 0, 1.5, 1.05, .05, cv, rot=(0, 0, .2)); box(0, 0, .05, 1.42, .98, .05, pg(), rot=(0, 0, .2)); box(0, 0, .10, .015, .98, .004, ink(), rot=(0, 0, .2)); [box(-.36 + s * .72 - i * .024, .02 + s * .15 + .30 - i * .105, .102, .5, .012, .001, ink(), rot=(0, 0, .2)) for s in (0, 1) for i in range(6)]
def paper(m): sheet_(1.0, 1.35, rot=-.12); tx('霧尾支線', .05, .42, .16, rot=-.12); tx('下行末班', .02, .20, .13, rot=-.12); tx('21:40', -.02, -.12, .32, rot=-.12); lines(3, .6, -.05, -.38, .07, ink(), -.12)
def note(m): sheet_(1.25, .9, rot=.10); tx('把它', -.02, .16, .27, rot=.12); tx('放回去', .02, -.16, .27, rot=.08); box(.3, -.55, .02, .8, .035, .035, mat('pn', .25, .4), rot=(0, 0, .3))
def money(m):
    r = random.Random(4)
    for k in range(3):
        for i in range(10): box(-.35 + k * .38 + r.uniform(-.01, .01), -.1 + k * .12 + r.uniform(-.01, .01), k * .15 + i * .013, .95, .45, .011, mat('n', .5, .85, var=.35, scale=14), rot=(0, 0, .25 - k * .2 + r.uniform(-.02, .02)))
        box(-.35 + k * .38, -.1 + k * .12, k * .15 + .131, .10, .46, .003, pg(), rot=(0, 0, .25 - k * .2))
def cane(m): wd = mat('cw', .12, .3, coat=.4, bump=.1, scale=8, var=.4, stretch=(.1, 1, 1)); tube([(-.9, -.75, .05), (.25, .35, .05)] + [(.25 + .72 * .26 * 1 + .26 * math.cos(2.36 - t), .35 - .0 + .26 * math.sin(2.36 - t) - .02, .05) for t in [i * 3.3 / 16 for i in range(17)]], .045, wd); cyl((-.95, -.80, .05), (-.84, -.69, .05), .055, m.black)
def train(m): sheet_(1.15, .62, rot=.16, m=mat('tk', .55, .85, var=.15, scale=20)); tx('霧尾', -.30, .02, .24, rot=.16); tx('竹坑', .32, .12, .24, rot=.16); box(.0, .07, .010, .16, .02, .002, ink(), rot=(0, 0, .16)); tx('76.10.24', .03, -.18, .11, rot=.16); cyl((.52, -.18, .0), (.52, -.18, .012), .05, m.black)
def clock(m): clock_face(m, 0, 0, .9, .8, 4, 20, .0)
red = lambda n='rd', v=1.: mat(n, (.42 * v, .022, .02), .75, bump=.5, scale=60, var=.2)
def lantern(m):
    pp = mat('lp', (.95, .86, .7), .8, bump=.2, scale=12, emit=.55, var=.12); k = m.black; n = 40
    prof = [(.18, -.62), (.40, -.50), (.55, -.25), (.60, 0), (.55, .25), (.40, .50), (.18, .62)]; mesh([(r * math.cos(2 * math.pi * j / n), .9 + r * math.sin(2 * math.pi * j / n), 1.0 + z) for r, z in prof for j in range(n)], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(6) for j in range(n)], pp)
    for r, z in prof[1:-1] + [(.50, -.38), (.585, -.12), (.585, .12), (.50, .38)]: tube([(r * 1.005 * math.cos(t * math.pi / 20), .9 + r * 1.005 * math.sin(t * math.pi / 20), 1.0 + z) for t in range(41)], .006, m.wood)
    [cyl((0, .9, 1.0 + s * .62), (0, .9, 1.0 + s * .70), .20, k, n=32) for s in (-1, 1)]; tube([(0, .9, 1.7), (0, .9, 2.4)], .012, k); [tube([(.02 * j, .9, .30), (.03 * j, .9, -.05)], .008, k) for j in range(-3, 4)]; text('祭', 0, .27, .94, .85, ink())
def ruler(m):   # 門框上的一條線，旁邊靠著捲尺
    wd = mat('jw', .22, .7, bump=.6, scale=10, var=.5, stretch=(1, .06, 1)); box(-.45, 0, 0, .75, 3, .10, wd); box(-.03, 0, 0, .08, 3, .14, mat('jd', .06, .8)); tp = mat('tp', .75, .4, coat=.3); box(.22, 0, .05, .24, 3, .012, tp)
    for i in range(-30, 31): box(.22 - .12 + (.10 if i % 5 == 0 else .055) / 2, i * .045, .063, .10 if i % 5 == 0 else .055, .006, .001, ink())
    [tx(str(156 + k), .27, k * .225 - .02, .17, z=.065) for k in range(-3, 4)]; box(-.40, .0, .101, .62, .016, .002, mat('pl', (.75, .05, .03), .8)); [box(-.72, y, .10, .05, .30, .03, mat('hg', .25, .35, metal=.8)) for y in (.10,)]
def coat(m):   # 掛在衣櫃裡的紅大衣
    rd = red(); wd = m.dark; cyl((-.62, .5, 2.02), (.62, .5, 2.02), .02, m.wood); r = random.Random(3); n = 48
    rows = [(1.86, .20, .13), (1.76, .50, .17), (1.55, .53, .20), (1.20, .50, .20), (.80, .56, .23), (.30, .66, .28)]
    mesh([(a * math.cos(2 * math.pi * j / n) * (1 + .05 * math.sin(j * 1.7) * (2 - z) * .5), .5 + b * math.sin(2 * math.pi * j / n) * (1 + .16 * math.sin(j * 1.7) * (2 - z) * .5), z) for z, a, b in rows for j in range(n)], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(5) for j in range(n)], rd)
    [tube([(s * .46, .48, 1.74), (s * .60, .44, 1.35), (s * .63, .42, .72)], .105, rd) for s in (-1, 1)]; [mesh([(0, .30, 1.42), (s * .10, .30, 1.88), (s * .30, .30, 1.70), (s * .20, .285, 1.52)], [(0, 1, 2, 3)], red('rd2', 1.3)) for s in (-1, 1)]
    for i in range(1, 8): cyl((.0, .27, 1.46 - i * .15), (.0, .24, 1.46 - i * .15), .030, red('bt', 1.6), n=16)
    cyl((0, .27, 1.46), (0, .255, 1.46), .008, m.black, n=8); tube([(0, .5, 2.02), (0, .5, 1.88)], .012, m.iron)
def tin(m):
    tn = mat('tn', (.55, .50, .36), .35, metal=.6, bump=.15, scale=14, var=.5); lb = red('lb', 1.1); cyl((0, .5, 0), (0, .5, 1.25), .50, tn, n=64); cyl((0, .5, .22), (0, .5, 1.02), .506, lb, n=64); cyl((0, .5, 1.25), (0, .5, 1.42), .52, tn, n=64); cyl((0, .5, 1.42), (0, .5, 1.5), .40, tn, n=64)
    text('茶', 0, -.015, .56, .85, mat('gd', (.85, .75, .5), .5)); box(.62, .0, 0, .75, .44, .03, pg(), rot=(0, 0, .3)); tx('41,400', .62, .0, .24, z=.034, rot=.3)
def button(m):
    rd = mat('bn', (.55, .03, .02), .22, coat=.7); cl = mat('hk', .62, .9, bump=.6, scale=30); box(0, 0, 0, 1.5, 1.35, .02, cl, rot=(0, 0, .2)); n = 64
    prof = [(0, .10), (.30, .10), (.36, .15), (.46, .16), (.52, .10), (.52, .04)]; mesh([(r * math.cos(2 * math.pi * j / n), r * math.sin(2 * math.pi * j / n), z) for r, z in prof for j in range(n)], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(5) for j in range(n)], rd)
    [cyl((x, y, .09), (x, y, .106), .045, m.black, n=20) for x in (-.11, .11) for y in (-.11, .11)]; th = red('th', .8); tube([(-.11, -.11, .11), (0, 0, .15), (.11, .11, .11)], .014, th); tube([(.11, .11, .10), (.4, .5, .12), (.75, .52, .03), (.9, .2, .03)], .012, th)
def openbook(m, L, R, rot=.12):
    c = (math.cos(rot), math.sin(rot)); cv = mat('cv', .03, .7, bump=.4, scale=30); box(0, 0, 0, 1.75, 1.18, .03, cv, rot=(0, 0, rot)); n = 12
    for s in (-1, 1): mesh([(c[0] * s * .83 * i / n - c[1] * y, c[1] * s * .83 * i / n + c[0] * y, .04 + .02 * math.sin(math.pi * min(1, i / n * 1.15)) ) for i in range(n + 1) for y in (-.55, .55)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], pg())
    for s, fn in ((-1, L), (1, R)): fn(lambda t, x, y, size: tx(t, c[0] * (s * .42 + x) - c[1] * y, c[1] * (s * .42 + x) + c[0] * y, size, z=.066, rot=rot), lambda x, y, w: box(c[0] * (s * .42 + x) - c[1] * y, c[1] * (s * .42 + x) + c[0] * y, .063, w, .010, .001, mat('gl', .35, .9), rot=(0, 0, rot)))
def timebook(m):   # 一整頁的「準」
    def pg_(k): return lambda t, l: [(t('準', .18 if j % 2 else -.10, .36 - j * .155, .20), l(0, .33 - j * .155, .66)) for j in range(6)]
    openbook(m, pg_(0), pg_(1))
def repay(m):   # 一戶一個圈
    sheet_(1.0, 1.35, rot=-.10, m=mat('cv', .06, .7)); sheet_(.94, 1.28, z=.01, rot=-.10); c = (math.cos(-.10), math.sin(-.10))
    for j in range(8):
        for i in range(5): x, y = -.34 + i * .17, .52 - j * .15; q = (c[0] * x - c[1] * y, c[1] * x + c[0] * y); tube([(q[0] + .052 * math.cos(t * math.pi / 8), q[1] + .052 * math.sin(t * math.pi / 8), .015) for t in range(17)], .008, ink() if (i, j) != (4, 7) else mat('rr', (.6, .03, .02), .8))
def ledger(m):   # 最後一頁：字，底下四個簽名
    openbook(m, lambda t, l: [l(0, .42 - j * .12, .66 - .2 * (j % 3 == 2)) for j in range(8)], lambda t, l: ([l(0, .44 - j * .10, .66) for j in range(4)], t('杜正雄', -.17, -.06, .22), t('林秋月', .20, -.12, .17), t('杜正明', -.17, -.33, .18), t('沈永光', .20, -.38, .16)))
def postcard(m):   # 有港口、有船的那一面，角落貼一張郵票
    sheet_(1.5, 1.0, rot=.12); sh = lambda pts, k, z: mesh([(math.cos(.12) * x - math.sin(.12) * y, math.sin(.12) * x + math.cos(.12) * y, z) for x, y in pts], [tuple(range(len(pts)))], k)
    sh([(-.68, -.43), (.68, -.43), (.68, .43), (-.68, .43)], mat('s1', .40, .9), .010); sh([(-.68, -.43), (.68, -.43), (.68, -.12), (-.68, -.12)], mat('s2', .13, .8, var=.4, scale=8), .012); sh([(-.68, -.12), (-.68, .02), (-.35, .16), (-.05, .02), (.3, .10), (.68, -.02), (.68, -.12)], mat('s3', .22, .9), .013)
    sh([(-.38, -.10), (-.30, -.24), (.36, -.24), (.48, -.08), (.12, -.10)], ink(), .015); sh([(-.24, -.10), (-.24, .04), (-.06, .04), (-.06, -.10)], mat('s4', .8, .9), .015); sh([(-.19, .04), (-.19, .16), (-.11, .16), (-.11, .04)], ink(), .015); tx('高雄', .40, .27, .24, z=.016, rot=.12)
def carve(m):   # 隧道壁上刻的字
    st = mat('st', .16, .9, bump=1.2, scale=4, var=.6, detail=12); box(0, .06, -1, 6, .1, 4, st); lt = mat('ct', .62, .9); [text(t, x, .0, z, s, lt, depth=.004) for t, x, z, s in (('76.10.24', 0, 1.34, .40), ('22:40', 0, .94, .40), ('明', -.33, .36, .56), ('月', .33, .34, .56))]; box(0, -.4, .0, 6, 1, .1, st)
def tape(m):   # 一捲底片，外面一圈一圈的膠布，最外面寫著不要洗
    k = mat('can', .02, .3, coat=.3); cyl((0, 0, 0), (0, 0, .05), .62, k, n=64); [cyl((0, 0, .05), (0, 0, .10 + .02 * i), .56 - i * .10, mat('t%d' % i, .55 + .1 * i, .8, bump=.3, scale=25, var=.2), n=64) for i in range(3)]; cyl((0, 0, .1), (0, 0, .17), .20, k, n=48); a = box(.60, -.50, .10, 1.05, .34, .01, mat('t9', .75, .85, bump=.3, scale=25), rot=(0, 0, -.35)); tx('不要洗', .60, -.50, .30, z=.118, rot=-.35)
def letter(m):   # 摺過三摺的信
    r = -.10; [mesh([(math.cos(r) * x - math.sin(r) * y, math.sin(r) * x + math.cos(r) * y, .01 + z) for x, y, z in ((-.5, y0, z0), (.5, y0, z0), (.5, y1, z1), (-.5, y1, z1))], [(0, 1, 2, 3)], pg()) for y0, z0, y1, z1 in ((-.68, .10, -.22, .0), (-.22, .0, .24, .08), (.24, .08, .70, .0))]
    for j in range(7): x = .36 - j * .115; [box(math.cos(r) * x - math.sin(r) * y, math.sin(r) * x + math.cos(r) * y, .105, .018, h, .001, ink(), rot=(0, 0, r)) for y, h in ((.43, .34), (.0, .36 - .1 * (j % 2)), (-.45, .30 if j % 3 else .16))]
def will(m):   # 牛皮紙信封，上面一支筆
    kr = mat('kr', .34, .85, bump=.3, scale=30, var=.25); sheet_(1.35, .82, rot=.14, m=kr); tx('給家瑋', -.05, .02, .42, z=.010, rot=.14); box(.25, -.42, .02, .85, .045, .045, m.black, rot=(0, 0, .3)); box(.70, -.28, .02, .10, .05, .05, mat('bs', .6, .3, metal=.9), rot=(0, 0, .3))
def contract(m):   # 約：字，一個空白的簽名格，一顆印
    [sheet_(1.0, 1.38, z=.004 + .004 * i, rot=.08 + .03 * i) for i in range(3)]; tx('收購約', -.02, .50, .30, z=.018, rot=.14); lines(6, .7, .0, .26, .10, ink(), rot=.14); [setattr(o, 'location', (o.location[0], o.location[1], o.location[2] + .010)) for o in bpy.data.objects if abs(o.location[2] - .0085) < 1e-4]; rd = mat('rs', (.6, .03, .02), .8); [tube([(.26 + a * .13, -.46 + b * .13, .018), (.26 + c * .13, -.46 + d * .13, .018)], .010, rd) for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
def timetable(m):   # 釘在牆上的時刻表，只剩最後一行
    sheet_(1.15, 1.3, rot=.04, m=mat('tb', .60, .85, var=.25, scale=6)); [box(0, .36 - j * .19, .009, 1.0, .008, .001, ink(), rot=(0, 0, .04)) for j in range(6)]; [box(x, -.10, .009, .008, .94, .001, ink(), rot=(0, 0, .04)) for x in (-.18, .20)]; tx('霧尾站', 0, .48, .26, rot=.04); [tx(t, x, .25 - j * .19, .17, rot=.04, m=mat('fd', .30, .9) if j < 4 else ink()) for j, t in enumerate(('06:10', '08:25', '14:40', '18:55', '21:40')) for x in (.0,)]; [cyl((x, y, .01), (x, y, .04), .035, m.iron) for x in (-.50, .48) for y in (-.58, .60)]
def chronicle(m):   # 鎮誌：一頁兩欄字、一張小圖
    openbook(m, lambda t, l: [l(0, .44 - j * .09, .64) for j in range(10)], lambda t, l: ([l(0, .0 - j * .09, .64) for j in range(5)], box(.42 - .0, .33, .064, .52, .36, .002, mat('ph', .10, .9, var=.6, scale=6), rot=(0, 0, .12))))
def car(m):   # 車廂的門把手
    bd = mat('bd', .09, .45, bump=.2, scale=6, var=.4, coat=.2); box(0, .06, -1, 5, .1, 5, bd); box(-.55, .0, -.5, .03, .05, 4, m.black); box(.75, -.02, 1.15, 1.0, .06, .9, m.black); box(.75, -.04, 1.22, .86, .05, .76, mat('wg', .35, .2, emit=.05)); st = mat('hs', .75, .22, metal=1.); tube([(-.25, -.02, .55), (-.25, -.16, .55), (-.25, -.16, 1.35), (-.25, -.02, 1.35)], .035, st); [cyl((-.25, .01, z), (-.25, -.03, z), .075, st) for z in (.55, 1.35)]; tx_ = text('142', -.88, .0, .95, .24, mat('ck', .8, .9), depth=.002)
STAND = ('clock', 'lantern', 'coat', 'tin', 'carve', 'car')
S = {f.__name__: f for f in (film, book, paper, note, money, cane, train, clock, lantern, ruler, coat, tin, button, timebook, repay, ledger, postcard, carve, tape, letter, will, contract, timetable, chronicle, car)}
if __name__ == '__main__':
    for n in sys.argv[1:] or S:
        reset(); m = mats(); S[n](m); world(.0)
        if n == 'clock': area(-3, -3, 3, (0, 0, .9), 160, .6); cam(.0, -5, .9, (0, 0, .9), 75)
        elif n in STAND:
            if n == 'tin': mesh([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [(0, 1, 2, 3)], mat('cl', .035, .95, bump=.5, scale=30, var=.4))
            area(-2.6, -2.6, 2.6, (0, .3, .9), 60 if n == 'lantern' else 190 if n != 'carve' else 0, .6)
            if n == 'carve': area(-2.4, -.9, 2.6, (0, 0, .8), 130, .15)
            z = {'lantern': 1.0, 'coat': 1.12, 'tin': .68, 'carve': .9, 'car': 1.0}[n]; cam(.0, -5, z + (.9 if n == 'tin' else .1), (.12 if n == 'tin' else 0, .4, z), {'coat': 85, 'lantern': 100, 'tin': 95}.get(n, 95))
        else: mesh([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [(0, 1, 2, 3)], mat('cl', .035, .95, bump=.5, scale=30, var=.4)); area(-2.6, 1.6, 1.5, (0, 0, .1), 95, .5); area(3, -3, 3, (0, 0, 0), 4, 2); cam(.0, -1.7, 3.6, (0, -.02, .08), 72)
        os.environ['K'] = '1'; os.environ['S'] = '1'; render('ic_' + n, 300, 300, 48)
