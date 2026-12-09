export const MAP = { w: 240, h: 160 };

export class Terrain {
  constructor(def = {}) {
    this.hills = def.hills || [];
    this.river = def.river || null;      // { z, amp, f, w, fords: [x…], bridges: [x…] }
    this.forests = def.forests || [];    // [{ x, z, r }]
  }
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

}
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
