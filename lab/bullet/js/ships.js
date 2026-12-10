// 飛船外形：玩家的戰機、各種敵人、三隻魔王。全部用簡單幾何拼，金屬機身＋發光的引擎和眼睛
import * as THREE from 'three';

const M = (color, o = {}) => new THREE.MeshStandardNodeMaterial({ color, roughness: 0.35, metalness: 0.7, ...o });
const glow = (color, k = 4) => { const m = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
// 三角形的翅膀（平面形狀擠出薄薄一片）
function wing(pts, thick = 0.08) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, thick / 2, 0); return g;
}

// 玩家：三台戰機（頭朝 −z）。sh = stages.js 的 SHIPS 其中一台（機身顏色、裝飾色、噴火顏色）
export function playerShip(sh = { id: 'star', hull: 0xdfe6ee, accent: 0xff5a3c, flame: 0x3fb4ff }) {
  const g = new THREE.Group();
  const hull = M(sh.hull, { roughness: 0.25, metalness: 0.8 }), dark = M(0x2a3140), acc = M(sh.accent, { roughness: 0.4 }), fl = glow(sh.flame, 5);
  const lance = sh.id === 'lance', fire = sh.id === 'fire';
  const body = mesh(new THREE.ConeGeometry(0.32, lance ? 2.8 : 2.2, 10), hull, 0, 0, lance ? -0.3 : 0); body.rotation.x = -Math.PI / 2; body.scale.set(1, 1, 0.55); g.add(body);
  // 機身中間的深色條紋和兩邊的進氣口
  const stripe = mesh(new THREE.BoxGeometry(0.1, 0.05, 1.4), acc, 0, 0.16, 0.2); g.add(stripe);
  const cock = mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshPhysicalNodeMaterial({ color: 0x1a5fa8, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), 0, 0.12, -0.2); cock.scale.set(0.8, 0.6, 1.6); g.add(cock);
  const W = lance ? [[0, 0.1], [0.75, 0.9], [0.95, 1.15], [0, 0.95]] : fire ? [[0, 0.2], [1.0, 0.35], [1.15, 0.8], [0, 0.95]] : [[0, 0.3], [1.25, 0.85], [1.2, 1.05], [0, 0.95]];
  const flames = [];
  for (const s of [-1, 1]) {
    const w = mesh(wing(W.map(([x, z]) => [s * x, z])), hull); g.add(w);
    const tipX = s * W[2][0], tipZ = W[2][1];
    const tip = mesh(new THREE.BoxGeometry(0.06, 0.07, 0.42), acc); tip.position.set(tipX, 0, tipZ - 0.15); g.add(tip);
    // 翼尖的航行燈（左紅右綠，會閃）
    const nav = mesh(new THREE.SphereGeometry(0.05, 6, 4), glow(s < 0 ? 0xff3030 : 0x30ff60, 6), tipX, 0.05, tipZ - 0.35); g.add(nav); g.userData['nav' + s] = nav;
    // 進氣口
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.35), dark, s * 0.26, 0.02, 0.15));
    const engs = fire ? [s * 0.25, s * 0.55] : [s * 0.32];
    for (const ex of engs) {
      const eng = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.6, 10), dark, ex, 0, 0.85); eng.rotation.x = Math.PI / 2; g.add(eng);
      const ring = mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), glow(sh.flame, 3), ex, 0, 1.15); g.add(ring);
      const f = mesh(new THREE.ConeGeometry(fire ? 0.09 : 0.12, 0.7, 10), fl, ex, 0, 1.45); f.rotation.x = Math.PI / 2; g.add(f); flames.push(f);
    }
    if (lance) { const can = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 8), M(0x9aa0aa), s * 0.55, 0, 0.0); can.rotation.x = Math.PI / 2; g.add(can); }
    if (fire) { const pod = mesh(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8), acc, s * 0.85, -0.06, 0.45); pod.rotation.x = Math.PI / 2; g.add(pod); }
  }
  const fin = mesh(wing([[0, 0], [0.5, 0.7], [0, 0.75]], 0.05), hull); fin.rotation.z = Math.PI / 2; fin.position.set(0, 0.05, 0.3); g.add(fin);
  // 判定點：中間一顆白點（玩家看得到自己真正會被打到的地方）
  const core = mesh(new THREE.SphereGeometry(0.12, 12, 8), glow(0xffffff, 3), 0, 0.35, 0); g.add(core); g.userData.core = core;
  g.userData.anim = (t) => {
    flames.forEach((f, k) => { f.scale.y = 0.8 + Math.sin(t * 40 + k * 1.7) * 0.2; });
    const on = Math.floor(t * 1.5) % 2 === 0; g.userData['nav-1'].visible = on; g.userData.nav1.visible = !on;
  };
  return g;
}

