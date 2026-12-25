'use strict';
/* ------------------------------ 第三部：山和大海 ------------------------------
   Stages 9–10: 太魯閣峽谷、澎湖. New monsters (黃喉貂、莫氏樹蛙、寄居蟹、河豚), two bosses
   (長鬃山羊王、綠蠵龜爺爺，各四招，遠的那招會輪流換), stage hazards (落石、大風和浮球),
   backgrounds, music and the story scenes. Built the same way as tour.js. */

/* ------------------------------ monsters ------------------------------ */
Object.assign(CHARS, {
  marten: { name: '黃喉貂', hp: 130, spd: 1.28, pow: 0.78, enemy: true,
    look: mkLook({ style: 'marten', animal: true, skin: '#fff3dc', hair: '#33241c', shirt: '#9a6a3a', pants: '#3a2a20', shoe: '#33241c', glove: '#33241c', sleeve: 'none', tail: 'marten', belly: '#ffc93d', angry: true, build: 'slim' }),
    combo: ['jab', 'cross'], skills: ['zigpounce'] },
  treefrog: { name: '莫氏樹蛙', hp: 125, spd: 1.0, pow: 0.75, enemy: true, draw: 'treefrog',
    look: mkLook({ style: 'treefrog', animal: true, shirt: '#58c04a', skin: '#fff6d8', pants: '#ff8a3d' }),
    combo: ['pinch'], skills: ['tongue'] },
  hermit: { name: '寄居蟹', hp: 185, spd: 0.8, pow: 0.85, enemy: true, draw: 'hermit', shell: true,
    look: mkLook({ style: 'hermit', animal: true, shirt: '#e8c08a', skin: '#ff7a4a', pants: '#b5703a' }),
    combo: ['pinch', 'pinch'], skills: ['shellroll'] },
  puffer: { name: '河豚', hp: 115, spd: 1.0, pow: 0.75, enemy: true, fly: true, draw: 'puffer',
    look: mkLook({ style: 'puffer', animal: true, shirt: '#e9b44a', skin: '#fff8e6', pants: '#8a5a2a' }),
    combo: ['bite'], skills: ['puffup'] },
  /* bosses: skillsB is a second set; they take turns, so the long-range move changes every time */
  serow: { name: '長鬃山羊王', hp: 1800, spd: 0.98, pow: 1.12, size: 1.5, heavy: true, enemy: true, boss: true,
    look: mkLook({ style: 'serow', animal: true, build: 'big', skin: '#e9d6b4', hair: '#33261f', shirt: '#7a5a42', pants: '#6a4c38', shoe: '#2b2320', glove: '#2b2320', sleeve: 'none', tail: 'stub', belly: '#a5815f', angry: true, eyeRing: true }),
    combo: ['jab', 'butt', 'upper'], skills: ['ramcharge', 'hornspin', 'cliffjump'], skillsB: ['stonekick', 'hornspin', 'cliffjump'] },
  turtle: { name: '綠蠵龜爺爺', hp: 2100, spd: 0.72, pow: 1.15, size: 1.6, heavy: true, enemy: true, boss: true, draw: 'turtle', faceK: 1.9,
    look: mkLook({ style: 'turtle', animal: true, shirt: '#5f7f3a', skin: '#a9c77a', pants: '#8a6a3a', belly: '#f6e6b0' }),
    combo: ['butt', 'sweep1'], skills: ['shellspin', 'sandfling', 'shellslam'], skillsB: ['geyser', 'sandfling', 'shellslam'] }
});

