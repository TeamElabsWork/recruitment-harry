"use client";

import { Quill } from "./Drawn";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import gsap from "gsap";
import { HOUSES, type HouseId } from "@/config/houses";
import { RECRUITMENT, YEARS_OF_STUDY } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { sfx } from "@/lib/audio";
import {
  applicationSchema,
  houseName,
  STEP_FIELDS,
  type Application,
  type ApplicationInput,
} from "@/lib/validation/application";
import { CharCount, DiaryField, InkError, fid, fieldAria } from "./DiaryField";

export interface Receipt {
  reference: string;
  name: string;
  house: HouseId;
}

const DRAFT_KEY = "elabs-diary-draft";

const STEPS = [
  { numeral: "I", title: "The Name You Write", line: "Every chapter begins with a name. Tell us who you are, and how the recruitment team can reach you." },
  { numeral: "II", title: "Your House", line: "Choose the house whose craft calls to you, then the disciplines you wish to pursue within it." },
  { numeral: "III", title: "Your Abilities", line: "Skills you already have and skills you are still learning. Both count, and nobody arrives finished." },
  { numeral: "IV", title: "Your Reasons", line: "In your own words: why E Labs, and what you hope to learn and build here." },
  { numeral: "V", title: "Seal the Page", line: "Read your entries once more. Nothing leaves this diary until you seal the page." },
] as const;

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "error"; message: string };

function stepOf(field: string) {
  const i = STEP_FIELDS.findIndex((fields) => (fields as readonly string[]).includes(field));
  return i < 0 ? 4 : i;
}