// 敵人：頭朝 +z（往下飛、往玩家那邊）
export function enemyShip(type) {
  const g = new THREE.Group();
  const red = M(0x8a1f2b), steel = M(0x5b6170), gold = M(0xc9a040, { metalness: 0.9 });
  if (type === 'drone') {   // 小飛碟：扁圓、一圈發光、紅眼
    const disc = mesh(new THREE.SphereGeometry(0.6, 16, 8), steel); disc.scale.set(1, 0.32, 1); g.add(disc);
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), glow(0xff3b5c, 3)); ring.rotation.x = Math.PI / 2; g.add(ring);
    g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), glow(0xff2a2a, 5), 0, 0.12, 0.3));
    g.userData.anim = (t) => { g.rotation.y = t * 2; };
  } else if (type === 'fighter') {   // 紅色戰鬥機
    const b = mesh(new THREE.ConeGeometry(0.35, 1.8, 8), red); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.5); g.add(b);
    for (const s of [-1, 1]) g.add(mesh(wing([[0, -0.6], [s * 1.0, -0.9], [s * 0.9, -0.6], [0, 0.2]]), steel));
    g.add(mesh(new THREE.SphereGeometry(0.15, 10, 8), glow(0xffaa33, 4), 0, 0.1, 0.4));
    for (const s of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.1, 0.5, 8), glow(0xff6a2a, 4), s * 0.2, 0, -1.0); f.rotation.x = -Math.PI / 2; g.add(f); }
  } else if (type === 'turret') {   // 六角形砲台：六根砲管會慢慢轉
    const hex = mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.5, 6), steel); g.add(hex);
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 12), red, 0, 0.35, 0));
    g.add(mesh(new THREE.SphereGeometry(0.28, 14, 10), glow(0xff3a6a, 4), 0, 0.55, 0));
    const guns = new THREE.Group(); g.add(guns);
    for (let k = 0; k < 6; k++) { const c = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 8), gold); c.rotation.z = Math.PI / 2; const a = k / 6 * Math.PI * 2; c.position.set(Math.cos(a) * 1.15, 0.1, Math.sin(a) * 1.15); c.rotation.y = -a; guns.add(c); }
    g.userData.anim = (t) => { guns.rotation.y = t * 0.8; };
  } else if (type === 'carrier') {   // 大型母艦：長長的船身、兩側引擎艙、一排發光的窗
    const hull = mesh(new THREE.BoxGeometry(2.2, 0.6, 3.6), steel); g.add(hull);
    const nose = mesh(new THREE.ConeGeometry(1.1, 1.4, 4), steel, 0, 0, 2.5); nose.rotation.x = Math.PI / 2; nose.rotation.y = Math.PI / 4; nose.scale.set(1, 1, 0.4); g.add(nose);
    for (const s of [-1, 1]) {
      const pod = mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.6, 10), red, s * 1.55, 0, -0.2); pod.rotation.x = Math.PI / 2; g.add(pod);
      const fl = mesh(new THREE.ConeGeometry(0.4, 1.0, 10), glow(0xff7a2a, 4), s * 1.55, 0, -2.0); fl.rotation.x = -Math.PI / 2; g.add(fl);
    }
    for (let k = 0; k < 6; k++) g.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.25), glow(0xffd36a, 3), (k % 2 ? 0.5 : -0.5), 0.32, -1.2 + Math.floor(k / 2) * 0.9));
    g.add(mesh(new THREE.SphereGeometry(0.35, 12, 8), glow(0xff2a5a, 5), 0, 0.4, 1.4));
  } else if (type === 'rock') {   // 小行星：凹凸不平的石頭，會自己轉
    const geo = new THREE.IcosahedronGeometry(1, 2); const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.35 * Math.abs(Math.sin(v.x * 3.1 + v.y * 2.3) * Math.cos(v.z * 2.7))); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    g.add(mesh(geo, new THREE.MeshStandardNodeMaterial({ color: 0x7c8a9e, roughness: 0.9, flatShading: true })));
    const ax = new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize();
    g.userData.anim = (t) => { g.children[0].setRotationFromAxisAngle(ax, t * 0.9); };
  } else if (type === 'jelly') {   // 第五關的小水母：半透明的傘、發光的邊、幾條會擺的觸手
    const bell = mesh(new THREE.SphereGeometry(0.75, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x6ad8ff, emissive: 0x1a6a8a, transparent: true, opacity: 0.75, roughness: 0.3 }));
    g.add(bell);
    const rim = mesh(new THREE.TorusGeometry(0.72, 0.05, 6, 24), glow(0x7affff, 4)); rim.rotation.x = Math.PI / 2; g.add(rim);
    const legs = [];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, l = mesh(new THREE.CylinderGeometry(0.04, 0.01, 1.2, 5), glow(0xc87aff, 2.5), Math.cos(a) * 0.4, -0.2, Math.sin(a) * 0.4 - 0.5); l.rotation.x = Math.PI / 2; g.add(l); legs.push(l); }
    g.userData.anim = (t) => { const p = 1 + Math.sin(t * 4) * 0.1; bell.scale.set(p, 1, p); legs.forEach((l, k) => { l.rotation.z = Math.sin(t * 3 + k) * 0.4; }); };
  } else if (type === 'mine') {   // 第六關的太空水雷：圓球＋一圈尖刺，紅燈會閃
    g.add(mesh(new THREE.SphereGeometry(0.55, 14, 10), steel));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, sp = mesh(new THREE.ConeGeometry(0.12, 0.5, 6), gold, Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65); sp.rotation.z = -Math.PI / 2; sp.rotation.y = -a; g.add(sp); }
    const led = mesh(new THREE.SphereGeometry(0.16, 8, 6), glow(0xff2020, 6), 0, 0.5, 0); g.add(led);
    g.userData.anim = (t) => { g.rotation.y = t * 1.2; led.visible = Math.floor(t * 3) % 2 === 0; };
  }
  void red;
  return g;
}

