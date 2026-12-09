// 軌道任務：太陽系尺度的小模擬（CPU，幾個天體），在 xz 平面上，鏡頭從上往下看
// 玩法：在要發射的東西上按住、往後拉（像彈弓），放開就發射；拉的時候會畫出預測軌道。
import * as THREE from 'three';
import { vec3, uv, smoothstep, mix, billboarding, float, Fn, positionLocal, normalLocal, normalView, positionViewDirection, mx_fractal_noise_float, mx_worley_noise_float, time, abs, pow, max, dot, clamp, sin } from 'three/tsl';

const EPS2 = 0.09;
const V2 = (x, z) => new THREE.Vector3(x, 0, z);

function glowSprite(color, size, k = 3) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const c = new THREE.Color(color), f = smoothstep(0.5, 0.0, uv().sub(0.5).length());
  m.colorNode = vec3(c.r, c.g, c.b).mul(f.pow(2.4).mul(k));
  m.opacityNode = f;
  m.vertexNode = billboarding();
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); s.scale.setScalar(size); s.renderOrder = 2;
  return s;
}
// eslint-disable-next-line no-unused-vars
function ball(color, r, emissive = 0.25) {
  const m = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.6 });
  const c = new THREE.Color(color); m.emissiveNode = vec3(c.r, c.g, c.b).mul(emissive);
  return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m);
}
// 天體的樣子：依名字和顏色決定（太陽：米粒組織和邊緣變暗；木星：條紋＋大紅斑；行星：海洋、大陸、極冠、雲；月亮：坑洞；
// 彗星：凹凸的冰岩；太空站和探測器：小模型）。都會慢慢自轉。
function bodyMesh(b, playerish) {
  const r = b.r, col = new THREE.Color(b.color), C = vec3(col.r, col.g, col.b);
  const spin = (o, w) => { o.onBeforeRender = () => { o.rotation.y += w; }; return o; };
  if (b.glow) {
    const m = new THREE.MeshBasicNodeMaterial();
    m.colorNode = Fn(() => {
      const g = mx_fractal_noise_float(positionLocal.mul(4 / r).add(vec3(0, time.mul(0.15), 0)), 4, 2, 0.55).mul(0.5).add(0.5);
      const cells = mx_worley_noise_float(positionLocal.mul(9 / r).add(time.mul(0.05)));
      const mu = clamp(dot(normalView, positionViewDirection.normalize()), 0, 1), limb = pow(mu, 0.45);
      return mix(C.mul(vec3(0.95, 0.6, 0.3)), C.mul(1.25), smoothstep(0.3, 0.75, g.mul(0.5).add(cells.mul(0.5)))).mul(limb.mul(0.7).add(0.3)).mul(1.15);
    })();
    return spin(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m), 0.002);
  }
  if (b.probe) {   // 探測器／太空船：金色隔熱箔的本體、白色天線碟、兩片太陽能板
    const g = new THREE.Group(), s = r * 1.1;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), new THREE.MeshStandardNodeMaterial({ color: 0xd4a640, metalness: 0.9, roughness: 0.3 })));
    const dish = new THREE.Mesh(new THREE.SphereGeometry(s * 0.7, 20, 8, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardNodeMaterial({ color: 0xf2f2f2, roughness: 0.4, side: THREE.DoubleSide }));
    dish.rotation.x = Math.PI; dish.position.y = s * 0.9; g.add(dish);
    const pm = new THREE.MeshStandardNodeMaterial({ color: 0x1a3a8a, metalness: 0.6, roughness: 0.25, emissive: 0x0a1a40 });
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(s * 2.2, s * 0.05, s * 0.8), pm); p.position.x = sx * s * 1.7; g.add(p); }
    return spin(g, 0.01);
  }
  if (b.name === '太空站') {   // 一圈旋轉的環、中間的軸、太陽能板
    const g = new THREE.Group(), metal = new THREE.MeshStandardNodeMaterial({ color: 0xdfe6ee, metalness: 0.7, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 10, 40), metal); ring.rotation.x = Math.PI / 2; g.add(ring);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, r * 1.6, 12), metal));
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(r, r * 0.06, r * 0.06), metal); sp.rotation.y = k * Math.PI / 4; g.add(sp); }
    const pm = new THREE.MeshStandardNodeMaterial({ color: 0x23408f, metalness: 0.6, roughness: 0.25, emissive: 0x0a1a40 });
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(r * 0.5, r * 0.03, r * 1.8), pm); p.position.set(sx * r * 1.6, 0, 0); g.add(p); }
    const lights = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.05, 6, 40), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0x9fffd0).multiplyScalar(2.5) })); lights.rotation.x = Math.PI / 2; lights.position.y = r * 0.1; g.add(lights);
    return spin(g, 0.012);
  }
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.75 });
  const P = positionLocal.div(r);
  if (b.comet) {   // 彗星核：凹凸的冰岩
    const geo = new THREE.IcosahedronGeometry(r, 3), pa = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); v.multiplyScalar(0.75 + 0.4 * Math.abs(Math.sin(v.x * 5 / r) * Math.cos(v.z * 4 / r + v.y))); pa.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    m.colorNode = mix(vec3(0.35, 0.38, 0.42), vec3(0.85, 0.95, 1), smoothstep(0.55, 0.75, mx_fractal_noise_float(P.mul(3), 3, 2, 0.5).mul(0.5).add(0.5)));
    m.emissiveNode = vec3(0.1, 0.2, 0.3);
    return spin(new THREE.Mesh(geo, m), 0.02);
  }
  if (b.name === '木星') {   // 條紋＋大紅斑
    m.colorNode = Fn(() => {
      const lat = normalLocal.y, n = mx_fractal_noise_float(vec3(P.x.mul(2), lat.mul(8), P.z.mul(2)), 4, 2, 0.5);
      const band = sin(lat.mul(18).add(n.mul(2.5))).mul(0.5).add(0.5);
      const c = mix(vec3(0.62, 0.42, 0.26), vec3(0.95, 0.86, 0.7), band);
      const spot = smoothstep(0.3, 0.12, vec3(normalLocal.x.sub(0.6), lat.add(0.3).mul(2.4), normalLocal.z.mul(0.5)).length());
      return mix(c, vec3(0.75, 0.28, 0.15), spot);
    })();
    m.emissiveNode = vec3(0.06, 0.04, 0.02);
    return spin(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m), 0.01);
  }
  if (b.name === '月亮') {   // 灰色、有坑洞（worley 噪聲當坑）
    m.colorNode = Fn(() => { const cr = mx_worley_noise_float(P.mul(3.5)), n = mx_fractal_noise_float(P.mul(2), 3, 2, 0.5).mul(0.5).add(0.5); return vec3(0.55).mul(n.mul(0.4).add(0.7)).mul(smoothstep(0.05, 0.25, cr).mul(0.35).add(0.65)); })();
    m.emissiveNode = vec3(0.08);
    return spin(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m), 0.004);
  }
  // 行星：主要顏色當海洋（或沙漠），大陸偏綠／偏褐，兩極白色，外面一層慢慢轉的雲
  const g = new THREE.Group(), hsl = {}; col.getHSL(hsl);
  const land = new THREE.Color().setHSL((hsl.h + 0.25) % 1, 0.45, 0.38), LC = vec3(land.r, land.g, land.b);
  m.colorNode = Fn(() => {
    const n = mx_fractal_noise_float(P.mul(1.6).add(b.r * 3.1), 5, 2, 0.55).mul(0.5).add(0.5);
    const sea = C.mul(0.55).mul(n.mul(0.4).add(0.8));
    let c = mix(sea, LC.mul(n.mul(0.5).add(0.7)), smoothstep(0.52, 0.56, n));
    return mix(c, vec3(0.95), smoothstep(0.78, 0.86, abs(normalLocal.y).add(n.mul(0.15))));
  })();
  m.emissiveNode = C.mul(playerish ? 0.18 : 0.08);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), m));
  const cm = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 1 });
  cm.colorNode = vec3(1);
  cm.opacityNode = smoothstep(0.55, 0.75, mx_fractal_noise_float(positionLocal.div(r).mul(2.4).add(vec3(time.mul(0.03), 0, 0)), 4, 2, 0.55).mul(0.5).add(0.5)).mul(0.8);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 40, 28), cm); g.add(clouds); spin(clouds, 0.003);
  // 大氣：邊緣一圈淡淡的光
  const am = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  am.colorNode = C.mul(0.9).add(0.2); am.opacityNode = pow(float(1).sub(clamp(dot(normalView, positionViewDirection.normalize()), 0, 1)), 3).mul(0.9);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 32, 20), am));
  return spin(g, 0.006);
}
function line(color, n, opacity = 1) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0);
  const l = new THREE.Line(g, new THREE.LineBasicNodeMaterial({ color, transparent: opacity < 1, opacity })); l.frustumCulled = false;
  return l;
}
function setLine(l, pts) {
  const a = l.geometry.attributes.position, n = Math.min(pts.length, a.count);
  for (let i = 0; i < n; i++) a.setXYZ(i, pts[i].x, 0.05, pts[i].z);
  a.needsUpdate = true; l.geometry.setDrawRange(0, n);
}

