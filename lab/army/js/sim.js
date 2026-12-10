// 戰鬥模擬（CPU，用 typed array，幾千個士兵也跑得動）
// 每格：重建空間格子 → 每隊算中心 → 每個士兵找敵人、移動、閃開隊友、攻擊 → 箭飛行與落地 → 判斷勝負
// 畫面（顯示卡）只負責把結果畫出來：見 units.js。
// 士氣（morale，0–100）：隊友倒下、被從背後或側面打、被騎兵衝到都會掉；掉到 20 以下整隊「潰散」——
// 轉身往自己那邊逃、不打架、被打更痛；離敵人夠遠、士氣回到 50 以上就重新集合。旁邊的隊伍潰散，附近的隊友士氣也會掉。
// 勝負看「還在打的人」：整隊都逃了也算輸。
// 將軍：每一邊有一位將軍跟著一隊（金色旗子）。30 公尺內的友軍士氣掉得比較慢（×0.6）、回得比較快（×1.5）、
// 40 就能重新集合；將軍那一隊全滅或潰散＝將軍倒下／逃走，全軍士氣 −25（只會發生一次）。
export const T = { SWORD: 0, ARCHER: 1, CAV: 2, SPEAR: 3, CAT: 4 };
export const STATS = [
  { name: '劍盾兵', hp: 100, dmg: 11, cd: 1.0, range: 1.15, speed: 3.2, look: 10, spacing: 1.3 },
  { name: '弓箭手', hp: 70, dmg: 6, cd: 1.0, range: 1.1, speed: 3.0, look: 34, spacing: 1.4, shoot: 15, shootCd: 3.2 },
  { name: '騎兵', hp: 200, dmg: 18, cd: 1.0, range: 1.6, speed: 7.2, look: 14, spacing: 2.3 },
  // 長槍兵：槍很長（打得到比較遠），專門剋騎兵：打騎兵傷害 ×3，騎兵衝過來會被槍尖頂住（衝鋒加成沒了，還會被刺傷）；沒有盾，怕箭
  { name: '長槍兵', hp: 110, dmg: 8, cd: 1.15, range: 2.0, speed: 2.9, look: 10, spacing: 1.2 },
  // 投石車：很慢、射很遠（75 公尺），石頭落地砸一圈（半徑 3.2，越中間越痛），也很嚇人（士氣掉）；太近（14 公尺內）就打不到，近戰很弱
  { name: '投石車', hp: 160, dmg: 4, cd: 1.5, range: 1.6, speed: 1.4, look: 75, spacing: 5, rock: 34, rockR: 3.2, rockCd: 7, minR: 14 },
];
const CELL = 2, GW = 200, GH = 140, GOX = 200, GOZ = 140;   // 格子覆蓋 x −200～200、z −140～140
const G = 9.8;
const WALL = { thick: 3, h: 4.5 };   // 和 terrain.js 的 WALL 一樣（sim.js 不 import 東西，才能在 node 裡跑平衡測試）

export class Battle {
  constructor(terrain, max = 4000) {
    this.ter = terrain; this.MAX = max;
    const F = (n = max) => new Float32Array(n), I = (n = max) => new Int32Array(n), U = (n = max) => new Uint8Array(n);
    Object.assign(this, {
      x: F(), z: F(), y: F(), vx: F(), vz: F(), hd: F(), hp: F(), team: U(), type: U(), squad: I(), alive: U(),
      tgt: I(), cd: F(), atk: F(), ph: F(), death: F(), rt: F(), slot: I(), shotCd: F(),
    });
    this.n = 0; this.squads = []; this.arrows = []; this.rocks = []; this.t = 0;
    this.head = new Int32Array(GW * GH); this.next = new Int32Array(max);
    this.events = { clash: 0, volley: 0, deaths: [0, 0], routs: [], rally: [], general: [], booms: [], gateHit: 0, gateBroken: [] };
    this.gen = [null, null]; this.genLost = [false, false];
    this.routs = 0;
    this.start = [0, 0];
  }

