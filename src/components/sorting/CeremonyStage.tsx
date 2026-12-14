"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArcaneBackdrop } from "@/components/legacy/ArcaneBackdrop";
import { playWhileVisible } from "@/components/legacy/motion";
import { CodexOpening } from "@/components/disciplines/DisciplinesCodex";
import { ArmillaryFallback, SortingExperience } from "./SortingExperience";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const GOLD = "#d9bf7f";
/** The armillary's size on a wide screen (matches the Sorting Ceremony's artefact). */
const SIZE = 230;
/** The parts that move on their own, in both armillaries (same order in each). */
const MOVING = ["[data-float]", "[data-spin]", "[data-ring]", "[data-orbit]"];

/** Put the tween on `to` at the same point of its loop as the tween on `from`. */
function alignMotion(from: Element, to: Element) {
  const s = gsap.getTweensOf(from)[0];
  const d = gsap.getTweensOf(to)[0];
  if (!s || !d?.parent) return;
  d.startTime(d.parent.rawTime() - s.totalTime() / d.timeScale());
}

/**
 * One stage for two scenes. The codex constellation and the Sorting Ceremony play
 * in front of the SAME great rune circle and around the SAME object:
 *  1. the fifteen stars fall into the centre and light an orb;
 *  2. golden rings grow out of the orb and it becomes the armillary, in place;
 *  3. as the ceremony arrives, that armillary glides to its place above the
 *     ceremony's title, where the ceremony's own artefact takes over seamlessly.
 * The circle draws in while the stars gather and opens out as the ceremony arrives.
 */
