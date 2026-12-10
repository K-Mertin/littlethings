"""火靈與水晶圖騰（Blender 版）。
  python3 spirits.py preview <輸出檔名前綴> wisp|totem
  python3 spirits.py <輸出.bin> <面數> wisp|totem
火靈：一顆裂成一片片的焦黑石殼，裂縫、眼睛和嘴巴直接看得到裡面的岩漿（火焰是遊戲載入時加的）。
圖騰：刻了臉的石柱，發光的符文，頂上的石爪托著水晶（水晶是遊戲載入時加的）。"""
import sys, math, numpy as np, bpy, bmesh
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

WHO = sys.argv[-1]; assert WHO in ('wisp', 'totem')
reset()
PREVIEW = sys.argv[1] == 'preview'
TRIS = 9000 if PREVIEW else int(sys.argv[2])
mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
flat = lambda h, v=.25, f=40: (lambda P, N: hexc(h) * (1 - v / 2 + vnoise(P, f)[:, None] * v))

if WHO == 'wisp':
    C, R = np.array([0, 0, .16]), .15
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5 if TRIS > 5000 else 4, radius=1, location=(0, 0, 0)); rock = bpy.context.object
    U = co(rock); rng = np.random.default_rng(7); n = 30
    S = np.array([[math.cos(2.4 * i) * math.sqrt(1 - z * z), math.sin(2.4 * i) * math.sqrt(1 - z * z), z] for i, z in enumerate(np.linspace(.96, -.96, n))]) + rng.normal(0, .09, (n, 3)); S /= np.linalg.norm(S, axis=1, keepdims=True)
    D = np.linalg.norm(U[:, None, :] - S[None], axis=2); o = np.argsort(D, axis=1); d1 = np.take_along_axis(D, o[:, :1], 1)[:, 0]; d2 = np.take_along_axis(D, o[:, 1:2], 1)[:, 0]; cid = o[:, 0]; edge = d2 - d1
    P = C + U * (R + (rng.random(n)[cid] - .5) * .02 + np.clip(edge, 0, .12) * .06)[:, None]; setco(rock, P)              # 每片石板高低不同，中間略鼓
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x)
    eye = (((ax - .056) / .033) ** 2 + ((z - .188 - (ax - .056) * .55) / .021) ** 2 < 1) & (y < 0)                              # 往外上挑的兇眼
    zig = np.abs(((x * 42) % 2) - 1) * .022 - .011; mouth = (ax < .06) & (np.abs(z - .1 - zig) < .012) & (y < 0)                 # 鋸齒嘴
    facep = (y < -.06) & (ax < .118) & (z > .055) & (z < .262)                                                                  # 臉是完整的一大片，裂縫只在臉以外
    kill = ((edge < .06) & ~facep) | eye | mouth | ((y < 0) & (np.abs(np.maximum(ax - .118, np.maximum(.055 - z, z - .262))) < .006) & (ax < .13) & (z > .04) & (z < .275))
    bm = bmesh.new(); bm.from_mesh(rock.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v, k in zip(bm.verts, kill) if k], context='VERTS'); bm.to_mesh(rock.data); bm.free()
    m = rock.modifiers.new('s', 'SOLIDIFY'); m.thickness = .026; m.offset = -1; bpy.context.view_layer.objects.active = rock; rock.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
    brows = [mk('brow', loft(tube([(.012 * s, -.148, .218), (.055 * s, -.14, .238), (.098 * s, -.112, .258)], [.016, .022, .014], 8, up=(0, 0, 1))), 1) for s in (-1, 1)]
    rock = join([rock] + brows, 'rock'); rock.data.polygons.foreach_set('use_smooth', [True] * len(rock.data.polygons))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=R - .017, location=(0, 0, 0)); magma = bpy.context.object; setco(magma, co(magma) + C); magma.data.polygons.foreach_set('use_smooth', [True] * len(magma.data.polygons))
    if not PREVIEW: decimate(rock, int(TRIS * .9))
    RK, RL, MR = hexc('#1c1614'), hexc('#4a3c36'), hexc('#ff4a10')
    def rockc(P, N):
        r = np.linalg.norm(P - C, axis=1); c = mixc(RK, RL, np.clip(vnoise(P, 40) * .8 + N[:, 2] * .25 + .1, 0, 1)); return mixc(c, MR, sstep(R - .008, R - .024, r) * .85)   # 石板的側邊和內面被岩漿映紅
    paint(rock, rockc); paint(magma, lambda P, N: mixc(hexc('#ffb040'), hexc('#fff2b0'), np.clip(vnoise(P, 25) * 1.2 - .2, 0, 1)))
    ALL = [rock, magma]; bake_ao([rock], strength=.6)
    if PREVIEW: preview(sys.argv[2], views=((0, -.9, .2), (.65, -.65, .25), (.9, 0, .2)), look=(0, 0, .16)); sys.exit()
    Cg = [0, .16, 0]; one = lambda P: [(np.zeros(len(P), int), np.ones(len(P)))]
    print('tris', export_sck(sys.argv[1], 'wisp', [['core', None, Cg]], [(rock, 'rock', one), (magma, 'glow', one)], dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=dict(head=Cg), C=Cg)))
    sys.exit()

