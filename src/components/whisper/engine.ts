import { InkLayer } from "./ink";
import { Fx } from "./fx";
import { PaperGL, type BookLayout, type Rect } from "./paperGL";
import type { DiaryLine, Hand } from "./script";

type Phase = "idle" | "write" | "hold" | "soak" | "dissolve" | "gap" | "rest";

export interface EngineOptions {
  stage: HTMLElement;
  gl: HTMLCanvasElement;
  fx: HTMLCanvasElement;
  /** fallback ink display (no WebGL) */
  ink2d: HTMLCanvasElement;
  quill: HTMLElement;
  glow: HTMLElement | null;
  /** etched rune circle: brightens as the page drinks */
  runes: HTMLElement | null;
  fonts: Record<Hand, string>;
  webgl: boolean;
  lite: boolean;
  /** fewer particles (phones) */
  sparse: boolean;
  /** draw once, no animation */
  still: boolean;
  onLine?: (line: DiaryLine) => void;
  onRest?: (line: DiaryLine) => void;
}

const INK: Record<Hand, { dry: [number, number, number]; wet: [number, number, number] }> = {
  // iron-gall: blue-black when wet, settling to a cold near-black
  visitor: { dry: [0.08, 0.075, 0.1], wet: [0.015, 0.02, 0.07] },
  // the diary's own ink: old oxblood, almost black when fresh
  elder: { dry: [0.2, 0.055, 0.04], wet: [0.07, 0.01, 0.012] },
};

const DPR_CAP = 1.5;
const FX_MARGIN = 60;