  // ---------------------------------------------------------------- 建立
  addSquad({ team, type, n, x, z, fx = 0, fz = team === 0 ? -1 : 1, behavior = 'hold', width, morale = 100, general = false, onWall = false }) {
    // onWall：站在城牆上的守軍（可以穿過城牆上下、站在牆上比較高）
    const sq = { id: this.squads.length, team, type, units: [], n0: n, behavior, mode: 'hold', order: null, cx: x, cz: z, alive: n, engaged: false, sel: false, morale, rout: false, general, onWall };
    for (let k = 0; k < n && this.n < this.MAX; k++) {
      const i = this.n++;
      this.team[i] = team; this.type[i] = type; this.squad[i] = sq.id; this.alive[i] = 1; this.hp[i] = STATS[type].hp;
      this.tgt[i] = -1; this.cd[i] = Math.random(); this.atk[i] = 0; this.ph[i] = Math.random() * 6; this.death[i] = 0; this.rt[i] = Math.random() * 0.3;
      this.slot[i] = k; this.shotCd[i] = Math.random() * 2; sq.units.push(i);
    }
    this.squads.push(sq);
    this.orderSquad(sq, x, z, fx, fz, width);
    for (const i of sq.units) { const s = this.slotPos(sq, this.slot[i]); this.x[i] = s.x + (Math.random() - 0.5) * 0.3; this.z[i] = s.z + (Math.random() - 0.5) * 0.3; this.hd[i] = Math.atan2(fx, fz); }
    this.start[team] += sq.units.length;
    return sq;
  }

  // 下命令：走到 (x,z)、面向 (fx,fz)、橫排寬度 width（公尺）
  // move：玩家下的移動命令——走到之前不停下來打架（除非敵人貼在身上）
  orderSquad(sq, x, z, fx, fz, width, move = false) {
    const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L;
    const st = STATS[sq.type], n = Math.max(1, sq.alive);
    const cols = sq.type === T.CAT ? n : width ? Math.max(3, Math.round(width / st.spacing)) : Math.max(4, Math.ceil(Math.sqrt(n * (sq.type === T.ARCHER ? 4 : 2.6))));   // 投石車排成一排
    sq.order = { x, z, fx, fz, cols, move, t: this.t };
    // 重新排隊：活著的人依照離新位置的遠近重新分配位置
    const live = sq.units.filter((i) => this.alive[i]);
    live.forEach((i, k) => { this.slot[i] = k; });
  }
  slotPos(sq, k) {
    const o = sq.order, st = STATS[sq.type], cols = o.cols, rows = Math.ceil(Math.max(1, sq.alive) / cols);
    const c = k % cols, r = Math.floor(k / cols);
    const lx = (c - (cols - 1) / 2) * st.spacing, lz = (r - (rows - 1) / 2) * st.spacing;
    // 右手方向 = (−fz, fx)；往後 = −f
    return { x: o.x + -o.fz * lx - o.fx * lz, z: o.z + o.fx * lx - o.fz * lz };
  }

