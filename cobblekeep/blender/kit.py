"""用 Blender（bpy 模組，無畫面）做角色的小工具：放樣出乾淨的四邊面網格、細分曲面、烘陰影到頂點色、
預覽算圖、輸出成遊戲用的 SCK1 檔（和 sculpt/bake.mjs 同一種格式）。
座標用 Blender 慣例：Z 朝上、角色面向 -Y；輸出時轉成遊戲的 Y 朝上、面向 +Z。"""
import bpy, bmesh, math, json, struct
import numpy as np
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def superring(c, rx, ryf, ryb, n=16, p=2.3, tilt=0.0):
    """一圈水平截面：寬 rx，前面深 ryf、後面深 ryb；p 越大越方。theta=0 是正前方（-Y）。"""
    pts = []
    for i in range(n):
        t = i / n * 2 * math.pi
        s, co = math.sin(t), math.cos(t)
        x = rx * math.copysign(abs(s) ** (2 / p), s)
        d = ryf if co > 0 else ryb
        y = -d * math.copysign(abs(co) ** (2 / p), co)
        pts.append((c[0] + x, c[1] + y, c[2] + tilt * y))
    return pts

def tube(path, radii, n=12, up=(0, -1, 0), squash=None, twist0=0.0):
    """沿著折線放樣一根管子（手、腳）：radii 每個點的半徑，squash 每點 (寬, 厚) 倍率。"""
    rings = []
    P = [Vector(p) for p in path]
    upv = Vector(up)
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        u = (upv - t * upv.dot(t)).normalized()
        v = t.cross(u)
        sq = squash[i] if squash else (1, 1)
        r = radii[i]
        ring = []
        for k in range(n):
            a = k / n * 2 * math.pi + twist0
            ring.append(tuple(p + u * math.cos(a) * r * sq[1] + v * math.sin(a) * r * sq[0]))
        rings.append(ring)
    return rings

