"""哥布林（Blender 版）。python3 goblin.py [preview]"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

reset()
HY = -.05   # 駝背：頭往前探
S = {}      # 物件
# ---------- 頭：寬臉、厚眉、戽斗下巴 ----------
prof = [(.672, .05, .034, .03, -.05, 2.6), (.69, .082, .056, .055, -.04, 2.7), (.714, .108, .074, .078, -.026, 2.8), (.744, .122, .088, .095, -.012, 2.7),
        (.776, .128, .096, .106, -.004, 2.6), (.806, .128, .098, .114, 0, 2.5), (.836, .126, .102, .118, 0, 2.5), (.862, .116, .094, .118, .008, 2.4), (.886, .092, .076, .104, .014, 2.2), (.904, .054, .046, .064, .018, 2.0)]
V, F = loft([superring((0, cy + HY, z), rx, f, b, 16, p) for z, rx, f, b, cy, p in prof])
head = make('head', V, F, levels=1)
for s in (-1, 1):
    bump(head, (.056 * s, -.1 + HY, .806), .05, (0, .034, 0))                  # 深眼窩
    bump(head, (.095 * s, -.066 + HY, .768), .045, (.012 * s, -.014, 0))       # 顴骨
    bump(head, (.1 * s, -.03 + HY, .7), .05, (.008 * s, -.004, -.006))         # 下顎角
bump(head, (0, -.1 + HY, .716), .06, (0, .014, 0))                              # 嘴的凹槽
subdiv(head, 2); S['head'] = head
# 眉骨：一條往中間壓低的 V 形厚眉，蓋在眼窩上
V, F = loft(tube([(-.112, -.062 + HY, .85), (-.06, -.1 + HY, .84), (0, -.112 + HY, .822), (.06, -.1 + HY, .84), (.112, -.062 + HY, .85)], [.014, .024, .021, .024, .014], 10, up=(0, 0, 1)))
S['brow'] = make('brow', V, F, 2)
# 下唇：戽斗，往前凸
V, F = loft(tube([(-.086, -.05 + HY, .706), (-.05, -.088 + HY, .7), (0, -.102 + HY, .697), (.05, -.088 + HY, .7), (.086, -.05 + HY, .706)], [.01, .018, .02, .018, .01], 10, up=(0, 0, 1)))
S['lip'] = make('lip', V, F, 2)
# 獠牙：從下唇往上
for s in (-1, 1):
    V, F = loft(tube([(.048 * s, -.092 + HY, .705), (.05 * s, -.097 + HY, .728), (.051 * s, -.096 + HY, .748)], [.011, .008, .002], 8, up=(1, 0, 0)))
    S['tusk' + 'RL'[s > 0]] = make('tusk' + 'RL'[s > 0], V, F, 1)
# 鼻子：長而帶鉤
V, F = loft(tube([(0, -.09 + HY, .826), (0, -.13 + HY, .802), (0, -.166 + HY, .772), (0, -.178 + HY, .75)], [.015, .023, .029, .021], 10, up=(0, 0, 1), squash=[(1, 1), (1, 1), (1.15, 1), (1.1, 1)]))
S['nose'] = make('nose', V, F, 2)
# 耳朵：扁平葉片，往外往後、尖端微垂
for s in (-1, 1):
    path = [(.105 * s, .0 + HY, .8), (.165 * s, .02 + HY, .822), (.24 * s, .045 + HY, .846), (.305 * s, .065 + HY, .852), (.355 * s, .08 + HY, .838)]
    V, F = loft(tube(path, [.03, .06, .056, .034, .005], 10, up=(0, 0, 1), squash=[(.28, 1)] * 5))
    S['ear' + 'RL'[s > 0]] = make('ear' + 'RL'[s > 0], V, F, 2)
# ---------- 軀幹（含脖子）：寬肩、桶狀胸、小肚子 ----------
tor = [(.4, .075, .062, .066, .012, 2.2), (.44, .112, .084, .088, .01, 2.5), (.5, .116, .096, .09, .006, 2.5), (.565, .104, .098, .08, -.004, 2.4), (.64, .148, .108, .1, -.018, 2.6), (.7, .152, .094, .1, -.03, 2.6), (.742, .075, .06, .066, -.042, 2.3), (.78, .052, .048, .05, -.05, 2.0)]
V, F = loft([superring((0, cy, z), rx, f, b, 16, p) for z, rx, f, b, cy, p in tor])
S['torso'] = make('torso', V, F, 2)
# ---------- 手、腳：上臂細、前臂粗、大手大腳，膝蓋微彎 ----------
J = dict(sh=(.16, -.025, .695), el=(.24, -.005, .525), wr=(.275, -.07, .375), hd=(.29, -.1, .27), hp=(.078, 0, .44), kn=(.1, -.075, .255), an=(.092, .01, .075), to=(.1, -.15, .026))
m = lambda p, s: (p[0] * s, p[1], p[2])
for s in (-1, 1):
    k = 'RL'[s > 0]
    V, F = loft(tube([m(p, s) for p in [J['sh'], (.205, -.012, .61), J['el'], (.262, -.035, .455), J['wr']]], [.052, .042, .04, .054, .034], 10))
    S['arm' + k] = make('arm' + k, V, F, 2)
    V, F = loft(tube([m(p, s) for p in [(.275, -.07, .385), (.284, -.085, .33), (.29, -.1, .275)]], [.032, .056, .03], 10, squash=[(.75, 1), (.62, 1), (.6, 1)]))
    S['hand' + k] = make('hand' + k, V, F, 2)
    V, F = loft(tube([m(p, s) for p in [(.255, -.09, .37), (.238, -.118, .335), (.242, -.128, .3)]], [.018, .019, .008], 8))
    S['thumb' + k] = make('thumb' + k, V, F, 1)
    V, F = loft(tube([m(p, s) for p in [J['hp'], (.094, -.045, .345), J['kn'], (.097, -.012, .165), J['an']]], [.072, .064, .048, .054, .034], 10))
    S['leg' + k] = make('leg' + k, V, F, 2)
    V, F = loft(tube([m(p, s) for p in [(.092, .03, .052), (.096, -.06, .04), J['to']]], [.036, .048, .026], 10, up=(0, 0, 1), squash=[(1.1, .8), (1.25, .62), (1.2, .55)]))
    S['foot' + k] = make('foot' + k, V, F, 2)
# ---------- 衣服 ----------
ring = lambda z, rx, f, b, cy, p=2.5: superring((0, cy, z), rx, f, b, 16, p)
V, F = loft([ring(.345, .15, .125, .125, .004), ring(.42, .136, .108, .11, .008), ring(.505, .124, .104, .098, .006)], cap0=False, cap1=False)
cloth = make('cloth', V, F, 2); a = co(cloth); low = a[:, 2] < .375; a[low, 2] += (vnoise(a[low] * [1, 1, 0], 30) - .5) * .06; setco(cloth, a); S['cloth'] = cloth   # 破破的下襬
V, F = loft([ring(.49, .126, .106, .1, .006), ring(.505, .134, .114, .108, .006), ring(.53, .13, .112, .104, .004), ring(.545, .116, .104, .092, 0)], cap0=False, cap1=False)
S['belt'] = make('belt', V, F, 1)
band = [(math.cos(t) * .158, -.02 + math.sin(t) * .112, .615 + math.cos(t) * .11) for t in np.linspace(0, 2 * math.pi, 16)]
V, F = loft(tube(band, [.019] * 16, 8, squash=[(1, .45)] * 16)); S['strap'] = make('strap', V, F, 1)
V, F = loft([superring((.172, -.025, z), rx, rx * .95, rx * .95, 12, 2.2) for z, rx in [(.675, .078), (.712, .074), (.742, .05), (.757, .02)]], cap0=False)
S['pad'] = make('pad', V, F, 2)
for s in (-1, 1):
    V, F = loft(tube([m(p, s) for p in [(.257, -.027, .472), (.266, -.045, .43), (.273, -.062, .395)]], [.058, .052, .043], 10), cap0=False, cap1=False)
    S['wrap' + 'RL'[s > 0]] = make('wrap' + 'RL'[s > 0], V, F, 1)

# ---------- 上色 ----------
SK, SKL, SKD, WARM, DARK = hexc('#5c8f2c'), hexc('#9cc050'), hexc('#2c4c1a'), hexc('#c07a58'), hexc('#162010')
def skin(P, N):
    n = vnoise(P, 16); c = mixc(SK, SKD, .15 + (n - .5) * .6 - N[:, 2] * .12)
    c = mixc(c, SKL, sstep(.1, .9, -N[:, 1]) * sstep(.74, .5, P[:, 2]) * sstep(.42, .5, P[:, 2]) * .55)           # 肚子比較淺
    c = mixc(c, SKD, sstep(.44, .28, P[:, 2]) * sstep(.2, .27, np.abs(P[:, 0])) * .7 + sstep(.12, .02, P[:, 2]) * .6)   # 手、腳往末端變深
    return c * (.94 + vnoise(P, 70, 3)[:, None] * .12)
def face(P, N):
    c = skin(P, N)
    c = mixc(c, SKL, sstep(.3, 1, -N[:, 1]) * sstep(.86, .78, P[:, 2]) * .25)
    c = mixc(c, DARK, sstep(.009, .004, np.abs(P[:, 2] - .72 - (np.abs(P[:, 0]) * .1))) * sstep(.1, .085, np.abs(P[:, 0])) * (P[:, 1] < -.03 + HY))   # 嘴：兩邊微微上揚的獰笑
    c = mixc(c, DARK, sstep(.03, .018, np.hypot(np.abs(P[:, 0]) - .056, P[:, 2] - .806)) * (P[:, 1] < -.05 + HY) * .75)   # 眼窩加深
    return c
def ear(P, N): c = skin(P, N); c = mixc(c, WARM, sstep(.2, .9, -N[:, 1]) * sstep(.33, .14, np.abs(P[:, 0])) * .6); return mixc(c, SKD, sstep(.24, .35, np.abs(P[:, 0])) * .6)
def nose(P, N): return mixc(skin(P, N), WARM, sstep(.78, .74, P[:, 2]) * .35)
flat = lambda h, v=.25, f=40: (lambda P, N: hexc(h) * (1 - v / 2 + vnoise(P, f)[:, None] * v))
PAINT = dict(head=face, nose=nose, tuskL=flat('#efe4c8', .1), tuskR=flat('#efe4c8', .1), lip=lambda P, N: mixc(skin(P, N), SKD, np.full(len(P), .45)), brow=lambda P, N: mixc(skin(P, N), SKD, np.full(len(P), .3)), earL=ear, earR=ear, cloth=flat('#4a3a5e', .35), belt=flat('#3a2414'), strap=flat('#6b3f24'), pad=flat('#7a4a2a', .3), wrapL=flat('#b9a77a', .3, 90), wrapR=flat('#b9a77a', .3, 90))
for k, ob in S.items(): paint(ob, PAINT.get(k, skin))
bake_ao(list(S.values()))

if len(sys.argv) > 1 and sys.argv[1] == 'preview':
    for s in (-1, 1):   # 預覽用的眼睛（遊戲裡是另外加的發光眼球）
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.03, location=(.056 * s, -.08 + HY, .806)); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#ffd23a'), (len(P), 1)) * (1 - .9 * (np.hypot(P[:, 0] - .052 * s, P[:, 2] - .802)[:, None] < .009) * (P[:, 1:2] < -.1 + HY))); e['rough'] = .15
    preview(sys.argv[2], look=(0, 0, .52)); preview(sys.argv[2] + '_f', views=((0, -.9, .8), (.65, -.6, .8)), look=(0, HY, .79)); sys.exit()

# ---------- 骨架、權重、輸出 ----------
G = lambda p: [p[0], p[2], -p[1]]
Jg = {k: G(v) for k, v in J.items()}; mg = lambda p, s: [p[0] * s, p[1], p[2]]
B = [['hips', None, [0, .47, 0]], ['spine', 'hips', [0, .56, 0]], ['chest', 'spine', [0, .665, .01]], ['head', 'chest', [0, .765, .04]]]
for k in 'LR':
    s = 1 if k == 'L' else -1
    B += [['arm' + k, 'chest', mg(Jg['sh'], s)], ['fore' + k, 'arm' + k, mg(Jg['el'], s)], ['hand' + k, 'fore' + k, mg(Jg['wr'], s)]]
for k in 'LR':
    s = 1 if k == 'L' else -1
    B += [['leg' + k, 'hips', mg(Jg['hp'], s)], ['shin' + k, 'leg' + k, mg(Jg['kn'], s)], ['foot' + k, 'shin' + k, mg(Jg['an'], s)]]
ix = {b[0]: i for i, b in enumerate(B)}
one = lambda b: (lambda P: [(ix[b], np.ones(len(P)))])
spine = lambda P: chain_w(P, [(ix['hips'], [0, .42, 0]), (ix['spine'], [0, .53, 0]), (ix['chest'], [0, .62, 0]), (ix['head'], [0, .765, .04]), [0, .9, .05]], .05)
def limb(names, pts, s): return lambda P: chain_w(P, [(ix[n + ('L' if s > 0 else 'R')], mg(G(p), s)) for n, p in zip(names, pts[:-1])] + [mg(G(pts[-1]), s)])
W = dict(head=one('head'), nose=one('head'), brow=one('head'), lip=one('head'), tuskL=one('head'), tuskR=one('head'), earL=one('head'), earR=one('head'), torso=spine, cloth=lambda P: chain_w(P, [(ix['hips'], [0, .42, 0]), [0, .53, 0]]), belt=one('hips'), strap=one('chest'), pad=one('chest'))
for s in (-1, 1):
    k = 'RL'[s > 0]
    W['arm' + k] = limb(['arm', 'fore', 'hand'], [J['sh'], J['el'], J['wr'], J['hd']], s); W['wrap' + k] = one('fore' + k); W['hand' + k] = one('hand' + k); W['thumb' + k] = one('hand' + k)
    W['leg' + k] = limb(['leg', 'shin', 'foot'], [J['hp'], J['kn'], J['an'], J['to']], s); W['foot' + k] = one('foot' + k)
MAT = dict(tuskL='bone', tuskR='bone', cloth='cloth', belt='leather', strap='leather', pad='leather', wrapL='cloth', wrapR='cloth')
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=dict(head=B[3][2], **{k + 'L': v for k, v in Jg.items()}), eyes=[G((.056, -.08 + HY, .806)), G((-.056, -.08 + HY, .806))], eyeR=.03, mouth=G((0, -.098 + HY, .712)))
n = export_sck(sys.argv[1], 'goblinB', B, [(ob, MAT.get(k, 'skin'), W[k]) for k, ob in S.items()], meta)
print('tris', n)
