import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { cnicDigits, formatCnic, normalizeKey } from "@/lib/format";
import { hydrateApplications, type ApplicationRow } from "@/lib/application-records";
import { getCitizenSession } from "@/lib/citizen-auth";
import { getSeededOfficerForTehsil } from "@/lib/officers";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  CitizenDashboardData,
  CitizenLandParcel,
  CitizenOfficer,
  CitizenProfile,
} from "@/lib/types";

export const dynamic = "force-dynamic";

type RawUser = Record<string, unknown>;

type RawParcel = {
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

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  const session = await getCitizenSession();
  if (!session) return apiError("Citizen sign-in required.", 401);

  const digits = cnicDigits(session.cnic);
  const formatted = formatCnic(digits);
  const cnicLookup = [formatted, digits];

  try {
    const supabase = getSupabaseAdmin();

    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("id", session.userId)
      .maybeSingle();
    if (userError) throw userError;
    const userRow = (userData ?? null) as RawUser | null;

    const { data: landRows, error: landError } = await supabase
      .from("land_parcels")
      .select("id, owner_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla")
      .in("cnic", cnicLookup)
      .order("created_at", { ascending: true })
      .limit(500);
    if (landError) throw landError;

    const lands: CitizenLandParcel[] = ((landRows ?? []) as RawParcel[])
      .filter((parcel) => cnicDigits(parcel.cnic) === digits)
      .map((parcel) => ({
        id: parcel.id,
        owner_name: parcel.owner_name,
        cnic: parcel.cnic,
        tehsil: parcel.tehsil,
        mouza: parcel.mouza,
        khewat_no: parcel.khewat_no,
        khasra_no: parcel.khasra_no,
        area_kanal: Number(parcel.area_kanal),
        area_marla: Number(parcel.area_marla),
      }));

    const { data: applicationRows, error: applicationError } = await supabase
      .from("fard_applications")
      .select(
        "id, tracking_id, applicant_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, purpose, status, objection_remarks, created_at, updated_at",
      )
      .in("cnic", cnicLookup)
      .order("created_at", { ascending: false })
      .limit(500);
    if (applicationError) throw applicationError;

    const ownApplications = ((applicationRows ?? []) as ApplicationRow[]).filter(
      (application) => cnicDigits(application.cnic) === digits,
    );
    const applications = await hydrateApplications(supabase, ownApplications, {
      unmaskCnic: true,
    });

    const tehsil =
      readText(userRow?.tehsil) ||
      readText(session.tehsil) ||
      lands[0]?.tehsil ||
      applications[0]?.tehsil ||
      "";

    let officer: CitizenOfficer | null = null;
    if (tehsil) {
      try {
        const { data: officerRows, error: officerError } = await supabase
          .from("revenue_officers")
          .select("officer_id, name, tehsil_assigned, phone, active")
          .limit(200);
        if (officerError) throw officerError;
        const row = (officerRows ?? []).find((item) => {
          const record = item as Record<string, unknown>;
          if (record.active === false) return false;
          return normalizeKey(readText(record.tehsil_assigned)) === normalizeKey(tehsil);
        }) as Record<string, unknown> | undefined;
        if (row) {
          const name = readText(row.name);
          const phone = readText(row.phone);
          if (name) {
            officer = {
              officerId: readText(row.officer_id) || `OFF-${normalizeKey(tehsil)}`,
              name,
              tehsilAssigned: readText(row.tehsil_assigned) || tehsil,
              phone,
            };
          }
        }
      } catch {
        // Optional revenue_officers table: fall back to seeded officers below.
      }
      if (!officer) {
        const seeded = getSeededOfficerForTehsil(tehsil);
        if (seeded) {
          officer = {
            officerId: seeded.officerId,
            name: seeded.name,
            tehsilAssigned: seeded.tehsilAssigned,
            phone: seeded.phone,
          };
        }
      }
    }

    const citizen: CitizenProfile = {
      id: session.userId,
      fullName: readText(userRow?.full_name) || session.fullName,
      cnic: formatCnic(readText(userRow?.cnic) || formatted),
      phone: readText(userRow?.phone) || session.phone,
      tehsil,
    };

    const payload: CitizenDashboardData = {
      citizen,
      lands,
      applications,
      officer,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Citizen dashboard lookup failed:", error);
    return apiError("The citizen dashboard is temporarily unavailable.", 500);
  }
}
