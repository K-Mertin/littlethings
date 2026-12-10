// 畫面：一開始的島（程式產生的地形）、地面和水的材質（高度從模擬的貼圖讀）、外海、天空、樹
import * as THREE from 'three';
import { Fn, textureLoad, ivec2, positionGeometry, vec3, vec2, float, normalize, smoothstep, mix, max, min, abs, varyingProperty, normalLocal, mx_noise_float, mx_fractal_noise_float, positionWorld, time, clamp, round, select, length, uniformArray, atan, sin, attribute, normalWorld, hash, instanceIndex } from 'three/tsl';

// ---------------------------------------------------------------- 產生一座島：好幾層噪聲疊起來，越外面越低（變成海）
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
export function makeIsland(N, seed = 7) {
  const R = rng(seed), G = 64, grid = Array.from({ length: 6 }, () => Float32Array.from({ length: G * G }, () => R()));
  const vn = (oct, x, y) => {   // 平滑的格子噪聲（值噪聲）
    const g = grid[oct], xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (a, b) => g[((b % G + G) % G) * G + ((a % G + G) % G)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
  };
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    let f = 0, a = 1, fr = 3, sum = 0;
    for (let o = 0; o < 6; o++) { f += vn(o, u * fr + o * 7.3, v * fr + o * 3.1) * a; sum += a; a *= 0.5; fr *= 2; }
    f /= sum;
    const ridge = 1 - Math.abs(vn(2, u * 4 + 11, v * 4 + 5) * 2 - 1);   // 山脊
    const dx = u - 0.5 + (vn(1, u * 2, v * 2) - 0.5) * 0.22, dy = v - 0.5 + (vn(3, u * 2 + 9, v * 2) - 0.5) * 0.22;
    const r = Math.hypot(dx, dy) / 0.5;
    const fall = 1 - Math.min(1, Math.max(0, (r - 0.45) / 0.5)) ** 1.6;
    H[y * N + x] = ((f * 30 + ridge * ridge * 12 - 5) * fall - 8 * (1 - fall) - 1.5) * Math.max(0.7, N / 256);   // 格子少的時候山也矮一點，比例才一樣
  }
  return H;
}

