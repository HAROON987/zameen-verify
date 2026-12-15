import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { isOfficerAuthenticated } from "@/lib/officer-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isOfficerAuthenticated())) return apiError("Officer sign-in required.", 401);
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return apiError("Invalid application ID.", 400);
  }

  try {
    const { data, error } = await getSupabaseAdmin().rpc("approve_fard_application", {
      p_application_id: id,
    });
    if (error) {
      if (/not found|no longer pending/i.test(error.message)) return apiError(error.message, 409);
      throw error;
    }
    return NextResponse.json({ fard: data?.[0] ?? null });
  } catch (error) {
    console.error("Fard issuance failed:", error);
    return apiError("The Fard could not be issued. Please try again.", 500);
  }
}
