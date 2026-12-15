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
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
        {eyebrow}
      </div>
      <h1 className="text-3xl font-semibold leading-tight tracking-[-0.045em] text-white sm:text-[40px]">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[#98a39b] sm:text-[15px]">{description}</p>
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
      <span className="mb-2 block text-[12px] font-medium text-[#c5cdc7]">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[11px] text-[#747f77]">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border border-[#29342d] bg-[#0b100d] px-3.5 text-[13px] text-white outline-none transition placeholder:text-[#59645c] focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/10";

export const selectClass =
  "h-11 w-full rounded-lg border border-[#29342d] bg-[#0b100d] px-3.5 text-[13px] text-white outline-none transition focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/10";

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/[0.07] px-3.5 py-3 text-[12px] leading-5 text-red-200">
      {children}
    </p>
  );
}

export function StatusPill({ status }: { status: "pending" | "approved" | "objection" }) {
  const styles = {
    pending: "border-amber-300/20 bg-amber-300/[0.08] text-amber-200",
    approved: "border-emerald-300/20 bg-emerald-300/[0.08] text-emerald-200",
    objection: "border-rose-300/20 bg-rose-300/[0.08] text-rose-200",
  };
  const label = status === "objection" ? "Objection raised" : status[0].toUpperCase() + status.slice(1);
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${styles[status]}`}>
      {label}
    </span>
  );
}
