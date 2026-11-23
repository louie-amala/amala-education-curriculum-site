import { NextResponse, type NextRequest } from "next/server";
import { type Gate, SESSION_DAYS, checkPassword, createToken, gatePassword } from "@/lib/access";

/**
 * Verifies the password from a gate's unlock form and, if it is right, sets that gate's signed
 * cookie (which middleware.ts checks), then redirects back to the page the visitor was after.
 * Each gate has its own route calling this, so the two passwords never share an endpoint.
 */
export async function handleUnlock(request: NextRequest, gate: Gate) {
  const form = await request.formData();
  const submitted = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("next") ?? "/"));

  const password = gatePassword(gate);
  if (!password || !checkPassword(submitted, password)) {
    const url = new URL(gate.unlockPath, request.url);
    url.searchParams.set("next", next);
    url.searchParams.set("error", "1");
    return NextResponse.redirect(url, { status: 303 });
  }

  const res = NextResponse.redirect(new URL(next, request.url), { status: 303 });
  res.cookies.set({
    name: gate.cookie,
    value: await createToken(gate, password),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}

/** Only ever redirect to a path on this site - never to whatever the form field happened to say. */
function safeNext(value: string): string {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
