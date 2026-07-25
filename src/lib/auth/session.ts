import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { serverEnv } from "@/lib/env";
import type { AccessRole } from "@/lib/db/database.types";
import { roleSatisfies } from "@/lib/auth/access-codes";

/**
 * Access session — a stateless, HMAC-signed cookie recording which books the
 * visitor has unlocked and at what role. No database session table needed.
 *
 * Shape (base64url(JSON).base64url(HMAC)):
 *   { grants: { [bookId]: AccessRole }, iat: number }
 *
 * Trade-offs: stateless means instant revocation isn't possible until the
 * cookie expires. That's acceptable for the MVP (codes can be rotated, which
 * changes code_hash and blocks re-entry). A DB-backed session table can be
 * introduced later behind this same API without touching call sites.
 */

const COOKIE_NAME = "mb_access";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

type SessionPayload = {
  grants: Record<string, AccessRole>;
  iat: number;
};

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function sign(data: string): string {
  const { accessSessionSecret } = serverEnv();
  return createHmac("sha256", accessSessionSecret).update(data).digest("base64url");
}

function encode(payload: SessionPayload): string {
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

function decode(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (!parsed || typeof parsed !== "object" || !parsed.grants) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function readSession(): Promise<SessionPayload> {
  const store = await cookies();
  return decode(store.get(COOKIE_NAME)?.value) ?? { grants: {}, iat: 0 };
}

/** Grant (or upgrade) access to a book and persist the cookie. */
export async function grantAccess(bookId: string, role: AccessRole): Promise<void> {
  const store = await cookies();
  const session = decode(store.get(COOKIE_NAME)?.value) ?? { grants: {}, iat: 0 };

  const existing = session.grants[bookId];
  if (!existing || roleSatisfies(role, existing)) {
    session.grants[bookId] = role;
  }
  session.iat = session.iat || Math.floor(nowSeconds());

  store.set(COOKIE_NAME, encode(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/** The role a visitor holds for a book, if any. */
export async function accessFor(bookId: string): Promise<AccessRole | null> {
  const session = await readSession();
  return session.grants[bookId] ?? null;
}

/** True if the visitor's grant satisfies the required role. */
export async function hasAccess(bookId: string, need: AccessRole): Promise<boolean> {
  const have = await accessFor(bookId);
  return have ? roleSatisfies(have, need) : false;
}

/** Drop a single book's grant (e.g. "leave this book"). */
export async function revokeAccess(bookId: string): Promise<void> {
  const store = await cookies();
  const session = decode(store.get(COOKIE_NAME)?.value);
  if (!session) return;
  delete session.grants[bookId];
  store.set(COOKIE_NAME, encode(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

// Date.now is wrapped so the module stays easy to test with a fixed clock.
function nowSeconds(): number {
  return Date.now() / 1000;
}
