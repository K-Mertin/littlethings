// 戰場地形：山丘（高度）、河流（走得慢，淺灘和橋走得快）、樹林（走得慢、可以擋箭）
// 地圖：x −120～120、z −80～80；藍軍（玩家）在 +z（靠鏡頭），紅軍在 −z。
// 城牆（walls）：一段段直線石牆 { x0, z0, x1, z1 }，厚 WALL.thick、高 WALL.h，走不過去；
// 城門（gates）：也是一段線 { x0, z0, x1, z1, hp }，守方（owner，預設藍軍 0）可以進出，攻方要把城門打破（hp 歸零）才能通過。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vec3, vec4, float, mix, smoothstep, positionWorld, normalWorld, mx_noise_float, time, sin, cos, uv, instancedArray, instanceIndex, positionGeometry, hash } from 'three/tsl';

export const MAP = { w: 240, h: 160 };
export const WALL = { thick: 3, h: 4.5 };

// 點到線段：距離、最近點的參數 t、從線段指向點的單位向量
function segInfo(px, pz, s) {
  const ax = s.x1 - s.x0, az = s.z1 - s.z0, L2 = ax * ax + az * az || 1;
  const t = Math.max(0, Math.min(1, ((px - s.x0) * ax + (pz - s.z0) * az) / L2));
  const qx = s.x0 + ax * t, qz = s.z0 + az * t, dx = px - qx, dz = pz - qz, d = Math.hypot(dx, dz);
  return { d, t, nx: d > 1e-6 ? dx / d : -az / Math.sqrt(L2), nz: d > 1e-6 ? dz / d : ax / Math.sqrt(L2) };
}
// 兩條線段有沒有交叉
function cross(ax, az, bx, bz, s) {
  const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  const d1 = o(ax, az, bx, bz, s.x0, s.z0), d2 = o(ax, az, bx, bz, s.x1, s.z1), d3 = o(s.x0, s.z0, s.x1, s.z1, ax, az), d4 = o(s.x0, s.z0, s.x1, s.z1, bx, bz);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

export class Terrain {
  constructor(def = {}) {
    this.hills = def.hills || [];
    this.river = def.river || null;      // { z, amp, f, w, fords: [x…], bridges: [x…] }
    this.forests = def.forests || [];    // [{ x, z, r }]
    this.walls = (def.walls || []).map((w) => ({ ...w }));
    this.gates = (def.gates || []).map((g) => ({ owner: 0, ...g, max: g.hp, cx: (g.x0 + g.x1) / 2, cz: (g.z0 + g.z1) / 2 }));
  }
  // ---------------- 城牆：哪些線段會擋住這一隊（team）
  blockers(team) {
    if (!this.walls.length) return null;
    return this.walls.concat(this.gates.filter((g) => g.hp > 0 && g.owner !== team));
  }
  segInfo(px, pz, s) { return segInfo(px, pz, s); }
  crosses(ax, az, bx, bz, list) { for (const s of list) if (cross(ax, az, bx, bz, s)) return s; return null; }
  // 站在城牆上面（守方的弓箭手）
  onWall(x, z) { for (const s of this.walls) if (segInfo(x, z, s).d < WALL.thick / 2 + 0.3) return true; return false; }
  riverOff(x, z) { const r = this.river; return r ? z - (r.z + r.amp * Math.sin(x * r.f)) : 1e9; }
  inRiver(x, z) { return this.river && Math.abs(this.riverOff(x, z)) < this.river.w; }
  crossing(x) { const r = this.river; return r && [...(r.fords || []), ...(r.bridges || [])].some((fx) => Math.abs(x - fx) < 6); }
  height(x, z) {
    let y = 0;
    for (const h of this.hills) { const d2 = ((x - h.x) ** 2 + (z - h.z) ** 2) / (h.r * h.r); y += h.h * Math.exp(-d2 * 2.2); }
    y += Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.09) * 0.6 + Math.sin(x * 0.19 + z * 0.13) * 0.25;
    if (this.river) {
      const d = Math.abs(this.riverOff(x, z)), w = this.river.w;
      const ford = (this.river.fords || []).some((fx) => Math.abs(x - fx) < 7);
      const depth = ford ? 0.45 : 1.6;
      if (d < w + 4) y -= depth * (1 - smooth(w - 1, w + 4, d));
    }
    return y;
  }
  forestAt(x, z) { return this.forests.some((f) => (x - f.x) ** 2 + (z - f.z) ** 2 < f.r * f.r); }
  // 移動速度倍率
  speedAt(x, z) {
    let k = 1;
    if (this.inRiver(x, z) && !this.crossing(x)) k *= this.river.deep ? 0.22 : 0.45;   // deep：很深的河，幾乎要游過去
    if (this.forestAt(x, z)) k *= 0.7;
    return k;
  }

  build(scene, { high }) {
    const g = new THREE.PlaneGeometry(MAP.w + 120, MAP.h + 120, high ? 240 : 150, high ? 170 : 110);
    g.rotateX(-Math.PI / 2);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, this.height(a.getX(i), a.getZ(i)));
    g.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
    const wp = positionWorld, n = mx_noise_float(wp.mul(0.08)).mul(0.5).add(0.5), n2 = mx_noise_float(wp.mul(0.6)).mul(0.5).add(0.5);
    const n3 = mx_noise_float(wp.mul(0.025).add(vec3(7, 0, 3))).mul(0.5).add(0.5);
    const grass = mix(mix(vec3(0.3, 0.45, 0.16), vec3(0.46, 0.56, 0.2), n), vec3(0.55, 0.55, 0.28), smoothstep(0.6, 0.8, n3).mul(0.5)).mul(mix(0.85, 1.08, n2));
    const dirt = vec3(0.47, 0.38, 0.26), rock = vec3(0.45, 0.43, 0.4);
    const slope = normalWorld.y;
    let c = mix(rock, grass, smoothstep(0.8, 0.92, slope));
    c = mix(dirt, c, smoothstep(-1.3, -0.95, wp.y));   // 河岸是泥土
    // 邊緣暗一點，讓戰場範圍清楚
    const edge = smoothstep(MAP.w / 2 - 6, MAP.w / 2 + 25, wp.x.abs()).max(smoothstep(MAP.h / 2 - 6, MAP.h / 2 + 25, wp.z.abs()));
    m.colorNode = mix(c, mix(vec3(0.2, 0.26, 0.1), c.mul(0.6), 0.4), edge);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
    this.mesh = mesh;

    // 河水
    if (this.river) {
      const r = this.river;
      const wg = new THREE.PlaneGeometry(MAP.w + 120, r.w * 2 + 8, 200, 1); wg.rotateX(-Math.PI / 2);
      const wa = wg.attributes.position;
      for (let i = 0; i < wa.count; i++) { const x = wa.getX(i); wa.setZ(i, wa.getZ(i) + r.z + r.amp * Math.sin(x * r.f)); wa.setY(i, -0.35); }
      const wm = new THREE.MeshStandardNodeMaterial({ color: 0x3a7fa8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.82 });
      wm.colorNode = mix(vec3(0.16, 0.42, 0.6), vec3(0.4, 0.68, 0.82), mx_noise_float(positionWorld.mul(0.15).add(vec3(time.mul(0.3), 0, 0))).mul(0.5).add(0.5));
      const water = new THREE.Mesh(wg, wm); scene.add(water);
      // 橋
      for (const bx of r.bridges || []) {
        const bz = r.z + r.amp * Math.sin(bx * r.f);
        const wood = new THREE.MeshStandardNodeMaterial({ color: 0x8a6238, roughness: 0.8 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, r.w * 2 + 6), wood); deck.position.set(bx, 0.15, bz); deck.castShadow = deck.receiveShadow = true; scene.add(deck);
        for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, r.w * 2 + 6), wood); rail.position.set(bx + s * 4.4, 0.7, bz); scene.add(rail); }
      }
    }

    if (this.walls.length) this.buildWalls(scene);
    this.buildGrass(scene, high);
    this.buildBackdrop(scene);

    // 樹林：InstancedMesh（樹幹＋兩層樹冠）
    const trees = [];
    for (const f of this.forests) {
      const n2 = Math.round(f.r * f.r * 0.12);
      for (let i = 0; i < n2; i++) {
        const ang = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * f.r;
        const x = f.x + Math.cos(ang) * d, z = f.z + Math.sin(ang) * d;
        trees.push({ x, z, y: this.height(x, z), s: 0.8 + Math.random() * 0.6 });
      }
    }
    if (trees.length) {
      const trunk = new THREE.CylinderGeometry(0.22, 0.3, 2.4, 6); trunk.translate(0, 1.2, 0);
      // 樹冠：幾顆凹凸不平的球疊在一起（闊葉樹），比圓錐像真的樹
      const blob = (r, x, y, z, seed) => { const g = new THREE.IcosahedronGeometry(r, 2); const p = g.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.18 * Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 2) * Math.sin(v.z * 3.3 + 1); v.multiplyScalar(k); p.setXYZ(i, v.x + x, v.y + y, v.z + z); }
        g.computeVertexNormals(); return g; };
      const crown = mergeGeometries([blob(1.7, 0, 3.6, 0, 1), blob(1.2, 0.9, 4.3, 0.3, 2), blob(1.25, -0.8, 4.4, -0.4, 3)].map((g) => g.toNonIndexed()));
      const crown2 = mergeGeometries([blob(1.05, 0.2, 5.3, 0.2, 4), blob(0.9, -0.5, 3.4, 1.0, 5)].map((g) => g.toNonIndexed()));
      const mk = (geo, color) => {
        const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardNodeMaterial({ color, roughness: 0.85 }), trees.length);
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
        trees.forEach((t, i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.x * 7.1); S.setScalar(t.s); M.compose(new THREE.Vector3(t.x, t.y, t.z), Q, S); im.setMatrixAt(i, M); });
        im.castShadow = true; im.receiveShadow = true; scene.add(im); return im;
      };
      mk(trunk, 0x5a3f27); mk(crown, 0x2d5a28); mk(crown2, 0x3f6e31);
    }
  }
}

