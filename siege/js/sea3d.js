// 萬軍守城（複製自千軍突圍 rush/js）— 海底王國的 3D 模型：河豚（平常、鼓起來）、水母、螃蟹、章魚大王、海底路邊擺設
// 跟其他 3D 模型一樣在背景烤成精靈圖；烤不出來就用 sea.js 的 2D 圖
'use strict';

function puffer3(K, { f, big }) {
  const wag = [1, 0, -1, 0][f], r = big ? 0.66 : 0.37, y = big ? 0.82 : 0.6;
  const TOP = K.M(0xffc22e, { r: 0.4, cc: 0.6 }), BEL = K.M(0xfff3d6, { r: 0.5, cc: 0.3 }), FIN = K.M(0xff8a2a, { r: 0.5, ds: 1 }), SPK = K.M(big ? 0xfff2c0 : 0xe89a1c, { r: 0.4 }), DOT = K.M(0xc87812, { r: 0.6 });
  K.grp([0, y + wag * 0.02, 0], [0, wag * 0.08, 0], () => {
    K.sph([r, r * 0.95, r], [0, 0, 0], TOP, null, 30);
    K.sph([r * 0.9, r * 0.72, r * 0.86], [0, -r * 0.3, r * 0.19], BEL, null, 26);
    // 刺：均勻撒在球面上
    const n = big ? 58 : 30, L = big ? 0.27 : 0.1;
    for (let i = 0; i < n; i++) {
      const yy = 1 - (i + 0.5) / n * 2, rr0 = Math.sqrt(1 - yy * yy), a = i * 2.39996, d = [Math.cos(a) * rr0, yy, Math.sin(a) * rr0];
      if (d[2] > 0.55 && d[1] > -0.45 && d[1] < 0.5) continue;   // 臉上不長刺
      K.horn([[d[0] * r * 0.94, d[1] * r * 0.9, d[2] * r * 0.94], [d[0] * (r + L), d[1] * (r + L), d[2] * (r + L)]], big ? 0.055 : 0.035, SPK, 0.004);
    }
    for (const [dx, dy, dz] of [[-0.5, 0.72, 0.3], [0.05, 0.9, 0.25], [0.52, 0.7, 0.32]]) K.sph([r * 0.15, r * 0.09, r * 0.14], [dx * r, dy * r, dz * r], DOT, null, 12);
    // 臉
    for (const sd of [-1, 1]) {
      K.eye([sd * r * 0.42, r * 0.2, r * 0.84], r * 0.25, 0x2a1400, [0, -0.1]);
      if (big) K.box(r * 0.42, r * 0.09, 0.05, [sd * r * 0.42, r * 0.5, r * 0.92], K.M(0x7a3a08), 0.02, [0.3, 0, sd * 0.42]);
      K.sph([r * 0.13, r * 0.08, r * 0.05], [sd * r * 0.68, -r * 0.1, r * 0.76], K.M(0xff9a8a, { r: 0.6 }), null, 10);
      // 側鰭
      K.grp([sd * r * 0.93, 0, 0], [0, 0, sd * (0.15 + wag * 0.35)], () => K.ext([0, r * 0.2, sd * r * 0.62, r * 0.42, sd * r * 0.72, 0, sd * r * 0.56, -r * 0.3, 0, -r * 0.18], 0.04, [0, 0, 0], FIN, [0, -sd * 0.5, 0], 0.008));
    }
    K.tor(r * 0.15, r * 0.07, [0, -r * 0.18, r * 0.98], K.M(0xe0603a, { r: 0.4, cc: 0.5 }), null, Math.PI * 2, 16);
    K.sph(r * 0.1, [0, -r * 0.18, r * 0.97], K.M(0x5a1408), null, 10);
    // 背鰭、尾巴
    K.ext([-0.16, 0, 0, r * 0.45, 0.14, 0], 0.04, [0, r * 0.85, -r * 0.2], FIN, [0, Math.PI / 2, 0], 0.008);
    K.ext([0, r * 0.12, -r * 0.6, r * 0.42, -r * 0.48, 0, -r * 0.6, -r * 0.42, 0, -r * 0.12], 0.04, [wag * 0.08, 0, -r * 0.92], FIN, [0, -Math.PI / 2 + wag * 0.3, 0], 0.008);
  });
}

