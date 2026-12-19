import { NextResponse } from "next/server";
import { hydrateApplications, type ApplicationRow } from "@/lib/application-records";
import { getCitizenSession } from "@/lib/citizen-auth";
import { cnicDigits } from "@/lib/format";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ trackingId: string }> },
) {
  const session = await getCitizenSession();
  if (!session) {
    return apiError("Sign in to the Citizen Portal to track your applications.", 401);
  }

  const { trackingId } = await context.params;
  const normalizedId = trackingId.trim().toUpperCase();
  if (!/^TRK-[A-F0-9]{8,16}$/.test(normalizedId)) {
    return apiError("Enter a valid tracking ID, such as TRK-A1B2C3D4.", 400);
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: application, error } = await supabase
      .from("fard_applications")
      .select(
        "id, tracking_id, applicant_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, purpose, status, objection_remarks, created_at, updated_at",
      )
      .eq("tracking_id", normalizedId)
      .maybeSingle();
    if (error) throw error;
    if (!application) return apiError("No application was found for this tracking ID.", 404);

    const row = application as ApplicationRow;
    if (cnicDigits(row.cnic) !== cnicDigits(session.cnic)) {
      return apiError("No application was found for this tracking ID.", 404);
    }

    const [tracked] = await hydrateApplications(supabase, [row], { unmaskCnic: true });
    return NextResponse.json(tracked);
  } catch (error) {
    console.error("Application tracking lookup failed:", error);
    return apiError("The tracking service is temporarily unavailable.", 500);
  }
}
