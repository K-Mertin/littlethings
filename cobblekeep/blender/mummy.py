"""木乃伊王（Blender 版）。乾瘦的繃帶身體、金藍條紋的法老頭巾和眼鏡蛇額飾、寬項圈、百褶短裙。
  python3 mummy.py preview <輸出檔名前綴>
  python3 mummy.py <輸出.bin> [面數]              金權杖是遊戲載入時另外加的"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from biped import biped, G

reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 16000
K = biped(dict(hipY=.5, chestY=.72, neckY=.84, shX=.15, shY=.78, elbow=[.22, .62, .03], wrist=[.25, .48, .08], hipX=.07, knee=[.08, .27, .03], ankle=[.08, .07, -.01], toe=[.085, .02, .1]))
J = K['J']; mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
Js = lambda k, s: J[k + ('L' if s > 0 else 'R')]
add = lambda a, b: (a[0] + b[0], a[1] + b[1], a[2] + b[2])
HC = (0, -.018, .93)

# ---------- 繃帶身體：瘦、肩寬腰細，頭是顴骨突出的骷髏臉 ----------
body = [mk('torso', loft([superring((0, cy, z), rx, f, b, 16, 2.2) for z, rx, f, b, cy in [(.42, .05, .045, .045, 0), (.46, .098, .074, .074, 0), (.52, .1, .072, .075, 0), (.6, .084, .064, .066, .004), (.7, .118, .084, .08, .006), (.775, .128, .084, .086, .004), (.815, .07, .055, .06, -.004), (.88, .04, .04, .04, -.012)]]))]
body.append(mk('head', loft([superring((0, HC[1] + cy, HC[2] + dz), rx, f, b, 16, 2.2) for dz, rx, f, b, cy in [(-.088, .028, .03, .028, -.05), (-.062, .05, .05, .05, -.034), (-.032, .068, .07, .07, -.014), (0, .08, .086, .086, 0), (.04, .08, .086, .086, 0), (.075, .06, .066, .07, 0), (.094, .03, .03, .035, 0)]])))
for s in (-1, 1):
    sh, el, wr, hd, hp, kn, an, to = (Js(k, s) for k in ('sh', 'el', 'wr', 'hd', 'hp', 'kn', 'an', 'to'))
    body.append(mk('delt', sphere(sh, .046), 1))
    body.append(mk('arm', loft(tube([sh, el, wr], [.045, .037, .03], 10))))
    body.append(mk('cheek', sphere((.05 * s, HC[1] - .058, HC[2] - .028), .024), 1))
    if s > 0:   # 左手：張開的爪子
        body.append(mk('palm', loft(tube([wr, add(wr, (.006, -.016, -.04)), add(wr, (.01, -.024, -.066))], [.024, .034, .028], 10, squash=[(.6, 1)] * 3))))
        for i in (-1, 0, 1): body.append(mk('finger', loft(tube([add(wr, p) for p in [(.01, -.024 + i * .02, -.062), (.018, -.034 + i * .028, -.105), (.008, -.046 + i * .03, -.14)]], [.012, .0105, .005], 8)), 1))
        body.append(mk('thumb', loft(tube([add(wr, p) for p in [(-.004, -.03, -.03), (-.016, -.064, -.056), (-.014, -.076, -.086)]], [.013, .011, .005], 8)), 1))
    else:       # 右手：握著直立的權杖
        W = add(wr, (0, -.02, -.04)); body.append(mk('palm', sphere(add(W, (-.004, .018, .004)), .029), 1))
        arc = lambda z, angs, r=.023: [(W[0] + r * math.sin(math.radians(a)), W[1] + r * math.cos(math.radians(a)), W[2] + z) for a in angs]
        for i in (-1, 0, 1): body.append(mk('finger', loft(tube(arc(i * .018, (-70, -125, -180, -235, -290)), [.012, .0115, .011, .01, .007], 8)), 1))
        body.append(mk('thumb', loft(tube(arc(.032, (70, 130, 190, 240), .022), [.012, .011, .01, .006], 8)), 1))
    body.append(mk('leg', loft(tube([add(hp, (0, 0, .03)), hp, kn, add(an, (0, 0, .03)), an], [.05, .054, .038, .03, .03], 10))))
    body.append(mk('knee', sphere(add(kn, (0, -.02, .004)), .026), 1))
    body.append(mk('foot', loft(tube([(an[0], .035, .04), (an[0], -.04, .034), (to[0], -.105, .024), (to[0], -.128, .018)], [.036, .042, .036, .014], 10, up=(0, 0, 1), squash=[(1.1, .8)] * 4))))
body = fuse(join(body, 'wraps'), voxel=.0055, smooth=3, factor=.5)
EZ = HC[2] + .005
a = co(body); w = np.clip(1 - np.abs(a[:, 2] - EZ) / .017, 0, 1) * (a[:, 1] < -.05) * (np.abs(a[:, 0]) < .068); a[:, 1] += np.minimum(w * 1.6, 1) * .016; setco(body, a)   # 眼睛那一道凹槽
band = lambda P: np.sin((P[:, 2] + P[:, 0] * .35 - P[:, 1] * .2) * 150)
push(body, lambda P: band(P) * .0015 + (vnoise(P, 60) - .5) * .003)                                            # 一圈圈的繃帶
strips = []
for x, z, y, l, s in ((.245, .55, -.065, .13, 1), (-.21, .6, -.05, .11, -1), (.095, .44, -.075, .15, 1), (-.085, .42, .07, .13, -1), (.0, .8, .07, .2, 1)):   # 鬆脫垂下來的繃帶
    strips.append(mk('strip', loft(tube([(x + math.sin(k * 1.9) * .012 * s, y + math.cos(k * 1.3) * .006, z - l * k / 4) for k in range(5)], [.013] * 4 + [.008], 8, up=(0, -1, 0), squash=[(1, .16)] * 5)), 1))
strips = join(strips, 'strips')

# ---------- 法老頭巾：從頭頂往兩側張開到肩膀，正面開口露出臉；兩條垂片搭在胸前 ----------
HI = TRIS > 9000; PER = 3 if HI else 2; NS = 13; NC = 25 if HI else 15
prof = lambda z: (np.interp(-z, [-1.032, -1.022, -1.0, -.96, -.9, -.84, -.8], [.012, .055, .086, .106, .126, .15, .158]), np.interp(-z, [-1.032, -1.0, -.96, -.9, -.8], [.012, .098, .104, .096, .088]))
grid = []; ZS = np.linspace(1.032, .8, NS * PER + 1)
for z in ZS:
    rx, ry = prof(z); pmax = math.radians(float(np.interp(z, [.965, .995], [112, 180])))
    grid.append([(-math.sin(t) * rx, HC[1] + .008 + math.cos(t) * ry, z) for t in np.linspace(-pmax, pmax, NC)])   # t=0 是後腦勺，兩端在臉的兩側
nemes = sheet(grid, .009, 'nemes'); NROW = len(ZS)
lap = [mk('lappet', loft(tube([(.088 * s, -.062, .875), (.09 * s, -.082, .82), (.085 * s, -.09, .76), (.08 * s, -.092, .705)], [.03, .034, .032, .026], 10, up=(0, -1, 0), squash=[(1, .3)] * 4))) for s in (-1, 1)]
cobra = mk('cobra', loft(tube([(0, -.092, .982), (0, -.118, 1.0), (0, -.124, 1.028), (0, -.112, 1.05), (0, -.128, 1.058)], [.012, .013, .022, .016, .006], 8, up=(0, -1, 0), squash=[(1, .6), (1, .6), (1.3, .45), (1, .6), (1, .6)])), 1)
gold = join(lap + [cobra], 'lappets')

# ---------- 寬項圈、百褶裙、金腰帶和前垂片 ----------
collar = mk('collar', loft([superring((0, .0, z), rx, rx * .74, rx * .7, 24, 2.1) for z, rx in [(.848, .06), (.84, .092), (.82, .13), (.79, .166), (.778, .17), (.784, .1)]]), 1)
NK = 40
def kring(z, r, amp):
    return [(math.sin(t) * (r + amp * math.sin(t * 16)), -math.cos(t) * (r + amp * math.sin(t * 16)) * .76, z) for t in np.linspace(0, 2 * math.pi, NK, endpoint=False)]
kilt = mk('kilt', loft([kring(.57, .09, 0), kring(.55, .112, .002), kring(.48, .12, .005), kring(.41, .128, .007), kring(.375, .131, .008), kring(.38, .09, 0)]), 1)
belt = [mk('belt', ringtube(kring(.552, .116, 0)[::2], .012), 1), mk('apron', loft(tube([(0, -.094, .55), (0, -.104, .47), (0, -.108, .385), (0, -.106, .34)], [.03, .036, .042, .012], 10, up=(0, -1, 0), squash=[(1, .16)] * 4)))]
belt = join(belt, 'belt')

if not PREVIEW:
    for ob, k in ((body, .52), (strips, .03), (gold, .05), (collar, .05), (kilt, .09), (belt, .05)): decimate(ob, int(TRIS * k))

# ---------- 上色 ----------
BD, DIRT, GOLD, LAPIS, DK, LINEN = (hexc(h) for h in ('#dcd2b2', '#7a6a4a', '#f2c14e', '#2b4fb8', '#120a06', '#efe6cc'))
def wrapc(P, N):
    c = BD * (.74 + (band(P) * .5 + .5) * .24 + vnoise(P, 20) * .14)[:, None]
    c = mixc(c, DIRT, np.clip((vnoise(P, 6, 2) - .45) * 2, 0, 1) * .5 + (P[:, 2] < .12) * .25 + sstep(.2, 1, -N[:, 2]) * .25)
    c = mixc(c, DK, (np.abs(P[:, 2] - EZ) < .015) * (P[:, 1] < -.06) * (np.abs(P[:, 0]) < .066) * 1.)                    # 眼縫裡是黑的
    return c
def nemesc(P, N):   # 條紋照格子的列數上色，才不會糊掉
    row = np.clip(np.round((1.032 - P[:, 2]) / (1.032 - .8) * (NROW - 1)), 0, NROW - 1).astype(int); c = np.where(((row // PER) % 2 == 0)[:, None], GOLD, LAPIS)
    return c * (.9 + vnoise(P, 50)[:, None] * .2)
def collarc(P, N): r = np.hypot(P[:, 0], P[:, 1] / .72); return np.where(((r > .15) | (np.abs(r - .112) < .012))[:, None], LAPIS, GOLD) * (.9 + vnoise(P, 50)[:, None] * .2)
def lapc(P, N): return np.where(((np.floor(P[:, 2] * 46) % 2 == 0) & (P[:, 2] < .9))[:, None], LAPIS, GOLD) * (.9 + vnoise(P, 50)[:, None] * .2)
def beltc(P, N): return np.where(((P[:, 2] < .52) & (np.floor(P[:, 2] * 40) % 2 == 0))[:, None], LAPIS, GOLD) * (.9 + vnoise(P, 50)[:, None] * .2)
kiltc = lambda P, N: LINEN * (.78 + vnoise(P * [1, 1, .2], 90)[:, None] * .2 + (np.sin(np.arctan2(P[:, 0], -P[:, 1] / .76) * 16) * .5 + .5)[:, None] * .14)
for ob, fn in ((body, wrapc), (strips, lambda P, N: BD * (.7 + vnoise(P, 40)[:, None] * .3)), (nemes, nemesc), (gold, lapc), (collar, collarc), (kilt, kiltc), (belt, beltc)): paint(ob, fn)
ALL = [body, strips, nemes, gold, collar, kilt, belt]
bake_ao(ALL, strength=.8)
EYE = [(.032 * s, HC[1] - .068, EZ) for s in (1, -1)]; ER = .0165

if PREVIEW:
    for e0 in EYE:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=ER, location=e0); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#b8ff6a'), (len(P), 1))); e['rough'] = .15
    preview(sys.argv[2], look=(0, 0, .55)); preview(sys.argv[2] + '_f', views=((0, -1.0, .93), (.7, -.7, .93)), look=(0, 0, .88)); sys.exit()

one, allw, hipw = K['one'], K['allw'], K['hipw']
bodyw = lambda P: pick(P[:, 1] > .862, one('head')(P), allw(P))
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=K['Jg'], eyes=[G(e) for e in EYE], eyeR=ER)
parts = [(body, 'cloth', bodyw), (strips, 'cloth', allw), (nemes, 'gold', one('head')), (gold, 'gold', one('head')), (collar, 'gold', one('chest')), (kilt, 'cloth', hipw), (belt, 'gold', hipw)]
print('tris', export_sck(sys.argv[1], 'mummy', K['B'], parts, meta))
