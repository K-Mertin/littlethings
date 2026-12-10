// 深淵熱泉：從海溝裡的「深淵裂縫」潛進去的新海域（座標放在很遠的 x = AX，跟原本的海底不會互相看到）
// 很深、全黑（要開燈），四座冒黑煙的熱泉煙囪、黃白色的細菌墊、管蟲叢、會一閃一閃的發光浮游生物；
// 五種新生物（雪人蟹、鐵甲蝸牛、吸血鬼烏賊、深海龍魚、大王具足蟲）和 6 顆可以收集的熱泉礦石。
import * as THREE from 'three';
import {
  Fn, uniform, float, vec3, mix, smoothstep, sin, time, hash, uv, fract, length, max,
  positionGeometry, instanceIndex, billboarding, mx_noise_float, mx_worley_noise_float, positionWorld,
} from 'three/tsl';
import { mergeGeos, rng } from './world.js';

export const AX = 700, AZ = 0, AR = 62;   // 深淵中心和可以走的範圍（±62）
export const inAbyss = (x) => x > AX - 200;
const VENTS = [[-18, -10, 13], [14, 8, 10], [-4, 30, 15], [26, -28, 9]];   // 熱泉煙囪：本地 x, z, 高度

// ---------------------------------------------------------------- 地形高度（CPU）
function h2(x, z) { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vn(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vn(x * f, z * f); f *= 2.03; a *= 0.5; } return s; }
export function abyssFloor(x, z) {
  const lx = x - AX, lz = z - AZ;
  let y = -152 + (fbm(lx * 0.03 + 3, lz * 0.03) - 0.5) * 10 + (fbm(lx * 0.12, lz * 0.12 + 5) - 0.5) * 2.2;
  for (const [vx, vz] of VENTS) y += 5 * Math.exp(-((lx - vx) ** 2 + (lz - vz) ** 2) / 70);   // 熱泉附近堆起來的小丘
  const e = Math.max(Math.abs(lx), Math.abs(lz));
  y += Math.max(0, e - 58) ** 1.6 * 0.9;   // 四周是陡陡的岩壁
  return y;
}

