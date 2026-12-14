"use client";

import { Fragment, useEffect, useRef, type ElementType } from "react";

/** Adds `onClass` to the element once it is in view (one shot). */
export function useInView<T extends HTMLElement | SVGElement>(onClass: string, threshold = 0.35) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add(onClass);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onClass, threshold]);
  return ref;
}

/** Text that appears letter by letter, as if a quill were writing it in ink. */
export function InkWrite({ text, as: Tag = "span", className = "", id, step = 0.045 }: { text: string; as?: ElementType; className?: string; id?: string; step?: number }) {
  const ref = useInView<HTMLElement>("is-on");
  const words = text.split(" ");
  const offsets = words.map((_, w) => words.slice(0, w).reduce((sum, x) => sum + x.length, 0));
  return (
    <Tag ref={ref} id={id} className={`ink-write ${className}`} aria-label={text}>
      {words.map((word, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span aria-hidden className="ink-word">
            {Array.from(word).map((ch, i) => (
              <span key={i} style={{ transitionDelay: `${((offsets[w] + i) * step).toFixed(3)}s` }}>
                {ch}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