  // ---------------------------------------------------------------- 空間格子
  cellOf(x, z) { const cx = Math.floor((x + GOX) / CELL), cz = Math.floor((z + GOZ) / CELL); return cx < 0 || cz < 0 || cx >= GW || cz >= GH ? -1 : cz * GW + cx; }
  buildGrid() {
    this.head.fill(-1);
    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i]) continue;
      const c = this.cellOf(this.x[i], this.z[i]); if (c < 0) continue;
      this.next[i] = this.head[c]; this.head[c] = i;
    }
  }
  // 半徑 R 內最近的敵人
  nearestEnemy(i, R) {
    const x = this.x[i], z = this.z[i], tm = this.team[i];
    const cx = Math.floor((x + GOX) / CELL), cz = Math.floor((z + GOZ) / CELL), rc = Math.ceil(R / CELL);
    let best = -1, bd = R * R;
    // 由近到遠一圈一圈找，找到後再多找一圈就停
    let found = -1;
    for (let ring = 0; ring <= rc; ring++) {
      if (found >= 0 && ring > found + 1) break;
      for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
        const gx = cx + dx, gz = cz + dz; if (gx < 0 || gz < 0 || gx >= GW || gz >= GH) continue;
        for (let j = this.head[gz * GW + gx]; j >= 0; j = this.next[j]) {
          if (this.team[j] === tm) continue;
          const d = (this.x[j] - x) ** 2 + (this.z[j] - z) ** 2;
          if (d < bd) { bd = d; best = j; if (found < 0) found = ring; }
        }
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- 每一格
  step(dt) {
    this.t += dt;
    this.buildGrid();
    const ter = this.ter;
    // 每隊：中心、剩幾人；電腦的隊伍下命令
    for (const sq of this.squads) {
      let sx = 0, sz = 0, c = 0;
      for (const i of sq.units) if (this.alive[i]) { sx += this.x[i]; sz += this.z[i]; c++; }
      sq.alive = c; if (c) { sq.cx = sx / c; sq.cz = sz / c; }
    }
    this.pickGenerals();
    for (const sq of this.squads) {
      const g = this.gen[sq.team];
      sq.aura = !!(g && !g.rout && g.alive && Math.hypot(g.cx - sq.cx, g.cz - sq.cz) < 30);
    }
    for (const sq of this.squads) if (sq.alive) this.moraleStep(sq, dt);
    for (const team of [0, 1]) {
      const g = this.gen[team];
      if (g && !this.genLost[team] && (g.rout || !g.alive)) {
        this.genLost[team] = true; this.events.general.push(team);
        for (const o of this.squads) if (o.team === team && o.alive && !o.rout) o.morale -= 25;
      }
    }
    for (const sq of this.squads) {
      if (sq.order && sq.order.move && (Math.hypot(sq.cx - sq.order.x, sq.cz - sq.order.z) < 4 || this.t - sq.order.t > 40)) sq.order.move = false;
      if (sq.alive) this.think(sq, dt);
    }

    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i]) { if (this.death[i] < 2.2) this.death[i] += dt * (this.death[i] < 1 ? 1.6 : 0.12); continue; }
      const sq = this.squads[this.squad[i]], st = STATS[this.type[i]], ty = this.type[i];
      this.atk[i] = Math.max(0, this.atk[i] - dt * 2.2);
      if (ty === T.CAV) this.shotCd[i] -= dt;
      // 找敵人（每 0.3 秒一次，錯開）
      this.rt[i] -= dt;
      let look = st.look;
      if (sq.mode === 'charge') look = Math.max(look, 22);
      if (ty === T.ARCHER && this.y[i] > 2) look *= 1.25;   // 站在山丘上（或城牆上）射得比較遠
      if (this.rt[i] <= 0) { this.rt[i] = 0.3; this.tgt[i] = this.nearestEnemy(i, look); }
      let t = this.tgt[i]; if (t >= 0 && !this.alive[t]) { t = this.tgt[i] = -1; this.rt[i] = 0; }
      // 要往哪裡走
      let gx, gz, stop = false, face = null;
      const s = this.slotPos(sq, this.slot[i]);
      if (sq.rout) t = -1;   // 潰散：不打了，只顧著逃
      // 移動命令還沒走到：只理會貼在身上的敵人
      if (sq.order.move && t >= 0 && (this.x[t] - this.x[i]) ** 2 + (this.z[t] - this.z[i]) ** 2 > 9) t = -1;
      // 城牆：會擋住這個人的牆和城門（守方的城門自己人可以走、站在牆上的守軍不受牆擋）
      const blk = !sq.onWall ? ter.blockers(this.team[i]) : null;
      if (blk && t >= 0 && ty !== T.ARCHER && ty !== T.CAT && ter.crosses(this.x[i], this.z[i], this.x[t], this.z[t], blk)) t = -1;   // 隔著牆打不到
      // 高低差太大（一個在城牆上、一個在地上）：近戰打不到，只能用射的
      const high = t >= 0 && Math.abs(this.y[t] - this.y[i]) > 2.5;
      if (high && ty !== T.ARCHER && ty !== T.CAT) t = -1;
      // 投石車：敵人的城門還在、又在射程內 → 先砸城門
      const gt = ty === T.CAT ? this.gateTarget(i, st.look) : null;
      if (gt) t = -1;
      if (t >= 0) {
        const dx = this.x[t] - this.x[i], dz = this.z[t] - this.z[i], d = Math.hypot(dx, dz);
        face = Math.atan2(dx, dz);
        if (ty === T.CAT && d > st.minR) {
          // 投石車：停下來，裝填好了就丟石頭
          stop = true; gx = this.x[i]; gz = this.z[i];
          this.shotCd[i] -= dt;
          if (this.shotCd[i] <= 0) { this.lob(i, t, d); this.shotCd[i] = st.rockCd * (0.85 + Math.random() * 0.3); this.atk[i] = 1; }
        } else if (ty === T.ARCHER && (d > 4 || high)) {
          // 弓箭手：在射程內就停下來射
          stop = true;
          this.shotCd[i] -= dt;
          if (this.shotCd[i] <= 0) { this.shoot(i, t, d); this.shotCd[i] = st.shootCd * (0.8 + Math.random() * 0.4); this.atk[i] = 1; }
          gx = this.x[i]; gz = this.z[i];
        } else if (d <= st.range + 0.4) {
          stop = true; gx = this.x[i]; gz = this.z[i];
          this.cd[i] -= dt;
          if (this.cd[i] <= 0) {
            const sp = Math.hypot(this.vx[i], this.vz[i]);
            let dmg = st.dmg * (0.8 + Math.random() * 0.4);
            const tt = this.type[t];
            if (ty === T.CAV && sp > 4.5 && this.shotCd[i] <= 0) {
              this.shotCd[i] = 5;
              if (tt === T.SPEAR) this.hurt(i, 30 * (0.8 + Math.random() * 0.4));   // 衝進槍陣：自己被槍尖刺到，衝鋒也沒用
              else { dmg *= 2.5; this.shaken(t, 1.2); }   // 騎兵衝鋒：第一下特別痛（也很嚇人），之後要跑開再衝才有
            }
            if (ty === T.SPEAR && tt === T.CAV) dmg *= 3;   // 長槍剋騎兵
            this.hurt(t, dmg, i);
            // 被從背後或側面打：士氣掉得比較快
            const vq = this.squads[this.squad[t]], o = vq.order;
            if (o) { const ax = this.x[i] - this.x[t], az = this.z[i] - this.z[t], L = Math.hypot(ax, az) || 1; if ((ax * o.fx + az * o.fz) / L < -0.2) this.shaken(t, 0.35); }
            this.cd[i] = st.cd * (0.85 + Math.random() * 0.3); this.atk[i] = 1; this.events.clash++;
          }
        } else { gx = this.x[t]; gz = this.z[t]; }
      } else if (sq.rout) { gx = this.x[i] + sq.runX * 10; gz = this.z[i] + sq.runZ * 10; } else { gx = s.x; gz = s.z; }
      if (gt) {
        stop = true; gx = this.x[i]; gz = this.z[i]; face = Math.atan2(gt.cx - this.x[i], gt.cz - this.z[i]);
        this.shotCd[i] -= dt;
        if (this.shotCd[i] <= 0) { this.lobAt(i, gt.cx, gt.cz, 0, 0, Math.hypot(gt.cx - this.x[i], gt.cz - this.z[i])); this.shotCd[i] = st.rockCd * (0.85 + Math.random() * 0.3); this.atk[i] = 1; }
      }
      // 要去的地方被牆擋住：找走得過去的城門繞過去；城門還沒破（攻方）就去打城門
      if (blk && !stop && ter.crosses(this.x[i], this.z[i], gx, gz, blk)) {
        let best = null, bd = 1e9;
        for (const g of ter.gates) if (g.hp <= 0 || g.owner === this.team[i]) { const d = Math.hypot(g.cx - this.x[i], g.cz - this.z[i]); if (d < bd) { bd = d; best = g; } }
        if (best) {
          if (bd > 2.5) { gx = best.cx; gz = best.cz; }
          else { const L = Math.hypot(gx - best.cx, gz - best.cz) || 1; gx = best.cx + (gx - best.cx) / L * 6; gz = best.cz + (gz - best.cz) / L * 6; }
        } else {
          for (const g of ter.gates) if (g.hp > 0) { const d = Math.hypot(g.cx - this.x[i], g.cz - this.z[i]); if (d < bd) { bd = d; best = g; } }
          if (best) {
            const q = ter.segInfo(this.x[i], this.z[i], best);
            // 城門前面排開（沿著城門的方向散開一點，不會全部擠在正中間）
            const ux = best.x1 - best.x0, uz = best.z1 - best.z0, UL = Math.hypot(ux, uz) || 1, off = ((i * 0.618) % 1 - 0.5) * (UL - 1);
            gx = best.cx + q.nx * 2.2 + ux / UL * off; gz = best.cz + q.nz * 2.2 + uz / UL * off;
            // 貼著城門就砍城門（城門很厚：一個人砍一下只掉一點點）
            if (q.d < 2.8 && ty !== T.ARCHER && ty !== T.CAT) {
              stop = true; face = Math.atan2(-q.nx, -q.nz);
              this.cd[i] -= dt;
              if (this.cd[i] <= 0) { this.hitGate(best, st.dmg * (0.8 + Math.random() * 0.4) * (ty === T.SWORD ? 0.15 : 0.1)); this.cd[i] = st.cd * (0.85 + Math.random() * 0.3); this.atk[i] = 1; }
            }
          }
        }
      }
      // 速度
      let dx = gx - this.x[i], dz = gz - this.z[i]; const dist = Math.hypot(dx, dz);
      let speed = st.speed * ter.speedAt(this.x[i], this.z[i]);
      if (sq.rout) speed *= 1.1;
      else if (t < 0 && sq.mode !== 'charge') speed *= Math.min(1, dist / 1.5 + 0.15);   // 快到位置就放慢
      let wx = 0, wz = 0;
      if (!stop && dist > 0.15) { wx = dx / dist * speed; wz = dz / dist * speed; }
      // 閃開旁邊的人
      const cx = Math.floor((this.x[i] + GOX) / CELL), cz = Math.floor((this.z[i] + GOZ) / CELL);
      const rad = ty === T.CAV ? 1.35 : 0.75;
      for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
        const gxx = cx + ox, gzz = cz + oz; if (gxx < 0 || gzz < 0 || gxx >= GW || gzz >= GH) continue;
        for (let j = this.head[gzz * GW + gxx]; j >= 0; j = this.next[j]) {
          if (j === i) continue;
          const ex = this.x[i] - this.x[j], ez = this.z[i] - this.z[j], d2 = ex * ex + ez * ez;
          const rr = rad + (this.type[j] === T.CAV ? 1.35 : 0.75);
          if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d * 6; wx += ex * k; wz += ez * k; }
        }
      }
      const acc = ty === T.CAV ? 4 : 8;
      this.vx[i] += (wx - this.vx[i]) * Math.min(1, dt * acc); this.vz[i] += (wz - this.vz[i]) * Math.min(1, dt * acc);
      this.x[i] = Math.max(-118, Math.min(118, this.x[i] + this.vx[i] * dt)); this.z[i] = Math.max(-78, Math.min(78, this.z[i] + this.vz[i] * dt));
      // 撞到牆：推回牆外，往牆裡面的速度拿掉（所以會沿著牆滑開）
      if (blk) for (const w of blk) {
        const q = ter.segInfo(this.x[i], this.z[i], w), R = WALL.thick / 2 + (ty === T.CAV ? 1 : 0.5);
        if (q.d < R) { this.x[i] += q.nx * (R - q.d); this.z[i] += q.nz * (R - q.d); const vn = this.vx[i] * q.nx + this.vz[i] * q.nz; if (vn < 0) { this.vx[i] -= vn * q.nx; this.vz[i] -= vn * q.nz; } }
      }
      this.y[i] = ter.height(this.x[i], this.z[i]) + (sq.onWall && ter.walls.length && ter.onWall(this.x[i], this.z[i]) ? WALL.h : 0);
      // 朝向
      const sp = Math.hypot(this.vx[i], this.vz[i]);
      let want = face ?? (sp > 0.4 ? Math.atan2(this.vx[i], this.vz[i]) : Math.atan2(sq.order.fx, sq.order.fz));
      let dh = want - this.hd[i]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      this.hd[i] += dh * Math.min(1, dt * 6);
      this.ph[i] += dt * sp * (ty === T.CAV ? 1.6 : 2.8);
    }
    this.stepArrows(dt); this.stepRocks(dt);
  }

  hurt(t, dmg) {
    if (!this.alive[t]) return;
    const sq = this.squads[this.squad[t]];
    if (sq.rout) dmg *= 1.3;   // 逃跑的人背對敵人
    this.hp[t] -= dmg;
    if (this.hp[t] <= 0) { this.alive[t] = 0; this.death[t] = 0.001; this.events.deaths[this.team[t]]++; sq.morale -= 85 / sq.n0 * (sq.aura ? 0.6 : 1); }
  }
  shaken(t, m) { const sq = this.squads[this.squad[t]]; sq.morale -= m * (sq.aura ? 0.6 : 1); }
  // 將軍跟哪一隊：戰役有指定（general: true）就用那隊，不然選最靠近全軍中心的劍盾兵或長槍兵
  pickGenerals() {
    for (const team of [0, 1]) {
      if (this.gen[team] || this.genLost[team]) continue;
      const mine = this.squads.filter((q) => q.team === team && q.alive); if (!mine.length) continue;
      let g = mine.find((q) => q.general);
      if (!g) {
        let cx = 0, cz = 0; for (const q of mine) { cx += q.cx; cz += q.cz; } cx /= mine.length; cz /= mine.length;
        const pool = mine.filter((q) => q.type === T.SWORD || q.type === T.SPEAR); const list = pool.length ? pool : mine;
        g = list.reduce((a, q) => (Math.hypot(q.cx - cx, q.cz - cz) < Math.hypot(a.cx - cx, a.cz - cz) ? q : a));
      }
      g.general = true; this.gen[team] = g;
    }
  }
  // ---------------------------------------------------------------- 士氣
  moraleStep(sq, dt) {
    const e = this.nearestSquad(sq, 1 - sq.team, true), d = e ? e.d : 999;
    if (sq.rout) {
      sq.morale = Math.min(100, sq.morale + dt * (d < 22 ? 0.6 : 7) * (sq.aura ? 1.5 : 1));
      // 逃跑方向：離開最近的敵人，往自己的陣地（藍軍 +z、紅軍 −z）
      let rx = e ? sq.cx - e.sq.cx : 0, rz = e ? sq.cz - e.sq.cz : 0; const L = Math.hypot(rx, rz) || 1;
      rx = rx / L * 0.6; rz = rz / L * 0.6 + (sq.team === 0 ? 1 : -1) * 0.8; const L2 = Math.hypot(rx, rz) || 1;
      sq.runX = rx / L2; sq.runZ = rz / L2;
      if (sq.morale >= (sq.aura ? 40 : 50) && d > 26) {
        sq.rout = false; sq.mode = 'hold'; this.events.rally.push(sq);
        const fx = e ? e.sq.cx - sq.cx : 0, fz = e ? e.sq.cz - sq.cz : (sq.team === 0 ? -1 : 1);
        this.orderSquad(sq, sq.cx, sq.cz, fx, fz);
      }
      return;
    }
    if (d > 20) sq.morale = Math.min(100, sq.morale + dt * 2.5 * (sq.aura ? 1.5 : 1));   // 沒在打的時候慢慢回復
    if (sq.morale < 20 && sq.alive > 0) {
      sq.rout = true; sq.mode = 'rout'; sq.morale = Math.max(sq.morale, 0); this.routs++; this.events.routs.push(sq);
      for (const o of this.squads) if (o !== sq && o.team === sq.team && o.alive && !o.rout && Math.hypot(o.cx - sq.cx, o.cz - sq.cz) < 28) o.morale -= 10;
    }
  }
  // 還在打（沒有潰散）的人數
  fighting(team) { let c = 0; for (const sq of this.squads) if (sq.team === team && !sq.rout) c += sq.alive; return c; }

  // ---------------------------------------------------------------- 弓箭
  shoot(i, t, d) {
    // 預測目標位置，算出拋物線的初速度
    const T0 = Math.max(0.8, d / 24);
    const px = this.x[t] + this.vx[t] * T0 + (Math.random() - 0.5) * (1 + d * 0.05), pz = this.z[t] + this.vz[t] * T0 + (Math.random() - 0.5) * (1 + d * 0.05);
    const py = this.y[t] + 0.9;   // 目標的高度（站在城牆上的人比較高）
    const sx = this.x[i], sy = this.y[i] + 1.5, sz = this.z[i];
    this.arrows.push({ x: sx, y: sy, z: sz, vx: (px - sx) / T0, vy: (py - sy + 0.5 * G * T0 * T0) / T0, vz: (pz - sz) / T0, team: this.team[i], stuck: 0, life: 0, k: this.squads[this.squad[i]].onWall ? 1.3 : 1 });   // k：城牆上往下射比較有力
    this.events.volley++;
  }
  stepArrows(dt) {
    const keep = [];
    for (const a of this.arrows) {
      if (a.stuck) { a.stuck += dt; if (a.stuck < 4) keep.push(a); continue; }
      a.life += dt;
      a.vy -= G * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
      // 打到人：箭的位置附近（身高範圍內）有敵人
      if (a.vy < 0 && a.y < this.ter.height(a.x, a.z) + (this.ter.walls.length ? 2 + WALL.h : 2)) {
        const c = this.cellOf(a.x, a.z);
        let hit = -1;
        if (c >= 0) {
          const cx = c % GW, cz = (c / GW) | 0;
          for (let oz = -1; oz <= 1 && hit < 0; oz++) for (let ox = -1; ox <= 1 && hit < 0; ox++) {
            const gx = cx + ox, gz = cz + oz; if (gx < 0 || gz < 0 || gx >= GW || gz >= GH) continue;
            for (let j = this.head[gz * GW + gx]; j >= 0; j = this.next[j]) {
              if (this.team[j] === a.team || !this.alive[j]) continue;
              if ((this.x[j] - a.x) ** 2 + (this.z[j] - a.z) ** 2 < 0.55 && a.y < this.y[j] + 2 && a.y > this.y[j]) { hit = j; break; }
            }
          }
        }
        if (hit >= 0) {
          let dmg = STATS[T.ARCHER].shoot * (0.8 + Math.random() * 0.4) * (a.k || 1);
          if (this.type[hit] === T.SWORD) dmg *= 0.5;                 // 盾牌擋掉一部分的箭
          if (this.ter.forestAt(this.x[hit], this.z[hit])) dmg *= 0.5;   // 樹林擋箭
          if (this.y[hit] - this.ter.height(this.x[hit], this.z[hit]) > 2) dmg *= 0.35;   // 城牆上有城垛擋箭
          this.hurt(hit, dmg);
          continue;   // 射中的箭就消失
        }
      }
      if (a.y < this.ter.height(a.x, a.z)) { a.stuck = 0.001; a.y = this.ter.height(a.x, a.z) + 0.1; }
      if (a.life < 8) keep.push(a);
    }
    this.arrows = keep;
  }

  // ---------------------------------------------------------------- 投石車的石頭
  lob(i, t, d) { this.lobAt(i, this.x[t], this.z[t], this.vx[t], this.vz[t], d); }
  lobAt(i, tx, tz, tvx, tvz, d) {
    const T0 = Math.max(1.6, d / 18), sc = 2 + d * 0.06;   // 越遠越不準
    const px = tx + tvx * T0 + (Math.random() - 0.5) * sc, pz = tz + tvz * T0 + (Math.random() - 0.5) * sc;
    const py = this.ter.height(px, pz);
    const sx = this.x[i], sy = this.y[i] + 3, sz = this.z[i];
    this.rocks.push({ x: sx, y: sy, z: sz, vx: (px - sx) / T0, vy: (py - sy + 0.5 * G * T0 * T0) / T0, vz: (pz - sz) / T0, team: this.team[i], landed: 0 });
  }
  stepRocks(dt) {
    const st = STATS[T.CAT], keep = [];
    for (const r of this.rocks) {
      if (r.landed) { r.landed += dt; if (r.landed < 3) keep.push(r); continue; }
      r.vy -= G * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt;
      const gy = this.ter.height(r.x, r.z);
      if (r.y > gy + 0.4) { keep.push(r); continue; }
      // 落地：砸到一圈敵人
      r.y = gy + 0.4; r.landed = 0.001; keep.push(r); this.events.booms.push({ x: r.x, z: r.z });
      for (const g of this.ter.gates) if (g.hp > 0 && g.owner !== r.team && this.ter.segInfo(r.x, r.z, g).d < 3.5) this.hitGate(g, 60);   // 砸到城門
      const R = st.rockR, c = this.cellOf(r.x, r.z); if (c < 0) continue;
      const cx = c % GW, cz = (c / GW) | 0, rc = Math.ceil(R / CELL);
      for (let oz = -rc; oz <= rc; oz++) for (let ox = -rc; ox <= rc; ox++) {
        const gx = cx + ox, gz2 = cz + oz; if (gx < 0 || gz2 < 0 || gx >= GW || gz2 >= GH) continue;
        for (let j = this.head[gz2 * GW + gx]; j >= 0; j = this.next[j]) {
          if (this.team[j] === r.team || !this.alive[j]) continue;
          const d = Math.hypot(this.x[j] - r.x, this.z[j] - r.z); if (d > R) continue;
          this.hurt(j, st.rock * (1 - d / R * 0.6) * (this.type[j] === T.CAT ? 0.5 : 1));
          this.shaken(j, 0.8);
        }
      }
    }
    this.rocks = keep;
  }

  // ---------------------------------------------------------------- 城門
  hitGate(g, dmg) {
    if (g.hp <= 0) return;
    g.hp -= dmg; this.events.gateHit++;
    if (g.hp <= 0) { g.hp = 0; this.events.gateBroken.push(g); }
  }
  // 投石車要砸的城門：敵人的、還沒破、在射程內（太近也不行）
  gateTarget(i, R) {
    let best = null, bd = R;
    for (const g of this.ter.gates) {
      if (g.hp <= 0 || g.owner === this.team[i]) continue;
      const d = Math.hypot(g.cx - this.x[i], g.cz - this.z[i]); if (d < bd && d > STATS[T.CAT].minR) { bd = d; best = g; }
    }
    return best;
  }

  // ---------------------------------------------------------------- 隊伍的大腦
  nearestSquad(sq, team, noRout = false) {
    let best = null, bd = Infinity;
    for (const o of this.squads) { if (o.team !== team || !o.alive || (noRout && o.rout)) continue; const d = (o.cx - sq.cx) ** 2 + (o.cz - sq.cz) ** 2; if (d < bd) { bd = d; best = o; } }
    return best ? { sq: best, d: Math.sqrt(bd) } : null;
  }
  think(sq, dt) {
    if (sq.rout) return;
    sq.thinkT = (sq.thinkT || 0) - dt;
    if (sq.thinkT > 0) return;
    sq.thinkT = 0.5;
    const enemy = this.nearestSquad(sq, 1 - sq.team);
    if (!enemy) return;
    const e = enemy.sq, d = enemy.d;
    sq.engaged = d < 18;
    if (sq.mode === 'charge') {
      // 衝鋒：一直往最近的敵隊走
      this.orderSquad(sq, e.cx, e.cz, e.cx - sq.cx, e.cz - sq.cz, sq.order.cols * STATS[sq.type].spacing);
      return;
    }
    if (sq.team === 0) return;   // 玩家的隊伍只照命令
    if (sq.type === T.CAT) return;   // 電腦的投石車：站在原地一直丟
    // 電腦
    const b = sq.behavior;
    if (b === 'hold') { if (d < (sq.type === T.ARCHER ? 30 : 26)) sq.mode = 'charge'; return; }
    if (b === 'wait') { if (this.t > (sq.waitT || 20)) sq.mode = 'charge'; return; }
    if (b === 'advance') { sq.mode = 'charge'; return; }
    if (b === 'flank') {
      // 騎兵：先繞到側邊，再衝弓箭手（沒有弓箭手就衝最近的）
      const archers = this.squads.filter((o) => o.team !== sq.team && o.alive && (o.type === T.ARCHER || o.type === T.CAT));
      const tgt = archers[0] || e;
      if (!sq.flankDone) {
        const side = sq.cx < 0 ? -1 : 1;
        const fx = tgt.cx + side * 38, fz = tgt.cz;
        if (Math.hypot(sq.cx - fx, sq.cz - fz) < 10 || this.t > 30) sq.flankDone = true;
        else this.orderSquad(sq, fx, fz, tgt.cx - fx, tgt.cz - fz);
      } else this.orderSquad(sq, tgt.cx, tgt.cz, tgt.cx - sq.cx, tgt.cz - sq.cz);
    }
  }

  count(team) { let c = 0; for (const sq of this.squads) if (sq.team === team) c += sq.alive; return c; }
}
