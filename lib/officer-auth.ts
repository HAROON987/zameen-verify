import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "zv_officer";
const SESSION_SECONDS = 60 * 60 * 8;

function requiredSecret(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

function safeEqual(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export function verifyOfficerPasscode(input: string) {
  return safeEqual(input, requiredSecret("OFFICER_PASSCODE"));
}

export async function createOfficerSession() {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = String(expiresAt);
  const signature = createHmac("sha256", requiredSecret("OFFICER_SESSION_SECRET"))
    .update(payload)
    .digest("hex");

  (await cookies()).set(COOKIE_NAME, `${payload}.${signature}`, {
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

export async function isOfficerAuthenticated() {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return false;

  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra) return false;
  const expiresAt = Number(payload);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = createHmac("sha256", requiredSecret("OFFICER_SESSION_SECRET"))
    .update(payload)
    .digest("hex");
  return safeEqual(signature, expected);
}
