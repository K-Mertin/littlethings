"""冰霜巨人（Blender 版）。桶狀的大身體、粗手臂、小腦袋厚眉骨、冰柱鬍子、白毛披肩＋毛裙＋毛靴、鐵護腕。
  python3 giant.py preview <輸出檔名前綴>
  python3 giant.py <輸出.bin> [面數]              冰棒是遊戲載入時另外加的"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from biped import biped, G

reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 18000
K = biped(dict(S=1.04, hipY=.46, chestY=.7, neckY=.82, shX=.21, shY=.76, elbow=[.3, .56, .02], wrist=[.33, .38, .07], hipX=.1, knee=[.11, .24, .04], ankle=[.11, .06, -.01], toe=[.12, .02, .12], R=dict(torso=.14, arm=.06, leg=.07, hand=.05)))
J = K['J']; mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
Js = lambda k, s: J[k + ('L' if s > 0 else 'R')]
add = lambda a, b: (a[0] + b[0], a[1] + b[1], a[2] + b[2])
lerp = lambda p, q, t: tuple(p[k] + (q[k] - p[k]) * t for k in range(3))
def squash(ob, c, sx=1, sy=1, sz=1): a = co(ob); a[:] = np.array(c) + (a - np.array(c)) * [sx, sy, sz]; setco(ob, a); return ob
tuft = lambda a, b, r, n=8: mk('tuft', loft(tube([a, lerp(a, b, .5), b], [r, r * .72, .003], n)), 1)
HC = (0, -.042, .938)

# ---------- 身體（皮膚，一整塊） ----------
body = [mk('torso', loft([superring((0, cy, z), rx, f, b, 18, 2.3) for z, rx, f, b, cy in [(.4, .07, .06, .06, 0), (.45, .15, .11, .11, 0), (.52, .165, .132, .118, -.005), (.6, .172, .138, .12, -.008), (.68, .198, .14, .13, -.008), (.75, .212, .14, .14, -.004), (.8, .19, .12, .13, 0), (.845, .1, .085, .095, -.012), (.9, .07, .07, .07, -.03)]]))]
body.append(mk('head', loft([superring((0, HC[1] + cy, HC[2] + dz), rx, f, b, 16, p) for dz, rx, f, b, cy, p in [(-.098, .05, .056, .04, -.028, 2.8), (-.07, .08, .08, .07, -.02, 2.8), (-.03, .087, .09, .085, -.006, 2.5), (.01, .088, .092, .09, 0, 2.3), (.05, .08, .084, .086, 0, 2.2), (.078, .055, .06, .064, 0, 2.1), (.093, .025, .03, .03, 0, 2.0)]])))
body.append(mk('brow', loft(tube([(-.078, HC[1] - .07, HC[2] + .028), (-.04, HC[1] - .094, HC[2] + .03), (0, HC[1] - .1, HC[2] + .024), (.04, HC[1] - .094, HC[2] + .03), (.078, HC[1] - .07, HC[2] + .028)], [.014, .022, .02, .022, .014], 10, up=(0, 0, 1)))))
body.append(mk('nose', loft(tube([(0, HC[1] - .092, HC[2] + .016), (0, HC[1] - .118, HC[2] - .012), (0, HC[1] - .12, HC[2] - .034)], [.018, .026, .024], 10, up=(0, 0, 1), squash=[(1.15, 1)] * 3))))
body.append(mk('lip', loft(tube([(-.05, HC[1] - .07, HC[2] - .066), (0, HC[1] - .094, HC[2] - .07), (.05, HC[1] - .07, HC[2] - .066)], [.012, .018, .012], 8, up=(0, 0, 1))), 1))
GRIP = None
for s in (-1, 1):
    sh, el, wr, hd, hp, kn, an, to = (Js(k, s) for k in ('sh', 'el', 'wr', 'hd', 'hp', 'kn', 'an', 'to'))
    body.append(mk('ear', loft(tube([(.078 * s, HC[1] + .01, HC[2] + .0), (.108 * s, HC[1] + .03, HC[2] + .02), (.124 * s, HC[1] + .045, HC[2] + .045)], [.022, .02, .004], 8, up=(0, 0, 1), squash=[(.4, 1)] * 3)), 1))
    body.append(squash(mk('pec', sphere((.09 * s, -.092, .752), .08), 1), (.09 * s, -.092, .752), sy=.6))
    body.append(mk('delt', sphere(add(sh, (.005 * s, 0, .0)), .09), 1))
    body.append(mk('arm', loft(tube([sh, lerp(sh, el, .5), el, lerp(el, wr, .35), wr], [.08, .082, .062, .072, .052], 12))))
    if s > 0:   # 左手：張開的大手
        body.append(mk('palm', loft(tube([wr, add(wr, (.008, -.016, -.05)), add(wr, (.012, -.024, -.085))], [.05, .062, .05], 10, squash=[(.62, 1)] * 3))))
        for i in (-1.5, -.5, .5, 1.5): body.append(mk('finger', loft(tube([add(wr, p) for p in [(.012, -.026 + i * .027, -.08), (.022, -.036 + i * .034, -.135), (.012, -.05 + i * .036, -.178)]], [.021, .019, .011], 8)), 1))
        body.append(mk('thumb', loft(tube([add(wr, p) for p in [(-.006, -.05, -.03), (-.022, -.098, -.062), (-.02, -.112, -.1)]], [.023, .02, .01], 8)), 1))
    else:       # 右手：握拳，手指繞著往前伸的冰棒
        GRIP = add(wr, (0, -.02, -.07)); body.append(mk('palm', loft(tube([wr, add(wr, (.004, -.012, -.035)), add(GRIP, (-.01, 0, .03))], [.05, .058, .046], 10))))
        arc = lambda y, angs, r=.05: [(GRIP[0] - r * math.cos(math.radians(a)), y, GRIP[2] + r * math.sin(math.radians(a))) for a in angs]
        for i in (-1.5, -.5, .5, 1.5): body.append(mk('finger', loft(tube(arc(GRIP[1] + i * .03, (75, 10, -60, -130, -185)), [.022, .021, .02, .018, .012], 8)), 1))
        body.append(mk('thumb', loft(tube(arc(GRIP[1] - .075, (120, 185, 250, 310), .048), [.023, .021, .019, .012], 8)), 1))
    body.append(mk('leg', loft(tube([add(hp, (0, 0, .03)), lerp(hp, kn, .45), kn, lerp(kn, an, .45), an], [.092, .098, .068, .076, .056], 12))))
    body.append(mk('foot', loft(tube([(an[0], .04, .05), (an[0], -.05, .045), (to[0], -.125, .034)], [.055, .062, .05], 10, up=(0, 0, 1), squash=[(1.1, .78)] * 3))))
    for i in (-1, 0, 1): body.append(mk('toe', sphere((to[0] + i * .034, -.15, .026), .024), 1))
body = fuse(join(body, 'skin'), voxel=.0075, smooth=3, factor=.5)
EZ = HC[2] + .008
for s in (-1, 1): bump(body, (.037 * s, HC[1] - .1, EZ), .03, (0, .02, 0))
a = co(body); w = np.clip(1 - np.abs(a[:, 2] - (HC[2] - .058)) / .007, 0, 1) * (np.abs(a[:, 0]) < .045) * (a[:, 1] < HC[1] - .05); a[:, 1] += w * w * .01; setco(body, a)   # 嘴縫

# ---------- 白毛：披肩、毛裙、毛靴（一撮一撮的毛融成一圈） ----------
ring = lambda z, rx, ry, n=20, cy=0.: superring((0, cy, z), rx, ry, ry, n, 2.2)
mant = [mk('mantle', loft([ring(.86, .12, .1), ring(.85, .2, .135), ring(.8, .265, .165), ring(.755, .262, .168), ring(.745, .19, .13)]))]
for k in range(18):
    t = k / 18 * 2 * math.pi + .1; mant.append(tuft((math.sin(t) * .235, -math.cos(t) * .145, .775), (math.sin(t) * .285, -math.cos(t) * .185, .665 + .02 * math.sin(k * 2.3)), .05))
mant = fuse(join(mant, 'mantle'), voxel=.009, smooth=2, factor=.5)
kilt = [mk('kilt', loft([ring(.565, .15, .115), ring(.55, .21, .16), ring(.44, .228, .172), ring(.36, .225, .17), ring(.35, .12, .09)]))]
for k in range(16):
    t = k / 16 * 2 * math.pi; kilt.append(tuft((math.sin(t) * .2, -math.cos(t) * .15, .4), (math.sin(t) * .235, -math.cos(t) * .18, .27 + .025 * math.sin(k * 3.1)), .05))
kilt = fuse(join(kilt, 'kiltfur'), voxel=.009, smooth=2, factor=.5)
boots = []
for s in (-1, 1):
    an = Js('an', s); boots.append(mk('boot', loft(tube([(an[0], .012, .175), (an[0], .012, .1), (an[0], .0, .03)], [.1, .108, .1], 12))))
    for k in range(9): t = k / 9 * 2 * math.pi; boots.append(tuft((an[0] + math.sin(t) * .075, .012 - math.cos(t) * .075, .16), (an[0] + math.sin(t) * .125, .012 - math.cos(t) * .125, .2 + .012 * math.sin(k * 2.9)), .034))
boots = fuse(join(boots, 'boots'), voxel=.009, smooth=2, factor=.5)
for ob in (mant, kilt, boots): push(ob, lambda P: (vnoise(P * [1, 1, .35], 70) - .5) * .012)

# ---------- 冰：冰柱鬍子、後腦的冰鬃、冰眉 ----------
ice = []
for i in range(7):
    k = abs(i - 3); x = (i - 3) * .024; ice.append(tuft((x, HC[1] - .088 + k * .012, HC[2] - .082 + k * .006), (x * 1.25, HC[1] - .16 + k * .014, HC[2] - .225 + k * .032), .026))
for k in range(9):
    t = math.radians(-100 + k * 25); ice.append(tuft((math.sin(t) * .06, HC[1] + .03 + math.cos(t) * .05, HC[2] + .06), (math.sin(t) * .11, HC[1] + .09 + math.cos(t) * .09, HC[2] - .07 + .02 * math.sin(k * 2.1)), .034))
ice.append(tuft((0, HC[1], HC[2] + .08), (0, HC[1] + .08, HC[2] + .13), .034)); ice.append(tuft((.035, HC[1], HC[2] + .075), (.06, HC[1] + .07, HC[2] + .11), .028)); ice.append(tuft((-.035, HC[1], HC[2] + .075), (-.06, HC[1] + .07, HC[2] + .11), .028))
ice = fuse(join(ice, 'ice'), voxel=.006, smooth=1, factor=.5)

# ---------- 鐵：護腕、腰帶 ----------
iron = [mk('belt', ringtube(ring(.558, .214, .164, 28), .015), 1)]
for s in (-1, 1): el, wr = Js('el', s), Js('wr', s); iron.append(mk('cuff', loft(tube([lerp(el, wr, .62), lerp(el, wr, .94)], [.068, .062], 12)), 1))
iron = join(iron, 'iron')

if not PREVIEW:
    for ob, k in ((body, .48), (mant, .14), (kilt, .12), (boots, .09), (ice, .1), (iron, .04)): decimate(ob, int(TRIS * k))

# ---------- 上色 ----------
SK, SD, SL, FUR, FD, ICE, ICED, IRON, DK = (hexc(h) for h in ('#93c2e6', '#4f7ea8', '#c4e2f6', '#eef3f8', '#9fb2c6', '#dcf6ff', '#62b4e8', '#7c8898', '#1c2c44'))
def skin(P, N):
    ax = np.abs(P[:, 0]); c = mixc(SK, SD, .18 + (vnoise(P, 12) - .5) * .6 + sstep(.1, 1, -N[:, 2]) * .4 + sstep(-.02, .12, P[:, 1]) * .2)
    c = mixc(c, SL, sstep(.3, 1, -N[:, 1]) * sstep(.5, .6, P[:, 2]) * sstep(.86, .8, P[:, 2]) * sstep(.16, .08, ax) * .45 + sstep(.4, 1, N[:, 2]) * .2)
    c = mixc(c, SD, sstep(.36, .3, P[:, 2]) * sstep(.3, .34, ax) * .5)                                                          # 手往指尖變深
    c = mixc(c, DK, np.clip(1 - np.abs(P[:, 2] - (HC[2] - .058)) / .006, 0, 1) * (ax < .045) * (P[:, 1] < HC[1] - .05) * .9)    # 嘴縫
    c = mixc(c, DK, sstep(.03, .016, np.hypot(ax - .037, P[:, 2] - EZ)) * (P[:, 1] < HC[1] - .06) * .7)                           # 眼窩
    return c * (.94 + vnoise(P, 70, 3)[:, None] * .12)
furc = lambda P, N: mixc(FUR, FD, np.clip(vnoise(P * [1, 1, .35], 60) * .9 - .25 + sstep(0, 1, -N[:, 2]) * .45, 0, 1))
icec = lambda P, N: mixc(ICE, ICED, np.clip((HC[2] - .02 - P[:, 2]) / .16, 0, 1) * .7 + vnoise(P, 40) * .2)
for ob, fn in ((body, skin), (mant, furc), (kilt, furc), (boots, furc), (ice, icec), (iron, lambda P, N: IRON * (.8 + vnoise(P, 50)[:, None] * .3))): paint(ob, fn)
ALL = [body, mant, kilt, boots, ice, iron]
bake_ao(ALL, strength=.85)
EYE = [(.037 * s, HC[1] - .083, EZ) for s in (1, -1)]; ER = .017

if PREVIEW:
    for e0 in EYE:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=ER, location=e0); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#9fe8ff'), (len(P), 1))); e['rough'] = .15
    preview(sys.argv[2], look=(0, 0, .55)); preview(sys.argv[2] + '_f', views=((0, -1.1, .93), (.75, -.75, .93)), look=(0, 0, .86)); sys.exit()

one, allw, hipw = K['one'], K['allw'], K['hipw']
bodyw = lambda P: pick((P[:, 1] > .872) & (np.abs(P[:, 0]) < .14), one('head')(P), allw(P))
wr = K['Jg']['wrR']; g = G(GRIP)
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=K['Jg'], eyes=[G(e) for e in EYE], eyeR=ER, grip=[g[0] - wr[0], g[1] - wr[1], g[2] - wr[2]])
parts = [(body, 'skin', bodyw), (mant, 'cloth', allw), (kilt, 'cloth', hipw), (boots, 'cloth', allw), (ice, 'ice', one('head')), (iron, 'metal', lambda P: pick(np.abs(P[:, 0]) < .26, hipw(P), allw(P)))]   # 腰帶跟著屁股，護腕跟著手
print('tris', export_sck(sys.argv[1], 'giant', K['B'], parts, meta))
