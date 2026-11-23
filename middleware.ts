import { NextResponse, type NextRequest } from "next/server";
import { type Gate, gateFor, gatePassword, verifyToken } from "@/lib/access";

// The gates. Two shared passwords, kept apart (see lib/access.ts):
// - partner: content tagged `access: partner` (the Learning Bridge+ Cox's Bazar / NRC programme);
// - staff: the Amala staff area under /amala, content tagged `access: staff`, and the downloads
//   only the training modules offer.
// A request for gated content is served only with that gate's own valid unlock cookie; anything
// else is rewritten to that gate's unlock form.
//
// The matcher deliberately covers ALL requests except Next's own static assets, rather than a
// list of route prefixes: the protected set is generated from content tags, so a hand-kept
// prefix list could silently stop covering a newly tagged page. This also catches the
// /downloads/*.docx files, which a conventional "skip anything with a file extension" matcher
// would let straight through to the CDN.

const NOINDEX = "noindex, nofollow, noarchive";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const gate = gateFor(pathname);
  if (!gate) return NextResponse.next();

  const password = gatePassword(gate);

  // No password configured. In development that would block local work for no benefit, so pass
  // through with a warning; in production, fail closed — an unconfigured gate must not publish.
  if (!password) {
    if (process.env.NODE_ENV === "development") {
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", NOINDEX);
      res.headers.set("X-Amala-Gate", `${gate.id}-unconfigured-dev-passthrough`);
      return res;
    }
    return unlock(request, gate, "unconfigured");
  }

  const valid = await verifyToken(gate, request.cookies.get(gate.cookie)?.value, password);
  if (!valid) return unlock(request, gate, "locked");

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", NOINDEX);
  return res;
}

function unlock(request: NextRequest, gate: Gate, state: "locked" | "unconfigured") {
  const url = request.nextUrl.clone();
  url.pathname = gate.unlockPath;
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  if (state === "unconfigured") url.searchParams.set("state", "unconfigured");
  const res = NextResponse.rewrite(url);
  res.headers.set("X-Robots-Tag", NOINDEX);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