export function buildAbyss(scene, { high }) {
  const A = { group: new THREE.Group(), poi: [], ores: [], creatures: [], vents: [] };
  const G = A.group; G.visible = false; scene.add(G);
  const R = rng(777);
  const WX = (lx) => AX + lx, WZ = (lz) => AZ + lz;

  // ---------------- 地形：黑色的玄武岩（枕狀熔岩），熱泉附近一圈黃白色的細菌墊和硫磺
  {
    const g = new THREE.PlaneGeometry(150, 150, 150, 150); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), lz = p.getZ(i), y = abyssFloor(WX(lx), WZ(lz)); p.setY(i, y);
      let c = [0.17, 0.155, 0.165]; const n = fbm(lx * 0.4, lz * 0.4);
      for (const [vx, vz] of VENTS) {
        const d = Math.hypot(lx - vx, lz - vz);
        const mat = Math.max(0, 1 - d / 10) * (n > 0.42 ? 1 : 0.35);   // 一塊一塊的細菌墊
        const sul = Math.max(0, 1 - d / 4);
        c = [c[0] + (0.72 - c[0]) * mat, c[1] + (0.66 - c[1]) * mat, c[2] + (0.45 - c[2]) * mat];
        c = [c[0] + (0.75 - c[0]) * sul * 0.8, c[1] + (0.62 - c[1]) * sul * 0.8, c[2] + (0.12 - c[2]) * sul * 0.8];
      }
      col.set(c, i * 3);
    }
    g.translate(AX, 0, AZ); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.92 });
    // 枕狀熔岩：一顆顆圓圓的岩塊，中間的縫比較黑
    m.colorNode = Fn(() => { const w = mx_worley_noise_float(positionWorld.xz.mul(0.35)); return vec3(1).mul(smoothstep(0.05, 0.3, w).mul(0.55).add(0.45)); })().mul(1);
    const t = new THREE.Mesh(g, m); t.receiveShadow = true; G.add(t);
  }

  // ---------------- 熱泉煙囪：疊起來凹凸不平的黑色煙囪，頂端橘紅發光、冒黑煙、上面的熱水會晃
  const chimM = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  chimM.colorNode = mix(vec3(0.06, 0.05, 0.05), vec3(0.32, 0.18, 0.08), smoothstep(0.55, 0.8, mx_noise_float(positionWorld.mul(0.9))));
  const lipM = new THREE.MeshBasicNodeMaterial(); lipM.colorNode = vec3(2.2, 0.7, 0.15).mul(sin(time.mul(3)).mul(0.15).add(0.85));
  for (const [vx, vz, H] of VENTS) {
    const x = WX(vx), z = WZ(vz), y = abyssFloor(x, z), parts = [];
    let hy = 0;
    for (let k = 0; hy < H; k++) {
      const h = 1.4 + R() * 1.4, r0 = Math.max(0.5, 1.6 - hy / H * 1.1), c = new THREE.CylinderGeometry(r0 * (0.7 + R() * 0.2), r0, h, 9, 2);
      const pa = c.attributes.position; for (let i = 0; i < pa.count; i++) { const k2 = 1 + (R() - 0.5) * 0.25; pa.setX(i, pa.getX(i) * k2); pa.setZ(i, pa.getZ(i) * k2); }
      c.translate((R() - 0.5) * 0.3, hy + h / 2, (R() - 0.5) * 0.3); parts.push(c); hy += h * 0.92;
    }
    const geo = mergeGeos(parts); geo.computeVertexNormals();
    const ch = new THREE.Mesh(geo, chimM); ch.position.set(x, y - 0.3, z); ch.castShadow = high; G.add(ch);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 6, 14), lipM); lip.rotation.x = Math.PI / 2; lip.position.set(x, y + hy - 0.2, z); G.add(lip);
    A.vents.push({ p: new THREE.Vector3(x, y + hy, z), base: new THREE.Vector3(x, y, z), lx: vx, lz: vz });
    // 黑煙
    const N = 140, sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const life = fract(time.mul(0.16).add(hash(instanceIndex)));
    const off = vec3(hash(instanceIndex.add(3)).sub(0.5).mul(life.mul(6).add(0.3)), life.mul(24), hash(instanceIndex.add(7)).sub(0.5).mul(life.mul(6).add(0.3)));
    sm.positionNode = positionGeometry.mul(life.mul(3.5).add(0.7)).add(vec3(x, y + hy, z)).add(off);
    sm.vertexNode = billboarding();
    sm.colorNode = mix(vec3(0.9, 0.35, 0.1), vec3(0.05, 0.05, 0.06), smoothstep(0, 0.12, life));
    sm.opacityNode = smoothstep(0.5, 0, uv().sub(0.5).length()).mul(float(1).sub(life)).mul(0.55);
    const smoke = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm); smoke.count = N; smoke.frustumCulled = false; G.add(smoke);
    // 熱氣：煙囪口上面一團會晃的淡橘色亮光（熱水把光扭曲的感覺）
    const hm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const wob = mx_noise_float(vec3(positionGeometry.x.mul(3), positionGeometry.y.mul(2).sub(time.mul(2.5)), positionGeometry.z.mul(3)));
    hm.colorNode = vec3(1, 0.45, 0.12).mul(smoothstep(0.1, 0.7, wob.mul(0.5).add(0.5))).mul(smoothstep(3.2, 0, positionGeometry.y)).mul(0.18);
    const haze = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 3.2, 12, 4, true).translate(0, 1.6, 0), hm); haze.position.set(x, y + hy, z); G.add(haze);
    A.solid = A.solid || []; A.solid.push({ p: new THREE.Vector3(x, y + hy / 2, z), r: 1.7, h: hy });
    // 熱泉的冒泡（從地上的小洞一直冒）
  }
  // 兩盞跟著最近煙囪的橘光（不要每座煙囪都放燈，太耗效能）
  // 一點點很淡的藍光，讓生物和地形在沒開燈時也看得出輪廓（開燈才看得清楚）
  G.add(new THREE.HemisphereLight(0x3a6a96, 0x2a1410, 0.5));
  A.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xff6a22, 220, 36, 1.4); G.add(l); return l; });

  // ---------------- 管蟲叢（熱泉旁邊）
  {
    const tg = new THREE.CylinderGeometry(0.07, 0.09, 1, 8, 6); tg.translate(0, 0.5, 0);
    const tubeM = new THREE.MeshStandardNodeMaterial({ roughness: 0.55 });
    tubeM.colorNode = mix(vec3(0.9, 0.88, 0.82), vec3(0.6, 0.55, 0.48), smoothstep(0.6, 0.95, sin(positionGeometry.y.mul(40)).mul(0.5).add(0.5)));
    const plumeParts = []; const RR = rng(9);
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, L = 0.3 + RR() * 0.1, f = new THREE.PlaneGeometry(0.05, L, 1, 2); f.translate(0, L / 2, 0); f.rotateX(0.3 + RR() * 0.3); f.rotateY(a); plumeParts.push(f); }
    const pg = mergeGeos(plumeParts);
    const pm = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, side: THREE.DoubleSide });
    pm.colorNode = vec3(0.85, 0.08, 0.1); pm.emissiveNode = vec3(0.4, 0.02, 0.02).mul(sin(time.mul(1.4).add(hash(instanceIndex).mul(6))).mul(0.3).add(0.7));
    const NT = 46 * VENTS.length, tubes = new THREE.InstancedMesh(tg, tubeM, NT), plumes = new THREE.InstancedMesh(pg, pm, NT);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); let n = 0;
    for (const [vx, vz] of VENTS) for (let i = 0; i < 46; i++) {
      const a = R() * Math.PI * 2, d = 2.2 + R() * 5, h = 0.7 + R() * 2.4, x = WX(vx + Math.cos(a) * d), z = WZ(vz + Math.sin(a) * d), y = abyssFloor(x, z);
      Q.setFromEuler(E.set((R() - 0.5) * 0.25, 0, (R() - 0.5) * 0.25));
      M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, h, 1)); tubes.setMatrixAt(n, M);
      M.compose(new THREE.Vector3(x, y + h, z), Q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.9 + R() * 0.4)); plumes.setMatrixAt(n, M); n++;
    }
    tubes.castShadow = high; G.add(tubes, plumes);
  }

  // ---------------- 發光浮游生物：一顆顆藍綠色的小光點，會一閃一閃；潛艇經過的地方會被「驚醒」變亮
  A.subU = uniform(new THREE.Vector3());
  {
    const N = high ? 1400 : 700, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = vec3(hash(instanceIndex), hash(instanceIndex.add(11)), hash(instanceIndex.add(23)));
    const drift = vec3(sin(time.mul(0.2).add(s.x.mul(20))).mul(0.6), sin(time.mul(0.15).add(s.y.mul(17))).mul(0.5), sin(time.mul(0.18).add(s.z.mul(13))).mul(0.6));
    const wp = vec3(s.x.sub(0.5).mul(124).add(AX), s.y.mul(34).sub(152), s.z.sub(0.5).mul(124).add(AZ)).add(drift);
    m.positionNode = positionGeometry.add(wp);
    m.vertexNode = billboarding();
    const near = smoothstep(9, 2, length(wp.sub(A.subU)));
    const tw = sin(time.mul(hash(instanceIndex.add(5)).mul(3).add(1)).add(s.x.mul(40))).mul(0.5).add(0.5);
    const c = mix(vec3(0.15, 0.9, 1), vec3(0.4, 1, 0.55), s.z);
    m.colorNode = c.mul(tw.mul(tw).mul(0.9).add(0.1).add(near.mul(3)));
    m.opacityNode = smoothstep(0.5, 0.05, uv().sub(0.5).length());
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), m); sp.count = N; sp.frustumCulled = false; G.add(sp);
  }

  // ---------------- 熱泉礦石：6 叢發光的結晶（靠近就收進背包）
  {
    const spots = [[-12, -16], [20, 14], [2, 38], [32, -22], [-40, 30], [44, 44]];
    const cm = new THREE.MeshStandardNodeMaterial({ roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 });
    cm.colorNode = vec3(0.2, 0.9, 0.75);
    cm.emissiveNode = vec3(0.15, 1.3, 0.9).mul(sin(time.mul(2.2).add(positionWorld.x)).mul(0.35).add(0.75));
    spots.forEach(([lx, lz], i) => {
      const g = new THREE.Group(), x = WX(lx), z = WZ(lz), y = abyssFloor(x, z);
      for (let k = 0; k < 6; k++) {
        const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), cm);
        c.scale.set(0.6 + R() * 0.3, 1.6 + R() * 1.6, 0.6 + R() * 0.3);
        c.position.set((R() - 0.5) * 0.9, 0.35, (R() - 0.5) * 0.9); c.rotation.set((R() - 0.5) * 0.8, R() * 3, (R() - 0.5) * 0.8); g.add(c);
      }
      g.position.set(x, y, z); G.add(g);
      A.ores.push({ i, obj: g, p: new THREE.Vector3(x, y + 0.8, z) });
    });
  }

  // ---------------- 傳送用的裂縫（回去的那一個）：地上一圈發藍光的環，中間黑黑的
  A.exit = new THREE.Vector3(WX(0), 0, WZ(-54)); A.exit.y = abyssFloor(A.exit.x, A.exit.z);
  G.add(makePortal(A.exit));

  buildAbyssCreatures(A, R, high);
  // 每一格
  A.update = (t, dt, subPos) => {
    A.subU.value.copy(subPos);
    // 橘光放在最近的兩座煙囪
    const vs = [...A.vents].sort((a, b) => a.p.distanceToSquared(subPos) - b.p.distanceToSquared(subPos));
    A.lights.forEach((l, k) => { l.position.copy(vs[k].p).add(new THREE.Vector3(0, 1.5, 0)); l.intensity = 210 + Math.sin(t * 7 + k * 2) * 25 + Math.sin(t * 13.3) * 15; });
    for (const o of A.ores) if (o.obj.visible) o.obj.rotation.y += dt * 0.3;
    for (const c of A.creatures) c.update(t, dt);
  };
  return A;
}