/* ------------------------------ monster moves ------------------------------ */
const viewL = () => W.camX + 14, viewR = () => Math.min(W.maxX, W.camX + Wv) - 14;   // 看得到的左右兩邊
function daze(f, n) { f.superT = 0; f.vx = f.vz = 0; f.set('dizzy'); f.dazeT = n; }  // 魔王自己暈了：這段時間被打也不會馬上醒來
Object.assign(SKILLS, {
  /* 黃喉貂: hop to one side, hop to the other, then pounce */
  zigpounce: { name: '左跳右跳', cost: 120, dur: 110, start(f) { f.hopN = 0; f.vz = 0; f.zigD = f.z > FLOOR_D / 2 ? -1 : 1; },
    tick(f, t) {
      if (t < 12) return;
      if (f.y <= 0 && f.vy <= 0) {
        if (f.hopN >= 3) { f.vx *= 0.7; f.vz = 0; if (t > f.hopAt + 40) return 'end'; return; }
        const g = nearestFoe(f, 700); f.hopN++; f.hopAt = t; f.hitSet.clear(); f.vy = f.hopN === 3 ? 6 : 4.5; Sound.play('whiff');
        if (f.hopN < 3) { f.vx = f.face * 2.8; f.vz = f.zigD * 2.6; f.zigD = -f.zigD; }
        else { if (g) f.face = sgn(g.x - f.x) || f.face; f.vx = f.face * 7; f.vz = g ? clamp((g.z - f.z) / 24, -2.4, 2.4) : 0; }
        addPart('dust', f.x, 2, f.z, {});
      }
      if (f.hopN === 3) f.meleeHit({ rx: [-4, 34], hy: [0, 56], dz: 15, dmg: 26, kb: 3, kbY: 4, launch: true });
    },
    pose(P, t, f) { if (t < 12) { P.by = 9; P.lean = 0.5; } else if (f.y <= 0) { P.by = 8; P.lean = 0.4; } else { P.lean = 0.6; P.ar = [1.8, 0.1]; P.al = [1.6, 0.2]; P.ll = [-0.9, 0.4]; P.lr = [0.4, 1.2]; } } },
  /* 莫氏樹蛙: opens its mouth wide, then a long sticky tongue pulls you closer */
  tongue: { name: '長舌頭', cost: 110, dur: 44, start(f) { f.hitSet.clear(); },
    tick(f, t) { f.vx *= 0.7; if (t === 18) Sound.play('whiff'); if (t >= 18 && t <= 25) f.meleeHit({ rx: [6, 190], hy: [0, 46], dz: 12, dmg: 16, kb: -3.6, stun: 24, fall: 30 }); } },
  /* 寄居蟹: hides in the shell, shakes, then rolls along the ground; jump over it */
  shellroll: { name: '殼殼滾', cost: 120, dur: 72, start(f) { f.superT = 58; f.hitSet.clear(); },
    tick(f, t) { if (t < 18) { f.shakeT = 2; return; } if (t <= 56) { f.vx = f.face * 5.8; f.meleeHit({ rx: [-20, 26], hy: [0, 24], dz: 16, dmg: 24, kb: 4, kbY: 5, launch: true, sfx: 'heavy' }); if (t % 4 === 0) addPart('dust', f.x - f.face * 14, 2, f.z, {}); } else f.vx *= 0.8; } },
  /* 河豚: blows itself up into a spiky ball, floats at you, then whooshes away */
  puffup: { name: '鼓起來', cost: 120, dur: 74, start(f) { f.hitSet.clear(); Sound.play('drink', 0.6); },
    tick(f, t) {
      if (t < 24) { f.vx = f.face * 0.8; return; }
      if (t <= 54) { const g = nearestFoe(f, 500); f.vx = f.face * 3.6; if (g) f.z += clamp(g.z - f.z, -0.5, 0.5); f.swoopY = 14; f.meleeHit({ rx: [-34, 34], hy: [-44, 44], dz: 20, dmg: 22, kb: 4, kbY: 5, launch: true, sfx: 'heavy' }); return; }
      if (t === 55) { Sound.play('wind', 0.7); f.swoopY = 0; tourPuffs(f.x + f.face * 14, f.y + 14, f.z, 5, '#ffffff'); }
      f.vx = t < 66 ? -f.face * 7 : f.vx * 0.8;
    } },
  /* ---- 長鬃山羊王 ---- */
  ramcharge: { name: '大角衝衝衝', cost: 90, dur: 260, start(f) { f.superT = 240; f.hitSet.clear(); f.vz = 0; Sound.play('roar', 0.5); },
    tick(f, t) {
      if (t < 32) { if (t % 8 === 4) { addPart('dust', f.x - f.face * 20, 2, f.z, { vx: -f.face * 2 }); Sound.play('land', 0.6); } return; }   // paws at the ground first
      f.vx = f.face * 10; if (t % 2 === 0) addPart('dust', f.x - f.face * 16, 2, f.z, {});
      f.meleeHit({ rx: [-6, 44], hy: [0, 80], dz: 18, dmg: 44, kb: 6, kbY: 6, launch: true, sfx: 'heavy' });
      if (f.face > 0 ? f.x >= viewR() - 12 : f.x <= viewL() + 12) {     // bumps its head at the edge and sees stars
        W.shake = 12; Sound.play('quake'); for (let i = 0; i < 10; i++) addPart('rock', f.x + f.face * 20, rnd(10, 90), f.z, { vx: -f.face * rnd(1, 4), vy: rnd(1, 5) }); daze(f, 80);
      }
    },
    pose(P, t, f) { const p = f.clock * 0.45, sw = Math.sin(p); P.ht = -0.15; if (t < 32) { P.lean = 0.5; P.by = 5; P.ar = [0.9, 0.8]; P.al = [0.5, 1.2]; P.lr = [((t >> 3) & 1) ? 0.9 : -0.3, 0.6]; } else { P.lean = 0.85; P.ar = [0.5, 1.2]; P.al = [0.2, 1.3]; P.ll = [-sw, 0.3 + Math.max(0, -Math.cos(p)) * 1.2]; P.lr = [sw, 0.3 + Math.max(0, Math.cos(p)) * 1.2]; } } },
  stonekick: { name: '踢石頭', cost: 80, dur: 46, tick(f, t) { if (t === 22) { [-1.1, 0, 1.1].forEach(vz => spawnProj(f, 'marble', { dx: 36, y: 0, vx: 6.4, vz, dmg: 28, kb: 3, kbY: 5, launch: true, ground: true, life: 130, r: 14 })); Sound.play('heavy', 0.6); W.shake = 5; } },
    pose(P, t) { const e = clamp((t - 14) / 8, 0, 1); P.lr = [lerp(-0.9, 1.6, e), lerp(1.2, 0.1, e)]; P.ll = [-0.15, 0.1]; P.lean = lerp(0.3, -0.35, e); P.ar = [1.4, 0.4]; P.al = [-0.6, 0.6]; } },
  hornspin: { name: '甩大角', cost: 100, dur: 50, start(f) { f.superT = 40; f.hitSet.clear(); },
    tick(f, t) {
      if (t === 18) Sound.play('slash');
      if (t >= 18 && t <= 32) { if ((t - 18) % 5 === 0) { f.face = -f.face; addPart('slash', f.x + f.face * 34, 60, f.z, { face: f.face }); } f.meleeHit({ rx: [-52, 52], hy: [0, 90], dz: 24, dmg: 36, kb: 4, kbY: 8, launch: true, sfx: 'heavy' }); }
    },
    pose(P, t) { if (t < 18) { P.by = 8; P.lean = 0.6; P.ht = 0.3; } else { P.lean = 0.5; P.ht = -0.5; P.ar = [1.5, 0.1]; P.al = [-1.2, 0.1]; P.ll = [-0.6, 0.3]; P.lr = [0.8, 0.5]; } } },
  cliffjump: { name: '跳上山壁', cost: 130, dur: 170, start(f) { f.superT = 130; f.vz = 0; f.jt = nearestFoe(f, 700); },
    tick(f, t) {
      if (t < 20) return;
      if (t === 20) { Sound.play('jump'); W.shake = 6; for (let i = 0; i < 6; i++) addPart('dust', f.x + rnd(-20, 20), 2, f.z, {}); }
      if (t <= 44) { f.vy = 0.5; f.y = (t - 20) * 22; f.invul = 2; return; }
      if (t < 112) { // out of sight: only the shadow and the ring follow you; the ring stops moving 24 steps before the landing
        f.vy = 0.5; f.y = 520; f.invul = 2; const g = f.jt && !f.jt.dead ? f.jt : (f.jt = nearestFoe(f, 900));
        if (g && t < 88) { f.x += clamp(g.x - f.x, -7, 7); f.z += clamp(g.z - f.z, -2.4, 2.4); } if (t === 88) Sound.play('fall');
        return;
      }
      if (t < 124) { f.vy = 0.5; f.y = 520 * (1 - (t - 111) / 13); f.invul = 2; return; }
      if (t === 124) { f.y = 0; f.vy = 0; f.invul = 0; W.shake = 16; Sound.play('quake'); addPart('ring', f.x, 0, f.z, { r: 14, grow: 8, life: 24 }); for (let i = 0; i < 14; i++) addPart('rock', f.x + rnd(-60, 60), 2, f.z + rnd(-20, 20), { vx: rnd(-3, 3), vy: rnd(3, 7) });
        f.areaHit({ rx: 105, dz: 40, dmg: 44, kb: 5, kbY: 7, launch: true, groundOnly: true, sfx: 'heavy' }); f.superT = 0; }
    },
    pose(P, t) { if (t < 20) { P.by = 10; P.lean = 0.5; P.ll = [-0.6, 1.2]; P.lr = [0.9, 1.5]; } else if (t < 124) { P.ll = [-0.3, 0.8]; P.lr = [0.6, 1.0]; P.ar = [2.4, 0.4]; P.al = [2.2, 0.4]; } else { P.by = 10; P.lean = 0.6; P.ar = [1.0, 0.1]; P.al = [0.8, 0.1]; P.ll = [-0.6, 1.0]; P.lr = [0.9, 1.5]; } } },
  /* ---- 綠蠵龜爺爺 ---- */
  shellspin: { name: '龜殼陀螺', cost: 100, dur: 420, start(f) { f.superT = 400; f.hitSet.clear(); f.vz = 0; f.turns = f.hp < f.maxHp * 0.5 ? 2 : 1; Sound.play('power', 0.6); },
    tick(f, t) {
      if (t < 34) { f.shakeT = 2; return; }                                        // tucks in and shakes first
      f.vx = f.face * 8.2; const g = nearestFoe(f, 900); if (g) f.z += clamp(g.z - f.z, -0.45, 0.45);
      if (t % 3 === 0) addPart('sandP', f.x - f.face * 30, rnd(4, 14), f.z, { vx: -f.face * rnd(0.5, 2), vy: rnd(1, 3), life: 22 }); if (t % 14 === 0) Sound.play('whiff', 0.8);
      f.meleeHit({ rx: [-30, 30], hy: [0, 21], dz: 18, dmg: 34, kb: 5, kbY: 6, launch: true, sfx: 'heavy' });
      if (f.face > 0 ? f.x >= viewR() - 16 : f.x <= viewL() + 16) {
        W.shake = 9; Sound.play('heavy'); f.hitSet.clear();
        if (f.turns-- > 0) f.face = -f.face; else daze(f, 90);                     // too dizzy: rolls onto its back
      }
    } },
  geyser: { name: '噴水柱', cost: 100, dur: 56, tick(f, t) {
      if (t === 16) { Sound.play('wave', 0.7);
        const hs = W.fighters.filter(v => v.team !== f.team && !v.dead), n = f.hp < f.maxHp * 0.5 ? 5 : 3, at = hs.map(v => [v.x, v.z]);
        while (at.length < hs.length + n) at.push([rnd(viewL() + 30, viewR() - 30), rnd(16, FLOOR_D - 16)]);
        at.forEach(([x, z], k) => W.hazEnts.push({ p3: true, kind: 'spout', owner: f, x: clamp(x, viewL() + 20, viewR() - 20), z: clamp(z, 14, FLOOR_D - 14), t: -k * 5, fuse: 72, hit: new Set() })); }
    } },
  sandfling: { name: '撥沙子', cost: 80, dur: 46, start(f) { f.hitSet.clear(); f.superT = 26; },
    tick(f, t) {
      if (t === 17) { Sound.play('slash'); Sound.play('wind', 0.5); for (let i = 0; i < 22; i++) addPart('sandP', f.x + f.face * rnd(20, 50), rnd(4, 40), f.z + rnd(-14, 14), { vx: f.face * rnd(2, 7), vy: rnd(1, 5), life: 30 }); }
      if (t >= 17 && t <= 26) f.meleeHit({ rx: [0, 84], hy: [0, 60], dz: 24, dmg: 26, kb: 4, stun: 22, fall: 60, sand: true });
    } },
  shellslam: { name: '龜殼壓', cost: 120, dur: 150, start(f) { f.superT = 96; f.slammed = 0; },
    tick(f, t) {
      if (t === 24) { const g = nearestFoe(f, 700); f.vy = 13; f.vx = g ? clamp((g.x - f.x) / 52, -7, 7) : f.face * 3; f.vz = g ? clamp((g.z - f.z) / 52, -2, 2) : 0; Sound.play('jump'); f.landX = f.x + f.vx * 53; f.landZ = clamp(f.z + f.vz * 53, 6, FLOOR_D - 6); }
      if (t > 26 && f.y <= 0 && !f.slammed) { f.slammed = t; f.vx = f.vz = 0; W.shake = 16; Sound.play('quake'); Sound.play('wave', 0.5);
        f.areaHit({ rx: 125, dz: 46, dmg: 44, kb: 5, kbY: 7, launch: true, groundOnly: true, sfx: 'heavy' });
        addPart('ring', f.x, 0, f.z, { r: 14, grow: 8, life: 24 }); for (let i = 0; i < 18; i++) addPart('sandP', f.x + rnd(-70, 70), rnd(2, 14), f.z + rnd(-20, 20), { vy: rnd(2, 6), vx: rnd(-3, 3), life: 34 }); }
      if (f.slammed && t > f.slammed + 30) return 'end';
    } }
});
{
  const _hit = applyHit;
  applyHit = function (att, v, A, dir, area) {
    const r = _hit(att, v, A, dir, area);
    if (r && A.sand && !v.dead && v.state !== 'defend') { v.inkT = Math.max(v.inkT || 0, 90); v.sandT = 90; }
    return r;
  };
  const _ink = inkSplat;
  inkSplat = function (c, f) {
    if (!(f.sandT > 0)) return _ink(c, f);
    c.fillStyle = '#e8cf94'; for (const [x, y, r] of [[-5, -4, 3], [4, -7, 2.4], [7, 2, 3.2], [-2, 6, 2.6], [1, -1, 1.8]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  };
  const _up = Fighter.prototype.update;
  Fighter.prototype.update = function () {
    if (this.sandT > 0) this.sandT--;
    if (this.dazeT > 0) { this.dazeT--; if (this.state === 'idle' && !this.dead) { this.set('dizzy'); this.st = Math.max(0, 80 - this.dazeT); } }
    return _up.call(this);
  };
  const _try = Fighter.prototype.trySkill;
  Fighter.prototype.trySkill = function (n) {
    const ok = _try.call(this, n), d = CHARS[this.id];
    if (ok && n === 1 && d.skillsB) this.def = this.def === d ? Object.assign({}, d, { skills: d.skillsB }) : d;   // next time: the other long-range move
    return ok;
  };
}

/* the two bosses also use their long-range move when you stay close: at least once every nine seconds or so */
{
  const _dec = AICtl.prototype.decide;
  AICtl.prototype.decide = function () {
    const f = this.f;
    if (CHARS[f.id].skillsB && f.canAct()) {
      const g = nearestFoe(f), id = f.def.skills[0], far = f.clock - (f.farAt === undefined ? (f.farAt = f.clock) : f.farAt);
      if (g && f.mp >= SKILLS[id].cost && far > 200) {
        const dx = g.x - f.x, ok = id === 'geyser' || Math.abs(g.z - f.z) < 12;
        if (ok && (far > 540 || (Math.abs(dx) > 110 && Math.random() < W.D.skill)) && this.ready(g, true)) { this.tgt = g; this.face(dx); this.inp.skill = 1; this.claim(g, 30); f.farAt = f.clock; return; }
      }
    }
    return _dec.call(this);
  };
}

/* ------------------------------ drawing: heads on the shared skeleton ------------------------------ */
{
  const _hair = drawHair;
  drawHair = function (c, L, back, f, P) {
    const R = HR;
    if (L.style === 'marten') { // 黃喉貂: dark cap, white chin, bright yellow throat
      if (back) { blob(c, -6, -R + 3, 5.4, 5, shade(L.hair, -0.1)); c.fillStyle = '#ffc93d'; c.beginPath(); c.ellipse(2, R - 1, 11, 6, 0, 0, TAU); c.fill(); return; }
      c.save(); c.beginPath(); c.arc(0, 0, R + 0.4, 0, TAU); c.clip();
      c.fillStyle = L.hair; c.beginPath(); c.moveTo(-R - 2, 4); c.quadraticCurveTo(-4, 3, 4, -1); c.quadraticCurveTo(10, -4, R + 3, 0); c.lineTo(R + 3, -R - 3); c.lineTo(-R - 3, -R - 3); c.closePath(); c.fill();
      c.fillStyle = '#ffc93d'; c.beginPath(); c.moveTo(-R, 6); c.quadraticCurveTo(0, 6, 8, 11); c.lineTo(4, R + 3); c.lineTo(-R, R + 3); c.closePath(); c.fill();
      c.restore();
      blob(c, 2, -R + 1, 5, 4.6, L.hair); c.beginPath(); c.arc(2.4, -R + 1.6, 2.3, 0, TAU); c.fillStyle = '#c99a7a'; c.fill();
      blob(c, R * 0.78, 5, 6.6, 4.6, L.skin); c.fillStyle = INK; c.beginPath(); c.ellipse(R * 0.78 + 5.6, 3.4, 2.4, 1.8, 0, 0, TAU); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(R * 0.78 + 3, 6); c.lineTo(R + 9, 5); c.moveTo(R * 0.78 + 3, 7.4); c.lineTo(R + 8, 9); c.stroke();
      if (P.mouth) { c.beginPath(); c.ellipse(R * 0.7, 9.5, 3, 2.2, 0, 0, TAU); c.fillStyle = '#5a1e28'; c.fill(); }
      return;
    }
    if (L.style === 'serow') { // 長鬃山羊王: short backswept horns, long ears, a shaggy mane, pale muzzle, marble beads
      if (back) { // mane down the back of the neck and the far horn and ear
        c.fillStyle = L.hair; c.beginPath(); c.moveTo(2, -R - 2); for (const [x, y] of [[-9, -R - 3], [-10, -R + 3], [-18, -8], [-14, -4], [-21, 2], [-15, 4], [-21, 12], [-13, 11], [-15, 19], [-5, 14]]) c.lineTo(x, y); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        c.beginPath(); c.moveTo(-1, -R + 2); c.quadraticCurveTo(-3, -R - 10, -13, -R - 15); c.quadraticCurveTo(-12, -R - 4, -7, -R + 4); c.closePath(); c.fillStyle = '#4a443f'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        return;
      }
      c.save(); c.beginPath(); c.arc(0, 0, R + 0.4, 0, TAU); c.clip(); c.fillStyle = shade(L.fur, -0.22); c.beginPath(); c.ellipse(1, -R + 2, 12, 7, 0, 0, TAU); c.fill(); c.restore();
      c.save(); c.translate(-7, -4); c.rotate(-0.5 + Math.sin((f ? f.clock : 0) * 0.07) * 0.08); c.beginPath(); c.moveTo(2, -3); c.quadraticCurveTo(-8, -8, -17, -2); c.quadraticCurveTo(-8, 5, 2, 3); c.closePath(); c.fillStyle = L.fur; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#d9a58a'; c.beginPath(); c.ellipse(-7, -1, 5.5, 2, 0, 0, TAU); c.fill(); c.restore();
      c.beginPath(); c.moveTo(1, -R + 3); c.quadraticCurveTo(4, -R - 11, -5, -R - 19); c.quadraticCurveTo(11, -R - 15, 10, -R + 3); c.closePath(); c.fillStyle = '#6a625a'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
      c.strokeStyle = 'rgba(28,26,46,.55)'; c.lineWidth = 1.3; for (const y of [-2, -6, -10]) { c.beginPath(); c.moveTo(2.6 + y * -0.06, -R + y); c.lineTo(9.6 + y * 0.05, -R + y - 1); c.stroke(); }
      blob(c, R * 0.8, 5, 8, 6, L.skin); c.fillStyle = '#3a2a26'; c.beginPath(); c.ellipse(R * 0.8 + 6, 2.6, 3, 2.2, 0.2, 0, TAU); c.fill();
      if (P.mouth) { c.beginPath(); c.ellipse(R * 0.8 + 1, 9.6, 3.4, 2, 0, 0, TAU); c.fillStyle = '#5a1e28'; c.fill(); } else { c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(R * 0.8 + 6, 7.4); c.quadraticCurveTo(R * 0.8 + 2, 9.4, R * 0.8 - 2, 7.6); c.stroke(); }
      c.beginPath(); c.moveTo(4, R - 2); c.lineTo(7, R + 9); c.lineTo(11, R - 3); c.closePath(); c.fillStyle = L.skin; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      for (const [x, y, col] of [[-8, R + 1, '#f4f2ee'], [-3, R + 3.6, '#9fd0c0'], [2.6, R + 4.4, '#f4f2ee']]) blob(c, x, y, 2.9, 2.9, col);
      return;
    }
    return _hair(c, L, back, f, P);
  };
  const _tail = drawTail;
  drawTail = function (c, L, hip, f) {
    if (L.tail !== 'marten') return _tail(c, L, hip, f);
    const y = hip.y, w = Math.sin((f ? f.clock : 0) * 0.1) * 5;
    c.beginPath(); c.moveTo(-4, y - 2); c.quadraticCurveTo(-22, y + 2, -34, y - 12 + w); c.quadraticCurveTo(-42, y - 24 + w, -46, y - 30 + w); c.quadraticCurveTo(-30, y - 30 + w, -22, y - 16 + w * 0.5); c.quadraticCurveTo(-14, y - 8, -4, y - 8); c.closePath();
    c.fillStyle = L.hair; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-12, y - 4); c.quadraticCurveTo(-26, y - 6, -38, y - 24 + w); c.stroke();
  };
}

/* ------------------------------ drawing: custom monsters ------------------------------ */
function drawTreefrog(c, f) {
  const t = f.clock, L = f.look, hurt = tourHurt(f), tongue = f.state === 'skill', st = f.st, moving = f.state === 'walk' || f.state === 'run';
  const hop = moving ? Math.abs(Math.sin(t * 0.17)) * 13 : 0, open = tongue && st > 4 && st < 36 ? clamp((st - 4) / 8, 0, 1) : f.state === 'atk' ? ext(f.st, 1, f.atk.on, f.atk.off, f.atk.dur) * 0.6 : 0;
  c.save(); if (tourDown(f)) { c.translate(0, -30); c.rotate(Math.PI); } else if (f.state === 'fall') { c.translate(0, -16); c.rotate(-0.7); c.translate(0, 16); }
  c.translate(0, -hop); c.lineCap = 'round'; c.lineJoin = 'round';
  // back leg: orange thigh with black dots, toes with round pads
  const leg = moving && hop > 4 ? 6 : 0;
  c.beginPath(); c.ellipse(-13, -9 + leg * 0.4, 12, 7.5, -0.5 + leg * 0.05, 0, TAU); c.fillStyle = L.pants; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; for (const [x, y] of [[-17, -8], [-12, -5], [-10, -11]]) { c.beginPath(); c.arc(x, y + leg * 0.4, 1.3, 0, TAU); c.fill(); }
  seg(c, [P2(-18, -5 + leg), P2(-8, -2 + leg)], 3.6, L.shirt); for (const x of [-10, -5]) blob(c, x, -1.5 + leg, 2.6, 2, '#ffd27a');
  // body and pale belly
  const bodyP = new Path2D(); bodyP.moveTo(-22, -14); bodyP.quadraticCurveTo(-18, -33, 4, -33); bodyP.quadraticCurveTo(22, -31, 20, -15); bodyP.quadraticCurveTo(12, -4, -8, -5); bodyP.closePath(); c.fillStyle = L.shirt; c.fill(bodyP); c.save(); c.clip(bodyP); c.fillStyle = L.skin; c.beginPath(); c.ellipse(4, -5, 22, 9.5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-6, -28, 10, 3, -0.2, 0, TAU); c.fill(); c.restore();
  c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(bodyP);
  // front leg
  seg(c, [P2(9, -11), P2(13, -5), P2(11, -1 + leg * 0.6)], 3.6, L.shirt); for (const x of [9, 14]) blob(c, x + 1, -1 + leg * 0.6, 2.6, 2, '#ffd27a');
  // big eyes on top
  for (const [x, y] of [[4, -36], [14, -34]]) { blob(c, x, y, 6.4, 6.2, L.shirt); if (hurt) continue; blob(c, x + 0.8, y, 4.4, 4.4, '#ffb03a'); c.fillStyle = INK; c.beginPath(); c.ellipse(x + 1.6, y, 2.6, 1.7, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 0.4, y - 1.6, 0.9, 0, TAU); c.fill(); }
  if (hurt) tourEyes(c, [[4, -36], [14, -34]], 4, true); else { c.fillStyle = c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(1, -43); c.lineTo(9, -40); c.moveTo(19, -41); c.lineTo(12, -39); c.stroke(); }
  // mouth and the long tongue
  if (open > 0.05) {
    c.beginPath(); c.ellipse(17, -19, 5 + open * 2, 3 + open * 5, 0.1, 0, TAU); c.fillStyle = '#7a2436'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    if (tongue && st >= 16) { const e = ext(st, 15, 19, 24, 32) * 172, wv = Math.sin(st * 0.9) * 3; if (e > 2) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(18, -18); c.quadraticCurveTo(18 + e / 2, -20 + wv, 18 + e, -22); c.stroke(); c.strokeStyle = '#ff7a92'; c.lineWidth = 5.6; c.stroke(); blob(c, 18 + e, -22, 7, 6, '#ff93a8'); } }
  } else { c.fillStyle = c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(21, -20); c.quadraticCurveTo(12, -14, 2, -17); c.stroke(); }
  c.restore();
}
function hermitShell(c, L, spin) { // a spiral sea shell, centred on 0,0
  c.save(); c.rotate(spin); const S = new Path2D(); S.moveTo(16, 10); S.quadraticCurveTo(22, -8, 8, -18); S.quadraticCurveTo(-6, -26, -19, -15); S.quadraticCurveTo(-32, -10, -30, 1); S.quadraticCurveTo(-22, 0, -20, 6); S.quadraticCurveTo(-8, 17, 16, 10); S.closePath();
  const g = c.createLinearGradient(-20, -24, 10, 14); g.addColorStop(0, shade(L.shirt, 0.35)); g.addColorStop(1, shade(L.shirt, -0.18)); c.fillStyle = g; c.fill(S);
  c.save(); c.clip(S); c.strokeStyle = L.pants; c.lineWidth = 3.4; for (const x of [-24, -13, -1, 11]) { c.beginPath(); c.moveTo(x - 3, -30); c.quadraticCurveTo(x + 7, -4, x - 1, 22); c.stroke(); } c.restore();
  c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(S);
  c.strokeStyle = 'rgba(70,40,20,.65)'; c.lineWidth = 1.6; c.beginPath(); for (let a = 0; a < 8.5; a += 0.35) c.lineTo(3 + Math.cos(a) * a * 1.25, -5 + Math.sin(a) * a * 1.1); c.stroke(); c.restore();
}
function drawHermit(c, f) {
  const t = f.clock, L = f.look, hurt = tourHurt(f), roll = f.state === 'skill' && f.st < 60, hide = roll || f.state === 'defend' || tourDown(f), walk = f.state === 'walk' || f.state === 'run' ? Math.sin(t * 0.5) : 0;
  const e = f.state === 'atk' ? ext(f.st, 1, f.atk.on, f.atk.off, f.atk.dur) : 0;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (f.state === 'fall') { c.translate(0, -16); c.rotate(-0.7); c.translate(0, 16); }
  if (hide) {
    const sh = roll && f.st < 18 ? Math.sin(f.st * 1.6) * 2.5 : 0; c.translate(2 + sh, -19); hermitShell(c, L, roll && f.st >= 18 ? (f.st - 18) * 0.38 : tourDown(f) ? 2.6 : 0);
    if (!roll || f.st < 18) { blob(c, 14, 5, 8, 7, L.skin); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, 4); c.lineTo(20, 5); c.stroke(); }
    c.restore(); return;
  }
  for (let k = 0; k < 3; k++) { const o = (k & 1 ? walk : -walk) * 3; seg(c, [P2(2 + k * 6, -9), P2(6 + k * 7 + o, -11), P2(8 + k * 8 + o, 0)], 3, k & 1 ? shade(L.skin, -0.12) : L.skin); }
  c.save(); c.translate(-6, -21 + Math.abs(walk) * 1.5); hermitShell(c, L, -0.08); c.restore();
  // face peeking out: stalk eyes and feelers
  blob(c, 14, -14, 9, 7.5, L.skin);
  seg(c, [P2(18, -19), P2(27, -30 + Math.sin(t * 0.13) * 2)], 1.2, '#ffd0b0'); seg(c, [P2(12, -19), P2(20, -34 + Math.sin(t * 0.11) * 2)], 1.2, '#ffd0b0');
  seg(c, [P2(12, -19), P2(12, -27)], 2.4, L.skin); seg(c, [P2(18, -18), P2(19, -26)], 2.4, L.skin); tourEyes(c, [[12, -29], [20, -28]], 3.6, hurt);
  if (!hurt) { c.fillStyle = c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(8, -34); c.lineTo(15, -32); c.moveTo(24, -33); c.lineTo(18, -31.5); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.arc(17, -10, 2.6, Math.PI + 0.4, -0.4); c.stroke(); }
  // one big claw and one small claw
  const claw = (x, y, s, o) => { c.save(); c.translate(x, y); c.rotate(-0.2 - o * 0.2); c.scale(s, s); c.beginPath(); c.moveTo(-4, 3); c.quadraticCurveTo(-2, -8, 8, -9 - o * 3); c.lineTo(15, -5 - o * 4); c.quadraticCurveTo(9, -4, 8, -1); c.lineTo(15, 2 + o * 3); c.quadraticCurveTo(6, 9, -4, 3); c.closePath(); c.fillStyle = L.skin; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(3, -4, 3, 1.6, -0.5, 0, TAU); c.fill(); c.restore(); };
  claw(17, -6, 0.75, 0.3 + e); claw(20 + e * 16, -12 - e * 3, 1.25, e);
  c.restore();
}
function drawPuffer(c, f) {
  const t = f.clock, L = f.look, hurt = tourHurt(f) || f.state === 'getup', sk = f.state === 'skill', k = sk ? (f.st < 24 ? f.st / 24 : f.st <= 54 ? 1 : clamp(1 - (f.st - 54) / 10, 0, 1)) : 0;
  const rx = lerp(17, 27, k), ry = lerp(12, 26, k), fl = Math.sin(t * (sk && f.st > 54 ? 1.4 : 0.4)), bite = f.state === 'atk' ? ext(f.st, 1, f.atk.on, f.atk.off, f.atk.dur) : 0;
  c.save(); c.translate(0, -14 - k * 6); if (tourDown(f)) { c.translate(0, 6); c.rotate(Math.PI); } else if (f.state === 'hurt' || f.state === 'fall') c.rotate(-0.5); else if (k > 0 && k < 1 && f.st < 24) c.translate(Math.sin(f.st * 1.7) * 1.5, 0);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // tail and top fin
  c.save(); c.translate(-rx + 2, -1); c.rotate(fl * 0.3); c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(-8, -12, -14, -9); c.quadraticCurveTo(-10, 0, -14, 9); c.quadraticCurveTo(-8, 11, 0, 3); c.closePath(); c.fillStyle = L.shirt; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore();
  c.beginPath(); c.moveTo(-8, -ry + 2); c.quadraticCurveTo(-10, -ry - 8, 0, -ry - 7); c.lineTo(2, -ry + 1); c.closePath(); c.fillStyle = L.pants; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  // spikes only show when it is puffed up
  if (k > 0.15) { c.fillStyle = '#fff3d0'; c.strokeStyle = INK; c.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + 0.1, l = 9 * k; if (Math.abs(a) < 0.3) continue; c.save(); c.translate(Math.cos(a) * rx, Math.sin(a) * ry); c.rotate(a); c.beginPath(); c.moveTo(-1, -3); c.lineTo(l, 0); c.lineTo(-1, 3); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fillStyle = L.shirt; c.fill(); c.save(); c.clip(); c.fillStyle = L.skin; c.beginPath(); c.ellipse(3, ry * 0.75, rx, ry * 0.95, 0, 0, TAU); c.fill(); c.fillStyle = L.pants; for (const [x, y, r] of [[-9, -6, 2.6], [-2, -9, 2], [-13, -1, 2], [3, -10, 1.6], [-5, -3, 1.5]]) { c.beginPath(); c.arc(x * rx / 17, y * ry / 12, r * (1 + k * 0.5), 0, TAU); c.fill(); } c.restore();
  softShadeEllipse(c, rx, ry); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
  c.save(); c.translate(-2, 2); c.rotate(0.3 + fl * 0.6); c.beginPath(); c.ellipse(-5, 0, 7, 4, 0, 0, TAU); c.fillStyle = '#ffd27a'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); c.restore();
  tourEyes(c, [[rx * 0.5, -ry * 0.3]], 4.4, hurt); if (!hurt) { c.lineWidth = 2; c.fillStyle = c.strokeStyle = INK; c.beginPath(); c.moveTo(rx * 0.5 - 5, -ry * 0.3 - 7); c.lineTo(rx * 0.5 + 4, -ry * 0.3 - 4.5); c.stroke(); }
  c.fillStyle = 'rgba(255,120,120,.5)'; c.beginPath(); c.ellipse(rx * 0.35, ry * 0.25, 3, 2, 0, 0, TAU); c.fill();
  blob(c, rx - 1, 1, 3.4 + bite * 2, 3 + bite * 2.5, '#ff9a8a'); c.fillStyle = '#fff'; c.fillRect(rx - 1, -0.6, 3, 2.6);
  c.restore();
}
function softShadeEllipse(c, rx, ry) { c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); softShade(c, 0, 0, rx, ry); c.restore(); }
/* 綠蠵龜爺爺. The shell alone (spinning or tucked in) is also used when it lies on its back. */
function turtleShell(c, L, rot) { // seen from the side, flat side on the ground at y 0; rot slides the plates round
  const S = new Path2D(); S.moveTo(-36, -5); S.quadraticCurveTo(-32, -34, 0, -36); S.quadraticCurveTo(32, -34, 36, -5); S.closePath();
  const g = c.createLinearGradient(0, -36, 0, -4); g.addColorStop(0, shade(L.shirt, 0.25)); g.addColorStop(1, shade(L.shirt, -0.25)); c.fillStyle = g; c.fill(S);
  c.save(); c.clip(S); c.strokeStyle = 'rgba(40,40,20,.6)'; c.lineWidth = 2; for (let k = -3; k <= 3; k++) { const x = ((k * 20 + rot) % 80 + 120) % 80 - 40; c.beginPath(); c.moveTo(x, -38); c.quadraticCurveTo(x * 1.25, -20, x * 1.1, -4); c.stroke(); c.fillStyle = 'rgba(230,240,160,.28)'; c.beginPath(); c.ellipse(x * 1.05 + 9, -20, 5, 8, 0, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(-40, -14); c.quadraticCurveTo(0, -22, 40, -14); c.stroke(); c.restore();
  c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(S);
  c.beginPath(); c.ellipse(0, -5, 38, 6, 0, 0, TAU); c.fillStyle = L.pants; c.fill(); c.lineWidth = 2.2; c.stroke();
}
function turtleHead(c, L, x, y, r, hurt, open, brow) {
  c.save(); c.translate(x, y); c.rotate(r);
  blob(c, 0, 0, 14, 12.5, L.skin);
  c.save(); c.beginPath(); c.ellipse(0, 0, 13, 11.6, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(80,110,50,.55)'; for (const [px, py, pr] of [[-7, -7, 4], [0, -9, 3.6], [6, -9, 2.6], [-10, 0, 3], [-6, 6, 2.6]]) { c.beginPath(); c.ellipse(px, py, pr, pr * 0.8, 0.3, 0, TAU); c.fill(); } c.restore();
  // beak
  c.beginPath(); c.moveTo(9, -5); c.quadraticCurveTo(21, -4, 20, 4); c.lineTo(17, 3); c.quadraticCurveTo(13, 5, 7, 4); c.closePath(); c.fillStyle = shade(L.skin, 0.25); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  if (open > 0) { c.beginPath(); c.moveTo(7, 4); c.quadraticCurveTo(14, 5, 17, 3 + open); c.quadraticCurveTo(13, 10 + open * 2, 6, 8); c.closePath(); c.fillStyle = '#7a2436'; c.fill(); c.stroke(); }
  c.fillStyle = INK; c.beginPath(); c.arc(16, -1.6, 1, 0, TAU); c.fill();
  tourEyes(c, [[5, -3]], 4.2, hurt);
  // grandpa's bushy white brows and little beard
  c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-3, -9 - brow); c.quadraticCurveTo(4, -13 - brow, 13, -6); c.quadraticCurveTo(10, -4.6, 6, -6.4); c.quadraticCurveTo(1, -7, -3, -9 - brow); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(1, 9); c.quadraticCurveTo(4, 22, 12, 19 + Math.sin(W ? W.t * 0.08 : 0) * 1.5); c.quadraticCurveTo(9, 14, 10, 7); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function drawTurtle(c, f) {
  const t = f.clock, L = f.look, hurt = tourHurt(f), sk = f.state === 'skill' ? f.skill : '', st = f.st, walk = f.state === 'walk' || f.state === 'run' ? Math.sin(t * 0.25) : 0;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const flipper = (x, y, a, s, col) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(8, -10, 22, 10); c.quadraticCurveTo(26, 20, 22, 24); c.quadraticCurveTo(8, 18, -5, 6); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 2.3; c.strokeStyle = INK; c.stroke(); c.fillStyle = 'rgba(80,110,50,.5)'; for (const [px, py, r] of [[4, 2, 3], [11, 7, 2.8], [17, 14, 2.6]]) { c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); } c.restore(); };
  if (tourDown(f) || f.state === 'dizzy') { // on its back, flippers paddling in the air
    const w = f.state === 'dizzy' ? Math.sin(t * 0.3) : 0; c.save(); c.rotate(w * 0.06); c.translate(0, -40); c.scale(1, -1); turtleShell(c, L, 0); c.restore();
    c.beginPath(); c.ellipse(0, -37, 30, 6, 0, 0, TAU); c.fillStyle = L.belly; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    flipper(16, -40, -1.6 + w * 0.3, 0.9, L.skin); flipper(-10, -40, -2.2 - w * 0.3, 0.9, shade(L.skin, -0.12)); turtleHead(c, L, 38, -28 + w * 2, 0.7, true, 0, 0); c.restore(); return;
  }
  if (sk === 'shellspin' || (sk === 'shellslam' && st > 10 && f.y > 0)) {
    const spin = sk === 'shellspin' && st >= 34; c.translate(sk === 'shellspin' && !spin ? Math.sin(st * 1.4) * 3 : 0, 0);
    turtleShell(c, L, spin ? st * 11 : 0); if (spin) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(0, -12 - k * 8, 44 - k * 7, 6, 0, st * 0.5 + k, st * 0.5 + k + 1.5); c.stroke(); } }
    else if (sk === 'shellspin') { c.fillStyle = '#1c1a2e'; c.beginPath(); c.ellipse(29, -10, 7, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(27, -11, 2, 0, TAU); c.arc(32, -11, 2, 0, TAU); c.fill(); }
    c.restore(); return;
  }
  const crouch = sk === 'shellslam' && st < 24 ? 8 * clamp(st / 12, 0, 1) : sk === 'shellslam' && f.slammed ? 8 : 0, fling = sk === 'sandfling' ? clamp((st - 12) / 8, 0, 1) : 0, wind = sk === 'sandfling' && st < 14 ? clamp(st / 10, 0, 1) : 0, cast = sk === 'geyser' ? ext(st, 2, 14, 34, 50) : 0;
  const atk = f.state === 'atk' ? ext(f.st, 1, f.atk.on, f.atk.off, f.atk.dur) : 0;
  if (f.state === 'fall') { c.translate(0, -36); c.rotate(-0.8); c.translate(0, 36); } else if (f.state === 'hurt') { c.rotate(-0.16); } else c.rotate(atk * 0.18 - cast * 0.12 + fling * 0.12);
  c.translate(0, crouch); const bob = Math.abs(walk) * 2;
  // back feet
  blob(c, -8 + walk * 6, -4 - crouch, 12, 6, shade(L.skin, -0.12)); blob(c, 9 - walk * 6, -4 - crouch, 12, 6, L.skin);
  c.translate(0, -bob);
  flipper(6, -46, 0.5 - walk * 0.4 - cast * 2.0 + wind * 0.9 - fling * 1.6, 1, shade(L.skin, -0.14));
  // the shell on its back: plates, moss, a starfish and barnacles
  const S = new Path2D(); S.moveTo(4, -66); S.quadraticCurveTo(-26, -70, -37, -40); S.quadraticCurveTo(-40, -14, -10, -6); S.lineTo(8, -8); S.closePath(); const g = c.createLinearGradient(-36, -60, 4, -10); g.addColorStop(0, shade(L.shirt, 0.28)); g.addColorStop(1, shade(L.shirt, -0.25)); c.fillStyle = g; c.fill(S);
  c.save(); c.clip(S); c.strokeStyle = 'rgba(40,40,20,.6)'; c.lineWidth = 2; for (const [a, b, d, e] of [[-14, -72, -10, -50], [-10, -50, -36, -48], [-10, -50, -4, -32], [-4, -32, -38, -28], [-4, -32, -8, -14], [-8, -14, -34, -10]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.fillStyle = 'rgba(230,240,160,.3)'; for (const [x, y] of [[-20, -58], [-22, -39], [-22, -20]]) { c.beginPath(); c.ellipse(x, y, 7, 6, 0.4, 0, TAU); c.fill(); } c.restore();
  c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(S);
  drawStar(c, -24, -49, 6.5, '#ff8a5a'); for (const [x, y] of [[-30, -28], [-25, -23]]) { blob(c, x, y, 3, 2.6, '#f2efe6'); c.fillStyle = '#7a7268'; c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill(); }
  c.strokeStyle = '#3f8a4c'; c.lineWidth = 3; const sw = Math.sin(t * 0.06) * 3; c.beginPath(); c.moveTo(-12, -68); c.quadraticCurveTo(-22, -76 + sw, -26, -66 + sw); c.moveTo(-14, -68); c.quadraticCurveTo(-18, -80 + sw, -12, -82 + sw); c.stroke();
  // cream belly plates
  c.beginPath(); c.ellipse(5, -34, 14.5, 27, 0.04, 0, TAU); c.fillStyle = L.belly; c.fill(); softShade(c, 5, -34, 14.5, 27); c.beginPath(); c.ellipse(5, -34, 14.5, 27, 0.04, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); c.strokeStyle = 'rgba(150,110,50,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(5, -58); c.lineTo(5, -10); for (const y of [-48, -36, -24]) { c.moveTo(-7, y); c.quadraticCurveTo(5, y + 4, 18, y); } c.stroke();
  // neck, head, near flipper
  const hy = -70 - cast * 6 + wind * 3, hx = 13 + atk * 10 + fling * 4; seg(c, [P2(5, -56), P2(hx - 3, hy + 7)], 11, L.skin);
  turtleHead(c, L, hx, hy, hurt ? -0.4 : -cast * 0.55 + atk * 0.2, hurt, cast > 0.4 ? 3 : atk > 0.3 ? 2 : 0, cast * 2);
  flipper(8, -44, 0.7 + walk * 0.4 - cast * 2.4 + wind * 1.1 - fling * 1.9 - atk * 1.0, 1.1, L.skin);
  c.restore();
}
Object.assign(DRAWERS, { treefrog: drawTreefrog, hermit: drawHermit, puffer: drawPuffer, turtle: drawTurtle });
for (const k of ['treefrog', 'hermit', 'puffer', 'turtle']) { const d = DRAWERS[k]; DRAWERS[k] = (c, f) => withLines(c, () => d(c, f)); }
/* a marble rock: rolled by the goat king and by the falling-rock hazard */
function marbleRock(c, r, rot) {
  c.save(); c.rotate(rot); const S = new Path2D(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = r * (0.9 + hash(i * 3.1) * 0.18); S.lineTo(Math.cos(a) * q, Math.sin(a) * q); } S.closePath();
  const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b4b2ba'); c.fillStyle = g; c.fill(S);
  c.save(); c.clip(S); c.strokeStyle = 'rgba(90,96,110,.55)'; c.lineWidth = r * 0.11; for (const o of [-0.5, 0.05, 0.55]) { c.beginPath(); c.moveTo(-r * 1.2, o * r); c.quadraticCurveTo(-r * 0.2, (o - 0.4) * r, r * 0.3, (o + 0.1) * r); c.quadraticCurveTo(r * 0.7, (o + 0.35) * r, r * 1.2, o * r); c.stroke(); } c.restore();
  c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(S); c.restore();
}
Object.assign(PROJ2, {
  marble(c, p, x, gy) { c.fillStyle = 'rgba(20,16,40,.22)'; c.beginPath(); c.ellipse(x, gy, 15, 4, 0, 0, TAU); c.fill(); c.save(); c.translate(x, gy - 12 - Math.abs(Math.sin(p.t * 0.25)) * 4); marbleRock(c, 13, p.t * 0.16 * sgn(p.vx)); c.restore(); if (p.t % 5 === 0) addPart('dust', x - p.vx * 2, 1, p.z, {}); }
});
{
  const _part = drawPart;
  drawPart = function (c, p) {
    if (p.kind === 'sandP') { const k = p.t / p.life; c.save(); c.globalAlpha = 1 - k; c.fillStyle = '#e8cf94'; c.beginPath(); c.arc(p.x, FLOOR_TOP + p.z - Math.max(0, p.y - k * k * 40), 3.4 - k * 1.6, 0, TAU); c.fill(); c.restore(); return; }
    return _part(c, p);
  };
  /* warnings drawn on the floor under the bosses: a dashed lane before a charge, a ring where they will land */
  const lane = (c, f, k) => { const x0 = f.x, x1 = f.face > 0 ? viewR() : viewL(), y = FLOOR_TOP + f.z; c.save(); c.globalAlpha = 0.25 + 0.35 * k; c.fillStyle = '#ff6a4a'; c.fillRect(Math.min(x0, x1), y - 11, Math.abs(x1 - x0), 22); c.globalAlpha = 0.9; c.strokeStyle = (W.t >> 2) & 1 ? '#fff' : '#ffcc33'; c.lineWidth = 3; c.setLineDash([12, 8]); c.lineDashOffset = -W.t * 2 * f.face; for (const o of [-11, 11]) { c.beginPath(); c.moveTo(x0, y + o); c.lineTo(x1, y + o); c.stroke(); } c.restore(); };
  const ring = (c, x, z, rx, ry, k) => { const y = FLOOR_TOP + z; c.save(); c.fillStyle = '#ff6a4a'; c.globalAlpha = 0.16 + 0.24 * k; c.beginPath(); c.ellipse(x, y, rx * k, ry * k, 0, 0, TAU); c.fill(); c.globalAlpha = 0.95; c.strokeStyle = k > 0.6 && (W.t >> 2) & 1 ? '#fff' : '#ffcc33'; c.lineWidth = 3; c.setLineDash([10, 7]); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.stroke(); c.restore(); };
  const _fighter = drawFighter;
  drawFighter = function (c, f) {
    if (f.state === 'skill' && !f.dead) {
      if (f.skill === 'ramcharge' && f.st < 32) lane(c, f, f.st / 32);
      else if (f.skill === 'shellspin' && f.st < 34) lane(c, f, f.st / 34);
      else if (f.skill === 'cliffjump' && f.st > 44 && f.st < 124) ring(c, f.x, f.z, 105, 40, clamp((f.st - 44) / 80, 0, 1));
      else if (f.skill === 'shellslam' && f.st >= 24 && !f.slammed) ring(c, f.landX, f.landZ, 125, 46, clamp((f.st - 24) / 53, 0, 1));
    }
    _fighter(c, f);
  };
}

/* ------------------------------ backgrounds ------------------------------ */
Object.assign(FLOOR_MAT, { gorge: ['slab', 0.8], penghu: ['sand', 0.75] });
Object.assign(LIGHT, {
  gorge: { rim: 'rgba(230,250,255,.9)', sun: 'rgba(255,244,210,.22)', shade: 'rgba(20,50,70,.24)' },
  penghu: { rim: 'rgba(255,252,226,.95)', sun: 'rgba(255,236,170,.26)', shade: 'rgba(10,70,120,.14)' }
});
/* one block of banded marble cliff, x = left edge */
function cliffBlock(c, x, w, top, foot, col, seed, line) {
  const S = new Path2D(); S.moveTo(x - 14, foot); S.lineTo(x - 4 + hash(seed) * 8, lerp(top, foot, 0.55)); S.lineTo(x + 10, top + 26); S.lineTo(x + w * 0.24, top + hash(seed + 1) * 14); S.lineTo(x + w * 0.52, top + 12); S.lineTo(x + w * 0.72, top - 10 + hash(seed + 2) * 12); S.lineTo(x + w - 8, top + 30); S.lineTo(x + w + 4 - hash(seed + 3) * 10, lerp(top, foot, 0.5)); S.lineTo(x + w + 14, foot); S.closePath();
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.2)); c.fillStyle = g; c.fill(S);
  c.save(); c.clip(S); // marble bands running on a slant, light and dark
  for (let k = 0; k < 9; k++) { const y = top + k * (foot - top) / 8 + hash(seed + k) * 14; c.strokeStyle = k & 1 ? 'rgba(255,255,255,.42)' : 'rgba(70,84,100,.26)'; c.lineWidth = 3 + hash(seed + k * 2) * 7; c.beginPath(); c.moveTo(x - 20, y + 26); c.bezierCurveTo(x + w * 0.3, y - 14, x + w * 0.6, y + 40, x + w + 20, y - 8); c.stroke(); }
  c.strokeStyle = 'rgba(50,60,76,.3)'; c.lineWidth = 1.6; for (let k = 0; k < 4; k++) { const xx = x + w * (0.15 + k * 0.23); c.beginPath(); c.moveTo(xx, top); c.lineTo(xx + hash(seed + k) * 12 - 6, top + (foot - top) * (0.4 + hash(seed + k + 5) * 0.4)); c.stroke(); }
  c.restore(); if (line) { c.lineWidth = 2; c.strokeStyle = INK; c.stroke(S); }
}
function cliffTrees(c, x, y, n, seed, col) { for (let k = 0; k < n; k++) { const r = 7 + hash(seed + k) * 7; c.fillStyle = shade(col, hash(seed + k * 3) * 0.24 - 0.12); c.beginPath(); c.arc(x + k * 13, y - r * 0.4 + hash(seed + k * 5) * 6, r, 0, TAU); c.fill(); } }
/* scenery that never moves is painted once at screen resolution and then just copied (much faster on tablets).
   draw(g) paints in the block's own coordinates; the picture covers x0..x0+w, y0..y0+h of them */
