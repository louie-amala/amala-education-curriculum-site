import { NextResponse, type NextRequest } from "next/server";
import { GATES } from "@/lib/access";

// Signs this browser out of the Amala staff area only. The NRC password, if held, is untouched.
export async function POST(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/", request.url), { status: 303 });
  res.cookies.set({ name: GATES.staff.cookie, value: "", path: "/", maxAge: 0 });
  return res;
}
