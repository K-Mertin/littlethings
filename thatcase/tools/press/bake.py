"""存成遊戲用的圖（thatcase/img/*.webp）：
python bake.py people            人物，表情的位置寫回 art1.js
python bake.py rooms [名字 …]     /tmp/rooms/*.npz 裡的房間
python bake.py stills [名字 …]    stills.py 的平面圖和照片"""
import sys, os, json, glob, re
import numpy as np
from PIL import Image
import people as Pp
from people import *
from print_rooms import room
IMG = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../img')); os.makedirs(IMG, exist_ok=True)
SCALE = 1.2
WHO = {'hao': 'calm smile happy sad worry shock think tired', 'mei': 'calm smile happy worry shock think', 'zhe': 'calm smile', 'kai': 'calm smile happy sad worry shock think', 'joy': 'calm smile happy sad worry shock', 'quan': 'calm smile happy sad worry shock think', 'tree': 'calm happy sad',
       'fang': 'calm think shock smile', 'mo': 'calm smile happy shock think tired sad', 'yi': 'calm smile tired shock sad', 'yu': 'calm smile tired shock worry sad', 'gm': 'calm smile happy think shock'}


def one(C, e):
    EX[e]['name'] = e; S = Sheet(640, 900, SCALE, 2); C.body(S); C.face(S, EX[e]); return press(S.p, S.a)


def people():
    data = {}
    for w, ex in WHO.items():
        C = getattr(Pp, w); ex = ex.split(); base = one(C, 'calm'); base.save(f'{IMG}/{w}.webp', quality=45, alpha_quality=70, method=6); b = np.asarray(base).astype(int); data[w] = {'calm': None}
        for e in ex[1:]:
            im = one(C, e); d = np.abs(np.asarray(im).astype(int) - b).sum(2) > 60; ys, xs = np.where(nd.binary_opening(d, np.ones((2, 2))))
            x0, x1, y0, y1 = max(0, xs.min() - 4), xs.max() + 5, max(0, ys.min() - 4), ys.max() + 5
            if w == 'tree': im.save(f'{IMG}/{w}-{e}.webp', quality=45, alpha_quality=70, method=6); data[w][e] = 0; continue
            im.crop((x0, y0, x1, y1)).save(f'{IMG}/{w}-{e}.webp', quality=50, alpha_quality=70, method=6); data[w][e] = [round(v / SCALE, 1) for v in (x0, y0, x1 - x0, y1 - y0)]
    a = f'{IMG}/../art1.js'; t = open(a, encoding='utf8').read(); t = re.sub(r'/\*people\*/.*?/\*end\*/', lambda m: '/*people*/' + json.dumps(data, separators=(',', ':')) + '/*end*/', t); open(a, 'w', encoding='utf8').write(t)
    print('people', sum(os.path.getsize(f) for w in WHO for f in glob.glob(f'{IMG}/{w}*.webp')) // 1024, 'KB')


def save(im, name, w, h, most=92):
    """網點很吃容量：從品質 20 往下試，到 most KB 以內為止。"""
    im = im.convert('RGB').resize((w, h), Image.LANCZOS); f = f'{IMG}/{name}.webp'
    for q in (20, 16, 13, 10):
        im.save(f, quality=q, method=6)
        if os.path.getsize(f) < most * 1024: break
    print(name, os.path.getsize(f) // 1024, 'KB', q)


def rooms(names=()):
    for n in names or sorted(os.path.basename(f)[:-4] for f in glob.glob('/tmp/rooms/*.npz')): save(press(room(n), pitch=5.2, wob=.8, seed=sum(map(ord, n))), 'r-' + n, 1200, 1000)


def stills(names=()):
    import stills as St
    for n in names or [*St.STILL, *St.PHOTO]: S = {**St.STILL, **St.PHOTO}[n](); im = press(S.p, pitch=5.2, wob=.8, seed=sum(map(ord, n))); save(im, 'r-' + n, 1200, 1000) if n in St.STILL else save(im, 'p-' + n, 600, 600, 40)


if __name__ == '__main__':
    a, *ns = sys.argv[1:] or ['all']
    if a in ('people', 'all'): people()
    if a in ('rooms', 'all'): rooms(ns)
    if a in ('stills', 'all'): stills(ns)
    if a == 'treebody': one(Pp.tree, 'calm').save(f'{IMG}/tree.webp', quality=45, alpha_quality=70, method=6)