export function RegistrationForm({ onSubmitted, active }: { onSubmitted: (r: Receipt) => void; active: boolean }) {
  const selectedHouse = useExperience((s) => s.selectedHouse);
  const selectHouse = useExperience((s) => s.selectHouse);
  const recommendedHouse = useExperience((s) => s.recommendedHouse);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);

  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(0);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const turnTl = useRef<gsap.core.Timeline | null>(null);
  // Where focus goes once a new page is shown: its heading, or a field with an error.
  const pendingFocus = useRef<string | null>(null);
  const rootRef = useRef<HTMLFormElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLDivElement>(null);
  const firstPaint = useRef(true);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    getValues,
    setError,
    reset,
    formState: { errors },
  } = useForm<ApplicationInput, unknown, Application>({
    resolver: zodResolver(applicationSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      rollNumber: "",
      email: "",
      phone: "",
      branch: "",
      subdomains: [],
      skills: "",
      experience: "",
      projects: "",
      portfolio: "",
      interests: "",
      whyJoin: "",
      learn: "",
      contribute: "",
    },
  });

  const house = useWatch({ control, name: "house" });
  const values = useWatch({ control });

  // Restore a draft from this browser session (never persisted beyond the tab).
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) reset({ ...getValues(), ...JSON.parse(raw), consent: undefined });
    } catch {
      /* ignore corrupt drafts */
    }
  }, [reset, getValues]);

  // Save the draft as the applicant writes (consent is never pre-filled).
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { consent, ...rest } = values;
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
      } catch {
        /* storage may be unavailable */
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [values]);

  // A house chosen elsewhere on the page (house showcase, sorting) pre-selects it here.
  useEffect(() => {
    if (selectedHouse && selectedHouse !== getValues("house")) {
      setValue("house", selectedHouse, { shouldDirty: true });
      setValue("subdomains", []);
    }
  }, [selectedHouse, getValues, setValue]);

  /* ----------------------------------------------------------- page turning */

  const goTo = useCallback(
    (to: number) => {
      if (to === step) return;
      // A click during a page turn finishes that turn at once instead of being dropped.
      turnTl.current?.progress(1).kill();
      turnTl.current = null;
      if (!pendingFocus.current) pendingFocus.current = "heading";
      setStatus((s) => (s.kind === "error" ? { kind: "idle" } : s));
      const forward = to > step;
      setStep(to);
      sfx("page");
      const leaf = leafRef.current;
      const desktop = window.matchMedia("(min-width: 900px)").matches;
      if (reducedMotion || !leaf) {
        setShown(to);
        return;
      }
      const pages = [leftRef.current, rightRef.current].filter(Boolean);
      const tl = gsap.timeline({
        onComplete: () => {
          if (turnTl.current === tl) turnTl.current = null;
        },
      });
      turnTl.current = tl;
      tl.to(pages.map((p) => p!.querySelectorAll("[data-ink]")), { opacity: 0, duration: 0.22, ease: "power1.in", stagger: 0.015 });
      if (desktop) {
        gsap.set(leaf, {
          display: "block",
          left: forward ? "50%" : "0%",
          transformOrigin: forward ? "left center" : "right center",
          rotateY: 0,
        });
        tl.to(leaf, { rotateY: forward ? -180 : 180, duration: 0.9, ease: "power2.inOut" }, "-=0.05");
        tl.call(() => setShown(to), [], "-=0.45");
        tl.set(leaf, { display: "none" });
      } else {
        tl.to(rightRef.current, { xPercent: forward ? -6 : 6, opacity: 0, duration: 0.25, ease: "power1.in" });
        tl.call(() => setShown(to));
        tl.fromTo(rightRef.current, { xPercent: forward ? 6 : -6, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.4, ease: "power2.out" });
      }
      // Bring the diary top into view on small screens, where pages are tall.
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < -40) rootRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" }) // scroll-mt keeps it clear of the nav;
    },
    [step, reducedMotion],
  );

  // Ink appears on the new page.
  useLayoutEffect(() => {
    if (firstPaint.current && !active) return;
    firstPaint.current = false;
    const targets = [leftRef.current, rightRef.current].flatMap((p) => (p ? Array.from(p.querySelectorAll("[data-ink]")) : []));
    if (reducedMotion) {
      gsap.set(targets, { opacity: 1, clearProps: "clipPath" });
      return;
    }
    const tween = gsap.fromTo(
      targets,
      { opacity: 0, clipPath: "inset(0 100% 0 0)" },
      { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.85, ease: "power2.out", stagger: 0.07, clearProps: "clipPath" },
    );
    return () => {
      tween.kill();
    };
  }, [shown, active, reducedMotion]);

  // Move focus onto the new page, so keyboard and screen reader users aren't
  // dropped to <body> when the button they pressed disappears.
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const id = window.setTimeout(
      () => {
        const root = rootRef.current;
        if (!root) return;
        const el =
          target === "heading"
            ? Array.from(root.querySelectorAll<HTMLElement>("[data-step-heading]")).find((h) => h.offsetParent)
            : document.getElementById(target) ?? root.querySelector<HTMLElement>(`[name="${target}"]`);
        el?.focus({ preventScroll: true });
      },
      reducedMotion ? 0 : 500,
    );
    return () => window.clearTimeout(id);
  }, [shown, reducedMotion]);

  async function next() {
    const fields = [...STEP_FIELDS[step]] as FieldPath<ApplicationInput>[];
    const ok = await trigger(fields, { shouldFocus: true });
    if (ok) goTo(step + 1);
    else sfx("click");
  }

  /* ------------------------------------------------------------- submission */

  async function send(data: Application) {
    if (status.kind === "sending") return;
    setStatus({ kind: "sending" });
    const honeypot = (rootRef.current?.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    try {
      const res = await fetch("/api/recruitment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website: honeypot }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        name?: string;
        message?: string;
        fields?: Record<string, string>;
      };
      if (res.ok && body.ok && body.reference) {
        sessionStorage.removeItem(DRAFT_KEY);
        setStatus({ kind: "idle" });
        onSubmitted({ reference: body.reference, name: body.name || data.fullName.split(/\s+/)[0], house: data.house });
        return;
      }
      if (body.fields) {
        let firstStep = 4;
        for (const [field, message] of Object.entries(body.fields)) {
          setError(field as FieldPath<ApplicationInput>, { type: "server", message });
          firstStep = Math.min(firstStep, stepOf(field));
        }
        if (firstStep < 4) {
          const firstField = Object.keys(body.fields).find((f) => stepOf(f) === firstStep);
          if (firstField && firstStep !== step) pendingFocus.current = fid(firstField);
          goTo(firstStep);
        }
      }
      setStatus({ kind: "error", message: body.message ?? "The archive could not record your application. Please try again." });
    } catch {
      setStatus({ kind: "error", message: "The diary could not reach the archive. Check your connection and try again." });
    }
  }

  function invalid(errs: Partial<Record<string, unknown>>) {
    const first = Object.keys(errs)[0];
    if (first) {
      const s = stepOf(first);
      if (s !== step) {
        pendingFocus.current = fid(first);
        goTo(s);
      }
    }
    sfx("click");
  }

  /* ------------------------------------------------------------------ views */

  const meta = STEPS[shown];
  const e = (k: keyof ApplicationInput) => errors[k]?.message as string | undefined;
  const houseDef = HOUSES.find((h) => h.id === house);

  return (
    <form
      ref={rootRef}
      noValidate
      onSubmit={(ev) => void handleSubmit(send, invalid)(ev)}
      onKeyDown={(ev) => {
        const t = ev.target as HTMLElement;
        if (ev.key === "Enter" && t.tagName === "INPUT" && (t as HTMLInputElement).type !== "checkbox" && step < 4) {
          ev.preventDefault();
          void next();
        }
      }}
      aria-label="Recruitment application"
      className="relative grid min-h-[min(760px,88svh)] scroll-mt-24 [perspective:2600px] min-[900px]:grid-cols-2"
    >
      {/* Left page: chapter heading and bookmarks */}
      <div ref={leftRef} className="diary-page diary-page-left hidden flex-col px-10 py-12 min-[900px]:flex lg:px-14">
        <Bookmarks step={step} shown={shown} onPick={(i) => i < step && goTo(i)} />
        <div className="mt-12 flex-1">
          <p data-ink className="font-[family-name:var(--font-display)] text-5xl text-gold-deep">
            {meta.numeral}
          </p>
          <h3 data-ink data-step-heading tabIndex={-1} className="t-editorial mt-4 focus:outline-none text-[2.4rem] font-medium leading-[1.05] text-ink">
            {meta.title}
          </h3>
          <p data-ink className="t-narrative mt-5 max-w-[30ch] text-[1.05rem] text-ink/75">
            {meta.line}
          </p>
          {shown === 1 && houseDef && (
            <p data-ink className="t-editorial mt-8 max-w-[28ch] text-xl italic" style={{ color: houseDef.palette.primary }}>
              &ldquo;{houseDef.tagline}&rdquo;
            </p>
          )}
        </div>
        <div data-ink className="relative mt-10">
          <p className={`max-w-[34ch] font-[family-name:var(--font-narrative)] text-[0.88rem] italic leading-relaxed text-ink/72 ${shown === 4 ? "invisible" : ""}`}>
            {RECRUITMENT.privacyNote}
          </p>
          <Quill className="pointer-events-none absolute -bottom-10 -right-10 w-44 rotate-[-18deg] opacity-90 mix-blend-multiply" />
        </div>
      </div>

      {/* Right page: the questions */}
      <div ref={rightRef} className="diary-page diary-page-right flex flex-col px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
        <div className="min-[900px]:hidden">
          <Bookmarks step={step} shown={shown} onPick={(i) => i < step && goTo(i)} compact />
          <p data-ink className="mt-7 font-[family-name:var(--font-display)] text-3xl text-gold-deep">
            {meta.numeral}
          </p>
          <h3 data-ink data-step-heading tabIndex={-1} className="t-editorial mt-1 focus:outline-none text-[2rem] font-medium leading-tight text-ink">
            {meta.title}
          </h3>
          <p data-ink className="t-narrative mt-2 text-base text-ink/75">
            {meta.line}
          </p>
        </div>

        <div className="mt-7 flex-1 min-[900px]:mt-2" aria-live="off">
          {shown === 0 && (
            <fieldset className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              <legend className="sr-only">Your details</legend>
              <DiaryField id="fullName" label="Full name" error={e("fullName")} className="sm:col-span-2">
                <input {...register("fullName")} {...fieldAria("fullName", e("fullName"))} autoComplete="name" className="diary-input" placeholder="As it appears on your student ID" />
              </DiaryField>
              <DiaryField id="rollNumber" label="Roll number" error={e("rollNumber")}>
                <input {...register("rollNumber")} {...fieldAria("rollNumber", e("rollNumber"))} autoComplete="off" className="diary-input" />
              </DiaryField>
              <DiaryField id="year" label="Year of study" error={e("year")}>
                <select {...register("year")} {...fieldAria("year", e("year"))} className="diary-input" defaultValue="">
                  <option value="" disabled>
                    Choose…
                  </option>
                  {YEARS_OF_STUDY.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </DiaryField>
              <DiaryField id="email" label="Email" error={e("email")}>
                <input {...register("email")} {...fieldAria("email", e("email"))} type="email" inputMode="email" autoComplete="email" className="diary-input" />
              </DiaryField>
              <DiaryField id="phone" label="Phone" error={e("phone")}>
                <input {...register("phone")} {...fieldAria("phone", e("phone"))} type="tel" inputMode="tel" autoComplete="tel" className="diary-input" />
              </DiaryField>
              <DiaryField id="branch" label="Branch / programme" error={e("branch")} className="sm:col-span-2">
                <input {...register("branch")} {...fieldAria("branch", e("branch"))} className="diary-input" placeholder="e.g. Electronics and Communication" />
              </DiaryField>
            </fieldset>
          )}

          {shown === 1 && (
            <div className="space-y-9">
              {recommendedHouse && recommendedHouse !== house && (
                <p data-ink className="t-narrative text-[1rem] italic text-ink/75">
                  The sorting artefact leaned towards {houseName(recommendedHouse)}.{" "}
                  <button
                    type="button"
                    className="underline decoration-gold-deep underline-offset-4 hover:text-ink"
                    onClick={() => {
                      setValue("house", recommendedHouse, { shouldValidate: true });
                      setValue("subdomains", []);
                      selectHouse(recommendedHouse);
                    }}
                  >
                    Choose it
                  </button>
                </p>
              )}
              <Controller
                control={control}
                name="house"
                render={({ field }) => (
                  <fieldset data-ink aria-describedby={e("house") ? "apply-house-error" : undefined}>
                    <legend className="diary-label mb-4">House</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {HOUSES.map((h, hi) => {
                        const on = field.value === h.id;
                        return (
                          <label
                            key={h.id}
                            data-cursor-house={h.id}
                            className="group relative flex cursor-pointer flex-col gap-1 border px-4 py-3.5 transition-[border-color,background-color,box-shadow] duration-300 focus-within:ring-2 focus-within:ring-gold-deep/60"
                            style={{
                              borderColor: on ? h.palette.primary : "rgba(42,29,16,0.22)",
                              backgroundColor: on ? "rgba(255,248,230,0.45)" : "transparent",
                              boxShadow: on ? `inset 3px 0 0 ${h.palette.primary}` : undefined,
                            }}
                          >
                            <input
                              type="radio"
                              id={hi === 0 ? fid("house") : undefined}
                              ref={hi === 0 ? field.ref : undefined}
                              aria-describedby={e("house") ? "apply-house-error" : undefined}
                              name={field.name}
                              value={h.id}
                              checked={on}
                              onBlur={field.onBlur}
                              onChange={() => {
                                if (field.value !== h.id) setValue("subdomains", []);
                                field.onChange(h.id);
                                selectHouse(h.id);
                                sfx("click");
                              }}
                              className="sr-only"
                            />
                            <span className="flex items-baseline gap-3">
                              <span className="font-[family-name:var(--font-display)] text-sm" style={{ color: h.palette.primary }}>
                                {h.numeral}
                              </span>
                              <span className="t-editorial text-xl font-semibold text-ink">House of {h.name}</span>
                            </span>
                            <span className="t-narrative pl-7 text-[0.92rem] italic leading-snug text-ink/68">{h.tagline}</span>
                            {on && (
                              <span aria-hidden className="absolute right-3 top-3 h-3 w-3 rounded-full" style={{ background: h.palette.primary, boxShadow: `0 0 0 3px rgba(255,248,230,.6)` }} />
                            )}
                          </label>
                        );
                      })}
                    </div>
                    <div role="alert">{e("house") && <InkError id="apply-house-error">{e("house")}</InkError>}</div>
                  </fieldset>
                )}
              />

              {houseDef && (
                <Controller
                  control={control}
                  name="subdomains"
                  render={({ field }) => {
                    const chosen = field.value ?? [];
                    return (
                      <fieldset data-ink aria-describedby={e("subdomains") ? "apply-subdomains-error" : "apply-subdomains-hint"}>
                        <legend className="diary-label mb-1">Disciplines within the house</legend>
                        <p id="apply-subdomains-hint" className="mb-4 font-[family-name:var(--font-narrative)] text-[0.9rem] italic text-ink/72">
                          Choose up to four. No gatekeeping: each discipline looks for curiosity and follow-through.
                        </p>
                        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                          {houseDef.domains.map((d, di) => {
                            const on = chosen.includes(d.id);
                            return (
                              <label key={d.id} className="flex cursor-pointer items-start gap-3">
                                <input
                                  type="checkbox"
                                  id={di === 0 ? fid("subdomains") : undefined}
                                  ref={di === 0 ? field.ref : undefined}
                                  aria-invalid={!!e("subdomains") || undefined}
                                  checked={on}
                                  onBlur={field.onBlur}
                                  onChange={() => {
                                    field.onChange(on ? chosen.filter((x) => x !== d.id) : [...chosen, d.id]);
                                    sfx("click");
                                  }}
                                  className="peer sr-only"
                                />
                                <span
                                  aria-hidden
                                  className="mt-1 grid h-4 w-4 shrink-0 place-items-center border border-ink/50 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-deep/60"
                                  style={{ background: on ? houseDef.palette.primary : "transparent", borderColor: on ? houseDef.palette.primary : undefined }}
                                >
                                  {on && (
                                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                      <path d="M1 4l2.6 2.6L9 1" stroke="#f2e9d7" strokeWidth="1.5" />
                                    </svg>
                                  )}
                                </span>
                                <span>
                                  <span className="t-editorial block text-lg font-semibold leading-tight text-ink">{d.label}</span>
                                  <span className="t-narrative block text-[0.88rem] leading-snug text-ink/72">{d.blurb}</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <div role="alert">{e("subdomains") && <InkError id="apply-subdomains-error">{e("subdomains")}</InkError>}</div>
                        {/* What the chosen domains look for (E-Labs Domain Prerequisites) */}
                        {houseDef.domains
                          .filter((d) => chosen.includes(d.id))
                          .map((d) => (
                            <div key={`pre-${d.id}`} className="mt-5 border-l-2 pl-4" style={{ borderColor: houseDef.palette.primary }}>
                              <p className="diary-label !text-[0.58rem]">{d.label} looks for</p>
                              <ul className="t-narrative mt-1.5 space-y-0.5 text-[0.86rem] leading-snug text-ink/72">
                                {d.prerequisites.map((p) => (
                                  <li key={p}>· {p}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                      </fieldset>
                    );
                  }}
                />
              )}
            </div>
          )}

          {shown === 2 && (
            <div className="grid gap-y-7">
              <DiaryField id="skills" label="Skills" error={e("skills")} counter={<CharCount value={values.skills} max={600} />} hint="Languages, tools, crafts: whatever you can already do, at any level.">
                <textarea {...register("skills")} {...fieldAria("skills", e("skills"), true)} rows={3} className="diary-input" />
              </DiaryField>
              <DiaryField id="experience" label="Experience" optional error={e("experience")} counter={<CharCount value={values.experience} max={1200} />}>
                <textarea {...register("experience")} {...fieldAria("experience", e("experience"))} rows={2} className="diary-input" placeholder="Clubs, internships, competitions, freelance work…" />
              </DiaryField>
              <DiaryField id="projects" label="Projects" optional error={e("projects")} counter={<CharCount value={values.projects} max={1200} />}>
                <textarea {...register("projects")} {...fieldAria("projects", e("projects"))} rows={2} className="diary-input" placeholder="Something you made, and what it taught you" />
              </DiaryField>
              <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
                <DiaryField id="portfolio" label="Portfolio / GitHub link" optional error={e("portfolio")}>
                  <input {...register("portfolio")} {...fieldAria("portfolio", e("portfolio"))} type="url" inputMode="url" className="diary-input" placeholder="https://" />
                </DiaryField>
                <DiaryField id="interests" label="Interests" optional error={e("interests")}>
                  <input {...register("interests")} {...fieldAria("interests", e("interests"))} className="diary-input" placeholder="What you are curious about" />
                </DiaryField>
              </div>
            </div>
          )}

          {shown === 3 && (
            <div className="grid gap-y-7">
              <DiaryField id="whyJoin" label="Why do you want to join E Labs?" error={e("whyJoin")} counter={<CharCount value={values.whyJoin} max={1500} />}>
                <textarea {...register("whyJoin")} {...fieldAria("whyJoin", e("whyJoin"))} rows={4} className="diary-input" />
              </DiaryField>
              <DiaryField id="learn" label="What do you hope to learn?" error={e("learn")} counter={<CharCount value={values.learn} max={1200} />}>
                <textarea {...register("learn")} {...fieldAria("learn", e("learn"))} rows={3} className="diary-input" />
              </DiaryField>
              <DiaryField id="contribute" label="How would you contribute?" error={e("contribute")} counter={<CharCount value={values.contribute} max={1200} />}>
                <textarea {...register("contribute")} {...fieldAria("contribute", e("contribute"))} rows={3} className="diary-input" />
              </DiaryField>
            </div>
          )}

          {shown === 4 && <Review values={values} onEdit={goTo} />}

          {shown === 4 && (
            <div data-ink className="mt-8 space-y-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input {...register("consent")} {...fieldAria("consent", e("consent"), true)} type="checkbox" className="peer sr-only" />
                <span
                  aria-hidden
                  className="mt-1.5 grid h-4 w-4 shrink-0 place-items-center border border-ink/55 text-transparent peer-checked:border-emerald peer-checked:bg-emerald peer-checked:text-ivory peer-focus-visible:ring-2 peer-focus-visible:ring-gold-deep/60"
                >
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4l2.6 2.6L9 1" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </span>
                <span id="apply-consent-hint" className="t-narrative text-[0.98rem] leading-relaxed text-ink/80">
                  {RECRUITMENT.privacyNote} I agree to my details being used this way.
                </span>
              </label>
              {e("consent") && <InkError id="apply-consent-error">{e("consent")}</InkError>}
              <p className="t-narrative text-[0.92rem] italic leading-relaxed text-ink/72">{RECRUITMENT.submissionNote}</p>
              {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
              <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
              </div>
            </div>
          )}
        </div>

        {status.kind === "error" && (
          <div role="alert" className="mt-6">
            <InkError>{status.message}</InkError>
          </div>
        )}

        <div className="mt-9 flex items-center justify-between gap-4 border-t border-ink/15 pt-5">
          {step > 0 ? (
            <button type="button" className="diary-btn-ghost" onClick={() => goTo(step - 1)}>
              <span aria-hidden>←</span> Previous page
            </button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <button type="button" className="diary-btn" onClick={() => void next()}>
              Turn the page <span aria-hidden>→</span>
            </button>
          ) : (
            <button type="submit" className="diary-btn" disabled={status.kind === "sending"} aria-busy={status.kind === "sending"}>
              {status.kind === "sending" ? "Sealing…" : "Seal and send"}
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {`Page ${step + 1} of 5: ${STEPS[step].title}`}
        </p>
      </div>

      {/* The turning leaf (desktop) */}
      <div
        ref={leafRef}
        aria-hidden
        className="diary-leaf pointer-events-none absolute inset-y-0 w-1/2"
        style={{ display: "none" }}
      >
        <div className="diary-page absolute inset-0" style={{ boxShadow: "0 0 40px rgba(20,12,4,.35)" }} />
      </div>
    </form>
  );
}

function Bookmarks({ step, shown, onPick, compact }: { step: number; shown: number; onPick: (i: number) => void; compact?: boolean }) {
  return (
    <ol className={`flex ${compact ? "gap-2" : "gap-3"}`} aria-label="Diary pages">
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === shown;
        return (
          <li key={s.numeral}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onPick(i)}
              aria-current={current ? "step" : undefined}
              aria-label={`Page ${i + 1}: ${s.title}${done ? " (completed, go back)" : ""}`}
              className="group relative flex flex-col items-center disabled:cursor-default"
            >
              <span
                aria-hidden
                className={`block w-6 transition-all duration-500 ${current ? "h-9" : done ? "h-6" : "h-4"}`}
                style={{
                  background: current ? "#651f29" : done ? "#173c2c" : "rgba(42,29,16,.18)",
                  clipPath: "polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)",
                }}
              />
              <span className={`mt-1.5 font-[family-name:var(--font-display)] text-[0.62rem] ${current ? "text-ink" : "text-ink/50"}`}>{s.numeral}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Review({ values, onEdit }: { values: Partial<ApplicationInput>; onEdit: (step: number) => void }) {
  const house = HOUSES.find((h) => h.id === values.house);
  const domains = house?.domains.filter((d) => values.subdomains?.includes(d.id)).map((d) => d.label) ?? [];
  const groups: { step: number; title: string; rows: [string, string | undefined][] }[] = [
    {
      step: 0,
      title: STEPS[0].title,
      rows: [
        ["Name", values.fullName],
        ["Roll number", values.rollNumber],
        ["Email", values.email],
        ["Phone", values.phone],
        ["Year", values.year],
        ["Branch", values.branch],
      ],
    },
    { step: 1, title: STEPS[1].title, rows: [["House", house ? `House of ${house.name}` : undefined], ["Disciplines", domains.join(", ")]] },
    {
      step: 2,
      title: STEPS[2].title,
      rows: [
        ["Skills", values.skills],
        ["Experience", values.experience],
        ["Projects", values.projects],
        ["Portfolio", values.portfolio],
        ["Interests", values.interests],
      ],
    },
    {
      step: 3,
      title: STEPS[3].title,
      rows: [
        ["Why E Labs", values.whyJoin],
        ["To learn", values.learn],
        ["To contribute", values.contribute],
      ],
    },
  ];
  return (
    <div className="space-y-7">
      {groups.map((g) => (
        <section key={g.step} data-ink aria-label={g.title}>
          <div className="flex items-baseline justify-between border-b border-ink/20 pb-1.5">
            <h4 className="t-editorial text-lg font-semibold italic text-ink">{g.title}</h4>
            <button type="button" onClick={() => onEdit(g.step)} className="diary-btn-ghost !py-1 !text-[0.6rem]">
              Edit<span className="sr-only"> {g.title}</span>
            </button>
          </div>
          <dl className="mt-2 grid grid-cols-[7.5rem_1fr] gap-x-4 gap-y-1.5">
            {g.rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="diary-label pt-1 !text-[0.58rem]">{k}</dt>
                  <dd className="font-[family-name:var(--font-narrative)] text-[0.98rem] italic leading-snug text-ink [overflow-wrap:anywhere] line-clamp-3">{v}</dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
