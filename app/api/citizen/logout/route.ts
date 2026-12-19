import { NextResponse } from "next/server";
import { clearCitizenSession } from "@/lib/citizen-auth";

export async function POST() {
  await clearCitizenSession();
  return NextResponse.json({ authenticated: false });
}