const SCENERY = {}; let sceneryK = 0;
function scenery(c, key, x, y, x0, y0, w, h, draw) {
  const k = Math.min(2.5, Math.max(1, Math.ceil(dpr * scale * 4) / 4)); if (k !== sceneryK) { sceneryK = k; for (const q in SCENERY) delete SCENERY[q]; }
  let m = SCENERY[key];
  if (!m) { m = SCENERY[key] = document.createElement('canvas'); m.width = Math.ceil(w * k); m.height = Math.ceil(h * k); const g = m.getContext('2d'); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); draw(g); }
  if (x + x0 > W.camX + Wv + 20 || x + x0 + w < W.camX - 20) return;
  c.drawImage(m, x + x0, y + y0, w, h);
}
/* 太魯閣: marble cliffs on both sides of a turquoise river, a shrine above a waterfall, a red hanging bridge, road tunnels */
function drawGorge(c) {
  const cx = W.camX;
  drawSky(c, -100, 210, ['#5fb4e6', '#a9dcf2', '#eef9f6']);
  for (let i = 0; i < 3; i++) { const x = cx + ((i * 420 + W.t * 0.06 - cx * 0.03) % (Wv + 300) + Wv + 300) % (Wv + 300) - 150, y = 10 + hash(i + 4) * 60; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, y, 58, 12, 0, 0, TAU); c.ellipse(x + 22, y - 9, 28, 11, 0, 0, TAU); c.fill(); }
  hills(c, 0.03, '#a9c6cc', 170, 60, 120, 0.006, 0.017); hills(c, 0.05, '#88b0a8', 196, 44, 900, 0.008, 0.021);
  // far cliffs
  for (let i = Math.floor(cx * 0.12 / 210) - 1; i < (cx * 0.12 + Wv) / 210 + 1; i++) { const x = cx + i * 210 - cx * 0.12, n = wrap(i, 5); scenery(c, 'far' + n, x, 0, -20, -10, 260, 276, g => { const w = 150 + hash(n + 60) * 50, top = 26 + hash(n + 61) * 90; cliffBlock(g, 0, w, top, 262, '#b9c4cc', n * 7 + 3); cliffTrees(g, w * 0.2, top + 10, 6, n * 11, '#6fa57e'); }); }
  // the river: turquoise with white boulders and quick foam
  const rg = c.createLinearGradient(0, 236, 0, FLOOR_TOP); rg.addColorStop(0, '#2fa3a4'); rg.addColorStop(1, '#8fe3d8'); c.fillStyle = rg; c.fillRect(cx - 4, 240, Wv + 8, FLOOR_TOP - 240);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.2; for (let r = 0; r < 4; r++) { const y = 254 + r * 17, sp = 0.8 + r * 0.3; c.beginPath(); for (let i = -1; i < Wv / 90 + 2; i++) { const x = cx + ((i * 90 + W.t * sp + hash(r) * 50 - cx * 0.25) % (Wv + 180) + Wv + 180) % (Wv + 180) - 90; c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 30, y); } c.stroke(); }
  for (let i = Math.floor(cx * 0.25 / 74) - 1; i < (cx * 0.25 + Wv) / 74 + 1; i++) { if (hash(i + 9) < 0.35) continue; const x = cx + i * 74 - cx * 0.25, y = 262 + hash(i) * 40, r = 9 + hash(i + 2) * 12; c.fillStyle = 'rgba(20,80,90,.3)'; c.beginPath(); c.ellipse(x, y + 5, r * 1.3, 4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fillStyle = '#f0f0ee'; c.fill(); c.strokeStyle = 'rgba(90,100,116,.5)'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.moveTo(x - r * 0.7, y - 1); c.quadraticCurveTo(x, y - r * 0.4, x + r * 0.7, y + 1); c.stroke(); }
  // middle cliffs: one holds the shrine and its waterfall, the next hangs the red bridge
  for (let i = Math.floor(cx * 0.4 / 760) - 1; i < (cx * 0.4 + Wv) / 760 + 1; i++) {
    const x = cx + i * 760 - cx * 0.4 + 40, n = wrap(i, 3); scenery(c, 'mid' + n, x, 0, -20, -20, 340, 320, g => { cliffBlock(g, 0, 290, 6 + hash(n) * 26, 292, '#cfd6da', n * 13 + 1); cliffTrees(g, 20, 26 + hash(n) * 20, 8, n * 5, '#4f9468'); cliffTrees(g, 170, 150, 4, n * 9 + 2, '#5fa374'); });
    // 長春祠: a small pavilion on a ledge, water falling from under it
    const px = x + 118, py = 172; const wg = c.createLinearGradient(px - 14, 0, px + 16, 0); wg.addColorStop(0, 'rgba(220,246,255,.7)'); wg.addColorStop(0.5, '#fff'); wg.addColorStop(1, 'rgba(200,236,250,.7)'); c.fillStyle = wg; c.beginPath(); c.moveTo(px - 8, py + 8); c.lineTo(px + 10, py + 8); c.lineTo(px + 18, 290); c.lineTo(px - 16, 290); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,190,215,.7)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { const yy = (W.t * 3 + k * 30) % 112; c.beginPath(); c.moveTo(px - 6 + k * 5, py + 10 + yy * 0.8); c.lineTo(px - 7 + k * 6, py + 24 + yy * 0.8); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(px - 18 + k * 9, 288 + Math.sin(W.t * 0.1 + k) * 2, 8, 0, TAU); c.fill(); }
    scenery(c, 'shrine', px, py, -60, -50, 120, 64, g => { g.fillStyle = '#9aa4aa'; g.fillRect(-48, 0, 96, 9); g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(-48, 0, 96, 9);     for (const [ox, w, h] of [[-30, 26, 18], [0, 34, 24], [30, 26, 18]]) { g.fillStyle = '#fff4de'; g.fillRect(ox - w / 2 + 3, -h, w - 6, h); g.fillStyle = '#c0392b'; for (const q of [-w / 2 + 3, -1.5, w / 2 - 6]) g.fillRect(ox + q, -h, 3, h); g.beginPath(); g.moveTo(ox - w / 2 - 5, -h + 1); g.quadraticCurveTo(ox - w / 4, -h - 3, ox, -h - 13); g.quadraticCurveTo(ox + w / 4, -h - 3, ox + w / 2 + 5, -h + 1); g.closePath(); g.fillStyle = '#e08a2f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); } });
    // the bridge to the next cliff: red towers, cables, planks that sway a little
    const bx0 = x + 296, bx1 = x + 756, by = 206, sw = Math.sin(W.t * 0.03 + i) * 3; c.strokeStyle = '#d8432f'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx0, by - 52); c.quadraticCurveTo((bx0 + bx1) / 2, by + 10 + sw, bx1, by - 52); c.stroke();
    c.lineWidth = 1.3; c.beginPath(); for (let k = 1; k < 20; k++) { const u = k / 20, xx = lerp(bx0, bx1, u), a = 2 * u * (1 - u), yy = by - 52 + a * (62 + sw), dy = by + a * (16 + sw); c.moveTo(xx, yy); c.lineTo(xx, dy); } c.stroke();
    c.strokeStyle = '#7a4a2a'; c.lineWidth = 6; c.beginPath(); c.moveTo(bx0, by); c.quadraticCurveTo((bx0 + bx1) / 2, by + 16 + sw, bx1, by); c.stroke(); c.strokeStyle = '#d8432f'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx0, by - 10); c.quadraticCurveTo((bx0 + bx1) / 2, by + 6 + sw, bx1, by - 10); c.stroke();
    for (const tx of [bx0, bx1]) { c.fillStyle = '#e8503a'; c.fillRect(tx - 5, by - 60, 10, 76); c.strokeStyle = INK; c.lineWidth = 1.8; c.strokeRect(tx - 5, by - 60, 10, 76); c.fillStyle = '#ffcc33'; c.fillRect(tx - 7, by - 64, 14, 5); c.strokeRect(tx - 7, by - 64, 14, 5); }
  }
  // swallows gliding across the gap
  c.strokeStyle = '#2b3350'; c.lineWidth = 2.2; for (let i = 0; i < 5; i++) { const x = cx + ((i * 230 + W.t * (1.1 + i * 0.13) - cx * 0.3) % (Wv + 200) + Wv + 200) % (Wv + 200) - 100, y = 90 + hash(i + 3) * 90 + Math.sin(W.t * 0.03 + i * 2) * 14, a = Math.sin(W.t * 0.25 + i) * 4; c.beginPath(); c.moveTo(x - 10, y - a); c.quadraticCurveTo(x - 4, y - 5, x, y); c.quadraticCurveTo(x + 4, y - 5, x + 10, y - a); c.stroke(); }
  // the road: rock walls with a tunnel, low marble railings in between
  for (let i = Math.floor(cx / 820) - 1; i < cx / 820 + Wv / 820 + 2; i++) {
    const x = i * 820 + 470, n = wrap(i, 2); if (x > cx + Wv + 30 || x < cx - 370) continue;
    scenery(c, 'near' + n, x, 0, -20, -100, 366, FLOOR_TOP + 100, g => {
      cliffBlock(g, 0, 320, -90 + hash(n) * 40, FLOOR_TOP, '#aab3ba', n * 17 + 5, true); cliffTrees(g, 6, 96 + hash(n + 2) * 40, 3, n * 3 + 1, '#4a8f5c'); cliffTrees(g, 270, 140, 4, n * 3 + 7, '#4a8f5c');
      const T = new Path2D(); T.moveTo(104, FLOOR_TOP); T.lineTo(104, 250); T.quadraticCurveTo(108, 196, 160, 194); T.quadraticCurveTo(212, 196, 216, 250); T.lineTo(216, FLOOR_TOP); g.fillStyle = '#2e3440'; g.fill(T); g.save(); g.clip(T);
      g.fillStyle = '#4a5462'; g.beginPath(); g.ellipse(174, 268, 32, 48, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.ellipse(180, 276, 17, 30, 0, 0, TAU); g.fill(); g.fillStyle = '#c9f0e6'; g.beginPath(); g.ellipse(182, 290, 13, 16, 0, 0, TAU); g.fill(); g.fillStyle = '#3a404c'; g.fillRect(100, 306, 120, 30); g.restore(); g.lineWidth = 6; g.strokeStyle = '#7f8a92'; g.stroke(T); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(T);
      g.fillStyle = '#fff6e6'; g.fillRect(126, 168, 68, 20); g.strokeRect(126, 168, 68, 20); g.fillStyle = '#2f5f7a'; g.font = '900 13px "Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['九曲洞', '燕子口'][n], 160, 178.5);
    });
  }
  for (let x = Math.floor(cx / 82) * 82; x < cx + Wv + 82; x += 82) { const m = wrap(x - 440, 820); if (m > 0 && m < 370) continue; c.strokeStyle = INK; c.lineWidth = 1.8; c.fillStyle = '#e4e4e4'; c.fillRect(x, FLOOR_TOP - 24, 82, 7); c.strokeRect(x, FLOOR_TOP - 24, 82, 7); c.fillRect(x, FLOOR_TOP - 13, 82, 5); c.fillStyle = '#f4f2ee'; c.fillRect(x - 6, FLOOR_TOP - 32, 13, 34); c.strokeRect(x - 6, FLOOR_TOP - 32, 13, 34); c.strokeStyle = 'rgba(90,100,116,.5)'; c.beginPath(); c.moveTo(x - 5, FLOOR_TOP - 20); c.lineTo(x + 6, FLOOR_TOP - 26); c.moveTo(x - 5, FLOOR_TOP - 8); c.lineTo(x + 6, FLOOR_TOP - 13); c.stroke(); }
  floorFill(c, 'gorge', '#bdbcbb', cx - 4, FLOOR_TOP, Wv + 8, 540);
  // marble veins and pebbles on the road
  c.lineWidth = 3; for (let x = Math.floor(cx / 150) * 150 - 150; x < cx + Wv + 150; x += 150) { const z = 14 + hash(x) * 120; c.strokeStyle = hash(x + 1) > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(96,108,126,.24)'; c.beginPath(); c.moveTo(x, FLOOR_TOP + z); c.bezierCurveTo(x + 50, FLOOR_TOP + z - 16, x + 90, FLOOR_TOP + z + 18, x + 170, FLOOR_TOP + z - 4); c.stroke(); }
  for (let x = Math.floor(cx / 61) * 61; x < cx + Wv + 61; x += 61) { if (hash(x) < 0.5) continue; const y = FLOOR_TOP + 8 + hash(x + 3) * 146; c.fillStyle = 'rgba(40,40,60,.2)'; c.beginPath(); c.ellipse(x + 1, y + 2, 5, 2, 0, 0, TAU); c.fill(); c.fillStyle = '#ececea'; c.beginPath(); c.ellipse(x, y, 4, 2.6, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#5a6270'; c.fillRect(cx - 4, FLOOR_TOP + FLOOR_D + 2, Wv + 8, 540); c.fillStyle = '#e4e4e4'; c.fillRect(cx - 4, FLOOR_TOP + FLOOR_D + 2, Wv + 8, 5);
}
/* a stone-built heart in the shallow sea (雙心石滬) */
function stoneHeart(c, x, y, s, rot) { c.save(); c.translate(x, y); c.scale(1, 0.52); c.rotate(rot); c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.5, 0, -s * 0.9, -s * 1.05, 0, -s * 0.4); c.bezierCurveTo(s * 0.9, -s * 1.05, s * 1.5, 0, 0, s); c.fillStyle = 'rgba(190,250,236,.5)'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#4f5a58'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#8f9a90'; c.setLineDash([6, 3]); c.stroke(); c.setLineDash([]); c.restore(); }
/* 澎湖: bright sea, basalt columns, the stone hearts, a white lighthouse, wind turbines, coral-stone walls and cactus */
function drawPenghu(c) {
  const cx = W.camX, wind = W.wind || 0, gust = Math.abs(wind); W.sail = (W.sail || 0) + (0.02 + gust * 0.16) * (running && !paused ? 1 : 0);
  drawSky(c, -100, 200, ['#2f9be8', '#7fcdf6', '#e6f8ff']);
  c.fillStyle = 'rgba(255,250,214,.95)'; c.beginPath(); c.arc(cx + Wv * 0.78, 24, 22, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,246,190,.28)'; c.beginPath(); c.arc(cx + Wv * 0.78, 24, 36, 0, TAU); c.fill();
  W.cloudX = (W.cloudX || 0) + (0.12 + gust * 2.2) * (wind < 0 ? -1 : 1) * (running && !paused ? 1 : 0);
  for (let i = 0; i < 5; i++) { const x = cx + ((i * 300 + W.cloudX - cx * 0.04) % (Wv + 320) + Wv + 320) % (Wv + 320) - 160, y = 30 + hash(i + 11) * 90, st = 1 + gust * 0.5; c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.ellipse(x, y, 56 * st, 11, 0, 0, TAU); c.ellipse(x + 20, y - 8, 28 * st, 11, 0, 0, TAU); c.ellipse(x - 24, y - 5, 20 * st, 8, 0, 0, TAU); c.fill(); }
  // sea, deep to shallow
  const sg = c.createLinearGradient(0, 176, 0, FLOOR_TOP - 6); sg.addColorStop(0, '#1b7fc4'); sg.addColorStop(0.45, '#2fb6d2'); sg.addColorStop(1, '#a5efe0'); c.fillStyle = sg; c.fillRect(cx - 4, 176, Wv + 8, FLOOR_TOP - 176);
  // a long bridge on the horizon and a flat island
  { const x = cx + 120 - cx * 0.04; c.fillStyle = '#6fa08a'; c.beginPath(); c.moveTo(x + 560, 178); c.lineTo(x + 580, 162); c.lineTo(x + 860, 160); c.lineTo(x + 890, 178); c.closePath(); c.fill(); c.strokeStyle = '#e8f2f6'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 200, 172); c.lineTo(x + 570, 172); c.stroke(); c.lineWidth = 2.4; for (let k = -4; k < 12; k++) { c.beginPath(); c.moveTo(x + k * 48, 172); c.lineTo(x + k * 48, 181); c.stroke(); } }
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; for (let r = 0; r < 6; r++) { const y = 190 + r * 20; c.beginPath(); for (let x = Math.floor(cx / 52) * 52 - 52; x < cx + Wv + 52; x += 52) { const o = Math.sin((x + W.t * (0.6 + r * 0.2)) * 0.05) * (3 + gust * 3), xx = x + hash(r + x) * 20; c.moveTo(xx, y + o); c.quadraticCurveTo(xx + 9, y + o - 4 - gust * 4, xx + 18, y + o); } c.stroke(); }
  // basalt columns with grass on top; every other one carries the lighthouse
  for (let i = Math.floor(cx * 0.18 / 620) - 1; i < (cx * 0.18 + Wv) / 620 + 1; i++) {
    const x = cx + i * 620 - cx * 0.18 + 60, base = 238, n = wrap(i, 4);
    scenery(c, 'rock' + n, x, 0, -30, 70, 250, 182, g => {
      g.lineWidth = 1.6; g.strokeStyle = 'rgba(30,30,44,.75)';
      g.fillStyle = 'rgba(10,70,100,.25)'; g.beginPath(); g.ellipse(92, 238 + 3, 116, 9, 0, 0, TAU); g.fill();
      for (let k = 0; k < 13; k++) { const w = 14.5, h = 52 + Math.sin(k * 0.27) * 22 + hash(n * 13 + k) * 14, xx = k * w, cg = g.createLinearGradient(xx, 0, xx + w, 0); cg.addColorStop(0, '#8a7f7a'); cg.addColorStop(0.5, '#6d635f'); cg.addColorStop(1, '#4a4344'); g.fillStyle = cg; g.beginPath(); g.moveTo(xx, 238); g.lineTo(xx, 238 - h + 3); g.lineTo(xx + w * 0.3, 238 - h); g.lineTo(xx + w * 0.75, 238 - h); g.lineTo(xx + w, 238 - h + 3); g.lineTo(xx + w, 238); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (let q = 1; q < 4; q++) { g.moveTo(xx + 1, 238 - h * q / 4 + hash(k + q) * 6); g.lineTo(xx + w - 1, 238 - h * q / 4 + hash(k + q) * 6 + 1); } g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = 1; g.fillStyle = '#7dc06a'; g.beginPath(); g.ellipse(xx + w / 2, 238 - h, w * 0.66, 4.5, 0, 0, TAU); g.fill(); }
      if (n % 2 === 0) { const lx = 92, ly = 238 - 82; g.fillStyle = '#fbfbf6'; g.beginPath(); g.moveTo(lx - 12, ly + 6); g.lineTo(lx - 8, ly - 48); g.lineTo(lx + 8, ly - 48); g.lineTo(lx + 12, ly + 6); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = '#5a8ab0'; g.fillRect(lx - 3, ly - 32, 6, 8); g.fillRect(lx - 3, ly - 12, 6, 12); g.fillStyle = '#2b3350'; g.fillRect(lx - 12, ly - 52, 24, 5); g.fillStyle = '#ffe27a'; g.fillRect(lx - 7, ly - 64, 14, 12); g.strokeRect(lx - 7, ly - 64, 14, 12); g.fillStyle = '#2b3350'; g.beginPath(); g.arc(lx, ly - 64, 9, Math.PI, 0); g.closePath(); g.fill(); }
    });
    if (n % 2) for (const [ox, s] of [[50, 1], [122, 0.8]]) { const tx = x + ox, ty = base - 72, hy = ty - 74 * s; c.strokeStyle = '#ffffff'; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(tx, ty + 6); c.lineTo(tx, hy); c.stroke(); for (let b = 0; b < 3; b++) { const a = W.sail * (wind < 0 ? -1 : 1) + b * TAU / 3 + ox; c.save(); c.translate(tx, hy); c.rotate(a); c.beginPath(); c.moveTo(-2.5, 0); c.quadraticCurveTo(-5, -20 * s, 0, -42 * s); c.lineTo(3, 0); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(60,90,120,.6)'; c.stroke(); c.restore(); } c.fillStyle = '#d8e6ee'; c.beginPath(); c.arc(tx, hy, 4 * s, 0, TAU); c.fill(); }
  }
  // 雙心石滬, nearer the shore
  for (let i = Math.floor(cx * 0.45 / 900) - 1; i < (cx * 0.45 + Wv) / 900 + 1; i++) { const x = cx + i * 900 - cx * 0.45 + 330, y = 272; c.strokeStyle = '#4f5a58'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 46, y + 12); c.quadraticCurveTo(x - 120, y + 26, x - 190, y + 20); c.moveTo(x + 50, y + 14); c.quadraticCurveTo(x + 110, y + 30, x + 170, y + 26); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#8f9a90'; c.setLineDash([6, 3]); c.stroke(); c.setLineDash([]); stoneHeart(c, x - 26, y, 34, -0.5); stoneHeart(c, x + 34, y + 7, 30, 0.45); }
  // wet sand and the lapping edge of the sea
  c.fillStyle = '#d9c28c'; c.beginPath(); c.moveTo(cx - 4, FLOOR_TOP + 4); for (let x = cx - 4; x <= cx + Wv + 16; x += 16) c.lineTo(x, FLOOR_TOP - 17 + Math.sin(x * 0.02 + W.t * 0.02) * 4 + Math.sin(W.t * 0.025) * 3); c.lineTo(cx + Wv + 16, FLOOR_TOP + 4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.beginPath(); for (let x = cx - 4; x <= cx + Wv + 16; x += 16) c.lineTo(x, FLOOR_TOP - 19 + Math.sin(x * 0.02 + W.t * 0.02) * 4 + Math.sin(W.t * 0.025) * 3); c.stroke();
  // coral-stone houses with red roofs, coral walls, a pulled-up boat
  for (let i = Math.floor(cx / 980) - 1; i < cx / 980 + Wv / 980 + 2; i++) {
    const x = i * 980 + 620, n = wrap(i, 2);
    scenery(c, 'house' + n, x, 0, -396, 190, 768, FLOOR_TOP - 188, g => {
      g.strokeStyle = INK; g.lineWidth = 2;
      const stones = (sx, sy, w, h, seed) => { g.fillStyle = '#b8b2a4'; g.fillRect(sx, sy, w, h); g.save(); g.beginPath(); g.rect(sx, sy, w, h); g.clip(); for (let r = 0; r * 12 < h; r++) for (let k = -1; k * 19 < w; k++) { const s = seed + r * 31 + k; g.beginPath(); g.ellipse(sx + k * 19 + (r & 1) * 9 + 9, sy + r * 12 + 7, 9 + hash(s) * 2, 5.6 + hash(s + 1), hash(s + 2) * 0.4 - 0.2, 0, TAU); g.fillStyle = ['#e9e2d0', '#d3cab6', '#f3eee0'][Math.floor(hash(s + 4) * 3)]; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(80,72,60,.5)'; g.stroke(); g.fillStyle = 'rgba(90,80,70,.4)'; g.beginPath(); g.arc(sx + k * 19 + (r & 1) * 9 + 7, sy + r * 12 + 6, 1.2, 0, TAU); g.fill(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(sx, sy, w, h); };
      stones(0, 232, 190, FLOOR_TOP - 234, n * 7); g.fillStyle = '#c0452f'; g.beginPath(); g.moveTo(-20, 226); g.quadraticCurveTo(-4, 232, 4, 200); g.quadraticCurveTo(95, 212, 186, 200); g.quadraticCurveTo(194, 232, 210, 226); g.lineTo(204, 238); g.lineTo(-14, 238); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = 'rgba(90,20,10,.45)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(10 + k * 13, 208); g.lineTo(2 + k * 14.4, 237); g.stroke(); }
      g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = '#2f7a9a'; g.fillRect(78, 262, 34, FLOOR_TOP - 264); g.strokeRect(78, 262, 34, FLOOR_TOP - 264); g.beginPath(); g.moveTo(95, 262); g.lineTo(95, FLOOR_TOP - 2); g.stroke(); for (const wx of [24, 136]) { g.fillStyle = '#3a4a5a'; g.fillRect(wx, 262, 30, 24); g.strokeRect(wx, 262, 30, 24); g.beginPath(); for (let k = 1; k < 4; k++) { g.moveTo(wx + k * 7.5, 262); g.lineTo(wx + k * 7.5, 286); } g.stroke(); }
      g.fillStyle = '#d8332a'; g.fillRect(68, 256, 6, 40); g.fillRect(116, 256, 6, 40); g.fillRect(74, 250, 42, 8);
      stones(214, FLOOR_TOP - 34, 150, 34, n * 5 + 3); stones(-128, FLOOR_TOP - 34, 104, 34, n * 5 + 9);
      const bx = -330; g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.moveTo(bx - 58, FLOOR_TOP - 34); g.quadraticCurveTo(bx, FLOOR_TOP - 22, bx + 62, FLOOR_TOP - 40); g.quadraticCurveTo(bx + 46, FLOOR_TOP - 4, bx + 26, FLOOR_TOP - 2); g.lineTo(bx - 34, FLOOR_TOP - 2); g.quadraticCurveTo(bx - 50, FLOOR_TOP - 8, bx - 58, FLOOR_TOP - 34); g.closePath(); g.fillStyle = '#2f8fd0'; g.fill(); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx - 52, FLOOR_TOP - 22); g.quadraticCurveTo(bx, FLOOR_TOP - 12, bx + 52, FLOOR_TOP - 26); g.stroke(); tourEyes(g, [[bx + 46, FLOOR_TOP - 29]], 4.5, false);
    });
  }
  // cactus with red fruit, and fire-wheel flowers bending in the wind
  for (let x = Math.floor(cx / 236) * 236; x < cx + Wv + 236; x += 236) { const m = wrap(x - 480, 980); if (m > 0 && m < 520) continue; const n = Math.floor(hash(x) * 3); scenery(c, 'cactus' + n, x, 0, -30, FLOOR_TOP - 66, 66, 72, g => { for (const [dx, dy, rx, ry, a] of [[-10, -10, 9, 13, -0.4], [6, -13, 10, 15, 0.1], [-3, -30 - n * 3, 8, 11, -0.15], [15, -32, 7, 10, 0.5]]) { g.beginPath(); g.ellipse(dx, FLOOR_TOP + dy, rx, ry, a, 0, TAU); g.fillStyle = '#4fa05a'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#e8f6c8'; for (const [q, w] of [[-3, -4], [3, 0], [-2, 5]]) g.fillRect(dx + q, FLOOR_TOP + dy + w, 1.6, 1.6); } blob(g, -6, FLOOR_TOP - 43 - n * 3, 3.4, 4.4, '#e0355a'); blob(g, 21, FLOOR_TOP - 42, 3.2, 4.2, '#e0355a'); }); }
  for (let x = Math.floor(cx / 44) * 44; x < cx + Wv + 44; x += 44) { if (hash(x + 8) < 0.45) continue; const b = wind * 9 + Math.sin(W.t * (0.05 + gust * 0.3) + x) * 2, h = 11 + hash(x) * 7; c.strokeStyle = '#4f8a42'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, FLOOR_TOP + 2); c.quadraticCurveTo(x, FLOOR_TOP - h * 0.6, x + b, FLOOR_TOP - h); c.stroke(); c.fillStyle = '#ffcc33'; c.beginPath(); c.arc(x + b, FLOOR_TOP - h, 4.6, 0, TAU); c.fill(); c.fillStyle = '#e8432f'; c.beginPath(); c.arc(x + b, FLOOR_TOP - h, 3.1, 0, TAU); c.fill(); c.fillStyle = '#7a2a1a'; c.beginPath(); c.arc(x + b, FLOOR_TOP - h, 1.5, 0, TAU); c.fill(); }
  floorFill(c, 'penghu', '#f0dfb2', cx - 4, FLOOR_TOP, Wv + 8, 540);
  // bits of white coral and shells
  for (let x = Math.floor(cx / 53) * 53; x < cx + Wv + 53; x += 53) { const q = hash(x + 2), y = FLOOR_TOP + 10 + hash(x + 5) * 142; if (q < 0.35) continue; if (q < 0.7) { c.strokeStyle = '#fffaf0'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 5, y + 2); c.lineTo(x + 5, y - 1); c.moveTo(x, y); c.lineTo(x + 3, y - 5); c.stroke(); } else { c.beginPath(); c.moveTo(x, y + 4); c.arc(x, y, 5, Math.PI * 1.1, -0.1 * Math.PI); c.closePath(); c.fillStyle = q > 0.85 ? '#ffb8a0' : '#fff0dc'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(120,80,60,.6)'; c.stroke(); } }
  // wind flags: they show which way the wind blows
  for (let x = Math.floor(cx / 430) * 430 + 200; x < cx + Wv + 430; x += 430) { const l = 14 + gust * 26, d = wind < 0 ? -1 : 1, dr = 20 * (1 - Math.min(1, gust * 1.4)); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x, FLOOR_TOP + 2); c.lineTo(x, 236); c.stroke(); c.strokeStyle = '#f4f1ea'; c.lineWidth = 3; c.stroke(); for (const [k, col] of [[0, '#ff5a4a'], [1, '#ffcc33'], [2, '#3fa9ff']]) { const y = 242 + k * 17, wv = Math.sin(W.t * (0.08 + gust * 0.4) + k) * (3 + gust * 3); c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + d * l * 0.5, y - 5 + wv + dr * 0.4, x + d * l, y + dr + wv); c.quadraticCurveTo(x + d * l * 0.5, y + 6 + wv + dr * 0.5, x, y + 7); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); } }
  c.fillStyle = '#c4a76c'; c.fillRect(cx - 4, FLOOR_TOP + FLOOR_D + 2, Wv + 8, 540);
}
Object.assign(THEMES, { gorge: drawGorge, penghu: drawPenghu });
Object.assign(FG, {
  boulders(c, x) { c.fillStyle = 'rgba(40,48,66,.92)'; for (const [dx, r] of [[-44, 24], [-8, 38], [34, 28]]) { c.beginPath(); c.moveTo(x + dx - r, VH + 6); c.lineTo(x + dx - r * 0.8, VH - r * 0.7); c.lineTo(x + dx - r * 0.2, VH - r * 1.2); c.lineTo(x + dx + r * 0.6, VH - r); c.lineTo(x + dx + r, VH + 6); c.closePath(); c.fill(); } c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 40, VH - 8); c.quadraticCurveTo(x - 10, VH - 34, x + 24, VH - 26); c.stroke(); },
  cactus(c, x) { c.fillStyle = 'rgba(20,56,44,.92)'; for (const [dx, dy, rx, ry, a] of [[-26, -18, 20, 30, -0.4], [12, -26, 22, 34, 0.1], [-8, -66, 17, 25, -0.15], [38, -60, 15, 22, 0.5]]) { c.beginPath(); c.ellipse(x + dx, VH + dy, rx, ry, a, 0, TAU); c.fill(); } c.fillStyle = 'rgba(224,53,90,.85)'; for (const [dx, dy] of [[-12, -94], [48, -84]]) { c.beginPath(); c.ellipse(x + dx, VH + dy, 6, 8, 0, 0, TAU); c.fill(); } },
  coralwall(c, x) { c.fillStyle = 'rgba(52,50,62,.92)'; for (let r = 0; r < 3; r++) for (let k = 0; k < 7 - r; k++) { c.beginPath(); c.ellipse(x - 84 + k * 28 + r * 14, VH - 8 - r * 17, 15, 10, 0, 0, TAU); c.fill(); } }
});
Object.assign(FOREGROUNDS, {
  gorge: { every: 600, list: ['boulders', 'fern', 'boulders', 'stairrail'] },
  penghu: { every: 620, list: ['cactus', 'coralwall', 'cactus', 'bollard'] }
});
{ // streaks of wind and blowing sand in front of everything
  const _fg = drawForeground;
  drawForeground = function (c) {
    _fg(c);
    const g = Math.abs(W.wind || 0); if (g < 0.2) return;
    const d = sgn(W.wind); c.save(); c.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const sp = 9 + hash(i) * 8, L = 60 + hash(i + 3) * 90, x = W.camX + (((hash(i + 7) * 2000 + W.t * sp * d) % (Wv + 300)) + Wv + 300) % (Wv + 300) - 150, y = 90 + hash(i + 1) * 390; c.globalAlpha = (g - 0.15) * (0.35 + hash(i + 5) * 0.4); c.strokeStyle = i % 3 ? '#ffffff' : '#f0d9a0'; c.lineWidth = i % 3 ? 2.4 : 3.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * L * 0.5, y - 7, x + d * L, y + Math.sin(i + W.t * 0.05) * 5); if (i % 4 === 0) c.quadraticCurveTo(x + d * (L + 22), y - 12, x + d * (L + 4), y - 16); c.stroke(); }
    c.restore();
  };
}

/* ------------------------------ hazards ------------------------------ */
Object.assign(HAZARDS, {
  /* 太魯閣: marble rocks fall from the cliff and roll straight towards us; step out of the marked column */
  rockslide(W) {
    const H = W.hz || (W.hz = { next: 260, n: 0 });
    if (--H.next > 0) return;
    H.next = rnd(330, 500) | 0; Sound.play('fall', 0.7); Sound.play('quake', 0.35);
    if (H.n++ === 0) message('石頭要滾下來了！', '快往旁邊走', 80);
    const xs = W.players.filter(p => !p.dead).map(p => p.x + rnd(-14, 14)).slice(0, 2);
    for (let k = 0; k < 8 && xs.length < 3; k++) { const x = W.camX + rnd(90, Wv - 90); if (xs.every(q => Math.abs(q - x) > 150)) xs.push(x); }
    xs.forEach((x, k) => W.hazEnts.push({ p3: true, kind: 'slide', x: clamp(x, W.camX + 44, W.camX + Wv - 44), z: 0, y: 300, t: -k * 14, fuse: 86, hit: new Set(), rot: 0 }));
  },
  /* 澎湖: a strong wind; hold 防 to stand still. Fishing floats come bouncing along with it */
  gust(W) {
    const H = W.hz || (W.hz = { next: 240, ph: 0, t: 0, n: 0, dir: 1 }); W.gustOn = true;
    if (H.ph === 0) { W.wind = (W.wind || 0) * 0.96; if (--H.next <= 0) { H.ph = 1; H.t = 100; H.dir = pick([-1, 1]); Sound.play('wind', 0.6); message('大風要來了！', '按住「防」就會站穩', 95); } return; }
    if (H.ph === 1) { W.wind = lerp(W.wind || 0, H.dir * 0.34, 0.06); if (--H.t <= 0) { H.ph = 2; H.t = 220; Sound.play('wind'); } return; }
    W.wind = lerp(W.wind, H.dir * Math.min(1, H.t / 30), 0.1);
    for (const f of W.fighters) if (!f.dead && !f.entering && !f.def.boss && f.state !== 'defend' && f.state !== 'lying' && f.state !== 'getup') f.x += W.wind * (f.def.fly ? 1.7 : f.def.heavy ? 0.9 : 1.4);
    if (H.t % 55 === 0) Sound.play('wind', 0.6);
    if (H.t === 200 || H.t === 130 || H.t === 75) {
      const hs = W.players.filter(p => !p.dead), z = clamp(H.t !== 130 && hs.length ? pick(hs).z : rnd(20, FLOOR_D - 20), 18, FLOOR_D - 18);
      W.hazEnts.push({ p3: true, kind: 'float', x: H.dir > 0 ? W.camX - 40 : W.camX + Wv + 40, z, dir: H.dir, t: 0, warn: 50, y: 0, rot: 0, hit: new Set(), col: pick(['#ff7a3d', '#ffcc33', '#3fbf8a']) });
    }
    if (--H.t <= 0) { H.ph = 0; H.next = rnd(380, 560) | 0; }
  }
});
{
  const _uh = updateHazards;
  updateHazards = function () {
    const mine = W.hazEnts.filter(h => h.p3); if (!mine.length) return _uh();
    W.hazEnts = W.hazEnts.filter(h => !h.p3); _uh();
    for (const h of mine) if (!p3Hazard(h)) W.hazEnts.push(h);
  };
  const _sl = stageLogic;
  stageLogic = function () { W.gustOn = false; _sl(); if (W.wind && !W.gustOn) { W.wind *= 0.95; if (Math.abs(W.wind) < 0.01) W.wind = 0; } };
}
function p3Hazard(h) { // one step; true = finished
  h.t++;
  if (h.kind === 'slide') {
    if (h.t < h.fuse) { if (h.t > 0 && h.t % 9 === 0) addPart('rock', h.x + rnd(-24, 24), rnd(30, 60), 1, { vx: rnd(-1, 1), vy: 0, r: 3, col: '#e8e8ea', life: 30 }); return false; }
    const k = h.t - h.fuse;
    if (k < 14) { h.y = 300 * (1 - (k / 14) ** 2); if (k === 0) Sound.play('fall', 0.6); return false; }
    if (k === 14) { W.shake = Math.max(W.shake, 7); Sound.play('quake', 0.6); }
    h.z = (k - 14) * 3.3; h.rot += 0.14; h.y = Math.abs(Math.sin(k * 0.16)) * 9; if (k % 5 === 0 && h.z < FLOOR_D) addPart('dust', h.x + rnd(-14, 14), 2, h.z - 6, {});
    for (const v of W.fighters) { if (v.dead || h.hit.has(v) || v.y > 44 || Math.abs(v.z - h.z) > 15 || Math.abs(v.x - h.x) > 36) continue; h.hit.add(v); applyHit(null, v, { dmg: 28, kb: 5, kbY: 6, launch: true, unblock: true, sfx: 'heavy' }, sgn(v.x - h.x || 1), true); }
    return h.z > FLOOR_D + 90;
  }
  if (h.kind === 'float') {
    if (h.t < h.warn) return false;
    if (h.t === h.warn) Sound.play('throw', 0.6);
    h.x += h.dir * 6.2; h.rot += h.dir * 0.12; h.y = Math.abs(Math.sin((h.t - h.warn) * 0.09)) * 30;
    for (const v of W.fighters) { if (v.dead || h.hit.has(v) || v.y > h.y + 30 || v.y + 60 < h.y || Math.abs(v.z - h.z) > 16 || Math.abs(v.x - h.x) > 28) continue; h.hit.add(v); applyHit(null, v, { dmg: 20, kb: 5, kbY: 5, launch: true, sfx: 'heavy' }, h.dir, true); Sound.play('pop'); }
    return h.x < W.camX - 200 || h.x > W.camX + Wv + 200;
  }
  if (h.kind === 'spout') {
    if (h.t < h.fuse) { if (h.t > 20 && h.t % 6 === 0) addPart('bubbleP', h.x + rnd(-20, 20), rnd(2, 10), h.z, { vy: 1 }); return false; }
    if (h.t === h.fuse) { Sound.play('wave', 0.8); W.shake = Math.max(W.shake, 5); }
    if (h.t < h.fuse + 14) for (const v of W.fighters) { if (v.dead || v.team === h.owner.team || h.hit.has(v) || v.y > 150 || Math.abs(v.z - h.z) > 17 || Math.abs(v.x - h.x) > 32) continue; h.hit.add(v); applyHit(h.owner, v, { dmg: 34, kb: 1.5, kbY: 9, launch: true, unblock: true, sfx: 'heavy' }, sgn(v.x - h.x || 1), true); }
    return h.t > h.fuse + 26;
  }
  return true;
}
/* drawHazard lives in ui.js, which loads after this file: wrap it once every script has run */
function part3LateDraw() {
  const _dh = drawHazard;
  drawHazard = function (c, h) {
    if (!h.p3) return _dh(c, h);
    if (h.t < 0) return;
    const gy = FLOOR_TOP + h.z;
    const sign = (x, y, txt) => { c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x + 24, y + 16); c.lineTo(x - 24, y + 16); c.closePath(); c.fillStyle = '#ffcc33'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.font = '900 24px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y + 2); if (txt) { c.font = '900 14px "Noto Sans TC",sans-serif'; c.lineWidth = 4; c.fillStyle = '#fff6e6'; c.strokeText(txt, x, y - 38); c.fillText(txt, x, y - 38); } };
    if (h.kind === 'slide') {
      const k = clamp(h.t / h.fuse, 0, 1);
      if (h.z < FLOOR_D * 0.8) { // the marked column, with arrows running towards the front
        c.save(); c.globalAlpha = 0.16 + k * 0.2; c.fillStyle = '#ff6a4a'; c.fillRect(h.x - 38, FLOOR_TOP, 76, FLOOR_D); c.globalAlpha = 0.95; c.strokeStyle = k > 0.7 && (W.t >> 2) & 1 ? '#fff' : '#ffcc33'; c.lineWidth = 3; c.setLineDash([10, 7]); c.lineDashOffset = -W.t * 1.5; for (const o of [-38, 38]) { c.beginPath(); c.moveTo(h.x + o, FLOOR_TOP); c.lineTo(h.x + o, FLOOR_TOP + FLOOR_D); c.stroke(); } c.setLineDash([]);
        c.lineWidth = 5; c.lineCap = 'round'; for (let q = 0; q < 3; q++) { const y = FLOOR_TOP + ((W.t * 1.6 + q * 54) % 162); c.globalAlpha = 0.75; c.beginPath(); c.moveTo(h.x - 13, y - 6); c.lineTo(h.x, y + 5); c.lineTo(h.x + 13, y - 6); c.stroke(); } c.restore();
      }
      if (h.t < h.fuse) { if ((W.t >> 3) & 1) sign(h.x, FLOOR_TOP - 26, '石頭'); return; }
      c.fillStyle = 'rgba(20,16,40,.3)'; c.beginPath(); c.ellipse(h.x, gy, 32, 8, 0, 0, TAU); c.fill();
      c.save(); c.globalAlpha = h.z > FLOOR_D ? clamp(1 - (h.z - FLOOR_D) / 90, 0, 1) : 1; c.translate(h.x, gy - 27 - h.y); marbleRock(c, 30, h.rot); c.restore(); return;
    }
    if (h.kind === 'float') {
      if (h.t < h.warn) { c.save(); c.strokeStyle = 'rgba(255,204,51,.7)'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -W.t * 2 * h.dir; c.beginPath(); c.moveTo(W.camX, gy); c.lineTo(W.camX + Wv, gy); c.stroke(); c.restore(); if ((W.t >> 3) & 1) sign(h.dir > 0 ? W.camX + 44 : W.camX + Wv - 44, gy - 30, '浮球'); return; }
      c.fillStyle = 'rgba(20,16,40,.26)'; c.beginPath(); c.ellipse(h.x, gy, 20 - h.y * 0.2, 5, 0, 0, TAU); c.fill();
      c.save(); c.translate(h.x, gy - 19 - h.y); c.rotate(h.rot); blob(c, 0, 0, 19, 19, h.col); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(0, 0, 18, 6, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(90,60,30,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 7, 18.5, 0, 0, TAU); c.moveTo(-18, 0); c.lineTo(18, 0); c.stroke(); blob(c, 0, -21, 4, 4, '#f4f1ea'); c.restore(); return;
    }
    // spout: a bubbling circle, then a column of water
    const k = clamp(h.t / h.fuse, 0, 1);
    c.save(); c.strokeStyle = k > 0.7 && (W.t >> 2) & 1 ? '#fff' : '#2f9be8'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.ellipse(h.x, gy, 36, 16, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(60,170,230,.45)'; c.beginPath(); c.ellipse(h.x, gy, 36 * k, 16 * k, 0, 0, TAU); c.fill();
    if (h.t >= h.fuse) { const u = (h.t - h.fuse) / 26, H = 190 * Math.sin(Math.min(1, u * 1.6 + 0.25) * Math.PI * 0.62) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1) + 6, w = 22 + Math.sin(h.t) * 2; c.globalAlpha = 0.9; const g = c.createLinearGradient(h.x - w, 0, h.x + w, 0); g.addColorStop(0, '#5fc4f0'); g.addColorStop(0.45, '#e8fbff'); g.addColorStop(1, '#3fa9e0'); c.fillStyle = g; c.beginPath(); c.moveTo(h.x - w, gy); c.quadraticCurveTo(h.x - w * 0.6, gy - H * 0.6, h.x - w * 1.1, gy - H); c.quadraticCurveTo(h.x, gy - H - 26, h.x + w * 1.1, gy - H); c.quadraticCurveTo(h.x + w * 0.6, gy - H * 0.6, h.x + w, gy); c.closePath(); c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#1f6fa8'; c.stroke(); c.fillStyle = '#fff'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(h.x - 26 + q * 10.5, gy - H - 4 + Math.sin(h.t * 0.6 + q) * 6, 6, 0, TAU); c.fill(); } }
    c.restore();
  };
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', part3LateDraw); else setTimeout(part3LateDraw, 0);

/* ------------------------------ stages 9–10 ------------------------------ */
STAGES.push({
  name: '第九關', title: '太魯閣峽谷', theme: 'gorge', music: 'gorge', bossMusic: 'boss2', bossLine: '山壁上的山羊王跳下來了！', part: 3,
  areas: [
    { to: 1200, waves: [['marten', 'marten'], ['marten', 'treefrog:L', 'monkey']], items: [['stick', 700, 100], ['milk', 1050, 50]] },
    { to: 2400, hazard: 'rockslide', waves: [['treefrog', 'marten', 'treefrog:L'], ['marten', 'marten:L', 'squirrel', 'treefrog']], items: [['stone', 1500, 60], ['juice', 2050, 120]] },
    { to: 3600, hazard: 'rockslide', waves: [['bear', 'marten:L', 'treefrog'], ['beetle', 'marten', 'treefrog:L', 'squirrel']], items: [['bbat', 2720, 110], ['chicken', 3250, 50]] },
    { to: 4800, boss: true, waves: [['serow', 'marten', 'treefrog:L']], items: [['chicken', 3800, 110], ['umbrella', 4050, 50], ['cracker', 4300, 120]], reinforce: ['marten', 'treefrog:L', 'marten'] }
  ]
}, {
  name: '第十關', title: '澎湖大風', theme: 'penghu', music: 'penghu', bossMusic: 'seaboss', bossLine: '好大的海龜爬上沙灘了！', part: 3,
  areas: [
    { to: 1200, waves: [['hermit', 'puffer'], ['hermit', 'puffer:L', 'crab']], items: [['slipper', 750, 60], ['juice', 1050, 120]] },
    { to: 2400, hazard: 'gust', waves: [['puffer', 'hermit', 'puffer:L'], ['hermit', 'egret', 'hermit:L', 'octopus']], items: [['umbrella', 1550, 110], ['milk', 2050, 50]] },
    { to: 3600, hazard: 'gust', waves: [['hermit', 'hermit:L', 'puffer', 'egret'], ['bear', 'puffer', 'crab:L', 'puffer']], items: [['rocket', 2750, 60], ['chicken', 3250, 110]] },
    { to: 4800, boss: true, waves: [['turtle', 'hermit', 'puffer:L']], items: [['chicken', 3800, 50], ['mango', 4000, 120], ['bbat', 4250, 80]], reinforce: ['puffer', 'hermit:L', 'puffer:L'] }
  ]
});
Object.assign(STORY, {
  intro8: [['leopard', '我回到山上了，可是太魯閣的路被石頭擋住了！'], ['hero', '我們去看看！哇，好高的山壁！'], ['marten', '嘿嘿！山羊王說，誰都不可以走這條路！'], ['buddy', '小心！地上出現線的時候，快往旁邊走，石頭要滾下來了！']],
  outro8: [['serow', '咩……你們好厲害。'], ['serow', '下過大雨，山上的石頭鬆鬆的。我怕大家受傷，才把路擋起來。'], ['hero', '原來你在保護大家！我們一起做一個牌子，寫「小心落石」吧！'], ['serow', '好！對了，海鷗說澎湖的海龜爺爺在生氣，你們去看看牠吧。']],
  intro9: [['hero', '澎湖到了！海好藍，風好大喔！'], ['hermit', '不可以過來！海龜爺爺說，人會亂丟垃圾！'], ['hero', '我們不會亂丟！'], ['buddy', '大風來的時候按住「防」，就不會被吹走！']],
  outro9: [['turtle', '唉……我把塑膠袋當成水母吃下去，肚子好痛。'], ['hero', '對不起……我們一起把沙灘撿乾淨！'], ['hermit', '我也來幫忙！'], ['turtle', '沙灘變乾淨了，謝謝你們！歡迎常常來看我。']]
});

/* ------------------------------ music ------------------------------ */
Object.assign(SONGS, {
  gorge: { bpm: 116, leadInst: 'soft', leadVol: 0.2,       // 太魯閣: wide and brave, echoes between the cliffs
    lead: ['D5 - . A4 D5 . E5 F5 E5 - . C5 A4 - . . C5 - . A4 C5 . D5 E5 D5 - - - . . . .',
           'F5 - . E5 D5 . C5 D5 A4 - . C5 D5 - . . G4 . A4 C5 D5 . C5 A4 D5 - - - . . . .'],
    bass: ['D3', 'C3', 'F2', 'D3', 'B2', 'F2', 'C3', 'D3'], bassPat: 'R..F..R.', bassVol: 0.15,
    drums: { tanggu: 'x.....x.', hat: '..x...x.', block: '....x...' }, drumVol: { tanggu: 0.45, hat: 0.35, block: 0.3 } },
  penghu: { bpm: 134, leadInst: 'pluck', leadVol: 0.12,    // 澎湖: sunny and bouncy
    lead: ['C5 . E5 G5 . E5 C5 . D5 . F5 A5 . F5 D5 . E5 . G5 C6 . G5 E5 . D5 E5 D5 C5 G4 - . .',
           'A4 . C5 F5 . C5 A4 . G4 . C5 E5 . C5 G4 . A4 B4 C5 D5 E5 . F5 D5 C5 - - - . . . .'],
    bass: ['C3', 'F2', 'C3', 'G2', 'F2', 'C3', 'G2', 'C3'], bassPat: 'R.FR.FR.',
    drums: { kick: 'x..x..x.', snare: '....x...', hat: '.xx.xx.x', block: 'x.x..x..' }, drumVol: { kick: 0.65, snare: 0.45, hat: 0.35, block: 0.3 } },
  seaboss: { bpm: 154, leadInst: 'pluck', leadVol: 0.12,   // 綠蠵龜爺爺: big rolling waves
    lead: ['E4 G4 A4 E4 . G4 A4 B4 A4 . G4 E4 D4 . E4 . E4 G4 A4 E4 . A4 B4 D5 B4 - - . A4 G4 E4 .',
           'E5 . D5 B4 D5 . B4 A4 B4 . A4 G4 A4 . G4 E4 D4 E4 G4 A4 B4 A4 G4 A4 E4 - - - . . B4 .'],
    bass: ['E2', 'E2', 'G2', 'A2', 'E2', 'D3', 'G2', 'E2'], bassPat: 'RRFRRRFO',
    drums: { kick: 'x.x.x.x.', snare: '..x...x.', tanggu: 'x..x....', hat: 'xxxxxxxx' }, drumVol: { kick: 0.7, snare: 0.55, tanggu: 0.6, hat: 0.3 } }
});
