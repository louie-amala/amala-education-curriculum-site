import type { NextRequest } from "next/server";
import { GATES } from "@/lib/access";
import { handleUnlock } from "@/lib/unlock-handler";

// The Amala staff password, for /amala and the training-module materials. See lib/unlock-handler.ts.
export async function POST(request: NextRequest) {
  return handleUnlock(request, GATES.staff);
}