# ---------- 水晶圖騰 ----------
def rbox(c, h, p=7, e=.012, n=24):
    """圓角方塊：中心 c、半邊長 h(x, y, z)。"""
    x, y, z = c; hx, hy, hz = h
    return mk('box', loft([superring((x, y, z + dz), hx * k, hy * k, hy * k, n, p) for dz, k in ((-hz, .9), (-hz + e, 1), (hz - e, 1), (hz, .9))]), 1)
half = lambda z: .13 / (1 + (z - .36) * .35)          # 石柱越往上越窄
stone = [rbox((0, 0, .06), (.23, .23, .06)), rbox((0, 0, .14), (.18, .18, .03))]
stone.append(mk('pillar', loft([superring((0, 0, z), half(z) * k, half(z) * k, half(z) * k, 24, 7) for z, k in ((.16, .9), (.175, 1), (.3, 1), (.42, 1), (.545, 1), (.56, .9))]), 1))
F = lambda z: -half(z)                                  # 正面在這個高度的 y
stone.append(rbox((0, F(.475) - .012, .478), (.135, .03, .024), e=.008))                                                    # 眉石
stone.append(mk('nose', loft(tube([(0, F(.45) - .006, .452), (0, F(.4) - .03, .4), (0, F(.37) - .046, .365)], [.02, .028, .034], 8, up=(0, 0, 1), squash=[(.9, 1)] * 3)), 1))
for s in (-1, 1):
    stone.append(rbox((.085 * s, F(.37) - .008, .37), (.036, .02, .03), e=.008))                                              # 顴骨
    stone.append(rbox((.168 * s, 0, .4), (.03, .07, .11), e=.01))                                                             # 兩側的翼板
stone.append(mk('cap', ringtube(superring((0, 0, .575), .13, .13, .13, 24, 3), .036), 1))
stone.append(mk('bowl', loft([superring((0, 0, z), r, r, r, 24, 2.6) for z, r in ((.57, .1), (.6, .19), (.632, .2), (.64, .17), (.622, .1))]), 1))
for i in range(4):
    a = i / 4 * 2 * math.pi + math.pi / 4; cx, cy = math.cos(a), math.sin(a)
    stone.append(mk('claw', loft(tube([(cx * .17, cy * .17, .61), (cx * .15, cy * .15, .7), (cx * .07, cy * .07, .775)], [.028, .022, .006], 8)), 1))   # 托著水晶的石爪
stone = fuse(join(stone, 'stone'), voxel=.006 if TRIS > 5000 else .008, smooth=1, factor=.5)
EYES = [(.05 * s, F(.43), .43) for s in (1, -1)]
for e in EYES: bump(stone, (e[0], e[1] - .004, e[2]), .034, (0, .03, 0))                                                      # 深眼窩
a = co(stone); w = (np.abs(a[:, 2] - .3) < .013) * (np.abs(a[:, 0]) < .066) * (a[:, 1] < -.1); a[:, 1] += w * .03; setco(stone, a)   # 一道橫嘴
push(stone, lambda P: (vnoise(P, 22) - .5) * .008)
runes = []
for ax, sg in ((0, 1), (0, -1), (1, 1)):                                                                                      # 另外三面的鋸齒符文（嵌在石面上一半）
    for i in range(4):
        z0 = .22 + i * .075; pts = [(-.07, z0), (-.03, z0 + .04), (.01, z0), (.05, z0 + .04), (.075, z0 + .015)]
        path = [((sg * (half(z) + .001), u, z) if ax == 0 else (u, sg * (half(z) + .001), z)) for u, z in pts]
        runes.append(mk('rune', loft(tube(path, [.0075] * 5, 6)), 1))
for e in EYES: runes.append(mk('eye', sphere((e[0], e[1] + .016, e[2]), .019), 1))
runes = join(runes, 'runes')
if not PREVIEW: decimate(stone, int(TRIS * .85)); decimate(runes, int(TRIS * .15))
ST, SD, MOSS = hexc('#7c7488'), hexc('#3e384a'), hexc('#3c5232')
def stonec(P, N):
    c = mixc(ST, SD, np.clip(.3 + (vnoise(P, 18) - .5) * .9 - N[:, 2] * .15, 0, 1)); c = mixc(c, MOSS, (P[:, 2] < .14) * (vnoise(P, 9, 3) > .55) * .6)
    c = mixc(c, hexc('#1a1622'), (np.abs(P[:, 2] - .3) < .012) * (np.abs(P[:, 0]) < .064) * (P[:, 1] < -.09) * .8)
    return c * (.9 + vnoise(P, 80)[:, None] * .2)
paint(stone, stonec); paint(runes, flat('#c79bff', .1))
ALL = [stone, runes]; bake_ao([stone], strength=.85)
if PREVIEW: preview(sys.argv[2], views=((0, -1.6, .45), (1.1, -1.1, .5), (-.3, 1.5, .5)), look=(0, 0, .38)); sys.exit()
one = lambda P: [(np.zeros(len(P), int), np.ones(len(P)))]
print('tris', export_sck(sys.argv[1], 'totem', [['base', None, [0, 0, 0]]], [(stone, 'rock', one), (runes, 'glow', one)], dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=dict(head=[0, 0, 0]), crystal=[0, .82, 0])))
