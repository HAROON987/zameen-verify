import { NextResponse } from "next/server";
import { normalizeKey } from "@/lib/format";
import { apiError } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

type ApplicationRow = {
  id: string;
  status: string;
  tehsil: string;
};

function isMissingFunctionError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    /could not find the function|function .* does not exist|schema cache/i.test(error.message ?? "")
  );
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return apiError("Invalid application ID.", 400);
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
      return apiError("Only pending applications can be approved.", 409);
    }

    const verifier = `${officer.name} (Patwari, Tehsil ${officer.tehsilAssigned})`;
    let resultData: unknown = null;
    let rpcError: { code?: string; message?: string } | null = null;

    const primary = await supabase.rpc("approve_fard_application", {
      p_application_id: id,
      p_verified_by: verifier,
    });
    resultData = primary.data;
    rpcError = primary.error;

    if (rpcError && isMissingFunctionError(rpcError)) {
      // Backward compatibility: fall back to the original single-argument RPC,
      // then store the verifying officer on issued_fards when the column exists.
      const legacy = await supabase.rpc("approve_fard_application", {
        p_application_id: id,
      });
      resultData = legacy.data;
      rpcError = legacy.error;
      if (!legacy.error) {
        const { error: verifyError } = await supabase
          .from("issued_fards")
          .update({ verified_by: verifier })
          .eq("application_id", id);
        if (verifyError) {
          console.warn("Could not store verifying officer:", verifyError.message);
        }
      }
    }

    if (rpcError) {
      if (/not found|no longer pending/i.test(rpcError.message ?? "")) {
        return apiError(rpcError.message ?? "Application can no longer be approved.", 409);
      }
      throw rpcError;
    }

    const fardRow = (Array.isArray(resultData) ? resultData[0] : resultData) as
      | { fard_id?: string; issue_date?: string }
      | null;

    return NextResponse.json({
      fard: {
        fardId: fardRow?.fard_id ?? null,
        issueDate: fardRow?.issue_date ?? null,
        verifiedBy: verifier,
      },
    });
  } catch (error) {
    console.error("Fard issuance failed:", error);
    return apiError("The Fard could not be issued. Please try again.", 500);
  }
}
