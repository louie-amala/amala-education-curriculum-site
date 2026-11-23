/**
 * Shared-password gates for non-public content. There are two, and they are kept apart on
 * purpose: each has its own password, its own cookie and its own unlock page, so holding one
 * never opens the other.
 *
 * - `partner`: the Learning Bridge+ Cox's Bazar / NRC programme, for NRC and Amala colleagues.
 *   Covers content tagged `access: partner`.
 * - `staff`: the Amala staff area under /amala (the full training-module materials and their
 *   downloads), for Amala colleagues only. Covers content tagged `access: staff`, everything
 *   under /amala, and files offered only by training modules.
 *
 * Edge-safe: no node:crypto, no fs - middleware.ts imports this, and middleware runs on the edge.
 * The tag-derived paths come from lib/protected-paths.generated.ts, which
 * scripts/generate-protected-paths.js builds from content-source at build time.
 *
 * These are shared passwords, not user accounts: they keep sections out of search results and
 * casual browsing. They are not a control to rely on for anything genuinely sensitive.
 */
import {
  PROTECTED_DOWNLOADS,
  PROTECTED_PAGES,
  STAFF_DOWNLOADS,
  STAFF_PAGES,
} from "./protected-paths.generated";

export type GateId = "partner" | "staff";

export interface Gate {
  id: GateId;
  /** Cookie that carries this gate's signed unlock. */
  cookie: string;
  /** Env var holding the password. */
  envVar: string;
  /** Page shown (as a rewrite) when a request is locked out. */
  unlockPath: string;
  /** Route the unlock form posts to. */
  apiPath: string;
  /** Mixed into the HMAC key, so a cookie signed for one gate can never verify for the other. */
  keyScope: string;
}

export const GATES: Record<GateId, Gate> = {
  partner: {
    id: "partner",
    cookie: "lb_nrc_access",
    envVar: "LB_NRC_PASSWORD",
    unlockPath: "/unlock",
    apiPath: "/api/unlock",
    // Unchanged from the original single gate, so existing NRC unlocks stay valid.
    keyScope: "amala-lb-nrc-gate",
  },
  staff: {
    id: "staff",
    cookie: "amala_staff_access",
    envVar: "AMALA_STAFF_PASSWORD",
    unlockPath: "/amala/sign-in",
    apiPath: "/api/amala-sign-in",
    keyScope: "amala-staff-gate",
  },
};

/** The staff area. Everything under it is gated, except its own sign-in page. */
export const STAFF_PREFIX = "/amala";

/** How long an unlock lasts before the password is asked for again. */
export const SESSION_DAYS = 30;

const partnerSet = new Set<string>([...PROTECTED_PAGES, ...PROTECTED_DOWNLOADS]);
const staffSet = new Set<string>([...STAFF_PAGES, ...STAFF_DOWNLOADS]);

function normalise(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

/** Which gate, if any, this URL sits behind. Trailing slashes are normalised. */
export function gateFor(pathname: string): Gate | null {
  const p = normalise(pathname);
  if (p === GATES.staff.unlockPath) return null;
  if (p === STAFF_PREFIX || p.startsWith(`${STAFF_PREFIX}/`) || staffSet.has(p)) return GATES.staff;
  if (partnerSet.has(p)) return GATES.partner;
  return null;
}

/** The configured password for a gate, or null when it has not been set up. */
export function gatePassword(gate: Gate): string | null {
  const pw = process.env[gate.envVar];
  return pw && pw.length > 0 ? pw : null;
}

const encoder = new TextEncoder();

async function hmacKey(gate: Gate, password: string): Promise<CryptoKey> {
  // The signing key is derived from the password itself, so rotating the password invalidates
  // every cookie already issued - which is the behaviour you want from a rotation.
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(`${gate.keyScope}:${password}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

function toBase64Url(bytes: ArrayBuffer): string {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(gate: Gate, value: string, password: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", await hmacKey(gate, password), encoder.encode(value));
  return toBase64Url(mac);
}

/** Length-independent comparison, so a wrong guess leaks nothing through timing. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Cookie value granting access to `gate` until expiry. */
export async function createToken(gate: Gate, password: string, now = Date.now()): Promise<string> {
  const expires = Math.floor(now / 1000) + SESSION_DAYS * 24 * 60 * 60;
  return `${expires}.${await sign(gate, String(expires), password)}`;
}

export async function verifyToken(
  gate: Gate,
  token: string | undefined,
  password: string,
  now = Date.now(),
): Promise<boolean> {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const expires = token.slice(0, dot);
  if (!/^\d+$/.test(expires) || Number(expires) * 1000 < now) return false;
  return safeEqual(token.slice(dot + 1), await sign(gate, expires, password));
}

export function checkPassword(submitted: string, expected: string): boolean {
  return safeEqual(submitted, expected);
}
