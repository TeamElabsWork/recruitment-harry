import type { Hand } from "./script";

/**
 * The ink layer of the diary page.
 *
 * A line is typeset once in a script face into an offscreen "glyph" canvas.
 * An invisible nib then travels through it letter by letter: it rises and
 * falls through each letter the way a pen does in cursive and stamps a soft
 * brush into a "reveal" mask, so ink only exists where the nib has been.
 * The nib also leaves a fading "wet" trail and a slowly accumulating
 * "density" map (ink pools where the pen slows).
 *
 * The composite canvas packs three channels for the page shader:
 *   R = revealed ink, G = wet ink, B = ink density.
 */

interface HandStyle {
  size: number; // em size as a fraction of page width
  min: number;
  max: number;
  speed: number; // letters per second
  lineH: number;
  margin: number; // side margin, fraction of page width
  slope: number; // baseline drift per px
  lean: number; // per-word rotation range (radians)
}

const HANDS: Record<Hand, HandStyle> = {
  visitor: { size: 0.082, min: 24, max: 46, speed: 12.5, lineH: 1.32, margin: 0.12, slope: -0.018, lean: 0.035 },
  elder: { size: 0.094, min: 27, max: 52, speed: 8.6, lineH: 1.24, margin: 0.11, slope: 0.006, lean: 0.02 },
};

interface Seg {
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  base: number;
  /** pen up: travel without ink */
  lift: boolean;
  k: number; // up/down strokes inside the letter
  amp: number;
  phase: number;
}

export interface NibState {
  x: number; // css px, page space
  y: number;
  lift: number; // 0 on paper, 1 lifted
  active: boolean;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function ctx2d(c: HTMLCanvasElement) {
  const x = c.getContext("2d", { willReadFrequently: false });
  if (!x) throw new Error("2d context unavailable");
  return x;
}

export class InkLayer {
  readonly canvas: HTMLCanvasElement;
  private octx: CanvasRenderingContext2D;
  private glyphs: HTMLCanvasElement;
  private gctx: CanvasRenderingContext2D;
  private reveal: HTMLCanvasElement;
  private rctx: CanvasRenderingContext2D;
  private wet: HTMLCanvasElement;
  private wctx: CanvasRenderingContext2D;
  private dens: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  private tmp: HTMLCanvasElement;
  private tctx: CanvasRenderingContext2D;
  private brush: HTMLCanvasElement;

  /** css px */
  cssW = 1;
  cssH = 1;
  private dpr = 1;
  private segs: Seg[] = [];
  private R = 10; // brush radius, device px
  private t = 0;
  total = 0;
  writing = false;
  dirty = true;
  /** centre of the written block, page uv */
  center = { x: 0.5, y: 0.4 };
  /** writing speed multiplier for the current line */
  private speedMul = 1;
  nib: NibState = { x: 0, y: 0, lift: 1, active: false };
  private wetLeft = 0;

  constructor() {
    this.canvas = makeCanvas(2, 2);
    this.octx = ctx2d(this.canvas);
    this.glyphs = makeCanvas(2, 2);
    this.gctx = ctx2d(this.glyphs);
    this.reveal = makeCanvas(2, 2);
    this.rctx = ctx2d(this.reveal);
    this.wet = makeCanvas(2, 2);
    this.wctx = ctx2d(this.wet);
    this.dens = makeCanvas(2, 2);
    this.dctx = ctx2d(this.dens);
    this.tmp = makeCanvas(2, 2);
    this.tctx = ctx2d(this.tmp);

    // A soft, slightly elliptical brush: the reveal front reads as wet and feathered.
    this.brush = makeCanvas(64, 64);
    const b = ctx2d(this.brush);
    const g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.95)");
    g.addColorStop(0.8, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    b.fillStyle = g;
    b.fillRect(0, 0, 64, 64);
  }

  get width() {
    return this.canvas.width;
  }
  get height() {
    return this.canvas.height;
  }