// ---------------------------------------------------------------- 地面與水
export class World {
  constructor(scene, N, tex, { high, season }) {
    // 季節：season.snow 0–1（冬天地上積雪）、season.ice 0–1（河和湖結冰）
    const SN = season ? season.snow : float(0), ICE = season ? season.ice : float(0), AU = season ? season.autumn : float(0);
    this.N = N; const half = (N - 1) / 2;
    const T = (dx, dy) => { const x = clamp(round(positionGeometry.x.add(half + dx)), 0, N - 1), y = clamp(round(positionGeometry.z.add(half + dy)), 0, N - 1); return textureLoad(tex, ivec2(x, y), 0); };
    const geo = new THREE.PlaneGeometry(N - 1, N - 1, N - 1, N - 1); geo.rotateX(-Math.PI / 2);

    // ---------------- 地面：沙灘、草地、森林、岩石、雪；濕的地方比較暗；被水沖下來的泥沙偏黃褐
    const vH = varyingProperty('float', 'vH'), vW = varyingProperty('float', 'vW'), vS = varyingProperty('float', 'vS'), vSl = varyingProperty('float', 'vSlope'), vSp = varyingProperty('float', 'vSp');
    const tm = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
    // 火山（最多 4 座，x, z, 半徑, 熱度 0–1）和村莊的田（最多 6 個，x, z, 田的半徑）：main 每一幀寫進來
    this.volc = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0));
    this.farm = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0));
    // 村莊之間的路（最多 5 條，ax, az, bx, bz）
    this.roads = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0));
    const VU = uniformArray(this.volc, 'vec4'), FU = uniformArray(this.farm, 'vec4'), RU = uniformArray(this.roads, 'vec4');
    tm.positionNode = Fn(() => {
      const c = T(0, 0), l = T(-1, 0).x, r = T(1, 0).x, t = T(0, -1).x, b = T(0, 1).x;
      const n = normalize(vec3(l.sub(r), 2, t.sub(b)));
      normalLocal.assign(n);
      vH.assign(c.x); vW.assign(c.y); vS.assign(c.z); vSl.assign(float(1).sub(n.y)); vSp.assign(c.w);
      return vec3(positionGeometry.x, c.x, positionGeometry.z);
    })();
    tm.colorNode = Fn(() => {
      const p = positionWorld, n1 = mx_noise_float(p.xz.mul(0.08)).mul(0.5).add(0.5), n2 = mx_noise_float(p.xz.mul(0.6)).mul(0.5).add(0.5);
      const sand = vec3(0.8, 0.7, 0.48), grass = mix(vec3(0.24, 0.45, 0.13), vec3(0.36, 0.55, 0.18), n1), forest = vec3(0.12, 0.28, 0.1);
      const rock = mix(vec3(0.42, 0.39, 0.36), vec3(0.55, 0.52, 0.48), n2), snow = vec3(0.95, 0.96, 0.98), mud = vec3(0.45, 0.36, 0.24);
      let c = mix(sand, grass, smoothstep(0.6, 2.2, vH));
      c = mix(c, forest, smoothstep(0.45, 0.65, n1).mul(smoothstep(3, 6, vH)).mul(smoothstep(22, 16, vH)).mul(0.8));
      c = mix(c, rock, max(smoothstep(0.28, 0.5, vSl), smoothstep(22, 30, vH)));
      c = mix(c, snow, smoothstep(31, 36, vH.add(n2.mul(3))).mul(smoothstep(0.55, 0.35, vSl)));
      // 秋天：草地變得黃黃的
      c = mix(c, c.mul(vec3(1.25, 0.95, 0.5)), AU.mul(0.75).mul(smoothstep(1.5, 3, vH)).mul(smoothstep(0.3, 0.2, vSl)));
      // 冬天：雪線從山頂一路降到海邊（越冷越低），陡坡和有水流的地方積不住雪
      const snowLine = mix(float(32), float(0.4), SN);
      c = mix(c, snow.mul(mix(float(0.92), float(1.02), n2)), smoothstep(snowLine, snowLine.add(2.5), vH.add(n2.mul(2.5))).mul(smoothstep(0.6, 0.35, vSl)).mul(smoothstep(0.15, 0.02, vW).max(ICE)).mul(smoothstep(0.02, 0.15, SN)));
      // 村莊旁邊的田：平平、乾的草地上，一條一條黃綠相間（村莊越大田越大）
      for (let k = 0; k < 6; k++) {
        const f = FU.element(k), d = length(p.xz.sub(f.xy)), on = smoothstep(f.z, f.z.sub(1.5), d).mul(smoothstep(2.2, 3.2, d)).mul(select(f.z.greaterThan(0.5), float(1), float(0)));
        const rows = sin(p.x.mul(0.9).add(p.z.mul(0.35)).add(float(k).mul(1.7))).mul(0.5).add(0.5), patch = mx_noise_float(p.xz.mul(0.25).add(k * 3)).mul(0.5).add(0.5);
        const wheat = mix(vec3(0.55, 0.42, 0.1), vec3(0.72, 0.56, 0.16), rows), veg = mix(vec3(0.12, 0.3, 0.05), vec3(0.22, 0.42, 0.08), rows), soil = mix(vec3(0.3, 0.2, 0.11), vec3(0.4, 0.27, 0.15), rows);
        const crop = mix(mix(wheat, veg, smoothstep(0.35, 0.45, patch)), soil, smoothstep(0.62, 0.7, patch));
        c = mix(c, crop, on.mul(smoothstep(0.3, 0.12, vSl)).mul(smoothstep(0.03, 0.005, vW)).mul(smoothstep(1, 2, vH)).mul(0.85));
      }
      // 村莊之間的泥土路：點到線段的距離 < 0.9；有水或在海裡就不畫
      for (let k = 0; k < 5; k++) {
        const r = RU.element(k), A = r.xy, B = r.zw, ab = B.sub(A), L2 = max(ab.dot(ab), 0.0001);
        const t = clamp(p.xz.sub(A).dot(ab).div(L2), 0, 1), d = length(p.xz.sub(A.add(ab.mul(t))));
        const wob = mx_noise_float(p.xz.mul(0.4)).mul(0.25);
        const road = smoothstep(1.0, 0.55, d.add(wob)).mul(select(L2.greaterThan(1), float(1), float(0))).mul(smoothstep(0.04, 0.01, vW)).mul(smoothstep(0.2, 0.6, vH));
        c = mix(c, mix(vec3(0.36, 0.28, 0.17), vec3(0.5, 0.4, 0.26), n2), road.mul(0.9));
      }
      // 火山：周圍是黑色的玄武岩，越靠近火山口越黑
      for (let k = 0; k < 4; k++) {
        const v = VU.element(k), d = length(p.xz.sub(v.xy)).div(max(v.z, 0.01));
        const basalt = mix(vec3(0.045, 0.04, 0.04), vec3(0.13, 0.1, 0.09), n2);
        c = mix(c, basalt, smoothstep(1.2, 0.75, d).mul(select(v.z.greaterThan(0.5), float(1), float(0))).mul(smoothstep(0.2, 0.05, vW).mul(0.15).add(0.85)));
      }
      c = mix(c, mud, smoothstep(0.005, 0.05, vS).mul(0.7));                                    // 水帶著泥沙經過的地方
      c = c.mul(mix(float(1), float(0.62), smoothstep(0.005, 0.08, vW)));                     // 濕的地面比較暗
      c = mix(c, vec3(0.75, 0.68, 0.5).mul(0.7), smoothstep(-0.2, -1.5, vH));                // 海底
      return c.mul(n2.mul(0.12).add(0.94));
    })();
    tm.roughnessNode = mix(float(0.92), float(0.35), smoothstep(0.005, 0.08, vW));
    // 岩漿：還熱的火山，火山口裡和往下流的幾條岩漿會發光（有水淹進去就沒有）
    tm.emissiveNode = Fn(() => {
      const p = positionWorld; let e = float(0);
      for (let k = 0; k < 4; k++) {
        const v = VU.element(k), q = p.xz.sub(v.xy), d = length(q).div(max(v.z, 0.01));
        const flick = mx_noise_float(vec3(q.mul(0.6), time.mul(0.8))).mul(0.3).add(0.85);
        const pool = smoothstep(0.24, 0.12, d);
        const streak = smoothstep(0.72, 0.9, mx_noise_float(vec2(atan(q.y, q.x).mul(4), d.mul(2.5).sub(time.mul(0.05)))).mul(0.5).add(0.5)).mul(smoothstep(0.75, 0.3, d)).mul(smoothstep(0.15, 0.3, d)).mul(0.7);
        e = e.add(max(pool, streak).mul(v.w).mul(flick));
      }
      // 岸邊的浪花：剛好在海平面上面一點點的沙灘，一道一道白色的浪往上推
      const wave = sin(time.mul(1.6).sub(vH.mul(14)).add(mx_noise_float(p.xz.mul(0.15)).mul(6))).mul(0.5).add(0.5);
      const shore = smoothstep(0.85, 1, wave).mul(smoothstep(-0.1, 0.05, vH)).mul(smoothstep(0.35, 0.1, vH)).mul(0.35);
      return vec3(3.2, 0.8, 0.12).mul(e.mul(smoothstep(0.25, 0.05, vW))).add(vec3(shore));
    })();
    this.terrain = new THREE.Mesh(geo, tm); this.terrain.receiveShadow = true; this.terrain.castShadow = high; this.terrain.frustumCulled = false;
    scene.add(this.terrain);

    // ---------------- 水：位置＝地面＋水深；淺的地方透明偏綠、深的地方藍；急流有白沫、帶泥沙變黃濁
    const wW = varyingProperty('float', 'wW'), wS = varyingProperty('float', 'wS'), wSp = varyingProperty('float', 'wSp'), wH = varyingProperty('float', 'wH');
    const wm = new THREE.MeshPhysicalNodeMaterial({ transparent: true, roughness: 0.15, metalness: 0, specularIntensity: 0.35, depthWrite: false });
    wm.envMapIntensity = 0.45;   // 很淺的一層水在斜斜的角度會把天空反射得太白（像雪），調弱一點
    wm.positionNode = Fn(() => {
      const c = T(0, 0);
      const s = (dx, dy) => { const q = T(dx, dy); return q.x.add(q.y); };
      const n0 = normalize(vec3(s(-1, 0).sub(s(1, 0)), 2, s(0, -1).sub(s(0, 1))));
      // 很淺的一層水：水面跟著底下坑坑洞洞的地形，法線亂七八糟會到處反光（看起來像雪）→ 淺水的法線偏向正上方
      const n = normalize(mix(vec3(0, 1, 0), n0, smoothstep(0.15, 1.2, c.y).mul(0.8).add(0.2)));
      normalLocal.assign(n);
      wW.assign(c.y); wS.assign(c.z); wSp.assign(c.w); wH.assign(c.x);
      // 幾乎沒有水、或是海（地面低於海平面：外海那一大片已經畫了）的地方藏到地面下面
      return vec3(positionGeometry.x, select(c.y.greaterThan(0.004).and(c.x.greaterThan(-0.15)), c.x.add(c.y), c.x.sub(0.3)), positionGeometry.z);
    })();
    const ripple = Fn(() => mx_fractal_noise_float(vec3(positionWorld.xz.mul(0.7), time.mul(0.6)), 3, 2, 0.5).mul(0.5).add(0.5))();
    wm.colorNode = Fn(() => {
      const deep = vec3(0.02, 0.16, 0.32), shallow = vec3(0.1, 0.5, 0.52), muddy = vec3(0.45, 0.36, 0.2);
      let c = mix(shallow, deep, smoothstep(0.2, 4, wW));
      c = mix(c, muddy, smoothstep(0.01, 0.2, wS).mul(0.75));
      const foam = smoothstep(5, 8, wSp).mul(ripple).mul(smoothstep(0.3, 0.8, wW)).mul(0.6);   // 有一點深度的急流才有白沫（很淺的一層水流得快只是濕濕亮亮的）
      c = mix(c, vec3(0.95, 0.97, 1), clamp(foam, 0, 1));
      // 結冰：陸地上的河和湖（不是海）變成白藍色的冰，上面有裂紋
      const crack = smoothstep(0.03, 0, abs(mx_noise_float(positionWorld.xz.mul(0.5)))).mul(0.25);
      const iceC = mix(vec3(0.72, 0.85, 0.95), vec3(0.9, 0.95, 1), ripple).sub(crack);
      return mix(c, iceC, ICE.mul(smoothstep(-0.1, 0.3, wH)));
    })();
    wm.opacityNode = Fn(() => max(ICE.mul(smoothstep(-0.1, 0.3, wH)).mul(smoothstep(0.004, 0.05, wW)).mul(0.95), clamp(smoothstep(0.01, 0.6, wW).mul(0.72).add(smoothstep(0.5, 3, wW).mul(0.23)).add(smoothstep(5, 8, wSp).mul(smoothstep(0.3, 0.8, wW)).mul(0.2)), 0, 0.95)))();
    this.water = new THREE.Mesh(geo.clone(), wm); this.water.frustumCulled = false; this.water.renderOrder = 2; scene.add(this.water);

    // ---------------- 外海：格子外面的一大片海，水面高度 0
    const sea = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.08, clearcoat: 1, transparent: true });
    sea.colorNode = mix(vec3(0.03, 0.2, 0.34), vec3(0.02, 0.12, 0.25), mx_noise_float(positionWorld.xz.mul(0.02)).mul(0.5).add(0.5));
    sea.opacityNode = float(0.96);
    sea.normalNode = Fn(() => { const e = 0.6, f = (dx, dz) => mx_noise_float(vec3(positionWorld.x.add(dx).mul(0.25), positionWorld.z.add(dz).mul(0.25), time.mul(0.5))); return normalize(vec3(f(-e, 0).sub(f(e, 0)), 4, f(0, -e).sub(f(0, e)))); })();
    const ring = new THREE.RingGeometry(half - 0.5, half * 8, 64, 1); ring.rotateX(-Math.PI / 2);
    // 圓環內圈換成方形的洞：直接用很大的平面，中間被島的水面蓋住就好（外海比島的水面低一點點）
    const seaP = new THREE.Mesh(new THREE.PlaneGeometry(N * 10, N * 10).rotateX(-Math.PI / 2), sea); seaP.position.y = -0.05; seaP.renderOrder = 1; scene.add(seaP);
    // 外海的海底：和島的邊緣一樣高、一樣顏色，才看不出格子的邊
    const fc = new THREE.Color(0.525, 0.476, 0.35);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(N * 10, N * 10).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: fc, roughness: 1 })); floor.position.y = -9.5 * Math.max(0.7, N / 256) - 0.05; scene.add(floor);
    void ring; void length; void vec2; void min; void abs;
  }
}

