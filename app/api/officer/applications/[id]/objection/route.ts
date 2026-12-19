import { NextResponse } from "next/server";
import { normalizeKey } from "@/lib/format";
import { apiError, isRecord, readJson } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

type ApplicationRow = {
  id: string;
  status: string;
  tehsil: string;
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return apiError("Invalid application ID.", 400);
  }

  const input = await readJson(request);
  const remarks =
    isRecord(input) && typeof input.remarks === "string" ? input.remarks.trim() : "";
  if (remarks.length < 3 || remarks.length > 1000) {
    return apiError("Provide objection remarks between 3 and 1,000 characters.");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: findError } = await supabase
      .from("fard_applications")
      .select("id, status, tehsil")
      .eq("id", id)
      .maybeSingle();
    if (findError) throw findError;
    if (!existing) return apiError("Application not found.", 404);

    const application = existing as ApplicationRow;
    if (normalizeKey(application.tehsil) !== normalizeKey(officer.tehsilAssigned)) {
      return apiError(
        `This application belongs to Tehsil ${application.tehsil}. Only the assigned Tehsil Patwari can take action.`,
        403,
      );
    }
    if (application.status !== "pending") {
      return apiError("Only pending applications can receive an objection.", 409);
    }

    const { error } = await supabase.rpc("raise_fard_objection", {
      p_application_id: id,
      p_remarks: remarks,
    });
    if (error) {
      if (/not found|no longer pending/i.test(error.message)) return apiError(error.message, 409);
      throw error;
    }
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("Application objection update failed:", error);
    return apiError("The objection could not be saved. Please try again.", 500);
  }
}
