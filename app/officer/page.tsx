"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BadgeCheck, Building2, Check, CircleAlert, ClipboardList, Clock3, FileCheck2, LoaderCircle, LogOut, LockKeyhole, MessageSquareWarning, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import { Field, FormError, inputClass, PageIntro, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { OfficerApplication } from "@/lib/types";

export default function OfficerPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [passcode, setPasscode] = useState("");
  const [loginError, setLoginError] = useState("");
  const [applications, setApplications] = useState<OfficerApplication[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [pageError, setPageError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [objectionId, setObjectionId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [actionError, setActionError] = useState("");

  const loadApplications = useCallback(async () => {
    setLoadingList(true);
    setPageError("");
    try {
      const response = await fetch("/api/officer/applications", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!response.ok) throw new Error(data.error || "Unable to load applications.");
      setApplications(data.applications as OfficerApplication[]);
      setAuthenticated(true);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to load applications.");
    } finally {
      setLoadingList(false);
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setChecking(true);
    try {
      const response = await fetch("/api/officer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sign-in failed.");
      setAuthenticated(true);
      setPasscode("");
      await loadApplications();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setChecking(false);
    }
  }

  async function signOut() {
    await fetch("/api/officer/logout", { method: "POST" });
    setAuthenticated(false);
    setApplications([]);
  }

  async function approve(application: OfficerApplication) {
    setBusyId(application.id);
    setActionError("");
    try {
      const response = await fetch(`/api/officer/applications/${application.id}/approve`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not issue the Fard.");
      await loadApplications();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not issue the Fard.");
    } finally {
      setBusyId("");
    }
  }

  async function raiseObjection(event: FormEvent<HTMLFormElement>, applicationId: string) {
    event.preventDefault();
    setBusyId(applicationId);
    setActionError("");
    try {
      const response = await fetch(`/api/officer/applications/${applicationId}/objection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remarks }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save objection.");
      setObjectionId("");
      setRemarks("");
      await loadApplications();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save objection.");
    } finally {
      setBusyId("");
    }
  }

  const pendingCount = applications.filter((application) => application.status === "pending").length;
  const approvedCount = applications.filter((application) => application.status === "approved").length;
  const objectionCount = applications.filter((application) => application.status === "objection").length;

  if (checking && !authenticated) {
    return <div className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-5"><LoaderCircle className="animate-spin text-emerald-300" /></div>;
  }

  if (!authenticated) {
    return (
      <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid-pattern pointer-events-none absolute inset-x-0 top-0 h-96 opacity-30" />
        <div className="relative mx-auto max-w-md rounded-2xl border border-white/[0.09] bg-[#101512]/95 p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-300"><LockKeyhole size={21} /></div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">Officer access</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white">Revenue officer portal</h1>
          <p className="mt-2 text-[12px] leading-6 text-[#88958c]">Sign in with your office passcode to review citizen applications.</p>
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <Field label="Officer passcode">
              <input autoFocus required type="password" autoComplete="current-password" value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="Enter passcode" className={inputClass} />
            </Field>
            <FormError>{loginError || pageError}</FormError>
            <button disabled={checking || !passcode} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#63d69b] text-[12px] font-semibold text-[#07120b] transition hover:bg-[#7ce4ad] disabled:opacity-60">
              {checking ? <LoaderCircle size={15} className="animate-spin" /> : <LockKeyhole size={15} />}
              Sign in securely
            </button>
          </form>
          <p className="mt-5 flex items-start gap-2 border-t border-white/[0.07] pt-4 text-[10px] leading-5 text-[#748078]"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-300/70" /> Officer access is protected by a secure, HTTP-only session.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageIntro
          eyebrow="Revenue officer workspace"
          title="Application review."
          description="Review land record requests, issue approved Fards, and send clear objections when more information is needed."
        />
        <div className="flex gap-2 pt-1">
          <button onClick={() => void loadApplications()} disabled={loadingList} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3.5 text-[11px] font-medium text-[#b5c0b8] hover:bg-white/[0.04] disabled:opacity-60">
            <RefreshCw size={13} className={loadingList ? "animate-spin" : ""} /> Refresh
          </button>
          <button onClick={() => void signOut()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3.5 text-[11px] font-medium text-[#b5c0b8] hover:bg-white/[0.04]">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard icon={<ClipboardList size={16} />} label="Total applications" value={applications.length} />
        <StatCard icon={<Clock3 size={16} />} label="Awaiting review" value={pendingCount} tone="amber" />
        <StatCard icon={<BadgeCheck size={16} />} label="Approved / objections" value={`${approvedCount} / ${objectionCount}`} tone="green" />
      </div>

      {pageError ? <div className="mb-4"><FormError>{pageError}</FormError></div> : null}
      {actionError ? <div className="mb-4"><FormError>{actionError}</FormError></div> : null}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-[#e0e7e1]">Submitted applications <span className="ml-1 text-[#758178]">({applications.length})</span></h2>
        <p className="hidden text-[10px] text-[#6f7a72] sm:block">Newest applications shown first</p>
      </div>

      {applications.length === 0 && !loadingList ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-16 text-center">
          <Building2 size={22} className="mx-auto text-[#77837a]" />
          <p className="mt-3 text-[13px] font-medium text-[#c2ccc4]">No applications yet</p>
          <p className="mt-1 text-[11px] text-[#758178]">New requests will appear here as citizens apply.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((application) => (
            <article key={application.id} className="rounded-xl border border-white/[0.08] bg-[#101512] p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-[#a4b0a7]"><UserRound size={16} /></span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[13px] font-semibold text-white">{application.applicant_name}</h3>
                      <StatusPill status={application.status} />
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-[#859188]">{application.tracking_id} <span className="px-1 text-[#59645c]">·</span> {application.cnic}</p>
                  </div>
                </div>
                <span className="text-[10px] text-[#77837b]">Submitted {formatDate(application.created_at)}</span>
              </div>

              <div className="mt-4 grid gap-3 rounded-lg border border-white/[0.055] bg-[#0b100d] p-3 sm:grid-cols-4">
                <Detail label="Location" value={`${application.mouza}, ${application.tehsil}`} />
                <Detail label="Khewat / Khasra" value={`${application.khewat_no} / ${application.khasra_no}`} />
                <Detail label="Area" value={`${application.area_kanal} Kanal, ${application.area_marla} Marla`} />
                <Detail label="Purpose" value={application.purpose} />
              </div>

              {application.status === "pending" ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button disabled={busyId === application.id} onClick={() => void approve(application)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#63d69b] px-3.5 text-[11px] font-semibold text-[#07120b] transition hover:bg-[#7ce4ad] disabled:opacity-60">
                    {busyId === application.id ? <LoaderCircle size={13} className="animate-spin" /> : <FileCheck2 size={14} />}
                    Approve & issue Fard
                  </button>
                  <button onClick={() => { setObjectionId(objectionId === application.id ? "" : application.id); setActionError(""); }} className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-300/15 bg-rose-300/[0.04] px-3.5 text-[11px] font-medium text-rose-200 transition hover:bg-rose-300/[0.09]">
                    <MessageSquareWarning size={14} /> Raise objection
                  </button>
                </div>
              ) : null}
              {application.status === "objection" && application.objection_remarks ? (
                <p className="mt-3 rounded-lg border border-rose-300/10 bg-rose-300/[0.04] p-3 text-[11px] leading-5 text-rose-100"><span className="font-semibold">Objection: </span>{application.objection_remarks}</p>
              ) : null}
              {application.status === "approved" ? (
                <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-emerald-200"><Check size={13} /> Fard issued and linked to this application.</p>
              ) : null}
              {objectionId === application.id ? (
                <form onSubmit={(event) => void raiseObjection(event, application.id)} className="mt-4 rounded-lg border border-rose-300/10 bg-rose-300/[0.025] p-3">
                  <Field label="Reason for objection">
                    <textarea required minLength={3} maxLength={1000} rows={3} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Explain what needs to be corrected or provided..." className="w-full resize-y rounded-lg border border-[#29342d] bg-[#0b100d] px-3.5 py-3 text-[12px] text-white outline-none transition placeholder:text-[#59645c] focus:border-rose-300/40" />
                  </Field>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setObjectionId("")} className="h-9 rounded-lg px-3 text-[11px] text-[#9ca69f] hover:bg-white/[0.05]">Cancel</button>
                    <button disabled={busyId === application.id || remarks.trim().length < 3} className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-300 px-3.5 text-[11px] font-semibold text-[#1b0c0d] disabled:opacity-60">
                      {busyId === application.id ? <LoaderCircle size={13} className="animate-spin" /> : <CircleAlert size={13} />} Send objection
                    </button>
                  </div>
                </form>
              ) : null}
            </article>
          ))}
        </div>
      )}
      <p className="mt-6 flex items-center gap-2 text-[10px] leading-5 text-[#68746b]"><ShieldCheck size={12} /> Application records and officer actions are processed securely.</p>
    </div>
  );
}

function StatCard({ icon, label, value, tone = "neutral" }: { icon: React.ReactNode; label: string; value: string | number; tone?: "neutral" | "amber" | "green" }) {
  const color = tone === "amber" ? "text-amber-200" : tone === "green" ? "text-emerald-200" : "text-[#a8b4ab]";
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#101512] p-4">
      <div className={`flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#758178]`}><span className={color}>{icon}</span>{label}</div>
      <p className="mt-3 text-[22px] font-semibold tracking-[-0.04em] text-white">{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[9px] uppercase tracking-[0.1em] text-[#69756c]">{label}</p><p className="mt-1 text-[11px] capitalize text-[#c3ccc5]">{value}</p></div>;
}