function jelly3(K, { f }) {
  const sq = [1, 0.94, 0.88, 0.94][f], a0 = f * 1.571;
  const BELL = K.M(0xff8ae6, { r: 0.12, cc: 1, op: 0.9, e: 0x7a1a7a, ei: 0.55 }), CORE = K.M(0xffe0ff, { glow: 1 }), RIM = K.M(0xffc4f4, { r: 0.25, cc: 1, e: 0x6a2070, ei: 0.5 });
  const T1 = K.M(0xffb4ee, { r: 0.4, cc: 0.6, e: 0x5a1a60, ei: 0.5 }), T2 = K.M(0xb878ff, { r: 0.4, cc: 0.6, e: 0x3a1070, ei: 0.5 }), SPOT = K.M(0xfff6a8, { glow: 1 });
  const w = 0.5 / sq, h = 0.52 * sq + 0.06;
  K.grp([0, 0.86, 0], null, () => {
    // 觸手（波浪）
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.26, s = k => Math.sin(a0 + i * 1.3 + k * 1.5) * 0.07;
      K.horn([[x, 0.02, z], [x + s(0), -0.18, z], [x + s(1), -0.38, z], [x + s(2), -0.56 - (i % 2) * 0.14, z], [x + s(3), -0.68 - (i % 2) * 0.16, z]], i % 2 ? 0.05 : 0.036, i % 2 ? T1 : T2, 0.012);
    }
    K.dome([w, h, w * 0.94], [0, 0, 0], BELL, null, 0.52);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; K.sph([0.12, 0.08, 0.1], [Math.cos(a) * w * 0.93, -0.01, Math.sin(a) * w * 0.88], RIM, null, 12); }
    for (const [x, y, z] of [[-0.24, 0.66, 0.42], [0.06, 0.8, 0.45], [0.3, 0.62, 0.45], [-0.02, 0.98, 0.05], [-0.36, 0.72, 0.1]]) K.sph(0.045, [x * w * 2, y * h, z * w * 2 * 0.9], SPOT, null, 10);
    K.sph([0.2, 0.1, 0.16], [0, -0.03, 0.05], CORE, null, 14);
    // 可愛的臉
    for (const sd of [-1, 1]) { K.eye([sd * 0.15, 0.16, w * 0.88], 0.08, 0x4a1060, [0, 0]); K.sph([0.05, 0.03, 0.02], [sd * 0.27, 0.07, w * 0.82], K.M(0xff5aa0, { r: 0.6 }), null, 8); }
    K.tor(0.05, 0.014, [0, 0.07, w * 0.95], K.M(0x7a1a80), [0, 0, Math.PI], Math.PI, 12);
  });
}

