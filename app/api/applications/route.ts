import { NextResponse } from "next/server";
import { apiError, isRecord, readJson } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

const purposes = new Set(["sale", "loan", "personal"]);

function text(value: unknown, maximum: number) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function amount(value: unknown) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function POST(request: Request) {
  const input = await readJson(request);
  if (!isRecord(input)) return apiError("Please provide a valid application.");

  const applicantName = text(input.applicantName, 100);
  const cnicDigits = text(input.cnic, 20).replace(/\D/g, "");
  const tehsil = text(input.tehsil, 80);
  const mouza = text(input.mouza, 100);
  const khewatNo = text(input.khewatNo, 40);
  const khasraNo = text(input.khasraNo, 40);
  const purpose = text(input.purpose, 20).toLowerCase();
  const areaKanal = amount(input.areaKanal);
  const areaMarla = amount(input.areaMarla);

  if (applicantName.length < 2) return apiError("Enter the applicant's full name.");
  if (!/^\d{13}$/.test(cnicDigits)) return apiError("Enter a valid 13-digit CNIC.");
  if (![tehsil, mouza, khewatNo, khasraNo].every(Boolean)) {
    return apiError("Complete the tehsil, mouza, khewat, and khasra fields.");
  }
  if (!purposes.has(purpose)) return apiError("Choose a valid application purpose.");
  if (areaKanal === null || areaMarla === null || areaMarla >= 20) {
    return apiError("Enter a valid area (marla must be less than 20).");
  }

  try {
    const { data, error } = await getSupabaseAdmin().rpc("submit_fard_application", {
      p_applicant_name: applicantName,
      p_cnic: `${cnicDigits.slice(0, 5)}-${cnicDigits.slice(5, 12)}-${cnicDigits.slice(12)}`,
      p_tehsil: tehsil,
      p_mouza: mouza,
      p_khewat_no: khewatNo,
      p_khasra_no: khasraNo,
      p_purpose: purpose,
      p_area_kanal: areaKanal,
      p_area_marla: areaMarla,
    });
    if (error) throw error;
    return NextResponse.json({ trackingId: data }, { status: 201 });
  } catch (error) {
    console.error("Application submission failed:", error);
    return apiError("We couldn't save your application. Please try again.", 500);
  }
}