// 草叢、小花（自己做 instancing：位置放在 instancedArray，positionNode 加上去並隨風擺）
Terrain.prototype.buildGrass = function (scene, high) {
  const N = high ? 90000 : 32000, data = new Float32Array(N * 4);
  let n = 0;
  for (let tries = 0; n < N && tries < N * 3; tries++) {
    const x = (Math.random() - 0.5) * (MAP.w + 70), z = (Math.random() - 0.5) * (MAP.h + 70);
    const y = this.height(x, z);
    if (y < -0.55 || this.forestAt(x, z) && Math.random() < 0.6) continue;   // 河裡不長
    data.set([x, y, z, Math.random() * 6.28], n * 4); n++;
  }
  const D = instancedArray(data, 'vec4');
  // 一叢 = 3 片交叉的細三角形
  const pos = [];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26, c = Math.cos(a), s = Math.sin(a), w = 0.05, h = 0.32 + (k % 3) * 0.1;
    const ox = Math.cos(k * 2.4) * 0.12, oz = Math.sin(k * 2.4) * 0.12, lean = 0.12;
    pos.push(-w * c + ox, 0, -w * s + oz, w * c + ox, 0, w * s + oz, ox + lean * Math.cos(k * 2.4), h, oz + lean * Math.sin(k * 2.4));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
  const d = D.element(instanceIndex), hh = hash(instanceIndex), sz = hh.mul(0.8).add(0.7);
  const lp = positionGeometry.mul(sz), ca = cos(d.w), sa = sin(d.w);
  const wind = sin(time.mul(1.7).add(d.x.mul(0.15)).add(d.z.mul(0.1))).mul(0.12).add(0.06).mul(lp.y);
  m.positionNode = vec3(lp.x.mul(ca).sub(lp.z.mul(sa)).add(wind), lp.y, lp.x.mul(sa).add(lp.z.mul(ca)).add(wind.mul(0.5))).add(d.xyz);
  const tip = positionGeometry.y.div(0.5).clamp(0, 1);
  const base = mix(vec3(0.3, 0.44, 0.15), vec3(0.45, 0.56, 0.2), hh);
  // 少數是小花：頂端變成白、黃、紫
  const flower = hash(instanceIndex.add(77)).lessThan(0.04);
  const fc = mix(mix(vec3(1, 0.95, 0.85), vec3(1, 0.85, 0.2), hash(instanceIndex.add(5)).step(0.5)), vec3(0.75, 0.5, 1), hash(instanceIndex.add(9)).step(0.75));
  m.colorNode = flower.select(mix(base, fc, tip.pow(4)), mix(base.mul(0.75), base.mul(1.25).add(vec3(0.04, 0.03, 0)), tip));
  const mesh = new THREE.Mesh(g, m); mesh.count = n; mesh.frustumCulled = false; mesh.receiveShadow = true;
  scene.add(mesh);
  // 石頭
  const rocks = [];
  for (let i = 0; i < 160; i++) {
    const x = (Math.random() - 0.5) * (MAP.w + 60), z = (Math.random() - 0.5) * (MAP.h + 60);
    if (this.inRiver(x, z)) continue;
    rocks.push([x, this.height(x, z), z, 0.3 + Math.random() ** 3 * 1.4]);
  }
  const rg = new THREE.DodecahedronGeometry(1, 0);
  const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardNodeMaterial({ color: 0x8a8580, roughness: 0.95, flatShading: true }), rocks.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  rocks.forEach(([x, y, z, s2], i) => { E.set(Math.random(), Math.random() * 6, Math.random()); Q.setFromEuler(E); M.compose(new THREE.Vector3(x, y + s2 * 0.2, z), Q, new THREE.Vector3(s2, s2 * 0.6, s2 * 0.9)); rm.setMatrixAt(i, M); });
  rm.castShadow = rm.receiveShadow = true; scene.add(rm);
  void vec4; void float;
};