function crab3(K, { f }) {
  const P = walk3(f);
  const SH = K.M(0xf0562c, { r: 0.35, cc: 0.8 }), SH2 = K.M(0xd03e1c, { r: 0.4, cc: 0.6 }), BEL = K.M(0xffd8a8, { r: 0.5 }), DOT = K.M(0xffd27a, { r: 0.5 }), DK = K.M(0x5a1408, { r: 0.5 });
  // 腳：左右各三隻，輪流抬
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const l = Math.max(0, Math.sin(P.a + i * 2.1 + (sd > 0 ? 1.6 : 0))) * 0.14, z = 0.12 - i * 0.2, o = 0.62 + i * 0.05;
    K.cap([sd * 0.36, 0.34, z], [sd * o, 0.46 + l, z], 0.06, SH2, 0.05); K.cap([sd * o, 0.46 + l, z], [sd * (o + 0.18), 0.0 + l, z + 0.06], 0.05, SH2, 0.015);
  }
  K.grp([0, P.up, 0], [0, 0, P.s * 0.05], () => {
    K.sph([0.52, 0.3, 0.4], [0, 0.44, 0], SH, null, 30);
    K.sph([0.42, 0.2, 0.3], [0, 0.35, 0.12], BEL, null, 22);
    for (const [x, z, r] of [[-0.24, -0.02, 0.07], [0.02, -0.12, 0.09], [0.26, 0, 0.065]]) K.sph([r, r * 0.4, r], [x, 0.7 - Math.abs(x) * 0.2, z], DOT, null, 12);
    for (let i = -2; i <= 2; i++) K.cone(0.04, 0.1, [i * 0.18, 0.62 - Math.abs(i) * 0.06, -0.26], SH2, [-0.7, 0, -i * 0.25], 8);
    // 眼睛長在柄上
    for (const sd of [-1, 1]) { K.cap([sd * 0.13, 0.62, 0.24], [sd * 0.16, 0.86, 0.3], 0.035, SH2); K.eye([sd * 0.16, 0.93, 0.3], 0.1, 0x3a0c00, [0, -0.1]); K.box(0.19, 0.04, 0.05, [sd * 0.16, 1.03, 0.36], DK, 0.015, [0.2, 0, sd * 0.4]); }
    K.sph([0.12, 0.045, 0.03], [0, 0.42, 0.4], DK, null, 12);
    // 大鉗子舉高高
    for (const sd of [-1, 1]) {
      const up = 0.85 + sd * P.s * 0.07;
      K.cap([sd * 0.42, 0.45, 0.2], [sd * 0.74, 0.55, 0.3], 0.08, SH2); K.cap([sd * 0.74, 0.55, 0.3], [sd * 0.74, up - 0.08, 0.32], 0.075, SH2);
      K.grp([sd * 0.74, up + 0.06, 0.34], [0.1, 0, -sd * 0.25], () => {
        K.sph([0.19, 0.2, 0.13], [0, 0, 0], SH, null, 20);
        K.horn([[-0.08, 0.1, 0], [-0.17, 0.3, 0], [-0.05, 0.46, 0.02]], 0.11, SH, 0.012);
        K.horn([[0.1, 0.1, 0], [0.16, 0.26, 0], [0.07, 0.38, 0.02]], 0.08, SH, 0.012);
        for (let k = 0; k < 2; k++) K.sph(0.022, [-0.07 + k * 0.01, 0.22 + k * 0.09, 0.06], K.M(0xfff0d8), null, 6);
      });
    }
  });
}

