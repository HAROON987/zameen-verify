import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { apiError, isRecord, readJson } from "@/lib/http";
import { createOfficerSession } from "@/lib/officer-auth";
import {
  formatPhone,
  getSeededOfficerByPhone,
  normalizePhone,
} from "@/lib/officers";
import { verifyPassword } from "@/lib/password";
import { getSupabaseAdmin } from "@/lib/supabase";

function safeCompare(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const input = await readJson(request);
  if (
    !isRecord(input) ||
    typeof input.phone !== "string" ||
    typeof input.password !== "string" ||
    input.phone.length > 30 ||
    input.password.length > 200
  ) {
    return apiError("Enter your phone number and password.", 400);
  }

  const phoneDigits = normalizePhone(input.phone);
  const password = input.password;
  if (!/^03\d{9}$/.test(phoneDigits)) {
    return apiError("Enter a valid Pakistani mobile number, such as 0300-1111111.", 400);
  }
  if (!password) return apiError("Enter your password.", 400);

  try {
    const seeded = getSeededOfficerByPhone(phoneDigits);
    let databaseRows: Record<string, unknown>[] = [];

    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase.from("revenue_officers").select("*").limit(500);
      if (!error && Array.isArray(data)) {
        databaseRows = data as Record<string, unknown>[];
      }
    } catch {
      // Optional table: fall back to the seeded Tehsil officers below.
    }

    const matchingRow = databaseRows.find((row) => {
      const rowPhone = readText(row.phone);
      return rowPhone && normalizePhone(rowPhone) === phoneDigits;
    });

    let officer: {
      officerId: string;
      name: string;
      tehsilAssigned: string;
      phone: string;
    } | null = null;

    if (matchingRow) {
      if (matchingRow.active === false) {
        return apiError("This officer account is inactive. Contact the Tehsil office.", 403);
      }
      const storedHash = readText(matchingRow.password_hash);
      let validPassword = false;
      if (storedHash) {
        validPassword = await verifyPassword(password, storedHash);
      } else if (seeded) {
        validPassword = safeCompare(password, seeded.password);
      }
      if (!validPassword) {
        return apiError("Invalid phone number or password.", 401);
      }

      const tehsil = readText(matchingRow.tehsil_assigned) || seeded?.tehsilAssigned || "";
      if (!tehsil) {
        return apiError("Officer profile is missing a Tehsil assignment.", 403);
      }
      officer = {
        officerId: readText(matchingRow.officer_id) || seeded?.officerId || `OFF-${phoneDigits}`,
        name: readText(matchingRow.name) || seeded?.name || "Revenue Officer",
        tehsilAssigned: tehsil,
        phone: formatPhone(readText(matchingRow.phone) || phoneDigits),
      };
    } else if (seeded) {
      if (!seeded.active) {
        return apiError("This officer account is inactive. Contact the Tehsil office.", 403);
      }
      if (!safeCompare(password, seeded.password)) {
        return apiError("Invalid phone number or password.", 401);
      }
      officer = {
        officerId: seeded.officerId,
        name: seeded.name,
        tehsilAssigned: seeded.tehsilAssigned,
        phone: seeded.phone,
      };
    }

    if (!officer) {
      return apiError("Invalid phone number or password.", 401);
    }

    await createOfficerSession(officer);
    return NextResponse.json({ authenticated: true, officer });
  } catch (error) {
    console.error("Officer sign-in failed:", error);
    return apiError("Officer sign-in is temporarily unavailable.", 500);
  }
}
