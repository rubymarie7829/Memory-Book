import "server-only";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/lib/env";
import type { AccessRole } from "@/lib/db/database.types";

/**
 * Access-code generation & verification.
 *
 * Codes are human-shareable (spoken over the phone, texted to relatives), so
 * we use an unambiguous alphabet (no 0/O/1/I/L) in grouped blocks, e.g.
 * "K7RM-9FQX-3TBP".
 *
 * Storage: we never store the plaintext. We store a KEYED hash — HMAC-SHA256
 * with a server-side pepper (ACCESS_SESSION_SECRET) — which is deterministic,
 * so a code can be looked up by (book_id, code_hash). Because lookups are
 * always scoped to a single book, an attacker can only brute-force one book at
 * a time, and the server rate-limits attempts (see verifyAccessCode callers).
 */

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0,1,O,I,L
const GROUPS = 3;
const GROUP_LEN = 4;

export function generateAccessCode(): string {
  const groups: string[] = [];
  for (let g = 0; g < GROUPS; g++) {
    let chunk = "";
    for (let i = 0; i < GROUP_LEN; i++) {
      chunk += ALPHABET[randomInt(ALPHABET.length)];
    }
    groups.push(chunk);
  }
  return groups.join("-");
}

/** Uppercase and strip spaces/dashes so user formatting doesn't matter. */
export function normalizeAccessCode(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

/** Deterministic keyed hash used for storage and lookup. */
export function hashAccessCode(code: string): string {
  const { accessSessionSecret } = serverEnv();
  return createHmac("sha256", accessSessionSecret)
    .update(normalizeAccessCode(code))
    .digest("hex");
}

/** Last 4 chars, for the owner's "your codes" screen. Not security-sensitive. */
export function codeHint(code: string): string {
  const n = normalizeAccessCode(code);
  return n.slice(-4);
}

/** Constant-time comparison of two hex hashes. */
export function hashesEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** A freshly generated code pair for a new book. */
export type IssuedCodes = {
  editCode: string;
  viewCode: string;
};

export function issueCodePair(): IssuedCodes {
  return {
    editCode: generateAccessCode(),
    viewCode: generateAccessCode(),
  };
}

/** Roles ordered by privilege — future-proofs "editor implies viewer" checks. */
const ROLE_RANK: Record<AccessRole, number> = {
  viewer: 1,
  editor: 2,
};

export function roleSatisfies(have: AccessRole, need: AccessRole): boolean {
  return ROLE_RANK[have] >= ROLE_RANK[need];
}