// ---------- 頭目：章魚大王 ----------
BOSS3.kraken = function (K, a) {
  const B = a.bob, rage = a.rage, up = B * 0.6;
  const SK = K.M(rage ? 0xf0503e : 0xf05c98, { r: 0.35, cc: 0.8 }), SK2 = K.M(rage ? 0xc03038 : 0xc84a88, { r: 0.4, cc: 0.6 }), BEL = K.M(0xffd6e2, { r: 0.5, cc: 0.4 });
  const SUC = K.M(0xffe8f0, { r: 0.45 }), SPOT = K.M(rage ? 0xffb04a : 0xffb8d8, { r: 0.45 }), GOLD = K.M(0xffc21e, { r: 0.28, m: 0.25, cc: 1, e: 0x7a4a00, ei: 0.55 }), DK = K.M(0x4a0e38, { r: 0.4 });
  // 一隻觸手：沿著曲線一節一節變細，朝鏡頭那面有吸盤
  const arm = (P0, P1, P2, r0, side) => {
    const n = 11, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([0, 1, 2].map(k => u * u * P0[k] + 2 * t * u * P1[k] + t * t * P2[k])); }
    K.horn(pts, r0, SK, 0.09);
    for (let i = 2; i < n; i += 1) { const r = r0 + (0.09 - r0) * (i / n), p = pts[i]; K.sph([r * 0.42, r * 0.42, r * 0.3], [p[0] + side * r * 0.3, p[1] + r * 0.05, p[2] + r * 0.86], SUC, null, 10); }
    K.sph(0.1, pts[n], SK, null, 10);
  };
  // 地上的六隻（慢慢擺動、捲起來）
  for (let i = 0; i < 6; i++) {
    const sd = i % 2 ? 1 : -1, k = i >> 1, w = Math.sin(a.ph * 2 + i * 1.7) * 0.22;
    const an = [0.35, 0.95, -0.35][k], L = [2.75, 2.15, 2.5][k];
    const ex = sd * Math.cos(an) * L, ez = Math.sin(an) * L;
    arm([sd * 0.75 * Math.cos(an), 0.75, 0.7 * Math.sin(an)], [ex * 0.75, 0.0 + Math.abs(w) * 0.6, ez * 0.75 + 0.2], [ex + w, 0.5 + w * 0.8 + (k === 0 ? 0.5 : 0.1), ez + 0.25], 0.42, sd * 0.2);
  }
  // 舉起來的兩隻（攻擊：高舉 → 往前打）
  for (const sd of [-1, 1]) {
    if (a.raise) arm([sd * 0.95, 1.5, 0.2], [sd * 2.9, 2.2, 0.6], [sd * 1.75, 5.6, 0.6], 0.46, -sd * 0.4);
    else if (a.ap > 0) arm([sd * 0.95, 1.5, 0.3], [sd * 2.6, 2.6 - a.ap * 1.2, 1.3], [sd * 2.1, 0.7 - a.ap * 0.4, 2.0 + a.ap * 0.8], 0.46, 0);
    else arm([sd * 0.95, 1.5, 0.2], [sd * 2.9, 0.9 + up, 0.7], [sd * 2.35 + Math.sin(a.ph * 2 + sd) * 0.12, 3.25 + up * 2, 0.7], 0.46, -sd * 0.4);
  }
  // 身體（裙襬）與大頭
  K.sph([1.35, 0.95, 1.15], [0, 1.25 + up * 0.5, 0], SK, null, 30);
  K.sph([1.55, 1.62, 1.35], [0, 2.95 + up, -0.15], SK, null, 36);
  K.sph([1.0, 0.66, 0.6], [0, 1.85 + up, 0.72], BEL, null, 26);
  for (const [x, y, z, r] of [[-1.05, 3.55, 0.65, 0.24], [1.1, 3.35, 0.7, 0.28], [0.8, 4.0, 0.62, 0.17], [-0.6, 4.1, 0.7, 0.2], [0.05, 3.75, 1.05, 0.13], [-1.38, 2.95, 0.35, 0.15]]) K.sph([r, r, r * 0.5], [x, y + up, z], SPOT, null, 16);
  // 皇冠
  K.grp([0, 4.38 + up, 0.1], [0.16, 0, 0.05], () => {
    K.cyl(0.74, 0.66, 0.34, [0, 0.1, 0], GOLD, null, 28, false);
    K.tor(0.72, 0.075, [0, -0.04, 0], GOLD, [Math.PI / 2, 0, 0], Math.PI * 2, 30);
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + 0.45; K.cone(0.2, 0.52, [Math.cos(an) * 0.64, 0.5, Math.sin(an) * 0.64], GOLD, null, 10); K.sph(0.1, [Math.cos(an) * 0.64, 0.8, Math.sin(an) * 0.64], K.M(0xf4f8ff, { r: 0.1, cc: 1 }), null, 12); }
    for (const [x, c] of [[-0.42, 0x3fd8a0], [0, 0x3fc0ff], [0.42, 0x3fd8a0]]) K.sph([0.12, 0.14, 0.07], [x, 0.1, Math.sqrt(0.52 - x * x)], K.M(c, { r: 0.05, cc: 1, e: 0x0a4060 }), null, 12);
  });
  // 臉
  for (const sd of [-1, 1]) {
    K.sph([0.5, 0.54, 0.3], [sd * 0.6, 2.88 + up, 0.98], SK2, null, 22);
    K.eye([sd * 0.6, 2.88 + up, 1.12], 0.4, rage ? 0xd80a30 : 0x2a1048, [-sd * 0.15, -0.1], rage ? 0xfff0b0 : 0xffffff);
    K.box(0.8, 0.17, 0.2, [sd * 0.62, 3.36 + up + (a.raise ? 0.1 : 0), 1.3], DK, 0.07, [0.2, 0, sd * 0.38]);
    K.sph([0.2, 0.11, 0.08], [sd * 1.05, 2.4 + up, 1.0], K.M(0xff4a80, { r: 0.6 }), null, 12);
  }
  // 噴墨汁的嘴
  const o = a.raise ? 0.16 : 0.12 + a.ap * 0.14;
  K.tor(0.24 + o * 0.5, 0.1, [0, 2.08 + up, 1.36], SK2, [-0.15, 0, 0], Math.PI * 2, 22);
  K.sph([0.22 + o * 0.4, 0.2 + o * 0.5, 0.08], [0, 2.08 + up, 1.38], DK, null, 18);
};