// ---------------------------------------------------------------- 樹：長在平緩、乾的草地上（每隔一陣子用讀回來的高度重新決定哪些樹在）
export class Trees {
  constructor(scene, N, count = 900, snowU = null, autumnU = null) {
    this.N = N; const R = rng(99);
    this.cells = Array.from({ length: count }, () => [Math.floor(R() * N), Math.floor(R() * N), 0.7 + R() * 0.8, R() * 6.28, R()]);
    // 兩種樹：高的地方是針葉樹（尖尖的兩層），低的地方多半是圓圓的闊葉樹
    const trunk = new THREE.CylinderGeometry(0.08, 0.12, 0.8, 5); trunk.translate(0, 0.4, 0);
    const c1 = new THREE.ConeGeometry(0.62, 1.2, 7); c1.translate(0, 1.15, 0);
    const c2 = new THREE.ConeGeometry(0.45, 1.0, 7); c2.translate(0, 1.75, 0);
    const pine = mergeG([trunk, c1, c2], [0x5a3d22, 0x2b5622, 0x336428]);
    const trunk2 = new THREE.CylinderGeometry(0.09, 0.13, 0.9, 5); trunk2.translate(0, 0.45, 0);
    const b1 = new THREE.IcosahedronGeometry(0.62, 1); b1.translate(0, 1.25, 0);
    const b2 = new THREE.IcosahedronGeometry(0.42, 1); b2.translate(0.32, 1.05, 0.15);
    const b3 = new THREE.IcosahedronGeometry(0.4, 1); b3.translate(-0.28, 1.1, -0.2);
    const leaf = mergeG([trunk2, b1, b2, b3], [0x5f4128, 0x4f8a2e, 0x467d29, 0x5a9433]);
    // 冬天：朝上的面蓋上一層雪（snowU 0–1）
    // 闊葉樹的葉子（綠色的頂點）：秋天每棵樹各自變黃、橘、紅（用 instanceIndex 的亂數挑顏色），冬天葉子掉光變灰褐色
    const vc = attribute('color', 'vec3'), snowTop = (c, a = 0.35, b = 0.75) => (snowU ? mix(c, vec3(0.95, 0.97, 1), snowU.mul(smoothstep(a, b, normalWorld.y))) : c);
    const pineMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, flatShading: true }); pineMat.colorNode = snowTop(vc, 0.1, 0.45);
    const leafMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, flatShading: true });
    leafMat.colorNode = Fn(() => {
      const isLeaf = smoothstep(0.02, 0.08, vc.g.sub(vc.r)), h = hash(instanceIndex);
      const fallC = mix(mix(vec3(0.75, 0.5, 0.04), vec3(0.8, 0.25, 0.02), smoothstep(0.3, 0.5, h)), vec3(0.55, 0.06, 0.03), smoothstep(0.7, 0.85, h));
      let c = mix(vc, fallC, isLeaf.mul(autumnU || float(0)).mul(smoothstep(0.05, 0.15, h)));
      c = mix(c, vec3(0.16, 0.12, 0.09), isLeaf.mul(snowU || float(0)));
      return snowTop(c);
    })();
    this.meshes = [[pine, pineMat], [leaf, leafMat]].map(([g, mat]) => { const m = new THREE.InstancedMesh(g, mat, count); m.castShadow = true; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3); scene.add(m); return m; });
    this.mesh = this.meshes[0];
    this.s = new Float32Array(count); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.Y = new THREE.Vector3(0, 1, 0); this.C = new THREE.Color();
  }
  update(H, W, dt, autumn = 0, winter = 0) {
    if (!H) return;
    const N = this.N, half = (N - 1) / 2, n = [0, 0];
    this.cells.forEach(([x, y, sc, rot, r], k) => {
      const i = y * N + x, h = H[i];
      const sl = x > 0 && x < N - 1 && y > 0 && y < N - 1 ? Math.hypot(H[i + 1] - H[i - 1], H[i + N] - H[i - N]) * 0.5 : 9;
      const ok = h > 1.6 && h < 22 && sl < 0.5 && W[i] < 0.02;
      this.s[k] = Math.max(0, Math.min(1, this.s[k] + (ok ? dt * 0.4 : -dt * 2)));   // 慢慢長大；被淹或被挖走就倒下消失
      if (this.s[k] <= 0.01) return;
      const type = h > 10 + r * 6 ? 0 : r < 0.25 ? 0 : 1, m = this.meshes[type];
      this.Q.setFromAxisAngle(this.Y, rot);
      this.M.compose(new THREE.Vector3(x - half, h - 0.1, y - half), this.Q, new THREE.Vector3(sc, sc * (type ? 0.95 : 1.1), sc).multiplyScalar(this.s[k]));
      m.setMatrixAt(n[type], this.M);
      // 每棵樹顏色深淺不一樣；闊葉樹偶爾是秋天的黃色、紅色
      const v = 0.85 + ((k * 37) % 10) / 30;
      // 平常偶爾有一棵黃色或紅色的闊葉樹（秋天、冬天的顏色在 shader 裡變）
      if (type === 1 && r > 0.9 && autumn < 0.1 && winter < 0.1) this.C.setRGB(1.6 * v, 1.0 * v, 0.4); else this.C.setRGB(v, v, v);
      m.setColorAt(n[type]++, this.C);
    });
    void autumn; this.meshes.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }
}
function mergeG(list, colors) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  list.forEach((g0, k) => { const g = g0.index ? g0.toNonIndexed() : g0; c.set(colors[k]); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
