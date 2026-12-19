import type { ReactNode } from "react";

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-9 max-w-2xl">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--green-line)] bg-[var(--green-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--green-text)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
        {eyebrow}
      </div>
      <h1 className="text-3xl font-semibold leading-tight tracking-[-0.045em] text-[var(--text)] sm:text-[40px]">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-[15px]">
        {description}
      </p>
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[12px] font-medium text-[var(--text-soft)]">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[11px] text-[var(--muted-soft)]">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[13px] text-[var(--text)] outline-none transition placeholder:text-[var(--muted-soft)] focus:border-[var(--green)] focus:ring-2 focus:ring-emerald-500/15";

export const selectClass =
  "h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[13px] text-[var(--text)] outline-none transition focus:border-[var(--green)] focus:ring-2 focus:ring-emerald-500/15";

export const textareaClass =
  "w-full resize-y rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-3 text-[12px] text-[var(--text)] outline-none transition placeholder:text-[var(--muted-soft)] focus:border-[var(--green)] focus:ring-2 focus:ring-emerald-500/15";

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-[var(--rose-line)] bg-[var(--rose-bg)] px-3.5 py-3 text-[12px] leading-5 text-[var(--rose-text)]"
    >
      {children}
    </p>
  );
}

export function StatusPill({ status }: { status: "pending" | "approved" | "objection" }) {
  const styles = {
    pending: "border-[var(--amber-line)] bg-[var(--amber-bg)] text-[var(--amber-text)]",
    approved: "border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]",
    objection: "border-[var(--rose-line)] bg-[var(--rose-bg)] text-[var(--rose-text)]",
  };
  const label =
    status === "pending" ? "Pending" : status === "approved" ? "Approved" : "Objection";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${styles[status]}`}
    >
      {label}
    </span>
  );
}
