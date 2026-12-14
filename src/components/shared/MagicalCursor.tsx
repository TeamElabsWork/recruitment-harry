"use client";

import { useEffect, useRef } from "react";
import { HOUSE_BY_ID, type HouseId } from "@/config/houses";
import { useExperience } from "@/stores/experience";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

const MAX_PARTICLES = 320;
const TRAIL = 18;
const GOLD: [number, number, number] = [236, 200, 128];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const INTERACTIVE = 'a, button, [role="button"], summary, label[for], input[type="submit"], input[type="checkbox"], input[type="radio"], [data-cursor]';
const TEXT_FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="submit"]), textarea, select, [contenteditable="true"]';

/**
 * A slender wand drawn on a single full-screen canvas. Particles live in a
 * fixed pool; nothing is added to the DOM as the pointer moves. Disabled on
 * touch devices and for reduced motion, and hidden over text fields so the
 * native caret cursor is available for typing and selecting.
 */
export function MagicalCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const touch = useExperience((s) => s.device.touch);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const detected = useExperience((s) => s.device.webgl !== null);

  useEffect(() => {
    if (!detected || touch || reducedMotion) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const root = document.documentElement;
    root.classList.add("wand-active");

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const pool: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, decay: 0, size: 0, r: 0, g: 0, b: 0 }));
    let cursor = 0;
    const trail: { x: number; y: number }[] = [];
    const state = {
      x: -100,
      y: -100,
      tx: -100,
      ty: -100,
      angle: 0,
      visible: false,
      hover: false,
      hidden: false,
      color: GOLD as [number, number, number],
      pulse: 0,
      glow: 0,
      lastMove: 0,
    };

    const emit = (x: number, y: number, n: number, spread: number, speed: number, color = state.color) => {
      for (let i = 0; i < n; i++) {
        const p = pool[cursor];
        cursor = (cursor + 1) % MAX_PARTICLES;
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * speed;
        p.x = x + (Math.random() - 0.5) * spread;
        p.y = y + (Math.random() - 0.5) * spread;
        p.vx = Math.cos(a) * s;
        p.vy = Math.sin(a) * s - 0.15;
        p.life = 1;
        p.decay = 0.012 + Math.random() * 0.025;
        p.size = 0.5 + Math.random() * 1.6;
        const mix = Math.random() < 0.25 ? 1 : 0;
        p.r = mix ? 255 : color[0];
        p.g = mix ? 244 : color[1];
        p.b = mix ? 214 : color[2];
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      state.tx = e.clientX;
      state.ty = e.clientY;
      state.lastMove = performance.now();
      if (!state.visible) {
        state.x = state.tx;
        state.y = state.ty;
        state.visible = true;
      }
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || !(t instanceof Element)) return;
      state.hidden = !!t.closest(TEXT_FIELD);
      const interactive = t.closest(INTERACTIVE);
      state.hover = !!interactive;
      const houseEl = t.closest("[data-cursor-house]") as HTMLElement | null;
      const house = houseEl?.dataset.cursorHouse as HouseId | undefined;
      state.color = house && HOUSE_BY_ID[house] ? hexToRgb(HOUSE_BY_ID[house].palette.glow) : GOLD;
    };
    const onDown = () => {
      state.pulse = 1;
      emit(state.x, state.y, 26, 4, 3.2);
    };
    const onPulse = () => {
      state.pulse = 1;
      emit(state.x, state.y, 40, 6, 4.2);
    };
    const onLeave = () => (state.visible = false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("wand-pulse", onPulse);
    document.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // smooth follow (tip leads slightly behind the true pointer for weight)
      const k = 1 - Math.exp(-dt * 38);
      const px = state.x;
      const py = state.y;
      state.x += (state.tx - state.x) * k;
      state.y += (state.ty - state.y) * k;
      const vx = (state.x - px) / Math.max(dt, 1e-3);
      const vy = (state.y - py) / Math.max(dt, 1e-3);
      const speed = Math.hypot(vx, vy);
      // lean into the motion
      const targetAngle = Math.max(-0.5, Math.min(0.5, vx * 0.0006));
      state.angle += (targetAngle - state.angle) * (1 - Math.exp(-dt * 8));
      state.glow += ((state.hover ? 1 : 0) - state.glow) * (1 - Math.exp(-dt * 10));
      state.pulse = Math.max(0, state.pulse - dt * 2.2);

      if (state.visible && !state.hidden) {
        trail.unshift({ x: state.x, y: state.y });
        if (speed > 40) emit(state.x, state.y, Math.min(4, Math.floor(speed / 260) + 1), 3, 0.9);
        else if (Math.random() < 0.18 + state.glow * 0.4) emit(state.x, state.y, 1, 6, 0.5);
      } else {
        trail.unshift(trail[0] ?? { x: state.x, y: state.y });
      }
      if (trail.length > TRAIL) trail.length = TRAIL;

      ctx.globalCompositeOperation = "lighter";
      // fading ribbon of light behind the tip
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = 1 - i / trail.length;
        ctx.strokeStyle = `rgba(${state.color[0]}, ${state.color[1]}, ${state.color[2]}, ${f * 0.35})`;
        ctx.lineWidth = f * 2.4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // particles
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.015;
        p.life -= p.decay;
        if (p.life <= 0) continue;
        ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0, p.size * (0.4 + p.life * 0.6)), 0, Math.PI * 2);
        ctx.fill();
      }
      // click pulse ring
      if (state.pulse > 0) {
        const r = Math.max(0, (1 - state.pulse) * 46 + 4);
        ctx.strokeStyle = `rgba(${state.color[0]}, ${state.color[1]}, ${state.color[2]}, ${state.pulse * 0.8})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(state.x, state.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (state.visible && !state.hidden) {
        // tip glow
        const gr = Math.max(1, 10 + state.glow * 14 + state.pulse * 12);
        const grad = ctx.createRadialGradient(state.x, state.y, 0, state.x, state.y, gr);
        grad.addColorStop(0, `rgba(255, 248, 225, ${0.75 + state.glow * 0.25})`);
        grad.addColorStop(0.3, `rgba(${state.color[0]}, ${state.color[1]}, ${state.color[2]}, ${0.35 + state.glow * 0.3})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(state.x, state.y, gr, 0, Math.PI * 2);
        ctx.fill();

        // the wand: carved dark wood with a gold ferrule, pointing up-left
        ctx.globalCompositeOperation = "source-over";
        ctx.save();
        ctx.translate(state.x, state.y);
        ctx.rotate(-0.72 + state.angle);
        const L = 92;
        const wood = ctx.createLinearGradient(0, -4, 0, 4);
        wood.addColorStop(0, "#6b4528");
        wood.addColorStop(0.45, "#3a2414");
        wood.addColorStop(1, "#1a0f08");
        ctx.fillStyle = wood;
        ctx.beginPath();
        ctx.moveTo(0, -0.7);
        ctx.lineTo(L * 0.62, -2.1);
        ctx.lineTo(L * 0.66, -2.9);
        ctx.lineTo(L, -3.1);
        ctx.quadraticCurveTo(L + 4, 0, L, 3.1);
        ctx.lineTo(L * 0.66, 2.9);
        ctx.lineTo(L * 0.62, 2.1);
        ctx.lineTo(0, 0.7);
        ctx.closePath();
        ctx.fill();
        // grain highlight
        ctx.strokeStyle = "rgba(255, 220, 170, 0.18)";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(4, -0.35);
        ctx.lineTo(L * 0.6, -1.3);
        ctx.stroke();
        // carved rings on the handle
        ctx.strokeStyle = "rgba(10, 6, 3, 0.8)";
        ctx.lineWidth = 0.8;
        for (const r of [0.72, 0.78, 0.9]) {
          ctx.beginPath();
          ctx.moveTo(L * r, -3);
          ctx.lineTo(L * r, 3);
          ctx.stroke();
        }
        // gold ferrule
        const gold = ctx.createLinearGradient(0, -3, 0, 3);
        gold.addColorStop(0, "#f0dca6");
        gold.addColorStop(0.5, "#a88a4c");
        gold.addColorStop(1, "#5e4a25");
        ctx.fillStyle = gold;
        ctx.fillRect(L * 0.6, -2.6, 3.2, 5.2);
        ctx.fillRect(L - 1, -3.3, 2.2, 6.6);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("wand-active");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("wand-pulse", onPulse);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [detected, touch, reducedMotion]);

  if (touch || reducedMotion) return null;
  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[140] h-full w-full" aria-hidden />;
}
