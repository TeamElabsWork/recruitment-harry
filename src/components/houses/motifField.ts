import { gearOutline, type Pt } from "./crestGeometry";

/**
 * Point clouds for the four house motifs. Every particle has a target in
 * each motif; the shader morphs between them as the showcase scrolls.
 *
 *   0 constellation · 1 gears · 2 brush ribbons · 3 envelopes & lanterns
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MotifField {
  count: number;
  p0: Float32Array;
  /** gear positions relative to their gear centre */
  p1: Float32Array;
  /** gear centre xy, angular speed, z */
  gear: Float32Array;
  p2: Float32Array;
  p3: Float32Array;
  seed: Float32Array;
}

/** Sample n points evenly along a closed or open polyline. */
function sampleAlong(pts: Pt[], n: number, closed: boolean, rnd: () => number, jitter = 0): Pt[] {
  const segs: { a: Pt; b: Pt; len: number }[] = [];
  const last = closed ? pts.length : pts.length - 1;
  let total = 0;
  for (let i = 0; i < last; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len });
    total += len;
  }
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    let d = ((k + rnd() * 0.5) / n) * total;
    let s = segs[0];
    for (const seg of segs) {
      s = seg;
      if (d <= seg.len) break;
      d -= seg.len;
    }
    const t = s.len ? Math.min(1, d / s.len) : 0;
    out.push([
      s.a[0] + (s.b[0] - s.a[0]) * t + (rnd() - 0.5) * jitter,
      s.a[1] + (s.b[1] - s.a[1]) * t + (rnd() - 0.5) * jitter,
    ]);
  }
  return out;
}