// ---------- 海底路邊擺設 ----------
const SEA_DECOR3 = {
  coral(K, { v }) {
    const r = rng(201 + v * 7), col = [[0xff7a98, 0xffb4c4], [0xffa23a, 0xffd88a], [0xb06af0, 0xdab0ff]][v], A = K.M(col[0], { r: 0.55, cc: 0.3 }), TIP = K.M(col[1], { r: 0.5 }), RK = K.M(0x6a8f98, { r: 0.9, flat: true });
    K.mesh(new K.T.DodecahedronGeometry(1, 0), RK, [0, 0.1, 0], [0, v, 0], [0.85, 0.28, 0.6]);
    const br = (p, a, b, l, w, d) => {
      const q = [p[0] + Math.sin(a) * Math.cos(b) * l, p[1] + Math.cos(a) * l, p[2] + Math.sin(a) * Math.sin(b) * l];
      K.cap(p, q, w, A, w * 0.78);
      if (d <= 0) { K.sph(w * 1.15, q, TIP, null, 10); return; }
      for (let i = 0; i < 2 + (d > 1 ? 1 : 0); i++) br(q, a * 0.6 + 0.35 + r() * 0.35, b + i * 2.4 + r() * 0.8, l * (0.62 + r() * 0.16), w * 0.72, d - 1);
    };
    br([-0.28, 0.2, 0], 0.32, 3.0, 0.66, 0.16, 2); br([0.3, 0.2, 0.05], 0.26, 0.2, 0.76, 0.17, 2); br([0, 0.2, -0.1], 0.05, 1.2, 0.62, 0.14, 1);
    // 旁邊的腦珊瑚
    K.sph([0.34, 0.26, 0.3], [v === 1 ? -0.75 : 0.8, 0.2, 0.35], K.M([0xffd66a, 0xff8ab0, 0x5fe0c0][v], { r: 0.7 }), null, 18);
    for (let i = 0; i < 4; i++) K.tor(0.12 + i * 0.05, 0.018, [v === 1 ? -0.75 : 0.8, 0.4 - i * 0.04, 0.35], K.M([0xe0a830, 0xd85a88, 0x2fb090][v], { r: 0.7 }), [Math.PI / 2, 0, 0], 6.28, 16);
  },
  kelp(K, { v }) {
    const r = rng(221 + v * 5), C = [[0x4fd88a, 0x2fae6c, 0xa8f5b8], [0xb4e048, 0x86bc30, 0xe8ffa0], [0x3fd8b4, 0x22a892, 0xa0ffe4]][v].map(c => K.M(c, { r: 0.55, cc: 0.3, ds: 1 }));
    // 一條一條寬寬的長葉子，往上越來越窄、像水波一樣彎
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.19 + (r() - 0.5) * 0.12, z = (r() - 0.5) * 0.6, h = 1.7 + r() * 1.9, ph = r() * 6, w0 = 0.15 + r() * 0.05, L = [], Rr = [], n = 12;
      for (let k = 0; k <= n; k++) { const t = k / n, c = Math.sin(ph + t * 5) * 0.2 * (0.25 + t), w = w0 * (0.55 + 0.6 * Math.sin(Math.min(1, t * 1.5) * 1.57)) * (1 - t * t * 0.92); L.push([c - w, h * t]); Rr.unshift([c + w, h * t]); }
      const pts = L.concat(Rr).flat();
      K.ext(pts, 0.05, [x, 0, z], C[i % 2], [0, (r() - 0.5) * 0.7, 0], 0.012);
      K.ext(L.map((p, k) => [(p[0] + Rr[n - k][0]) / 2 - 0.014, p[1]]).concat(L.map((p, k) => [(p[0] + Rr[n - k][0]) / 2 + 0.014, p[1]]).reverse()).flat(), 0.075, [x, 0, z], C[2], [0, 0, 0], 0);
    }
    for (let i = 0; i < 4; i++) K.mesh(new K.T.DodecahedronGeometry(1, 0), K.M(0x6a8f98, { r: 0.9, flat: true }), [(r() - 0.5) * 1.4, 0.07, 0.25 + r() * 0.3], [i, i, 0], [0.22, 0.14, 0.18]);
  },
  clam(K, { v }) {
    const col = [[0xc89af0, 0xecd6ff], [0xf0a888, 0xffe4d0], [0x84c4ea, 0xdcf4ff]][v], OUT = K.M(col[0], { r: 0.5, cc: 0.4, ds: 1 }), IN = K.M(col[1], { r: 0.4, cc: 0.6, ds: 1 }), LIP = K.M(0xff7aa4, { r: 0.4, cc: 0.6 });
    // 下殼、上殼：一條一條的扇形
    const half = (rot, y) => K.grp([0, y, -0.45], [rot, 0, 0], () => {
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.33; K.grp([0, 0, 0], [0, a, 0], () => K.mesh(new K.T.SphereGeometry(1, 14, 10), i % 2 ? OUT : IN, [0, 0, 0.55], null, [0.17, 0.11, 0.62])); }
    });
    half(0.1, 0.24); half(-0.95, 0.4);
    K.sph([0.72, 0.12, 0.46], [0, 0.33, 0.12], LIP, null, 24);
    K.sph(0.22, [0, 0.52, 0.2], K.M(0xfaf6ff, { r: 0.08, cc: 1, env: 1.4 }), null, 24);
    K.sph(0.05, [-0.07, 0.63, 0.36], K.M(0xffffff, { glow: 1 }), null, 8);
    for (let i = 0; i < 5; i++) K.mesh(new K.T.DodecahedronGeometry(1, 0), K.M(0x6a8f98, { r: 0.9, flat: true }), [(i - 2) * 0.42, 0.05, 0.55 - Math.abs(i - 2) * 0.1], [i, 1, 0], [0.17, 0.1, 0.14]);
  },
  ruin(K, { v }) {
    const ST = K.M(0xdcece4, { r: 0.8 }), ST2 = K.M(0xb4d0ca, { r: 0.85 }), MOSS = K.M(0x4fb880, { r: 0.85, flat: true }), H = [3.3, 2.0, 3.8][v];
    const col = (x, h, s, brk) => {
      K.box(1.05 * s, 0.22, 1.05 * s, [x, 0.11, 0], ST2, 0.04); K.cyl(0.42 * s, 0.46 * s, 0.14, [x, 0.3, 0], ST, null, 20);
      K.cyl(0.31 * s, 0.36 * s, h, [x, 0.36 + h / 2, 0], ST, null, 20);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; K.cap([x + Math.cos(a) * 0.36 * s, 0.4, Math.sin(a) * 0.36 * s], [x + Math.cos(a) * 0.31 * s, 0.34 + h, Math.sin(a) * 0.31 * s], 0.045 * s, ST2); }
      if (!brk) { K.cyl(0.46 * s, 0.32 * s, 0.24, [x, h + 0.46, 0], ST, null, 20); K.box(1.0 * s, 0.2, 1.0 * s, [x, h + 0.66, 0], ST, 0.04); }
      else for (let i = 0; i < 4; i++) K.mesh(new K.T.TetrahedronGeometry(1, 0), ST, [x + Math.cos(i * 1.7) * 0.18, h + 0.42, Math.sin(i * 1.7) * 0.18], [i, i * 2, 0], 0.2);
    };
    col(0, H, 1, v === 1);
    if (v === 1) K.grp([0.55, 0.3, 0.55], [Math.PI / 2, 0, 1.15], () => { K.cyl(0.31, 0.34, 1.3, [0, 0, 0], ST, null, 20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; K.cap([Math.cos(a) * 0.33, -0.64, Math.sin(a) * 0.33], [Math.cos(a) * 0.31, 0.64, Math.sin(a) * 0.31], 0.04, ST2); } });
    if (v === 2) { K.sph([0.24, 0.34, 0.24], [0.72, 0.32, 0.35], K.M(0xe09a5a, { r: 0.6 }), null, 18); K.cyl(0.14, 0.1, 0.18, [0.72, 0.7, 0.35], K.M(0xe09a5a, { r: 0.6 }), null, 14); K.tor(0.24, 0.02, [0.72, 0.36, 0.35], K.M(0x3a6a90), [Math.PI / 2, 0, 0], 6.28, 18); }
    for (const [x, y, z, s] of [[-0.28, H * 0.7, 0.2, 0.2], [0.24, H * 0.34, 0.24, 0.26], [-0.42, 0.26, 0.42, 0.24]]) K.mesh(new K.T.IcosahedronGeometry(1, 0), MOSS, [x, y, z], [x, y, 0], [s, s * 0.5, s * 0.5]);
  },
  wreck(K, { v }) {
    const WD = [0x9a6a42, 0x87592f, 0xac7a4e].map(c => K.M(c, { r: 0.85 })), DK = K.M(0x10283a, { r: 0.6 }), RIB = K.M(0x6a4428, { r: 0.85 }), SAIL = K.M(0xd8ece4, { r: 0.9, ds: 1 }), GOLD = K.M(0xffc83a, { r: 0.3, m: 0.25, e: 0x6a4000, ei: 0.5 }), MOSS = K.M(0x4fb880, { r: 0.85, flat: true });
    K.grp([0, 0, 0], [0, (v === 1 ? -1 : 1) * 0.3, 0.14], () => {
      const f = v === 1 ? -1 : 1;
      // 船身：側面的輪廓往前擠出（船頭翹起來、船尾有一間小船艙），正面再貼木板縫、破洞、圓窗
      const F = pts => pts.map((p, i) => i % 2 ? p : p * f), Z = 0.78;
      K.ext(F([-3.1, 2.35, -2.5, 1.1, -1.7, 0.1, 2.1, 0.0, 2.75, 2.55, 1.25, 2.45, 1.1, 1.65, -1.75, 1.7, -2.6, 2.2]), 1.5, [0, 0, 0], WD[0], null, 0.06);
      for (const [y, x0, x1] of [[0.42, -1.95, 2.2], [0.82, -2.25, 2.3], [1.22, -2.52, 2.42]]) K.box(x1 - x0, 0.05, 0.05, [(x0 + x1) / 2 * f, y, Z], RIB, 0.015);
      for (let i = 0; i < 6; i++) K.box(0.05, 0.36, 0.045, [(-1.5 + i * 0.72 + (i % 2) * 0.2) * f, [0.62, 1.02, 0.22][i % 3], Z], RIB, 0.015);
      K.box(3.0, 0.16, 1.7, [-0.35 * f, 1.68, 0], WD[2], 0.05); K.box(1.75, 0.16, 1.72, [2.0 * f, 2.5, 0], WD[2], 0.05, [0, 0, 0.04 * f]);
      K.cap([-2.5 * f, 1.95, 0.3], [-3.7 * f, 2.75, 0.3], 0.09, RIB, 0.05);
      K.ext(F([0.55, 0.2, 1.3, 0.12, 1.75, 0.5, 1.6, 1.05, 1.2, 0.95, 0.95, 1.25, 0.6, 0.9, 0.35, 0.6]), 0.06, [0, 0, Z + 0.01], DK, null, 0);
      for (const [x, y] of [[-1.4, 1.02], [-0.55, 1.02], [2.05, 1.9]]) { K.tor(0.18, 0.05, [x * f, y, Z + 0.03], GOLD, null, 6.28, 18); K.sph([0.16, 0.16, 0.03], [x * f, y, Z + 0.03], K.M(0xffe99a, { glow: 1 }), null, 14); }
      // 斷掉的桅杆、破帆
      K.cap([0.4 * f, 1.6, 0], [0.75 * f, 5.0, -0.1], 0.13, RIB, 0.09); K.cap([-0.75 * f, 3.55, 0], [1.9 * f, 4.0, 0], 0.07, RIB);
      K.ext([-0.6, 0, 1.75, 0.35, 1.6, -0.9, 1.2, -0.62, 0.85, -1.35, 0.35, -0.85, -0.05, -1.5, -0.45, -0.95], 0.04, [0, 3.55, 0.1], SAIL, [0, f < 0 ? Math.PI : 0, 0], 0);
      K.cap([-1.7 * f, 1.7, 0], [-1.85 * f, 3.0, 0], 0.09, RIB);
      for (const [x, y, s] of [[-1.6, 1.0, 0.34], [1.0, 0.5, 0.42], [1.9, 1.5, 0.3], [-0.3, 1.86, 0.3]]) K.mesh(new K.T.IcosahedronGeometry(1, 0), MOSS, [x * f, y, 1.0], [x, y, 0], [s, s * 0.45, s * 0.35]);
    });
    // 掉出來的寶箱
    K.box(0.6, 0.34, 0.42, [(v === 1 ? -1 : 1) * 1.2, 0.2, 1.45], WD[1], 0.05); K.sph([0.26, 0.13, 0.17], [(v === 1 ? -1 : 1) * 1.2, 0.4, 1.45], GOLD, null, 14);
    for (let i = 0; i < 5; i++) K.cyl(0.08, 0.08, 0.03, [(v === 1 ? -1 : 1) * (0.8 + i * 0.2), 0.04, 1.75 + (i % 2) * 0.12], GOLD, [0.2, 0, 0], 12);
  },
};

