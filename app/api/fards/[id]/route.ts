import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { maskCnic } from "@/lib/format";
import { defaultVerifierForTehsil } from "@/lib/officers";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const fardId = id.trim().toUpperCase();
  if (!/^ZV-\d{4}-\d{4,}$/.test(fardId)) {
    return apiError("Enter a valid Fard ID, such as ZV-2026-1001.", 400);
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: fard, error: fardError } = await supabase
      .from("issued_fards")
      .select("*")
      .eq("fard_id", fardId)
      .maybeSingle();

    if (fardError) throw fardError;
    if (!fard) return apiError("No issued Fard was found for this ID.", 404);

    const record = fard as {
      fard_id: string;
      issue_date: string;
      land_parcel_id: string;
      verified_by?: string | null;
    };

    const { data: parcel, error: parcelError } = await supabase
      .from("land_parcels")
      .select("owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla")
      .eq("id", record.land_parcel_id)
      .single();
    if (parcelError) throw parcelError;

    const storedVerifier =
      typeof record.verified_by === "string" && record.verified_by.trim()
        ? record.verified_by.trim()
        : null;

    return NextResponse.json({
      fardId: record.fard_id,
      issueDate: record.issue_date,
      ownerName: parcel.owner_name,
      cnic: maskCnic(parcel.cnic),
      tehsil: parcel.tehsil,
      mouza: parcel.mouza,
      khewatNo: parcel.khewat_no,
      khasraNo: parcel.khasra_no,
      areaKanal: parcel.area_kanal,
      areaMarla: parcel.area_marla,
      verifiedBy: storedVerifier ?? defaultVerifierForTehsil(parcel.tehsil),
    });
  } catch (error) {
    console.error("Fard verification lookup failed:", error);
    return apiError("The verification service is temporarily unavailable.", 500);
  }
}