export function buildMotifField(count: number): MotifField {
  const rnd = mulberry32(7);
  const p0 = new Float32Array(count * 3);
  const p1 = new Float32Array(count * 3);
  const gear = new Float32Array(count * 4);
  const p2 = new Float32Array(count * 3);
  const p3 = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) seed[i] = rnd();

  const W = 7.6;
  const H = 4.3;

  // ── 0: constellations ──────────────────────────────────────────
  {
    const clusters = 4;
    const nodes: { p: Pt; z: number; c: number }[] = [];
    for (let c = 0; c < clusters; c++) {
      const cx = -W * 0.8 + (c / (clusters - 1)) * W * 1.6 + (rnd() - 0.5) * 1.2;
      const cy = (rnd() - 0.5) * H * 1.1;
      const z = -1.5 - rnd() * 4;
      const k = 5 + Math.floor(rnd() * 3);
      for (let j = 0; j < k; j++) nodes.push({ p: [cx + (rnd() - 0.5) * 3.4, cy + (rnd() - 0.5) * 2.6], z, c });
    }
    const edges: [number, number][] = [];
    for (let i = 0; i < nodes.length; i++) {
      let best = -1;
      let bd = Infinity;
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[j].c !== nodes[i].c) continue;
        const d = Math.hypot(nodes[j].p[0] - nodes[i].p[0], nodes[j].p[1] - nodes[i].p[1]);
        if (d < bd) {
          bd = d;
          best = j;
        }
      }
      if (best >= 0) edges.push([i, best]);
    }
    const nodeShare = Math.floor(count * 0.3);
    const dustShare = Math.floor(count * 0.2);
    for (let i = 0; i < count; i++) {
      let x: number, y: number, z: number;
      if (i < nodeShare) {
        const n = nodes[i % nodes.length];
        const r = Math.pow(rnd(), 3) * 0.12;
        const a = rnd() * Math.PI * 2;
        x = n.p[0] + Math.cos(a) * r;
        y = n.p[1] + Math.sin(a) * r;
        z = n.z;
      } else if (i < nodeShare + dustShare) {
        x = (rnd() - 0.5) * W * 2.2;
        y = (rnd() - 0.5) * H * 2.2;
        z = -2 - rnd() * 6;
      } else {
        const [a, b] = edges[i % edges.length];
        const t = rnd();
        x = nodes[a].p[0] + (nodes[b].p[0] - nodes[a].p[0]) * t;
        y = nodes[a].p[1] + (nodes[b].p[1] - nodes[a].p[1]) * t;
        z = nodes[a].z;
      }
      p0.set([x, y, z], i * 3);
    }
  }

  // ── 1: interlocking gears ──────────────────────────────────────
  {
    const defs = [
      { x: -5.2, y: 2.1, r: 1.5, t: 14, z: -3.5 },
      { x: -3.0, y: 0.1, r: 1.0, t: 10, z: -3.5 },
      { x: 4.6, y: -1.6, r: 2.0, t: 18, z: -4.5 },
      { x: 6.4, y: 2.4, r: 1.1, t: 11, z: -3.0 },
      { x: -5.6, y: -2.8, r: 1.2, t: 12, z: -5.0 },
      { x: 1.2, y: 3.3, r: 0.8, t: 9, z: -5.5 },
    ];
    const weights = defs.map((d) => d.r);
    const wsum = weights.reduce((a, b) => a + b, 0);
    let cursor = 0;
    defs.forEach((d, gi) => {
      const n = gi === defs.length - 1 ? count - cursor : Math.floor((count * weights[gi]) / wsum);
      const outline = gearOutline(0, 0, d.r * 0.82, d.r, d.t);
      const rim = Math.floor(n * 0.62);
      const pts = [
        ...sampleAlong(outline, rim, true, rnd, 0.02),
        ...sampleAlong(
          Array.from({ length: 40 }, (_, k) => [Math.cos((k / 40) * Math.PI * 2) * d.r * 0.3, Math.sin((k / 40) * Math.PI * 2) * d.r * 0.3] as Pt),
          Math.floor(n * 0.18),
          true,
          rnd,
          0.02,
        ),
      ];
      // spokes
      while (pts.length < n) {
        const s = Math.floor(rnd() * 4);
        const a = (s / 4) * Math.PI * 2;
        const t = 0.3 + rnd() * 0.5;
        pts.push([Math.cos(a) * d.r * t, Math.sin(a) * d.r * t]);
      }
      const spin = ((gi % 2 === 0 ? 1 : -1) * 0.22) / d.r;
      for (let k = 0; k < n; k++) {
        const i = cursor + k;
        p1.set([pts[k][0], pts[k][1], (rnd() - 0.5) * 0.05], i * 3);
        gear.set([d.x, d.y, spin, d.z], i * 4);
      }
      cursor += n;
    });
  }

  // ── 2: brush ribbons ───────────────────────────────────────────
  {
    const ribbons = 5;
    for (let i = 0; i < count; i++) {
      const r = i % ribbons;
      const t = rnd();
      const yBase = -H * 0.75 + (r / (ribbons - 1)) * H * 1.5;
      const phase = r * 1.7;
      const x = -W * 1.1 + t * W * 2.2;
      const y = yBase + Math.sin(t * 5.2 + phase) * 0.9 + Math.sin(t * 11 + phase * 2) * 0.18;
      const width = 0.08 + 0.32 * Math.pow(Math.sin(Math.PI * t), 0.6);
      const across = (rnd() - 0.5) * width;
      // bristle streaks: quantise across-offset into strands
      const strand = Math.round(across * 22) / 22;
      p2.set([x, y + strand, -1.8 - r * 0.9 + (rnd() - 0.5) * 0.2], i * 3);
    }
  }

  // ── 3: envelopes and lanterns ─────────────────────────────────
  {
    const envs: { x: number; y: number; z: number; rot: number; s: number }[] = [];
    for (let e = 0; e < 14; e++) {
      envs.push({
        x: (rnd() - 0.5) * W * 2,
        y: (rnd() - 0.5) * H * 1.9,
        z: -1.5 - rnd() * 5,
        rot: (rnd() - 0.5) * 0.9,
        s: 0.35 + rnd() * 0.35,
      });
    }
    const lanterns: { x: number; y: number; z: number }[] = [];
    for (let l = 0; l < 9; l++) lanterns.push({ x: (rnd() - 0.5) * W * 2, y: (rnd() - 0.5) * H * 1.8, z: -2 - rnd() * 5 });
    const envShare = Math.floor(count * 0.7);
    const shape: Pt[] = [
      [-1, -0.62],
      [1, -0.62],
      [1, 0.62],
      [-1, 0.62],
    ];
    const flap: Pt[] = [
      [-1, 0.62],
      [0, -0.1],
      [1, 0.62],
    ];
    const per = Math.max(1, Math.floor(envShare / envs.length));
    for (let i = 0; i < count; i++) {
      let x: number, y: number, z: number;
      if (i < envShare) {
        const e = envs[Math.min(envs.length - 1, Math.floor(i / per))];
        const onFlap = rnd() < 0.32;
        const [pt] = onFlap ? sampleAlong(flap, 1, false, rnd) : sampleAlong(shape, 1, true, rnd);
        const lx = pt[0] * e.s;
        const ly = pt[1] * e.s;
        x = e.x + lx * Math.cos(e.rot) - ly * Math.sin(e.rot);
        y = e.y + lx * Math.sin(e.rot) + ly * Math.cos(e.rot);
        z = e.z;
      } else {
        const l = lanterns[i % lanterns.length];
        const r = Math.pow(rnd(), 2.2) * 0.35;
        const a = rnd() * Math.PI * 2;
        x = l.x + Math.cos(a) * r;
        y = l.y + Math.sin(a) * r * 1.3;
        z = l.z;
      }
      p3.set([x, y, z], i * 3);
    }
  }

  return { count, p0, p1, gear, p2, p3, seed };
}
