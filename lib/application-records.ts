import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatCnic, maskCnic } from "@/lib/format";
import { defaultVerifierForTehsil } from "@/lib/officers";
import type {
  ApplicationPurpose,
  ApplicationStatus,
  FardSlipData,
  TrackedApplication,
} from "@/lib/types";

export type ApplicationRow = {
  id: string;
  tracking_id: string;
  applicant_name: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewat_no: string;
  khasra_no: string;
  area_kanal: number | string;
  area_marla: number | string;
  purpose: ApplicationPurpose;
  status: ApplicationStatus;
  objection_remarks: string | null;
  created_at: string;
  updated_at: string;
};

type FardRow = {
  application_id: string;
  fard_id: string;
  issue_date: string;
  land_parcel_id: string;
  verified_by?: string | null;
};

type ParcelRow = {
  id: string;
  owner_name: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewat_no: string;
  khasra_no: string;
  area_kanal: number | string;
  area_marla: number | string;
};

/**
 * Hydrates application rows with issued Fard details.
 * When `unmaskCnic` is true (authenticated owner dashboard), the returned
 * Fard slip carries the full CNIC for the official downloadable record.
 */
export async function hydrateApplications(
  supabase: SupabaseClient,
  applications: ApplicationRow[],
  options: { unmaskCnic?: boolean } = {},
): Promise<TrackedApplication[]> {
  const approvedIds = applications
    .filter((application) => application.status === "approved")
    .map((application) => application.id);

  const fardByApplication = new Map<string, FardRow>();
  const parcelById = new Map<string, ParcelRow>();

  if (approvedIds.length > 0) {
    const { data: fardRows, error: fardError } = await supabase
      .from("issued_fards")
      .select("*")
      .in("application_id", approvedIds);
    if (fardError) throw fardError;

    const fards = (fardRows ?? []) as FardRow[];
    for (const fard of fards) fardByApplication.set(fard.application_id, fard);

    const parcelIds = [...new Set(fards.map((fard) => fard.land_parcel_id).filter(Boolean))];
    if (parcelIds.length > 0) {
      const { data: parcelRows, error: parcelError } = await supabase
        .from("land_parcels")
        .select("id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla")
        .in("id", parcelIds);
      if (parcelError) throw parcelError;
      for (const parcel of (parcelRows ?? []) as ParcelRow[]) {
        parcelById.set(parcel.id, parcel);
      }
    }
  }

  return applications.map((application) => {
    const fardRow = fardByApplication.get(application.id) ?? null;
    const parcel = fardRow ? parcelById.get(fardRow.land_parcel_id) ?? null : null;
    let fard: FardSlipData | null = null;

    if (fardRow && parcel) {
      const storedVerifier =
        typeof fardRow.verified_by === "string" && fardRow.verified_by.trim()
          ? fardRow.verified_by.trim()
          : null;
      fard = {
        fardId: fardRow.fard_id,
        issueDate: fardRow.issue_date,
        ownerName: parcel.owner_name,
        cnic: options.unmaskCnic ? formatCnic(parcel.cnic) : maskCnic(parcel.cnic),
        tehsil: parcel.tehsil,
        mouza: parcel.mouza,
        khewatNo: parcel.khewat_no,
        khasraNo: parcel.khasra_no,
        areaKanal: Number(parcel.area_kanal),
        areaMarla: Number(parcel.area_marla),
        verifiedBy: storedVerifier ?? defaultVerifierForTehsil(parcel.tehsil),
      };
    }

    return {
      trackingId: application.tracking_id,
      status: application.status,
      remarks: application.objection_remarks,
      submittedAt: application.created_at,
      updatedAt: application.updated_at,
      applicantName: application.applicant_name,
      cnic: options.unmaskCnic ? formatCnic(application.cnic) : maskCnic(application.cnic),
      tehsil: application.tehsil,
      mouza: application.mouza,
      khewatNo: application.khewat_no,
      khasraNo: application.khasra_no,
      areaKanal: Number(application.area_kanal),
      areaMarla: Number(application.area_marla),
      purpose: application.purpose,
      fardId: fard?.fardId ?? null,
      fard,
    };
  });
}
