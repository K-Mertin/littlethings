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
S = {f.__name__: f for f in (film, book, paper, note, money, cane, train, clock)}
if __name__ == '__main__':
    for n in sys.argv[1:] or S:
        reset(); m = mats(); S[n](m); world(.0)
        if n == 'clock': area(-3, -3, 3, (0, 0, .9), 160, .6); cam(.0, -5, .9, (0, 0, .9), 75)
        else: mesh([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [(0, 1, 2, 3)], mat('cl', .035, .95, bump=.5, scale=30, var=.4)); area(-2.6, 1.6, 1.5, (0, 0, .1), 95, .5); area(3, -3, 3, (0, 0, 0), 4, 2); cam(.0, -1.7, 3.6, (0, -.02, .08), 72)
        os.environ['K'] = '1'; os.environ['S'] = '1'; render('ic_' + n, 300, 300, 48)
