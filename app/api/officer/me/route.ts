import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { getOfficerSession } from "@/lib/officer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const officer = await getOfficerSession();
  if (!officer) return apiError("Officer sign-in required.", 401);
  return NextResponse.json({ officer });
}
