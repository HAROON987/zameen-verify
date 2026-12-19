import { NextResponse } from "next/server";
import { apiError, isRecord, readJson } from "@/lib/http";
import { cnicDigits, formatCnic } from "@/lib/format";
import { createCitizenSession } from "@/lib/citizen-auth";
import { formatPhone, normalizePhone, TEHSILS } from "@/lib/officers";
import { hashPassword } from "@/lib/password";
import { getSupabaseAdmin } from "@/lib/supabase";

function readText(value: unknown, maximum: number) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function isMissingColumnError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "PGRST204" ||
    /could not find the '.*' column|column .* does not exist|schema cache/i.test(
      error.message ?? "",
    )
  );
}

export async function POST(request: Request) {
  const input = await readJson(request);
  if (!isRecord(input)) return apiError("Please provide valid registration details.", 400);

  const fullName = readText(input.fullName, 100);
  const cnicRaw = readText(input.cnic, 30);
  const phoneRaw = readText(input.phone, 30);
  const tehsilRaw = readText(input.tehsil, 80);
  const password = typeof input.password === "string" ? input.password : "";

  if (fullName.length < 2) return apiError("Enter your full name as shown on your CNIC.", 400);
  const digits = cnicDigits(cnicRaw);
  if (digits.length !== 13) return apiError("Enter a valid 13-digit CNIC.", 400);

  const phoneDigits = normalizePhone(phoneRaw);
  if (!/^03\d{9}$/.test(phoneDigits)) {
    return apiError("Enter a valid Pakistani mobile number, such as 0300-1234567.", 400);
  }

  const tehsil =
    TEHSILS.find((item) => item.toLowerCase() === tehsilRaw.toLowerCase()) ?? null;
  if (!tehsil) return apiError("Choose a valid Tehsil.", 400);

  if (password.length < 6 || password.length > 200) {
    return apiError("Use a password between 6 and 200 characters.", 400);
  }

  const formattedCnic = formatCnic(digits);
  const formattedPhone = formatPhone(phoneDigits);

  try {
    const supabase = getSupabaseAdmin();

    const { data: existingRows, error: existingError } = await supabase
      .from("users")
      .select("id, cnic")
      .in("cnic", [formattedCnic, digits])
      .limit(50);
    if (existingError) throw existingError;

    const alreadyExists = (existingRows ?? []).some(
      (row) => typeof row.cnic === "string" && cnicDigits(row.cnic) === digits,
    );
    if (alreadyExists) {
      return apiError("An account already exists for this CNIC. Please sign in instead.", 409);
    }

    const passwordHash = await hashPassword(password);
    const { data: created, error: insertError } = await supabase
      .from("users")
      .insert({
        full_name: fullName,
        cnic: formattedCnic,
        role: "citizen",
        phone: formattedPhone,
        tehsil,
        password_hash: passwordHash,
      })
      .select("id, full_name, cnic")
      .single();

    if (insertError) {
      if (isMissingColumnError(insertError)) {
        return apiError(
          "Citizen registration needs the latest Supabase migration. Please run the SQL migrations in supabase/migrations/ and try again.",
          503,
        );
      }
      throw insertError;
    }

    const citizen = {
      userId: created.id as string,
      fullName: (created.full_name as string) || fullName,
      cnic: formatCnic((created.cnic as string) || formattedCnic),
      phone: formattedPhone,
      tehsil,
    };

    await createCitizenSession(citizen);
    return NextResponse.json({ authenticated: true, citizen }, { status: 201 });
  } catch (error) {
    console.error("Citizen registration failed:", error);
    return apiError("Citizen registration is temporarily unavailable.", 500);
  }
}