def loft(rings, cap0=True, cap1=True):
    """把一串截面接成四邊面網格，兩端各收成一個頂點。回傳 (verts, faces)。"""
    n = len(rings[0]); V = [p for r in rings for p in r]; F = []
    for j in range(len(rings) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            F.append((a, b, b + n, a + n))
    if cap0:
        c = np.mean(np.array(rings[0]), axis=0); V.append(tuple(c)); ci = len(V) - 1
        F += [(ci, (i + 1) % n, i) for i in range(n)]
    if cap1:
        c = np.mean(np.array(rings[-1]), axis=0); V.append(tuple(c)); ci = len(V) - 1; o = (len(rings) - 1) * n
        F += [(ci, o + i, o + (i + 1) % n) for i in range(n)]
    return V, F

def make(name, V, F, levels=2, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if levels: subdiv(ob, levels)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return ob

def subdiv(ob, levels):
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = levels; m.render_levels = levels
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects: o.select_set(o is ob)
    bpy.ops.object.modifier_apply(modifier='s')

def co(ob):
    a = np.empty(len(ob.data.vertices) * 3, dtype=np.float32); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setco(ob, a):
    ob.data.vertices.foreach_set('co', np.asarray(a, dtype=np.float32).ravel()); ob.data.update()

def bump(ob, center, radius, push, falloff=2.0):
    """把 center 附近的表面沿 push 方向推出去（或推進去），邊緣平滑收掉。"""
    a = co(ob); d = np.linalg.norm(a - np.array(center), axis=1) / radius
    w = np.clip(1 - d, 0, 1) ** falloff; w = w * w * (3 - 2 * w) if falloff == 1 else w
    a += w[:, None] * np.array(push); setco(ob, a)

def paint(ob, fn):
    """fn(點座標陣列, 法線陣列) -> RGB(0..1，sRGB)；存成頂點色 'Col'。"""
    me = ob.data; a = co(ob)
    n = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get('normal', n); n = n.reshape(-1, 3)
    c = np.clip(fn(a, n), 0, 1)
    lin = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    attr = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    attr.data.foreach_set('color', np.concatenate([lin, np.ones((len(lin), 1))], axis=1).astype(np.float32).ravel())

def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def mixc(a, b, t): t = np.clip(t, 0, 1)[:, None]; return a * (1 - t) + b * t
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def vnoise(p, f, seed=0):
    """平滑雜訊（0..1），給膚色斑駁用。"""
    q = p * f + seed * 17.3; i = np.floor(q).astype(np.int64); fr = q - i; u = fr * fr * (3 - 2 * fr)
    def h(ix, iy, iz):
        n = (ix * 374761393 + iy * 668265263 + iz * 2147483647) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.0
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                r = r + w * h(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz)
    return r

def bake_ao(objs, strength=.75, samples=24):
    """用 Cycles 把環境遮蔽烘進每個物件的頂點色（縫隙、腋下、下巴底下會變暗）。"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    sc.render.bake.target = 'VERTEX_COLORS'
    for ob in objs:
        me = ob.data; ao = me.color_attributes.get('AO') or me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = ao
        if not me.materials: me.materials.append(bpy.data.materials.new('bake'))
    for o in bpy.context.scene.objects: o.select_set(o in objs)
    for ob in objs:
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.scene.objects: o.select_set(o is ob)
        bpy.ops.object.bake(type='AO')
    for ob in objs:
        me = ob.data; n = len(me.vertices)
        a = np.empty(n * 4, dtype=np.float32); me.color_attributes['AO'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :1]
        c = np.empty(n * 4, dtype=np.float32); me.color_attributes['Col'].data.foreach_get('color', c); c = c.reshape(-1, 4)
        c[:, :3] *= (1 - strength) + strength * np.clip(a * 1.25, 0, 1)
        me.color_attributes['Col'].data.foreach_set('color', c.ravel()); me.color_attributes.active_color = me.color_attributes['Col']

def preview(path, objs_mat=None, views=((0, -2.0, .55), (1.45, -1.4, .6), (2.0, 0, .55)), look=(0, 0, .5), res=640, samples=24):
    """用 Cycles 算幾張預覽圖（正面、斜側、側面），存成 path_0.png…"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    sc.render.resolution_x = sc.render.resolution_y = res; sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .34, .4, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .45
    for ob in [o for o in sc.objects if o.type == 'MESH']:
        if ob.get('nomat'): continue
        m = bpy.data.materials.new('pv'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = ob.get('rough', .6); b.inputs['Metallic'].default_value = ob.get('metal', 0)
        ob.data.materials.clear(); ob.data.materials.append(m)
    for name, loc, e, col in (('key', (2.5, -3, 3), 380, (1, .92, .8)), ('rim', (-2.5, 2.5, 2.5), 300, (.6, .75, 1)), ('fill', (-2.5, -2, 1), 60, (1, 1, 1))):
        l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = 2; l.color = col; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0)); bpy.context.object['nomat'] = 1
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
    for i, loc in enumerate(views):
        cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{path}_{i}.png'; bpy.ops.render.render(write_still=True)

def export_sck(path, name, bones, parts, meta):
    """parts: [(物件, 材質名, 權重函式(遊戲座標點陣列)->[(骨頭索引, 權重陣列)×最多4])]。同材質的物件併成一塊，寫成 SCK1。"""
    g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], axis=1)   # Blender -> 遊戲座標（純旋轉，面的繞向不變）
    groups = {}
    for ob, mat, wfn in parts:
        me = ob.data; me.calc_loop_triangles(); n = len(me.vertices)
        P = g(co(ob)); N = np.empty(n * 3, dtype=np.float32); me.vertices.foreach_get('normal', N); N = g(N.reshape(-1, 3))
        C = np.empty(n * 4, dtype=np.float32); me.color_attributes['Col'].data.foreach_get('color', C); C = C.reshape(-1, 4)[:, :3]
        tri = np.empty(len(me.loop_triangles) * 3, dtype=np.int32); me.loop_triangles.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
        si = np.zeros((n, 4), dtype=np.uint8); sw = np.zeros((n, 4), dtype=np.float64)
        for k, (bi, bw) in enumerate(wfn(P)[:4]): si[:, k] = bi; sw[:, k] = bw
        G = groups.setdefault(mat, dict(P=[], N=[], C=[], si=[], sw=[], tri=[], n=0))
        G['P'].append(P); G['N'].append(N); G['C'].append(C); G['si'].append(si); G['sw'].append(sw); G['tri'].append(tri + G['n']); G['n'] += n
    bufs = []; off = 0; meshes = []
    def put(arr):
        nonlocal off; b = arr.tobytes(); pad = (4 - len(b) % 4) % 4; bufs.append(b + b'\0' * pad); o = off; off += len(b) + pad; return o
    for mat, G in groups.items():
        P, N, C, si, sw, tri = (np.concatenate(G[k]) for k in ('P', 'N', 'C', 'si', 'sw', 'tri')); n = len(P)
        lo, hi = P.min(0), P.max(0); span = np.where(hi - lo > 0, hi - lo, 1)
        qp = np.zeros((n, 4), dtype=np.uint16); qp[:, :3] = np.round((P - lo) / span * 65535)
        qn = np.zeros((n, 4), dtype=np.int8); qn[:, :3] = np.round(np.clip(N, -1, 1) * 127)
        qc = np.zeros((n, 4), dtype=np.uint8); qc[:, :3] = np.round(np.clip(C, 0, 1) ** (1 / 2.2) * 255)
        sw = sw / sw.sum(1, keepdims=True); q = np.round(sw * 255).astype(np.int32); q[np.arange(n), np.argmax(q, 1)] += 255 - q.sum(1); q = q.astype(np.uint8)
        big = n > 65535
        meshes.append(dict(name=mat, mat=mat, count=n, tris=len(tri), lo=lo.tolist(), hi=hi.tolist(), big=big, pos=put(qp), nor=put(qn), col=put(qc), si=put(si), sw=put(q), idx=put(tri.astype(np.uint32 if big else np.uint16)), idxLen=int(tri.size)))
    js = json.dumps(dict(name=name, bones=bones, meta=meta, meshes=meshes)).encode(); head = b'SCK1' + struct.pack('<I', len(js)); pad = b'\0' * ((4 - (8 + len(js)) % 4) % 4)
    open(path, 'wb').write(head + js + pad + b''.join(bufs))
    return sum(m['tris'] for m in meshes)

