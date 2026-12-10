"""小惡魔法師與黑巫師（Blender 版）。飄在地面上的小個子施法者：大耳朵、歪歪的尖帽、喇叭袖長袍、尾巴。
  python3 imp.py preview <輸出檔名前綴> [wizard]
  python3 imp.py <輸出.bin> [面數] [wizard]      加 wizard ＝ 黑巫師（比較高、蒼白皮膚、白鬍子、立領）"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

WIZ = 'wizard' in sys.argv; sys.argv = [a for a in sys.argv if a != 'wizard']
reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 14000
T = 1.25 if WIZ else 1; Y = lambda y: y * T          # 黑巫師拉長的是袍子，不是頭
hy, HS = Y(.6) + .085, 1.16
def H(p): return (p[0] * HS, -.022 + p[1] * HS, hy + p[2] * HS)   # 頭部零件用「頭中心為原點」的座標寫
mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
m = lambda p, s: (p[0] * s, p[1], p[2])
add = lambda a, b: (a[0] + b[0], a[1] + b[1], a[2] + b[2])

# ---------- 頭：大腦袋、尖下巴、往上挑的眉毛、葉子形的大耳朵 ----------
prof = [(-.108, .016, .016, .014, -.046, 2.0), (-.092, .04, .036, .034, -.036, 2.2), (-.066, .068, .058, .06, -.022, 2.3), (-.036, .09, .078, .082, -.012, 2.4), (-.005, .1, .09, .095, -.004, 2.4),
        (.03, .102, .094, .1, 0, 2.4), (.06, .094, .088, .094, .002, 2.3), (.085, .074, .07, .076, .004, 2.2), (.102, .04, .04, .042, .006, 2.0)]
head = mk('head', loft([[H(q) for q in superring((0, cy, z), rx, f, b, 16, p)] for z, rx, f, b, cy, p in prof]), 1)
for s in (-1, 1):
    bump(head, H((.043 * s, -.088, .002)), .036 * HS, (0, .024 * HS, 0))          # 眼窩
    bump(head, H((.062 * s, -.06, -.036)), .034 * HS, (.006 * s, -.01, 0))        # 顴骨
subdiv(head, 2)
parts = [head]
for s in (-1, 1):
    parts.append(mk('brow', loft(tube([H(p) for p in [(.012 * s, -.096, .026), (.046 * s, -.092, .042), (.08 * s, -.07, .054)]], [.008, .012, .006], 8, up=(0, 0, 1)))))
    parts.append(mk('ear', loft(tube([H(p) for p in [(.085 * s, .0, -.008), (.15 * s, .022, .008), (.215 * s, .05, .032), (.268 * s, .078, .052), (.305 * s, .095, .06)]], [.024, .05, .046, .028, .005], 10, up=(0, 0, 1), squash=[(.3, 1)] * 5))))
parts.append(mk('nose', loft(tube([H(p) for p in [(0, -.09, .0), (0, -.116, -.016), (0, -.13, -.03)]], [.015, .012, .004], 8, up=(0, 0, 1)))))
parts.append(mk('neck', loft(tube([(0, -.012, hy - .15 * HS), (0, -.018, hy - .06 * HS)], [.036, .04], 10))))
head = fuse(join(parts, 'head'), voxel=.004, smooth=3, factor=.5)
# 嘴：歪一邊的奸笑
a = co(head); q = np.stack([a[:, 0] / HS, (a[:, 1] + .022) / HS, (a[:, 2] - hy) / HS], 1)
mline = lambda q: np.abs(q[:, 2] + .056 - q[:, 0] * .14 - np.abs(q[:, 0]) * .1)
w = np.clip(1 - mline(q) / .007, 0, 1) * sstep(.05, .036, np.abs(q[:, 0] - .006)) * (q[:, 1] < -.03); a[:, 1] += w * w * .011; setco(head, a)

# ---------- 手、尾巴（皮膚） ----------
JS = {1: dict(sh=(.1, 0, Y(.53)), el=(.17, -.06, Y(.44)), wr=(.2, -.1, Y(.37))), -1: dict(sh=(-.1, 0, Y(.53)), el=(-.18, -.04, Y(.44)), wr=(-.22, -.07, Y(.37)))}
WL, WR = JS[1]['wr'], JS[-1]['wr']
hands = [mk('palmL', sphere(add(WL, (0, -.004, 0)), .027), 1)]
for i in (-1, 0, 1): hands.append(mk('finger', loft(tube([add(WL, p) for p in [(i * .014, -.014, .002), (i * .024, -.05, .008), (i * .029, -.072, .03), (i * .029, -.074, .05)]], [.011, .0095, .007, .002], 8)), 1))   # 左手：手心朝上、爪子彎起來
hands.append(mk('thumb', loft(tube([add(WL, p) for p in [(-.016, -.004, .004), (-.04, -.02, .022), (-.042, -.034, .046)]], [.011, .009, .002], 8)), 1))
hands.append(mk('palmR', sphere(add(WR, (-.004, .016, 0)), .026), 1))                                                # 右手：握拳，手指繞著直立的法杖（法杖穿過 WR）
arc = lambda z, angs, r=.024: [(WR[0] + r * math.sin(math.radians(a)), WR[1] + r * math.cos(math.radians(a)), WR[2] + z) for a in angs]
for i in (-1, 0, 1): hands.append(mk('finger', loft(tube(arc(i * .017, (-70, -125, -180, -235, -290)), [.012, .0115, .011, .01, .007], 8)), 1))
hands.append(mk('thumb', loft(tube(arc(.03, (70, 130, 190, 240), .023), [.012, .011, .01, .006], 8)), 1))
hands = fuse(join(hands, 'hands'), voxel=.003, smooth=2, factor=.5)
tail = [mk('tail', loft(tube([(0, .08, Y(.15)), (0, .2, Y(.12)), (0, .32, Y(.1)), (.07, .42, Y(.16)), (.11, .41, Y(.29))], [.022, .018, .015, .012, .009], 10)))]
tail.append(mk('spade', loft(tube([(.11, .41, Y(.29) - .005), (.118, .408, Y(.29) + .035), (.128, .404, Y(.29) + .085)], [.01, .042, .003], 10, up=(0, 1, 0), squash=[(1, .3)] * 3))))
tail = fuse(join(tail, 'tail'), voxel=.004, smooth=2, factor=.5)

# ---------- 長袍：下襬有皺摺的鐘形，喇叭袖 ----------
NR = 32
def rR(z): return .25 - .2 * min(1, max(0, z / Y(.52))) ** .8 + .012 * max(0, 1 - z / Y(.15))
def rring(z, extra=0.):
    out = []
    for i in range(NR):
        a = i / NR * 2 * math.pi; r = rR(z) + .022 * math.sin(a * 9 + math.sin(a * 3) * .8) * (1 - min(1, z / Y(.5))) + extra
        out.append((math.sin(a) * r, -math.cos(a) * r / 1.08, z + (.012 * math.sin(a * 5 + 1) if z < .01 else 0)))
    return out
rings = [rring(Y(z)) for z in (0, .03, .08, .15, .24, .34, .43)] + [superring((0, 0, Y(.5)), .1, .072, .078, NR, 2.2), superring((0, -.004, Y(.535)), .124, .074, .08, NR, 2.3), superring((0, -.008, Y(.57)), .066, .052, .056, NR, 2.1), superring((0, -.012, Y(.6)), .04, .04, .04, NR, 2.0)]
robe = [mk('robe', loft(rings), 1)]
CUFF = {}
for s in (-1, 1):
    j = JS[s]; cuff = (j['wr'][0] * .93, j['wr'][1] * .86, j['wr'][2] + .022); CUFF[s] = cuff
    robe.append(mk('sleeve', loft(tube([(.07 * s, 0, Y(.535)), j['sh'], j['el'], cuff], [.04, .048, .058, .078], 12))))
robe = fuse(join(robe, 'robe'), voxel=.006, smooth=3, factor=.5)

# ---------- 金邊：下襬、領口、袖口、帽帶 ----------
trim = [mk('hem', ringtube(rring(Y(.03), .005), .012), 1), mk('collar', ringtube(superring((0, -.008, Y(.555)), .092, .064, .07, 24, 2.2), .011), 1)]
for s in (-1, 1):
    j = JS[s]; d = Vector(CUFF[s]) - Vector(j['el']); d.normalize(); u = d.cross(Vector((0, 0, 1))).normalized(); v = d.cross(u); c = Vector(CUFF[s]) - d * .006
    trim.append(mk('cuff', ringtube([tuple(c + (u * math.cos(k / 16 * 2 * math.pi) + v * math.sin(k / 16 * 2 * math.pi)) * .074) for k in range(16)], .01), 1))
trim.append(mk('band', ringtube([H((q[0], q[1], q[2] - q[1] * .1)) for q in superring((0, .006, .112), .099, .094, .1, 24, 2.3)], .011 * HS), 1))
trim = join(trim, 'trim')

# ---------- 帽子：寬帽簷（後面壓低一點）、歪掉的帽尖 ----------
hat = [mk('brim', loft([[H((q[0], q[1], q[2] - q[1] * .1)) for q in superring((0, .006, z), r, r * .96, r, 24, 2.0)] for z, r in ((.09, .12), (.086, .205), (.098, .205), (.1, .12))]), 2)]
hat.append(mk('crown', loft(tube([H(p) for p in [(0, .004, .085), (0, .03, .19), (.02, .085, .29), (.075, .14, .345), (.13, .175, .34)]], [r * HS for r in (.099, .07, .045, .022, .006)], 14))))
hat = fuse(join(hat, 'hat'), voxel=.005, smooth=3, factor=.5)

EXTRA = []
if WIZ:   # 黑巫師：兩撇尖尖的長白鬍、頭後面的立領
    beard = [mk('chin', sphere(H((0, -.062, -.098)), .046 * HS), 1)]
    for s in (-1, 1): beard.append(mk('lock', loft(tube([H(p) for p in [(.028 * s, -.07, -.09), (.04 * s, -.092, -.17), (.047 * s, -.105, -.25)]], [.04 * HS, .028 * HS, .006], 10)), 1))
    beard = fuse(join(beard, 'beard'), voxel=.004, smooth=3, factor=.5)
    a = co(beard); a[:, 1] += (vnoise(a * [3, 1, .6], 70) - .5) * .008; setco(beard, a)
    z0 = hy - .13 * HS; pts = [(math.sin(t) * .1, .012 - math.cos(t) * .1, z0 + .1) for t in np.linspace(math.radians(96), math.radians(264), 13)]
    collar = mk('collar', loft(tube(pts, [.1] * 13, 12, up=(0, 0, 1), squash=[(.07, 1)] * 13)), 1)
    a = co(collar); k = (.1 + np.clip(a[:, 2] - z0, 0, 1) * .5) / .1; a[:, 0] *= k; a[:, 1] = .012 + (a[:, 1] - .012) * k; setco(collar, a)
    EXTRA = [beard, collar]

if not PREVIEW:
    for ob, k in ((head, .27), (robe, .3), (hat, .13), (hands, .09), (tail, .05), (trim, .08)): decimate(ob, int(TRIS * k))
    for ob in EXTRA: decimate(ob, int(TRIS * .05))

# ---------- 上色 ----------
C = (lambda *h: [hexc(x) for x in h])
SK, SKD, SKL, PINK, DARK = C('#cfd6ea', '#7f88aa', '#eef1fa', '#c090b0', '#241c30') if WIZ else C('#9a5ed0', '#55307e', '#c49af0', '#e88ac0', '#2a1438')
RB, RD = C('#2c1c44', '#0c0716') if WIZ else C('#2f44a8', '#131a4c')
def skin(P, N):
    c = mixc(SK, SKD, .2 + (vnoise(P, 16) - .5) * .6 + sstep(.2, 1, -N[:, 2]) * .35)
    c = mixc(c, SKD, sstep(.3, .44, P[:, 1]) * .7)                                             # 尾巴往末端變深
    return c * (.94 + vnoise(P, 70, 3)[:, None] * .12)
def face(P, N):
    q = np.stack([P[:, 0] / HS, (P[:, 1] + .022) / HS, (P[:, 2] - hy) / HS], 1); ax = np.abs(q[:, 0]); c = skin(P, N)
    c = mixc(c, SKL, sstep(.3, 1, -N[:, 1]) * sstep(.1, .06, ax) * sstep(-.09, -.03, q[:, 2]) * .4)   # 臉中間比較亮
    c = mixc(c, DARK, sstep(.006, .0025, mline(q)) * sstep(.052, .04, np.abs(q[:, 0] - .006)) * (q[:, 1] < -.03))   # 嘴縫
    c = mixc(c, DARK, sstep(.034, .02, np.hypot(ax - .043, q[:, 2] - .002)) * (q[:, 1] < -.05) * .7)     # 眼窩
    c = mixc(c, PINK, sstep(.2, .9, -N[:, 1]) * sstep(.3, .14, ax) * (ax > .115) * .6); c = mixc(c, SKD, sstep(.24, .31, ax) * .5)   # 耳朵內側、耳尖
    return c
def handc(P, N): return mixc(skin(P, N), DARK, np.maximum(sstep(.045, .07, WL[1] - P[:, 1]) * (P[:, 0] > 0), 0) * .8)   # 爪子
def robec(P, N):
    c = mixc(RB, RD, .15 + (vnoise(P, 12) - .5) * .5 + (1 - P[:, 2] / Y(.56)) * .3 + sstep(.1, .9, -N[:, 2]) * .3)
    for s in (-1, 1):   # 袖口裡面是暗的
        j = JS[s]; d = np.array(CUFF[s]) - np.array(j['el']); d /= np.linalg.norm(d); r = P - np.array(CUFF[s]); c = mixc(c, RD * .5, sstep(.3, .8, N @ d) * (np.linalg.norm(r, axis=1) < .09))
    return c * (.9 + vnoise(P, 90)[:, None] * .2)
flat = lambda h, v=.25, f=40: (lambda P, N: hexc(h) * (1 - v / 2 + vnoise(P, f)[:, None] * v))
HATC, TRIMC = ('#1c1028', '#c9a2ff') if WIZ else ('#4a2f96', '#e8b85a')
for ob, fn in ((head, face), (hands, handc), (tail, skin), (robe, robec), (hat, flat(HATC, .4, 18)), (trim, flat(TRIMC, .3, 60))): paint(ob, fn)
if WIZ: paint(EXTRA[0], lambda P, N: hexc('#e4e8f2') * (.78 + vnoise(P * [3, 3, .7], 80)[:, None] * .3)); paint(EXTRA[1], flat('#3d2358', .3, 30))
ALL = [head, hands, tail, robe, hat, trim] + EXTRA
bake_ao(ALL, strength=.9)
EYE = [H((.043 * s, -.07, .002)) for s in (1, -1)]; ER = .026 * HS

if PREVIEW:
    for e0 in EYE:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=ER, location=e0); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#ffe14a'), (len(P), 1)) * (1 - .9 * (np.hypot(P[:, 0] - e0[0] * .93, P[:, 2] - e0[2] + .004)[:, None] < .009) * (P[:, 1:2] < e0[1] - .02))); e['rough'] = .15
    preview(sys.argv[2], look=(0, 0, hy * .6)); preview(sys.argv[2] + '_f', views=((0, -1.0, hy + .02), (.7, -.7, hy + .02)), look=(0, -.02, hy)); sys.exit()

# ---------- 骨架、權重、輸出 ----------
G = lambda p: [p[0], p[2], -p[1]]
B = [['hips', None, [0, Y(.2), 0]], ['spine', 'hips', [0, Y(.38), 0]], ['chest', 'spine', [0, Y(.52), 0]], ['head', 'chest', [0, hy - .07, .01]]]
for k, s in (('L', 1), ('R', -1)): B += [['arm' + k, 'chest', G(JS[s]['sh'])], ['fore' + k, 'arm' + k, G(JS[s]['el'])], ['hand' + k, 'fore' + k, G(JS[s]['wr'])]]
B += [['tail', 'hips', [0, Y(.12), -.2]], ['tailTip', 'tail', [0, Y(.1), -.33]]]
ix = {b[0]: i for i, b in enumerate(B)}
TOR = [(ix['hips'], [0, 0, 0], [0, Y(.3), 0], .1, 0), (ix['spine'], [0, Y(.3), 0], [0, Y(.45), 0], .08, 0), (ix['chest'], [0, Y(.45), 0], [0, Y(.6), 0], .06, 0)]
ARM = []
for k, s in (('L', 1), ('R', -1)): ARM += [(ix['arm' + k], G(JS[s]['sh']), G(JS[s]['el']), .03, s), (ix['fore' + k], G(JS[s]['el']), G(JS[s]['wr']), .04, s)]
one = lambda b: (lambda P: [(ix[b], np.ones(len(P)))])
robew = lambda P: pick(P[:, 1] < Y(.44), seg_w(P, TOR, .05), seg_w(P, TOR + ARM, .025))      # 裙襬跟著身體，不被手拉走
trimw = lambda P: pick(P[:, 1] > hy, one('head')(P), robew(P))
handw = lambda P: pick(P[:, 0] > 0, one('handL')(P), one('handR')(P))
tailw = lambda P: seg_w(P, [(ix['hips'], [0, Y(.15), -.05], [0, Y(.14), -.12], .02, 0), (ix['tail'], [0, Y(.12), -.2], [0, Y(.1), -.32], .02, 0), (ix['tailTip'], [0, Y(.1), -.33], [.11, Y(.3), -.41], .03, 0)], .04)
Jm = dict(hip=B[0][2], spine=B[1][2], chest=B[2][2], head=B[3][2], shL=G(JS[1]['sh']), elL=G(JS[1]['el']), wrL=G(JS[1]['wr']), shR=G(JS[-1]['sh']), elR=G(JS[-1]['el']), wrR=G(JS[-1]['wr']))
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=Jm, eyes=[G(e) for e in EYE], eyeR=ER)
parts = [(head, 'skin', one('head')), (hands, 'skin', handw), (tail, 'skin', tailw), (robe, 'cloth', robew), (hat, 'cloth', one('head')), (trim, 'gold', trimw)] + [(ob, 'cloth', one('head')) for ob in EXTRA]
print('tris', export_sck(sys.argv[1], 'darkWizard' if WIZ else 'imp', B, parts, meta))
