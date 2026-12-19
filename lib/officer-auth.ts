import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { OfficerProfile } from "@/lib/types";

const COOKIE_NAME = "zv_officer";
const SESSION_SECONDS = 60 * 60 * 8;

export type OfficerSession = OfficerProfile;

function sessionSecret() {
  const value = process.env.OFFICER_SESSION_SECRET || process.env.CITIZEN_SESSION_SECRET;
  if (!value) throw new Error("OFFICER_SESSION_SECRET is not configured.");
  return value;
}

function safeEqual(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function signPayload(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

type StoredOfficerSession = OfficerSession & { exp: number };

function isStoredOfficerSession(value: unknown): value is StoredOfficerSession {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.officerId === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.tehsilAssigned === "string" &&
    typeof candidate.phone === "string" &&
    typeof candidate.exp === "number"
  );
}

export async function createOfficerSession(officer: OfficerSession) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const stored: StoredOfficerSession = {
    officerId: officer.officerId,
    name: officer.name,
    tehsilAssigned: officer.tehsilAssigned,
    phone: officer.phone,
    exp,
  };
  const payload = Buffer.from(JSON.stringify(stored), "utf8").toString("base64url");
  const cookieValue = `${payload}.${signPayload(payload)}`;

  (await cookies()).set(COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearOfficerSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function getOfficerSession(): Promise<OfficerSession | null> {
  let value: string | undefined;
  try {
    value = (await cookies()).get(COOKIE_NAME)?.value;
  } catch {
    return null;
  }
  if (!value) return null;

  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  try {
    if (!safeEqual(signature, signPayload(payload))) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!isStoredOfficerSession(decoded)) return null;
    if (decoded.exp <= Math.floor(Date.now() / 1000)) return null;
    return {
      officerId: decoded.officerId,
      name: decoded.name,
      tehsilAssigned: decoded.tehsilAssigned,
      phone: decoded.phone,
    };
  } catch {
    return null;
  }
}

export async function isOfficerAuthenticated() {
  return Boolean(await getOfficerSession());
}
