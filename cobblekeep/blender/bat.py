"""蝙蝠與蝙蝠女王（Blender 版）。毛茸茸的圓身體、大耳朵、一撮一撮的毛、撐在指骨上的皮膜翅膀。
  python3 bat.py preview <輸出檔名前綴> [queen]
  python3 bat.py <輸出.bin> [面數] [queen]       加 queen ＝ 蝙蝠女王（酒紅色、一圈大鬃毛、金皇冠）"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

QUEEN = 'queen' in sys.argv; sys.argv = [a for a in sys.argv if a != 'queen']
reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 8000
mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
m = lambda p, s: (p[0] * s, p[1], p[2])
HC, HR = (0, -.035, .278), .084                     # 頭中心、半徑
cone2 = lambda a, b, r, n=8: mk('tuft', loft(tube([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), b], [r, r * .7, .002], n)), 1)

# ---------- 身體和頭：融成一塊 ----------
prof = [(.05, .03), (.075, .06), (.11, .08), (.15, .087), (.19, .08), (.22, .064), (.25, .04)]
body = [mk('body', loft([superring((0, 0, z), r, r * .9, r * .86, 16, 2.1) for z, r in prof]))]
hd = mk('head', sphere(HC, HR), 2); a = co(hd); a[:, 2] = HC[2] + (a[:, 2] - HC[2]) * .93; setco(hd, a); body.append(hd)
body.append(mk('snout', sphere((0, -.104, .256), .038), 1))
body.append(mk('leaf', loft(tube([(0, -.136, .262), (0, -.146, .284), (0, -.136, .304)], [.012, .012, .003], 8, up=(0, -1, 0), squash=[(1, .5)] * 3)), 1))     # 鼻葉
for s in (-1, 1):
    body.append(mk('ear', loft(tube([(.04 * s, -.03, .318), (.078 * s, -.022, .385), (.118 * s, -.006, .445), (.14 * s, .004, .485)], [.03, .048, .03, .003], 10, up=(0, -1, 0), squash=[(1, .36)] * 4))))
    body.append(mk('brow', loft(tube([(.012 * s, -.118, .312), (.034 * s, -.114, .308), (.058 * s, -.098, .3)], [.008, .0105, .007], 8, up=(0, 0, 1))), 1))
    body.append(cone2((.068 * s, -.06, .258), (.122 * s, -.056, .236), .024)); body.append(cone2((.062 * s, -.052, .238), (.104 * s, -.05, .2), .02))   # 臉頰的毛
    body.append(mk('leg', loft(tube([(.035 * s, .01, .08), (.044 * s, .022, .04), (.05 * s, .03, .008)], [.022, .017, .012], 8)), 1))
    for dx in (-.011, .011): body.append(cone2(((.05 + dx) * s, .03, .012), ((.05 + dx) * s, .004, -.022), .0065, 6))
body.append(cone2((0, -.03, .35), (0, -.07, .392), .02)); body.append(cone2((.018, -.025, .35), (.03, -.05, .385), .015)); body.append(cone2((-.018, -.025, .35), (-.03, -.05, .385), .015))   # 頭頂一撮毛
N1 = 14 if QUEEN else 11
for k in range(N1):                                                                      # 脖子一圈毛
    t = k / N1 * 2 * math.pi + .2; r0, r1, z1 = (.07, .135, .15) if QUEEN else (.06, .108, .165)
    body.append(cone2((math.sin(t) * r0, -math.cos(t) * r0 * .9, .225), (math.sin(t) * r1, -math.cos(t) * r1 * .9, z1 + .012 * math.sin(k * 2.4)), .03 if QUEEN else .026))
if QUEEN:
    for k in range(10): t = k / 10 * 2 * math.pi; body.append(cone2((math.sin(t) * .06, -math.cos(t) * .054, .19), (math.sin(t) * .12, -math.cos(t) * .1, .105 + .01 * math.sin(k * 3.1)), .028))   # 第二圈鬃毛
body = fuse(join(body, 'body'), voxel=.0038, smooth=2, factor=.5)
for s in (-1, 1):
    bump(body, (.034 * s, -.125, .29), .026, (0, .017, 0))                              # 眼窩
    bump(body, (.082 * s, -.05, .395), .038, (0, .012, 0))                                # 耳朵凹進去
a = co(body); w = np.clip(1 - np.abs(a[:, 2] - .236 + np.abs(a[:, 0]) * .25) / .006, 0, 1) * (np.abs(a[:, 0]) < .03) * (a[:, 1] < -.1); a[:, 1] += w * w * .008; setco(body, a)   # 嘴縫

# ---------- 翅膀：手臂＋四根指骨撐著皮膜，後緣是一段一段的弧形 ----------
arch = lambda x: .03 + .35 * (abs(x) - .07) ** 2
A = lambda x, z: (x, arch(x), z)
SH, EL, WR, ROOT = A(.07, .21), A(.2, .26), A(.32, .28), A(.06, .075)
TIPS = [A(.56, .37), A(.62, .2), A(.52, .05), A(.34, -.02)]
V, F = [], []
def patch(fn, nu=7, nv=7):
    o = len(V)
    for i in range(nu + 1):
        for j in range(nv + 1): x, _, z = fn(i / nu, j / nv); V.append(A(x, z))
    for i in range(nu):
        for j in range(nv): a0 = o + i * (nv + 1) + j; F.append((a0, a0 + 1, a0 + nv + 2, a0 + nv + 1))
lerp = lambda p, q, t: tuple(p[k] + (q[k] - p[k]) * t for k in range(3))
for ta, tb in zip(TIPS, TIPS[1:]):                                                       # 指骨之間的扇形
    patch(lambda u, v, ta=ta, tb=tb: lerp(WR, lerp(ta, tb, v), u * (1 - .2 * math.sin(math.pi * v) * u)))
patch(lambda u, v: lerp(lerp(SH, WR, u), lerp(ROOT, TIPS[3], u), v * (1 - .16 * math.sin(math.pi * u))))   # 手臂到身體之間
half = make('membrane', V, F, 1); mod = half.modifiers.new('s', 'SOLIDIFY'); mod.thickness = .007; mod.offset = 0
bpy.context.view_layer.objects.active = half; half.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
a = co(half); me2 = bpy.data.meshes.new('m2'); me2.from_pydata([tuple(p * [-1, 1, 1]) for p in a], [], [tuple(reversed(p.vertices)) for p in half.data.polygons]); other = bpy.data.objects.new('m2', me2); bpy.context.scene.collection.objects.link(other)
memb = join([half, other], 'membrane'); memb.data.polygons.foreach_set('use_smooth', [True] * len(memb.data.polygons))
bones = []
for s in (-1, 1):
    bones.append(mk('arm', loft(tube([m(p, s) for p in [(.05, .005, .2), SH, EL, WR]], [.022, .022, .017, .012], 8)), 1))
    for t in TIPS: bones.append(mk('fing', loft(tube([m(WR, s), m(lerp(WR, t, .5), s), m(t, s)], [.0095, .007, .003], 6)), 1))
    bones.append(mk('claw', loft(tube([m(WR, s), m((WR[0] + .012, WR[1] - .012, WR[2] + .035), s), m((WR[0] + .03, WR[1] - .028, WR[2] + .06), s)], [.011, .008, .002], 6)), 1))
bones = join(bones, 'wingbones')

EXTRA = []
if QUEEN:   # 皇冠：一圈金環加五個尖
    cz, cr = HC[2] + .066, .05; ring = [(math.sin(i / 20 * 2 * math.pi) * cr, HC[1] + .006 - math.cos(i / 20 * 2 * math.pi) * cr) for i in range(20)]
    crown = make('crown', [(x, y, cz) for x, y in ring] + [(x * 1.12, HC[1] + .006 + (y - HC[1] - .006) * 1.12, cz + (.062 if i % 4 == 0 else .024)) for i, (x, y) in enumerate(ring)], [(i, (i + 1) % 20, 20 + (i + 1) % 20, 20 + i) for i in range(20)], 0)
    mod = crown.modifiers.new('s', 'SOLIDIFY'); mod.thickness = .008; bpy.context.view_layer.objects.active = crown
    for o in bpy.context.scene.objects: o.select_set(o is crown)
    bpy.ops.object.modifier_apply(modifier='s'); EXTRA = [crown]

if not PREVIEW: decimate(body, int(TRIS * .6)); decimate(bones, int(TRIS * .12)); decimate(memb, int(TRIS * .26))

# ---------- 上色 ----------
C = (lambda *h: [hexc(x) for x in h])
FUR, FURD, FURL, WG, WB = C('#6a2440', '#260a12', '#a04a66', '#6a1f36', '#2a0a14') if QUEEN else C('#66509a', '#2a1c44', '#9a86c8', '#69406a', '#2a1828')
PINK, DK = hexc('#d08a9a'), hexc('#140a14')
def fur(P, N):
    ax = np.abs(P[:, 0]); c = mixc(FUR, FURD, .22 + (vnoise(P * [1, 1, 2.6], 34) - .5) * .9 + sstep(0, 1, -N[:, 2]) * .3)
    c = mixc(c, FURL, sstep(.3, 1, -N[:, 1]) * sstep(.2, .1, P[:, 2]) * sstep(.07, .03, ax) * .5 + sstep(.4, 1, N[:, 2]) * .25)       # 肚子、朝上的毛尖比較亮
    c = mixc(c, PINK, sstep(.2, .8, -N[:, 1]) * (P[:, 2] > .345) * sstep(.03, .05, ax) * (P[:, 1] > -.045) * .75)                        # 耳朵內側
    c = mixc(c, DK, (P[:, 1] < -.137) * (P[:, 2] > .25) * (ax < .02) * .8 + (P[:, 2] < .012) * .8)                                    # 鼻子、爪子
    c = mixc(c, DK, np.clip(1 - np.abs(P[:, 2] - .236 + ax * .25) / .005, 0, 1) * (ax < .03) * (P[:, 1] < -.1))                         # 嘴縫
    c = mixc(c, DK, sstep(.026, .014, np.hypot(ax - .034, P[:, 2] - .29)) * (P[:, 1] < -.09) * .7)                                      # 眼窩
    return c
def wing(P, N):
    ax = np.abs(P[:, 0]); ang = np.arctan2(P[:, 2] - WR[2], ax - WR[0]); c = mixc(WG, WB, .1 + (vnoise(P, 22) - .5) * .5)
    c = mixc(c, WB, (np.abs(np.sin(ang * 16)) < .1) * (ax > .12) * .45); c = mixc(c, FURL, sstep(.1, .5, np.hypot(ax - WR[0], P[:, 2] - WR[2])) * .18)
    return c
flat = lambda h, v=.25, f=40: (lambda P, N: hexc(h) * (1 - v / 2 + vnoise(P, f)[:, None] * v))
for ob, fn in ((body, fur), (memb, wing), (bones, flat('#3a1420' if QUEEN else '#34203a', .3))): paint(ob, fn)
for ob in EXTRA: paint(ob, flat('#f0c050', .2, 80))
ALL = [body, memb, bones] + EXTRA
bake_ao(ALL, strength=.8)
EYE = [(.034 * s, -.108, .29) for s in (1, -1)]; ER = .0195

if PREVIEW:
    for e0 in EYE:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=ER, location=e0); e = bpy.context.object; paint(e, lambda P, N: np.tile(hexc('#ff5a2a'), (len(P), 1)) * (1 - .9 * (np.hypot(P[:, 0] - e0[0] * .93, P[:, 2] - e0[2] + .002)[:, None] < .007) * (P[:, 1:2] < e0[1] - .012))); e['rough'] = .15
    preview(sys.argv[2], views=((0, -1.7, .3), (1.2, -1.2, .35), (.9, 1.3, .35)), look=(0, 0, .22)); preview(sys.argv[2] + '_f', views=((0, -.7, .3), (.45, -.5, .32)), look=(0, -.03, .28)); sys.exit()

# ---------- 骨架、權重、輸出 ----------
G = lambda p: [p[0], p[2], -p[1]]
B = [['body', None, [0, .15, 0]], ['head', 'body', [0, .24, .02]], ['wingL', 'body', G(SH)], ['wingTipL', 'wingL', G(WR)], ['wingR', 'body', G(m(SH, -1))], ['wingTipR', 'wingR', G(m(WR, -1))]]
def wingw(P):
    ax = np.abs(P[:, 0]); L = P[:, 0] > 0; r = np.clip((ax - .03) / .07, 0, 1); k = np.clip((ax - .28) / .08, 0, 1); n = len(P)
    return [(np.zeros(n, int), 1 - r + 1e-6), (np.where(L, 2, 4), r * (1 - k)), (np.where(L, 3, 5), r * k)]
bodyw = lambda P: [(np.ones(len(P), int), sstep(.215, .25, P[:, 1] + np.clip(P[:, 2], 0, 1) * .2)), (np.zeros(len(P), int), 1 - sstep(.215, .25, P[:, 1] + np.clip(P[:, 2], 0, 1) * .2) + 1e-6)]
headw = lambda P: [(np.ones(len(P), int), np.ones(len(P)))]
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=dict(head=B[1][2]), eyes=[G(e) for e in EYE], eyeR=ER, mouth=G((0, -.128, .236)))
parts = [(body, 'cloth', bodyw), (memb, 'leather', wingw), (bones, 'leather', wingw)] + [(ob, 'gold', headw) for ob in EXTRA]
print('tris', export_sck(sys.argv[1], 'batQueen' if QUEEN else 'bat', B, parts, meta))