// 魔王：大、好幾個部位；userData.parts 給 main 知道砲口在哪裡
export function bossShip(kind) {
  const g = new THREE.Group();
  const steel = M(0x4a4f5c), red = M(0x8a1f2b), violet = M(0x4b2a7a);
  if (kind === 'crab') {   // 第一關：鋼鐵螃蟹，兩隻大鉗子會開合
    const shell = mesh(new THREE.SphereGeometry(2.2, 24, 14), red); shell.scale.set(1.3, 0.45, 1); g.add(shell);
    g.add(mesh(new THREE.SphereGeometry(0.5, 14, 10), glow(0xff2a2a, 5), 0, 0.6, 1.3));
    const claws = [-1, 1].map((s) => {
      const arm = new THREE.Group(); arm.position.set(s * 2.6, 0, 1.2);
      const up = mesh(new THREE.ConeGeometry(0.45, 2.0, 8), steel, 0, 0, 1.0); up.rotation.x = Math.PI / 2; up.rotation.z = s * 0.3; arm.add(up);
      const lo = mesh(new THREE.ConeGeometry(0.35, 1.6, 8), steel, s * -0.4, 0, 0.9); lo.rotation.x = Math.PI / 2; lo.rotation.z = -s * 0.3; arm.add(lo);
      g.add(arm); return { arm, up, lo, s };
    });
    for (let k = 0; k < 6; k++) { const s = k < 3 ? -1 : 1, leg = mesh(new THREE.CylinderGeometry(0.1, 0.06, 1.8, 6), steel, s * (2.2 + (k % 3) * 0.2), -0.2, -0.8 + (k % 3) * 0.7); leg.rotation.z = s * 1.2; g.add(leg); }
    g.userData.anim = (t) => { for (const c of claws) { const o = (Math.sin(t * 3) * 0.5 + 0.5) * 0.4; c.up.rotation.y = c.s * o; c.lo.rotation.y = -c.s * o; } };
    g.userData.guns = [[0, 1.6], [-2.6, 3.0], [2.6, 3.0]];
  } else if (kind === 'hydra') {   // 第二關：三頭冰龍艦，三個頭會左右擺
    const body = mesh(new THREE.CylinderGeometry(1.6, 2.4, 1.0, 8), M(0x2c5a7a)); g.add(body);
    g.add(mesh(new THREE.OctahedronGeometry(1.0), glow(0x6fe0ff, 3), 0, 0.6, 0));
    const heads = [-1, 0, 1].map((s) => {
      const neck = new THREE.Group(); neck.position.set(s * 1.6, 0, 1.2);
      const n = mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.2, 8), M(0x3c7a9a), 0, 0, 1.0); n.rotation.x = Math.PI / 2; neck.add(n);
      const h = mesh(new THREE.ConeGeometry(0.55, 1.2, 6), M(0xbfe8ff, { metalness: 0.3, roughness: 0.2 }), 0, 0, 2.5); h.rotation.x = Math.PI / 2; neck.add(h);
      neck.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), glow(0x8ff6ff, 5), 0, 0.3, 2.3));
      g.add(neck); return { neck, s };
    });
    g.userData.anim = (t) => { for (const h of heads) h.neck.rotation.y = Math.sin(t * 1.3 + h.s * 1.7) * 0.35 + h.s * 0.25; };
    g.userData.guns = [[-1.6, 3.6], [0, 3.8], [1.6, 3.6]];
  } else if (kind === 'phoenix') {   // 隱藏關：烈焰火鳥——金紅色身體、兩片大翅膀會拍、尾巴的火焰羽毛
    const gold = M(0xd99a3a, { metalness: 0.85, roughness: 0.3 }), ember = glow(0xff6a1a, 4), hot = glow(0xffd07a, 5);
    const body = mesh(new THREE.SphereGeometry(1.2, 20, 14), gold); body.scale.set(0.9, 0.6, 1.7); g.add(body);
    const head = mesh(new THREE.ConeGeometry(0.6, 1.6, 8), gold, 0, 0.2, 2.4); head.rotation.x = Math.PI / 2; g.add(head);
    g.add(mesh(new THREE.SphereGeometry(0.28, 10, 8), hot, 0, 0.55, 1.9));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xffffff, 6), s * 0.3, 0.55, 2.3));
    const wings = [-1, 1].map((s) => {
      const piv = new THREE.Group(); piv.position.set(s * 0.8, 0.1, 0.2); g.add(piv);
      // 每片翅膀五根長羽毛，越外面越長，尾端發光
      for (let k = 0; k < 5; k++) {
        const len = 2.2 + k * 0.55, a = -0.35 + k * 0.2;
        const f = mesh(wing([[0, -0.25], [s * len, -0.1 + k * 0.05], [s * (len + 0.4), 0.25], [0, 0.3]], 0.06), k % 2 ? gold : M(0xb5482a, { metalness: 0.6 }));
        const fg = new THREE.Group(); fg.rotation.y = s * a; piv.add(fg); fg.add(f);
        fg.add(mesh(new THREE.SphereGeometry(0.18, 8, 6), k > 2 ? hot : ember, s * (len + 0.25), 0, 0.1));
      }
      return { piv, s };
    });
    const tail = new THREE.Group(); tail.position.set(0, 0, -1.6); g.add(tail);
    for (let k = 0; k < 5; k++) { const f = mesh(new THREE.ConeGeometry(0.22, 3.2, 6), k === 2 ? hot : ember); f.rotation.x = -Math.PI / 2; f.position.set((k - 2) * 0.4, -0.05, -1.4); f.rotation.z = (k - 2) * 0.15; tail.add(f); }
    g.userData.anim = (t) => {
      const flap = Math.sin(t * 2.6);
      for (const w of wings) { w.piv.rotation.z = w.s * flap * 0.35; w.piv.rotation.y = w.s * (0.1 + flap * 0.12); }
      tail.rotation.y = Math.sin(t * 1.7) * 0.15; for (const c of tail.children) c.scale.y = 0.9 + Math.sin(t * 9 + c.position.x * 5) * 0.12;
    };
    g.userData.guns = [[0, 2.8], [-4.2, 0.4], [4.2, 0.4]];
  } else if (kind === 'jellyking') {   // 第五關：巨無霸水母——發光的大傘一縮一放、八條長觸手慢慢擺、裡面有一顆心
    const bellM = new THREE.MeshPhysicalNodeMaterial({ color: 0x5ad0ff, emissive: 0x124a6a, transparent: true, opacity: 0.6, roughness: 0.15, clearcoat: 1 });
    const bell = mesh(new THREE.SphereGeometry(3, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), bellM); g.add(bell);
    const inner = mesh(new THREE.SphereGeometry(1.2, 20, 14), glow(0xff6ad8, 3.5), 0, 0.6, 0); g.add(inner);
    const rim = mesh(new THREE.TorusGeometry(2.85, 0.12, 8, 64), glow(0x7affff, 5)); rim.rotation.x = Math.PI / 2; rim.position.y = -0.45; g.add(rim);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(k % 2 ? 0xffe27a : 0x7affff, 6), Math.cos(a) * 2.85, -0.45, Math.sin(a) * 2.85)); }
    const arms = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, arm = new THREE.Group(); arm.position.set(Math.cos(a) * 1.8, -0.5, Math.sin(a) * 1.8 - 0.4); g.add(arm);
      for (let j = 0; j < 6; j++) { const seg = mesh(new THREE.SphereGeometry(0.22 - j * 0.025, 8, 6), glow(j % 2 ? 0xc87aff : 0x7aa8ff, 2.2 + j * 0.3), 0, 0, -j * 0.75); arm.add(seg); }
      arms.push(arm);
    }
    g.userData.anim = (t) => {
      const p = 1 + Math.sin(t * 2.2) * 0.08; bell.scale.set(p, 1 / p, p); rim.scale.set(p, p, 1);
      inner.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
      arms.forEach((a, k) => { a.rotation.y = Math.sin(t * 1.3 + k) * 0.35; a.rotation.x = Math.sin(t * 1.1 + k * 2) * 0.15; });
    };
    g.userData.guns = [[0, 0.5], [-2.8, 0], [2.8, 0]];
  } else if (kind === 'fortress') {   // 第六關：鋼鐵要塞——八角形的大基地、四座會轉的砲塔、正中間的紅色核心有護盾門開開關關
    const armor = M(0x5a6273, { metalness: 0.85, roughness: 0.35 }), dark = M(0x262a33), orange = glow(0xff8a2a, 4);
    const base = mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.0, 8), armor); g.add(base);
    g.add(mesh(new THREE.CylinderGeometry(3.0, 3.4, 0.6, 8), dark, 0, 0.7, 0));
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), orange, Math.cos(a) * 4.0, 0.52, Math.sin(a) * 4.0)); }
    const core = mesh(new THREE.SphereGeometry(1.0, 20, 14), glow(0xff3030, 5), 0, 1.0, 0); g.add(core);
    const doors = [-1, 1].map((sx) => { const d = mesh(new THREE.BoxGeometry(1.2, 0.3, 2.4), armor, sx * 0.6, 1.55, 0); g.add(d); return d; });
    const turrets = [];
    for (const [x, z] of [[-2.8, 2.2], [2.8, 2.2], [-2.8, -2.2], [2.8, -2.2]]) {
      const tg = new THREE.Group(); tg.position.set(x, 0.9, z); g.add(tg);
      tg.add(mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 10), armor));
      for (const s of [-0.18, 0.18]) { const b = mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.3, 8), dark, s, 0.15, 0.7); b.rotation.x = Math.PI / 2; tg.add(b); }
      tg.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), orange, 0, 0.35, 0));
      turrets.push(tg);
    }
    g.userData.anim = (t) => {
      turrets.forEach((tg, k) => { tg.rotation.y = Math.sin(t * 0.9 + k * 1.6) * 0.8; });
      const open = Math.max(0, Math.sin(t * 0.7)); doors.forEach((d, k) => { d.position.x = (k ? 1 : -1) * (0.6 + open * 0.9); });
      core.scale.setScalar(1 + Math.sin(t * 6) * 0.05);
    };
    g.userData.guns = [[0, 0.5], [-2.8, 2.2], [2.8, 2.2]];
  } else {   // 第三關：日蝕——黑色的核心外面兩圈反著轉的環，環上有砲口
    g.add(mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshStandardNodeMaterial({ color: 0x080810, roughness: 0.15, metalness: 0.9 })));
    const halo = mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 48), glow(0xc56bff, 6)); halo.rotation.x = Math.PI / 2; g.add(halo);
    const r1 = new THREE.Group(), r2 = new THREE.Group(); g.add(r1, r2);
    r1.add(mesh(new THREE.TorusGeometry(3.0, 0.22, 8, 48), violet)); r1.rotation.x = Math.PI / 2;
    r2.add(mesh(new THREE.TorusGeometry(3.9, 0.14, 8, 56), steel)); r2.rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; r1.add(mesh(new THREE.SphereGeometry(0.28, 10, 8), glow(0xff5ad8, 4), Math.cos(a) * 3, Math.sin(a) * 3, 0)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; r2.add(mesh(new THREE.BoxGeometry(0.3, 0.3, 0.5), red, Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0)); }
    g.userData.anim = (t) => { r1.rotation.z = t * 0.6; r2.rotation.z = -t * 0.35; halo.scale.setScalar(1 + Math.sin(t * 4) * 0.04); };
    g.userData.guns = [[0, 0]];
    void red;
  }
  return g;
}
