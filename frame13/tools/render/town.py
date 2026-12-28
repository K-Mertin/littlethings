"""霧尾鎮：照相館、車站、路燈、電線桿、招牌。單位公尺；正面朝 -Y。group() 可以把一整棟搬到別的地方。"""
from base import *
import random
class M: pass
def mats():
    m = M(); m.plaster = mat('plaster', .42, .9, bump=.5, scale=2.2, var=.42, detail=10); m.plaster2 = mat('plaster2', .30, .9, bump=.5, scale=1.6, var=.5, detail=10); m.wood = mat('wood', .10, .62, bump=.5, scale=9, var=.45, stretch=(1, 1, .08)); m.board = mat('board', .20, .78, bump=.6, scale=5, var=.5, stretch=(.12, 1, 1.5), detail=9)
    m.dark = mat('dark', .03, .5, bump=.2, scale=12); m.iron = mat('iron', .16, .55, bump=.4, scale=3, var=.6, metal=.4); m.tile = mat('tile', .065, .42, bump=.35, scale=6, var=.5, rvar=.15); m.glass = mat('glass', .02, .06, spec=.8); m.cream = mat('cream', .78, .6, bump=.2, scale=20, var=.12); m.sign = mat('sign', (.075, .018, .012), .55, bump=.3, scale=4, var=.35)
    m.road = mat('road', .075, .30, bump=.55, scale=1.6, var=.4, rvar=.24, detail=12); m.leaf = mat('leaf', .05, .5); m.clay = mat('clay', .2, .8, var=.3); m.wire = mat('wire', .012, .6); m.stone = mat('stone', .24, .8, bump=.6, scale=4, var=.4); m.enamel = mat('enamel', .35, .35, coat=.4); m.bulb = mat('bulb', 1., .3, emit=40); m.warm = mat('warm', .8, .5, emit=1.6, var=.5, scale=.7); m.face = mat('face', .82, .5, bump=.05, scale=3, var=.12); m.black = mat('black', .008, .4)
    return m
def group(fn, loc=(0, 0, 0), rot=0, *a, **k):
    c = bpy.context.collection; before = set(c.objects); fn(*a, **k); new = [o for o in c.objects if o not in before]; e = bpy.data.objects.new('g', None); c.objects.link(e)
    for o in new:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, rot); return e
def window(m, x, z, w, h, nx=2, nz=3, y=0, lit=None, fr=.07, depth=.12):
    box(x, y + .06, z, w, .04, h, lit or m.glass)
    for q, s in ((x - w / 2, 1), (x + w / 2, 1)): box(q, y, z - fr, fr, depth, h + 2 * fr, m.wood)
    for q in (z - fr, z + h): box(x, y, q, w + fr, depth, fr, m.wood)
    for i in range(1, nx): box(x - w / 2 + w * i / nx, y + .02, z, .035, .06, h, m.wood)
    for i in range(1, nz): box(x, y + .02, z + h * i / nz, w, .06, .035, m.wood)
    box(x, y - .05, z - fr - .06, w + .28, .24, .06, m.stone)
def tiles(m, a, b, c, d, col=.24, row=.30, amp=.045):
    """瓦：a b 是屋簷兩端，d c 是屋脊兩端"""
    a, b, c, d = [np.array(q, float) for q in (a, b, c, d)]; W = np.linalg.norm(b - a); H = np.linalg.norm((d + c) / 2 - (a + b) / 2); nu, nv = int(W / col) * 8 + 1, int(H / row) * 4 + 1
    u = np.linspace(0, 1, nu)[None, :, None]; v = np.linspace(0, 1, nv)[:, None, None]; P = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v; n = np.cross(b - a, d - a); n /= np.linalg.norm(n); n = n if n[2] > 0 else -n
    wid = np.linalg.norm((b - a) * (1 - v) + (c - d) * v, axis=2)[:, :]; uu = (u[..., 0] - .5) * wid; h = np.abs(np.cos(uu / col * np.pi)) ** .7 * amp + (1 - (v[..., 0] * H / row) % 1) * amp * .7; P = P + n * h[..., None]; vs = P.reshape(-1, 3); fs = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]; return mesh(vs, fs, m.tile)