export function CeremonyStage() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const opening = el.querySelector<HTMLElement>("[data-ceremony-opening]");
      const sorting = el.querySelector<HTMLElement>("[data-ceremony-sorting]");
      // Only the rune rings turn: rotating the whole backdrop would turn its clipping box too.
      const circle = el.querySelector<HTMLElement>("[data-shared-circle] [data-arcane-circle]");
      const layer = el.querySelector<HTMLElement>("[data-shared-layer]");
      const proxy = el.querySelector<HTMLElement>("[data-proxy]");
      const orb = el.querySelector<HTMLElement>("[data-proxy-orb]");
      const rings = Array.from(el.querySelectorAll<HTMLElement>("[data-proxy-rings]"));
      const intro = el.querySelector<HTMLElement>("[data-codex-intro]");
      if (!opening || !sorting || !circle || !layer || !proxy || !orb || !rings.length || !intro) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const real = sorting.querySelector<HTMLElement>("[data-arrive]");

        // The forming armillary moves exactly like the ceremony's own: it floats, sways,
        // turns its rings and carries its two orbiting moons.
        const q = (s: string) => Array.from(proxy.querySelectorAll(s));
        const idle = gsap.timeline();
        idle.to(q("[data-float]"), { y: -14, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
        idle.to(q("[data-spin]"), { rotate: 8, duration: 7, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
        q("[data-ring]").forEach((r, i) => {
          idle.to(r, { rotation: i % 2 ? -360 : 360, svgOrigin: "100 100", duration: 12 + i * 5, ease: "none", repeat: -1 }, 0);
        });
        q("[data-orbit]").forEach((r, i) => {
          idle.to(r, { rotate: i % 2 ? -360 : 360, duration: 26 + i * 14, ease: "none", repeat: -1 }, 0);
        });
        const idleWatch = playWhileVisible(el, idle);
        // At the swap, the one coming in picks up the motion exactly where the other one is.
        const sync = (from: Element, to: Element) => {
          for (const sel of MOVING) {
            const a = from.querySelectorAll(sel);
            const b = to.querySelectorAll(sel);
            a.forEach((x, i) => b[i] && alignMotion(x, b[i]));
          }
        };

        // The circle draws in while the stars gather, and opens out as the ceremony arrives.
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: opening, start: "bottom 190%", endTrigger: sorting, end: "top top", scrub: 0.8 } })
          .to(circle, { scale: 0.62, rotate: 50, opacity: 0.75, duration: 1, ease: "power1.inOut" })
          .to(circle, { scale: 1, rotate: 90, opacity: 1, duration: 1.2, ease: "power2.out" });

        // 1–2. Orb, then the armillary forming out of it: on the codex's own scroll range,
        // timed to the moment its stars reach the centre.
        const g = Number(intro.dataset.gather) || 0.72;
        gsap.set(proxy, { autoAlpha: 1 });
        gsap.set(orb, { scale: 0, opacity: 0 });
        gsap.set(rings, { scale: 0, rotate: -120, opacity: 0 });
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: intro, start: "top 75%", end: "bottom bottom", scrub: 0.8 } })
          .to({}, { duration: g })
          .to(orb, { scale: 1.25, opacity: 1, duration: 0.07, ease: "back.out(2)" })
          .to(rings, { scale: 1, rotate: 0, opacity: 1, duration: 0.14, ease: "power2.out" }, ">-0.01")
          // the orb sinks into the armillary's own core: one light, moving with the rings
          .to(orb, { scale: 0.42, opacity: 0, duration: 0.12, ease: "power1.inOut" }, "<0.03")
          .to({}, { duration: Math.max(0.01, 1 - g - 0.2) });

        // 3. The hand-off: as the ceremony rises, the armillary glides from the centre
        // of the stage to exactly where the ceremony's artefact sits, then gives way to it.
        let shown: boolean | null = null;
        const show = (realOn: boolean) => {
          if (shown === realOn || !real) return;
          shown = realOn;
          if (realOn) sync(proxy, real);
          else sync(real, proxy);
          gsap.to(real, { autoAlpha: realOn ? 1 : 0, duration: realOn ? 0.35 : 0.01, overwrite: true });
          gsap.to(proxy, { autoAlpha: realOn ? 0 : 1, duration: realOn ? 0.35 : 0.01, overwrite: true });
        };
        show(false);
        // The ceremony does not scroll up into view: while it arrives it is held at the
        // top of the screen (its natural place once it has arrived) and fades in there.
        const shift = sorting.querySelector<HTMLElement>("[data-sorting-shift]");
        const hold = (p: number) => {
          if (!shift) return;
          shift.style.transform = p > 0 && p < 1 ? `translate3d(0, ${(-(1 - p) * window.innerHeight).toFixed(1)}px, 0)` : "";
          shift.style.opacity = String(gsap.utils.clamp(0, 1, (p - 0.45) / 0.45));
        };
        const follow = (p: number) => {
          hold(p);
          if (!real) return;
          // the armillary settles above the title first; the words fade in after it
          const t = gsap.parseEase("power2.inOut")(gsap.utils.clamp(0, 1, p / 0.7));
          const l = layer.getBoundingClientRect();
          const r = real.getBoundingClientRect();
          const dx = r.left + r.width / 2 - (l.left + l.width / 2);
          const dy = r.top + r.height / 2 - (l.top + l.height / 2);
          gsap.set(proxy, { x: dx * t, y: dy * t, scale: 1 + (r.width / SIZE - 1) * t });
          show(p >= 0.995);
        };
        const handoff = ScrollTrigger.create({
          trigger: sorting,
          start: "top bottom",
          end: "top top",
          onUpdate: (self) => follow(self.progress),
        });
        // Measure every trigger with the ceremony in its natural place, then hold it again.
        const unhold = () => {
          if (shift) shift.style.transform = "";
        };
        const rehold = () => follow(handoff.progress);
        ScrollTrigger.addEventListener("refreshInit", unhold);
        ScrollTrigger.addEventListener("refresh", rehold);
        rehold();
        return () => {
          ScrollTrigger.removeEventListener("refreshInit", unhold);
          ScrollTrigger.removeEventListener("refresh", rehold);
          if (shift) shift.style.cssText = "";
          handoff.kill();
          idleWatch.kill();
          idle.kill();
          if (real) gsap.set(real, { clearProps: "opacity,visibility" });
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative bg-obsidian">
      {/* The shared stage: sticky for the length of both scenes, painted behind them. */}
      <div
        aria-hidden="true"
        data-shared-layer
        className="pointer-events-none sticky top-0 -mb-[100svh] h-[100svh] overflow-hidden"
        style={{ background: "radial-gradient(ellipse 70% 55% at 50% 46%, #19140d 0%, #080b09 76%)" }}
      >
        {/* only the engraving turns and draws in; the ground and the vignette stay put */}
        <div data-shared-circle className="absolute inset-0">
          <ArcaneBackdrop glow={GOLD} circle="center" lite base="transparent" />
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_48%,transparent_0%,rgba(8,11,9,0.45)_62%,rgba(8,11,9,0.9)_100%)]" />

        {/* The orb that becomes the armillary (wide screens; hidden until the stars gather). */}
        <div
          data-proxy
          className="invisible absolute left-1/2 top-1/2 opacity-0 will-change-transform"
          style={{ width: SIZE, height: SIZE, marginLeft: -SIZE / 2, marginTop: -SIZE / 2 }}
        >
          <div className="absolute inset-[-30%] rounded-full" style={{ background: `radial-gradient(circle, ${GOLD}40 0%, ${GOLD}12 40%, transparent 70%)` }} />
          {/* Orbiting rings: flat circles laid back in 3D, as on the ceremony's artefact */}
          <div data-proxy-rings className="absolute inset-0 will-change-transform">
            <div className="absolute inset-[-34%] [perspective:700px]">
              {[
                { tilt: "rotateX(72deg) rotateY(-14deg)", inset: "0%", dash: "1 7", r: 3.2 },
                { tilt: "rotateX(66deg) rotateY(22deg)", inset: "12%", dash: "0", r: 2.4 },
              ].map((ring, i) => (
                <div key={i} className="absolute [transform-style:preserve-3d]" style={{ inset: ring.inset, transform: ring.tilt }}>
                  <div data-orbit className="h-full w-full will-change-transform">
                    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
                      <circle cx="50" cy="50" r="48" fill="none" stroke={GOLD} strokeOpacity={i ? 0.22 : 0.4} strokeWidth="0.5" strokeDasharray={ring.dash} />
                      <circle cx="50" cy="2" r={ring.r * 0.5} fill="#fff4d6" />
                      <circle cx="50" cy="2" r={ring.r * 1.6} fill={GOLD} opacity="0.25" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* The armillary and the orb it grows from float together, so there is only ever one light. */}
          <div data-float className="absolute inset-0 will-change-transform">
            <div data-proxy-rings className="absolute inset-0 will-change-transform">
              <div data-spin className="h-full w-full will-change-transform">
                <ArmillaryFallback color={GOLD} uid="proxy-arm" />
              </div>
            </div>
            <div
              data-proxy-orb
              className="absolute inset-[18%] rounded-full will-change-transform"
              style={{ background: "radial-gradient(circle, #fffaf0 0%, #ffe9b0 12%, #f1d48c 24%, rgba(217,191,127,0.45) 40%, rgba(217,191,127,0.1) 58%, transparent 72%)" }}
            />
          </div>
        </div>
      </div>
      {/* soft seam from the section above */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-40 bg-gradient-to-b from-obsidian to-transparent" />

      <div data-ceremony-opening className="relative z-[2]">
        <CodexOpening />
      </div>
      <div data-ceremony-sorting className="relative z-[2]">
        <div data-sorting-shift>
          <SortingExperience />
        </div>
      </div>
    </div>
  );
}
