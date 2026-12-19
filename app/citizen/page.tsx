"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  FilePlus2,
  Fingerprint,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRound,
} from "lucide-react";
import { FardSlipModal } from "@/components/fard-slip";
import { Field, FormError, inputClass, PageIntro, selectClass, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { DEMO_CITIZENS } from "@/lib/citizen-demo";
import { TEHSILS } from "@/lib/officers";
import type {
  CitizenDashboardData,
  CitizenLandParcel,
  FardSlipData,
  TrackedApplication,
} from "@/lib/types";

type AuthTab = "signin" | "register";

type SignInFields = {
  cnic: string;
  password: string;
};

type RegisterFields = {
  fullName: string;
  cnic: string;
  phone: string;
  tehsil: string;
  password: string;
};

type ApplicationFormFields = {
  tehsil: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  purpose: string;
  areaKanal: string;
  areaMarla: string;
};

const DEMO_CITIZEN =
  DEMO_CITIZENS.find((citizen) => citizen.cnic === "34101-1234567-1") ?? DEMO_CITIZENS[0];

function emptyApplicationForm(tehsil: string): ApplicationFormFields {
  return {
    tehsil,
    mouza: "",
    khewatNo: "",
    khasraNo: "",
    purpose: "personal",
    areaKanal: "",
    areaMarla: "",
  };
}

export default function CitizenPage() {
  const [checking, setChecking] = useState(true);
  const [data, setData] = useState<CitizenDashboardData | null>(null);
  const [loadError, setLoadError] = useState("");

  const [authTab, setAuthTab] = useState<AuthTab>("signin");
  const [signIn, setSignIn] = useState<SignInFields>({ cnic: "", password: "" });
  const [registerForm, setRegisterForm] = useState<RegisterFields>({
    fullName: "",
    cnic: "",
    phone: "",
    tehsil: TEHSILS[0],
    password: "",
  });
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [form, setForm] = useState<ApplicationFormFields>(emptyApplicationForm(""));
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applyNotice, setApplyNotice] = useState("");
  const [trackingId, setTrackingId] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ApplicationFormFields>(emptyApplicationForm(""));
  const [editError, setEditError] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [myNotice, setMyNotice] = useState("");

  const [slip, setSlip] = useState<FardSlipData | null>(null);

  const loadMe = useCallback(async () => {
    try {
      const response = await fetch("/api/citizen/me", { cache: "no-store" });
      if (response.status === 401) {
        setData(null);
        setLoadError("");
        return;
      }
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to load your citizen dashboard.");
      }
      const nextData = payload as CitizenDashboardData;
      setData(nextData);
      setLoadError("");
      setForm((current) =>
        current.tehsil
          ? current
          : emptyApplicationForm(
              nextData.citizen.tehsil || nextData.lands[0]?.tehsil || TEHSILS[0],
            ),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load your citizen dashboard.",
      );
      setData(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      await loadMe();
      if (active) setChecking(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadMe]);

  function updateForm<K extends keyof ApplicationFormFields>(
    key: K,
    value: ApplicationFormFields[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateEditForm<K extends keyof ApplicationFormFields>(
    key: K,
    value: ApplicationFormFields[K],
  ) {
    setEditForm((current) => ({ ...current, [key]: value }));
  }

  function autofillDemo() {
    setAuthTab("signin");
    setSignIn({ cnic: DEMO_CITIZEN.cnic, password: DEMO_CITIZEN.password });
    setAuthError("");
    setAuthNotice(`Demo citizen account filled for ${DEMO_CITIZEN.fullName}. Click Sign In to continue.`);
  }

  async function submitSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");
    try {
      const response = await fetch("/api/citizen/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signIn),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Sign-in failed.");
      setSignIn({ cnic: "", password: "" });
      await loadMe();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function submitRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");
    try {
      const response = await fetch("/api/citizen/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerForm),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Registration failed.");
      setRegisterForm({
        fullName: "",
        cnic: "",
        phone: "",
        tehsil: TEHSILS[0],
        password: "",
      });
      await loadMe();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    await fetch("/api/citizen/logout", { method: "POST" });
    setData(null);
    setForm(emptyApplicationForm(""));
    setEditingId(null);
    setSlip(null);
    setApplyError("");
    setApplyNotice("");
    setTrackingId("");
    setMyNotice("");
    setSignIn({ cnic: "", password: "" });
    setAuthTab("signin");
    setAuthError("");
    setAuthNotice("");
  }

  async function refreshDashboard() {
    await loadMe();
  }

  function requestFardForParcel(parcel: CitizenLandParcel) {
    setForm({
      tehsil: parcel.tehsil,
      mouza: parcel.mouza,
      khewatNo: parcel.khewat_no,
      khasraNo: parcel.khasra_no,
      purpose: "personal",
      areaKanal: String(parcel.area_kanal),
      areaMarla: String(parcel.area_marla),
    });
    setApplyError("");
    setApplyNotice(
      `Loaded the ${parcel.mouza} parcel into the Fard request form. Choose a purpose and submit.`,
    );
    window.requestAnimationFrame(() => {
      document.getElementById("new-application")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    setSubmitting(true);
    setApplyError("");
    setApplyNotice("");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tehsil: form.tehsil,
          mouza: form.mouza,
          khewatNo: form.khewatNo,
          khasraNo: form.khasraNo,
          purpose: form.purpose,
          areaKanal: form.areaKanal,
          areaMarla: form.areaMarla,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Application could not be submitted.");
      setTrackingId(payload.trackingId as string);
      const defaultTehsil = data.citizen.tehsil || data.lands[0]?.tehsil || TEHSILS[0];
      setForm(emptyApplicationForm(defaultTehsil));
      await loadMe();
      setApplyNotice("Your Fard application was submitted successfully and is now pending review.");
    } catch (error) {
      setApplyError(
        error instanceof Error ? error.message : "Application could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(application: TrackedApplication) {
    setEditingId(application.trackingId);
    setEditError("");
    setMyNotice("");
    setEditForm({
      tehsil: application.tehsil,
      mouza: application.mouza,
      khewatNo: application.khewatNo,
      khasraNo: application.khasraNo,
      purpose: application.purpose,
      areaKanal: String(application.areaKanal),
      areaMarla: String(application.areaMarla),
    });
  }

  async function resubmitApplication(
    event: FormEvent<HTMLFormElement>,
    application: TrackedApplication,
  ) {
    event.preventDefault();
    setEditSubmitting(true);
    setEditError("");
    try {
      const response = await fetch(
        `/api/applications/${encodeURIComponent(application.trackingId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editForm),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Application could not be resubmitted.");
      setEditingId(null);
      setMyNotice(
        `Application ${application.trackingId} was resubmitted and is now pending review.`,
      );
      await loadMe();
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : "Application could not be resubmitted.",
      );
    } finally {
      setEditSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-5">
        <LoaderCircle className="animate-spin text-[var(--green-text)]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="relative mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid-pattern pointer-events-none absolute inset-x-0 top-0 h-96 opacity-60" />
        <div className="relative mx-auto max-w-md">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
              <ShieldCheck size={21} />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--green-text)]">
              Citizen portal access
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--text)]">
              Citizen Registration &amp; Sign In
            </h1>
            <p className="mt-2 text-[12px] leading-6 text-[var(--muted)]">
              Sign in with your CNIC and password to view your registered lands, request a Fard,
              and follow your applications.
            </p>

            <div className="mt-6 inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signin");
                  setAuthError("");
                  setAuthNotice("");
                }}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold transition ${
                  authTab === "signin"
                    ? "bg-[var(--green)] text-[var(--on-green)]"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setAuthError("");
                  setAuthNotice("");
                }}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold transition ${
                  authTab === "register"
                    ? "bg-[var(--green)] text-[var(--on-green)]"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                Register
              </button>
            </div>

            {authNotice ? (
              <p className="mt-4 text-[11px] leading-5 text-[var(--green-text)]">{authNotice}</p>
            ) : null}

            {authTab === "signin" ? (
              <form onSubmit={submitSignIn} className="mt-5 space-y-4">
                <Field label="CNIC" hint="13 digits; dashes are optional.">
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="username"
                    maxLength={15}
                    value={signIn.cnic}
                    onChange={(event) =>
                      setSignIn((current) => ({ ...current, cnic: event.target.value }))
                    }
                    placeholder="34101-1234567-1"
                    className={`${inputClass} font-mono tracking-wide`}
                  />
                </Field>
                <Field label="Password">
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={signIn.password}
                    onChange={(event) =>
                      setSignIn((current) => ({ ...current, password: event.target.value }))
                    }
                    placeholder="Enter your password"
                    className={inputClass}
                  />
                </Field>
                <FormError>{authError}</FormError>
                <button
                  disabled={authBusy || !signIn.cnic.trim() || !signIn.password}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] text-[12px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
                >
                  {authBusy ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <LogIn size={15} />
                  )}
                  Sign In as Citizen
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-[11px] text-[var(--muted)]">
                  <span>Use your registered CNIC and password.</span>
                  <button
                    type="button"
                    onClick={autofillDemo}
                    className="font-medium text-[var(--green-text)] hover:underline"
                  >
                    Try demo citizen account
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={submitRegister} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full Name">
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={registerForm.fullName}
                      onChange={(event) =>
                        setRegisterForm((current) => ({
                          ...current,
                          fullName: event.target.value,
                        }))
                      }
                      placeholder="As shown on your CNIC"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="CNIC" hint="13 digits; dashes are optional.">
                    <input
                      required
                      inputMode="numeric"
                      maxLength={15}
                      value={registerForm.cnic}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, cnic: event.target.value }))
                      }
                      placeholder="35202-1234567-1"
                      className={`${inputClass} font-mono tracking-wide`}
                    />
                  </Field>
                  <Field label="Phone Number">
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      maxLength={15}
                      value={registerForm.phone}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, phone: event.target.value }))
                      }
                      placeholder="0300-1234567"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Primary Tehsil">
                    <select
                      required
                      value={registerForm.tehsil}
                      onChange={(event) =>
                        setRegisterForm((current) => ({
                          ...current,
                          tehsil: event.target.value,
                        }))
                      }
                      className={selectClass}
                    >
                      {TEHSILS.map((tehsil) => (
                        <option key={tehsil} value={tehsil}>
                          {tehsil}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Password" hint="At least 6 characters. Stored securely as a hash.">
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={200}
                    value={registerForm.password}
                    onChange={(event) =>
                      setRegisterForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                    placeholder="Create a password"
                    className={inputClass}
                  />
                </Field>
                <FormError>{authError}</FormError>
                <button
                  disabled={authBusy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] text-[12px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
                >
                  {authBusy ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <UserPlus size={15} />
                  )}
                  Create Citizen Account
                </button>
              </form>
            )}

            {loadError ? (
              <div className="mt-4">
                <FormError>{loadError}</FormError>
              </div>
            ) : null}

            <p className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-[10px] leading-5 text-[var(--muted)]">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-[var(--green-text)]" />
              Citizen access is protected by a signed, HTTP-only session cookie. CNIC numbers are
              normalized and passwords are stored as salted hashes.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const citizen = data.citizen;
  const officer = data.officer;
  const tehsilOptions = Array.from(
    new Set<string>([...TEHSILS, form.tehsil, citizen.tehsil].filter(Boolean)),
  );
  const editTehsilOptions = Array.from(
    new Set<string>([...TEHSILS, editForm.tehsil].filter(Boolean)),
  );

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageIntro
          eyebrow="Citizen portal"
          title={`Welcome, ${citizen.fullName.split(" ")[0]}.`}
          description="View your registered land parcels, request a Fard, and follow every application update from one dashboard."
        />
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => void refreshDashboard()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[11px] font-medium text-[var(--text-soft)] hover:bg-[var(--surface-muted)]"
          >
            <RefreshCw size={13} /> Refresh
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
            <p className="text-[13px] font-semibold text-[var(--text)]">{citizen.fullName}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
              <span>{citizen.cnic}</span>
              {citizen.phone ? (
                <>
                  <span>|</span>
                  <span>{citizen.phone}</span>
                </>
              ) : null}
              {citizen.tehsil ? (
                <>
                  <span>|</span>
                  <span>Tehsil {citizen.tehsil}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--green-line)] bg-[var(--surface)] px-3 py-1.5 text-[10px] font-semibold text-[var(--green-text)]">
          <LockKeyhole size={12} /> Verified Citizen Session
        </span>
      </div>

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text)]">
              <Building2 size={16} className="text-[var(--green-text)]" /> My Registered Lands
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--muted)]">
              Land parcels in <span className="font-mono">land_parcels</span> matched to CNIC{" "}
              <span className="font-mono">{citizen.cnic}</span>.
            </p>
          </div>
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[10px] text-[var(--muted)]">
            {data.lands.length} parcel{data.lands.length === 1 ? "" : "s"}
          </span>
        </div>

        {data.lands.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-12 text-center">
            <Building2 size={22} className="mx-auto text-[var(--muted-soft)]" />
            <p className="mt-3 text-[13px] font-medium text-[var(--text)]">
              No registered land parcels found
            </p>
            <p className="mx-auto mt-1 max-w-md text-[11px] leading-5 text-[var(--muted)]">
              No parcels in <span className="font-mono">land_parcels</span> match your CNIC yet.
              You can still submit a new Fard request below.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.lands.map((parcel) => (
              <article
                key={parcel.id}
                className="flex flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
                      <MapPin size={15} />
                    </span>
                    <div>
                      <h3 className="text-[13px] font-semibold text-[var(--text)]">
                        {parcel.mouza}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                        {parcel.owner_name} | Tehsil {parcel.tehsil}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid flex-1 grid-cols-2 gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-3">
                  <ParcelDetail label="Tehsil" value={parcel.tehsil} />
                  <ParcelDetail label="Mouza" value={parcel.mouza} />
                  <ParcelDetail label="Khewat No." value={parcel.khewat_no} />
                  <ParcelDetail label="Khasra No." value={parcel.khasra_no} />
                  <div className="col-span-2">
                    <ParcelDetail
                      label="Area"
                      value={`${parcel.area_kanal} Kanal, ${parcel.area_marla} Marla`}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => requestFardForParcel(parcel)}
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-4 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)]"
                >
                  <FilePlus2 size={14} /> Apply for Fard
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        <section
          id="new-application"
          className="scroll-mt-24 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-7"
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
                <FilePlus2 size={19} />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  Apply for a Fard
                </h2>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  Applicant name and CNIC are locked to your verified citizen profile.
                </p>
              </div>
            </div>
          </div>

          {trackingId ? (
            <div className="mb-5 flex flex-col gap-2 rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--green-text)]" />
                <div>
                  <p className="text-[12px] font-semibold text-[var(--green-text)]">
                    Application submitted successfully
                  </p>
                  <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">
                    Keep this Tracking ID for your records. You can follow the live status under My Applications.
                  </p>
                </div>
              </div>
              <code className="w-fit rounded-lg border border-[var(--green-line)] bg-[var(--surface)] px-3 py-2 font-mono text-[12px] font-semibold tracking-wider text-[var(--green-text)]">
                {trackingId}
              </code>
            </div>
          ) : null}

          {applyNotice ? (
            <p className="mb-5 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3 text-[11px] leading-5 text-[var(--green-text)]">
              {applyNotice}
            </p>
          ) : null}

          <form onSubmit={submitApplication} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Applicant Full Name" hint="Locked to your citizen profile.">
                <input
                  readOnly
                  aria-readonly="true"
                  value={citizen.fullName}
                  className={`${inputClass} cursor-not-allowed opacity-75`}
                />
              </Field>
              <Field label="Applicant CNIC" hint="Locked to prevent applying with another CNIC.">
                <input
                  readOnly
                  aria-readonly="true"
                  value={citizen.cnic}
                  className={`${inputClass} cursor-not-allowed font-mono tracking-wide opacity-75`}
                />
              </Field>
              <Field label="Tehsil *">
                <select
                  required
                  value={form.tehsil || citizen.tehsil || TEHSILS[0]}
                  onChange={(event) => updateForm("tehsil", event.target.value)}
                  className={selectClass}
                >
                  {tehsilOptions.map((tehsil) => (
                    <option key={tehsil} value={tehsil}>
                      {tehsil}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mouza / Village *">
                <input
                  required
                  maxLength={100}
                  value={form.mouza}
                  onChange={(event) => updateForm("mouza", event.target.value)}
                  placeholder="Enter your mouza"
                  className={inputClass}
                />
              </Field>
              <Field label="Khewat Number *">
                <input
                  required
                  maxLength={40}
                  value={form.khewatNo}
                  onChange={(event) => updateForm("khewatNo", event.target.value)}
                  placeholder="e.g. 214"
                  className={inputClass}
                />
              </Field>
              <Field label="Khasra Number *">
                <input
                  required
                  maxLength={40}
                  value={form.khasraNo}
                  onChange={(event) => updateForm("khasraNo", event.target.value)}
                  placeholder="e.g. 87/3"
                  className={inputClass}
                />
              </Field>
              <Field label="Area (Kanal)" hint="Optional. Leave blank if unknown.">
                <input
                  type="number"
                  min="0"
                  max="999999"
                  step="0.01"
                  value={form.areaKanal}
                  onChange={(event) => updateForm("areaKanal", event.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </Field>
              <Field label="Area (Marla)" hint="Optional; less than 20.">
                <input
                  type="number"
                  min="0"
                  max="19.99"
                  step="0.01"
                  value={form.areaMarla}
                  onChange={(event) => updateForm("areaMarla", event.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </Field>
              <Field label="Purpose *">
                <select
                  required
                  value={form.purpose}
                  onChange={(event) => updateForm("purpose", event.target.value)}
                  className={selectClass}
                >
                  <option value="sale">Sale</option>
                  <option value="loan">Loan</option>
                  <option value="personal">Personal record</option>
                </select>
              </Field>
            </div>
            <FormError>{applyError}</FormError>
            <div className="flex flex-col justify-between gap-4 border-t border-[var(--line)] pt-5 sm:flex-row sm:items-center">
              <p className="flex items-center gap-2 text-[10px] leading-5 text-[var(--muted)]">
                <ShieldCheck size={14} className="shrink-0 text-[var(--green-text)]" /> Your
                application is linked to your citizen account and reviewed by your Tehsil Patwari.
              </p>
              <button
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-5 text-[12px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)] disabled:opacity-60"
              >
                {submitting ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <FilePlus2 size={15} />
                )}
                Submit Fard Request
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] text-[var(--green-text)]">
                <UserCheck size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  My Tehsil Revenue Officer (Patwari)
                </h2>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  Automatically assigned to Tehsil {citizen.tehsil || "-"}.
                </p>
              </div>
            </div>

            {officer ? (
              <div className="rounded-xl border border-[var(--green-line)] bg-[var(--green-soft)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text)]">
                      {officer.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--muted)]">
                      <MapPin size={10} /> Patwari | Revenue Officer, Tehsil{" "}
                      {officer.tehsilAssigned}
                    </p>
                  </div>
                  <BadgeCheck size={17} className="text-[var(--green-text)]" />
                </div>
                <div className="mt-3 space-y-1.5 border-t border-[var(--green-line)] pt-3 text-[11px] text-[var(--text-soft)]">
                  <p className="flex items-center gap-2">
                    <MapPin size={12} className="text-[var(--green-text)]" /> Tehsil:{" "}
                    {officer.tehsilAssigned}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={12} className="text-[var(--green-text)]" /> Phone:{" "}
                    <a href={`tel:${officer.phone}`} className="font-medium hover:underline">
                      {officer.phone}
                    </a>
                  </p>
                  <p className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
                    <ShieldCheck size={12} /> Officer ID: {officer.officerId}
                  </p>
                </div>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--surface-muted)] p-4 text-[11px] leading-5 text-[var(--muted)]">
                No Revenue Officer is assigned to your Tehsil yet. Please contact the Tehsil office
                for assistance.
              </p>
            )}

            <p className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-[var(--muted-soft)]">
              <Fingerprint size={12} className="mt-0.5 shrink-0 text-[var(--green-text)]" />
              All applications in Tehsil {citizen.tehsil || "-"} are reviewed and verified by this
              Tehsil Patwari.
            </p>
          </section>
        </aside>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text)]">
              <ClipboardList size={16} className="text-[var(--green-text)]" /> My Applications
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--muted)]">
              Status badges, Patwari remarks, resubmission on objection, and official Fard
              downloads for approved requests.
            </p>
          </div>
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[10px] text-[var(--muted)]">
            {data.applications.length} application{data.applications.length === 1 ? "" : "s"}
          </span>
        </div>

        {myNotice ? (
          <p className="mb-4 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3 text-[11px] leading-5 text-[var(--green-text)]">
            {myNotice}
          </p>
        ) : null}

        {data.applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-12 text-center">
            <ClipboardList size={22} className="mx-auto text-[var(--muted-soft)]" />
            <p className="mt-3 text-[13px] font-medium text-[var(--text)]">
              No Fard applications yet
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Use the form above or the Apply for Fard button on one of your parcels to begin.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.applications.map((application) => (
              <CitizenApplicationCard
                key={`${application.trackingId}-${application.updatedAt}`}
                application={application}
                citizenName={citizen.fullName}
                citizenCnic={citizen.cnic}
                tehsilOptions={editTehsilOptions}
                editing={editingId === application.trackingId}
                editForm={editForm}
                editError={editError}
                editSubmitting={editSubmitting}
                onStartEdit={() => startEdit(application)}
                onCancelEdit={() => setEditingId(null)}
                onEditChange={updateEditForm}
                onSubmitEdit={(event) => void resubmitApplication(event, application)}
                onDownloadFard={(slipData) => setSlip(slipData)}
              />
            ))}
          </div>
        )}
      </section>

      <FardSlipModal slip={slip} onClose={() => setSlip(null)} />
    </div>
  );
}

function ParcelDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-[0.1em] text-[var(--muted-soft)]">{label}</p>
      <p className="mt-0.5 text-[11px] font-medium text-[var(--text-soft)]">{value}</p>
    </div>
  );
}

function CitizenApplicationCard({
  application,
  citizenName,
  citizenCnic,
  tehsilOptions,
  editing,
  editForm,
  editError,
  editSubmitting,
  onStartEdit,
  onCancelEdit,
  onEditChange,
  onSubmitEdit,
  onDownloadFard,
}: {
  application: TrackedApplication;
  citizenName: string;
  citizenCnic: string;
  tehsilOptions: string[];
  editing: boolean;
  editForm: ApplicationFormFields;
  editError: string;
  editSubmitting: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onEditChange: <K extends keyof ApplicationFormFields>(
    key: K,
    value: ApplicationFormFields[K],
  ) => void;
  onSubmitEdit: (event: FormEvent<HTMLFormElement>) => void;
  onDownloadFard: (slip: FardSlipData) => void;
}) {
  const options = tehsilOptions.includes(application.tehsil)
    ? tehsilOptions
    : [...tehsilOptions, application.tehsil];

  return (
    <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--muted)]">
            <UserRound size={16} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-mono text-[12px] font-semibold text-[var(--text)]">
                {application.trackingId}
              </h3>
              <StatusPill status={application.status} />
            </div>
            <p className="mt-1 text-[10px] text-[var(--muted)]">
              {application.applicantName} | {application.cnic}
            </p>
          </div>
        </div>
        <span className="text-[10px] text-[var(--muted-soft)]">
          Submitted {formatDate(application.submittedAt)} | Updated{" "}
          {formatDate(application.updatedAt)}
        </span>
      </div>

      <div className="mt-4 grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-3 sm:grid-cols-4">
        <Detail label="Location" value={`${application.mouza}, ${application.tehsil}`} />
        <Detail
          label="Khewat / Khasra"
          value={`${application.khewatNo} / ${application.khasraNo}`}
        />
        <Detail
          label="Area"
          value={`${application.areaKanal} Kanal, ${application.areaMarla} Marla`}
        />
        <Detail label="Purpose" value={application.purpose} />
      </div>

      {application.remarks ? (
        <div
          className={`mt-3 rounded-lg border p-3 ${
            application.status === "objection"
              ? "border-[var(--rose-line)] bg-[var(--rose-bg)]"
              : "border-[var(--line)] bg-[var(--surface-muted)]"
          }`}
        >
          <p
            className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${
              application.status === "objection" ? "text-[var(--rose-text)]" : "text-[var(--muted)]"
            }`}
          >
            Patwari remarks
          </p>
          <p
            className={`mt-1.5 text-[11px] leading-5 ${
              application.status === "objection" ? "text-[var(--rose-text)]" : "text-[var(--text-soft)]"
            }`}
          >
            {application.remarks}
          </p>
        </div>
      ) : null}

      {application.status === "pending" ? (
        <p className="mt-3 rounded-lg border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3 text-[11px] leading-5 text-[var(--amber-text)]">
          Pending review by the Tehsil {application.tehsil} Revenue Officer (Patwari).
        </p>
      ) : null}

      {application.status === "approved" && application.fard ? (
        <div className="mt-3 space-y-3 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3">
          <p className="text-[11px] font-semibold text-[var(--green-text)]">
            Approved | Issued Fard ID: {application.fard.fardId}
          </p>
          <p className="text-[10px] text-[var(--muted)]">
            Verifying Officer: {application.fard.verifiedBy}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/?id=${encodeURIComponent(application.fard.fardId)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--green-line)] bg-[var(--surface)] px-3 text-[11px] font-medium text-[var(--green-text)]"
            >
              Verify online <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => onDownloadFard(application.fard as FardSlipData)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--green)] px-3 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)]"
            >
              <Download size={13} /> Download Official Fard Slip
            </button>
          </div>
        </div>
      ) : null}

      {application.status === "approved" && !application.fard ? (
        <p className="mt-3 rounded-lg border border-[var(--green-line)] bg-[var(--green-soft)] p-3 text-[11px] leading-5 text-[var(--green-text)]">
          Approved. Issued Fard details will be available here shortly.
        </p>
      ) : null}

      {application.status === "objection" && !editing ? (
        <button
          type="button"
          onClick={onStartEdit}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--green)] px-3.5 text-[11px] font-semibold text-[var(--on-green)] transition hover:bg-[var(--green-hover)]"
        >
          <Pencil size={13} /> Edit & Resubmit
        </button>
      ) : null}

      {editing ? (
        <form
          onSubmit={onSubmitEdit}
          className="mt-4 space-y-4 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-4"
        >
          <div>
            <p className="text-[12px] font-semibold text-[var(--text)]">
              Edit & Resubmit Application
            </p>
            <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">
              Correct the parcel details below. Applicant name and CNIC stay locked to your
              citizen profile. Resubmitting sends the application back to Pending for the Tehsil{" "}
              {application.tehsil} Patwari.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Applicant Full Name" hint="Locked.">
              <input
                readOnly
                aria-readonly="true"
                value={citizenName}
                className={`${inputClass} cursor-not-allowed opacity-75`}
              />
            </Field>
            <Field label="Applicant CNIC" hint="Locked.">
              <input
                readOnly
                aria-readonly="true"
                value={citizenCnic}
                className={`${inputClass} cursor-not-allowed font-mono tracking-wide opacity-75`}
              />
            </Field>
            <Field label="Tehsil *">
              <select
                required
                value={editForm.tehsil}
                onChange={(event) => onEditChange("tehsil", event.target.value)}
                className={selectClass}
              >
                {options.map((tehsil) => (
                  <option key={tehsil} value={tehsil}>
                    {tehsil}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Mouza / Village *">
              <input
                required
                maxLength={100}
                value={editForm.mouza}
                onChange={(event) => onEditChange("mouza", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Khewat Number *">
              <input
                required
                maxLength={40}
                value={editForm.khewatNo}
                onChange={(event) => onEditChange("khewatNo", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Khasra Number *">
              <input
                required
                maxLength={40}
                value={editForm.khasraNo}
                onChange={(event) => onEditChange("khasraNo", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Area (Kanal)">
              <input
                type="number"
                min="0"
                max="999999"
                step="0.01"
                value={editForm.areaKanal}
                onChange={(event) => onEditChange("areaKanal", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Area (Marla)">
              <input
                type="number"
                min="0"
                max="19.99"
                step="0.01"
                value={editForm.areaMarla}
                onChange={(event) => onEditChange("areaMarla", event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Purpose *">
              <select
                required
                value={editForm.purpose}
                onChange={(event) => onEditChange("purpose", event.target.value)}
                className={selectClass}
              >
                <option value="sale">Sale</option>
                <option value="loan">Loan</option>
                <option value="personal">Personal record</option>
              </select>
            </Field>
          </div>
          <FormError>{editError}</FormError>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancelEdit}
              className="h-9 rounded-lg px-3 text-[11px] text-[var(--muted)] hover:bg-[var(--surface)]"
            >
              Cancel
            </button>
            <button
              disabled={editSubmitting}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--green)] px-3.5 text-[11px] font-semibold text-[var(--on-green)] disabled:opacity-60"
            >
              {editSubmitting ? (
                <LoaderCircle size={13} className="animate-spin" />
              ) : (
                <Pencil size={13} />
              )}
              Resubmit application
            </button>
          </div>
        </form>
      ) : null}
    </article>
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