def clock_face(m, x, y, z, r, hh, mm, lit=0):
    fm = mat('clk', .9 if not lit else 1., .5, emit=lit, var=.06, scale=2); cyl((x, y + .1, z), (x, y - .02, z), r * 1.12, m.dark, n=48); cyl((x, y, z), (x, y - .05, z), r, fm, n=48)
    for i in range(60):
        t = i * math.pi / 30; q = i % 5 == 0; L = r * (.16 if q else .05); rr = r * .93 - L / 2; b = box(x + math.sin(t) * rr, y - .055, z + math.cos(t) * rr, r * (.045 if q else .012), .01, .001, m.black); b.scale = (1, 1, 1); bpy.data.objects.remove(b)
        me = box(0, 0, -L / 2, r * (.045 if q else .012), .012, L, m.black); me.location = (x + math.sin(t) * rr, y - .058, z + math.cos(t) * rr); me.rotation_euler = (0, t, 0)
    for ang, L, w in ((2 * math.pi * ((hh % 12) + mm / 60) / 12, r * .52, r * .075), (2 * math.pi * mm / 60, r * .80, r * .05)):
        q = box(0, 0, -r * .12, w, .015, L + r * .12, m.black); q.location = (x, y - .072, z); q.rotation_euler = (0, ang, 0)
    cyl((x, y - .05, z), (x, y - .09, z), r * .06, m.black)
def station(m, hh=10, mm=10, lit=0, clk=0, doors=True):
    L, D, H = 15, 6.5, 3.4
    box(0, D / 2, 0, L, D, H, m.dark); box(0, D / 2, 0, L + .5, D + .5, .35, m.stone)
    n = 17
    for i in range(n): box(0, -.02, .35 + i * (H - .35) / n, L, .07, (H - .35) / n * .93, m.board, rot=(.10, 0, 0))
    for x in (-7.4, -4.4, -2.1, 2.1, 4.4, 7.4): box(x, -.05, 0, .2, .2, H, m.wood)
    W = lit if lit else None
    for x in (-6.35, -5.25, -3.7, -2.75, 2.75, 3.7, 5.25, 6.35): window(m, x, 1.15, .82, 1.35, 2, 3, y=-.08, lit=W)
    # 大門
    box(0, -.06, .1, 2.7, .06, 2.65, W or m.glass)
    for x in (-1.35, -.68, 0, .68, 1.35): box(x, -.12, .1, .08, .1, 2.65, m.wood)
    for z in (.75, 1.35, 1.95, 2.6): box(0, -.11, z, 2.7, .06, .05, m.wood)
    for x in (-1.02, -.34, .34, 1.02): box(x, -.10, .1, .62, .06, .65, m.wood)
    # 屋頂：四面坡
    e, R, ridge = 1.0, H + .1, 6.0; A, B, C, E = (-L / 2 - e, -e, R), (L / 2 + e, -e, R), (L / 2 + e, D + e, R), (-L / 2 - e, D + e, R); r1, r2 = (-L / 2 + 2.6, D / 2, ridge), (L / 2 - 2.6, D / 2, ridge)
    tiles(m, A, B, r2, r1); tiles(m, B, C, r2, r2); tiles(m, E, A, r1, r1); tiles(m, C, E, r1, r2)
    box(0, D / 2, ridge - .02, L - 5, .28, .22, m.tile); box(0, -e + .05, R - .16, L + 2 * e, .1, .2, m.wood)
    for x in np.arange(-7.8, 7.9, .6): box(x, -.5, R - .1, .07, 1., .09, m.wood)
    # 門廊
    for x in (-2.0, 2.0): box(x, -2.4, 0, .22, .22, 3.1, m.wood); box(x, -2.4, 0, .4, .4, .4, m.stone); box(x * .82, -2.4, 2.72, .1, .1, .75, m.wood, rot=(0, -.8 if x > 0 else .8, 0))
    box(0, -2.4, 3.05, 4.6, .24, .26, m.wood); P = [(-2.7, -3.0, 3.25), (0, -3.0, 4.55), (0, 1.6, 4.55), (-2.7, 1.6, 3.25)]; tiles(m, P[0], P[3], P[2], P[1]); tiles(m, (2.7, 1.6, 3.25), (2.7, -3.0, 3.25), (0, -3.0, 4.55), (0, 1.6, 4.55)); mesh([(-2.4, -2.55, 3.3), (2.4, -2.55, 3.3), (0, -2.55, 4.42)], [(0, 1, 2)], m.board)
    box(0, -2.75, 3.12, 2.9, .1, .62, m.dark); text('霧尾車站', 0, -2.82, 3.43, .60, m.cream, space=1.08)
    # 鐘樓
    y = 1.9; box(0, y + 1.3, 3.6, 2.7, 2.6, 4.7, m.plaster)
    for x in (-1.32, 1.32): box(x, y - .02, 3.6, .2, .16, 4.7, m.wood)
    for z in (5.2, 8.15): box(0, y - .03, z, 2.8, .16, .16, m.wood)
    clock_face(m, 0, y - .06, 6.72, .98, hh, mm, clk); q = 8.3; o = .55; t = [(-1.35 - o, y - o, q), (1.35 + o, y - o, q), (1.35 + o, y + 2.6 + o, q), (-1.35 - o, y + 2.6 + o, q)]; top = (0, y + 1.3, 10.1)
    for i in range(4): tiles(m, t[i], t[(i + 1) % 4], top, top, col=.22, row=.28)
    cyl((0, y + 1.3, 10), (0, y + 1.3, 11.2), .04, m.dark, .01)
