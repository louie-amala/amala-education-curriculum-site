import { NextResponse, type NextRequest } from "next/server";
import { GATES, gatePassword, verifyToken } from "@/lib/access";

// Whether this browser is signed in to the Amala staff area. The header asks in the browser so the
// curriculum pages stay prerendered rather than reading the cookie on every request. The cookie
// itself is httpOnly; this only ever reveals yes/no.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = GATES.staff;
  const password = gatePassword(gate);
  const signedIn = password
    ? await verifyToken(gate, request.cookies.get(gate.cookie)?.value, password)
    : false;
  return NextResponse.json({ signedIn }, { headers: { "Cache-Control": "no-store" } });
}
