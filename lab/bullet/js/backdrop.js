// 每一關的大背景（在星雲和子彈中間，慢慢往下飄，比星星慢＝看起來很遠很大）
// 第 1 關：有光環的粉紅氣體巨星＋小衛星　第 2 關：冰晶小行星群＋藍色冰行星
// 第 3 關：黑洞（旋轉的吸積盤、光子環、正中間全黑）　第 4 關：太陽表面（米粒組織、日珥、日冕）
import * as THREE from 'three';
import { Fn, vec3, vec2, float, sin, smoothstep, uv, mix, max, min, pow, atan, mx_fractal_noise_float, time, normalLocal, positionLocal, length, abs, clamp } from 'three/tsl';

const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

export class Backdrop {
  constructor(scene) {
    this.groups = [this.gasGiant(), this.iceField(), this.blackHole(), this.sunSurface()];
    for (const g of this.groups) { g.visible = false; scene.add(g); }
    this.cur = -1; this.z = 0;
  }
  setStage(i) { this.groups.forEach((g, k) => { g.visible = k === i; }); this.cur = i; this.z = 0; }
  // scroll：星星捲動的量（每秒 6）；背景只跟著動一點點
  update(dt, t) {
    const g = this.groups[this.cur]; if (!g) return;
    this.z += dt * (g.userData.speed || 0.8);
    g.userData.update && g.userData.update(this.z, t, dt);
  }

