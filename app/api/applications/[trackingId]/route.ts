import { NextResponse } from "next/server";
import { parseApplicationInput } from "@/lib/application-input";
import { getCitizenSession } from "@/lib/citizen-auth";
import { cnicDigits } from "@/lib/format";
import { apiError, readJson } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

type ExistingApplication = {
  id: string;
  tracking_id: string;
  cnic: string;
  status: string;
};

export async function PUT(
  request: Request,
  context: { params: Promise<{ trackingId: string }> },
) {
  const session = await getCitizenSession();
  if (!session) return apiError("Citizen sign-in required.", 401);

  const { trackingId } = await context.params;
  const normalized = trackingId.trim().toUpperCase();
  if (!/^TRK-[A-F0-9]{8,16}$/.test(normalized)) {
    return apiError("Enter a valid tracking ID.", 400);
  }

  const input = await readJson(request);
  const parsed = parseApplicationInput(input);
  if (!parsed.ok) return apiError(parsed.error, 400);
  const application = parsed.data;

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: findError } = await supabase
      .from("fard_applications")
      .select("id, tracking_id, cnic, status")
      .eq("tracking_id", normalized)
      .maybeSingle();
    if (findError) throw findError;
    if (!existing) return apiError("Application not found.", 404);

    const row = existing as ExistingApplication;
    if (cnicDigits(row.cnic) !== cnicDigits(session.cnic)) {
      return apiError("You can only edit your own applications.", 403);
    }
    if (row.status !== "objection") {
      return apiError("Only applications with an objection can be edited and resubmitted.", 409);
    }

    const { error: updateError } = await supabase
      .from("fard_applications")
      .update({
        tehsil: application.tehsil,
        mouza: application.mouza,
        khewat_no: application.khewatNo,
        khasra_no: application.khasraNo,
        area_kanal: application.areaKanal,
        area_marla: application.areaMarla,
        purpose: application.purpose,
        status: "pending",
        objection_remarks: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("status", "objection");
    if (updateError) throw updateError;

    return NextResponse.json({ trackingId: row.tracking_id, status: "pending" });
  } catch (error) {
    console.error("Application resubmission failed:", error);
    return apiError("Your application could not be resubmitted. Please try again.", 500);
  }
}
