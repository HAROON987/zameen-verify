import { NextResponse } from "next/server";
import { cnicDigits, normalizeKey } from "@/lib/format";
import { apiError, readJson } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";
import { parseParcelInput } from "@/lib/parcel-input";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { LandParcel } from "@/lib/types";

export const dynamic = "force-dynamic";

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

function sameParcel(
  parcel: { cnic: string; mouza: string; khewat: string; khasra: string },
  target: { cnic: string; mouza: string; khewat: string; khasra: string },
) {
  return (
    cnicDigits(parcel.cnic) === cnicDigits(target.cnic) &&
    normalizeKey(parcel.mouza) === normalizeKey(target.mouza) &&
    parcel.khewat.trim().toLowerCase() === target.khewat.trim().toLowerCase() &&
    parcel.khasra.trim().toLowerCase() === target.khasra.trim().toLowerCase()
  );
}

export async function GET() {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("land_parcels")
      .select(
        "id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, created_at",
      )
      .order("created_at", { ascending: true })
      .limit(2000);
    if (error) throw error;

    const parcels = ((data ?? []) as ParcelRow[])
      .filter((parcel) => normalizeKey(parcel.tehsil) === normalizeKey(officer.tehsilAssigned))
      .map(serializeParcel);

    return NextResponse.json({ officer, parcels });
  } catch (error) {
    console.error("Officer parcel list failed:", error);
    return apiError("Land parcels could not be loaded.", 500);
  }
}

export async function POST(request: Request) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const input = await readJson(request);
  const parsed = parseParcelInput(input);
  if (!parsed.ok) return apiError(parsed.error, 400);
  const parcel = parsed.data;

  try {
    const supabase = getSupabaseAdmin();
    const { data: existingRows, error: existingError } = await supabase
      .from("land_parcels")
      .select("id, cnic, tehsil, mouza, khewat_no, khasra_no")
      .limit(2000);
    if (existingError) throw existingError;

    const duplicate = ((existingRows ?? []) as ParcelRow[]).some(
      (row) =>
        normalizeKey(row.tehsil) === normalizeKey(officer.tehsilAssigned) &&
        sameParcel(
          { cnic: row.cnic, mouza: row.mouza, khewat: row.khewat_no, khasra: row.khasra_no },
          {
            cnic: parcel.cnic,
            mouza: parcel.mouza,
            khewat: parcel.khewatNo,
            khasra: parcel.khasraNo,
          },
        ),
    );
    if (duplicate) {
      return apiError("A matching land parcel already exists in this Tehsil.", 409);
    }

    const { data, error } = await supabase
      .from("land_parcels")
      .insert({
        owner_name: parcel.ownerName,
        cnic: parcel.cnic,
        tehsil: officer.tehsilAssigned,
        mouza: parcel.mouza,
        khewat_no: parcel.khewatNo,
        khasra_no: parcel.khasraNo,
        area_kanal: parcel.areaKanal,
        area_marla: parcel.areaMarla,
      })
      .select(
        "id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, created_at",
      )
      .single();
    if (error) throw error;

    return NextResponse.json({ parcel: serializeParcel(data as ParcelRow) }, { status: 201 });
  } catch (error) {
    console.error("Land parcel creation failed:", error);
    return apiError("The land parcel could not be saved. Please try again.", 500);
  }
}
