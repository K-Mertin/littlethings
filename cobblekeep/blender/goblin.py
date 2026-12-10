"""哥布林與哥布林酋長（Blender 版：身體融成一整塊）。
  python3 goblin.py preview <輸出檔名前綴>      算預覽圖
  python3 goblin.py <輸出.bin> [面數]           輸出遊戲用的模型
  最後面加 chief ＝ 哥布林酋長（更壯、深色皮膚、鐵盔牛角、獸牙項鍊、肩甲斜背帶）"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

CHIEF = 'chief' in sys.argv; sys.argv = [a for a in sys.argv if a != 'chief']
BK = 1.28 if CHIEF else 1          # 酋長：身體橫向加粗
reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 14000
HY = -.04 * BK                      # 頭往前探一點
HS, HZ = (1.2 if CHIEF else 1.12), .668            # 頭整體放大（以下巴為準）：約三頭半身
def H(p): return (p[0] * HS, HY + (p[1]) * HS, HZ + (p[2] - .668) * HS)   # 頭部零件用「原始頭座標」寫，再放到身體上
m = lambda p, s: (p[0] * s, p[1], p[2])
mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)

# ---------- 頭：寬臉、厚眉、戽斗下巴 ----------
prof = [(.672, .05, .034, .03, -.05, 2.6), (.69, .082, .056, .055, -.04, 2.7), (.714, .108, .074, .078, -.026, 2.8), (.744, .122, .088, .095, -.012, 2.7),
        (.776, .128, .096, .106, -.004, 2.6), (.806, .128, .098, .114, 0, 2.5), (.836, .126, .102, .118, 0, 2.5), (.862, .116, .094, .118, .008, 2.4), (.886, .092, .076, .104, .014, 2.2), (.904, .054, .046, .064, .018, 2.0)]
head = mk('head', loft([[H(q) for q in superring((0, cy, z), rx, f, b, 16, p)] for z, rx, f, b, cy, p in prof]), 1)
for s in (-1, 1):
    bump(head, H((.056 * s, -.1, .806)), .05 * HS, (0, .034 * HS, 0))                 # 深眼窩
    bump(head, H((.095 * s, -.066, .768)), .045 * HS, (.01 * s, -.012, 0))             # 顴骨
subdiv(head, 2)
parts = [head]
parts.append(mk('brow', loft(tube([H(p) for p in [(-.094, -.066, .848), (-.058, -.095, .84), (0, -.104, .823), (.058, -.095, .84), (.094, -.066, .848)]], [.012, .019, .017, .019, .012], 10, up=(0, 0, 1)))))   # V 形厚眉
parts.append(mk('lip', loft(tube([H(p) for p in [(-.082, -.05, .704), (-.05, -.084, .699), (0, -.097, .696), (.05, -.084, .699), (.082, -.05, .704)]], [.01, .017, .019, .017, .01], 10, up=(0, 0, 1)))))        # 往前凸的下唇
parts.append(mk('nose', loft(tube([H(p) for p in [(0, -.094, .818), (0, -.122, .794), (0, -.146, .766), (0, -.148, .746)]], [.014, .021, .028, .021], 10, up=(0, 0, 1), squash=[(1, 1), (1, 1), (1.2, 1), (1.15, 1)]))))
for s in (-1, 1):
    path = [H(p) for p in [(.1 * s, .0, .8), (.155 * s, .02, .82), (.22 * s, .042, .842), (.275 * s, .06, .848), (.315 * s, .074, .836)]]
    parts.append(mk('ear', loft(tube(path, [.03, .056, .052, .032, .007], 10, up=(0, 0, 1), squash=[(.32, 1)] * 5))))
head = fuse(join(parts, 'head'), voxel=.0045, smooth=3, factor=.5)
# 嘴：真的凹進去的一道，嘴角微微上揚
a = co(head); q = np.stack([a[:, 0] / HS, (a[:, 1] - HY) / HS, (a[:, 2] - HZ) / HS + .668], 1)
line = np.abs(q[:, 2] - .7185 - np.abs(q[:, 0]) * .1); w = np.clip(1 - line / .009, 0, 1) * sstep(.1, .08, np.abs(q[:, 0])) * (q[:, 1] < -.035)
a[:, 1] += w * w * .016; setco(head, a)
TK = 1.35 if CHIEF else 1
tusks = [mk('tusk', loft(tube([H(p) for p in [(.048 * s, -.09, .704), (.05 * s, -.097, .728), (.051 * s, -.096, .75)]], [.011 * TK, .008 * TK, .002], 8, up=(1, 0, 0))), 1) for s in (-1, 1)]
tusk = join(tusks, 'tusk')

# ---------- 身體：一整塊。梨形軀幹（小胸、圓肚、窄骨盆），肩膀順著斜方肌接到手臂 ----------
TOR = [(.385, .05, .05, .05, .01, 2.1), (.42, .092, .074, .082, .01, 2.2), (.47, .102, .098, .09, .004, 2.2), (.522, .104, .124, .084, -.01, 2.1), (.58, .098, .108, .078, -.014, 2.1),
       (.632, .108, .094, .084, -.02, 2.2), (.672, .106, .082, .084, -.026, 2.2), (.708, .078, .06, .07, -.032, 2.1), (.742, .052, .046, .052, -.038, 2.0), (.8, .046, .042, .046, -.04, 2.0)]
def tor_at(z):   # 軀幹在高度 z 的截面（內插），給腰帶、腰布貼著身體用
    for a, b in zip(TOR, TOR[1:]):
        if a[0] <= z <= b[0]: t = (z - a[0]) / (b[0] - a[0]); return [a[i] + (b[i] - a[i]) * t for i in range(6)]
    return list(TOR[0] if z < TOR[0][0] else TOR[-1])
J = dict(sh=(.118, -.024, .655), el=(.205, -.012, .535), wr=(.255, -.055, .42), hd=(.272, -.08, .3), hp=(.06, 0, .43), kn=(.076, -.05, .255), an=(.072, .008, .075), to=(.08, -.13, .02))
GRIP = (.262, -.078, .333)   # 右手握棒的中心
body = [mk('torso', loft([superring((0, cy, z), rx, f, b, 16, p) for z, rx, f, b, cy, p in TOR]))]
for s in (-1, 1):
    body.append(mk('delt', sphere(m((.116, -.024, .652), s), .05), 1))                                                   # 三角肌
    body.append(mk('arm', loft(tube([m(p, s) for p in [(.118, -.024, .662), (.165, -.018, .6), J['el'], (.226, -.03, .487), J['wr']]], [.046, .04, .03, .04, .024], 10))))
    body.append(mk('palm', loft(tube([m(p, s) for p in [(.255, -.055, .425), (.266, -.068, .378), (.271, -.076, .345)]], [.025, .041, .032], 10, squash=[(.62, 1), (.55, 1), (.5, 1)]))))
    if s > 0:                                                                                                           # 左手：三根手指張開、微微內彎
        for i in (-1, 0, 1): body.append(mk('finger', loft(tube([m(p, s) for p in [(.27, -.076 + i * .024, .352), (.278, -.083 + i * .03, .308), (.27, -.09 + i * .032, .272)]], [.0155, .0135, .006], 8)), 1))
        body.append(mk('thumb', loft(tube([m(p, s) for p in [(.256, -.085, .4), (.248, -.122, .368), (.248, -.132, .335)]], [.017, .0155, .007], 8)), 1))
    else:                                                                                                               # 右手：握拳，手指繞著棒子（棒子沿前後方向穿過 GRIP）
        arc = lambda y, angs, r=.027: [(s * (GRIP[0] + r * math.cos(math.radians(a))), y, GRIP[2] + r * math.sin(math.radians(a))) for a in angs]
        for i in (-1, 0, 1): body.append(mk('finger', loft(tube(arc(GRIP[1] + i * .024, (75, 10, -60, -130, -185)), [.015, .0145, .014, .012, .008], 8)), 1))
        body.append(mk('thumb', loft(tube(arc(GRIP[1] - .046, (120, 185, 250, 310), .026), [.016, .015, .013, .008], 8)), 1))
    body.append(mk('leg', loft(tube([m(p, s) for p in [(.06, 0, .445), (.068, -.032, .35), J['kn'], (.075, .004, .188), (.073, .008, .1), (.072, .01, .04)]], [.072, .064, .04, .054, .03, .03], 10))))
    body.append(mk('knee', sphere(m((.077, -.068, .258), s), .026), 1))                                                # 膝蓋骨
    body.append(mk('foot', loft(tube([m(p, s) for p in [(.072, .03, .042), (.076, -.05, .034), (.08, -.108, .025)]], [.036, .04, .032], 10, up=(0, 0, 1), squash=[(1.1, .85), (1.2, .66), (1.25, .55)]))))
    for i in (-1, 0, 1):                                                                                                # 三根腳趾
        body.append(mk('toe', loft(tube([m(p, s) for p in [(.08 + i * .024, -.105, .022), (.082 + i * .031, -.152, .017)]], [.015, .008], 8)), 1))
body = fuse(join(body, 'body'), voxel=.0055, smooth=3, factor=.5)

# ---------- 衣服：貼著身體的腰帶、前後兩片腰布、手腕綁帶 ----------
def hug(z, off): r = tor_at(z); return superring((0, r[4], z), r[1] + off, r[2] + off, r[3] + off, 16, r[5])
belt = mk('belt', loft([hug(.452, .004), hug(.46, .011), hug(.485, .011), hug(.493, .004)], cap0=False, cap1=False), 1)
flaps = []
for front in (1, -1):
    r = tor_at(.47); y0 = r[4] - r[2] - .01 if front > 0 else r[4] + r[3] + .01; y1 = -.082 if front > 0 else .052   # 上緣貼著肚子／屁股，下緣貼著大腿
    path = [(0, y0, .485), (0, y0 + (y1 - y0) * .35, .43), (0, y0 + (y1 - y0) * .8, .375), (0, y1, .325)]
    f = mk('flap', loft(tube(path, [.07, .066, .056, .03], 12, up=(0, -1, 0), squash=[(1, .12)] * 4)))
    a = co(f); low = a[:, 2] < .37; a[low, 2] += (vnoise(a[low] * [1, 0, 0], 40, front) - .5) * .05; setco(f, a); flaps.append(f)   # 破破的下襬
cloth = join(flaps, 'cloth')
wraps = join([mk('wrap', loft(tube([m(p, s) for p in [(.232, -.034, .476), (.243, -.045, .448), (.252, -.053, .426)]], [.04, .035, .03], 10), cap0=False, cap1=False), 1) for s in (-1, 1)], 'wrap')

# ---------- 酋長的裝備 ----------
GEAR = []
if CHIEF:
    hp = [q for q in prof if q[0] >= .836]; hp = [(.85, .124, .1, .118, 0, 2.5)] + [q for q in hp if q[0] > .85]
    helm = mk('helm', loft([[H(q) for q in superring((0, cy, z), rx + .012, f + .01, b + .012, 16, p)] for z, rx, f, b, cy, p in hp], cap0=False), 2)
    rimr = [H(q) for q in superring((0, 0, .852), .139, .112, .132, 20, 2.5)]
    rim = mk('rim', loft(tube(rimr + rimr[:1], [.011] * 21, 8, up=(0, 0, 1)), cap0=False, cap1=False), 1)
    guard = mk('guard', loft(tube([H(q) for q in [(0, -.116, .858), (0, -.127, .822), (0, -.139, .79)]], [.016, .014, .01], 8, up=(0, 0, 1), squash=[(1, .45)] * 3)), 1)
    helm = join([helm, rim, guard], 'helm')
    horns = join([mk('horn', loft(tube([H(q) for q in [(.1 * s, .0, .872), (.165 * s, .012, .892), (.222 * s, .008, .945), (.222 * s, -.022, 1.01), (.19 * s, -.06, 1.055)]], [.036, .034, .028, .017, .004], 10)), 1) for s in (-1, 1)], 'horn')
    def front(x, z, off=.008, back=False):
        r = tor_at(z); u = max(0, 1 - abs(x / (r[1] + off)) ** r[5]) ** (1 / r[5]); return (x, r[4] + (r[3] + off) * u if back else r[4] - (r[2] + off) * u, z)
    T = [i / 7 for i in range(8)]
    loop = [front(.088 - .178 * t, .678 - .2 * t) for t in T] + [front(-.09 + .178 * t, .478 + .2 * t, back=True) for t in T]
    strap = mk('strap', loft(tube(loop + loop[:1], [.02] * 17, 8, up=(0, 0, 1), squash=[(.3, 1)] * 17), cap0=False, cap1=False), 1)
    pad = mk('pad', sphere((.128, -.022, .672), .066), 2); a = co(pad); a[:, 2] = .672 + (a[:, 2] - .672) * .78; setco(pad, a)
    gear = join([strap, pad], 'gear')
    spikes = [mk('spike', loft(tube([(.128 + dx, -.022 + dy, .715), (.128 + dx * 1.9, -.022 + dy * 1.9, .775)], [.014, .002], 8)), 1) for dx, dy in ((0, 0), (.036, -.03), (.036, .032))]
    cordp = [front(.07 * math.sin(a), .705 - .05 * math.cos(a) ** 2, .006) for a in [i * math.pi / 12 - math.pi / 2 for i in range(13)]]
    cord = mk('cord', loft(tube(cordp, [.005] * 13, 6)), 1)
    teeth = [mk('tooth', loft(tube([(q[0], q[1] - .004, q[2]), (q[0], q[1] - .008, q[2] - .034)], [.009, .0015], 6)), 1) for q in cordp[2:-2:2]]
    bone = join(spikes + teeth + [cord], 'bone')
    for ob in (gear, bone): a = co(ob); a[:, 0] *= BK; a[:, 1] *= BK; setco(ob, a)
    GEAR = [helm, horns, gear, bone]
for ob in (body, belt, cloth, wraps): a = co(ob); a[:, 0] *= BK; a[:, 1] *= BK; setco(ob, a)
J = {k: (v[0] * BK, v[1] * BK, v[2]) for k, v in J.items()}; GRIP = (GRIP[0] * BK, GRIP[1] * BK, GRIP[2])

# ---------- 減面（body/head 各一半） ----------
if not PREVIEW:
    decimate(body, int(TRIS * (.42 if CHIEF else .5))); decimate(head, int(TRIS * (.3 if CHIEF else .36)))
    for ob, k in zip(GEAR, (.07, .05, .05, .05)): decimate(ob, int(TRIS * k))
    for ob in (tusk, belt, cloth, wraps): decimate(ob, max(120, int(TRIS * .035)))

# ---------- 上色 ----------
SK, SKL, SKD, WARM, DARK = (hexc('#4a7030'), hexc('#8aa650'), hexc('#223a18'), hexc('#b0684a'), hexc('#121a0e')) if CHIEF else (hexc('#5c8f2c'), hexc('#a2c456'), hexc('#2c4c1a'), hexc('#c07a58'), hexc('#162010'))
def skin(P, N):
    n = vnoise(P, 16); ax = np.abs(P[:, 0]); c = mixc(SK, SKD, .12 + (n - .5) * .5)
    c = mixc(c, SKD, sstep(-.2, .8, P[:, 1] * 6 + .2) * .35 + sstep(.2, 1, -N[:, 2]) * .3)                                                  # 背面、朝下的面比較深
    c = mixc(c, SKL, sstep(.2, .95, -N[:, 1]) * sstep(.7, .6, P[:, 2]) * sstep(.4, .47, P[:, 2]) * sstep(.12, .06, ax) * .65)              # 肚子、胸口比較淺
    c = mixc(c, SKL, sstep(.3, 1, N[:, 2]) * (P[:, 2] > .3) * .22)                                                                          # 朝上的面（肩膀、頭頂）帶一點亮
    c = mixc(c, SKD, sstep(.43, .33, P[:, 2]) * sstep(.2, .25, ax) * .6 + sstep(.1, .02, P[:, 2]) * .55)                                    # 手、腳往末端變深
    c = mixc(c, WARM, (sstep(.03, .0, np.hypot(ax - .205, P[:, 2] - .535)) + sstep(.035, .0, np.hypot(ax - .077, P[:, 2] - .258)) * (P[:, 1] < -.04)) * .14)   # 手肘、膝蓋帶點暖色
    c = mixc(c, SKD, sstep(.66, .78, vnoise(P, 55, 7)) * sstep(.2, .9, N[:, 2] + P[:, 1] * 3) * .55)                                         # 肩背上的深色斑點
    c = mixc(c, SKD, (sstep(.012, .004, np.hypot(P[:, 0], P[:, 2] - .5)) + sstep(.006, .002, np.abs(P[:, 2] - .612 + ax * .12)) * sstep(.085, .06, ax) * .7) * (P[:, 1] < -.05))   # 肚臍、胸線
    c = mixc(c, DARK, (sstep(.3, .285, P[:, 2]) * (P[:, 0] > .2) + (P[:, 1] < -.15) * (P[:, 2] < .04)) * .7)                                # 指甲
    return c * (.94 + vnoise(P, 70, 3)[:, None] * .12)
def face(P, N):
    q = np.stack([P[:, 0] / HS, (P[:, 1] - HY) / HS, (P[:, 2] - HZ) / HS + .668], 1); c = skin(P, N) ; ax = np.abs(q[:, 0])
    c = mixc(c, SKL, sstep(.3, 1, -N[:, 1]) * sstep(.86, .78, q[:, 2]) * (ax < .1) * .25)
    c = mixc(c, DARK, sstep(.007, .003, np.abs(q[:, 2] - .7185 - ax * .1)) * sstep(.1, .085, ax) * (q[:, 1] < -.03))        # 嘴縫
    c = mixc(c, DARK, sstep(.034, .018, np.hypot(ax - .056, q[:, 2] - .806)) * (q[:, 1] < -.05) * .75)                        # 眼窩
    c = mixc(c, WARM, sstep(.2, .9, -N[:, 1]) * sstep(.33, .15, ax) * (ax > .125) * .6); c = mixc(c, SKD, sstep(.24, .35, ax) * .6)   # 耳朵內側偏暖、耳尖變深
    c = mixc(c, WARM, sstep(.775, .745, q[:, 2]) * (q[:, 1] < -.135) * .35)                                                    # 鼻頭
    return c
flat = lambda h, v=.25, f=40: (lambda P, N: hexc(h) * (1 - v / 2 + vnoise(P, f)[:, None] * v))
BKV = np.array([BK, BK, 1.])
for ob, fn in ((body, lambda P, N: skin(P / BKV, N)), (head, face), (tusk, flat('#efe4c8', .1)), (belt, flat('#3a2414')), (cloth, flat('#4a3830' if CHIEF else '#6a4a2e', .35, 30)), (wraps, flat('#7a5636', .3, 90))): paint(ob, fn)
if CHIEF:
    for ob, fn in zip(GEAR, (flat('#8a8a96', .3, 60), flat('#e6dcc0', .22, 50), flat('#4a2c18', .35, 60), flat('#ece2c6', .15))): paint(ob, fn)
ALL = [body, head, tusk, belt, cloth, wraps] + GEAR
bake_ao(ALL, strength=.9)
EYE = [H((.056 * s, -.08, .806)) for s in (1, -1)]; ER = .03 * HS

if PREVIEW:
    for s, e0 in zip((1, -1), EYE):   # 預覽用的眼睛（遊戲裡是另外加的發光眼球）
        bpy.ops.mesh.primitive_uv_sphere_add(radius=ER, location=e0); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#ffd23a'), (len(P), 1)) * (1 - .9 * (np.hypot(P[:, 0] - e0[0] * .93, P[:, 2] - e0[2] + .004)[:, None] < .01) * (P[:, 1:2] < e0[1] - .02))); e['rough'] = .15
    preview(sys.argv[2], look=(0, 0, .5)); preview(sys.argv[2] + '_f', views=((0, -1.0, .82), (.7, -.7, .82)), look=(0, HY, .81)); sys.exit()

# ---------- 骨架、權重、輸出 ----------
G = lambda p: [p[0], p[2], -p[1]]; mg = lambda p, s: [p[0] * s, p[1], p[2]]; Jg = {k: G(v) for k, v in J.items()}
B = [['hips', None, [0, .46, 0]], ['spine', 'hips', [0, .55, .005]], ['chest', 'spine', [0, .645, .015]], ['head', 'chest', [0, .775, .038]]]
for k, s in (('L', 1), ('R', -1)): B += [['arm' + k, 'chest', mg(Jg['sh'], s)], ['fore' + k, 'arm' + k, mg(Jg['el'], s)], ['hand' + k, 'fore' + k, mg(Jg['wr'], s)]]
for k, s in (('L', 1), ('R', -1)): B += [['leg' + k, 'hips', mg(Jg['hp'], s)], ['shin' + k, 'leg' + k, mg(Jg['kn'], s)], ['foot' + k, 'shin' + k, mg(Jg['an'], s)]]
ix = {b[0]: i for i, b in enumerate(B)}
SEG = [(ix['hips'], [0, .41, 0], [0, .5, 0], .085 * BK, 0), (ix['spine'], [0, .5, 0], [0, .6, .01], .09 * BK, 0), (ix['chest'], [0, .6, .01], [0, .74, .03], .075 * BK, 0), (ix['head'], [0, .79, .04], [0, .95, .04], .05, 0)]
for k, s in (('L', 1), ('R', -1)):
    SEG += [(ix['arm' + k], mg(Jg['sh'], s), mg(Jg['el'], s), .03, s), (ix['fore' + k], mg(Jg['el'], s), mg(Jg['wr'], s), .025, s), (ix['hand' + k], mg(Jg['wr'], s), mg(Jg['hd'], s), .03, s),
            (ix['leg' + k], mg(Jg['hp'], s), mg(Jg['kn'], s), .04, s), (ix['shin' + k], mg(Jg['kn'], s), mg(Jg['an'], s), .03, s), (ix['foot' + k], mg(Jg['an'], s), mg(Jg['to'], s), .03, s)]
allw = lambda P: seg_w(P, SEG)
one = lambda b: (lambda P: [(ix[b], np.ones(len(P)))])
hipw = lambda P: seg_w(P, [g for g in SEG if g[0] in (ix['hips'], ix['legL'], ix['legR'])], .05)
meta = dict(grip=[a - b for a, b in zip(G((-GRIP[0], GRIP[1], GRIP[2])), mg(Jg['wr'], -1))], HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=dict(head=B[3][2], **{k + 'L': v for k, v in Jg.items()}), eyes=[G(e) for e in EYE], eyeR=ER)
EX = [(GEAR[0], 'steel', one('head')), (GEAR[1], 'bone', one('head')), (GEAR[2], 'leather', allw), (GEAR[3], 'bone', one('chest'))] if CHIEF else []
n = export_sck(sys.argv[1], 'goblinChief' if CHIEF else 'goblin', B, EX + [(body, 'skin', allw), (head, 'skin', one('head')), (tusk, 'bone', one('head')), (belt, 'leather', one('hips')), (cloth, 'cloth', hipw), (wraps, 'leather', allw)], meta)
print('tris', n)