  resize(cssW: number, cssH: number, dpr: number) {
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
    const w = Math.max(2, Math.round(cssW * dpr));
    const h = Math.max(2, Math.round(cssH * dpr));
    for (const c of [this.canvas, this.glyphs, this.reveal, this.wet, this.dens, this.tmp]) {
      c.width = w;
      c.height = h;
    }
    this.clear();
  }

  clear() {
    const { width: w, height: h } = this.canvas;
    for (const x of [this.gctx, this.rctx, this.wctx, this.dctx, this.tctx]) x.clearRect(0, 0, w, h);
    this.octx.globalCompositeOperation = "source-over";
    this.octx.fillStyle = "#000";
    this.octx.fillRect(0, 0, w, h);
    this.segs = [];
    this.total = 0;
    this.t = 0;
    this.writing = false;
    this.nib.active = false;
    this.wetLeft = 0;
    this.dirty = true;
  }

  /**
   * Typeset `text` in `hand` and prepare the nib's journey. `seed` keeps the
   * wobble stable for a given line.
   */
  layout(text: string, hand: Hand, family: string, seed: number, speedMul = 1) {
    this.clear();
    const st = HANDS[hand];
    const rand = rng(seed);
    const dpr = this.dpr;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const S = Math.min(st.max, Math.max(st.min, this.cssW * st.size)) * dpr;
    const g = this.gctx;
    g.font = `${S}px ${family}`;
    g.textBaseline = "alphabetic";
    const maxW = W * (1 - st.margin * 2);

    // Word wrap.
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[][] = [];
    let cur: string[] = [];
    for (const w of words) {
      const trial = [...cur, w].join(" ");
      if (cur.length && g.measureText(trial).width > maxW) {
        lines.push(cur);
        cur = [w];
      } else cur.push(w);
    }
    if (cur.length) lines.push(cur);

    const LH = S * st.lineH;
    const blockH = (lines.length - 1) * LH + S;
    // Writing region: the upper two thirds of the page (the input lives below).
    const regionMid = H * 0.4;
    let base = regionMid - blockH / 2 + S * 0.78;
    const space = g.measureText(" ").width;
    const avgW = g.measureText("abcdefghijklmnopqrstuvwxyz").width / 26;

    const segs: Seg[] = [];
    let t = 0.08;
    let minX = Infinity;
    let maxX = -Infinity;
    const speed = st.speed * speedMul;

    // Lines are not centred like type: the block sits mid-page, each line starts
    // at the same margin, give or take the drift of a hand.
    const blockW = Math.max(...lines.map((l) => g.measureText(l.join(" ")).width));
    const left = (W - blockW) / 2;
    lines.forEach((lineWords, li) => {
      const indent = left + (rand() - 0.5) * S * 0.35 + (li > 0 ? S * 0.15 : 0);
      let x = Math.max(W * st.margin * 0.6, indent);
      lineWords.forEach((word, wi) => {
        const dy = (rand() - 0.5) * S * 0.07 + (x - W / 2) * st.slope;
        const rot = (rand() - 0.5) * st.lean;
        const wb = base + dy;
        // Ink the word.
        g.save();
        g.translate(x, wb);
        g.rotate(rot);
        g.fillStyle = "#fff";
        g.fillText(word, 0, 0);
        g.restore();

        // A pen lift before each word (and a longer one at a new line).
        const first = li === 0 && wi === 0;
        if (!first) {
          const travel = wi === 0 ? 0.32 + rand() * 0.12 : 0.1 + rand() * 0.1;
          segs.push({ t0: t, t1: t + travel, x0: x - S * 0.25, x1: x - S * 0.25, base: wb, lift: true, k: 0, amp: 0, phase: 0 });
          t += travel;
        }
        const chars = Array.from(word);
        let prevW = 0;
        chars.forEach((ch, ci) => {
          const w2 = g.measureText(word.slice(0, ci + 1)).width;
          const cw = Math.max(S * 0.12, w2 - prevW);
          const xa = x + prevW - (ci === 0 ? S * 0.32 : 0);
          const xb = x + w2 + (ci === chars.length - 1 ? S * 0.3 : 0);
          const tall = /[A-Zbdfhklt]/.test(ch);
          const deep = /[gjpqyfz]/.test(ch);
          const punct = /[.,!?;:'"]/.test(ch);
          const k = Math.max(1, Math.round((xb - xa) / (S * 0.34)));
          // Letters take time in proportion to their width; capitals linger.
          let dur = Math.pow(cw / avgW, 0.75) / speed;
          if (/[A-Z]/.test(ch)) dur *= 1.6;
          if (punct) dur *= 0.7;
          dur *= 0.85 + rand() * 0.3;
          const amp = S * (tall ? 0.58 : 0.46) + (deep ? S * 0.12 : 0);
          const mid = wb - S * (tall ? 0.3 : 0.2) + (deep ? S * 0.1 : 0);
          segs.push({ t0: t, t1: t + dur, x0: xa, x1: xb, base: mid, lift: false, k, amp, phase: rand() * Math.PI });
          t += dur;
          prevW = w2;
          minX = Math.min(minX, xa);
          maxX = Math.max(maxX, xb);
        });
        x += g.measureText(word).width + space * (0.9 + rand() * 0.35);
      });
      base += LH;
    });

    // A fleck or two of spatter where the nib caught the paper.
    const flecks = Math.floor(rand() * 3);
    for (let i = 0; i < flecks; i++) {
      const fx = minX + rand() * (maxX - minX);
      const fy = regionMid + (rand() - 0.5) * blockH * 1.2;
      g.beginPath();
      g.arc(fx, fy, (0.6 + rand() * 1.3) * dpr, 0, Math.PI * 2);
      g.fillStyle = "#fff";
      g.fill();
    }

    this.segs = segs;
    this.total = t + 0.05;
    this.t = 0;
    this.writing = true;
    this.speedMul = speedMul;
    this.R = S * 0.27;
    this.center = { x: (minX + maxX) / 2 / W, y: regionMid / H };
    this.nib.active = true;
    this.dirty = true;
  }

  /** Nib position at time t (device px). */
  private at(t: number): { x: number; y: number; lift: boolean } {
    const segs = this.segs;
    if (!segs.length) return { x: 0, y: 0, lift: true };
    // segments are few (< 80); a linear scan from a cached index is plenty
    let s = segs[segs.length - 1];
    for (let i = 0; i < segs.length; i++) {
      if (t < segs[i].t1) {
        s = segs[i];
        break;
      }
    }
    const u = Math.min(1, Math.max(0, (t - s.t0) / (s.t1 - s.t0)));
    if (s.lift) {
      // glide to the start of the next letter, off the paper
      const next = segs[segs.indexOf(s) + 1];
      const prev = segs[segs.indexOf(s) - 1];
      const fx = prev ? prev.x1 : s.x0;
      const fy = prev ? prev.base : s.base;
      const tx = next ? next.x0 : s.x1;
      const ty = next ? next.base : s.base;
      const e = u * u * (3 - 2 * u);
      return { x: fx + (tx - fx) * e, y: fy + (ty - fy) * e - Math.sin(u * Math.PI) * this.R * 1.2, lift: true };
    }
    // ease within a letter: pens slow into turns
    const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
    return {
      x: s.x0 + (s.x1 - s.x0) * e,
      y: s.base + Math.sin(e * Math.PI * 2 * s.k + s.phase) * s.amp,
      lift: false,
    };
  }

  /** Advance the nib by dt seconds. Returns true while still writing. */
  advance(dt: number): boolean {
    if (!this.writing) {
      this.decay(dt);
      return false;
    }
    const t0 = this.t;
    const t1 = Math.min(this.total, t0 + dt);
    const R = this.R;
    const step = 1 / 300;
    for (let t = t0; t <= t1; t += step) {
      const p = this.at(t);
      if (p.lift) continue;
      // brush squashed along the nib's broad edge
      this.rctx.drawImage(this.brush, p.x - R, p.y - R * 0.9, R * 2, R * 1.8);
      this.wctx.drawImage(this.brush, p.x - R * 0.8, p.y - R * 0.8, R * 1.6, R * 1.6);
      this.dctx.globalAlpha = 0.05;
      this.dctx.drawImage(this.brush, p.x - R * 0.7, p.y - R * 0.7, R * 1.4, R * 1.4);
      this.dctx.globalAlpha = 1;
    }
    this.t = t1;
    const p = this.at(t1);
    const lift = p.lift ? 1 : 0;
    this.nib.x = p.x / this.dpr;
    this.nib.y = p.y / this.dpr;
    this.nib.lift += (lift - this.nib.lift) * Math.min(1, dt * 14);
    this.decay(dt);
    if (t1 >= this.total) {
      this.writing = false;
      this.nib.active = false;
      this.wetLeft = 2.2;
    }
    this.compose();
    return this.writing;
  }

  /** Fresh ink dries: the wet trail fades out. */
  private decay(dt: number) {
    if (!this.writing && this.wetLeft <= 0) return;
    if (!this.writing) this.wetLeft -= dt;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.wctx.globalCompositeOperation = "destination-out";
    this.wctx.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt / (0.55 / Math.max(0.6, this.speedMul)))).toFixed(4)})`;
    this.wctx.fillRect(0, 0, w, h);
    this.wctx.globalCompositeOperation = "source-over";
    if (!this.writing) this.compose();
  }

  /** Reveal the whole line at once (reduced motion, or skipping). */
  finish() {
    if (!this.segs.length) return;
    const { width: w, height: h } = this.canvas;
    this.rctx.fillStyle = "#fff";
    this.rctx.fillRect(0, 0, w, h);
    this.dctx.globalAlpha = 0.5;
    this.dctx.fillStyle = "#fff";
    this.dctx.fillRect(0, 0, w, h);
    this.dctx.globalAlpha = 1;
    this.t = this.total;
    this.writing = false;
    this.nib.active = false;
    this.compose();
  }

  private layer(src: HTMLCanvasElement, color: string) {
    const t = this.tctx;
    const { width: w, height: h } = this.canvas;
    t.globalCompositeOperation = "copy";
    t.drawImage(src, 0, 0);
    t.globalCompositeOperation = "source-in";
    t.drawImage(this.glyphs, 0, 0);
    t.fillStyle = color;
    t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = "source-over";
    this.octx.globalCompositeOperation = "lighter";
    this.octx.drawImage(this.tmp, 0, 0);
  }

  private compose() {
    const { width: w, height: h } = this.canvas;
    const o = this.octx;
    o.globalCompositeOperation = "source-over";
    o.fillStyle = "#000";
    o.fillRect(0, 0, w, h);
    this.layer(this.reveal, "#ff0000");
    this.layer(this.wet, "#00ff00");
    this.layer(this.dens, "#0000ff");
    o.globalCompositeOperation = "source-over";
    this.dirty = true;
  }

  /**
   * Visible ink for the no-WebGL fallback: revealed glyphs in a flat ink colour.
   */
  paintDisplay(target: CanvasRenderingContext2D, color: string) {
    const t = this.tctx;
    const { width: w, height: h } = this.canvas;
    t.globalCompositeOperation = "copy";
    t.drawImage(this.reveal, 0, 0);
    t.globalCompositeOperation = "source-in";
    t.drawImage(this.glyphs, 0, 0);
    t.fillStyle = color;
    t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = "source-over";
    target.clearRect(0, 0, w, h);
    target.drawImage(this.tmp, 0, 0);
  }

  /**
   * Points on the inked letters (css px, page space), for the sinking
   * particles. Taken from the nib's own path, so nothing is read back from
   * the GPU.
   */
  sample(n: number): { x: number; y: number }[] {
    const inked = this.segs.filter((s) => !s.lift);
    const out: { x: number; y: number }[] = [];
    if (!inked.length) return out;
    for (let i = 0; i < n; i++) {
      const s = inked[Math.floor(Math.random() * inked.length)];
      const p = this.at(s.t0 + Math.random() * (s.t1 - s.t0));
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * this.R * 0.6;
      out.push({ x: (p.x + Math.cos(a) * r) / this.dpr, y: (p.y + Math.sin(a) * r) / this.dpr });
    }
    return out;
  }
}