def chain_w(P, chain, soft=.035):
    """沿一串關節（[(骨頭索引, 遊戲座標起點)…, 終點]）算蒙皮權重：離哪段骨頭近就跟哪段，關節處平滑過渡。"""
    js = [np.array(c[1]) for c in chain[:-1]] + [np.array(chain[-1])]; out = []
    for i, c in enumerate(chain[:-1]):
        a, b = js[i], js[i + 1]; ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(P - (a + t[:, None] * ab), axis=1)
        out.append((c[0], np.exp(-(d / soft) ** 2) + 1e-6))
    out.sort(key=lambda o: -o[1].mean()); return out

def sphere(c, r, n=12):
    """一顆球（放樣出來的），給關節、肩膀用。"""
    return loft([superring((c[0], c[1], c[2] + r * math.cos(a)), r * math.sin(a), r * math.sin(a), r * math.sin(a), n, 2.0) for a in np.linspace(math.pi * .92, math.pi * .08, 7)])

def join(objs, name):
    for o in bpy.context.scene.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; return objs[0]

def _apply(ob, mod):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects: o.select_set(o is ob)
    bpy.ops.object.modifier_apply(modifier=mod.name)

def fuse(ob, voxel=.006, smooth=6, factor=.5):
    """把疊在一起的零件融成一整塊皮（體素重建網格），再把接縫抹順。"""
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True; _apply(ob, m)
    if smooth:
        bm = bmesh.new(); bm.from_mesh(ob.data)
        for _ in range(smooth): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=factor, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.to_mesh(ob.data); bm.free()
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); ob.data.update(); return ob

