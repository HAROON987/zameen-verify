import { NextResponse } from "next/server";
import { clearOfficerSession } from "@/lib/officer-auth";

export async function POST() {
  await clearOfficerSession();
  return NextResponse.json({ authenticated: false });
}
