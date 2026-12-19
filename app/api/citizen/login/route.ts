import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { apiError, isRecord, readJson } from "@/lib/http";
import { cnicDigits, formatCnic } from "@/lib/format";
import { createCitizenSession } from "@/lib/citizen-auth";
import { findDemoCitizenByCnic, type DemoCitizen } from "@/lib/citizen-demo";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getSupabaseAdmin } from "@/lib/supabase";

type UserRow = Record<string, unknown>;

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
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

async function provisionDemoCitizen(supabase: SupabaseClient, demo: DemoCitizen) {
  const passwordHash = await hashPassword(demo.password);
  const fullPayload = {
    full_name: demo.fullName,
    cnic: demo.cnic,
    role: "citizen",
    phone: demo.phone,
    tehsil: demo.tehsil,
    password_hash: passwordHash,
  };

  let result = await supabase.from("users").insert(fullPayload).select("*").single();
  if (result.error && isMissingColumnError(result.error)) {
    result = await supabase
      .from("users")
      .insert({ full_name: demo.fullName, cnic: demo.cnic, role: "citizen" })
      .select("*")
      .single();
  }
  if (result.error) throw result.error;
  return result.data as UserRow;
}

export async function POST(request: Request) {
  const input = await readJson(request);
  if (
    !isRecord(input) ||
    typeof input.cnic !== "string" ||
    typeof input.password !== "string" ||
    input.cnic.length > 30 ||
    input.password.length > 200
  ) {
    return apiError("Enter your CNIC and password.", 400);
  }

  const digits = cnicDigits(input.cnic);
  if (digits.length !== 13) return apiError("Enter a valid 13-digit CNIC.", 400);
  if (!input.password) return apiError("Enter your password.", 400);

  const formatted = formatCnic(digits);

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .in("cnic", [formatted, digits])
      .order("created_at", { ascending: true })
      .limit(50);
    if (error) throw error;

    let rows = ((data ?? []) as UserRow[]).filter(
      (row) => typeof row.cnic === "string" && cnicDigits(row.cnic) === digits,
    );

    const demo = findDemoCitizenByCnic(digits);
    if (rows.length === 0) {
      if (!demo || input.password !== demo.password) {
        return apiError("No citizen account was found for this CNIC. Please register first.", 401);
      }
      const created = await provisionDemoCitizen(supabase, demo);
      rows = [created];
    }

    let authenticated: UserRow | null = null;
    let sawStoredHash = false;

    for (const row of rows) {
      const storedHash =
        typeof row.password_hash === "string" && row.password_hash.trim()
          ? row.password_hash.trim()
          : null;
      if (storedHash) {
        sawStoredHash = true;
        if (await verifyPassword(input.password, storedHash)) {
          authenticated = row;
          break;
        }
      }
    }

    if (!authenticated && !sawStoredHash && demo && input.password === demo.password) {
      authenticated = rows.find((row) => row.full_name === demo.fullName) ?? rows[0] ?? null;
    }

    if (!authenticated) {
      return apiError("Invalid CNIC or password.", 401);
    }

    let tehsil = readText(authenticated.tehsil);
    if (!tehsil) {
      const { data: landRows } = await supabase
        .from("land_parcels")
        .select("tehsil")
        .in("cnic", [formatted, digits])
        .limit(5);
      const landTehsil = (landRows ?? [])
        .map((row) => readText((row as Record<string, unknown>).tehsil))
        .find(Boolean);
      tehsil = landTehsil ?? "";
    }
    if (!tehsil && demo) tehsil = demo.tehsil;

    const phone = readText(authenticated.phone) || demo?.phone || "";
    const fullName = readText(authenticated.full_name) || demo?.fullName || "Citizen";
    const userId = readText(authenticated.id);
    if (!userId) return apiError("Citizen profile is incomplete.", 500);

    const citizen = {
      userId,
      fullName,
      cnic: formatCnic(readText(authenticated.cnic) || formatted),
      phone,
      tehsil,
    };

    await createCitizenSession(citizen);
    return NextResponse.json({ authenticated: true, citizen });
  } catch (error) {
    console.error("Citizen sign-in failed:", error);
    return apiError("Citizen sign-in is temporarily unavailable.", 500);
  }
}