def decimate(ob, tris):
    ob.data.calc_loop_triangles(); n = len(ob.data.loop_triangles)
    if n <= tris: return ob
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; _apply(ob, m)
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); ob.data.update(); return ob

def seg_w(P, segs, soft=.03):
    """整塊身體的蒙皮權重。segs: [(骨頭索引, 起點, 終點, 骨頭外的肉有多厚, 哪一側 +1/-1/0)]（遊戲座標）。"""
    ws = []
    for bi, a, b, rad, side in segs:
        a, b = np.array(a, float), np.array(b, float); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        d = np.maximum(0, np.linalg.norm(P - (a + t[:, None] * ab), axis=1) - rad)
        if side: d = d + (np.sign(P[:, 0]) != side) * .3
        ws.append(np.exp(-(d / soft) ** 2) + 1e-9)
    W = np.stack(ws, 1); top = np.argsort(-W, axis=1)[:, :4]; bidx = np.array([s[0] for s in segs])
    return [(bidx[top[:, k]], np.take_along_axis(W, top[:, k:k + 1], 1)[:, 0]) for k in range(top.shape[1])]
    return [(bidx[top[:, k]], np.take_along_axis(W, top[:, k:k + 1], 1)[:, 0]) for k in range(4)]

def pick(mask, A, B):
    """逐點二選一的權重：mask 為真的點用 A，其餘用 B（A、B 是權重函式的回傳值）。"""
    n = len(mask); z = (np.zeros(n, int), np.zeros(n)); A = (list(A) + [z] * 4)[:4]; B = (list(B) + [z] * 4)[:4]
    return [(np.where(mask, np.broadcast_to(a[0], n), np.broadcast_to(b[0], n)), np.where(mask, a[1], b[1])) for a, b in zip(A, B)]

def ringtube(pts, r, n=8):
    """沿著一圈封閉的點放一條細管（鑲邊、帽帶、項鍊）。"""
    P = [Vector(p) for p in pts]; m = len(P); c = sum(P, Vector()) / m; rings = []
    for i, p in enumerate(P):
        t = (P[(i + 1) % m] - P[i - 1]).normalized(); u = (p - c); u = (u - t * u.dot(t)).normalized(); v = t.cross(u)
        rings.append([tuple(p + u * math.cos(k / n * 2 * math.pi) * r + v * math.sin(k / n * 2 * math.pi) * r) for k in range(n)])
    V = [q for ring in rings for q in ring]; F = []
    for j in range(m):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; k = ((j + 1) % m) * n; F.append((a, b, k + (i + 1) % n, k + i))
    return V, F

def normals(ob):
    n = np.empty(len(ob.data.vertices) * 3, dtype=np.float32); ob.data.vertices.foreach_get('normal', n); return n.reshape(-1, 3).astype(float)

def push(ob, fn):
    """每個頂點沿法線推出去 fn(點座標陣列) 這麼多（繃帶的一圈圈、毛的起伏）。"""
    a = co(ob); setco(ob, a + normals(ob) * np.asarray(fn(a))[:, None]); return ob

def sheet(grid, thick=.008, name='sheet'):
    """把一張點格（列 × 行，不封口）做成有厚度的薄片：頭巾、披風、翅膀膜。"""
    nr, nc = len(grid), len(grid[0]); V = [p for row in grid for p in row]
    F = [(i * nc + j, i * nc + j + 1, (i + 1) * nc + j + 1, (i + 1) * nc + j) for i in range(nr - 1) for j in range(nc - 1)]
    ob = make(name, V, F, 0); m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = 0; _apply(ob, m)
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); ob.data.update(); return ob