// 背景：天空漸層、遠方的山、幾朵雲
Terrain.prototype.buildBackdrop = function (scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
  const dy = positionWorld.sub(vec3(0, 0, 0)).normalize().y;
  sky.material.colorNode = mix(vec3(0.66, 0.8, 0.9), vec3(0.28, 0.5, 0.82), smoothstep(0.0, 0.5, dy));
  scene.add(sky);
  // 地圖外面的大草原（接到遠山，拉遠時才不會看到地面的邊）
  const om = new THREE.MeshStandardNodeMaterial({ roughness: 1 });
  om.colorNode = mix(vec3(0.17, 0.24, 0.08), vec3(0.24, 0.29, 0.11), mx_noise_float(positionWorld.mul(0.02)).mul(0.5).add(0.5));
  const outer = new THREE.Mesh(new THREE.CircleGeometry(345, 48), om);
  outer.rotation.x = -Math.PI / 2; outer.position.y = -1.2; scene.add(outer);
  // 遠山：一圈鋸齒狀的環，半徑 330，被霧蓋成藍灰色
  const seg = 160, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, R = 330;
    const h = 22 + Math.sin(a * 5) * 10 + Math.sin(a * 13 + 1) * 7 + Math.sin(a * 31) * 3;
    pos.push(Math.cos(a) * R, -5, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R);
    if (i < seg) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setIndex(idx); mg.computeVertexNormals();
  const mm = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  mm.colorNode = mix(vec3(0.35, 0.45, 0.4), vec3(0.55, 0.62, 0.7), positionWorld.y.div(35).clamp(0, 1));
  scene.add(new THREE.Mesh(mg, mm));
  // 雲：很大的淡白色光團
  const cm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const f = smoothstep(0.5, 0.1, uv().sub(0.5).length());
  cm.colorNode = vec3(1); cm.opacityNode = f.mul(0.55);
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, R = 260 + Math.random() * 200;
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cm);
      c.position.set(Math.cos(a) * R + (Math.random() - 0.5) * 50, 90 + Math.random() * 40, Math.sin(a) * R + (Math.random() - 0.5) * 50);
      c.scale.set(60 + Math.random() * 50, 25 + Math.random() * 15, 1); c.lookAt(0, c.position.y, 0);
      scene.add(c);
    }
  }
};

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
void sin; void uv;

