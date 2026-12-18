"use client";

import { useEffect, useId, useRef, useState } from "react";
import { audio, sfx } from "@/lib/audio";
import { useExperience } from "@/stores/experience";

/** Keeps the procedural audio engine in sync with the user's sound settings. */
export function AudioSync() {
  const sound = useExperience((s) => s.sound);
  useEffect(() => {
    if (!audio) return;
    audio.setLevels(sound.ambience, sound.effects);
  }, [sound.ambience, sound.effects]);
  useEffect(() => {
    if (!audio) return;
    if (sound.enabled) void audio.enable();
    else audio.disable();
  }, [sound.enabled]);
  return null;
}

/**
 * Sound toggle with independent ambience and effects levels.
 * Sound is always off until the visitor turns it on.
 */
export function SoundToggle({ compact = false }: { compact?: boolean }) {
  const sound = useExperience((s) => s.sound);
  const setSound = useExperience((s) => s.setSound);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const levelsBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      levelsBtn.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative flex items-center">
      <button
        type="button"
        onClick={() => {
          const next = !sound.enabled;
          setSound({ enabled: next });
          if (next) window.setTimeout(() => sfx("wand"), 250);
        }}
        aria-pressed={sound.enabled}
        aria-label={sound.enabled ? "Turn sound off" : "Turn sound on"}
        className="group flex h-10 items-center gap-2 px-2 text-parchment/80 hover:text-ivory"
      >
        <span className="flex h-4 items-end gap-[3px]" aria-hidden>
          {[0.5, 1, 0.7, 0.85].map((h, i) => (
            <span
              key={i}
              className="w-px bg-current transition-all duration-500"
              style={{
                height: sound.enabled ? `${h * 100}%` : "20%",
                animation: sound.enabled ? `sound-bar 1.${i + 1}s ease-in-out ${i * 0.15}s infinite alternate` : "none",
              }}
            />
          ))}
        </span>
        {!compact && <span className="t-eyebrow text-[0.55rem]">{sound.enabled ? "Sound on" : "Sound off"}</span>}
      </button>
      <button
        ref={levelsBtn}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Sound levels"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-6 items-center justify-center text-parchment/50 hover:text-ivory"
      >
        <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden>
          <path d="M1 1l3.5 3.5L8 1" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
      {open && (
        <div id={panelId} className={`absolute right-0 ${compact ? "bottom-full mb-3" : "top-full mt-3"} w-60 border border-gold/25 bg-obsidian/95 p-5 shadow-2xl backdrop-blur-md`}>
          <p className="t-eyebrow mb-4 text-[0.6rem] text-gold">Sound levels</p>
          {(
            [
              ["ambience", "Chamber ambience"],
              ["effects", "Magical effects"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="mb-4 block last:mb-0">
              <span className="t-ui mb-2 flex justify-between text-xs text-parchment/80">
                {label}
                <span className="tabular-nums text-parchment/70">{Math.round(sound[key] * 100)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={sound[key]}
                onChange={(e) => setSound({ [key]: Number(e.target.value) })}
                className="w-full accent-[#b89b59]"
              />
            </label>
          ))}
          {!sound.enabled && <p className="t-ui mt-3 text-[0.7rem] text-parchment/70">Sound is currently off.</p>}
        </div>
      )}
      <style>{`@keyframes sound-bar { from { transform: scaleY(0.4); } to { transform: scaleY(1); } } [aria-pressed] span span { transform-origin: bottom; }`}</style>
    </div>
  );
}
