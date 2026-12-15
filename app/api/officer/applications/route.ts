import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { isOfficerAuthenticated } from "@/lib/officer-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isOfficerAuthenticated())) return apiError("Officer sign-in required.", 401);

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("fard_applications")
      .select("id, tracking_id, applicant_name, cnic, tehsil, mouza, khewat_no, khasra_no, area_kanal, area_marla, purpose, status, objection_remarks, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ applications: data });
  } catch (error) {
    console.error("Officer application list failed:", error);
    return apiError("Applications could not be loaded.", 500);
  }
}
