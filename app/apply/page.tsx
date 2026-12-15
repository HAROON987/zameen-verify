"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, FilePlus2, LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { Field, FormError, inputClass, PageIntro, selectClass, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { TrackedApplication } from "@/lib/types";

type FormFields = {
  applicantName: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  purpose: string;
  areaKanal: string;
  areaMarla: string;
};

const initialForm: FormFields = {
  applicantName: "",
  cnic: "",
  tehsil: "Daska",
  mouza: "",
  khewatNo: "",
  khasraNo: "",
  purpose: "personal",
  areaKanal: "",
  areaMarla: "",
};

export default function ApplyPage() {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [trackInput, setTrackInput] = useState("");
  const [tracked, setTracked] = useState<TrackedApplication | null>(null);
  const [trackError, setTrackError] = useState("");
  const [tracking, setTracking] = useState(false);

  function update<K extends keyof FormFields>(key: K, value: FormFields[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Application could not be submitted.");
      setTrackingId(data.trackingId as string);
      setTrackInput(data.trackingId as string);
      setTracked(null);
      setForm(initialForm);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  async function trackApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTracking(true);
    setTracked(null);
    setTrackError("");
    try {
      const response = await fetch(`/api/applications/track/${encodeURIComponent(trackInput.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Application could not be found.");
      setTracked(data as TrackedApplication);
    } catch (error) {
      setTrackError(error instanceof Error ? error.message : "Application could not be found.");
    } finally {
      setTracking(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <PageIntro
        eyebrow="Citizen services"
        title="Your land record, one step closer."
        description="Submit your Fard request securely, then use your tracking ID to follow its progress."
      />

      {trackingId ? (
        <div role="status" className="mb-8 flex flex-col gap-3 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-300" />
            <div>
              <p className="text-[13px] font-semibold text-emerald-100">Application submitted successfully</p>
              <p className="mt-1 text-[11px] leading-5 text-[#9ca99f]">Keep this tracking ID safe. It is the key to viewing your application status.</p>
            </div>
          </div>
          <code className="w-fit rounded-lg border border-emerald-200/15 bg-black/20 px-3 py-2 font-mono text-sm font-semibold tracking-wider text-emerald-200">{trackingId}</code>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        <section className="rounded-2xl border border-white/[0.08] bg-[#101512] p-5 sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-300"><FilePlus2 size={19} /></span>
              <div><h2 className="text-[15px] font-semibold text-white">New Fard application</h2><p className="mt-1 text-[11px] text-[#829087]">Fields marked with * are required.</p></div>
            </div>
            <span className="hidden rounded-full border border-white/[0.08] px-2.5 py-1 text-[10px] text-[#89958c] sm:inline-flex">Step 1 of 1</span>
          </div>
          <form onSubmit={submitApplication} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Applicant full name *">
                <input required minLength={2} maxLength={100} value={form.applicantName} onChange={(e) => update("applicantName", e.target.value)} placeholder="As shown on your CNIC" className={inputClass} />
              </Field>
              <Field label="CNIC *" hint="13 digits; dashes are optional.">
                <input required inputMode="numeric" maxLength={15} value={form.cnic} onChange={(e) => update("cnic", e.target.value)} placeholder="35202-1234567-1" className={inputClass} />
              </Field>
              <Field label="Tehsil *">
                <select required value={form.tehsil} onChange={(e) => update("tehsil", e.target.value)} className={selectClass}>
                  <option>Daska</option><option>Sialkot</option><option>Gujrat</option>
                </select>
              </Field>
              <Field label="Mouza / village *">
                <input required maxLength={100} value={form.mouza} onChange={(e) => update("mouza", e.target.value)} placeholder="Enter your mouza" className={inputClass} />
              </Field>
              <Field label="Khewat number *">
                <input required maxLength={40} value={form.khewatNo} onChange={(e) => update("khewatNo", e.target.value)} placeholder="e.g. 214" className={inputClass} />
              </Field>
              <Field label="Khasra number *">
                <input required maxLength={40} value={form.khasraNo} onChange={(e) => update("khasraNo", e.target.value)} placeholder="e.g. 87/3" className={inputClass} />
              </Field>
              <Field label="Area (Kanal)" hint="Optional. Leave blank if unknown.">
                <input type="number" min="0" max="999999" step="0.01" value={form.areaKanal} onChange={(e) => update("areaKanal", e.target.value)} placeholder="0" className={inputClass} />
              </Field>
              <Field label="Area (Marla)" hint="Optional; less than 20.">
                <input type="number" min="0" max="19.99" step="0.01" value={form.areaMarla} onChange={(e) => update("areaMarla", e.target.value)} placeholder="0" className={inputClass} />
              </Field>
              <Field label="Purpose *">
                <select required value={form.purpose} onChange={(e) => update("purpose", e.target.value)} className={selectClass}>
                  <option value="sale">Sale</option><option value="loan">Loan</option><option value="personal">Personal record</option>
                </select>
              </Field>
            </div>
            <FormError>{submitError}</FormError>
            <div className="flex flex-col justify-between gap-4 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center">
              <p className="flex items-center gap-2 text-[10px] leading-5 text-[#76837a]"><ShieldCheck size={14} className="shrink-0 text-emerald-300/70" /> Your CNIC is only used to process this request.</p>
              <button disabled={submitting} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#63d69b] px-5 text-[12px] font-semibold text-[#07120b] transition hover:bg-[#7ce4ad] disabled:opacity-60">
                {submitting ? <LoaderCircle size={15} className="animate-spin" /> : <FilePlus2 size={15} />}
                Submit application
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-white/[0.08] bg-[#101512] p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#b8c2bb]"><ClipboardList size={18} /></span>
              <div><h2 className="text-[15px] font-semibold text-white">Track an application</h2><p className="mt-1 text-[11px] text-[#829087]">Status updates as they happen.</p></div>
            </div>
            <form onSubmit={trackApplication} className="space-y-3">
              <Field label="Tracking ID">
                <input value={trackInput} onChange={(e) => setTrackInput(e.target.value.toUpperCase())} placeholder="TRK-A1B2C3D4" className={`${inputClass} font-mono tracking-wider`} />
              </Field>
              <FormError>{trackError}</FormError>
              <button disabled={tracking || !trackInput.trim()} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] text-[12px] font-medium text-[#d1d9d3] transition hover:bg-white/[0.07] disabled:opacity-50">
                {tracking ? <LoaderCircle size={14} className="animate-spin" /> : <Search size={14} />}
                Find application
              </button>
            </form>
            {tracked ? <TrackingResult application={tracked} /> : null}
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.018] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a9b5ac]">How it works</p>
            <div className="mt-4 space-y-4">
              <ProcessStep number="01" title="Submit your details" text="Add the applicant and land parcel information." />
              <ProcessStep number="02" title="Keep your tracking ID" text="Use it any time to check the latest status." />
              <ProcessStep number="03" title="Receive your Fard" text="Once approved, verify the issued Fard online." last />
            </div>
          </section>
          <Link href="/" className="flex items-center justify-between rounded-xl border border-white/[0.07] px-4 py-3.5 text-[11px] text-[#a2ada5] transition hover:border-emerald-300/20 hover:text-emerald-200">
            Already have a Fard? Verify it <ArrowRight size={14} />
          </Link>
        </aside>
      </div>
    </div>
  );
}

function TrackingResult({ application }: { application: TrackedApplication }) {
  return (
    <div aria-live="polite" className="mt-5 rounded-xl border border-white/[0.07] bg-[#0b100d] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] text-[#b6c1b9]">{application.trackingId}</p>
        <StatusPill status={application.status} />
      </div>
      <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-3">
        <p className="text-[10px] text-[#748078]">Submitted {formatDate(application.submittedAt)}</p>
        {application.remarks ? <p className="rounded-lg border border-rose-300/10 bg-rose-300/[0.05] p-3 text-[11px] leading-5 text-rose-100">{application.remarks}</p> : null}
        {application.fardId ? (
          <Link href={`/?id=${encodeURIComponent(application.fardId)}`} className="flex items-center justify-between rounded-lg border border-emerald-300/15 bg-emerald-300/[0.05] p-3 text-[11px] font-medium text-emerald-200">
            Issued Fard: {application.fardId} <ArrowRight size={14} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function ProcessStep({ number, title, text, last }: { number: string; title: string; text: string; last?: boolean }) {
  return (
    <div className="relative flex gap-3">
      {!last ? <span className="absolute left-[13px] top-7 h-[calc(100%+1px)] w-px bg-white/[0.08]" /> : null}
      <span className="relative flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border border-emerald-300/15 bg-emerald-300/[0.05] font-mono text-[9px] text-emerald-200">{number}</span>
      <div><p className="text-[11px] font-medium text-[#d0d8d1]">{title}</p><p className="mt-1 text-[10px] leading-5 text-[#7e8981]">{text}</p></div>
    </div>
  );
}
