"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  CircleAlert,
  ClipboardList,
  Clock3,
  Database,
  Eye,
  FileCheck2,
  Layers,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { FardSlipModal } from "@/components/fard-slip";
import {
  Field,
  FormError,
  inputClass,
  PageIntro,
  StatusPill,
  textareaClass,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { defaultVerifierForTehsil, SEEDED_OFFICERS } from "@/lib/officers";
import type {
  FardSlipData,
  LandParcel,
  OfficerApplication,
  OfficerProfile,
} from "@/lib/types";

type OfficerTab = "applications" | "parcels";

type ParcelFormFields = {
  ownerName: string;
  cnic: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  areaKanal: string;
  areaMarla: string;
};

const emptyParcelForm: ParcelFormFields = {
  ownerName: "",
  cnic: "",
  mouza: "",
  khewatNo: "",
  khasraNo: "",
  areaKanal: "",
  areaMarla: "",
};

export default function OfficerPage() {
  const [checking, setChecking] = useState(true);
  const [officer, setOfficer] = useState<OfficerProfile | null>(null);

  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [demoTehsil, setDemoTehsil] = useState("Daska");
  const [loginError, setLoginError] = useState("");
  const [loginNotice, setLoginNotice] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [applications, setApplications] = useState<OfficerApplication[]>([]);
  const [parcels, setParcels] = useState<LandParcel[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [loadingParcels, setLoadingParcels] = useState(false);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAllTehsils, setShowAllTehsils] = useState(false);
  const [activeTab, setActiveTab] = useState<OfficerTab>("applications");

  const [busyId, setBusyId] = useState("");
  const [objectionId, setObjectionId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [slip, setSlip] = useState<FardSlipData | null>(null);

  const [parcelForm, setParcelForm] = useState<ParcelFormFields>(emptyParcelForm);
  const [editingParcelId, setEditingParcelId] = useState<string | null>(null);
  const [parcelBusy, setParcelBusy] = useState(false);
  const [deletingParcelId, setDeletingParcelId] = useState("");
  const [parcelError, setParcelError] = useState("");
  const [parcelNotice, setParcelNotice] = useState("");

  const loadApplications = useCallback(async (allTehsils: boolean) => {
    setLoadingApps(true);
    setPageError("");
    try {
      const response = await fetch(
        `/api/officer/applications${allTehsils ? "?all=1" : ""}`,
        { cache: "no-store" },
      );
      if (response.status === 401) {
        setOfficer(null);
        setApplications([]);
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load applications.");
      setApplications(data.applications as OfficerApplication[]);
      if (data.officer) setOfficer(data.officer as OfficerProfile);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to load applications.");
    } finally {
      setLoadingApps(false);
    }
  }, []);

  const loadParcels = useCallback(async () => {
    setLoadingParcels(true);
    try {
      const response = await fetch("/api/officer/parcels", { cache: "no-store" });
      if (response.status === 401) {
        setOfficer(null);
        setParcels([]);
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load land parcels.");
      setParcels(data.parcels as LandParcel[]);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Unable to load land parcels.");
    } finally {
      setLoadingParcels(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const response = await fetch("/api/officer/me", { cache: "no-store" });
        if (!response.ok) {
          if (active) {
            setOfficer(null);
            setChecking(false);
          }
          return;
        }
        const data = await response.json();
        if (!active) return;
        setOfficer(data.officer as OfficerProfile);
        setChecking(false);
        await Promise.all([loadApplications(false), loadParcels()]);
      } catch {
        if (active) {
          setOfficer(null);
          setChecking(false);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadApplications, loadParcels]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    setLoginNotice("");
    try {
      const response = await fetch("/api/officer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: loginPhone, password: loginPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sign-in failed.");
      setOfficer(data.officer as OfficerProfile);
      setLoginPhone("");
      setLoginPassword("");
      setShowAllTehsils(false);
      setActiveTab("applications");
      setNotice("");
      setActionError("");
      await Promise.all([loadApplications(false), loadParcels()]);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setLoginBusy(false);
    }
  }

  function autofillDemoOfficer() {
    const demo =
      SEEDED_OFFICERS.find(
        (item) => item.tehsilAssigned.toLowerCase() === demoTehsil.toLowerCase(),
      ) ?? SEEDED_OFFICERS[0];
    setLoginPhone(demo.phone);
    setLoginPassword(demo.password);
    setLoginError("");
    setLoginNotice(
      `Demo officer account filled for ${demo.name}, Tehsil ${demo.tehsilAssigned}. Click Sign In to continue.`,
    );
  }

  async function signOut() {
    await fetch("/api/officer/logout", { method: "POST" });
    setOfficer(null);
    setApplications([]);
    setParcels([]);
    setShowAllTehsils(false);
    setActiveTab("applications");
    setPageError("");
    setActionError("");
    setNotice("");
    setObjectionId("");
    setRemarks("");
    setSlip(null);
    setParcelForm(emptyParcelForm);
    setEditingParcelId(null);
    setParcelError("");
    setParcelNotice("");
    setLoginError("");
    setLoginNotice("");
  }

  async function refreshAll() {
    setActionError("");
    await Promise.all([loadApplications(showAllTehsils), loadParcels()]);
  }

  async function toggleShowAllTehsils() {
    const next = !showAllTehsils;
    setShowAllTehsils(next);
    setNotice("");
    setActionError("");
    await loadApplications(next);
  }

  async function approve(application: OfficerApplication) {
    setBusyId(application.id);
    setActionError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/officer/applications/${application.id}/approve`,
        { method: "POST" },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not issue the Fard.");
      const fardId = (data.fard?.fardId as string | null) || null;
      setNotice(
        fardId
          ? `Fard ${fardId} issued for ${application.applicant_name} and signed by ${officer?.name ?? "the Tehsil Patwari"}.`
          : `Fard issued for ${application.applicant_name}.`,
      );
      await Promise.all([loadApplications(showAllTehsils), loadParcels()]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not issue the Fard.");
    } finally {
      setBusyId("");
    }
  }

  function openIssuedFard(application: OfficerApplication) {
    if (!application.fard_id) return;
    setSlip({
      fardId: application.fard_id,
      issueDate: application.fard_issue_date || new Date().toISOString().slice(0, 10),
      ownerName: application.applicant_name,
      cnic: application.cnic,
      tehsil: application.tehsil,
      mouza: application.mouza,
      khewatNo: application.khewat_no,
      khasraNo: application.khasra_no,
      areaKanal: application.area_kanal,
      areaMarla: application.area_marla,
      verifiedBy: application.verified_by || defaultVerifierForTehsil(application.tehsil),
    });
  }

  async function raiseObjection(event: FormEvent<HTMLFormElement>, application: OfficerApplication) {
    event.preventDefault();
    setBusyId(application.id);
    setActionError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/officer/applications/${application.id}/objection`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ remarks }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save objection.");
      setObjectionId("");
      setRemarks("");
      setNotice(`Objection recorded for ${application.tracking_id}.`);
      await loadApplications(showAllTehsils);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save objection.");
    } finally {
      setBusyId("");
    }
  }

  function updateParcelForm<K extends keyof ParcelFormFields>(
    key: K,
    value: ParcelFormFields[K],
  ) {
    setParcelForm((current) => ({ ...current, [key]: value }));
  }

  function clearParcelForm() {
    setParcelForm(emptyParcelForm);
    setEditingParcelId(null);
    setParcelError("");
  }

  function startEditParcel(parcel: LandParcel) {
    setEditingParcelId(parcel.id);
    setParcelError("");
    setParcelNotice("");
    setParcelForm({
      ownerName: parcel.owner_name,
      cnic: parcel.cnic,
      mouza: parcel.mouza,
      khewatNo: parcel.khewat_no,
      khasraNo: parcel.khasra_no,
      areaKanal: String(parcel.area_kanal),
      areaMarla: String(parcel.area_marla),
    });
    window.requestAnimationFrame(() => {
      document.getElementById("master-parcel-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  async function submitParcel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setParcelBusy(true);
    setParcelError("");
    setParcelNotice("");
    try {
      const editing = Boolean(editingParcelId);
      const response = await fetch(
        editing ? `/api/officer/parcels/${editingParcelId}` : "/api/officer/parcels",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parcelForm),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The land parcel could not be saved.");
      setParcelForm(emptyParcelForm);
      setEditingParcelId(null);
      setParcelNotice(
        editing
          ? "Land parcel updated in the master records."
          : "Land parcel added to the master records.",
      );
      await loadParcels();
    } catch (error) {
      setParcelError(error instanceof Error ? error.message : "The land parcel could not be saved.");
    } finally {
      setParcelBusy(false);
    }
  }

  async function deleteParcel(parcel: LandParcel) {
    if (
      !window.confirm(
        `Delete the land parcel for ${parcel.owner_name} (${parcel.mouza}, Khewat ${parcel.khewat_no})?`,
      )
    ) {
      return;
    }
    setDeletingParcelId(parcel.id);
    setParcelError("");
    setParcelNotice("");
    try {
      const response = await fetch(`/api/officer/parcels/${parcel.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The land parcel could not be deleted.");
      if (editingParcelId === parcel.id) {
        setParcelForm(emptyParcelForm);
        setEditingParcelId(null);
      }
      setParcelNotice("Land parcel removed from the master records.");
      await loadParcels();
    } catch (error) {
      setParcelError(
        error instanceof Error ? error.message : "The land parcel could not be deleted.",
      );
    } finally {
      setDeletingParcelId("");
    }
  }

  const pendingCount = applications.filter((application) => application.status === "pending").length;
  const approvedCount = applications.filter(
    (application) => application.status === "approved",
  ).length;
  const objectionCount = applications.filter(
    (application) => application.status === "objection",
  ).length;

  if (checking && !officer) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-5">
        <LoaderCircle className="animate-spin text-[var(--green-text)]" />
      </div>
    );
  }

  if (!officer) {
    return (
      <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid-pattern pointer-events-none absolute inset-x-0 top-0 h-96 opacity-60" />
        <div className="relative mx-auto max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
            <LockKeyhole size={21} />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--green-text)]">
            Officer access
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--text)]">
            Revenue Officer Portal
          </h1>
          <p className="mt-2 text-[12px] leading-6 text-[var(--muted)]">
            Sign in with your registered office phone number and password to review applications
            for your assigned Tehsil.
          </p>
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <Field label="Phone Number">
              <input
                autoFocus
                required
                type="tel"
                autoComplete="username"
                maxLength={15}
                value={loginPhone}
                onChange={(event) => setLoginPhone(event.target.value)}
                placeholder="0300-1111111"
                className={`${inputClass} font-mono tracking-wide`}
              />
            </Field>
            <Field label="Password">
              <input
                required
                type="password"
                autoComplete="current-password"
                maxLength={200}
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
            </Field>
            {loginNotice ? (
              <p className="text-[11px] leading-5 text-[var(--green-text)]">{loginNotice}</p>
            ) : null}
            <FormError>{loginError || pageError}</FormError>
            <button
              disabled={loginBusy || !loginPhone.trim() || !loginPassword}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] text-[12px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
            >
              {loginBusy ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <LockKeyhole size={15} />
              )}
              Sign In as Revenue Officer
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-[11px] text-[var(--muted)]">
              <span>Use your registered office phone number.</span>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Demo officer Tehsil"
                  value={demoTehsil}
                  onChange={(event) => setDemoTehsil(event.target.value)}
                  className="h-7 rounded-md border border-[var(--line)] bg-[var(--surface)] px-1.5 text-[10px] text-[var(--text)] outline-none focus:border-[var(--green)]"
                >
                  {SEEDED_OFFICERS.map((item) => (
                    <option key={item.tehsilAssigned} value={item.tehsilAssigned}>
                      {item.tehsilAssigned}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={autofillDemoOfficer}
                  className="font-medium text-[var(--green-text)] hover:underline"
                >
                  Try demo officer account
                </button>
              </div>
            </div>
          </form>
          <p className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-[10px] leading-5 text-[var(--muted)]">
            <ShieldCheck size={13} className="mt-0.5 shrink-0 text-[var(--green-text)]" />
            Officer access is protected by a signed, HTTP-only session and is scoped to the
            officer&apos;s assigned Tehsil.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageIntro
          eyebrow="Revenue officer workspace"
          title={`Tehsil ${officer.tehsilAssigned} workspace.`}
          description={`Signed in as ${officer.name} (${officer.phone}). Review applications for your Tehsil, issue approved Fards, and manage master land parcels.`}
        />
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => void refreshAll()}
            disabled={loadingApps || loadingParcels}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[11px] font-medium text-[var(--text-soft)] hover:bg-[var(--surface-muted)] disabled:opacity-60"
          >
            <RefreshCw size={13} className={loadingApps || loadingParcels ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[11px] font-medium text-[var(--text-soft)] hover:bg-[var(--surface-muted)]"
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>

      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--green-line)] bg-[var(--green-soft)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--surface)] text-[var(--green-text)]">
            <UserRound size={18} />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-[var(--text)]">{officer.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
              <span>{officer.officerId}</span>
              <span>|</span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={10} /> Tehsil {officer.tehsilAssigned}
              </span>
              <span>|</span>
              <span className="inline-flex items-center gap-1">
                <Phone size={10} /> {officer.phone}
              </span>
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--green-line)] bg-[var(--surface)] px-3 py-1.5 text-[10px] font-semibold text-[var(--green-text)]">
          <LockKeyhole size={12} /> Tehsil-Scoped Session
        </span>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={<ClipboardList size={16} />}
          label={showAllTehsils ? "Applications (all Tehsils)" : "Applications (my Tehsil)"}
          value={applications.length}
        />
        <StatCard
          icon={<Clock3 size={16} />}
          label="Awaiting review"
          value={pendingCount}
          tone="amber"
        />
        <StatCard
          icon={<BadgeCheck size={16} />}
          label="Approved / objections"
          value={`${approvedCount} / ${objectionCount}`}
          tone="green"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("applications")}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-[11px] font-semibold transition ${
              activeTab === "applications"
                ? "bg-[var(--green)] text-[var(--on-green)]"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <ClipboardList size={13} /> Applications
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("parcels")}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-[11px] font-semibold transition ${
              activeTab === "parcels"
                ? "bg-[var(--green)] text-[var(--on-green)]"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Layers size={13} /> Master Land Parcels
          </button>
        </div>

        <button
          type="button"
          aria-pressed={showAllTehsils}
          onClick={() => void toggleShowAllTehsils()}
          className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-[11px] font-medium transition ${
            showAllTehsils
              ? "border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]"
              : "border-[var(--line-strong)] bg-[var(--surface)] text-[var(--text-soft)] hover:bg-[var(--surface-muted)]"
          }`}
        >
          {showAllTehsils ? <Eye size={14} /> : <Database size={14} />}
          Show All Tehsils
        </button>
      </div>

      {pageError ? (
        <div className="mb-4">
          <FormError>{pageError}</FormError>
        </div>
      ) : null}
      {actionError ? (
        <div className="mb-4">
          <FormError>{actionError}</FormError>
        </div>
      ) : null}
      {notice ? (
        <p className="mb-4 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] px-3.5 py-3 text-[11px] leading-5 text-[var(--green-text)]">
          {notice}
        </p>
      ) : null}

      {activeTab === "applications" ? (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-[var(--text)]">
              Submitted applications{" "}
              <span className="ml-1 text-[var(--muted)]">({applications.length})</span>
            </h2>
            <p className="text-[10px] text-[var(--muted)]">
              {showAllTehsils
                ? "Showing all Tehsils. You can take action only on your assigned Tehsil."
                : `Scoped to Tehsil ${officer.tehsilAssigned}. Newest applications shown first.`}
            </p>
          </div>

          {loadingApps && applications.length === 0 ? (
            <div className="flex items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-6 py-16">
              <LoaderCircle className="animate-spin text-[var(--green-text)]" />
            </div>
          ) : applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-16 text-center">
              <Building2 size={22} className="mx-auto text-[var(--muted-soft)]" />
              <p className="mt-3 text-[13px] font-medium text-[var(--text)]">
                No applications in this view
              </p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                New requests will appear here as citizens apply.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((application) => {
                const ownedByOfficer =
                  application.tehsil.trim().toLowerCase() ===
                  officer.tehsilAssigned.trim().toLowerCase();

                return (
                  <article
                    key={application.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--muted)]">
                          <UserRound size={16} />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[13px] font-semibold text-[var(--text)]">
                              {application.applicant_name}
                            </h3>
                            <StatusPill status={application.status} />
                            {!ownedByOfficer ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-medium text-[var(--muted)]">
                                Tehsil {application.tehsil} | View only
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 font-mono text-[10px] text-[var(--muted)]">
                            {application.tracking_id} | {application.cnic}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-[var(--muted-soft)]">
                        Submitted {formatDate(application.created_at)}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-3 sm:grid-cols-4">
                      <Detail
                        label="Location"
                        value={`${application.mouza}, ${application.tehsil}`}
                      />
                      <Detail
                        label="Khewat / Khasra"
                        value={`${application.khewat_no} / ${application.khasra_no}`}
                      />
                      <Detail
                        label="Area"
                        value={`${application.area_kanal} Kanal, ${application.area_marla} Marla`}
                      />
                      <Detail label="Purpose" value={application.purpose} />
                    </div>

                    {application.matched_parcel ? (
                      <div className="mt-3 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3">
                        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--green-text)]">
                          <Database size={12} /> Matched Master Land Parcel
                        </p>
                        <p className="mt-1.5 text-[11px] leading-5 text-[var(--text-soft)]">
                          Owner: {application.matched_parcel.owner_name} | Mouza:{" "}
                          {application.matched_parcel.mouza} | Khewat / Khasra:{" "}
                          {application.matched_parcel.khewat_no} /{" "}
                          {application.matched_parcel.khasra_no} | Area:{" "}
                          {application.matched_parcel.area_kanal} Kanal,{" "}
                          {application.matched_parcel.area_marla} Marla
                        </p>
                      </div>
                    ) : (
                      <p className="mt-3 rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--surface-muted)] p-3 text-[10px] leading-5 text-[var(--muted)]">
                        No matching master parcel was found for this CNIC and location. Approval
                        will create a new parcel record automatically.
                      </p>
                    )}

                    {application.status === "pending" && ownedByOfficer ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === application.id}
                          onClick={() => void approve(application)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--green)] px-3.5 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
                        >
                          {busyId === application.id ? (
                            <LoaderCircle size={13} className="animate-spin" />
                          ) : (
                            <FileCheck2 size={14} />
                          )}
                          Approve &amp; issue Fard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setObjectionId(objectionId === application.id ? "" : application.id);
                            setRemarks("");
                            setActionError("");
                          }}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--rose-line)] bg-[var(--rose-bg)] px-3.5 text-[11px] font-medium text-[var(--rose-text)] transition hover:opacity-85"
                        >
                          <MessageSquareWarning size={14} /> Raise objection
                        </button>
                      </div>
                    ) : null}

                    {application.status === "pending" && !ownedByOfficer ? (
                      <p className="mt-3 rounded-lg border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3 text-[11px] leading-5 text-[var(--amber-text)]">
                        Pending review by the Tehsil {application.tehsil} Revenue Officer
                        (Patwari).
                      </p>
                    ) : null}

                    {application.status === "objection" && application.objection_remarks ? (
                      <p className="mt-3 rounded-lg border border-[var(--rose-line)] bg-[var(--rose-bg)] p-3 text-[11px] leading-5 text-[var(--rose-text)]">
                        <span className="font-semibold">Objection: </span>
                        {application.objection_remarks}
                      </p>
                    ) : null}

                    {application.status === "approved" ? (
                      <div className="mt-3 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3 text-[11px] text-[var(--green-text)]">
                        <p className="inline-flex items-center gap-1.5 font-semibold">
                          <Check size={13} /> Fard issued and linked to this application.
                        </p>
                        {application.fard_id ? (
                          <>
                            <p className="mt-1 text-[10px] text-[var(--muted)]">
                              Fard ID: <span className="font-mono">{application.fard_id}</span>
                              {" | Verifying Officer: "}
                              {application.verified_by ||
                                defaultVerifierForTehsil(application.tehsil)}
                            </p>
                            <button
                              type="button"
                              onClick={() => openIssuedFard(application)}
                              className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--green-line)] bg-[var(--surface)] px-3 text-[10px] font-semibold text-[var(--green-text)] transition hover:bg-[var(--green-soft)]"
                            >
                              <QrCode size={12} /> View Official Fard &amp; QR
                            </button>
                          </>
                        ) : null}
                      </div>
                    ) : null}

                    {objectionId === application.id ? (
                      <form
                        onSubmit={(event) => void raiseObjection(event, application)}
                        className="mt-4 rounded-lg border border-[var(--rose-line)] bg-[var(--surface-muted)] p-3"
                      >
                        <Field label="Reason for objection">
                          <textarea
                            required
                            minLength={3}
                            maxLength={1000}
                            rows={3}
                            value={remarks}
                            onChange={(event) => setRemarks(event.target.value)}
                            placeholder="Explain what needs to be corrected or provided..."
                            className={textareaClass}
                          />
                        </Field>
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setObjectionId("");
                              setRemarks("");
                            }}
                            className="h-9 rounded-lg px-3 text-[11px] text-[var(--muted)] hover:bg-[var(--surface)]"
                          >
                            Cancel
                          </button>
                          <button
                            disabled={busyId === application.id || remarks.trim().length < 3}
                            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#b3263f] px-3.5 text-[11px] font-semibold text-white transition hover:bg-[#961c32] disabled:opacity-60"
                          >
                            {busyId === application.id ? (
                              <LoaderCircle size={13} className="animate-spin" />
                            ) : (
                              <CircleAlert size={13} />
                            )}
                            Send objection
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section>
          <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div
              id="master-parcel-form"
              className="scroll-mt-24 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
                  {editingParcelId ? <Pencil size={18} /> : <Plus size={18} />}
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--text)]">
                    {editingParcelId ? "Edit Land Parcel" : "Add Land Parcel"}
                  </h2>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Master records for Tehsil {officer.tehsilAssigned} only.
                  </p>
                </div>
              </div>

              <form onSubmit={submitParcel} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Owner Name *">
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={parcelForm.ownerName}
                      onChange={(event) => updateParcelForm("ownerName", event.target.value)}
                      placeholder="As shown on CNIC"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Owner CNIC *" hint="13 digits; dashes optional.">
                    <input
                      required
                      inputMode="numeric"
                      maxLength={15}
                      value={parcelForm.cnic}
                      onChange={(event) => updateParcelForm("cnic", event.target.value)}
                      placeholder="34101-1234567-1"
                      className={`${inputClass} font-mono tracking-wide`}
                    />
                  </Field>
                  <Field label="Tehsil">
                    <input
                      readOnly
                      aria-readonly="true"
                      value={officer.tehsilAssigned}
                      className={`${inputClass} cursor-not-allowed opacity-75`}
                    />
                  </Field>
                  <Field label="Mouza / Village *">
                    <input
                      required
                      maxLength={100}
                      value={parcelForm.mouza}
                      onChange={(event) => updateParcelForm("mouza", event.target.value)}
                      placeholder="Mouza name"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Khewat Number *">
                    <input
                      required
                      maxLength={40}
                      value={parcelForm.khewatNo}
                      onChange={(event) => updateParcelForm("khewatNo", event.target.value)}
                      placeholder="e.g. 214"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Khasra Number *">
                    <input
                      required
                      maxLength={40}
                      value={parcelForm.khasraNo}
                      onChange={(event) => updateParcelForm("khasraNo", event.target.value)}
                      placeholder="e.g. 87/3"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Area (Kanal)">
                    <input
                      type="number"
                      min="0"
                      max="999999"
                      step="0.01"
                      value={parcelForm.areaKanal}
                      onChange={(event) => updateParcelForm("areaKanal", event.target.value)}
                      placeholder="0"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Area (Marla)" hint="Less than 20.">
                    <input
                      type="number"
                      min="0"
                      max="19.99"
                      step="0.01"
                      value={parcelForm.areaMarla}
                      onChange={(event) => updateParcelForm("areaMarla", event.target.value)}
                      placeholder="0"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <FormError>{parcelError}</FormError>
                {parcelNotice ? (
                  <p className="rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] px-3.5 py-3 text-[11px] leading-5 text-[var(--green-text)]">
                    {parcelNotice}
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-4">
                  {editingParcelId ? (
                    <button
                      type="button"
                      onClick={clearParcelForm}
                      className="h-10 rounded-lg border border-[var(--line-strong)] px-4 text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)]"
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                  <button
                    disabled={parcelBusy}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-4 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
                  >
                    {parcelBusy ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : editingParcelId ? (
                      <Pencil size={14} />
                    ) : (
                      <Plus size={14} />
                    )}
                    {editingParcelId ? "Save Changes" : "Add Land Parcel"}
                  </button>
                </div>
              </form>
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text)]">
                    <Layers size={16} className="text-[var(--green-text)]" /> Master Land Parcels
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                    Registered parcels in Tehsil {officer.tehsilAssigned}.
                  </p>
                </div>
                <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[10px] text-[var(--muted)]">
                  {parcels.length} parcel{parcels.length === 1 ? "" : "s"}
                </span>
              </div>

              {loadingParcels && parcels.length === 0 ? (
                <div className="flex items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-6 py-16">
                  <LoaderCircle className="animate-spin text-[var(--green-text)]" />
                </div>
              ) : parcels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-12 text-center">
                  <Layers size={22} className="mx-auto text-[var(--muted-soft)]" />
                  <p className="mt-3 text-[13px] font-medium text-[var(--text)]">
                    No land parcels recorded
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Add the first master land parcel for your Tehsil using the form.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {parcels.map((parcel) => (
                    <article
                      key={parcel.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[13px] font-semibold text-[var(--text)]">
                            {parcel.owner_name}
                          </h3>
                          <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                            {parcel.cnic} | Tehsil {parcel.tehsil}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditParcel(parcel)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line-strong)] px-2.5 text-[10px] font-medium text-[var(--text-soft)] hover:bg-[var(--surface-muted)]"
                          >
                            <Pencil size={11} /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingParcelId === parcel.id}
                            onClick={() => void deleteParcel(parcel)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--rose-line)] bg-[var(--rose-bg)] px-2.5 text-[10px] font-medium text-[var(--rose-text)] hover:opacity-85 disabled:opacity-50"
                          >
                            {deletingParcelId === parcel.id ? (
                              <LoaderCircle size={11} className="animate-spin" />
                            ) : (
                              <Trash2 size={11} />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-3 sm:grid-cols-4">
                        <Detail label="Mouza" value={parcel.mouza} />
                        <Detail label="Khewat No." value={parcel.khewat_no} />
                        <Detail label="Khasra No." value={parcel.khasra_no} />
                        <Detail
                          label="Area"
                          value={`${parcel.area_kanal} Kanal, ${parcel.area_marla} Marla`}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <p className="mt-6 flex items-center gap-2 text-[10px] leading-5 text-[var(--muted-soft)]">
        <ShieldCheck size={12} /> Application records and officer actions are processed securely.
      </p>

      <FardSlipModal slip={slip} onClose={() => setSlip(null)} />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone = "neutral",
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  tone?: "neutral" | "amber" | "green";
}) {
  const color =
    tone === "amber"
      ? "text-[var(--amber-text)]"
      : tone === "green"
        ? "text-[var(--green-text)]"
        : "text-[var(--muted)]";
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className={color}>{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-[22px] font-semibold tracking-[-0.04em] text-[var(--text)]">{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-[0.1em] text-[var(--muted-soft)]">{label}</p>
      <p className="mt-1 text-[11px] capitalize text-[var(--text-soft)]">{value}</p>
    </div>
  );
}
