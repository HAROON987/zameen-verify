import { NextResponse } from "next/server";
import { cnicDigits, normalizeKey } from "@/lib/format";
import { apiError, readJson } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";
import { parseParcelInput } from "@/lib/parcel-input";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { LandParcel } from "@/lib/types";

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
  created_at?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serializeParcel(parcel: ParcelRow): LandParcel {
  return {
    id: parcel.id,
    owner_name: parcel.owner_name,
    cnic: parcel.cnic,
    tehsil: parcel.tehsil,
    mouza: parcel.mouza,
    khewat_no: parcel.khewat_no,
    khasra_no: parcel.khasra_no,
    area_kanal: Number(parcel.area_kanal),
    area_marla: Number(parcel.area_marla),
    created_at: parcel.created_at,
  };
}

async function loadScopedParcel(
  id: string,
  officerTehsil: string,
): Promise<{ parcel?: ParcelRow; response?: NextResponse }> {
  if (!UUID_PATTERN.test(id)) return { response: apiError("Invalid land parcel ID.", 400) };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("land_parcels").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return { response: apiError("Land parcel not found.", 404) };

  const parcel = data as ParcelRow;
  if (normalizeKey(parcel.tehsil) !== normalizeKey(officerTehsil)) {
    return {
      response: apiError("You can only manage land parcels assigned to your Tehsil.", 403),
    };
  }
  return { parcel };
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const { id } = await context.params;
  const input = await readJson(request);
  const parsed = parseParcelInput(input);
  if (!parsed.ok) return apiError(parsed.error, 400);
  const parcelInput = parsed.data;

  try {
    const scoped = await loadScopedParcel(id, officer.tehsilAssigned);
    if (scoped.response) return scoped.response;

    const supabase = getSupabaseAdmin();
    const { data: existingRows, error: existingError } = await supabase
      .from("land_parcels")
      .select("id, cnic, tehsil, mouza, khewat_no, khasra_no")
      .limit(2000);
    if (existingError) throw existingError;

    const duplicate = ((existingRows ?? []) as ParcelRow[]).some(
      (row) =>
        row.id !== id &&
        normalizeKey(row.tehsil) === normalizeKey(officer.tehsilAssigned) &&
        cnicDigits(row.cnic) === cnicDigits(parcelInput.cnic) &&
        normalizeKey(row.mouza) === normalizeKey(parcelInput.mouza) &&
        row.khewat_no.trim().toLowerCase() === parcelInput.khewatNo.trim().toLowerCase() &&
        row.khasra_no.trim().toLowerCase() === parcelInput.khasraNo.trim().toLowerCase(),
    );
    if (duplicate) {
      return apiError("A matching land parcel already exists in this Tehsil.", 409);
    }

    const { data, error } = await supabase
      .from("land_parcels")
      .update({
        owner_name: parcelInput.ownerName,
        cnic: parcelInput.cnic,
        tehsil: officer.tehsilAssigned,
        mouza: parcelInput.mouza,
        khewat_no: parcelInput.khewatNo,
        khasra_no: parcelInput.khasraNo,
        area_kanal: parcelInput.areaKanal,
        area_marla: parcelInput.areaMarla,
      })
      .eq("id", id)
      .select(
        "id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, created_at",
      )
      .single();
    if (error) throw error;

    return NextResponse.json({ parcel: serializeParcel(data as ParcelRow) });
  } catch (error) {
    console.error("Land parcel update failed:", error);
    return apiError("The land parcel could not be updated. Please try again.", 500);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const { id } = await context.params;
  try {
    const scoped = await loadScopedParcel(id, officer.tehsilAssigned);
    if (scoped.response) return scoped.response;

    const { error } = await getSupabaseAdmin().from("land_parcels").delete().eq("id", id);
    if (error) {
      if (error.code === "23503") {
        return apiError(
          "This land parcel is linked to an issued Fard and cannot be deleted.",
          409,
        );
      }
      throw error;
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Land parcel delete failed:", error);
    return apiError("The land parcel could not be deleted. Please try again.", 500);
  }
}
