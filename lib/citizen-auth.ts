import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "zv_citizen";
const SESSION_SECONDS = 60 * 60 * 24;

export type CitizenSession = {
  userId: string;
  fullName: string;
  cnic: string;
  phone: string;
  tehsil: string;
};

function sessionSecret() {
  const value = process.env.CITIZEN_SESSION_SECRET || process.env.OFFICER_SESSION_SECRET;
  if (!value) {
    throw new Error("CITIZEN_SESSION_SECRET or OFFICER_SESSION_SECRET is not configured.");
  }
  return value;
}

function safeEqual(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

type StoredCitizenSession = CitizenSession & { exp: number };

function signPayload(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function isStoredCitizenSession(value: unknown): value is StoredCitizenSession {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.userId === "string" &&
    typeof candidate.fullName === "string" &&
    typeof candidate.cnic === "string" &&
    typeof candidate.phone === "string" &&
    typeof candidate.tehsil === "string" &&
    typeof candidate.exp === "number"
  );
}

export async function createCitizenSession(citizen: CitizenSession) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const stored: StoredCitizenSession = {
    userId: citizen.userId,
    fullName: citizen.fullName,
    cnic: citizen.cnic,
    phone: citizen.phone,
    tehsil: citizen.tehsil,
    exp,
  };
  const payload = Buffer.from(JSON.stringify(stored), "utf8").toString("base64url");
  const signature = signPayload(payload);
  const cookieValue = `${payload}.${signature}`;

  (await cookies()).set(COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearCitizenSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function getCitizenSession(): Promise<CitizenSession | null> {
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
    if (!isStoredCitizenSession(decoded)) return null;
    if (decoded.exp <= Math.floor(Date.now() / 1000)) return null;
    return {
      userId: decoded.userId,
      fullName: decoded.fullName,
      cnic: decoded.cnic,
      phone: decoded.phone,
      tehsil: decoded.tehsil,
    };
  } catch {
    return null;
  }
}

export async function isCitizenAuthenticated() {
  return Boolean(await getCitizenSession());
}
