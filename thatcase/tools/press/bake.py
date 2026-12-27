"""把人和房間存成遊戲用的圖：python bake.py people|rooms|all  → thatcase/img/*.webp ，表情的位置寫回 art1.js"""
import sys, os, json, glob, re
import numpy as np
from PIL import Image
import people as Pp
from people import *
from print_rooms import plates, CFG, cover
IMG = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../img')); os.makedirs(IMG, exist_ok=True)
SCALE = 1.2
WHO = {'hao': 'calm smile happy sad worry shock think tired', 'mei': 'calm smile happy worry shock think', 'zhe': 'calm smile', 'kai': 'calm smile happy sad worry shock think', 'joy': 'calm smile happy sad worry shock', 'quan': 'calm smile happy sad worry shock think', 'tree': 'calm happy sad'}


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


def rooms():
    for f in sorted(glob.glob('/tmp/rooms/*.npz')):
        n = os.path.basename(f)[:-4]; p = plates(n, **CFG.get(n, {})); p = cover(p) if n == 'cover' else p; im = press(p, pitch=5.2, wob=.8, seed=sum(map(ord, n))); im = im.resize((1200, 1000), Image.LANCZOS); im.save(f'{IMG}/r-{n}.webp', quality=20, method=6); print(n, os.path.getsize(f'{IMG}/r-{n}.webp') // 1024, 'KB')


if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if a in ('people', 'all'): people()
    if a in ('rooms', 'all'): rooms()
    if a == 'treebody': one(Pp.tree, 'calm').save(f'{IMG}/tree.webp', quality=45, alpha_quality=70, method=6)
