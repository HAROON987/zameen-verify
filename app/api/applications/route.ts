import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { parseApplicationInput } from "@/lib/application-input";
import { getCitizenSession } from "@/lib/citizen-auth";
import { formatCnic } from "@/lib/format";
import { apiError, readJson } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
  const session = await getCitizenSession();
  if (!session) return apiError("Sign in to the Citizen Portal to submit a Fard application.", 401);

  const input = await readJson(request);
  const parsed = parseApplicationInput(input);
  if (!parsed.ok) return apiError(parsed.error, 400);
  const application = parsed.data;

  // Applicant name and CNIC are locked to the signed citizen session.
  const applicantName = session.fullName;
  const cnic = formatCnic(session.cnic);

  try {
    const supabase = getSupabaseAdmin();
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const trackingId = `TRK-${randomBytes(8).toString("hex").toUpperCase()}`;
      const { data, error } = await supabase
        .from("fard_applications")
        .insert({
          tracking_id: trackingId,
          applicant_id: session.userId,
          applicant_name: applicantName,
          cnic,
          tehsil: application.tehsil,
          mouza: application.mouza,
          khewat_no: application.khewatNo,
          khasra_no: application.khasraNo,
          area_kanal: application.areaKanal,
          area_marla: application.areaMarla,
          purpose: application.purpose,
        })
        .select("tracking_id")
        .single();

      if (!error) {
        return NextResponse.json({ trackingId: data.tracking_id as string }, { status: 201 });
      }
      if (error.code === "23505" && attempt < 3) continue;
      throw error;
    }
    return apiError("We couldn't save your application. Please try again.", 500);
  } catch (error) {
    console.error("Application submission failed:", error);
    return apiError("We couldn't save your application. Please try again.", 500);
  }
}