export class Orbits {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    const sun = new THREE.PointLight(0xfff0d0, 3, 0, 0); this.group.add(sun); this.sunLight = sun;
    this.group.add(new THREE.AmbientLight(0x8090b0, 0.6));
  }

  load(M) {
    this.M = M;
    for (const c of [...this.group.children]) if (!c.isLight) this.group.remove(c);
    this.bodies = M.bodies.map((b) => {
      const o = new THREE.Group(); o.add(bodyMesh(b));
      if (b.glow) o.add(glowSprite(b.color, b.r * 9, 2.2));
      this.group.add(o);
      const label = makeLabel(b.name); label.position.set(0, 0, b.r + 2.2); o.add(label);
      return { ...b, o, p: V2(0, 0), v: V2(0, 0) };
    });
    const P = M.player;
    this.pObj = new THREE.Group(); this.pObj.add(bodyMesh(P, true)); this.pObj.add(glowSprite(P.color, P.r * 6, P.probe ? 0.6 : 1.2));
    this.group.add(this.pObj);
    this.trail = line(P.color, 6000, 0.85); this.group.add(this.trail);
    this.pred = line(0xffffff, 1500, 0.35); this.group.add(this.pred);
    this.arrow = line(0xffd447, 2); this.group.add(this.arrow);
    // 起點的拉動提示圈
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 40), new THREE.MeshBasicNodeMaterial({ color: 0xffd447, transparent: true, opacity: 0.6 }));
    ring.rotation.x = -Math.PI / 2; this.handle = ring; this.group.add(ring);
    if (M.ring) {
      const r = new THREE.Mesh(new THREE.RingGeometry(M.ring - 0.15, M.ring + 0.15, 96), new THREE.MeshBasicNodeMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.45 }));
      r.rotation.x = -Math.PI / 2; this.group.add(r);
    }
    if (P.comet) {
      // 彗星尾巴：一片朝「背對太陽」方向拉長的漸層
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const u = uv();
      m.colorNode = mix(vec3(0.2, 0.4, 1), vec3(0.7, 0.92, 1), u.y).mul(u.y.pow(1.5)).mul(smoothstep(0.5, 0.0, u.x.sub(0.5).abs())).mul(1.6);   // uv.y = 1 在彗星那一頭
      m.opacityNode = u.y;
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5);   // 從原點往 +z 長出去
      this.tail = new THREE.Mesh(g, m); this.group.add(this.tail);
    } else this.tail = null;
    this.reset();
  }

  reset() {
    const M = this.M;
    this.t = 0; this.phase = 'aim'; this.result = null;
    this.placeBodies(0);
    // 多顆行星（設計太陽系）：已經發射出去的放在 extra，繼續跟著模擬
    for (const e of this.extra || []) { this.group.remove(e.obj); this.group.remove(e.trail); }
    this.extra = []; this.k = 0; this.lost = 0;
    if (M.multi) { const c0 = M.colors[0]; this.pObj.clear(); this.pObj.add(bodyMesh({ ...M.player, color: c0, r: M.player.r * 1.0001 }, true)); this.pObj.add(glowSprite(c0, M.player.r * 6, 1.2)); this.trail.material.color.set(c0); }
    this.p = V2(...(M.multi ? M.multi[0] : M.player.pos)); this.v = V2(0, 0); this.v0 = 0;
    this.aimV = null; this.sweep = 0; this.sweepRel = 0; this.minR = Infinity; this.maxR = 0;
    this.trailPts = [this.p.clone()]; setLine(this.trail, this.trailPts); setLine(this.pred, []); setLine(this.arrow, []);
    this.pObj.position.copy(this.p); this.handle.visible = true; this.handle.position.copy(this.p).setY(0.02);
    if (this.tail) this.tail.visible = false;
  }

  placeBodies(t) {
    for (const b of this.bodies) {
      if (b.rail) { const [x, z, vx, vz] = b.rail(t); b.p.set(x, 0, z); b.v.set(vx, 0, vz); }
      b.o.position.copy(b.p);
    }
  }
  body(id) { return this.bodies.find((b) => b.id === id); }
  rel() { return this.M.player.relTo ? this.body(this.M.player.relTo) : null; }

  accAt(p, t, out) {
    out.set(0, 0, 0);
    for (const b of this.bodies) {
      let bx = b.p.x, bz = b.p.z;
      if (b.rail) { const r = b.rail(t); bx = r[0]; bz = r[1]; }
      const dx = bx - p.x, dz = bz - p.z, r2 = dx * dx + dz * dz + EPS2, k = b.gm / (r2 * Math.sqrt(r2));
      out.x += dx * k; out.z += dz * k;
    }
    return out;
  }

  // 拉動：drag 是「從物體指到手指」的向量（世界座標），發射方向相反
  aim(drag) {
    if (this.phase !== 'aim') return;
    const max = this.M.player.max, k = 0.32;
    const v = drag.clone().multiplyScalar(-k);
    if (v.length() > max) v.setLength(max);
    this.aimV = v;
    const base = this.rel() ? this.rel().v.clone() : V2(0, 0);
    const vel = v.clone().add(base);
    // 預測線：往後模擬 1400 步
    const pts = [], p = this.p.clone(), vv = vel.clone(), a = new THREE.Vector3(), h = 1 / 30;
    let t = this.t;
    for (let i = 0; i < 1400; i++) {
      this.accAt(p, t, a); vv.addScaledVector(a, h); p.addScaledVector(vv, h); t += h;
      if (i % 2 === 0) pts.push(p.clone());
      if (this.bodies.some((b) => { const r = b.rail ? b.rail(t) : [b.p.x, b.p.z]; return Math.hypot(r[0] - p.x, r[1] - p.z) < b.r; }) || p.length() > 200) break;
    }
    setLine(this.pred, pts);
    setLine(this.arrow, [this.p, this.p.clone().addScaledVector(v.clone().normalize(), 3 + v.length() * 2)]);
    return v.length();
  }
  cancelAim() { this.aimV = null; setLine(this.pred, []); setLine(this.arrow, []); }

  launch() {
    if (this.phase !== 'aim' || !this.aimV || this.aimV.length() < 0.05) { this.cancelAim(); return false; }
    const base = this.rel() ? this.rel().v.clone() : V2(0, 0);
    this.v = this.aimV.clone().add(base); this.v0 = this.aimV.length();
    setLine(this.arrow, []);
    const M = this.M;
    if (M.multi && (M.sandbox ? this.extra.length < 11 : this.k < M.multi.length - 1)) {
      // 這顆變成「已發射」，下一顆在下一個起點等著
      const col = M.colors[this.k % M.colors.length];
      const obj = new THREE.Group(); obj.add(bodyMesh({ ...M.player, color: col, r: M.player.r * (1 + this.extra.length * 0.013) }, true)); obj.add(glowSprite(col, M.player.r * 6, 1.2)); obj.position.copy(this.p); this.group.add(obj);
      const trail = line(col, 3000, 0.7); this.group.add(trail);
      this.extra.push({ p: this.p.clone(), v: this.v.clone(), obj, trail, pts: [this.p.clone()], sweep: 0, dead: false });
      this.k++;
      const nc = M.colors[this.k % M.colors.length];
      this.pObj.clear(); this.pObj.add(bodyMesh({ ...M.player, color: nc, r: M.player.r * (1 + this.extra.length * 0.013 + 0.007) }, true)); this.pObj.add(glowSprite(nc, M.player.r * 6, 1.2));
      this.p = V2(...M.multi[this.k % M.multi.length]); this.v.set(0, 0, 0); this.aimV = null;
      this.pObj.position.copy(this.p); this.handle.position.copy(this.p).setY(0.02);
      this.trailPts = [this.p.clone()]; setLine(this.trail, this.trailPts); this.trail.material.color.set(nc);
      setLine(this.pred, []);
      return true;
    }
    this.phase = 'fly'; this.handle.visible = false;
    return true;
  }
  // 已發射的行星：一起受重力，掉進太陽或飛走就消失
  stepExtra(dt) {
    const sub = 8, h = dt / sub, a = new THREE.Vector3();
    const wrap = (d) => (d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d);
    for (const e of this.extra) {
      if (e.dead) continue;
      for (let k = 0; k < sub; k++) {
        const a0 = Math.atan2(e.p.z, e.p.x);
        this.accAt(e.p, this.t + h * k, a); e.v.addScaledVector(a, h); e.p.addScaledVector(e.v, h);
        e.sweep += wrap(Math.atan2(e.p.z, e.p.x) - a0);
      }
      const r = e.p.length();
      if (r < 3.6 || r > 90) { e.dead = r < 3.6 ? 'sun' : 'away'; e.obj.visible = false; this.lost++; continue; }
      e.obj.position.copy(e.p);
      const last = e.pts[e.pts.length - 1];
      if (last.distanceTo(e.p) > 0.3) { e.pts.push(e.p.clone()); if (e.pts.length > 3000) e.pts.shift(); setLine(e.trail, e.pts); }
    }
  }
  // 設計太陽系的勝負：全部的行星都要活著，而且每一顆都繞了 2 圈
  multiCheck() {
    const M = this.M;
    const dead = this.extra.find((e) => e.dead);
    if (M.sandbox) return null;
    if (dead) return { lose: dead.dead === 'sun' ? '有一顆行星掉進太陽了！' : '有一顆行星飛出太陽系了！' };
    if (this.phase !== 'fly') return null;
    const r = this.p.length();
    if (r < 3.6) return { lose: '最後一顆掉進太陽了！' };
    if (r > 90) return { lose: '最後一顆飛出太陽系了！' };
    const need = Math.PI * 2 * (M.laps || 2);
    if (Math.abs(this.sweep) >= need && this.extra.every((e) => Math.abs(e.sweep) >= need)) return { win: `${M.multi.length} 顆行星都穩穩地繞著太陽轉！你設計了一個太陽系。` };
    return null;
  }
  stable() { return this.extra.filter((e) => !e.dead && Math.abs(e.sweep) >= Math.PI * 2).length + (this.phase === 'fly' && Math.abs(this.sweep) >= Math.PI * 2 ? 1 : 0); }

  // dt：模擬時間
  update(dt) {
    if (this.M.multi && this.extra.length && this.phase !== 'done') {
      this.stepExtra(dt);
      if (this.phase === 'aim') { this.t += dt; this.placeBodies(this.t); const res = this.multiCheck(); if (res) { this.phase = 'done'; this.result = res; } return res; }
    }
    if (this.phase === 'aim') { this.placeBodies(this.t); return null; }
    if (this.phase !== 'fly') return null;
    const sub = 8, h = dt / sub, a = new THREE.Vector3();
    for (let k = 0; k < sub; k++) {
      const ang0 = Math.atan2(this.p.z, this.p.x);
      const rb = this.rel(), relAng0 = rb ? Math.atan2(this.p.z - rb.p.z, this.p.x - rb.p.x) : 0;
      this.accAt(this.p, this.t, a); this.v.addScaledVector(a, h); this.p.addScaledVector(this.v, h); this.t += h;
      this.placeBodies(this.t);
      const wrap = (d) => (d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d);
      this.sweep += wrap(Math.atan2(this.p.z, this.p.x) - ang0);
      if (rb) this.sweepRel += wrap(Math.atan2(this.p.z - rb.p.z, this.p.x - rb.p.x) - relAng0);
      this.minR = Math.min(this.minR, this.p.length()); this.maxR = Math.max(this.maxR, this.p.length());
    }
    const last = this.trailPts[this.trailPts.length - 1];
    if (last.distanceTo(this.p) > 0.25) { this.trailPts.push(this.p.clone()); if (this.trailPts.length > 6000) this.trailPts.shift(); setLine(this.trail, this.trailPts); }
    this.pObj.position.copy(this.p);
    if (this.tail) {
      const r = this.p.length(), k = Math.min(1, 240 / (r * r));
      this.tail.visible = k > 0.03;
      this.tail.position.copy(this.p);
      this.tail.rotation.y = Math.atan2(this.p.x, this.p.z);   // +z 指向背對太陽
      this.tail.scale.set(0.8 + k * 2.5, 1, 2 + k * 26);
    }
    const st = { p: this.p, v: this.v, v0: this.v0, t: this.t, sweep: Math.abs(this.sweep), sweepRel: Math.abs(this.sweepRel), minR: this.minR, maxR: this.maxR, body: (id) => this.body(id) };
    const res = this.M.multi ? this.multiCheck() : this.M.check(st);
    if (res) { this.phase = 'done'; this.result = res; }
    return res;
  }

  // 現在的狀態（給測試）
  info() { return { phase: this.phase, t: +this.t.toFixed(1), sweep: +Math.abs(this.sweep).toFixed(2), sweepRel: +Math.abs(this.sweepRel).toFixed(2), minR: +this.minR.toFixed(1), speed: +this.v.length().toFixed(2), r: +this.p.length().toFixed(1) }; }
}

// 天體名字的小標籤（canvas 貼圖）
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'); x.font = 'bold 34px system-ui, "PingFang TC", "Microsoft JhengHei", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.25), m); s.rotation.x = -Math.PI / 2;
  return s;
}
