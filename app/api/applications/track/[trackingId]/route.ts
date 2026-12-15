import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ trackingId: string }> },
) {
  const { trackingId } = await context.params;
  const normalizedId = trackingId.trim().toUpperCase();
  if (!/^TRK-[A-F0-9]{8,16}$/.test(normalizedId)) {
    return apiError("Enter a valid tracking ID, such as TRK-A1B2C3D4.", 400);
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: application, error } = await supabase
      .from("fard_applications")
      .select("id, tracking_id, status, objection_remarks, created_at, updated_at")
      .eq("tracking_id", normalizedId)
      .maybeSingle();
    if (error) throw error;
    if (!application) return apiError("No application was found for this tracking ID.", 404);

    let fardId: string | null = null;
    if (application.status === "approved") {
      const { data: fard, error: fardError } = await supabase
        .from("issued_fards")
        .select("fard_id")
        .eq("application_id", application.id)
        .maybeSingle();
      if (fardError) throw fardError;
      fardId = fard?.fard_id ?? null;
    }

    return NextResponse.json({
      trackingId: application.tracking_id,
      status: application.status,
      remarks: application.objection_remarks,
      submittedAt: application.created_at,
      updatedAt: application.updated_at,
      fardId,
    });
  } catch (error) {
    console.error("Application tracking lookup failed:", error);
    return apiError("The tracking service is temporarily unavailable.", 500);
  }
}
