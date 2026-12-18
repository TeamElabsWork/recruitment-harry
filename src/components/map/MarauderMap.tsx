"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HOUSE_BY_ID, type HouseId } from "@/config/houses";
import { SECTION_IDS, TRACK } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { scrollToTarget } from "@/lib/scroll";
import { sfx } from "@/lib/audio";
import { MapInk, MapSecret } from "./MapInk";
import { MapNavigation } from "./MapNavigation";
import { AnimatedFootsteps, type FootstepsHandle } from "./AnimatedFootsteps";
import { CHAMBER, FOLDS, GATE, MAP_H, MAP_W, WALK_PATH, ZONES } from "./mapData";
import { MAP_IMAGES } from "./mapImages";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PAPER = MAP_IMAGES.paper;
const SHEET_SHADOW = "0 40px 80px -20px rgba(0,0,0,0.85), 0 10px 24px -8px rgba(0,0,0,0.55)";
/** The back of the sheet: the same paper, darker. */
const PAPER_BACK = `linear-gradient(rgba(70,44,16,0.32), rgba(70,44,16,0.32)), url(${PAPER}) 50% 50% / 260% 100% no-repeat, #c9b084`;

const MAP_CSS = `
.map-ink { stroke-dasharray: none; }
.map-script { font-family: var(--font-editorial); font-style: italic; font-weight: 500; }
.map-caps { font-family: var(--font-editorial); font-weight: 600; letter-spacing: 0.32em; text-transform: uppercase; }
.map-wing { transition: color 0.6s var(--ease-chamber); }
.map-wash { transition: opacity 0.6s var(--ease-chamber); }
.map-key:focus-within { opacity: 1 !important; transform: none !important; }
@keyframes map-card-in { from { clip-path: inset(0 100% 0 0); opacity: 0; transform: translateY(14px); } to { clip-path: inset(0 0 0 0); opacity: 1; transform: none; } }
@keyframes map-rule-in { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.map-card > * { animation: map-card-in 0.9s cubic-bezier(.2,.7,.1,1) both; }
.map-card > *:nth-child(2) { animation-delay: .08s; } .map-card > *:nth-child(3) { animation-delay: .16s; } .map-card > *:nth-child(4) { animation-delay: .24s; }
.map-card .map-rule { animation: map-rule-in 1.1s cubic-bezier(.2,.7,.1,1) .1s both; transform-origin: left; }
@keyframes map-mote { 0% { transform: translate3d(0,0,0); opacity: 0; } 15% { opacity: var(--o); } 85% { opacity: var(--o); } 100% { transform: translate3d(var(--dx), var(--dy), 0); opacity: 0; } }
.map-mote { animation: map-mote var(--t) linear var(--d) infinite; will-change: transform, opacity; }
`;

/** One strip of the parchment, cut from the full sheet. */
function paperStrip(left: number, width: number) {
  return {
    left: `${left * 100}%`,
    width: `${width * 100}%`,
    backgroundColor: "#d8c6a0",
    backgroundImage: `url(${PAPER})`,
    backgroundSize: `${100 / width}% 100%`,
    backgroundPosition: `${width >= 1 ? 0 : (left / (1 - width)) * 100}% 0`,
    backgroundRepeat: "no-repeat",
    boxShadow: SHEET_SHADOW,
  } as const;
}

const L = FOLDS.left;
const R = FOLDS.right;

/** Map-space positions (fractions) of the props that land on the sheet. */
const SEAL = { x: 0.865, y: 0.83, w: 0.085 };
const COMPASS = { x: 0.05, y: 0.62, w: 0.17 };
const BLOTS = [
  { x: 0.885, y: 0.1, w: 0.12, rot: 18 },
  { x: 0.08, y: 0.9, w: 0.09, rot: -40 },
];

/** Drifting dust in the lamplight: fixed seeds so server and client agree. */
const MOTES = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => {
    const s = Math.sin((i + 1) * 91.7 + n * 13.3) * 43758.5453;
    return s - Math.floor(s);
  };
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    top: `${(r(2) * 100).toFixed(2)}%`,
    size: (1.5 + r(3) * 2.5).toFixed(2),
    t: `${(14 + r(4) * 16).toFixed(1)}s`,
    d: `${(-r(5) * 20).toFixed(1)}s`,
    dx: `${((r(6) - 0.5) * 160).toFixed(0)}px`,
    dy: `${(-40 - r(7) * 140).toFixed(0)}px`,
    o: (0.25 + r(8) * 0.45).toFixed(2),
  };
});