// 把新模型接到烘焙清單（只是多了幾張新圖，舊的圖還是讀存好的，所以 BAKE_VER 不用加）
Object.assign(ENEMY3, {
  puffer:  { fn: puffer3, w: 1.2, ol: 'rgba(70,30,0,.9)' },
  puffbig: { fn: (K, a) => puffer3(K, { f: a.f, big: 1 }), w: 2.0, ol: 'rgba(70,20,0,.9)' },
  jelly:   { fn: jelly3,  w: 1.2, ol: 'rgba(60,10,90,.85)' },
  crab:    { fn: crab3,   w: 1.8, ol: 'rgba(70,10,0,.9)' },
});
Object.assign(DECOR3, SEA_DECOR3);
{
  const base = sceneJobs3;
  sceneJobs3 = function () {
    const J = base();
    for (const k of Object.keys(SEA_DECOR3)) J.push(job('decor', 'decor:' + k, () => bakeSet(DECOR3[k], [0, 1, 2].map(v => ({ v })), { ppu: k === 'wreck' ? 38 : k === 'ruin' || k === 'kelp' ? 44 : 52, th: 40, ol: 'rgba(6,40,66,.55)', olpx: 1.1, key: 2.4 }), a => { ART.decor[k] = a; }));
    return J;
  };
}
