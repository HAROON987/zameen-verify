import { NextResponse } from "next/server";
import { cnicDigits, normalizeKey } from "@/lib/format";
import { apiError } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { LandParcel, OfficerApplication } from "@/lib/types";

export const dynamic = "force-dynamic";

type ApplicationRow = {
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
  purpose: OfficerApplication["purpose"];
  status: OfficerApplication["status"];
  objection_remarks: string | null;
  created_at: string;
  updated_at?: string;
};

type ParcelRow = LandParcel & { created_at?: string; area_kanal: number | string; area_marla: number | string };

type FardRow = {
  application_id: string;
  fard_id: string;
  issue_date: string;
  verified_by?: string | null;
};

function parcelKey(cnic: string, tehsil: string, mouza: string, khewat: string, khasra: string) {
  return [
    cnicDigits(cnic),
    normalizeKey(tehsil),
    normalizeKey(mouza),
    khewat.trim().toLowerCase(),
    khasra.trim().toLowerCase(),
  ].join("|");
}

export async function GET(request: Request) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const url = new URL(request.url);
  const showAll = url.searchParams.get("all") === "1";

  try {
    const supabase = getSupabaseAdmin();
    const { data: applicationRows, error: applicationError } = await supabase
      .from("fard_applications")
      .select(
        "id, tracking_id, applicant_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, purpose, status, objection_remarks, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(1000);
    if (applicationError) throw applicationError;

    const rows = ((applicationRows ?? []) as ApplicationRow[]).filter(
      (application) =>
        showAll || normalizeKey(application.tehsil) === normalizeKey(officer.tehsilAssigned),
    );

    const { data: parcelRows, error: parcelError } = await supabase
      .from("land_parcels")
      .select(
        "id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, created_at",
      )
      .order("created_at", { ascending: true })
      .limit(2000);
    if (parcelError) throw parcelError;

    const parcelByKey = new Map<string, LandParcel>();
    for (const parcel of (parcelRows ?? []) as ParcelRow[]) {
      const key = parcelKey(
        parcel.cnic,
        parcel.tehsil,
        parcel.mouza,
        parcel.khewat_no,
        parcel.khasra_no,
      );
      if (!parcelByKey.has(key)) {
        parcelByKey.set(key, {
          id: parcel.id,
          owner_name: parcel.owner_name,
          cnic: parcel.cnic,
          tehsil: parcel.tehsil,
          mouza: parcel.mouza,
          khewat_no: parcel.khewat_no,
          khasra_no: parcel.khasra_no,
          area_kanal: Number(parcel.area_kanal),
          area_marla: Number(parcel.area_marla),
        });
      }
    }

    const fardByApplication = new Map<string, FardRow>();
    if (rows.length > 0) {
      try {
        const { data: fardRows } = await supabase
          .from("issued_fards")
          .select("*")
          .in(
            "application_id",
            rows.map((row) => row.id),
          );
        for (const fard of (fardRows ?? []) as FardRow[]) {
          fardByApplication.set(fard.application_id, fard);
        }
      } catch {
        // Issued Fard details are supplementary; the application list still loads.
      }
    }

    const applications: OfficerApplication[] = rows.map((application) => {
      const fard = fardByApplication.get(application.id) ?? null;
      const matched =
        parcelByKey.get(
          parcelKey(
            application.cnic,
            application.tehsil,
            application.mouza,
            application.khewat_no,
            application.khasra_no,
          ),
        ) ?? null;

      return {
        id: application.id,
        tracking_id: application.tracking_id,
        applicant_name: application.applicant_name,
        cnic: application.cnic,
        tehsil: application.tehsil,
        mouza: application.mouza,
        khewat_no: application.khewat_no,
        khasra_no: application.khasra_no,
        area_kanal: Number(application.area_kanal),
        area_marla: Number(application.area_marla),
        purpose: application.purpose,
        status: application.status,
        objection_remarks: application.objection_remarks,
        created_at: application.created_at,
        updated_at: application.updated_at,
        fard_id: fard?.fard_id ?? null,
        fard_issue_date: fard?.issue_date ?? null,
        verified_by:
          typeof fard?.verified_by === "string" && fard.verified_by.trim()
            ? fard.verified_by.trim()
            : null,
        matched_parcel: matched,
      };
    });

    return NextResponse.json({ officer, applications });
  } catch (error) {
    console.error("Officer application list failed:", error);
    return apiError("Applications could not be loaded.", 500);
  }
}
