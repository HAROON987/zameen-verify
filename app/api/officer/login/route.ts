import { NextResponse } from "next/server";
import { apiError, isRecord, readJson } from "@/lib/http";
import { createOfficerSession, verifyOfficerPasscode } from "@/lib/officer-auth";

export async function POST(request: Request) {
  const input = await readJson(request);
  if (!isRecord(input) || typeof input.passcode !== "string" || input.passcode.length > 200) {
    return apiError("Enter the officer passcode.", 400);
  }

  try {
    if (!verifyOfficerPasscode(input.passcode)) {
      return apiError("The passcode is incorrect.", 401);
    }
    await createOfficerSession();
    return NextResponse.json({ authenticated: true });
  } catch (error) {
    console.error("Officer sign-in failed:", error);
    return apiError("Officer sign-in is not configured correctly.", 500);
  }
}