// 城牆：石牆（磚縫用噪聲畫）＋上面一排城垛＋每隔一段一座塔；城門：木門（兩片門板、鐵條）＋門樓，破了換成倒在地上的碎木板
Terrain.prototype.buildWalls = function (scene) {
  const { thick, h } = WALL;
  const stone = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 });
  { const p = positionWorld, rows = p.y.mul(2.2).floor(), off = rows.mod(2).mul(0.5);
    const bx = p.x.add(p.z).mul(0.9).add(off).fract(), by = p.y.mul(2.2).fract();
    const joint = smoothstep(0.04, 0.0, bx.min(bx.oneMinus())).max(smoothstep(0.06, 0.0, by.min(by.oneMinus())));
    const n = mx_noise_float(p.mul(0.7)).mul(0.5).add(0.5);
    stone.colorNode = mix(mix(vec3(0.52, 0.5, 0.46), vec3(0.64, 0.61, 0.55), n), vec3(0.3, 0.29, 0.27), joint.mul(0.8)); }
  const parts = [], towers = [];
  const box = (w, hh, d, x, y, z, ry) => { const g = new THREE.BoxGeometry(w, hh, d); g.rotateY(ry); g.translate(x, y, z); parts.push(g.toNonIndexed()); };
  for (const s of this.walls) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz) + Math.PI / 2, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    // 牆身分成幾段，每段底下跟著地面高度
    const seg = Math.max(1, Math.round(L / 8));
    for (let k = 0; k < seg; k++) {
      const t0 = k / seg, t1 = (k + 1) / seg, cx = s.x0 + dx * (t0 + t1) / 2, cz = s.z0 + dz * (t0 + t1) / 2, gy = this.height(cx, cz);
      box(L / seg + 0.05, h + 2, thick, cx, gy - 1 + (h + 2) / 2, cz, ry);
    }
    // 城垛：牆頂外側（攻方那一邊，−z）一排一排的小方塊，內側一道矮牆
    for (let d = 0.8; d < L - 0.5; d += 1.7) {
      const x = s.x0 + ux * d, z = s.z0 + uz * d, gy = this.height(x, z);
      box(1, 1.1, 0.5, x - nx * (thick / 2 - 0.25), gy + h + 0.55, z - nz * (thick / 2 - 0.25), ry);
    }
    for (let d = 0; d < L; d += 8) { const x = s.x0 + ux * (d + 4), z = s.z0 + uz * (d + 4); box(Math.min(8, L - d), 0.5, 0.35, x + nx * (thick / 2 - 0.18), this.height(x, z) + h + 0.25, z + nz * (thick / 2 - 0.18), ry); }
    // 塔：兩端，和中間每隔 40 公尺
    for (let d = 0; d <= L; d += 40) towers.push([s.x0 + ux * Math.min(d, L), s.z0 + uz * Math.min(d, L)]);
    towers.push([s.x1, s.z1]);
  }
  for (const g of this.gates) towers.push([g.x0, g.z0], [g.x1, g.z1]);
  const seen = new Set();
  for (const [x, z] of towers) {
    if (Math.abs(x) > 118 || Math.abs(z) > 78) continue;
    const key = Math.round(x) + ',' + Math.round(z); if (seen.has(key)) continue; seen.add(key);
    const gy = this.height(x, z);
    box(5, h + 5, 5, x, gy - 1 + (h + 5) / 2, z, 0);
    for (const [ox, oz] of [[-2, -2], [0, -2], [2, -2], [-2, 2], [0, 2], [2, 2], [-2, 0], [2, 0]]) box(0.9, 1, 0.9, x + ox, gy + h + 4.5, z + oz, 0);
  }
  const wallMesh = new THREE.Mesh(mergeGeometries(parts), stone); wallMesh.castShadow = wallMesh.receiveShadow = true; scene.add(wallMesh);
  // 城門
  const wood = new THREE.MeshStandardNodeMaterial({ color: 0x6e4a2a, roughness: 0.85 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a3a3e, metalness: 0.7, roughness: 0.45 });
  this.gateMeshes = this.gates.map((g) => {
    const dx = g.x1 - g.x0, dz = g.z1 - g.z0, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz) + Math.PI / 2, gy = this.height(g.cx, g.cz);
    const grp = new THREE.Group(); grp.position.set(g.cx, gy, g.cz); grp.rotation.y = ry; scene.add(grp);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(L + 1, 2.2, thick + 0.4), stone); lintel.position.y = h + 0.6; lintel.castShadow = true; grp.add(lintel);
    const doors = new THREE.Group(); grp.add(doors);
    for (const sx of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(L / 2 - 0.1, h - 0.4, 0.5), wood); d.position.set(sx * L / 4, (h - 0.4) / 2, 0); d.castShadow = true; doors.add(d);
      for (const y of [0.9, h / 2, h - 1.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(L / 2 - 0.3, 0.22, 0.6), iron); b.position.set(sx * L / 4, y, 0); doors.add(b); }
    }
    // 破掉以後：幾片木板倒在地上
    const debris = new THREE.Group(); debris.visible = false; grp.add(debris);
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6 + (k % 3) * 0.5, 0.15, 2.2), wood); p.position.set((k - 2.5) * 1.6, 0.15, (k % 2 ? 1 : -1.5)); p.rotation.set(0, k * 0.9, (k % 2) * 0.3); debris.add(p); }
    return { doors, debris, grp, g, shake: 0 };
  });
};
