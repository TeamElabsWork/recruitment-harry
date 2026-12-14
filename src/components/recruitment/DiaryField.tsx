import type { ReactNode } from "react";

/** Form field ids are namespaced so they never collide with section anchors (e.g. #projects). */
export const fid = (name: string) => `apply-${name}`;

export function fieldAria(name: string, error?: string, hint?: boolean) {
  const id = fid(name);
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  } as const;
}

export function DiaryField({
  id,
  label,
  optional,
  hint,
  error,
  counter,
  children,
  className = "",
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  counter?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div data-ink className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fid(id)} className="diary-label">
          {label}
          {optional && <span className="ml-2 normal-case tracking-normal text-ink/55 italic font-normal">(optional)</span>}
        </label>
        {counter}
      </div>
      {children}
      {hint && !error && (
        <p id={`${fid(id)}-hint`} className="mt-1.5 font-[family-name:var(--font-narrative)] text-[0.9rem] italic text-ink/62">
          {hint}
        </p>
      )}
      {error && <InkError id={`${fid(id)}-error`}>{error}</InkError>}
    </div>
  );
}

export function InkError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="ink-annotation mt-2 flex items-start gap-1.5">
      <svg aria-hidden width="18" height="14" viewBox="0 0 18 14" className="mt-[0.2rem] shrink-0" fill="none">
        <path d="M2 1.5c.4 4.6 2.6 7.7 11.5 8.4M10.5 6.5l3.4 3.4-3.6 2.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export function CharCount({ value, max }: { value?: string; max: number }) {
  const n = value?.length ?? 0;
  return (
    <span aria-hidden className={`font-[family-name:var(--font-ui)] text-[0.62rem] tabular-nums tracking-wider ${n > max ? "text-crimson" : "text-ink/45"}`}>
      {n}/{max}
    </span>
  );
}