def shop(m, lit=0, inside=None, neighbours=True):
    W, H = 5.4, 7.0; r = random.Random(4)
    box(0, 2.2, 0, W, 4, H, m.plaster2); box(0, .1, 3.62, W, .3, H - 3.5, m.plaster); box(0, 0, H, W + .3, .5, .22, m.stone); box(0, -.05, 3.55, W + .1, .4, .16, m.stone); box(0, -.05, 6.45, W, .3, .1, m.stone)
    for x in (-W / 2 + .16, W / 2 - .16): box(x, -.08, 0, .34, .4, H, m.plaster)
    for x in (-1.6, 0, 1.6): window(m, x, 4.35, 1.05, 1.55, 2, 3, y=-.08)
    g = lit or m.glass
    # 櫥窗
    box(-1.0, -.02, .75, 2.75, .05, 1.95, g); box(-1.0, -.05, .1, 2.95, .25, .6, m.wood); box(-1.0, -.1, .68, 3.05, .3, .08, m.wood)
    for x in (-2.42, -1.0, .42): box(x, -.1, .7, .09, .14, 2.05, m.wood)
    for z in (2.68, 2.2): box(-1.0, -.1, z, 2.95, .14, .08 if z > 2.5 else .04, m.wood)
    ph = [mat('ph%d' % i, .55, .6, var=.75, scale=7 + i, detail=3) for i in range(3)]
    for i in range(9):
        x = -2.1 + (i % 5) * .55 + r.uniform(-.06, .06); z = .95 + (i // 5) * .62 + r.uniform(-.05, .05); w, h = r.choice([(.30, .40), (.36, .28), (.26, .34)]); x += .2 * (x > -1); box(x, -.07, z, w, .02, h, m.cream); box(x, -.085, z + .04, w - .08, .02, h - .08, ph[i % 3])
    # 門
    box(1.55, -.02, .1, 1.35, .06, 2.6, m.wood); box(1.55, -.06, .95, 1.0, .05, 1.6, g); box(1.55, -.07, .22, .95, .06, .55, m.wood); cyl((1.05, -.08, 1.0), (1.05, -.18, 1.0), .035, m.cream)
    for x in (.85, 2.25): box(x, -.08, .1, .1, .18, 2.65, m.wood)
    box(1.55, -.08, 2.7, 1.5, .18, .1, m.wood); box(1.55, -.5, 0, 1.9, .8, .12, m.stone); text('營業中', 1.55, -.10, 2.2, .13, m.cream)
    # 招牌：光字的那一撇掉了一半
    box(0, -.32, 2.95, 5.0, .12, .86, m.sign); 
    for z in (2.92, 3.79): box(0, -.36, z, 5.1, .18, .06, m.wood)
    for i, c in enumerate('永光照相館'):
        text(c, -1.96 + i * .98, -.385, 3.36, 1.42, m.cream, depth=.02)
    x = -.98; box(x - .33, -.41, 2.82, .38, .05, .24, m.sign, rot=(0, .30, 0))
    # 招牌燈
    for x in (-1.5, 1.5): tube([(x, -.2, 4.1), (x, -.7, 4.2), (x, -.95, 4.05)], .02, m.dark); cyl((x, -.95, 4.08), (x, -1.0, 3.95), .05, m.enamel, .17)
    cyl((W / 2 - .42, -.36, 0), (W / 2 - .42, -.36, 6.9), .05, m.iron); box(-W / 2 + .5, -.35, 4.6, .5, .5, .55, m.iron); box(-2.25, -.2, 2.0, .3, .16, .4, m.iron) if 0 else None
    for i, (x, h) in enumerate(((-2.2, .34), (-1.8, .26), (.55, .30))): pot(m, x, -.62, h, i)
def pot(m, x, y, h, s):
    r = random.Random(s); cyl((x, y, 0), (x, y, h), h * .36, m.clay, h * .5); vs, fs = [], []
    for i in range(46):
        a = r.uniform(0, 6.28); L = r.uniform(.2, .55); t = r.uniform(.4, 1.3); d = Vector((math.cos(a) * math.cos(t), math.sin(a) * math.cos(t), math.sin(t))); o = Vector((x, y, h)); q = d.cross(Vector((0, 0, 1))).normalized() * .03; k = len(vs); e = o + d * L - Vector((0, 0, L * L * .7)); vs += [o - q * .4, o + q * .4, (o + d * L * .6) + q - Vector((0, 0, L * L * .2)), e, (o + d * L * .6) - q - Vector((0, 0, L * L * .2))]; fs.append((k, k + 1, k + 2, k + 3, k + 4))
    mesh(vs, fs, m.leaf)
def neighbour(m, W=5, H=6.5, s=1, lit=None):
    r = random.Random(s); box(0, 2.2, 0, W, 4, H, r.choice([m.plaster, m.plaster2])); box(0, 0, H, W + .1, .4, .2, m.stone); box(0, -.02, 3.2, W, .3, .14, m.stone)
    for x in (-W / 4, W / 4): window(m, x, 4.0, 1.1, 1.3, 2, 2, y=.18, lit=lit if r.random() < .4 else None)
    n = int(W * 7)   # 鐵捲門
    vs = []; fs = []
    for j in range(46):
        z = .05 + j * 2.7 / 45; y = .12 + (.03 if j % 2 else 0); vs += [(-W / 2 + .4, y, z), (W / 2 - .4, y, z)]
        if j: k = len(vs); fs.append((k - 4, k - 3, k - 1, k - 2))
    mesh(vs, fs, m.iron); box(0, -.3, 2.85, W, .9, .06, m.iron, rot=(.18, 0, 0)); cyl((W / 2 - .2, 0, 0), (W / 2 - .2, 0, H), .045, m.iron); box(-W / 4, -.2, 3.45, .7, .4, .45, m.iron)
def pole(m, x, y, h=8.5, r=.13):
    cyl((x, y, 0), (x, y, h), r, m.plaster2, r * .7); 
    for z in (h - .4, h - 1.1): box(x, y, z, 1.7, .1, .1, m.wood); [cyl((x + q, y, z + .1), (x + q, y, z + .24), .035, m.cream) for q in (-.7, -.35, .35, .7)]
    box(x + .25, y, 5.0, .42, .42, .7, m.iron)
def lamp(m, x, y, h=4.4, d=1, on=True, e=260):
    cyl((x, y, 0), (x, y, h), .075, m.dark, .05); cyl((x, y, 0), (x, y, .5), .13, m.dark, .09); tube([(x + d * 1.05 * math.sin(t) * 1, y, h + .32 * math.sin(t * 2) * .9) for t in [i * math.pi / 2 / 12 for i in range(13)]], .03, m.dark); X = x + d * 1.05
    tube([(X, y, h), (X, y, h - .06)], .03, m.dark); cyl((X, y, h - .28), (X, y, h - .04), .34, m.enamel, .07, n=32)
    if on: bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=(X, y, h - .30)); bpy.context.object.data.materials.append(m.bulb); spot(X, y, h - .40, (X, y, 0), e * 5, 150, .6, .06); point(X, y, h - .42, e, .07)
def ground(m, s=90): return mesh([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], m.road)
def hills(m, y=60, s=3):
    r = np.random.default_rng(s); x = np.linspace(-120, 120, 80); vs = []; fs = []
    for k, (yy, a) in enumerate(((y, 16), (y + 30, 30))):
        h = a * (.55 + .3 * np.sin(x * .045 + k * 2) + .16 * np.sin(x * .13 + k) + .05 * r.normal(size=80)); b = len(vs)
        for i in range(80): vs += [(x[i], yy, -1), (x[i], yy, max(1, h[i]))]
        fs += [(b + 2 * i, b + 2 * i + 2, b + 2 * i + 3, b + 2 * i + 1) for i in range(79)]
    return mesh(vs, fs, m.leaf)