interface Frame {
  stageW: number;
  stageH: number;
  /** Size of the sheet at zoom 1 */
  fitW: number;
  fitH: number;
  /** The sheet is rendered at fit × native, then scaled down, so it stays sharp when zoomed in */
  native: number;
  /** Zoom while following the footsteps */
  walkZoom: number;
  /** Zoom of the folded sheet at the start */
  introZoom: number;
}

function computeFrame(stageW: number, stageH: number, mobile: boolean, dpr: number): Frame {
  // Desktop: the sheet fills the screen (contain, so the inked border stays in view).
  // Phones: the sheet fills the height and the camera pans across it.
  const fitW = mobile ? stageH * 1.5 : Math.min(stageW, stageH * 1.5);
  const fitH = fitW / 1.5;
  const walkZoom = mobile ? 1.35 : 1.9;
  // Keep the rasterised sheet under ~4096 device pixels wide.
  const native = Math.max(1, Math.min(walkZoom, 4096 / (fitW * dpr)));
  return { stageW, stageH, fitW, fitH, native, walkZoom, introZoom: mobile ? 0.5 : 0.64 };
}

/**
 * The map of the grounds, full screen. A folded sheet lies on a dark desk;
 * the camera pushes in as it unfolds to fill the screen, the ink draws
 * itself, a seal is pressed, and then the camera follows a pair of footsteps
 * from the Gate through every wing before pulling back so the visitor can
 * choose one. Scroll scrubs all of it; a wand lens reveals secret ink.
 */
