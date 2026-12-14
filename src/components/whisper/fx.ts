/**
 * Motion graphics around the diary, on one 2D canvas:
 * dust motes turning in the candle's beam, droplets of ink floating up as if
 * gravity forgot them, and the particles a line of ink sheds as it sinks.
 */

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  tw: number;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
  r: number;
  wob: number;
  rot: number;
  spin: number;
  life: number;
  max: number;
}

interface Grain {
  x: number;
  y: number;
  tx: number;
  ty: number;
  delay: number;
  life: number;
  r: number;
  dark: number;
}

function sprite(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  if (x) draw(x, size);
  return c;
}

export class Fx {
  private ctx: CanvasRenderingContext2D;
  private motes: Mote[] = [];
  private drops: Drop[] = [];
  private grains: Grain[] = [];
  private glow: HTMLCanvasElement;
  private drop: HTMLCanvasElement;
  private grainSprite: HTMLCanvasElement;
  private w = 1;
  private h = 1;
  private dpr = 1;
  /** stage offset inside this canvas, css px */
  margin = 0;

  constructor(readonly canvas: HTMLCanvasElement, private lite: boolean) {
    const c = canvas.getContext("2d");
    if (!c) throw new Error("2d unavailable");
    this.ctx = c;
    this.glow = sprite(32, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,226,170,1)");
      g.addColorStop(0.3, "rgba(255,200,130,0.45)");
      g.addColorStop(1, "rgba(255,180,100,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, s, s);
    });
    // a soft grain of ink
    this.grainSprite = sprite(16, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(18,10,8,1)");
      g.addColorStop(0.5, "rgba(18,10,8,0.6)");
      g.addColorStop(1, "rgba(18,10,8,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, s, s);
    });
    // a floating bead of ink: dark glassy body, a rim and a glint of candlelight
    this.drop = sprite(64, (x, s) => {
      const c0 = s / 2;
      const r = s * 0.4;
      const halo = x.createRadialGradient(c0, c0, r * 0.8, c0, c0, s / 2);
      halo.addColorStop(0, "rgba(255,190,120,0.12)");
      halo.addColorStop(1, "rgba(255,190,120,0)");
      x.fillStyle = halo;
      x.fillRect(0, 0, s, s);
      const g = x.createRadialGradient(c0 - r * 0.25, c0 - r * 0.3, r * 0.05, c0, c0, r);
      g.addColorStop(0, "rgba(70,44,40,0.95)");
      g.addColorStop(0.55, "rgba(16,9,10,0.96)");
      g.addColorStop(0.92, "rgba(6,3,4,0.96)");
      g.addColorStop(1, "rgba(120,80,50,0.5)");
      x.beginPath();
      x.arc(c0, c0, r, 0, Math.PI * 2);
      x.fillStyle = g;
      x.fill();
      x.beginPath();
      x.ellipse(c0 - r * 0.35, c0 - r * 0.38, r * 0.2, r * 0.11, -0.7, 0, Math.PI * 2);
      x.fillStyle = "rgba(255,226,180,0.7)";
      x.fill();
      x.beginPath();
      x.arc(c0, c0, r * 0.93, 0.3, 1.5);
      x.strokeStyle = "rgba(255,190,120,0.35)";
      x.lineWidth = s * 0.025;
      x.stroke();
    });
  }

  resize(stageW: number, stageH: number, margin: number, dpr: number) {
    this.margin = margin;
    this.w = stageW + margin * 2;
    this.h = stageH + margin * 2;
    this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    const n = this.lite ? 26 : 60;
    this.motes = Array.from({ length: n }, () => this.mote(true));
    const nd = this.lite ? 5 : 11;
    this.drops = Array.from({ length: nd }, () => this.newDrop(true));
  }

  private mote(anywhere: boolean): Mote {
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : this.h + 10,
      vx: (Math.random() - 0.5) * 6,
      vy: -2 - Math.random() * 6,
      r: 1 + Math.random() * 2.6,
      tw: Math.random() * 10,
    };
  }

  private newDrop(anywhere: boolean): Drop {
    // droplets keep to the margins and the desk, rarely over the text
    // droplets rise past the book's edges and across the desk, not over the writing
    const band = this.margin + (this.w - this.margin * 2) * 0.05;
    const side = Math.random() < 0.5;
    const x = side ? Math.random() * band : this.w - Math.random() * band;
    const max = 9 + Math.random() * 8;
    return {
      x,
      y: anywhere ? Math.random() * this.h : this.h * (0.75 + Math.random() * 0.3),
      vy: -(6 + Math.random() * 10),
      r: 2.5 + Math.random() * 5.5,
      wob: Math.random() * 10,
      rot: (Math.random() - 0.5) * 0.6,
      spin: (Math.random() - 0.5) * 0.3,
      life: anywhere ? Math.random() * max : 0,
      max,
    };
  }

  /**
   * The letters shed grains that are pulled down into the page, toward the
   * point where the paper drinks. `pts` are in stage css px.
   */
  sink(pts: { x: number; y: number }[], cx: number, cy: number, spread: number) {
    for (const p of pts) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy);
      this.grains.push({
        x: p.x,
        y: p.y,
        // pulled inward and a little down, as if through the paper
        tx: p.x - dx * (0.35 + Math.random() * 0.4),
        ty: p.y - dy * 0.3 + 6 + Math.random() * 10,
        delay: (d / spread) * 1.1 + Math.random() * 0.25,
        life: 0,
        r: 0.5 + Math.random() * 1.2,
        dark: 0.5 + Math.random() * 0.5,
      });
    }
  }

  get busy() {
    return this.grains.length > 0;
  }

  /** light: stage css px + intensity */
  tick(dt: number, time: number, light: { x: number; y: number; i: number }) {
    const c = this.ctx;
    const m = this.margin;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);

    // Ink grains sinking (drawn first: they sit on the paper)
    if (this.grains.length) {
      c.globalCompositeOperation = "source-over";
      let alive = 0;
      for (const g of this.grains) {
        g.life += dt;
        const t = (g.life - g.delay) / 1.4;
        if (t < 0) {
          this.grains[alive++] = g;
          continue;
        }
        if (t >= 1) continue;
        const e = 1 - Math.pow(1 - t, 3);
        const x = g.x + (g.tx - g.x) * e;
        const y = g.y + (g.ty - g.y) * e;
        const r = g.r * (1 - t * 0.9);
        c.globalAlpha = g.dark * (t < 0.12 ? t / 0.12 : 1) * Math.pow(1 - t, 1.6) * 0.55;
        c.drawImage(this.grainSprite, x + m - r * 2, y + m - r * 2, r * 4, r * 4);
        this.grains[alive++] = g;
      }
      this.grains.length = alive;
      c.globalAlpha = 1;
    }

    // Floating ink droplets
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.life += dt;
      d.y += d.vy * dt;
      d.rot += d.spin * dt;
      const fade = Math.min(1, d.life / 2, (d.max - d.life) / 2.5);
      if (fade <= 0 || d.y < -20) {
        this.drops[i] = this.newDrop(false);
        continue;
      }
      const x = d.x + Math.sin(time * 0.7 + d.wob) * 10;
      const sq = 1 + Math.sin(time * 2.6 + d.wob) * 0.09;
      c.save();
      c.globalAlpha = 0.85 * fade;
      c.translate(x, d.y);
      c.rotate(d.rot);
      c.scale(1 / sq, sq); // a bead of liquid wobbles as it floats
      c.drawImage(this.drop, -d.r * 1.6, -d.r * 1.6, d.r * 3.2, d.r * 3.2);
      c.restore();
    }

    // Dust in the candle's beam
    c.globalCompositeOperation = "lighter";
    const lx = light.x + m;
    const ly = light.y + m;
    const reach = this.w * 0.55;
    for (const p of this.motes) {
      p.tw += dt;
      p.vx += (Math.random() - 0.5) * 8 * dt;
      p.vy += (Math.random() - 0.52) * 8 * dt;
      p.vx *= 0.995;
      p.vy = Math.max(-10, Math.min(4, p.vy));
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10 || p.x < -10 || p.x > this.w + 10) Object.assign(p, this.mote(false));
      const d = Math.hypot(p.x - lx, p.y - ly);
      const inBeam = Math.exp(-(d * d) / (2 * reach * reach));
      const tw = 0.5 + 0.5 * Math.sin(p.tw * 2.3 + p.r * 4);
      c.globalAlpha = Math.min(1, (0.1 + inBeam * 0.8) * tw * light.i);
      const s = p.r * 3;
      c.drawImage(this.glow, p.x - s, p.y - s, s * 2, s * 2);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }

  clear() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
