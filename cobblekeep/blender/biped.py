"""站著走的怪物（騎士、木乃伊王、冰霜巨人）共用的骨架：關節位置、骨頭、蒙皮權重。
關節數字沿用舊模型（遊戲座標：Y 朝上、面向 +Z），這樣遊戲裡的動作和手上的武器位置都不用改。"""
import numpy as np
from kit import seg_w

bl = lambda p: (p[0], -p[2], p[1])      # 遊戲座標 -> Blender 座標
G = lambda p: [p[0], p[2], -p[1]]       # Blender 座標 -> 遊戲座標

def biped(o):
    S = o.get('S', 1); P = lambda a: [a[0] * S, a[1] * S, a[2] * S]
    Jg = dict(hip=P([0, o['hipY'], 0]), spine=P([0, (o['hipY'] + o['chestY']) / 2, 0]), chest=P([0, o['chestY'], -.005]), head=P([0, o['neckY'], .01]),
              shL=P([o['shX'], o['shY'], -.01]), elL=P(o['elbow']), wrL=P(o['wrist']), hdL=P([o['wrist'][0] + .01, o['wrist'][1] - .07, o['wrist'][2] + .02]),
              hpL=P([o['hipX'], o['hipY'] - .015, 0]), knL=P(o['knee']), anL=P(o['ankle']), toL=P(o['toe']))
    for k in ('sh', 'el', 'wr', 'hd', 'hp', 'kn', 'an', 'to'): v = Jg[k + 'L']; Jg[k + 'R'] = [-v[0], v[1], v[2]]
    B = [['hips', None, Jg['hip']], ['spine', 'hips', Jg['spine']], ['chest', 'spine', Jg['chest']], ['head', 'chest', Jg['head']]]
    for k in 'LR': B += [['arm' + k, 'chest', Jg['sh' + k]], ['fore' + k, 'arm' + k, Jg['el' + k]], ['hand' + k, 'fore' + k, Jg['wr' + k]]]
    for k in 'LR': B += [['leg' + k, 'hips', Jg['hp' + k]], ['shin' + k, 'leg' + k, Jg['kn' + k]], ['foot' + k, 'shin' + k, Jg['an' + k]]]
    ix = {b[0]: i for i, b in enumerate(B)}
    mid = lambda a, b, t: [a[i] + (b[i] - a[i]) * t for i in range(3)]
    R = o.get('R', dict(torso=.09, arm=.035, leg=.045, hand=.03))
    SEG = [(ix['hips'], Jg['hip'], mid(Jg['hip'], Jg['chest'], .4), R['torso'] * S, 0), (ix['spine'], mid(Jg['hip'], Jg['chest'], .4), mid(Jg['hip'], Jg['chest'], .85), R['torso'] * S, 0),
           (ix['chest'], mid(Jg['hip'], Jg['chest'], .85), mid(Jg['chest'], Jg['head'], .7), R['torso'] * .9 * S, 0)]
    for k, s in (('L', 1), ('R', -1)):
        SEG += [(ix['arm' + k], Jg['sh' + k], Jg['el' + k], R['arm'] * S, s), (ix['fore' + k], Jg['el' + k], Jg['wr' + k], R['arm'] * S, s), (ix['hand' + k], Jg['wr' + k], Jg['hd' + k], R['hand'] * S, s),
                (ix['leg' + k], Jg['hp' + k], Jg['kn' + k], R['leg'] * S, s), (ix['shin' + k], Jg['kn' + k], Jg['an' + k], R['leg'] * .8 * S, s), (ix['foot' + k], Jg['an' + k], Jg['to' + k], R['hand'] * S, s)]
    one = lambda b: (lambda P: [(ix[b], np.ones(len(P)))])
    allw = lambda P: seg_w(P, SEG, .03 * S)
    HIP = [g for g in SEG if g[0] in (ix['hips'], ix['legL'], ix['legR'])]
    hipw = lambda P: seg_w(P, HIP, .05 * S)
    return dict(Jg=Jg, J={k: bl(v) for k, v in Jg.items()}, B=B, ix=ix, SEG=SEG, S=S, one=one, allw=allw, hipw=hipw, mid=mid)