// 傳送裂縫：地上一圈會轉的藍光環＋往上飄的光點
export function makePortal(p) {
  const g = new THREE.Group(); g.position.copy(p);
  const ringM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const a = uv().x;
  ringM.colorNode = vec3(0.3, 0.75, 1.6).mul(sin(a.mul(40).sub(time.mul(4))).mul(0.3).add(0.8));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.18, 8, 48), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(2.9, 32), new THREE.MeshBasicNodeMaterial({ color: 0x000006 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.25; g.add(hole);
  const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const life = fract(time.mul(0.3).add(hash(instanceIndex)));
  const ang = hash(instanceIndex.add(9)).mul(6.283);
  sm.positionNode = positionGeometry.add(vec3(sin(ang).mul(2.8), life.mul(9).add(0.3), sin(ang.add(1.571)).mul(2.8)));
  sm.vertexNode = billboarding();
  sm.colorNode = vec3(0.4, 0.8, 1.6).mul(float(1).sub(life));
  sm.opacityNode = smoothstep(0.5, 0, uv().sub(0.5).length());
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), sm); sp.count = 60; sp.frustumCulled = false; g.add(sp);
  return g;
}

// ---------------------------------------------------------------- 深淵的五種生物
function buildAbyssCreatures(A, R, high) {
  const G = A.group, W = (x) => AX + x, Z = (z) => AZ + z;
  const std = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.6, ...o });
  const glowM = (c, k = 3) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = vec3(...new THREE.Color(c).toArray()).mul(k).mul(sin(time.mul(2.5)).mul(0.25).add(0.85)); return m; };
  const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = high; g.add(o); return o; };

  // ---------------- 雪人蟹：白色身體、手上長滿細毛（毛裡養細菌當食物），會在熱泉旁邊揮手「跳舞」
  {
    const [vx, vz] = VENTS[0], crabs = [];
    const body = std(0xe8e2d0, { roughness: 0.8 }), hairM = std(0xf2ead0, { roughness: 1 });
    // 毛：很多根細細的小棍子合成一塊
    const hairs = []; const RR = rng(31);
    for (let i = 0; i < 70; i++) { const h = new THREE.BoxGeometry(0.02, 0.22 + RR() * 0.12, 0.02); h.rotateZ((RR() - 0.5) * 1.2); h.rotateX((RR() - 0.5) * 1.2); h.translate((RR() - 0.5) * 0.18, (RR() - 0.5) * 0.18, RR() * 0.7); hairs.push(h); }
    const hairG = mergeGeos(hairs);
    for (let k = 0; k < 6; k++) {
      const g = new THREE.Group(); G.add(g);
      add(g, new THREE.SphereGeometry(0.5, 14, 10).scale(1, 0.75, 1.1), body, 0, 0.42, 0);
      for (const s of [-1, 1]) {
        for (let l = 0; l < 3; l++) { const leg = add(g, new THREE.CylinderGeometry(0.05, 0.03, 0.8, 5).translate(0, -0.4, 0), body, s * 0.4, 0.42, -0.3 + l * 0.3); leg.rotation.z = s * 0.75; }   // 腳往外、往下撐
        const arm = new THREE.Group(); arm.position.set(s * 0.35, 0.4, 0.45); g.add(arm);
        add(arm, new THREE.CylinderGeometry(0.06, 0.07, 0.6, 6).rotateX(Math.PI / 2).translate(0, 0, 0.3), body);
        add(arm, hairG, hairM, 0, 0, 0.35);
        add(arm, new THREE.BoxGeometry(0.12, 0.08, 0.3).translate(0, 0, 0.75), body);
        g.userData['arm' + s] = arm;
      }
      for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.04, 6, 4), std(0x111111), s * 0.15, 0.48, 0.55);
      g.scale.setScalar(1.7);
      const a0 = k / 6 * Math.PI * 2, r = 3.5 + R() * 1.5;
      crabs.push({ g, a0, r, ph: R() * 6 });
    }
    const center = new THREE.Vector3(W(vx), 0, Z(vz)); center.y = abyssFloor(center.x, center.z) + 0.5;
    A.creatures.push({
      id: 'yeticrab', obj: { position: center }, r: 9,
      update(t) {
        for (const c of crabs) {
          const a = c.a0 + Math.sin(t * 0.2 + c.ph) * 0.3, x = center.x + Math.cos(a) * c.r, z = center.z + Math.sin(a) * c.r;
          c.g.position.set(x, abyssFloor(x, z) + Math.abs(Math.sin(t * 3 + c.ph)) * 0.05, z); c.g.rotation.y = Math.atan2(center.x - x, center.z - z);
          // 揮手跳舞：兩隻手輪流舉高放低
          c.g.userData['arm-1'].rotation.x = -0.4 + Math.sin(t * 2.4 + c.ph) * 0.6; c.g.userData.arm1.rotation.x = -0.4 + Math.sin(t * 2.4 + c.ph + Math.PI) * 0.6;
        }
      },
    });
  }

  // ---------------- 鐵甲蝸牛（鱗角腹足蝸牛）：殼和腳上的鱗片含鐵，黑黑亮亮的，在煙囪腳下慢慢爬
  {
    const [vx, vz] = VENTS[1], snails = [];
    const ironM = std(0x2b2a2c, { metalness: 0.85, roughness: 0.35 });
    const shellParts = []; for (let i = 0; i < 9; i++) { const a = i * 0.75, r = 0.42 * Math.pow(0.84, i); const s = new THREE.SphereGeometry(r, 10, 8); s.translate(Math.cos(a) * (0.4 - i * 0.035), 0.42 + i * 0.05, Math.sin(a) * (0.4 - i * 0.035) - 0.1); shellParts.push(s); }
    const shellG = mergeGeos(shellParts);
    const scaleParts = []; for (let i = 0; i < 26; i++) { const b = new THREE.BoxGeometry(0.16, 0.03, 0.14); b.rotateX(-0.5); const s = i % 2 ? 1 : -1; b.translate(s * (0.18 + (i % 3) * 0.05), 0.12, -0.35 + Math.floor(i / 2) * 0.06); scaleParts.push(b); }
    const scaleG = mergeGeos(scaleParts);
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group(); G.add(g);
      add(g, new THREE.SphereGeometry(0.3, 12, 8).scale(1.1, 0.4, 2.0), std(0x3a2f2a, { roughness: 0.7 }), 0, 0.1, 0.05);
      add(g, shellG, ironM); add(g, scaleG, ironM);
      for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.02, 0.03, 0.35, 5).rotateX(1.1).translate(s * 0.12, 0.2, 0.62), std(0x3a2f2a));
      g.scale.setScalar(1.6); snails.push({ g, a0: k * 1.6, r: 2.3 + k * 0.2 });
    }
    const center = new THREE.Vector3(W(vx), 0, Z(vz)); center.y = abyssFloor(center.x, center.z) + 0.5;
    A.creatures.push({
      id: 'snail', obj: { position: center }, r: 7,
      update(t) { for (const s of snails) { const a = s.a0 + t * 0.05, x = center.x + Math.cos(a) * s.r, z = center.z + Math.sin(a) * s.r; s.g.position.set(x, abyssFloor(x, z) + 0.05, z); s.g.rotation.y = -a; } },
    });
  }

  // ---------------- 吸血鬼烏賊：深紅黑色、一對大大的藍眼睛，八隻腳中間連著像披風的蹼，腳尖會發光；耳朵一樣的鰭一直拍
  {
    const g = new THREE.Group(); G.add(g);
    const skin = std(0x4a0a14, { roughness: 0.5 });
    add(g, new THREE.SphereGeometry(0.7, 16, 12).scale(1, 1, 1.6), skin, 0, 0, -0.4);
    const fins = [-1, 1].map((s) => { const f = add(g, new THREE.CircleGeometry(0.55, 12, 0, Math.PI).rotateZ(-s * Math.PI / 2), std(0x5a1020, { side: THREE.DoubleSide }), s * 0.6, 0, -1.2); return f; });
    for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(0.2, 12, 10), glowM(0x4fc8ff, 2.2), s * 0.42, 0.18, 0.45); add(g, new THREE.SphereGeometry(0.09, 8, 6), std(0x000000), s * 0.5, 0.2, 0.58); }
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 16, 3, true).rotateX(Math.PI / 2).translate(0, 0, 1.1), std(0x380810, { side: THREE.DoubleSide }));
    g.add(skirt);
    const tips = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, t = add(g, new THREE.SphereGeometry(0.08, 6, 4), glowM(0x7ff0ff, 4), Math.cos(a) * 1.25, Math.sin(a) * 1.25, 1.9); tips.push(t); }
    g.scale.setScalar(1.15);
    const c0 = new THREE.Vector3(W(-26), -140, Z(14));
    A.creatures.push({
      id: 'vampsquid', obj: g, r: 9,
      update(t) {
        const a = t * 0.08; g.position.set(c0.x + Math.cos(a) * 12, c0.y + Math.sin(t * 0.5) * 1.5, c0.z + Math.sin(a) * 12);
        g.rotation.y = -a + Math.PI; // 沿著圓圈游（往後倒退游，腳在後面）
        const p = Math.sin(t * 2.2); fins.forEach((f, k) => { f.rotation.y = (k ? 1 : -1) * p * 0.5; });
        skirt.scale.set(1 + p * 0.12, 1 + p * 0.12, 1 - p * 0.08);
        tips.forEach((tp, k) => { tp.visible = Math.sin(t * 3 + k) > -0.4; });
      },
    });
  }

  // ---------------- 深海龍魚：黑色細長的身體一節一節扭動，兩邊一排藍色小燈，下巴垂著一根前端發光的鬚，滿嘴尖牙
  {
    const g = new THREE.Group(); G.add(g);
    const black = std(0x0b0b10, { roughness: 0.3, metalness: 0.4 }), segs = [];
    for (let i = 0; i < 12; i++) {
      const r = 0.32 * (1 - i / 14) + 0.05, s = new THREE.Group(); g.add(s);
      add(s, new THREE.SphereGeometry(r, 10, 8).scale(1, 1, 2.4), black);
      for (const sd of [-1, 1]) add(s, new THREE.SphereGeometry(0.045, 6, 4), glowM(0x3fa8ff, 3.5), sd * r * 0.95, -r * 0.35, 0);
      segs.push(s);
    }
    const head = segs[0];
    for (let k = 0; k < 6; k++) add(head, new THREE.ConeGeometry(0.025, 0.22, 4).rotateX(Math.PI), std(0xe8f2ff, { roughness: 0.2 }), (k - 2.5) * 0.06, -0.12, 0.6);
    add(head, new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4).translate(0, -0.6, 0), black, 0, -0.2, 0.35);
    add(head, new THREE.SphereGeometry(0.08, 8, 6), glowM(0xff5ad8, 5), 0, -1.4, 0.35);
    for (const sd of [-1, 1]) add(head, new THREE.SphereGeometry(0.07, 6, 4), glowM(0xff3030, 1.6), sd * 0.2, 0.08, 0.4);
    const c0 = new THREE.Vector3(W(18), -145, Z(-6));
    const hist = [];
    A.creatures.push({
      id: 'dragonfish', obj: { position: head.position }, r: 8,
      update(t) {
        const a = t * 0.12, x = c0.x + Math.sin(a) * 16, z = c0.z + Math.sin(a * 2) * 8, y = c0.y + Math.sin(t * 0.4) * 2;
        hist.unshift(new THREE.Vector3(x, y, z)); if (hist.length > 80) hist.pop();
        // 每一節跟在前一節後面（用頭走過的路），所以會像蛇一樣扭動
        segs.forEach((s, i) => { const p = hist[Math.min(hist.length - 1, i * 5)], q = hist[Math.min(hist.length - 1, i * 5 + 3)]; s.position.copy(p); if (q && !q.equals(p)) s.lookAt(p.clone().multiplyScalar(2).sub(q)); });
      },
    });
  }

  // ---------------- 大王具足蟲：像大隻的西瓜蟲（潮蟲），淡紫灰色的盔甲一節一節，在海底慢慢爬
  {
    const bugs = [], shell = std(0xb8aab8, { roughness: 0.45, metalness: 0.15 }), legM = std(0x9a8c96);
    for (let k = 0; k < 2; k++) {
      const g = new THREE.Group(); G.add(g);
      for (let i = 0; i < 8; i++) { const w = 0.62 - Math.abs(i - 3) * 0.06; add(g, new THREE.CylinderGeometry(w, w, 0.24, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.7, 1), shell, 0, 0.18, 0.9 - i * 0.23); }
      add(g, new THREE.SphereGeometry(0.3, 10, 8).scale(1.3, 0.6, 0.8), shell, 0, 0.18, 1.1);
      for (const s of [-1, 1]) {
        add(g, new THREE.SphereGeometry(0.08, 8, 6), std(0x202020, { roughness: 0.2 }), s * 0.24, 0.3, 1.25);
        const an = add(g, new THREE.CylinderGeometry(0.015, 0.02, 1.1, 4), legM, s * 0.2, 0.25, 1.6); an.rotation.set(1.2, 0, s * 0.5);
        for (let l = 0; l < 7; l++) { const leg = add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), legM, s * 0.58, 0.05, 0.8 - l * 0.22); leg.rotation.z = s * 0.9; g.userData['leg' + s + l] = leg; }
      }
      add(g, new THREE.ConeGeometry(0.4, 0.4, 6).rotateX(-Math.PI / 2).scale(1, 0.3, 1), shell, 0, 0.15, -1.05);
      g.scale.setScalar(1.25); bugs.push({ g, ph: k * 3 });
    }
    const c0 = new THREE.Vector3(W(-30), 0, Z(-30));
    A.creatures.push({
      id: 'isopod', obj: bugs[0].g, r: 7,
      update(t) {
        bugs.forEach((b, k) => {
          const a = t * 0.04 + b.ph, x = c0.x + Math.cos(a) * (8 + k * 5), z = c0.z + Math.sin(a) * (8 + k * 5);
          b.g.position.set(x, abyssFloor(x, z) + 0.05, z); b.g.rotation.y = -a;
          for (const s of [-1, 1]) for (let l = 0; l < 7; l++) b.g.userData['leg' + s + l].rotation.x = Math.sin(t * 6 + l * 0.9) * 0.3;
        });
      },
    });
  }
  void max;
}
