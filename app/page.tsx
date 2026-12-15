"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, BadgeCheck, Check, FileSearch, Fingerprint, LoaderCircle, LockKeyhole, MapPin, QrCode, ScanLine, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { FormError, inputClass } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { FardRecord } from "@/lib/types";

type LookupState = "idle" | "loading" | "found" | "not-found";

export default function HomePage() {
  const [fardId, setFardId] = useState("");
  const [record, setRecord] = useState<FardRecord | null>(null);
  const [state, setState] = useState<LookupState>("idle");
  const [error, setError] = useState("");

  const verify = useCallback(async (value: string) => {
    const normalized = value.trim().toUpperCase();
    if (!normalized) {
      setError("Enter a Fard ID to begin verification.");
      return;
    }

    setState("loading");
    setError("");
    setRecord(null);
    setFardId(normalized);
    try {
      const response = await fetch(`/api/fards/${encodeURIComponent(normalized)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Verification failed.");
      setRecord(data as FardRecord);
      setState("found");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Verification failed.");
      setState("not-found");
    }
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      setFardId(id);
      void verify(id);
    }
  }, [verify]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verify(fardId);
  }

  const qrValue =
    record && typeof window !== "undefined"
      ? `${window.location.origin}/?id=${encodeURIComponent(record.fardId)}`
      : "";

  return (
    <div className="relative overflow-hidden">
      <div className="grid-pattern pointer-events-none absolute inset-x-0 top-0 h-[590px] opacity-40" />
      <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.025] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-[#aeb9b1]">
            <ShieldCheck size={14} className="text-emerald-300" />
            Official land record verification
          </div>
          <h1 className="text-[42px] font-semibold leading-[1.05] tracking-[-0.06em] text-white sm:text-[62px]">
            Land ownership,
            <br className="hidden sm:block" /> verified with <span className="text-emerald-300">confidence.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[14px] leading-7 text-[#98a39b] sm:text-[16px]">
            Confirm the authenticity of a digital Fard against the official record. A clear answer, without the paperwork.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-white/[0.09] bg-[#101512]/90 p-3 shadow-[0_24px_100px_rgba(0,0,0,0.28)] sm:p-4">
          <form onSubmit={onSubmit}>
            <label htmlFor="fard-id" className="mb-2.5 ml-1 block text-left text-[11px] font-medium uppercase tracking-[0.13em] text-[#87938b]">
              Fard verification ID
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <FileSearch size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e7c72]" />
                <input
                  id="fard-id"
                  value={fardId}
                  onChange={(event) => setFardId(event.target.value)}
                  placeholder="e.g. ZV-2026-1001"
                  autoComplete="off"
                  className={`${inputClass} h-[50px] pl-10 font-mono text-[14px] tracking-wide`}
                />
              </div>
              <button
                type="submit"
                disabled={state === "loading"}
                className="inline-flex h-[50px] items-center justify-center gap-2 rounded-lg bg-[#63d69b] px-6 text-[13px] font-semibold text-[#07120b] transition hover:bg-[#7ce4ad] disabled:cursor-wait disabled:opacity-70"
              >
                {state === "loading" ? <LoaderCircle size={16} className="animate-spin" /> : <ScanLine size={16} />}
                Verify Fard
              </button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#748078]">
            <span>Enter the ID printed on the top-right of your Fard.</span>
            <button type="button" onClick={() => void verify("ZV-2026-1001")} className="font-medium text-emerald-300/90 hover:text-emerald-200">
              Try a sample record
            </button>
          </div>
          {error ? <div className="mt-4"><FormError>{error}</FormError></div> : null}
        </div>

        {record && state === "found" ? (
          <section aria-live="polite" className="mx-auto mt-7 max-w-4xl overflow-hidden rounded-2xl border border-emerald-300/20 bg-[#101713]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-300/[0.12] bg-emerald-300/[0.045] px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-300/10 text-emerald-300"><BadgeCheck size={23} /></span>
                <div>
                  <p className="text-[13px] font-semibold tracking-wide text-emerald-200">VERIFIED ORIGINAL FARD</p>
                  <p className="mt-1 text-[11px] text-[#87968c]">This document matches the issued land record.</p>
                </div>
              </div>
              <span className="rounded-md border border-white/10 bg-black/20 px-3 py-1.5 font-mono text-[12px] text-white">{record.fardId}</span>
            </div>
            <div className="grid gap-7 p-5 sm:grid-cols-[1fr_150px] sm:p-7">
              <div>
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#748078]">Registered ownership details</p>
                <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                  <Info label="Owner name" value={record.ownerName} />
                  <Info label="CNIC (masked)" value={record.cnic} icon={<Fingerprint size={13} />} />
                  <Info label="Tehsil" value={record.tehsil} icon={<MapPin size={13} />} />
                  <Info label="Mouza" value={record.mouza} />
                  <Info label="Khewat / Khasra no." value={`${record.khewatNo} / ${record.khasraNo}`} />
                  <Info label="Area" value={`${record.areaKanal} Kanal, ${record.areaMarla} Marla`} />
                  <Info label="Issue date" value={formatDate(record.issueDate)} />
                </div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#0b100d] p-3">
                <QRCodeSVG value={qrValue} size={112} bgColor="#0b100d" fgColor="#e9f2ec" level="M" includeMargin />
                <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-[#8e9b92]"><QrCode size={12} /> Scan to re-verify</p>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-white/[0.06] px-5 py-3 text-[10px] text-[#7b8980] sm:px-7">
              <LockKeyhole size={12} className="text-emerald-300/70" /> CNIC is masked to protect personal information.
            </div>
          </section>
        ) : null}

        <div className="mx-auto mt-14 grid max-w-4xl gap-3 sm:grid-cols-3">
          <TrustItem icon={<ShieldCheck size={17} />} title="Official verification" text="Check a Fard against its issued record." />
          <TrustItem icon={<Fingerprint size={17} />} title="Privacy first" text="Sensitive identity details stay protected." />
          <TrustItem icon={<Check size={17} />} title="Clear status" text="Apply online and follow every update." />
        </div>
        <div className="mx-auto mt-10 flex justify-center">
          <Link href="/apply" className="inline-flex items-center gap-2 text-[12px] font-medium text-[#9eaaa2] transition hover:text-emerald-300">
            Need a Fard? Apply or track an application <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-[#76837a]">{icon}{label}</p>
      <p className="text-[13px] font-medium text-[#e2e8e3]">{value}</p>
    </div>
  );
}

function TrustItem({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] p-4">
      <span className="mt-0.5 text-emerald-300/80">{icon}</span>
      <div><p className="text-[12px] font-medium text-[#d9e0db]">{title}</p><p className="mt-1 text-[11px] leading-5 text-[#77837b]">{text}</p></div>
    </div>
  );
}