export function MarauderMap() {
  const device = useExperience((s) => s.device);
  const reduced = device.reducedMotion;
  const mobile = device.mobile;

  // Fetch every image up front (low priority) so nothing pops in late.
  for (const src of Object.values(MAP_IMAGES)) preload(src, { as: "image", fetchPriority: "low" });

  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const shake = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const flatShadow = useRef<HTMLDivElement>(null);
  const flapL = useRef<HTMLDivElement>(null);
  const flapR = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLImageElement>(null);
  const compass = useRef<HTMLImageElement>(null);
  const blots = useRef<(HTMLImageElement | null)[]>([]);
  const header = useRef<HTMLDivElement>(null);
  const finale = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const lens = useRef<SVGCircleElement>(null);
  const feet = useRef<FootstepsHandle>(null);

  const [hovered, setHovered] = useState<HouseId | null>(null);
  const [zone, setZone] = useState<string>("");
  const walking = zone && zone !== "chamber" && zone !== "gate" ? (zone as HouseId) : null;
  const active = hovered ?? walking;

  // dpr starts at 1 so server and first client render match; the real value
  // arrives with the first measured size.
  const [size, setSize] = useState({ w: 1440, h: 900, dpr: 1 });
  const frame = useMemo(() => computeFrame(size.w, size.h, mobile, size.dpr), [size.w, size.h, size.dpr, mobile]);
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const inkReady = useRef(false);
  useEffect(() => {
    if (reduced) inkReady.current = true;
  }, [reduced]);

  /* ---------- camera ---------- */
  // Timeline-driven camera; `follow` blends the centre towards the footsteps.
  const camState = useRef({ z: 1, cx: CHAMBER.cx, cy: CHAMBER.cy, follow: 0 });
  const headState = useRef({ x: GATE.x, y: GATE.y, tx: GATE.x, ty: GATE.y });
  const lastApplied = useRef("");

  const applyCamera = useCallback(() => {
    const el = cam.current;
    if (!el) return;
    const f = frameRef.current;
    const c = camState.current;
    const h = headState.current;
    let cx = c.cx + (h.x - c.cx) * c.follow;
    let cy = c.cy + (h.y - c.cy) * c.follow;
    const w = f.fitW * c.z;
    const hgt = f.fitH * c.z;
    // Never show past the edge of the sheet once it fills the screen.
    const halfW = (f.stageW / 2 / w) * MAP_W;
    const halfH = (f.stageH / 2 / hgt) * MAP_H;
    if (w > f.stageW) cx = Math.min(MAP_W - halfW, Math.max(halfW, cx));
    else cx = MAP_W / 2;
    if (hgt > f.stageH) cy = Math.min(MAP_H - halfH, Math.max(halfH, cy));
    else cy = MAP_H / 2;
    const tx = f.stageW / 2 - (cx / MAP_W) * w;
    const ty = f.stageH / 2 - (cy / MAP_H) * hgt;
    const s = c.z / f.native;
    const t = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
    if (t !== lastApplied.current) {
      el.style.transform = t;
      lastApplied.current = t;
    }
  }, []);

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const ro = new ResizeObserver(() => setSize({ w: s.clientWidth, h: s.clientHeight, dpr: Math.min(2, window.devicePixelRatio || 1) }));
    ro.observe(s);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    applyCamera();
  }, [frame, applyCamera]);

  /* ---------- navigation ---------- */
  const onSelect = useCallback((id: HouseId) => {
    sfx("click");
    window.dispatchEvent(new CustomEvent("wand-pulse"));
    const el = document.getElementById(`house-${id}`) ?? document.getElementById(SECTION_IDS.houses);
    if (el) scrollToTarget(el, { duration: 2.2 });
  }, []);

  const lastHover = useRef(0);
  const onHover = useCallback((id: HouseId | null) => {
    setHovered(id);
    if (id && performance.now() - lastHover.current > 180) {
      lastHover.current = performance.now();
      sfx("hover");
    }
  }, []);

  /* ---------- the wand lens ---------- */
  useEffect(() => {
    const p = cam.current;
    const c = lens.current;
    const g = glow.current;
    if (!p || !c || !g) return;
    const state = { x: MAP_W / 2, y: MAP_H / 2, r: 0 };
    const apply = () => {
      c.setAttribute("cx", state.x.toFixed(1));
      c.setAttribute("cy", state.y.toFixed(1));
      c.setAttribute("r", state.r.toFixed(1));
      // Move the glow with transform (compositor only), not left/top (layout).
      const box = g.offsetParent as HTMLElement | null;
      if (box) g.style.transform = `translate(${((state.x / MAP_W) * box.offsetWidth).toFixed(1)}px, ${((state.y / MAP_H) * box.offsetHeight).toFixed(1)}px)`;
      g.style.opacity = String(Math.min(1, state.r / 150));
    };
    let hide: gsap.core.Tween | null = null;
    const toMap = (e: PointerEvent) => {
      const r = p.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * MAP_W, y: ((e.clientY - r.top) / r.height) * MAP_H };
    };
    const show = (e: PointerEvent, instant = false) => {
      if (!inkReady.current) return;
      hide?.kill();
      const { x, y } = toMap(e);
      const d = reduced || instant ? 0 : 0.35;
      gsap.to(state, { x, y, r: 150, duration: d, ease: "power3.out", overwrite: "auto", onUpdate: apply });
      if (d === 0) {
        Object.assign(state, { x, y, r: 150 });
        apply();
      }
    };
    const fade = (delay = 0) => {
      hide?.kill();
      hide = gsap.to(state, { r: 0, duration: reduced ? 0 : 0.6, delay, ease: "power2.in", onUpdate: apply });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" && e.buttons === 0) return;
      show(e);
    };
    const down = (e: PointerEvent) => show(e, e.pointerType === "touch");
    const up = (e: PointerEvent) => {
      if (e.pointerType === "touch") fade(2.4);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") fade();
    };
    p.addEventListener("pointermove", move);
    p.addEventListener("pointerdown", down);
    p.addEventListener("pointerup", up);
    p.addEventListener("pointercancel", up);
    p.addEventListener("pointerleave", leave);
    return () => {
      hide?.kill();
      gsap.killTweensOf(state);
      p.removeEventListener("pointermove", move);
      p.removeEventListener("pointerdown", down);
      p.removeEventListener("pointerup", up);
      p.removeEventListener("pointercancel", up);
      p.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  /* ---------- reduced motion: the finished map, still ---------- */
  useEffect(() => {
    if (!reduced) return;
    Object.assign(camState.current, { z: 1, cx: MAP_W / 2, cy: CHAMBER.cy, follow: 0 });
    applyCamera();
  }, [reduced, applyCamera, frame]);

  /* ---------- scroll choreography ---------- */
  useGSAP(
    () => {
      if (reduced || !track.current || !svg.current) return;
      const f = frameRef.current;
      const q = (sel: string) => Array.from(svg.current!.querySelectorAll<SVGElement>(sel));
      const strokes = (stage: string) => q(`.map-ink[data-stage="${stage}"]`);
      const clips = q("[data-label-clip]").sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
      const fades = [...q(".map-dot"), ...q("[data-fade]")];
      const washes = q("[data-finale-wash]");
      const blotEls = blots.current.filter(Boolean) as HTMLImageElement[];

      // Undrawn state, applied before first paint.
      gsap.set(q(".map-ink"), { strokeDasharray: "1 2", strokeDashoffset: 1.01 });
      gsap.set(clips, { attr: { width: 0 } });
      gsap.set(fades, { opacity: 0 });

      const c = camState.current;
      Object.assign(c, { z: f.introZoom, cx: MAP_W / 2, cy: MAP_H / 2, follow: 0 });

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

      // 1. The folded sheet on the desk; the camera pushes in as it opens.
      tl.fromTo(desk.current, { scale: 1.14, yPercent: 2 }, { scale: 1, yPercent: -2, duration: 4.5, ease: "power1.out" }, 0);
      tl.fromTo(sheet.current, { rotateX: 26, rotateZ: -5, yPercent: 6 }, { rotateX: 0, rotateZ: 0, yPercent: 0, duration: 1.9, ease: "power2.out" }, 0);
      tl.fromTo(flapR.current, { rotateY: -174 }, { rotateY: 0, duration: 0.75, ease: "power2.inOut" }, 0.3);
      tl.fromTo(flapL.current, { rotateY: 178.5 }, { rotateY: 0, duration: 0.7, ease: "power2.inOut" }, 0.7);
      tl.fromTo(flatShadow.current, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.35);
      tl.to(c, { z: 1, duration: 1.7, ease: "power2.inOut" }, 0.9);
      tl.to(header.current, { opacity: 0, y: -40, duration: 0.45, ease: "power2.in" }, 0.85);

      // 2. The ink draws itself while the camera is still pushing in; labels are
      //    written; props land on the sheet.
      tl.to(strokes("frame"), { strokeDashoffset: 0, duration: 0.6, stagger: 0.03, ease: "power1.out" }, 1.4);
      tl.to(strokes("core"), { strokeDashoffset: 0, duration: 0.7, stagger: 0.03, ease: "power1.out" }, 1.42);
      tl.to(strokes("wings"), { strokeDashoffset: 0, duration: 0.9, stagger: 0.05, ease: "power1.inOut" }, 1.5);
      tl.to(strokes("compass"), { strokeDashoffset: 0, duration: 1, stagger: 0.008 }, 2.5);
      tl.to(strokes("detail"), { strokeDashoffset: 0, duration: 0.6, stagger: { amount: 1.2 } }, 2.6);
      tl.to(fades, { opacity: 1, duration: 0.6, stagger: { amount: 0.4 } }, 3.2);
      clips.forEach((el) => {
        const order = Number(el.dataset.order);
        tl.to(el, { attr: { width: Number(el.dataset.w) }, duration: 0.55, ease: "power1.inOut" }, 1.6 + order * 0.24);
      });
      if (compass.current)
        tl.fromTo(compass.current, { xPercent: -160, yPercent: 40, rotate: -120, opacity: 0 }, { xPercent: 0, yPercent: 0, rotate: -14, opacity: 1, duration: 1.0, ease: "power3.out" }, 2.6);
      blotEls.forEach((b, i) =>
        tl.fromTo(b, { scale: 0.35, opacity: 0 }, { scale: 1, opacity: 0.88, duration: 0.25, ease: "power4.out" }, 2.9 + i * 0.9),
      );

      // 4. The seal is pressed, with a small jolt through the desk.
      if (seal.current) {
        tl.fromTo(seal.current, { scale: 2.8, rotate: -40, opacity: 0 }, { scale: 1, rotate: -8, opacity: 1, duration: 0.45, ease: "power4.in" }, 4.8);
        tl.fromTo(shake.current, { x: 0, y: 0 }, { keyframes: { x: [6, -5, 3, -1, 0], y: [-4, 3, -2, 1, 0] }, duration: 0.35, ease: "none" }, 5.25);
      }

      // 5. The camera follows the footsteps through every wing.
      tl.to(c, { follow: 1, z: f.walkZoom, duration: 0.9, ease: "power2.inOut" }, 5.4);
      const walker = { p: 0 };
      let alive = true;
      let zoneId = "";
      let lastStepSound = 0;
      const h = headState.current;
      const drive = () => {
        const fe = feet.current;
        if (!fe || !alive) return;
        const head = fe.update(walker.p);
        if (walker.p > 0) {
          h.tx = head.x;
          h.ty = head.y;
        }
        if (head.newStep && walker.p > 0 && walker.p < 1 && performance.now() - lastStepSound > 140) {
          lastStepSound = performance.now();
          sfx("footstep");
        }
        const z = walker.p > 0 && walker.p < 1 ? ZONES.find((zz) => head.x >= zz.rect.x && head.x <= zz.rect.x + zz.rect.w && head.y >= zz.rect.y && head.y <= zz.rect.y + zz.rect.h) : undefined;
        const id = z?.id ?? "";
        if (id !== zoneId) {
          zoneId = id;
          setZone(id);
        }
      };
      tl.to(walker, { p: 1, duration: 4.6, onUpdate: drive }, 5.8);
      tl.to(c, { follow: 0, z: 1, cx: MAP_W / 2, cy: MAP_H / 2, duration: 0.9, ease: "power2.inOut" }, 10.4);

      // 6. Finale: every wing lights in turn and the key rises.
      tl.fromTo(washes, { opacity: 0 }, { opacity: 0.17, duration: 0.35, stagger: 0.18, ease: "power2.out" }, 10.9);
      tl.to(washes, { opacity: 0.06, duration: 0.5, stagger: 0.1 }, 11.6);
      tl.fromTo(finale.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 11.0);
      tl.set({}, {}, 12.4);

      // Smooth the head and apply the camera each frame while the section is on screen.
      const tick = () => {
        h.x += (h.tx - h.x) * 0.12;
        h.y += (h.ty - h.y) * 0.12;
        applyCamera();
      };
      let ticking = false;
      const setTicking = (on: boolean) => {
        if (on === ticking) return;
        ticking = on;
        if (on) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      };

      let last = 0;
      const st = ScrollTrigger.create({
        trigger: track.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => setTicking(self.isActive),
      });
      const st2 = ScrollTrigger.create({
        trigger: track.current,
        start: "top top",
        end: "bottom bottom",
        scrub: mobile ? 0.45 : 0.8,
        animation: tl,
        onUpdate: (self) => {
          const p = self.progress;
          inkReady.current = p > 0.4;
          if (last < 0.08 && p >= 0.08) sfx("parchment");
          if (last < 0.13 && p >= 0.13) sfx("page");
          if (last < 0.22 && p >= 0.22) sfx("reveal");
          if (last < 0.42 && p >= 0.42) sfx("seal");
          last = p;
        },
      });
      setTicking(st.isActive);
      drive();
      applyCamera();
      return () => {
        alive = false;
        setTicking(false);
        st.kill();
        st2.kill();
        tl.kill();
        setZone("");
      };
    },
    { dependencies: [reduced, mobile, frame, applyCamera], scope: track, revertOnUpdate: true },
  );

  const card = walking ? HOUSE_BY_ID[walking] : null;
  const cardPlace = zone ? ZONES.find((z) => z.id === zone)?.place : "";

  return (
    <section
      ref={track}
      id={SECTION_IDS.map}
      aria-labelledby="map-title"
      className="relative"
      style={{ height: reduced ? "auto" : mobile ? TRACK.map.phone : TRACK.map.desktop }}
    >
      <style>{MAP_CSS}</style>
      <div ref={stage} className={`${reduced ? "relative h-[100svh] min-h-[620px]" : "sticky top-0 h-[100svh]"} w-full overflow-hidden bg-obsidian`}>
        {/* the desk */}
        <div ref={desk} aria-hidden className="absolute -inset-[4%]" style={{ willChange: "transform" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MAP_IMAGES.desk} alt="" decoding="async" className="h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 75% 70% at 50% 48%, rgba(8,11,9,0.05), rgba(8,11,9,0.78) 100%)" }} />
        </div>

        {/* the camera */}
        <div
          ref={cam}
          className="absolute left-0 top-0 touch-pan-y select-none"
          style={{
            width: frame.fitW * frame.native,
            height: frame.fitH * frame.native,
            transformOrigin: "0 0",
            willChange: "transform",
            perspective: `${3200 * frame.native}px`,
          }}
        >
          <div ref={shake} className="absolute inset-0">
            <div ref={flatShadow} aria-hidden className="absolute inset-0" style={{ boxShadow: SHEET_SHADOW }} />
            <div ref={sheet} className="absolute inset-0" style={{ transformStyle: "preserve-3d", transformOrigin: "50% 55%" }}>
              <div className="absolute inset-y-0" style={paperStrip(L, R - L)} />
              <div ref={flapL} className="absolute inset-y-0" style={{ left: 0, width: `${L * 100}%`, transformOrigin: "100% 50%", transformStyle: "preserve-3d" }}>
                <div className="absolute inset-0" style={{ ...paperStrip(0, 1), left: 0, width: "100%", backgroundSize: `${100 / L}% 100%`, backgroundPosition: "0 0", backfaceVisibility: "hidden", boxShadow: "none" }} />
                <div className="absolute inset-0" style={{ background: PAPER_BACK, transform: "rotateY(180deg)", backfaceVisibility: "hidden", boxShadow: `inset -18px 0 30px -18px rgba(60,38,14,0.6), ${SHEET_SHADOW}` }} />
              </div>
              <div ref={flapR} className="absolute inset-y-0" style={{ left: `${R * 100}%`, width: `${(1 - R) * 100}%`, transformOrigin: "0% 50%", transformStyle: "preserve-3d" }}>
                <div
                  className="absolute inset-0"
                  style={{ ...paperStrip(0, 1), left: 0, width: "100%", backgroundSize: `${100 / (1 - R)}% 100%`, backgroundPosition: "100% 0", backfaceVisibility: "hidden", boxShadow: "none" }}
                />
                <div className="absolute inset-0" style={{ background: PAPER_BACK, transform: "rotateY(180deg)", backfaceVisibility: "hidden", boxShadow: `inset 18px 0 30px -18px rgba(60,38,14,0.6), ${SHEET_SHADOW}` }} />
              </div>
            </div>

            {/* ink blots, under the ink */}
            {BLOTS.map((b, i) => (
              <div
                key={i}
                aria-hidden
                className="pointer-events-none absolute"
                style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, transform: `translate(-50%, -50%) rotate(${b.rot}deg)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={(el) => {
                    blots.current[i] = el;
                  }}
                  src={MAP_IMAGES.blots}
                  alt=""
                  decoding="async"
                  className="block w-full"
                  style={{ opacity: reduced ? 0.88 : 0 }}
                />
              </div>
            ))}

            <MapInk active={active} onHover={onHover} onSelect={onSelect} svgRef={svg} />

            <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              <AnimatedFootsteps ref={feet} path={WALK_PATH} staticSteps={reduced ? 12 : 0} />
            </svg>
            <MapSecret lensRef={lens} />

            {/* brass compass and the seal, resting on the sheet */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={compass}
              src={MAP_IMAGES.compass}
              alt=""
              aria-hidden
              decoding="async"
              className="pointer-events-none absolute drop-shadow-[0_18px_18px_rgba(0,0,0,0.55)]"
              style={{ left: `${COMPASS.x * 100}%`, top: `${COMPASS.y * 100}%`, width: `${COMPASS.w * 100}%`, opacity: reduced ? 1 : 0, rotate: reduced ? "-14deg" : undefined }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={seal}
              src={MAP_IMAGES.seal}
              alt=""
              aria-hidden
              decoding="async"
              className="pointer-events-none absolute drop-shadow-[0_8px_8px_rgba(0,0,0,0.5)]"
              style={{ left: `${(SEAL.x - SEAL.w / 2) * 100}%`, top: `${SEAL.y * 100}%`, width: `${SEAL.w * 100}%`, opacity: reduced ? 1 : 0, marginTop: `-${(SEAL.w * 100) / 3}%` }}
            />

            <div
              ref={glow}
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 aspect-square w-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
              style={{ background: "radial-gradient(circle, rgba(255,240,205,0.45), rgba(255,226,170,0.1) 45%, transparent 70%)" }}
            />
          </div>
        </div>

        {/* dust in the lamplight */}
        {!reduced && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {MOTES.map((m, i) => (
              <span
                key={i}
                className="map-mote absolute rounded-full bg-[#f3dca6]"
                style={{ left: m.left, top: m.top, width: `${m.size}px`, height: `${m.size}px`, ["--t" as string]: m.t, ["--d" as string]: m.d, ["--dx" as string]: m.dx, ["--dy" as string]: m.dy, ["--o" as string]: m.o }}
              />
            ))}
          </div>
        )}

        {/* edges fall into shadow */}
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 85% 80% at 50% 50%, transparent 60%, rgba(3,5,4,0.55) 100%)" }} />

        {/* opening title */}
        <div ref={header} className={`pointer-events-none absolute left-0 top-0 w-full px-6 pt-[calc(var(--nav-h,72px)+1.5rem)] sm:px-12 ${reduced ? "hidden" : ""}`}>
          <p className="t-eyebrow text-gold/90">The Map of the Grounds</p>
          <h2 id="map-title" className="t-monument text-gilded mt-3 max-w-[14ch] leading-[0.95] [text-shadow:0_4px_30px_rgba(0,0,0,0.8)]" style={{ fontSize: "clamp(2.4rem, 6vw, 6rem)" }}>
            Every path leads to a house.
          </h2>
        </div>

        {/* the wing being walked through */}
        {!reduced && (
          <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 w-full">
            <div className="absolute inset-x-0 bottom-0 h-[42vh]" style={{ background: "linear-gradient(to top, rgba(3,5,4,0.82), rgba(3,5,4,0.4) 55%, transparent)" }} />
            {cardPlace && (
              <div key={zone} className="map-card relative px-6 pb-10 sm:px-12 sm:pb-14">
                <p className="font-[family-name:var(--font-display)] text-[clamp(2.6rem,6vw,5.5rem)] leading-none" style={{ color: card ? card.palette.glow : "var(--color-gold)" }}>
                  {card ? card.numeral : zone === "gate" ? "◆" : "✦"}
                </p>
                <p className="t-eyebrow mt-4 text-parchment/80">{card ? `House of ${card.name}` : "The heart of the grounds"}</p>
                <p className="t-editorial mt-2 text-[clamp(1.9rem,4.2vw,3.8rem)] italic leading-[1.02] text-ivory">{cardPlace}</p>
                <span className="map-rule mt-5 block h-px w-[min(26rem,70vw)]" style={{ background: card ? card.palette.glow : "var(--color-gold)" }} />
              </div>
            )}
          </div>
        )}

        {/* finale: choose a wing */}
        <div
          ref={finale}
          className={`map-key absolute inset-x-0 bottom-0 ${reduced ? "" : "opacity-0"}`}
          style={{ background: "linear-gradient(to top, rgba(3,5,4,0.94), rgba(3,5,4,0.75) 60%, transparent)" }}
        >
          <div className="mx-auto w-full max-w-[1500px] px-5 pb-6 pt-16 sm:px-10 sm:pb-8">
            {reduced && (
              <h2 id="map-title" className="t-editorial mb-2 text-ivory" style={{ fontSize: "clamp(1.8rem, 3.4vw, 3rem)" }}>
                Every path leads <em className="text-gilded">to a house.</em>
              </h2>
            )}
            <div className="flex items-baseline justify-between gap-4 border-b border-gold/20 pb-3">
              <p className="t-editorial text-[clamp(1.4rem,2.6vw,2.2rem)] italic text-ivory">Choose your wing.</p>
              <p className="t-ui hidden text-[0.72rem] tracking-[0.08em] text-parchment/55 sm:block">Pass your wand over the parchment. Some ink only shows itself to the curious.</p>
            </div>
            <div className="mt-2">
              <MapNavigation active={active} onHover={onHover} onSelect={onSelect} compact={mobile} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
