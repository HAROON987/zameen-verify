"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { BadgeCheck, Download, X } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { FardSlipData } from "@/lib/types";

export function FardSlipModal({
  slip,
  onClose,
}: {
  slip: FardSlipData | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setMounted(true);
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!slip) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [slip, onClose]);

  if (!slip || !mounted) return null;

  const verifyUrl = origin
    ? `${origin}/?id=${encodeURIComponent(slip.fardId)}`
    : `/?id=${encodeURIComponent(slip.fardId)}`;
  const compactVerifyUrl = origin
    ? `${origin.replace(/^https?:\/\//, "")}/?id=${encodeURIComponent(slip.fardId)}`
    : `/?id=${encodeURIComponent(slip.fardId)}`;

  function downloadFard() {
    if (!slip) return;
    const originalTitle = document.title;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    window.addEventListener("afterprint", restoreTitle);
    document.title = `Fard-${slip.fardId}`;
    try {
      window.print();
    } catch {
      restoreTitle();
    }
  }

  const modal = (
    <div
      className="fard-print-root fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`Official Fard ${slip.fardId}`}
    >
      <button
        type="button"
        aria-label="Close Fard preview"
        onClick={onClose}
        className="fard-print-backdrop fixed inset-0 cursor-default"
      />
      <div className="fard-modal-panel relative z-10 my-auto w-full max-w-3xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
          <div>
            <p className="text-[13px] font-semibold text-[var(--text)]">Official Fard Slip</p>
            <p className="mt-0.5 text-[10px] leading-4 text-[var(--muted)]">
              Download opens your browser print dialog. Choose &quot;Save as PDF&quot;. Suggested
              filename: Fard-{slip.fardId}.pdf
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={downloadFard}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--green)] px-4 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)]"
            >
              <Download size={14} /> Download Fard Slip
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-strong)] text-[var(--muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="fard-modal-scroll max-h-[78vh] overflow-auto bg-[var(--surface-muted)] p-4 sm:p-6">
          <div className="fard-sheet mx-auto flex flex-col p-[9mm] font-sans">
            <div className="h-[4px] w-full bg-[#1c5b3c]" />

            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1c5b3c] pb-4 pt-4">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#1c5b3c]">
                  ZameenVerify | Punjab Land Records Portal
                </p>
                <h1 className="mt-1.5 text-[25px] font-bold leading-tight tracking-[-0.02em] text-[#123524]">
                  Official Record of Rights (Fard)
                </h1>
                <p className="mt-1 text-[10px] leading-4 text-[#51685a]">
                  Computer-generated official land record issued after verification by the Tehsil
                  Revenue Officer (Patwari).
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[#c9d9ce] bg-[#f4f9f5] px-3.5 py-2.5 text-right">
                <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-[#5b7263]">
                  Fard ID
                </p>
                <p className="mt-0.5 font-mono text-[15px] font-bold tracking-wide text-[#123524]">
                  {slip.fardId}
                </p>
                <p className="mt-1 text-[9px] text-[#51685a]">
                  Issue Date: {formatDate(slip.issueDate)}
                </p>
              </div>
            </header>

            <div className="mt-5 grid grid-cols-[1fr_122px] gap-5">
              <div className="space-y-5">
                <section>
                  <h2 className="border-b border-[#d4e0d7] pb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#1c5b3c]">
                    Owner Details
                  </h2>
                  <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
                    <SlipField label="Owner Name" value={slip.ownerName} />
                    <SlipField label="CNIC (Full)" value={slip.cnic} mono />
                  </dl>
                </section>

                <section>
                  <h2 className="border-b border-[#d4e0d7] pb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#1c5b3c]">
                    Land Parcel Details
                  </h2>
                  <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
                    <SlipField label="Tehsil" value={slip.tehsil} />
                    <SlipField label="Mouza / Village" value={slip.mouza} />
                    <SlipField label="Khewat No." value={slip.khewatNo} />
                    <SlipField label="Khasra No." value={slip.khasraNo} />
                    <SlipField
                      label="Area"
                      value={`${slip.areaKanal} Kanal, ${slip.areaMarla} Marla`}
                    />
                    <SlipField label="Fard ID" value={slip.fardId} mono />
                  </dl>
                </section>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#c9d9ce] bg-[#f6faf7] p-2.5 text-center">
                <div className="rounded-lg border border-[#dbe6de] bg-white p-1.5">
                  <QRCodeSVG
                    value={verifyUrl}
                    size={92}
                    bgColor="#ffffff"
                    fgColor="#123524"
                    level="M"
                  />
                </div>
                <p className="mt-2 text-[8.5px] font-bold uppercase tracking-[0.1em] text-[#1c5b3c]">
                  Scan to verify online
                </p>
                <p className="mt-1 break-all font-mono text-[8px] leading-3 text-[#51685a]">
                  {slip.fardId}
                </p>
                <p className="mt-1.5 text-[8px] leading-3 text-[#6b7f71]">
                  Online verification record
                </p>
              </div>
            </div>

            <section className="mt-5 rounded-xl border-2 border-[#1c5b3c] bg-[#f2f9f4] p-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#1c5b3c] bg-white text-[#1c5b3c]">
                  <BadgeCheck size={30} strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold uppercase leading-4 tracking-[0.07em] text-[#123524]">
                    DIGITALLY VERIFIED &amp; ISSUED ONLINE - NO PHYSICAL SIGNATURE REQUIRED
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                    <SlipField label="Verifying Patwari" value={slip.verifiedBy} />
                    <SlipField label="Tehsil" value={slip.tehsil} />
                    <SlipField label="Issue Date" value={formatDate(slip.issueDate)} />
                    <SlipField label="Fard ID" value={slip.fardId} mono />
                  </div>
                </div>
              </div>
            </section>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-[8.5px] leading-3.5 text-[#51685a]">
              <p className="rounded-lg border border-[#dbe6de] bg-[#fafcfb] p-2.5">
                This Fard is valid only for the land parcel and owner details printed above.
              </p>
              <p className="rounded-lg border border-[#dbe6de] bg-[#fafcfb] p-2.5">
                Verify authenticity by scanning the QR code or entering the Fard ID on the public
                verification page.
              </p>
              <p className="rounded-lg border border-[#dbe6de] bg-[#fafcfb] p-2.5">
                Any alteration or manual edit invalidates this computer-generated official record.
              </p>
            </div>

            <div className="mt-auto pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4e0d7] pt-3 text-[8.5px] text-[#5b7263]">
                <span className="font-mono">Verify at: {compactVerifyUrl}</span>
                <span>Copyright 2026 ZameenVerify - Punjab Land Records Portal</span>
              </div>
              <p className="mt-1.5 text-center text-[8px] text-[#7b8d81]">
                This is a digitally issued record. No physical signature or stamp is required.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

function SlipField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-[#5b7263]">
        {label}
      </dt>
      <dd
        className={`mt-0.5 text-[11.5px] font-semibold leading-4 text-[#142019] ${
          mono ? "font-mono tracking-wide" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
