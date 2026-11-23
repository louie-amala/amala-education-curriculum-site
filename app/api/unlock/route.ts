import type { NextRequest } from "next/server";
import { GATES } from "@/lib/access";
import { handleUnlock } from "@/lib/unlock-handler";

// The Learning Bridge+ (Cox's Bazar) / NRC password. See lib/unlock-handler.ts.
export async function POST(request: NextRequest) {
  return handleUnlock(request, GATES.partner);
}