  // ---------------------------------------------------------------- 第 1 關：氣體巨星
  gasGiant() {
    const g = new THREE.Group(); g.userData.speed = 0.9;
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
    mat.colorNode = Fn(() => {
      const lat = normalLocal.y, n = mx_fractal_noise_float(vec3(positionLocal.x.mul(0.25), lat.mul(5), positionLocal.z.mul(0.25)), 4, 2, 0.5);
      const band = sin(lat.mul(22).add(n.mul(3))).mul(0.5).add(0.5), band2 = sin(lat.mul(9).add(n.mul(1.5)).add(1)).mul(0.5).add(0.5);
      const c = mix(vec3(0.55, 0.2, 0.42), vec3(0.95, 0.72, 0.68), band);
      return mix(c, vec3(0.35, 0.18, 0.55), band2.mul(0.5)).mul(0.32);
    })();
    // 大紅斑一樣的風暴（亮一點的橢圓）
    mat.emissiveNode = Fn(() => {
      const d = length(vec2(normalLocal.x.sub(0.55), normalLocal.y.add(0.25).mul(2.2)));
      return vec3(0.9, 0.35, 0.3).mul(smoothstep(0.28, 0.1, d)).mul(0.08);
    })();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(13, 64, 40), mat); planet.rotation.z = 0.35;
    // 光環：一圈一圈深淺不同的半透明帶
    const rm = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const rr = length(uv().sub(0.5)).mul(2);   // RingGeometry 的 uv 是方形對應，這裡直接用半徑
    void rr;
    rm.colorNode = Fn(() => { const r = length(positionLocal.xy).div(24); return mix(vec3(0.95, 0.8, 0.9), vec3(0.6, 0.45, 0.75), sin(r.mul(90)).mul(0.5).add(0.5)).mul(0.28); })();
    rm.opacityNode = Fn(() => { const r = length(positionLocal.xy).div(24); return sin(r.mul(140)).mul(0.25).add(0.55).mul(smoothstep(0.66, 0.7, r)).mul(smoothstep(1, 0.95, r)).mul(smoothstep(0.8, 0.82, r).mul(0.6).add(0.4)); })();
    const ring = new THREE.Mesh(new THREE.RingGeometry(15.5, 24, 128, 1), rm); ring.rotation.x = -Math.PI / 2 + 0.5; ring.rotation.y = 0.35;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 20), new THREE.MeshStandardNodeMaterial({ color: 0x4a4250, roughness: 1 }));
    const P = new THREE.Group(); P.add(planet, ring, moon); g.add(P);
    g.userData.update = (z, t) => {
      const zz = ((z + 40) % 130) - 70;    // 從上面慢慢飄下來、出去後再從上面回來
      P.position.set(-31, -26, zz); planet.rotation.y = t * 0.05;
      moon.position.set(Math.cos(t * 0.12) * 30, 2, Math.sin(t * 0.12) * 30 * 0.4);
    };
    return g;
  }

  // ---------------------------------------------------------------- 第 2 關：冰晶小行星群
  iceField() {
    const g = new THREE.Group(); g.userData.speed = 2.2;
    const geo = new THREE.IcosahedronGeometry(1, 1); const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.75 + 0.45 * Math.abs(Math.sin(v.x * 4.1 + v.y * 2.9) * Math.cos(v.z * 3.3))); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalNodeMaterial({ color: 0x3a5a72, roughness: 0.5, metalness: 0.1, flatShading: true, clearcoat: 0.3 });
    mat.emissiveNode = vec3(0.01, 0.03, 0.06);
    const N = 70, rocks = new THREE.InstancedMesh(geo, mat, N); rocks.frustumCulled = false;
    const R = Array.from({ length: N }, () => {
      let x = (rnd() - 0.5) * 100; if (Math.abs(x) < 14 && rnd() < 0.7) x = Math.sign(x || 1) * (14 + rnd() * 30);
      return { x, y: -8 - rnd() * 16, z0: rnd() * 140, s: 0.6 + rnd() * rnd() * 3.2, ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 0.2 + rnd(), sp: 0.6 + rnd() * 0.8 };
    });
    // 冰行星（右邊）＋一圈淡藍的大氣光
    const pm = new THREE.MeshStandardNodeMaterial({ roughness: 0.6 });
    pm.colorNode = Fn(() => { const n = mx_fractal_noise_float(positionLocal.mul(0.18), 5, 2, 0.55).mul(0.5).add(0.5); return mix(vec3(0.25, 0.5, 0.75), vec3(0.85, 0.95, 1), smoothstep(0.45, 0.7, n)).mul(mix(float(1), float(1.25), abs(normalLocal.y).pow(4))).mul(0.3); })();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(16, 64, 40), pm);
    const am = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide });
    am.colorNode = vec3(0.35, 0.75, 1).mul(0.35);
    am.opacityNode = Fn(() => pow(float(1).sub(abs(normalLocal.y)), 2).mul(0.6))();
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(17.2, 48, 32), am);
    const P = new THREE.Group(); P.add(planet, atmo); g.add(P, rocks);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
    g.userData.update = (z, t) => {
      P.position.set(36, -30, ((z * 0.35 + 70) % 160) - 80); planet.rotation.y = t * 0.03;
      R.forEach((r, i) => {
        V.set(r.x, r.y, ((r.z0 + z * r.sp) % 140) - 70); Q.setFromAxisAngle(r.ax, t * r.w); S.setScalar(r.s);
        rocks.setMatrixAt(i, M.compose(V, Q, S));
      });
      rocks.instanceMatrix.needsUpdate = true;
    };
    return g;
  }

  // ---------------------------------------------------------------- 第 3 關：黑洞
  blackHole() {
    const g = new THREE.Group(); g.userData.speed = 0.5;
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    // 平面上的座標 p（半徑 1 ＝ 平面邊緣）：吸積盤是斜的（上下壓扁），後面那半圈被重力彎到黑洞上方（光子弧）
    const p = uv().sub(0.5).mul(2);
    const col = Fn(() => {
      const q = vec2(p.x, p.y.div(0.32)), r = length(q), a = atan(q.y, q.x);
      const swirl = mx_fractal_noise_float(vec3(r.mul(9), a.mul(2).sub(time.mul(float(0.35).div(max(r, 0.15)))), 0.5), 4, 2, 0.55).mul(0.5).add(0.5);
      const disk = smoothstep(0.17, 0.21, r).mul(smoothstep(0.75, 0.3, r)).mul(swirl.mul(1.2).add(0.2));
      const hot = mix(vec3(1, 0.55, 0.85), vec3(1.6, 1.25, 0.9), smoothstep(0.45, 0.2, r));
      // 光子弧：沒有壓扁的一圈細光（後面的吸積盤被彎到上面）
      const pr = length(p), arc = smoothstep(0.03, 0, abs(pr.sub(0.2))).mul(1.5).add(smoothstep(0.1, 0, abs(pr.sub(0.215))).mul(0.4));
      const glow = smoothstep(0.6, 0.15, pr).mul(0.12);
      return hot.mul(disk.mul(0.55)).add(vec3(1.4, 1.1, 1.3).mul(arc.mul(0.45))).add(vec3(0.8, 0.3, 0.9).mul(glow.mul(0.5)));
    })();
    const hole = smoothstep(0.19, 0.17, length(p));
    mat.colorNode = col.mul(float(1).sub(hole));
    mat.opacityNode = clamp(max(hole, length(col).mul(1.6)), 0, 1);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), mat); plane.rotation.x = -Math.PI / 2; plane.rotation.z = 0.12;
    g.add(plane);
    g.userData.update = (z) => { plane.position.set(0, -27, -40 + Math.min(z, 40) * 0.4); };
    return g;
  }

  // ---------------------------------------------------------------- 第 4 關：太陽表面
  sunSurface() {
    const g = new THREE.Group(); g.userData.speed = 0.4;
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const p = uv().sub(0.5).mul(2);   // 太陽半徑 = 0.62
    const c = Fn(() => {
      const r = length(p).div(0.62), a = atan(p.y, p.x);
      const gran = mx_fractal_noise_float(vec3(p.x.mul(26), p.y.mul(26), time.mul(0.15)), 4, 2, 0.6).mul(0.5).add(0.5);
      const spots = smoothstep(0.72, 0.8, mx_fractal_noise_float(vec3(p.x.mul(5), p.y.mul(5), 3.1), 3, 2, 0.5).mul(0.5).add(0.5));
      const limb = pow(clamp(float(1).sub(r.mul(r)), 0, 1), 0.35);
      const surf = mix(vec3(1.3, 0.35, 0.05), vec3(2.2, 1.4, 0.45), gran).mul(limb.mul(0.7).add(0.3)).mul(float(1).sub(spots.mul(0.75)));
      // 日珥：邊緣往外噴的火焰（角度方向的噪聲決定多高）
      const flame = mx_fractal_noise_float(vec3(a.mul(5), r.mul(3).sub(time.mul(0.25)), 2), 4, 2, 0.6).mul(0.5).add(0.5);
      const prom = smoothstep(flame.mul(0.22).add(1.0), float(1.0), r).mul(smoothstep(0.98, 1.0, r)).mul(flame);
      const corona = smoothstep(1.6, 1.0, r).mul(0.35);
      const inside = smoothstep(1.0, 0.995, r);
      return surf.mul(inside).add(vec3(2.2, 0.8, 0.2).mul(prom.mul(1.6))).add(vec3(1.2, 0.5, 0.15).mul(corona.mul(float(1).sub(inside)))).mul(0.38);
    })();
    mat.colorNode = c;
    mat.opacityNode = clamp(length(c).mul(2.5), 0, 1);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), mat); plane.rotation.x = -Math.PI / 2;
    g.add(plane);
    g.userData.update = (z) => { plane.position.set(8, -28, -98 + Math.min(z, 40) * 0.3); };
    void min; void sin;
    return g;
  }
}
