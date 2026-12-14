"use client";

import { useRef } from "react";
import { gsap } from "./gsap";

import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, travel, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const WIRES = [
  { d: "M96 196 C 130 196, 120 186, 158 186", color: "accent" },
  { d: "M96 214 C 128 214, 126 206, 158 206", color: "#d9c085" },
  { d: "M88 292 C 128 292, 120 246, 158 246", color: "#e1cb97" },
  { d: "M88 306 C 136 306, 132 266, 158 266", color: "accent" },
  { d: "M282 206 C 320 206, 320 236, 360 236", color: "#d9c085" },
  { d: "M282 226 C 318 226, 316 256, 360 256", color: "#e1cb97" },
] as const;

const READINGS = ["23.4°C", "61%", "112cm", "ON", "24.1°C", "58%", "97cm", "OFF"];

export function IotVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("iot");
  const ref = useRef<HTMLDivElement>(null);
  const uplink = useRef<SVGPathElement>(null);
  const wireRefs = useRef<(SVGPathElement | null)[]>([]);
  const readout = useRef<SVGTextElement>(null);

  useVisualLoop(ref, (tl, also) => {
    const up = uplink.current;
    if (!up) return;
    // assemble the exploded parts once
    also(
      gsap
        .timeline()
        .from(".iot-part", { x: (i) => [-40, -46, 44][i] ?? 0, y: (i) => [-10, 30, 10][i] ?? 0, opacity: 0, duration: 1, ease: "expo", stagger: 0.12 })
        .from(".iot-wire", { drawSVG: "0%", duration: 0.9, ease: "power2.inOut", stagger: 0.06 }, 0.4),
    );
    // free running blink of board LEDs
    also(gsap.to(".iot-led", { opacity: 0.15, duration: 0.18, repeat: -1, yoyo: true, repeatDelay: 0.5, stagger: 0.3, ease: "steps(1)" }));

    tl.fromTo(".iot-wifi", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.15, ease: "power2.out", transformOrigin: "50% 100%" }, 0)
      .to(".iot-wifi", { opacity: 0, duration: 0.5, stagger: 0.15 }, 0.7);

    gsap.utils.toArray<SVGElement>(".iot-pkt", ref.current).forEach((p, i) => {
      travel(tl, p, up, 0.2 + i * 0.35, 1.4, { autoRotate: true, ease: "power1.inOut" });
    });

    wireRefs.current.forEach((w, i) => {
      if (w) travel(tl, `.iot-cur-${i}`, w, (i % 3) * 0.3, 0.9);
    });

    tl.to(".iot-cloud-glow", { opacity: 0.9, duration: 0.25, yoyo: true, repeat: 1 }, 1.5)
      .to(".iot-cloud-glow", { opacity: 0.9, duration: 0.25, yoyo: true, repeat: 1 }, 2.2);

    let k = 0;
    tl.call(() => {
      if (readout.current) readout.current.textContent = READINGS[k++ % READINGS.length];
    }, undefined, 1.6);
    tl.to({}, { duration: 0.6 }, 2.6);
    return 0.45;
  });

  const col = (c: string) => (c === "accent" ? accent : c);

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-pcb`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1b150d" />
            <stop offset="1" stopColor="#0e0c08" />
          </linearGradient>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0" stopColor={accent} stopOpacity="0.6" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* uplink to cloud */}
        <path ref={uplink} d="M222 146 C 240 80, 320 120, 386 84" fill="none" stroke={accent} strokeOpacity="0.25" strokeDasharray="3 6" />

        {/* cloud */}
        <g>
          <circle className="iot-cloud-glow" cx="392" cy="70" r="70" fill={`url(#${id}-glow)`} opacity="0.25" />
          <path
            d="M352 94 h78 a22 22 0 0 0 0 -44 a30 30 0 0 0 -56 -10 a24 24 0 0 0 -22 54 z"
            fill="#0e0c07"
            stroke={accent}
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
          {!mini && (
            <>
              <text x="392" y="70" textAnchor="middle" fontSize="9" fill={MUTED} className="font-editorial" letterSpacing="1.5">
                MQTT
              </text>
              <text ref={readout} x="392" y="86" textAnchor="middle" fontSize="12" fill={FG} className="font-editorial">
                23.4°C
              </text>
            </>
          )}
        </g>

        {/* packets */}
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} className="iot-pkt" x="-5" y="-3.5" width="10" height="7" rx="1.5" fill={i % 2 ? "#e1cb97" : accent} opacity="0" />
        ))}

        {/* wires */}
        {WIRES.map((w, i) => (
          <g key={i}>
            <path
              ref={(el) => {
                wireRefs.current[i] = el;
              }}
              className="iot-wire"
              d={w.d}
              fill="none"
              stroke={col(w.color)}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.85"
            />
            <circle className={`iot-cur-${i}`} r="3" fill="#fbf5e6" opacity="0" />
          </g>
        ))}

        {/* board */}
        <g>
          <rect x="150" y="150" width="140" height="160" rx="8" fill={`url(#${id}-pcb)`} stroke={accent} strokeOpacity="0.45" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i}>
              <rect x="154" y={176 + i * 10} width="6" height="6" rx="1" fill="#c5a969" />
              <rect x="280" y={176 + i * 10} width="6" height="6" rx="1" fill="#c5a969" />
            </g>
          ))}
          {/* module shield */}
          <rect x="172" y="158" width="96" height="76" rx="3" fill="#1a150d" stroke={LINE2} />
          <rect x="178" y="176" width="84" height="52" rx="2" fill="#211a10" stroke={LINE} />
          <path d="M180 166 h10 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6 h10" fill="none" stroke="#c5a969" strokeWidth="1.6" />
          {!mini && (
            <>
              <text x="220" y="200" textAnchor="middle" fontSize="11" fontWeight="700" fill={FG} fillOpacity="0.85" className="font-editorial" letterSpacing="1.5">
                ESP32
              </text>
              <text x="220" y="214" textAnchor="middle" fontSize="6.5" fill={MUTED} className="font-editorial" letterSpacing="1.2">
                WROOM · 240MHz
              </text>
            </>
          )}
          {/* chips + leds */}
          <rect x="190" y="248" width="26" height="22" rx="2" fill="#14100a" stroke={LINE2} />
          <rect x="226" y="252" width="16" height="14" rx="1.5" fill="#14100a" stroke={LINE2} />
          <circle className="iot-led" cx="256" cy="256" r="3" fill={accent} />
          <circle className="iot-led" cx="266" cy="256" r="3" fill="#b8493f" />
          <rect x="204" y="292" width="32" height="18" rx="3" fill="#bda162" stroke={LINE2} />
          {/* wifi arcs */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              className="iot-wifi"
              d={`M${222 - 10 - i * 8} ${146 - i * 2} a ${10 + i * 8} ${10 + i * 8} 0 0 1 ${20 + i * 16} 0`}
              fill="none"
              stroke={accent}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0"
            />
          ))}
        </g>

        {/* temp/humidity sensor */}
        <g className="iot-part">
          <rect x="40" y="170" width="56" height="68" rx="5" fill="#816a3d" fillOpacity="0.2" stroke="#aa8e52" strokeOpacity="0.7" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={48 + (i % 4) * 11} y={178 + Math.floor(i / 4) * 11} width="7" height="7" rx="1.5" fill="#aa8e52" fillOpacity="0.35" />
          ))}
          {!mini && (
            <text x="68" y="230" textAnchor="middle" fontSize="7" fill={MUTED} className="font-editorial" letterSpacing="1">
              DHT22
            </text>
          )}
        </g>
        {/* ultrasonic */}
        <g className="iot-part">
          <rect x="10" y="274" width="78" height="44" rx="5" fill="#15110b" stroke="#e1cb97" strokeOpacity="0.6" />
          {[30, 68].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="296" r="15" fill="#19140d" stroke={LINE2} />
              <circle cx={cx} cy="296" r="9" fill="#0c0a06" stroke={DIM} strokeDasharray="1.5 1.5" />
            </g>
          ))}
        </g>
        {/* relay + bulb */}
        <g className="iot-part">
          <rect x="360" y="220" width="86" height="50" rx="5" fill="#15110b" stroke="#d9c085" strokeOpacity="0.6" />
          <rect x="370" y="230" width="34" height="30" rx="2" fill="#715d35" fillOpacity="0.5" />
          <circle cx="426" cy="245" r="10" fill="#d9c085" opacity="0.9" className="iot-led" />
          {!mini && (
            <text x="403" y="288" textAnchor="middle" fontSize="7" fill={MUTED} className="font-editorial" letterSpacing="1">
              RELAY · LAMP
            </text>
          )}
        </g>
      </svg>
    </div>
  );
}