export function computeLayout(w: number, h: number): BookLayout {
  const spread = w / h > 1.05;
  if (spread) {
    const cover: Rect = [w * 0.035, h * 0.045, w * 0.965, h * 0.94];
    const m = Math.min(w, h) * 0.035;
    const mid = w / 2;
    return {
      w,
      h,
      spread,
      cover,
      pageL: [cover[0] + m, cover[1] + m * 0.7, mid - 2, cover[3] - m * 0.9],
      pageR: [mid + 2, cover[1] + m * 0.7, cover[2] - m, cover[3] - m * 0.9],
    };
  }
  const cover: Rect = [w * 0.04, h * 0.03, w * 0.96, h * 0.955];
  const m = Math.min(w, h) * 0.045;
  return { w, h, spread, cover, pageL: null, pageR: [cover[0] + m * 1.5, cover[1] + m * 0.6, cover[2] - m * 0.8, cover[3] - m * 0.8] };
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

export class DiaryEngine {
  private ink = new InkLayer();
  private gl: PaperGL | null = null;
  private fx: Fx | null = null;
  private layout: BookLayout | null = null;
  private dpr = 1;
  private ro: ResizeObserver;
  private raf = 0;
  private last = 0;
  private time = 0;
  private active = false;

  private queue: DiaryLine[] = [];
  private line: DiaryLine | null = null;
  private phase: Phase = "idle";
  private pt = 0; // time in phase
  private seed = 7;

  // shader state
  private soak = 0;
  private bleed = 0.3;
  private dissolve = -1;
  private ghost = 0;
  private ripple: [number, number, number, number] = [0, 0, -1, 0];
  private inkHand: Hand = "elder";
  private flicker = 1;
  private quillA = 0;
  private hasInk = false;
  private fallbackPaper: CanvasRenderingContext2D | null = null;
  private ink2d: CanvasRenderingContext2D | null = null;
  private dt = 1 / 60;

  /** Build the engine; resolves once the shaders are ready (or the fallback is). */
  static async create(o: EngineOptions) {
    let gl: PaperGL | null = null;
    if (o.webgl && !o.lite) {
      try {
        gl = await PaperGL.create(o.gl);
      } catch {
        gl = null;
      }
    }
    return new DiaryEngine(o, gl);
  }

  private constructor(
    private o: EngineOptions,
    gl: PaperGL | null,
  ) {
    this.gl = gl;
    if (!this.gl) {
      let ctx = o.gl.getContext("2d");
      if (!ctx) {
        // the canvas is already bound to a failed WebGL context: swap in a fresh one
        const fresh = o.gl.cloneNode() as HTMLCanvasElement;
        o.gl.replaceWith(fresh);
        o.gl = fresh;
        ctx = fresh.getContext("2d");
      }
      this.fallbackPaper = ctx;
      this.ink2d = o.ink2d.getContext("2d");
      o.ink2d.style.display = "block";
    }
    if (!o.still) this.fx = new Fx(o.fx, o.lite || o.sparse || !this.gl);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.stage);
    this.resize();
  }

  private resize() {
    const r = this.o.stage.getBoundingClientRect();
    const w = Math.max(10, Math.round(r.width));
    const h = Math.max(10, Math.round(r.height));
    if (this.layout && this.layout.w === w && this.layout.h === h) return;
    this.dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
    const L = computeLayout(w, h);
    this.layout = L;
    const pr = L.pageR;
    const pw = pr[2] - pr[0];
    const ph = pr[3] - pr[1];
    this.ink.resize(pw, ph, this.dpr);
    if (this.gl) this.gl.resize(L, this.dpr);
    else this.paint2dPaper(L);
    const ic = this.o.ink2d;
    ic.width = this.ink.width;
    ic.height = this.ink.height;
    Object.assign(ic.style, { left: `${pr[0]}px`, top: `${pr[1]}px`, width: `${pw}px`, height: `${ph}px` });
    this.fx?.resize(w, h, FX_MARGIN, this.dpr);
    // overlays (input, captions, runes) position themselves from these
    const st = this.o.stage.style;
    const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
    st.setProperty("--pr-l", pct(pr[0], w));
    st.setProperty("--pr-r", pct(w - pr[2], w));
    st.setProperty("--pr-t", pct(pr[1], h));
    st.setProperty("--pr-b", pct(h - pr[3], h));
    if (L.pageL) {
      st.setProperty("--pl-l", pct(L.pageL[0], w));
      st.setProperty("--pl-r", pct(w - L.pageL[2], w));
    }
    // a line in progress is re-set at the new size
    if (this.line && this.phase !== "gap" && this.phase !== "idle") {
      this.startLine(this.line, this.phase === "write" ? 1 : 99);
      if (this.phase !== "write") this.ink.finish();
    }
    this.draw();
  }

  /** Paper for browsers without WebGL: gradients and a noise tile. */
  private paint2dPaper(L: BookLayout) {
    const c = this.fallbackPaper;
    if (!c) return;
    const cv = this.o.gl;
    cv.width = Math.round(L.w * this.dpr);
    cv.height = Math.round(L.h * this.dpr);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const t = tile.getContext("2d");
    if (t) {
      const img = t.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 18;
      }
      t.putImageData(img, 0, 0);
    }
    const [x0, y0, x1, y1] = L.cover;
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.filter = "blur(18px)";
    c.fillRect(x0 + 10, y0 + 18, x1 - x0, y1 - y0);
    c.filter = "none";
    c.fillStyle = "#2a120e";
    c.beginPath();
    c.roundRect(x0, y0, x1 - x0, y1 - y0, 12);
    c.fill();
    const pat = c.createPattern(tile, "repeat");
    for (const r of [L.pageL, L.pageR]) {
      if (!r) continue;
      const g = c.createLinearGradient(r[0], 0, r[2], 0);
      const left = r === L.pageL;
      g.addColorStop(0, left ? "#a48c66" : "#6f5a40");
      g.addColorStop(left ? 0.75 : 0.25, "#cdbb94");
      g.addColorStop(1, left ? "#6f5a40" : "#b39d76");
      c.fillStyle = g;
      c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
      if (pat) {
        c.fillStyle = pat;
        c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
      }
      const v = c.createRadialGradient((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 10, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) * 0.8);
      v.addColorStop(0.6, "rgba(60,35,15,0)");
      v.addColorStop(1, "rgba(60,35,15,0.45)");
      c.fillStyle = v;
      c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    }
  }

  setActive(on: boolean) {
    if (this.o.still) {
      this.draw();
      return;
    }
    if (on === this.active) return;
    this.active = on;
    if (on) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else cancelAnimationFrame(this.raf);
  }

  /** Queue lines after whatever is being written. */
  play(lines: DiaryLine[]) {
    this.queue.push(...lines);
    if (this.phase === "idle") this.next();
  }

  /** Replace the queue; the current line hurries to vanish first. */
  interrupt(lines: DiaryLine[]) {
    this.queue = [...lines];
    switch (this.phase) {
      case "idle":
      case "gap":
        this.next();
        break;
      case "write":
        this.ink.finish();
        this.go("soak");
        break;
      case "hold":
      case "rest":
        this.go("soak");
        break;
      default:
        // already sinking: it will move on by itself
        break;
    }
  }

  private go(p: Phase) {
    this.phase = p;
    this.pt = 0;
  }

  private startLine(line: DiaryLine, speed = 1) {
    this.line = line;
    this.inkHand = line.hand;
    this.soak = 0;
    this.bleed = 0.3;
    this.dissolve = -1;
    this.ghost = 0;
    this.ink.layout(line.text, line.hand, this.o.fonts[line.hand], this.seed + line.text.length * 31, (line.speed ?? 1) * speed);
    this.hasInk = true;
  }

  private next() {
    const line = this.queue.shift();
    if (!line) {
      this.line = null;
      this.go("idle");
      return;
    }
    this.seed++;
    this.startLine(line);
    this.go("write");
    this.o.onLine?.(line);
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.dt = dt;
    this.step(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  private step(dt: number) {
    this.time += dt;
    this.pt += dt;
    const line = this.line;
    switch (this.phase) {
      case "write":
        if (!this.ink.advance(dt)) this.go("hold");
        break;
      case "hold": {
        this.ink.advance(dt);
        // dry ink keeps feathering, very slowly, into the fibres
        this.bleed = Math.min(0.55, this.bleed + dt * 0.08);
        const hold = line?.hold ?? 1.4;
        if (line?.vanish === false) {
          this.go("rest");
          this.o.onRest?.(line);
        } else if (this.pt > hold) this.go("soak");
        break;
      }
      case "rest":
        this.ink.advance(dt);
        this.bleed = Math.min(0.6, this.bleed + dt * 0.03);
        break;
      case "soak": {
        // the ink darkens, swells, and the page begins to drink
        const D = 0.8;
        this.soak = smooth(this.pt / D);
        this.bleed = Math.max(this.bleed, 0.3 + this.soak * 0.9);
        this.ink.advance(dt);
        if (this.pt >= D) this.beginDissolve();
        break;
      }
      case "dissolve": {
        const D = 1.9;
        const k = this.pt / D;
        this.dissolve = -0.1 + Math.pow(k, 0.85) * 1.75;
        this.ripple[2] = this.pt;
        this.ghost = Math.min(1, this.pt * 3) * (1 - smooth((this.pt - 1.2) / 1.6));
        if (this.pt >= D) this.go("gap");
        break;
      }
      case "gap": {
        this.ripple[2] += dt;
        this.ghost = Math.max(0, this.ghost - dt * 0.8);
        if (this.pt >= 0.55) {
          this.ink.clear();
          this.hasInk = false;
          this.ghost = 0;
          this.ripple[3] = 0;
          this.next();
        }
        break;
      }
      default:
        break;
    }

    // candle flicker: a few incommensurate wobbles and a rare gutter
    const t = this.time;
    const target = 1 + Math.sin(t * 7.1) * 0.035 + Math.sin(t * 12.7 + 1.3) * 0.03 + Math.sin(t * 2.3) * 0.04 + (Math.random() - 0.5) * 0.05;
    this.flicker += (target - this.flicker) * Math.min(1, dt * 10);
  }

  private beginDissolve() {
    const L = this.layout;
    if (!L) return;
    const pr = L.pageR;
    const pw = pr[2] - pr[0];
    const ph = pr[3] - pr[1];
    const cx = pr[0] + this.ink.center.x * pw;
    const cy = pr[1] + this.ink.center.y * ph;
    this.ripple = [cx, cy, 0, 1];
    if (this.fx) {
      const n = this.o.lite || this.o.sparse ? 140 : 340;
      const pts = this.ink.sample(n).map((p) => ({ x: p.x + pr[0], y: p.y + pr[1] }));
      this.fx.sink(pts, cx, cy, pw * 0.5);
    }
    this.go("dissolve");
  }

  private lightPos() {
    const L = this.layout!;
    const sway = Math.sin(this.time * 1.7) * 6 + Math.sin(this.time * 4.3) * 2;
    return L.spread ? { x: L.w * 0.3 + sway, y: L.h * 0.08 } : { x: L.w * 0.25 + sway, y: L.h * 0.06 };
  }

  private draw() {
    const L = this.layout;
    if (!L) return;
    const lp = this.lightPos();
    const inten = 1.0 * this.flicker;
    const hand = INK[this.inkHand];
    const pr = L.pageR;
    if (this.gl) {
      if (this.ink.dirty) {
        this.gl.uploadInk(this.ink.canvas);
        this.ink.dirty = false;
      }
      this.gl.render(
        {
          time: this.time,
          light: [lp.x, lp.y, this.o.still ? 1 : inten],
          ripple: this.ripple,
          soak: this.soak,
          bleed: this.bleed,
          dissolve: this.hasInk ? this.dissolve : 9,
          ghost: this.ghost,
          inkDry: hand.dry,
          inkWet: hand.wet,
          center: [this.ink.center.x, this.ink.center.y],
        },
        this.ink.width,
        this.ink.height,
      );
    } else if (this.ink2d) {
      const col = this.inkHand === "elder" ? "#3a120c" : "#14121c";
      this.ink.paintDisplay(this.ink2d, col);
      const s = this.o.ink2d.style;
      const gone = this.phase === "dissolve" ? smooth(this.pt / 1.6) : this.phase === "gap" || !this.hasInk ? 1 : 0;
      s.opacity = String(1 - gone);
      s.filter = this.soak > 0 ? `blur(${(this.soak * 0.8 + gone * 2).toFixed(2)}px)` : "none";
    }

    if (this.fx) this.fx.tick(this.dt, this.time, { x: lp.x, y: lp.y, i: inten });

    // The quill's shadow: the only sign of the hand that writes.
    const q = this.o.quill;
    const nib = this.ink.nib;
    const writing = this.phase === "write" && nib.active;
    this.quillA += ((writing ? 1 : 0) - this.quillA) * (writing ? 0.08 : 0.04);
    if (this.quillA > 0.005) {
      const x = pr[0] + nib.x;
      const y = pr[1] + nib.y;
      const dx = x - lp.x;
      const dy = y - lp.y;
      const dl = Math.hypot(dx, dy) || 1;
      const off = 3 + nib.lift * 16 + (1 - this.quillA) * 24;
      const sx = x + (dx / dl) * off;
      const sy = y + (dy / dl) * off;
      const rot = -38 + Math.sin(this.time * 2.1) * 3 + (nib.y - (this.ink.center.y * (pr[3] - pr[1]))) * 0.05;
      q.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      q.style.opacity = (this.quillA * (0.5 - nib.lift * 0.18) * this.flicker).toFixed(3);
    } else if (q.style.opacity !== "0") q.style.opacity = "0";

    if (this.o.runes) {
      const env = this.ripple[2] >= 0 ? Math.exp(-this.ripple[2] * 1.2) * this.ripple[3] : 0;
      this.o.runes.style.opacity = (0.55 + env * 0.45).toFixed(3);
    }
    if (this.o.glow) this.o.glow.style.opacity = (0.75 + (this.flicker - 1) * 3).toFixed(3);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.gl?.dispose();
    this.fx?.clear();
  }
}
